"""Operator accounts, roles and the audit trail.

Until now the only credential was a tenant API key, so every action was
attributed to "Console operator". A compliance report is only as good as
its provenance, so humans now sign in as themselves and every state change
lands in a durable audit trail with their name against it.

Two credentials coexist deliberately:

* the **tenant API key** identifies a machine — sensors, webhooks, the
  autopilot scheduler — and carries no human identity;
* a **session token** identifies a person, and is what the console uses.

Endpoints that record who did something require the person.
"""

from __future__ import annotations

from brand import APP_SHORT
import logging
import threading
import time
from collections import defaultdict
from datetime import datetime, timezone
from typing import Dict, List, Optional

from fastapi import APIRouter, Depends, Header, HTTPException, Request, status
from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

from domain import mask_email
from ratelimit import wait_words
from records import USER_PREFS
from store import ROLES, STORE, LoginSession, Tenant, User, hash_secret, verify_password

logger = logging.getLogger("cyberlogix.accounts")

router = APIRouter(prefix="/api/accounts", tags=["Operator Accounts"])

MIN_PASSWORD_LENGTH = 10

# Login throttling. A shared in-process window is enough for a single
# instance and costs nothing; a distributed deployment would move this to
# the same store the sessions live in.
#
# Failures are counted three ways. Per address *and* caller is the tight
# one: it stops guessing one person's password, but only for whoever is
# guessing. Counting per address alone (as this used to) let anybody lock
# the real owner out for as long as they liked by typing a wrong password
# eight times every five minutes. Per caller catches one machine trying a
# common password against many addresses. The looser per-address count
# answers wrong guesses spread across many machines with 429, but never
# turns away the right password: a stranger with a handful of addresses
# could otherwise keep the owner of a monitoring product, who may need to
# acknowledge an alarm, out of it at will.
MAX_LOGIN_ATTEMPTS = 8
MAX_LOGIN_ATTEMPTS_PER_CALLER = 30
MAX_LOGIN_ATTEMPTS_PER_ADDRESS = 50
LOGIN_WINDOW_SECONDS = 300
_login_attempts: Dict[str, List[float]] = defaultdict(list)
_login_lock = threading.Lock()


def _login_keys(email: str, caller: str) -> Dict[str, int]:
    """The counts checked before the password: these refuse outright."""
    return {
        f"pair:{email}|{caller}": MAX_LOGIN_ATTEMPTS,
        f"caller:{caller}": MAX_LOGIN_ATTEMPTS_PER_CALLER,
    }


def _recent(key: str, now: float) -> List[float]:
    recent = [t for t in _login_attempts.get(key, ()) if now - t < LOGIN_WINDOW_SECONDS]
    if recent:
        _login_attempts[key] = recent
    else:
        _login_attempts.pop(key, None)
    return recent


def _sweep(now: float) -> None:
    """Forget windows that have run out, so the table cannot grow for ever."""
    if len(_login_attempts) > 5000:
        for key in list(_login_attempts):
            _recent(key, now)


def _throttle(key: str, limit: int = MAX_LOGIN_ATTEMPTS) -> None:
    """Reject a caller that has failed too often in the recent window."""
    now = time.monotonic()
    _sweep(now)
    recent = _recent(key, now)
    if len(recent) >= limit:
        oldest = min(recent)
        wait = int(LOGIN_WINDOW_SECONDS - (now - oldest)) + 1
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Too many failed sign-in attempts. Try again in {wait_words(wait)}.",
            headers={"Retry-After": str(wait)},
        )


def _record_failure(key: str) -> None:
    _login_attempts[key].append(time.monotonic())


def _clear_failures(key: str) -> None:
    _login_attempts.pop(key, None)


class UserCreate(BaseModel):
    email: EmailStr
    full_name: str = Field(..., min_length=1, max_length=120)
    password: str = Field(..., min_length=MIN_PASSWORD_LENGTH, max_length=200)
    role: str = Field("operator", description="owner, operator or viewer")


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1, max_length=200)


