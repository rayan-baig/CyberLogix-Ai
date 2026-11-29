"""The front door: how a stranger becomes a customer without asking anyone.

Every call to action on the landing page — "Start on Growth", "Open the
console", the plan cards, the closing button — pointed at `/console`,
which is a password field. A prospect who had read the whole page, agreed
with all of it and wanted to pay had no way to do so. The only path into
the product ran through somebody manually POSTing to
`/api/licenses/tenants`, which means the company could only ever have as
many customers as its founder had mornings.

That endpoint was also wide open. Unauthenticated, unthrottled, and it
took the plan as a parameter — so anyone who read the API docs could mint
themselves an unlimited Enterprise licence, for free, in a loop. It could
not be advertised because it could not be defended.

Both halves are fixed here:

* **This module** is the public door. It creates a *trial* — the plan is
  not a field a caller can set — bootstraps the owner, signs them in, and
  hands back everything needed to send a first reading in under a minute.
  It is rate limited per caller and in total.

* **`licenses.py`** keeps the provisioning endpoint for the flows that
  need it, but a paid plan now requires the provisioning key. An
  unconfigured deployment cannot be farmed for free Enterprise accounts.

No demo data is seeded into a real account. Fake sensors in a live estate
either look like the customer's own equipment or start reporting
themselves offline into the compliance log, and a monitoring product whose
first act is a false alarm has taught the wrong lesson. What the response
carries instead is the exact command that puts a *real* reading through
their own estate, so the first thing they see working is the product.
"""

from __future__ import annotations

from brand import APP_SHORT
import logging
import os
import threading
import time
from collections import defaultdict
from typing import Any, Deque, Dict, List, Optional

from collections import deque

from fastapi import APIRouter, HTTPException, Request, status
from pydantic import BaseModel, EmailStr, Field, field_validator

import phones
from accounts import MIN_PASSWORD_LENGTH
from ratelimit import wait_words
from domain import mask_email
from store import INDUSTRY_PROFILES, PLAN_TIERS, STORE, iso, utc_now

logger = logging.getLogger("cyberlogix.signup")

router = APIRouter(prefix="/api/signup", tags=["Sign-up"])

# The public door only ever opens onto a trial. Not a default a caller can
# override — the field does not exist. Moving to a paid plan is a decision
# with a contract attached, and it happens through /api/contracts.
PUBLIC_PLAN = "trial"

# Per-caller and total ceilings, per hour. Generous enough that a real
# person retrying a typo never meets them, low enough that a script cannot
# fill the database overnight.
SIGNUPS_PER_CALLER_PER_HOUR = 3
SIGNUPS_TOTAL_PER_HOUR = 60
RATE_WINDOW_SECONDS = 3600

# Whether to believe X-Forwarded-For. Off by default, and that default is
# the important one: a forwarded header the deployment does not actually
# set is attacker-controlled, so trusting it turns the per-caller limit
# into no limit at all. Behind a load balancer that overwrites the header,
# set this to 1. The total ceiling holds either way, which is why there is
# a total ceiling.
TRUST_PROXY_HEADER = os.environ.get("CYBERLOGIX_TRUST_PROXY_HEADER", "") == "1"

_lock = threading.Lock()
_by_caller: Dict[str, List[float]] = defaultdict(list)
_all: Deque[float] = deque()


def caller_key(request: Request) -> str:
    if TRUST_PROXY_HEADER:
        # The LAST entry: the one our own proxy added for the connection it
        # actually received. Anything to its left was sent by the caller and
        # can say anything; taking the first one let a client pick its own
        # identity and step around every per-caller limit.
        parts = [p.strip() for p in (request.headers.get("x-forwarded-for") or "").split(",") if p.strip()]
        if parts:
            return parts[-1]
    client = request.client
    return client.host if client else "unknown"


def _prune(bucket, now: float) -> None:
    while bucket and now - bucket[0] >= RATE_WINDOW_SECONDS:
        bucket.popleft() if isinstance(bucket, deque) else bucket.pop(0)


