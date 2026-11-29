"""The contact form on the help page (3.52.0): a way for anyone to reach a
person.

Pilot answers from the product itself and isn't a person, and a visitor
with no account and no invoice had no way to write to anybody when no
support address was set. The form on /help takes a name, an email and a
message, from anyone:

* **Rate limited.** A person writing a few times gets through; a script
  gets nowhere (ratelimit.Limit, as for the repair partner form).
* **Kept.** Every message is stored here, so none is lost when mail is
  not set up, and the operator lists them (GET /api/help/contact-messages,
  platform admin only).
* **Mailed** to the operator inbox (CYBERLOGIX_OPERATOR_EMAIL) when one is
  set, with the writer's address in the body to reply to. With none set,
  the message waits in the list and the log says so.
* **Never an address of its own.** The page shows the support address
  only when one is configured (helpdesk.support_address).

A filled-in hidden field (people never see it; form-filling scripts do)
is thanked like everyone else and kept nowhere.
"""

from __future__ import annotations

import logging
from typing import Any, Dict, List

from fastapi import APIRouter, Depends, Request, status
from pydantic import BaseModel, ConfigDict, EmailStr, Field

from auth import require_platform_admin
from ratelimit import Limit
from store import STORE, iso, utc_now

logger = logging.getLogger("cyberlogix.contact")

router = APIRouter(prefix="/api/help", tags=["Help"])

KIND = "contact_message"

# A person writes once or twice; a script gets nowhere.
CONTACT_LIMIT = Limit("help-contact", per_caller=5, total=200,
                      window_seconds=3600, words="messages")

THANKS = ("Thank you: your message has reached us. A person reads every "
          "message and replies by email.")


class ContactMessage(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    name: str = Field(..., min_length=1, max_length=120)
    email: EmailStr
    message: str = Field(..., min_length=2, max_length=4000)
    # The hidden field: empty from a person.
    website: str = Field("", max_length=200)


def _mask(address: str) -> str:
    from domain import mask_email

    return mask_email(address)


@router.post("/contact", status_code=status.HTTP_202_ACCEPTED)
def contact(payload: ContactMessage, request: Request) -> Dict[str, str]:
    """Write to a person. Public; rate limited."""
    from digest import OPERATOR_EMAIL
    from mail import send as send_mail

    CONTACT_LIMIT.check(request)
    if payload.website:
        return {"message": THANKS}
    email = str(payload.email).strip().lower()
    row: Dict[str, Any] = {
        "message_id": STORE._next_id("MSG"),
        "name": payload.name,
        "email": email,
        "message": payload.message,
        "received_at": iso(utc_now()),
        "mailed": False,
    }
    if OPERATOR_EMAIL:
        sent = send_mail(
            to_address=OPERATOR_EMAIL,
            subject=f"Contact form: {payload.name}",
            body=(f"{payload.name} wrote through the contact form on the help page.\n\n"
                  f"Reply to: {email}\n\n{payload.message}\n\n"
                  f"Every message is also kept in the list (GET /api/help/contact-messages), "
                  f"as {row['message_id']}."),
            dedupe_key=f"contact-form:{row['message_id']}",
            klass="transactional",
        )
        row["mailed"] = bool(sent.get("sent")) if isinstance(sent, dict) else False
    else:
        logger.warning("No CYBERLOGIX_OPERATOR_EMAIL, so contact message %s was not "
                       "mailed. It is waiting in the list.", row["message_id"])
    STORE._db.put(KIND, row["message_id"], row)
    logger.info("Contact message %s from %s.", row["message_id"], _mask(email))
    return {"message": THANKS}


def all_messages() -> List[Dict[str, Any]]:
    return sorted(STORE._db.all(KIND), key=lambda r: str(r.get("received_at") or ""), reverse=True)


@router.get("/contact-messages", dependencies=[Depends(require_platform_admin)])
def contact_messages() -> Dict[str, Any]:
    """Every message sent through the contact form, newest first."""
    rows = all_messages()
    return {"count": len(rows), "messages": rows}