class RoleChange(BaseModel):
    role: str = Field(..., description="owner, operator or viewer")


class PasswordChange(BaseModel):
    current_password: str = Field(..., min_length=1, max_length=200)
    new_password: str = Field(..., min_length=MIN_PASSWORD_LENGTH, max_length=200)


class ResetRedeem(BaseModel):
    token: str = Field(..., min_length=1, max_length=200)
    new_password: str = Field(..., min_length=MIN_PASSWORD_LENGTH, max_length=200)


def _validate_role(role: str) -> str:
    key = (role or "").strip().lower()
    if key not in ROLES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unknown role. Allowed roles: {list(ROLES)}",
        )
    return key


def require_session(
    authorization: Optional[str] = Header(
        None, description="Bearer <session token> issued by /api/accounts/login."
    ),
) -> LoginSession:
    """Resolve the signed-in operator's session from the Authorization header."""
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing bearer token. Sign in at /api/accounts/login.",
        )

    from auth import _bearer

    token = _bearer(authorization)
    session = STORE.session_by_token(token) if token else None
    if session is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session token is invalid or expired. Sign in again.",
        )
    return session


def require_operator(session: LoginSession = Depends(require_session)) -> User:
    """The signed-in user. Says who they are, not whether they have paid.

    This used to refuse anyone whose licence was not active, which put a
    billing check on the identity layer and produced a deadlock: an
    expired trial could not sign in, so it could not reach the page that
    would have taken its money. The customer's only route back was to
    email somebody.

    Entitlement is `require_tenant`'s job, and every route that reads or
    changes estate data already asks for it. What stays here is
    suspension, because that is a deliberate act — abuse, fraud, or the
    customer's own request — rather than a bill nobody got round to.
    """
    from auth import licence_state

    user = STORE.get_user(session.user_id)
    if user is None or not STORE.person_active(user):
        STORE.revoke_session(session.token)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="This account is no longer active.",
        )

    tenant = STORE.get_tenant(user.tenant_id)
    if tenant is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Unknown tenant."
        )
    if licence_state(tenant) == "suspended":
        raise HTTPException(
            status_code=status.HTTP_402_PAYMENT_REQUIRED,
            detail=f"License for {tenant.company_name} is suspended.",
        )
    return user


def require_role(required: str):
    """Build a dependency asserting at least `required` privilege."""

    def _dependency(user: User = Depends(require_operator)) -> User:
        if not user.can(required):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=(
                    f"This action needs the '{required}' role; "
                    f"{user.email} is a '{user.role}'."
                ),
            )
        return user

    return _dependency


def tenant_of(user: User) -> Tenant:
    tenant = STORE.get_tenant(user.tenant_id)
    if tenant is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Tenant not found."
        )
    return tenant


def audit(user: User, action: str, detail: str) -> None:
    """Write one durable record of what this operator just did."""
    STORE.record_audit(
        tenant_id=user.tenant_id,
        actor=f"{user.full_name} <{user.email}>",
        actor_role=user.role,
        action=action,
        detail=detail,
    )


# The first user of a tenant is created with the tenant API key (there is no
# operator yet to authorise it); every later one needs an owner.
from auth import require_tenant  # noqa: E402


@router.post("/bootstrap", status_code=status.HTTP_201_CREATED)
def bootstrap_owner(payload: UserCreate, tenant: Tenant = Depends(require_tenant)):
    """Create a tenant's first operator, using the tenant API key.

    Only works while the tenant has no users; after that, an owner invites
    the rest so a leaked API key cannot mint new humans.
    """
    if STORE.users_for(tenant.tenant_id):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                "This tenant already has operators. An owner must invite "
                "further users via POST /api/accounts/users."
            ),
        )

    if STORE.user_by_email(str(payload.email)) is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="That email address is already registered.",
        )

    user = STORE.create_user(
        tenant_id=tenant.tenant_id,
        email=str(payload.email),
        full_name=payload.full_name,
        role="owner",
        password=payload.password,
    )
    STORE.record_audit(
        tenant_id=tenant.tenant_id,
        actor=f"{user.full_name} <{user.email}>",
        actor_role="owner",
        action="account.bootstrap",
        detail="First owner created with the tenant API key.",
    )
    return user.public()