def check_rate(request: Request) -> None:
    """Refuse a caller, or the world, that is signing up too fast.

    Counted and recorded under one lock. Checking and then recording in two
    steps would let a burst of concurrent requests all read the same count
    and all decide they were under the limit — which is exactly the shape
    of traffic a script produces.
    """
    key = caller_key(request)
    now = time.monotonic()
    with _lock:
        mine = _by_caller[key]
        _prune(mine, now)
        _prune(_all, now)

        if len(mine) >= SIGNUPS_PER_CALLER_PER_HOUR:
            wait = int(RATE_WINDOW_SECONDS - (now - mine[0])) + 1
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=(
                    f"{SIGNUPS_PER_CALLER_PER_HOUR} trials have already been "
                    f"started from here in the last hour. Try again in "
                    f"{wait_words(wait)}, or get in touch and we will set the "
                    "account up directly."
                ),
                headers={"Retry-After": str(wait)},
            )
        if len(_all) >= SIGNUPS_TOTAL_PER_HOUR:
            wait = int(RATE_WINDOW_SECONDS - (now - _all[0])) + 1
            logger.error(
                "Global sign-up ceiling hit: %d in the last hour. This is "
                "either very good news or an attack.",
                len(_all),
            )
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=(
                    "Sign-ups are temporarily rate limited. Try again "
                    f"in {wait_words(wait)}."
                ),
                headers={"Retry-After": str(wait)},
            )

        mine.append(now)
        _all.append(now)


def reset_rate_limits() -> None:
    """Empty the windows. For tests, and for a deliberate operator reset."""
    with _lock:
        _by_caller.clear()
        _all.clear()


# The domains kept for examples (RFC 2606), refused at sign-up (3.52.0).
RESERVED_EXAMPLE_DOMAINS = ("example.com", "example.org", "example.net")
EXAMPLE_EMAIL_WORDS = "Please use a real email address you can get mail at."


class SignupRequest(BaseModel):
    """Everything needed to become a customer, and nothing else.

    There is deliberately no `plan` field. A public caller cannot choose
    what they are given.
    """

    # 3.52.0: example.com, example.org and example.net (and anything under
    # them) are reserved for examples (RFC 2606): no mail is ever read
    # there, so a business signed up on one could never get its alerts'
    # mail or reset its password. The validator let them through; the
    # same plain sentence as any made-up address says so. The demo
    # account and seed data are made directly, not through sign-up.
    @field_validator("email")
    @classmethod
    def _not_an_example_domain(cls, value: str) -> str:
        domain = str(value).rsplit("@", 1)[-1].strip().lower().rstrip(".")
        if any(domain == d or domain.endswith("." + d) for d in RESERVED_EXAMPLE_DOMAINS):
            raise ValueError(EXAMPLE_EMAIL_WORDS)
        return value

    company_name: str = Field(..., min_length=1, max_length=160)
    full_name: str = Field(..., min_length=1, max_length=120)
    email: EmailStr
    password: str = Field(..., min_length=MIN_PASSWORD_LENGTH, max_length=200)
    contact_phone: str = Field(..., min_length=5, max_length=40)
    # The country picked beside the mobile number (3.49.0), an ISO code
    # (phones.COUNTRIES). A number typed with no + is read in it, and the
    # business keeps it for the numbers it adds later.
    phone_country: Optional[str] = Field(None, max_length=2)
    # The browser's own time zone (3.50.0), an IANA name. Outside the US it
    # becomes the business's clock and readings start in °C; in the US
    # nothing changes (°F, and the reader's own clock).
    time_zone: Optional[str] = Field(None, max_length=64)
    industry_vertical: Optional[str] = Field(
        None, description="Which sector, so the console opens on the right limits."
    )
    referral_code: Optional[str] = Field(
        None, max_length=40,
        description=(f"A code from a business that already uses {APP_SHORT}, "
                     "or from an insurance partner, which makes the trial "
                     "longer; or the founding member code, which takes a "
                     "percentage off the first months' bills."),
    )