@router.post("/login")
def login(payload: LoginRequest, request: Request):
    """Exchange an email and password for a bearer session token."""
    import signup

    address = str(payload.email).strip().lower()
    keys = _login_keys(address, signup.caller_key(request))
    # Every key is recorded before the password is checked, and handed back
    # on success. Checking first and recording after would let a burst of
    # parallel guesses all read the same count and all get through.
    with _login_lock:
        for key, limit in keys.items():
            _throttle(key, limit)
        for key in keys:
            _record_failure(key)

    user = STORE.user_by_email(str(payload.email))

    # Verify against a decoy hash when the user is unknown so a wrong email
    # and a wrong password take the same time to answer.
    stored = user.password_hash if user else "scrypt$00$00"
    correct = verify_password(payload.password, stored)

    # Removed from every business they had: nothing left to sign in to. The
    # same answer as a wrong password, so it says nothing about the account.
    if user is None or not correct or not STORE.open_logins_of(user):
        logger.warning("Failed login for %s", mask_email(payload.email))
        with _login_lock:
            spread = f"address:{address}"
            over = len(_recent(spread, time.monotonic())) >= MAX_LOGIN_ATTEMPTS_PER_ADDRESS
            _record_failure(spread)
        if over:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many failed sign-in attempts. Try again in a few minutes.",
                headers={"Retry-After": str(LOGIN_WINDOW_SECONDS)},
            )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email or password is incorrect.",
        )

    # Right password: this attempt was not a failure, and the pair starts
    # over. The wider counts keep their history, so somebody who knows one
    # password cannot use it to wipe the record of guesses at others.
    with _login_lock:
        for key in keys:
            if _login_attempts.get(key):
                _login_attempts[key].pop()
        _clear_failures(f"pair:{address}|{signup.caller_key(request)}")

    # Signing in survives a lapse. Somebody whose trial ended has to be
    # able to get in and buy something; locking them out is how a finished
    # trial becomes a lost customer rather than a paying one.
    from auth import licence_state

    # Somebody with several businesses lands in the one they had open
    # last, if they still can: each business's record of them notes when
    # it was last opened, by signing in or by switching to it. Signing in
    # used to land in the first business every time, so somebody who
    # spent their day in their third business switched to it again after
    # every sign-in. A suspension in one business must not lock its owner
    # out of the others.
    openable = []
    for record in STORE.logins_of(user):
        tenant = STORE.get_tenant(record.tenant_id)
        if (
            not record.disabled
            and tenant is not None
            and licence_state(tenant) != "suspended"
        ):
            openable.append((record, tenant))
    if not openable:
        raise HTTPException(
            status_code=status.HTTP_402_PAYMENT_REQUIRED,
            detail="The license for this account is not active.",
        )
    never = datetime.min.replace(tzinfo=timezone.utc)
    # max() keeps the first of equals, so with nothing opened yet it is
    # still the first business, as before.
    user, tenant = max(openable, key=lambda pair: pair[0].last_login_at or never)

    session = STORE.start_session(user)
    audit(user, "account.login", "Signed in to the console.")
    return {
        "token": session.secret,
        "expires_at": session.expires_at.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "user": user.public(),
        "tenant": tenant.public(sensor_count=STORE.seat_count(tenant.tenant_id)),
    }


@router.post("/logout")
def logout(session: LoginSession = Depends(require_session)):
    """Revoke the calling session token."""
    user = STORE.get_user(session.user_id)
    if user is not None:
        audit(user, "account.logout", "Signed out.")
    STORE.revoke_session(session.token)
    return {"message": "Signed out."}