# The kinds of business most people signing up actually run, first in the
# picker and in their own words. Each is one of the sectors underneath: a
# shop's fridges are a kitchen's fridges, and a clinic's vaccine fridge is
# a pharmacy's. Chosen here, the sector key is what is stored.
#
# 3.48.0: the names are short enough for a 320px phone's picker ("Clinic
# (doctor, dentist, vet or vacc..." was cut off); the detail is the hint
# under the picker, shown for the one chosen. Keys and sectors unchanged.
COMMON_KINDS = [
    {"key": "restaurant", "name": "Restaurant or café", "sector": "restaurant",
     "hint": "A restaurant, café, bar or bakery: food fridge and freezer limits to start."},
    {"key": "shop", "name": "Shop or grocery", "sector": "restaurant",
     "hint": "A shop, grocery or convenience store: food fridge and freezer limits to start."},
    {"key": "pharmacy", "name": "Pharmacy", "sector": "pharmacy",
     "hint": "A pharmacy's vaccine and medicine fridges: their own limits to start."},
    {"key": "clinic", "name": "Clinic or vet", "sector": "pharmacy",
     "hint": "A doctor's, dentist's or vet's practice, or a vaccine clinic: vaccine fridge limits to start."},
]
# At the end of "Something else", for florists, caterers, bakeries with a
# shop, ice cream parlours and every other business not named: the food
# fridge and freezer limits (41°F and 10°F, 20 and 30 minutes' wait),
# which suit any cold room of flowers or food. Changeable per fridge.
OTHER_KIND = {"key": "other", "name": "Other / not listed", "sector": "restaurant",
              "hint": "A florist, a caterer or anything else: food fridge and freezer limits to start, changeable per unit."}
_KIND_TO_SECTOR = {k["key"]: k["sector"] for k in COMMON_KINDS + [OTHER_KIND]}


def signup_defaults(country: Optional[str], time_zone: Optional[str]):
    """(temperature unit, business time zone) for a new business (3.50.0).

    A UK sign-up (London's clock, a UK mobile) opened on °F with the
    rotation's clock suggesting New York. Outside the US, by the country
    picked or the browser's clock, readings start in °C and the browser's
    clock is the business's; in the US, °F and no clock saved, as always.
    A zone this server doesn't know is ignored."""
    import oncall

    zone = (time_zone or "").strip()
    try:
        if zone:
            oncall.zone(zone)
    except ValueError:
        zone = ""
    neutral = {"UTC", "Etc/UTC", "GMT", "Etc/GMT", "Universal", "Zulu"}
    zone_country = phones.country_for_zone(zone) if zone and zone not in neutral else None
    outside = bool((country and country != "US")
                   or (zone and zone not in neutral and zone_country != "US"))
    if not outside:
        return "F", ""
    return "C", zone


@router.get("/sectors")
def sectors():
    """What to offer in the sector picker, and the trial's shape."""
    from founders import public_offer as founder_offer
    from pricing import (REFERRAL_TRIAL_DAYS, chain_words, starter_terms,
                         yearly_terms)

    tier = PLAN_TIERS[PUBLIC_PLAN]
    return {
        "plan": PUBLIC_PLAN,
        "plan_name": tier["name"],
        "trial_days": tier["term_days"],
        # With a friend's referral code the trial is this long instead.
        "referral_trial_days": max(REFERRAL_TRIAL_DAYS, tier["term_days"]),
        "max_sensors": tier["max_sensors"],
        # What a small cafe or shop can move onto after the trial.
        "starter": starter_terms(),
        # How paying works once the trial is over, from pricing.py: two
        # months free on a yearly plan, and the chain discounts.
        "yearly": yearly_terms(),
        "chain_discounts": chain_words(),
        # The founding member code, when there is one open (founders.py).
        # None when it is off, and then nothing is said about it.
        "founder": founder_offer(),
        "min_password_length": MIN_PASSWORD_LENGTH,
        # The country picker beside the mobile number (3.49.0): each country
        # with its code, and the usual country of a time zone, so the
        # browser's own zone picks the first choice.
        "phones": {"countries": phones.countries(), "zones": phones.zone_countries(),
                   "default": phones.DEFAULT_COUNTRY},
        # Shown first, in plain words; every sector follows under "Other".
        "common": [{"key": k["key"], "name": k["name"], "sector": k["sector"],
                    "hint": k["hint"]}
                   for k in COMMON_KINDS],
        # Last in the "Something else" list.
        "other": dict(OTHER_KIND),
        "sectors": [
            {
                "key": key,
                "name": profile["name"],
                "slogan": profile.get("slogan", ""),
            }
            for key, profile in sorted(
                INDUSTRY_PROFILES.items(), key=lambda kv: kv[1]["name"]
            )
        ],
    }