@router.get("/me")
def whoami(user: User = Depends(require_operator)):
    """The signed-in operator, their tenant, and their own screen settings
    (`prefs`, saved on the person's sign-in so they follow them)."""
    tenant = tenant_of(user)
    return {
        "user": user.public(),
        "tenant": tenant.public(sensor_count=STORE.seat_count(tenant.tenant_id)),
        "prefs": dict(STORE.person_of(user).prefs),
    }


class PrefsChange(BaseModel):
    """Screen settings to save: only the names records.USER_PREFS lists."""

    model_config = ConfigDict(extra="forbid")

    today_intro: Optional[str] = Field(
        None, description="/today's \"What this is\": 'open' or 'closed'.")

    @field_validator("today_intro")
    @classmethod
    def known_value(cls, value):
        if value is not None and value not in USER_PREFS["today_intro"]:
            raise ValueError("today_intro must be 'open' or 'closed'")
        return value


@router.post("/me/prefs")
def save_prefs(payload: PrefsChange, user: User = Depends(require_operator)):
    """Save the person's own screen settings, for every device they use.

    On the person's sign-in, not the business they have open, and nothing
    about anybody else: a viewer may save their own."""
    person = STORE.person_of(user)
    changes = {k: v for k, v in payload.model_dump().items() if v is not None}
    STORE.set_user_prefs(person, changes)
    return {"prefs": dict(person.prefs)}


@router.post("/me/password")
def change_password(
    payload: PasswordChange,
    user: User = Depends(require_operator),
    session: LoginSession = Depends(require_session),
):
    """Change your own password. Every other session, in every business, is
    signed out, and any reset link still outstanding stops working: somebody
    changing a password they think is known to someone else wants exactly
    that, and a session left open elsewhere would defeat it."""
    # One password per person, whichever of their businesses is open.
    person = STORE.person_of(user)
    # A stolen session must not be a free way to guess the password, now that
    # the right guess also signs every other session out.
    guard = f"pwchange:{person.user_id}"
    with _login_lock:
        _throttle(guard, MAX_LOGIN_ATTEMPTS)
    if not verify_password(payload.current_password, person.password_hash):
        with _login_lock:
            _record_failure(guard)
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Current password is incorrect.",
        )
    STORE.set_user_password(person, payload.new_password)
    signed_out = STORE.revoke_sessions_of(person, keep=session.token)
    audit(user, "account.password_changed", "Changed their own password.")
    return {
        "message": "Password updated. Every other session was signed out.",
        "other_sessions_signed_out": signed_out,
    }


@router.get("/users")
def list_users(user: User = Depends(require_operator)):
    """Everyone with access to this tenant."""
    people = STORE.users_for(user.tenant_id)
    return {"count": len(people), "users": [u.public() for u in people]}


@router.post("/users", status_code=status.HTTP_201_CREATED)
def invite_user(payload: UserCreate, owner: User = Depends(require_role("owner"))):
    """Add an operator to this tenant. Owners only."""
    role = _validate_role(payload.role)

    existing = STORE.user_by_email(str(payload.email))
    if existing is not None:
        # Somebody who already has a Kryozyn sign-in. This used to link
        # them in on the spot, which let any business attach itself to a
        # stranger's sign-in by knowing their email, told the inviter the
        # person's real name, and (with a sign-in an owner had made up for
        # an address they did not control) let that owner into every
        # business later added to it. Now the person has to agree: the
        # owner makes a join code, and the person enters it from their own
        # account. The answer does not repeat anything about them.
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                f"That email already has a {APP_SHORT} sign-in. Make a join code "
                "and give it to them; they add your business from their own account."
            ),
        )

    created = STORE.create_user(
        tenant_id=owner.tenant_id,
        email=str(payload.email),
        full_name=payload.full_name,
        role=role,
        password=payload.password,
        # The owner chose it, so the owner knows it: the person is asked to
        # set their own, and cannot join other businesses until they do.
        password_from_owner=True,
    )
    audit(owner, "account.invited", f"Added {created.email} as {role}.")
    return created.public()