@router.get("/phone-check")
def phone_check(phone: str = "", country: Optional[str] = None):
    """A mobile number as it will be texted, while it is typed (3.49.0):
    "We'll text +44 7700 900123", or why it can't be texted. Saves nothing;
    sign-up and Who gets alerts check it again when it is saved."""
    return phones.check(phone[:40], country)


@router.post("", status_code=status.HTTP_201_CREATED)
def start_trial(payload: SignupRequest, request: Request):
    """Create a trial estate, its owner, and a signed-in session.

    One call rather than three. The old sequence — onboard the tenant, then
    bootstrap an owner with the returned API key, then log in — is fine for
    a script and hopeless for a form: a browser that dies between step one
    and step two leaves a tenant nobody can sign into and an API key on the
    floor.
    """
    check_rate(request)

    email = str(payload.email).strip().lower()
    if STORE.user_by_email(email) is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                "That email address already has an account. Sign in at "
                "/console, or reset the password if it has been forgotten."
            ),
        )

    vertical = (payload.industry_vertical or "").strip().lower()
    # The kind they picked ("shop", "other"), kept beside the sector it is
    # watched as, so the console can name its limits for them.
    kind = vertical if vertical in _KIND_TO_SECTOR else None
    vertical = _KIND_TO_SECTOR.get(vertical, vertical)
    if vertical and vertical not in INDUSTRY_PROFILES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"'{payload.industry_vertical}' is not a sector we cover. "
                f"Choose one of {sorted(INDUSTRY_PROFILES)}."
            ),
        )

    # The mobile number as it will be texted (3.49.0): "07700 900123" was
    # saved as typed and became the alert contact. Read in the country
    # picked beside it; refused, with why, when it can't be made whole.
    country = phones.known_country(payload.phone_country) or phones.DEFAULT_COUNTRY
    try:
        contact_phone = phones.normalize(payload.contact_phone, country)
    except phones.PhoneError as err:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(err))
    country = phones.known_country(payload.phone_country) or phones.country_of(contact_phone) or country
    unit, zone = signup_defaults(country, payload.time_zone)

    # Checked before anything is made: a code that is wrong or is the
    # caller's own is said so, and nothing is left behind.
    referrer = None
    partner = None
    founder = False
    code = (payload.referral_code or "").strip()
    if code:
        import founders
        import insurers
        import referrals

        # One box takes any of three: a friend's code (FRIEND-...) or an
        # insurance partner's (PARTNER-...), which give the same longer
        # trial; or the founding member code, which takes a percentage off
        # the first bills instead (founders.py).
        if founders.matches(code):
            founders.check(code)
            founder = True
        elif insurers.is_partner_code(code):
            partner = insurers.check_at_signup(code, email)
        else:
            referrer = referrals.check_at_signup(code, email, contact_phone)

    tenant = STORE.create_tenant(
        company_name=payload.company_name.strip(),
        contact_name=payload.full_name.strip(),
        contact_phone=contact_phone,
        contact_email=email,
        plan=PUBLIC_PLAN,
        industry_vertical=vertical or None,
        business_kind=kind,
        country=country,
        temperature_unit=unit,
        time_zone=zone,
    )

    try:
        user = STORE.create_user(
            tenant_id=tenant.tenant_id,
            email=email,
            full_name=payload.full_name.strip(),
            role="owner",
            password=payload.password,
        )
        session = STORE.start_session(user)
    except Exception:
        # A tenant with no owner is unreachable: nobody can sign in, and it
        # sits in the fleet being counted forever. Undo it rather than
        # leave one behind on every failed sign-up.
        logger.exception("Sign-up failed after the tenant was created; undoing.")
        STORE.delete_tenant(tenant.tenant_id)
        raise

    # The sign-up page says, above the button, that starting a trial
    # accepts the agreement and the privacy statement. Nothing recorded
    # that, so the claim was true of the customer and false of us: the
    # terms themselves promise the acceptance is kept as a hash of the
    # exact text, and there was no such record for anybody who came in
    # through the front door.
    record_acceptance(tenant, user)

    if referrer is not None:
        import referrals

        referrals.record_signup(tenant, referrer, code)
    if partner is not None:
        import insurers

        insurers.record_signup(tenant, partner)
    founder_words = ""
    if founder:
        import founders

        founders.apply(tenant, code, "signup")
        founder_words = f" {founders.words()}."

    import usage

    usage.count("signups")

    STORE.record_audit(
        tenant_id=tenant.tenant_id,
        actor=f"{user.full_name} <{user.email}>",
        actor_role="owner",
        action="account.signed_up",
        detail=(
            f"Self-serve trial started for {tenant.company_name}"
            + (f" ({INDUSTRY_PROFILES[vertical]['name']})." if vertical else ".")
        ),
    )
    logger.info(
        "Trial started: %s (%s) tenant=%s",
        tenant.company_name, mask_email(email), tenant.tenant_id,
    )

    # The one moment they are certainly paying attention. Waiting for the
    # hourly sweep to say hello would spend it. This never raises and
    # never blocks the sign-up: an account that exists matters more than
    # a greeting that arrived.
    send_welcome(tenant)

    tier = PLAN_TIERS[PUBLIC_PLAN]
    example_vertical = vertical or "restaurant"
    days = max(0, round((tenant.expires_at - tenant.activated_at).total_seconds() / 86400))
    return {
        "message": (
            f"{tenant.company_name} is live on a "
            f"{days or tier['term_days']}-day trial. You are signed in."
            f"{founder_words}"
        ),
        "founder": bool(founder),
        "referred": referrer is not None or partner is not None,
        # The number alerts will go to, as it will be texted (3.49.0), for
        # the done screen: "We'll text +44 7700 900123", and the test text.
        "phone_words": f"We'll text {phones.display(contact_phone)}.",
        "token": session.secret,
        "expires_at": iso(session.expires_at),
        "user": user.public(),
        "tenant": tenant.public(sensor_count=0),
        # Shown once, exactly as the provisioning endpoint does. A sensor
        # cannot report without it and no later endpoint will echo it.
        "api_key": tenant.api_key,
        # The session just created, so the one step that needs a
        # signed-in person is a command they can actually paste.
        "next_steps": first_steps(
            tenant.api_key, example_vertical, bearer_token=session.secret
        ),
    }


def send_welcome(tenant) -> None:
    """Post the four setup commands to the address that just signed up.

    Imported here rather than at module scope so that the public door
    does not drag the whole conversion ladder — and, through it, pricing
    — into its import graph.

    Guarded for the same reason as the acceptance record: the account
    existing is what matters. A mail host having a bad afternoon must not
    turn a successful sign-up into a 500 and a customer who thinks the
    product is broken before they have seen it.
    """
    try:
        from conversion import welcome

        welcome(tenant)
    except Exception:  # noqa: BLE001 - a greeting must never fail a sign-up
        logger.exception(
            "Welcome mail failed for %s; the trial is live regardless.",
            tenant.tenant_id,
        )


def record_acceptance(tenant, user) -> None:
    """Write down which exact text this customer agreed to on the way in.

    Imported here rather than at module scope: `legal` builds its
    documents from half the application, and pulling it in at import time
    would tie the sign-up door to modules it has no other reason to know
    about.

    A failure here must not lose the sign-up. The account existing matters
    more than the record of the click, and the acceptance can be taken
    again from the console — which is exactly what `/api/legal/
    acceptance/status` will start saying if this is missing.
    """
    try:
        import legal

        accepted = legal.current_hashes()
        STORE.record_audit(
            tenant_id=tenant.tenant_id,
            actor=f"{user.full_name} <{user.email}>",
            actor_role="owner",
            action="legal.accepted",
            detail=(
                f"{user.full_name} accepted v{legal.TERMS_VERSION} at "
                "sign-up: "
                + ", ".join(
                    f"{slug}@{digest[:12]}"
                    for slug, digest in sorted(accepted.items())
                )
            ),
        )
    except Exception:  # noqa: BLE001 - the account matters more than the note
        logger.exception(
            "Could not record terms acceptance for %s; the account stands.",
            tenant.tenant_id,
        )