@router.post("/users/{user_id}/role")
def change_role(
    user_id: str, payload: RoleChange, owner: User = Depends(require_role("owner"))
):
    """Change an operator's role. An owner cannot demote themselves."""
    role = _validate_role(payload.role)
    target = STORE.get_user(user_id)

    if target is None or target.tenant_id != owner.tenant_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="No such user."
        )

    if target.user_id == owner.user_id and role != "owner":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                "You cannot remove your own owner role. Promote another owner "
                "first, so the tenant is never left without one."
            ),
        )

    # Never the last owner (3.50.0, now that the console changes a role in
    # place): somebody must always be able to run the business.
    if target.role == "owner" and role != "owner":
        owners = [u for u in STORE.users_for(owner.tenant_id)
                  if u.role == "owner" and not u.disabled and u.user_id != target.user_id]
        if not owners:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="That is the business's only owner. Make someone else an owner first.",
            )

    previous = target.role
    if previous == role:
        return target.public()
    STORE.set_user_role(target, role)
    audit(owner, "account.role_changed", f"{target.email}: {previous} -> {role}.")
    return target.public()


@router.post("/users/{user_id}/disable")
def disable_user(user_id: str, owner: User = Depends(require_role("owner"))):
    """Revoke an operator's access immediately."""
    target = STORE.get_user(user_id)

    if target is None or target.tenant_id != owner.tenant_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="No such user."
        )

    if target.user_id == owner.user_id:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="You cannot disable your own account.",
        )

    STORE.set_user_disabled(target, True)
    audit(owner, "account.disabled", f"Disabled {target.email}.")
    return target.public()


@router.post("/users/{user_id}/reset")
def issue_reset(user_id: str, owner: User = Depends(require_role("owner"))):
    """Issue a one-time password reset for someone who is locked out.

    The token is returned once, for the owner to hand over out of band. Only
    its hash is stored, so a copy of the database cannot replay it.
    """
    target = STORE.get_user(user_id)
    if target is None or target.tenant_id != owner.tenant_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="No such user."
        )
    if target.linked_to is not None or len(STORE.logins_of(target)) > 1:
        # Their password belongs to their sign-in, which they also use for
        # other businesses. Resetting it from here would let one business's
        # owner take over somebody's access to every business they have,
        # including that person's own. That held for linked records before;
        # it holds for the sign-in record too, which merely lives here.
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                f"{target.email} signs in with their own {APP_SHORT} login, "
                "which this business does not manage. They can reset it "
                "themselves from the sign-in page."
            ),
        )

    token = STORE.issue_reset(target, by_owner=True)
    audit(owner, "account.reset_issued", f"Issued a password reset for {target.email}.")
    return {
        "reset_token": token,
        "user": target.public(),
        "expires_in_hours": 24,
        "message": (
            "Give this token to the user out of band. It is shown once, works "
            "once, and expires in 24 hours."
        ),
    }


class ForgotPassword(BaseModel):
    """Just an address. Deliberately the only field.

    Anything else — a tenant id, a company name — would be a second thing
    an attacker could probe, and a second thing a locked-out customer
    could get wrong while already frustrated.
    """

    model_config = ConfigDict(extra="forbid")

    email: EmailStr


# A forgotten password is one request per address per window. Higher and
# the endpoint is a way to mail-bomb somebody; lower and a customer who
# does not see the first message cannot ask for a second.
FORGOT_PER_ADDRESS_PER_HOUR = 3
FORGOT_WINDOW_SECONDS = 3600
_forgot_attempts: Dict[str, List[float]] = defaultdict(list)


def reset_rate_limits() -> None:
    """Clear the forgot-password window. For tests."""
    _forgot_attempts.clear()