def first_steps(
    api_key: str, vertical: str, bearer_token: Optional[str] = None
) -> Dict[str, Any]:
    """The shortest path from signing up to seeing the product work.

    Real readings on their own estate, not seeded demo sensors. A fake
    freezer in a live account either gets mistaken for a real one or starts
    reporting itself offline into the compliance log — and a monitoring
    product whose first act is a false alarm has taught the wrong lesson
    on day one.

    Every command here has to run with the credential printed in it.
    Step one did not: it sent only the tenant API key at `/api/contacts`,
    which requires an operator role, so the first instruction we gave
    every new customer answered `401 Missing bearer token`. Found by
    running it. The roster is deliberately not editable with a machine
    key — deciding who gets phoned at 3am is a person's decision — so
    the fix is to print the credential that works, and when there is no
    session to print, to send them to the console instead of to a
    command that cannot succeed.
    """
    profile = INDUSTRY_PROFILES[vertical]
    above = profile.get("danger_above")
    below = profile.get("danger_below")

    # A reading safely inside the limits, and one safely outside, whichever
    # side this sector's limit is on. A sector bounded above wants a cold
    # nominal and a hot breach; one bounded below wants the reverse.
    if above is not None and below is not None:
        nominal = round((above + below) / 2, 1)
        breaching = round(above + 20, 1)
    elif above is not None:
        nominal = round(above - 20, 1)
        breaching = round(above + 20, 1)
    elif below is not None:
        nominal = round(below + 20, 1)
        breaching = round(below - 20, 1)
    else:  # pragma: no cover - every profile sets at least one bound
        nominal, breaching = 40.0, 120.0
    return {
        "summary": (
            "Register one sensor, send it a good reading, then send it a "
            "bad one. The second should produce an incident before you have "
            "finished reading this."
        ),
        "steps": [
            {
                "title": "Add somebody to call",
                "detail": (
                    "An alert with nobody on the roster reaches only the "
                    "contact captured at sign-up."
                    + (
                        ""
                        if bearer_token
                        else " The roster needs a signed-in person rather "
                        "than an API key, so this one is a click."
                    )
                ),
                "command": (
                    (
                        "curl -X POST $HOST/api/contacts "
                        f'-H "X-Kryozyn-Key: {api_key}" '
                        f'-H "Authorization: Bearer {bearer_token}" '
                        '-H "Content-Type: application/json" '
                        '-d \'{"full_name":"You","phone":"+15550100",'
                        '"role":"owner"}\''
                    )
                    if bearer_token
                    else None
                ),
                "where": None if bearer_token else "$HOST/console",
            },
            {
                "title": "Register a sensor",
                "detail": (
                    f"One {profile['asset_noun']} on the "
                    f"{profile['name']} limits."
                ),
                "command": (
                    "curl -X POST $HOST/api/licenses/me/sensors "
                    f'-H "X-Kryozyn-Key: {api_key}" '
                    '-H "Content-Type: application/json" '
                    f'-d \'{{"sensor_id":"UNIT-1","industry_vertical":"{vertical}",'
                    '"location_name":"Main site"}\''
                ),
            },
            {
                "title": "Send a normal reading",
                "detail": f"{nominal}\u00b0F is inside the limits, so nothing happens.",
                "command": (
                    "curl -X POST $HOST/api/sensor-pulse "
                    f'-H "X-Kryozyn-Key: {api_key}" '
                    '-H "Content-Type: application/json" '
                    f'-d \'{{"sensor_id":"UNIT-1","temperature_fahrenheit":{nominal}}}\''
                ),
            },
            {
                "title": "Now break it",
                "detail": (
                    f"{breaching}\u00b0F is past the limit. This opens an incident "
                    "and texts the roster."
                ),
                "command": (
                    "curl -X POST $HOST/api/sensor-pulse "
                    f'-H "X-Kryozyn-Key: {api_key}" '
                    '-H "Content-Type: application/json" '
                    f'-d \'{{"sensor_id":"UNIT-1","temperature_fahrenheit":{breaching}}}\''
                ),
            },
        ],
        "then": (
            "Open /console to watch it. Texts and calls need Twilio "
            "credentials configured; everything else works without them."
        ),
        "generated_at": iso(utc_now()),
    }