@router.post("/forgot")
def forgot_password(payload: ForgotPassword):
    """Email a reset link to somebody who cannot sign in.

    Until this existed, a reset could only be issued by an owner — which
    is exactly the person who cannot ask for one when it is their own
    password that is gone. A single-owner account whose owner forgot
    their password was unreachable forever, and every one of those is a
    customer lost for a reason that has nothing to do with the product.

    The response never says whether the address is on file. An endpoint
    that answers that question is a way to find out who our customers
    are, one guess at a time, and the guess is free.
    """
    address = str(payload.email).strip().lower()

    now = time.monotonic()
    recent = [
        t for t in _forgot_attempts[address]
        if now - t < FORGOT_WINDOW_SECONDS
    ]
    _forgot_attempts[address] = recent
    # Over the limit still gets the same answer as under it. Saying "too
    # many requests" for one address and "check your email" for another
    # answers the enumeration question the response is careful not to.
    if len(recent) < FORGOT_PER_ADDRESS_PER_HOUR:
        _forgot_attempts[address].append(now)
        _send_reset(address)
    else:
        logger.warning(
            "Password reset for %s refused: %d in the last hour.",
            mask_email(address), len(recent),
        )

    return {
        "message": (
            "If that address has an account, a reset link is on its way. "
            "It works once and expires in 24 hours."
        )
    }


def _send_reset(address: str) -> None:
    """Issue and mail a token, if there is anybody to mail it to.

    Silent about every failure by design: the caller must not be able to
    tell an unknown address from a disabled account from a mail host
    having a bad afternoon.
    """
    from mail import PUBLIC_BASE_URL
    from mail import send as send_mail

    user = STORE.user_by_email(address)
    if user is None or not STORE.open_logins_of(user):
        logger.info("Password reset asked for an address with no account.")
        return

    token = STORE.issue_reset(user)
    where = (
        f"{PUBLIC_BASE_URL}/reset?token={token}" if PUBLIC_BASE_URL
        else f"Open /reset and paste this token: {token}"
    )
    tenant = STORE.get_tenant(user.tenant_id)

    send_mail(
        to_address=user.email,
        subject=f"Reset your {APP_SHORT} password",
        body=(
            f"{user.full_name},\n\n"
            f"Somebody asked to reset the password on your {APP_SHORT} "
            f"account{f' for {tenant.company_name}' if tenant else ''}.\n\n"
            f"{where}\n\n"
            "It works once and expires in 24 hours. Using it signs out "
            "every other session on your account, which is what you want "
            "if this was not you.\n\n"
            "If it was not you, and you can still sign in, nothing has "
            "happened — the link above is the only thing that changes "
            "anything, and only whoever is reading this has it."
        ),
        # The token is in the key, so asking three times produces three
        # different links rather than one email and two silences.
        # Its hash, not a slice of it: the key is kept long after the link
        # is used.
        dedupe_key=f"reset:{hash_secret(token)[:16]}",
        klass="transactional",
        tenant_id=user.tenant_id,
        # The stored copy loses the link once it has been sent.
        sensitive=True,
    )
    STORE.record_audit(
        tenant_id=user.tenant_id,
        actor=f"{user.full_name} <{user.email}>",
        actor_role=user.role,
        action="account.reset_requested",
        detail="A password reset link was sent to the address on file.",
    )


@router.post("/reset")
def redeem_reset(payload: ResetRedeem):
    """Set a new password with a reset token. No sign-in required."""
    user = STORE.redeem_reset(payload.token, payload.new_password)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="That reset token is invalid, already used, or expired.",
        )

    STORE.record_audit(
        tenant_id=user.tenant_id,
        actor=f"{user.full_name} <{user.email}>",
        actor_role=user.role,
        action="account.password_reset",
        detail="Password set with a reset token; existing sessions revoked.",
    )
    return {
        "message": "Password updated. Sign in with your new password.",
        "user": user.public(),
    }


@router.get("/audit")
def audit_trail(limit: int = 100, user: User = Depends(require_operator)):
    """Who did what, newest first. Durable across restarts."""
    limit = max(1, min(limit, 500))
    entries = STORE.audit_for(user.tenant_id, limit=limit)
    return {"count": len(entries), "entries": [e.public() for e in entries]}
