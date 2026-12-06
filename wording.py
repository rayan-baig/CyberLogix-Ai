"""What an alert says: the text, the email and the phone call.

Written for the person who reads it at 3am on a lock screen, or hears it
half awake. So, in this order: which unit, where, how far out of range,
what to check, and how to say "I have it". Plain words; no sector jargon,
no "catastrophe", no "telemetry".

The facts are put together here, from the reading itself, and never left
to the model. The model (when there is one) words a single line -- what to
check -- and that line is the first thing cut if the text runs long. The
text has to fit one SMS segment (160 GSM-7 characters): a second segment
doubles the cost of the largest delivery line, and a message split in two
can arrive in the wrong order or half of it not at all. Whatever happens
to the wording, the reading and "Reply 1" are always in the text.
"""

from __future__ import annotations

from brand import APP_NAME, APP_SHORT
from typing import Any, Dict, Optional, Tuple

from domain import INDUSTRY_PROFILES, display_limit, display_temperature

# One GSM-7 segment. notifications.send_sms trims to this as a last resort;
# the text is built to fit it, so nothing that matters is what gets trimmed.
SMS_LIMIT = 160

# The words that make a reply count. Kept short and forgiving: a person
# typing with cold hands sends "ack", "Ack.", "1" or "ok".
ACK_WORDS = ("1", "ACK", "ACKNOWLEDGE", "OK", "YES", "ON IT")

SMS_ACK = "Reply 1 if you are on it."

# Every alert text starts with who sent it (3.35.0), from brand.py:
# "<App>: Walk-in fridge at ...: 63F, 22F above the 41F limit". A text from
# an unknown number that starts "ALERT" reads as spam at 3am, and the name
# takes the place of the word so the trade's own line still fits.
SMS_HEAD = f"{APP_SHORT}: "

# What to check, per trade, in that trade's own words. Short enough that
# the whole text still fits one segment with a long unit name.
ACTIONS = {
    "cybersecurity": "Check the cooling now.",
    "pharmacy": "Check the fridge and stock.",
    "wine_and_art": "Check the climate control.",
    "cannabis": "Check the room's climate now.",
    "restaurant": "Check the door and food now.",
    "logistics": "Check the reefer unit now.",
    "solar_infrastructure": "Check the enclosure cooling.",
    "medical_lab": "Check the cooler and samples.",
    "cryostorage": "Check the tank's nitrogen.",
    "private_aviation": "Check the hangar bay now.",
    "superyacht": "Check engine bay airflow now.",
    "country_club": "Check the kitchen walk-in now.",
}
# Thirty characters at most, so a unit and site with ordinary names, the
# reading, the limit and "Reply 1" still leave room for it.
ACTION_ROOM = 30
DEFAULT_ACTION = "Check it now."

# The model's line is used only if it is one short plain sentence.
MAX_ACTION_CHARACTERS = 60


def _number(value: float) -> str:
    """58.0 -> "58", 4.44 -> "4.4": a person reads a number, not a float."""
    return f"{round(value, 1):g}"


def breach_facts(sensor, temperature_f: float, unit: str) -> Dict[str, Any]:
    """The reading against the limit it crossed, in the account's unit."""
    above, below = sensor.bounds()
    reading = display_temperature(temperature_f, unit)
    if above is not None and temperature_f > above:
        limit_f, direction = above, "above"
    elif below is not None and temperature_f < below:
        limit_f, direction = below, "below"
    else:  # pragma: no cover - only called for a breach
        limit_f, direction = (above if above is not None else below), "outside"
    limit = display_limit(limit_f, unit) if limit_f is not None else None
    # Against the limit as shown, so the two figures in the message agree.
    delta = abs(reading - limit) if limit is not None else None
    return {
        "reading": reading,
        "limit": limit,
        "delta": delta,
        "direction": direction,
        "unit": unit,
    }


def unit_name(sensor) -> str:
    """The unit as the customer named it, with its id so it can be found."""
    location = (getattr(sensor, "location_name", "") or "").strip()
    if not location or location == sensor.sensor_id:
        return sensor.sensor_id
    return f"{location} ({sensor.sensor_id})"


def place_of(sensor, tenant) -> str:
    """The site, or the business when it has no sites.

    The site is what tells somebody on the roster of several stores which
    one to drive to; with no sites, the business name tells somebody on
    the roster of several businesses which one it is.
    """
    from store import STORE

    site = STORE.get_site(sensor.site_id) if getattr(sensor, "site_id", None) else None
    if site is not None and site.name:
        return site.name
    return tenant.company_name


def action_for(sensor) -> str:
    return ACTIONS.get(sensor.industry_vertical, DEFAULT_ACTION)


def clean_action(text: Optional[str]) -> Optional[str]:
    """A model's line, if it is one short plain sentence; otherwise None."""
    from notifications import to_gsm7

    line = to_gsm7((text or "").strip().strip('"'))
    if not line or len(line) > MAX_ACTION_CHARACTERS or "\n" in (text or "").strip():
        return None
    if not line.endswith((".", "!")):
        line += "."
    return line


def action_prompt(sensor, facts: Dict[str, Any], spoken: bool = False) -> str:
    profile = INDUSTRY_PROFILES[sensor.industry_vertical]
    medium = ("one short sentence to be read aloud on a phone call"
              if spoken else "one short sentence for a text message")
    return f"""
    A temperature alarm has gone off. Write {medium}, at most 45
    characters, telling the person on call what to check first.

    Trade: {profile['name']}
    Equipment: {profile['asset_noun']}
    A common cause: {profile['catastrophe']}
    The reading is {facts['direction']} its limit.

    Plain everyday words. No jargon, no exclamation marks, no markdown,
    no quotation marks. Return only the sentence.
    """


def alert_sms(tenant, sensor, temperature_f: float, unit: str,
              action: Optional[str] = None) -> str:
    """The alert text, facts first, inside one segment.

    <App>: Kitchen walk-in (WALKIN-1) at Harbor Grill: 58F, 26F above the
    32F limit. Check the door and the food now. Reply 1 if you are on it.
    """
    from notifications import to_gsm7

    facts = breach_facts(sensor, temperature_f, unit)
    reading = f"{_number(facts['reading'])}{unit}"
    if facts["limit"] is not None:
        out_by = (f"{_number(facts['delta'])}{unit} {facts['direction']} the "
                  f"{_number(facts['limit'])}{unit} limit")
    else:  # pragma: no cover - every profile has a limit on one side
        out_by = "out of range"
    name, place = unit_name(sensor), place_of(sensor, tenant)
    tail = SMS_ACK
    # Measured in GSM-7 characters, not Python ones: [ ] { } | ^ ~ backslash and
    # the euro sign are sent as two each, so a 160-character text with one
    # of them in it is billed as two segments.
    for what in (action or action_for(sensor), action_for(sensor), DEFAULT_ACTION, ""):
        text = to_gsm7(f"{SMS_HEAD}{name} at {place}: {reading}, {out_by}. {what} {tail}")
        if _septets(text) <= SMS_LIMIT:
            return text
    # Still too long: the names are what give. The reading, how far out,
    # and how to answer stay whole.
    fixed = to_gsm7(f"{SMS_HEAD}: {reading}, {out_by}. {tail}")
    room = max(SMS_LIMIT - _septets(fixed) - len(" at "), 12)
    name = to_gsm7(name)
    place = to_gsm7(place)
    keep_name = min(_septets(name), max(room - min(_septets(place), room // 3), room // 2))
    keep_place = max(room - keep_name, 0)
    text = to_gsm7(f"{SMS_HEAD}{_cut(name, keep_name)} at {_cut(place, keep_place)}: "
                   f"{reading}, {out_by}. {tail}")
    return _cut(text, SMS_LIMIT, mark="")


# A spell this short that comes back on its own is almost always a door
# held open or a delivery going in (patterns.DOOR_MAX_MINUTES).
DOOR_LIKE_MINUTES = 25.0
# ...unless it got far too warm (3.33.0): a walk-in that reached 58°F
# against a 41°F limit was not a door held open, however short.
DOOR_LIKE_MOST_OVER_F = 10.0


def back_to_normal_note(minutes: float, called: bool = False,
                        over_by_f: Optional[float] = None) -> str:
    """The plain note on an alert the unit answered itself.

    "Back to normal after 3 minutes, probably the door or a delivery."
    `over_by_f`: how far past its limit the worst reading went, in °F;
    more than DOOR_LIKE_MOST_OVER_F and the door is not offered as the
    likely cause.
    """
    from domain import minutes_words

    spell = minutes_words(minutes)
    far = over_by_f is not None and over_by_f > DOOR_LIKE_MOST_OVER_F
    if far:
        note = (f"Back to normal after {spell}, on its own. It went far past its "
                "limit, so check the unit is cooling properly.")
    elif minutes <= DOOR_LIKE_MINUTES:
        note = f"Back to normal after {spell}, probably the door or a delivery."
    else:
        note = (f"Back to normal after {spell}, on its own. Worth a look at "
                "the door seal and what went in.")
    if not called:
        note += " Nobody was phoned."
    return note


def fixed_and_back_note(minutes: float, who: str, temperature: str) -> str:
    """The note on an alert somebody said was fixed before it was cold again.

    "Rosa said it was fixed. Back to normal (38°F) after 25 minutes."
    """
    from domain import minutes_words

    return (f"{who} said it was fixed. Back to normal ({temperature}) after "
            f"{minutes_words(minutes)} out of range.")


def still_out_words(temperature: str, limit: str, warm: bool) -> str:
    """What "It's fixed" says when the unit is not fixed yet.

    "It's still 48°F. We'll close it when it's back under 41°F."
    """
    side = "under" if warm else "over"
    return (f"It's still {temperature}. We'll close it when it's back "
            f"{side} {limit}.")


# The common reasons for closing an alert while the unit is still out of
# range, offered as one tap each. A line of your own is always allowed.
CLOSE_ANYWAY_REASONS = (
    "Moved the food to another fridge",
    "Called for a repair",
    "Door was left open, now shut",
    "Sensor is in the wrong place",
)


def back_to_normal_sms(tenant, sensor, temperature_f: float, unit: str,
                       minutes: float) -> str:
    """The all-clear to the people who were texted the alert."""
    from domain import minutes_words, plain_temperature
    from notifications import to_gsm7

    name, place = unit_name(sensor), place_of(sensor, tenant)
    reading = plain_temperature(temperature_f, unit)
    tail = f"back to {reading} after {minutes_words(minutes)}. Alert closed, no call."
    text = to_gsm7(f"{SMS_HEAD}OK {name} at {place}: {tail}")
    if _septets(text) <= SMS_LIMIT:
        return text
    return _cut(to_gsm7(f"{SMS_HEAD}OK {name}: {tail}"), SMS_LIMIT, mark="")


def _septets(text: str) -> int:
    """Length as GSM-7 sends it: the extension characters count twice."""
    from notifications import _GSM7_EXT

    return sum(2 if ch in _GSM7_EXT else 1 for ch in text)


def _cut(text: str, room: int, mark: str = ".") -> str:
    """`text` in at most `room` GSM-7 characters, marked where it was cut.

    The mark is a plain full stop: the "~" it replaced is itself one of
    the characters that count twice.
    """
    if _septets(text) <= room:
        return text
    kept = ""
    for ch in text:
        if _septets(kept + ch) + len(mark) > room:
            break
        kept += ch
    return (kept + mark) if kept else mark[:max(room, 0)]


def _spoken(value: float, unit: str) -> str:
    return f"{_number(value)} degrees {'Celsius' if unit == 'C' else 'Fahrenheit'}"


def voice_script(tenant, sensor, incident, unit: str,
                 action: Optional[str] = None, can_press: bool = True) -> str:
    """The words said down the phone. Short, because it is read twice.

    Who is calling, which unit, where, how far out of range and for how
    long, what to check, and how to stop the calls. "Press 1" is only said
    when pressing 1 reaches something: with no public address for the
    keypress to go to, the call says how else to acknowledge instead.
    """
    facts = breach_facts(sensor, incident.temperature_fahrenheit, unit)
    location = (getattr(sensor, "location_name", "") or "").strip() or sensor.sensor_id
    place = place_of(sensor, tenant)
    minutes = int(incident.minutes_open())
    lines = [
        f"This is {APP_NAME} with a temperature alarm for {tenant.company_name}.",
        f"{location}, at {place}, is at {_spoken(facts['reading'], unit)}.",
    ]
    if facts["limit"] is not None:
        lines.append(
            f"That is {_spoken(facts['delta'], unit)} {facts['direction']} "
            f"its limit of {_spoken(facts['limit'], unit)}.")
    lines.append(
        f"It has been out of range for {minutes} "
        f"minute{'' if minutes == 1 else 's'}, and nobody has answered the text.")
    lines.append(action or action_for(sensor))
    if can_press:
        lines.append("Press 1 now to say you are dealing with it, "
                     "and the calls will stop.")
    else:
        lines.append("To stop these calls, reply 1 to the alert text, "
                     "or acknowledge it in the console.")
    return " ".join(lines)


def alert_email(tenant, sensor, incident, unit: str,
                action: Optional[str] = None, console_url: str = "") -> Tuple[str, str]:
    """The same alert by email, for the business's own address.

    The subject carries the facts, so it reads in a notification banner
    without being opened. The body adds what the text has no room for.
    """
    from store import VOICE_ESCALATION_GRACE_MINUTES, iso

    facts = breach_facts(sensor, incident.temperature_fahrenheit, unit)
    location = (getattr(sensor, "location_name", "") or "").strip() or sensor.sensor_id
    place = place_of(sensor, tenant)
    reading = f"{_number(facts['reading'])}°{unit}"
    limit = f"{_number(facts['limit'])}°{unit}" if facts["limit"] is not None else ""
    out_by = (f"{_number(facts['delta'])}°{unit} {facts['direction']} the limit"
              if facts["limit"] is not None else "out of range")
    subject = f"ALERT: {location} at {place} is {reading}, {out_by}"
    profile = INDUSTRY_PROFILES[sensor.industry_vertical]
    # Sent after the texts were tried, so it can say when none got through:
    # the owner reading this must not assume the team already knows.
    # Not in dry run, where no text is ever sent and every alert would
    # say so.
    texts_failed = bool(getattr(incident, "alert_texts_failed", False)) and any(
        (r or {}).get("status") != "not_configured" for r in incident._sms_receipts())
    if texts_failed:
        subject = "TEXTS FAILED - " + subject
    lines = [
        *(["We could not text your on-call team about this: the text message "
           "service failed. Phone whoever is on call now. We keep trying the "
           "texts.", ""] if texts_failed else []),
        f"{location} ({sensor.sensor_id}) at {place} is reading {reading}.",
        (f"Its limit is {limit}, so it is {out_by}." if limit else ""),
        "",
        f"What to do: {action or action_for(sensor)}",
        f"A common cause in this trade: {profile['catastrophe'].lower()}.",
        "",
        "To stop the alerts, reply 1 to the text message, or acknowledge it "
        "in the console" + (f": {console_url}" if console_url else "."),
        f"If nobody does within {VOICE_ESCALATION_GRACE_MINUTES} minutes, "
        "we phone the people on call.",
        "",
        f"Alert {incident.incident_id}, opened {iso(incident.opened_at)} (UTC).",
    ]
    return subject, "\n".join(line for line in lines if line is not None)


# ---- the site-wide alert -------------------------------------------------
#
# Many units warming together (sitewide.py). Calm and plain, like the rest:
# what is happening, where, what it can mean, and what to do. It names the
# three ordinary causes alongside tampering, because a power cut or a door
# is far more likely, and a text that cries "attack" is one that gets
# argued with instead of acted on.

# Trades whose units are fridges and freezers, so "the fridge controls"
# is the plain phrase. Anywhere else it is "the cooling controls".
FRIDGE_TRADES = ("restaurant", "pharmacy", "medical_lab", "country_club", "logistics")

SITE_WIDE_CAUSES_SMS = "Power cut, open door or tampered controls?"


def site_wide_place(scope: str, site_names) -> str:
    """Where: the site, or how many sites."""
    names = [n for n in site_names if n]
    if scope == "business" and len(names) > 1:
        return f"{len(names)} sites"
    return names[0] if names else "your site"


def site_wide_summary(scope: str, count: int, total: int, site_names) -> str:
    """One line for the console, the log and the channels."""
    place = site_wide_place(scope, site_names)
    if scope == "business" and len([n for n in site_names if n]) > 1:
        return (f"Possible problem across {place}: {count} units at "
                f"{', '.join(n for n in site_names if n)} started warming at once.")
    return f"Possible site-wide problem at {place}: {count} of {total} units warming at once."


def site_wide_controls(verticals) -> str:
    verticals = set(verticals)
    if verticals and verticals <= set(FRIDGE_TRADES):
        return "the fridge controls"
    return "the cooling controls"


def site_wide_sms(tenant, scope: str, count: int, total: int, site_names) -> str:
    """The site-wide text, inside one segment.

    Possible site-wide problem at Main Street: 5 of 7 units warming at
    once. Power cut, open door or tampered controls? Check now. Reply 1
    if you are on it.
    """
    from notifications import to_gsm7

    many = scope == "business" and len([n for n in site_names if n]) > 1
    place = site_wide_place(scope, site_names)
    if many:
        head, what = f"Possible problem across {place}", f"{count} units warming at once."
    else:
        head, what = (f"Possible site-wide problem at {place}",
                      f"{count} of {total} units warming at once.")
    for causes, ack in ((SITE_WIDE_CAUSES_SMS, SMS_ACK),
                        (SITE_WIDE_CAUSES_SMS, "Reply 1 if on it."),
                        ("", SMS_ACK)):
        text = to_gsm7(SMS_HEAD + " ".join(part for part in (
            f"{head}: {what}", causes, "Check now.", ack) if part))
        if _septets(text) <= SMS_LIMIT:
            return text
    # A very long site name is what gives; the count and "Reply 1" stay.
    fixed = to_gsm7(f"{SMS_HEAD}Possible site-wide problem at : {what} Check now. {SMS_ACK}")
    room = max(SMS_LIMIT - _septets(fixed), 8)
    return _cut(to_gsm7(f"{SMS_HEAD}Possible site-wide problem at {_cut(to_gsm7(place), room)}: "
                        f"{what} Check now. {SMS_ACK}"), SMS_LIMIT, mark="")


def _site_wide_where(incident) -> "tuple[str, int, int]":
    names = []
    for unit in incident.group_units:
        name = unit.get("site_name") or ""
        if name not in names:
            names.append(name)
    return (site_wide_place(incident.group_scope, names), len(incident.group_units),
            incident.group_total_units)


def site_wide_voice_script(tenant, incident, can_press: bool = True) -> str:
    """The call for a site-wide alert. Short, because it is read twice."""
    place, count, total = _site_wide_where(incident)
    controls = site_wide_controls(u.get("industry_vertical") for u in incident.group_units)
    if incident.group_scope == "business" and place.endswith(" sites"):
        where = f"Across {place}, {count} units started warming at the same time."
    else:
        where = f"At {place}, {count} of {total} units started warming at the same time."
    lines = [
        f"This is {APP_NAME} with an urgent alert for {tenant.company_name}.",
        where,
        "This can mean a power cut, a door left open, or someone tampering "
        f"with {controls}.",
        "Please check the site now.",
    ]
    if can_press:
        lines.append("Press 1 now to say you are dealing with it, "
                     "and the calls will stop.")
    else:
        lines.append("To stop these calls, reply 1 to the alert text, "
                     "or acknowledge it in the console.")
    return " ".join(lines)


def site_wide_email(tenant, incident, console_url: str = "") -> Tuple[str, str]:
    """The site-wide alert by email, to the business's own address."""
    from store import iso

    unit = tenant.temperature_unit
    place, count, total = _site_wide_where(incident)
    controls = site_wide_controls(u.get("industry_vertical") for u in incident.group_units)
    many = incident.group_scope == "business" and place.endswith(" sites")
    headline = (f"possible problem across {place}, {count} units warming at once"
                if many else
                f"possible site-wide problem at {place}, {count} of {total} units "
                "warming at once")
    subject = f"URGENT: {headline}"
    texts_failed = bool(getattr(incident, "alert_texts_failed", False)) and any(
        (r or {}).get("status") != "not_configured" for r in incident._sms_receipts())
    if texts_failed:
        subject = "TEXTS FAILED - " + subject
    rows = []
    for u in incident.group_units:
        reading = f"{_number(u['temperature_display'])}°{unit}"
        how = (f"over its {_number(u['limit_display'])}°{unit} limit"
               if u.get("over_limit") and u.get("limit_display") is not None
               else "rising")
        site = f" at {u['site_name']}" if many and u.get("site_name") else ""
        rows.append(f"  {u['location_name']} ({u['sensor_id']}){site}: {reading}, {how}")
    lines = [
        *(["We could not text your on-call team about this: the text message "
           "service failed. Phone whoever is on call now. We keep trying the "
           "texts.", ""] if texts_failed else []),
        incident.breach_details,
        "",
        f"This can mean a power cut, a door left open, or someone tampering "
        f"with {controls}. Check now.",
        "",
        "Units warming:",
        *rows,
        "",
        "Each of these units has its own alert as well. This one goes to "
        "everyone on call for the site and to this address straight away, "
        "and we phone them now rather than after the usual wait.",
        "",
        f"{APP_SHORT} reads its own sensors and never controls a fridge, so "
        "these readings are what is really happening even if the controls "
        "say otherwise.",
        "",
        "To stop the calls, reply 1 to the text message, or acknowledge it "
        "in the console" + (f": {console_url}" if console_url else "."),
        "",
        f"Alert {incident.incident_id}, opened {iso(incident.opened_at)} (UTC).",
    ]
    return subject, "\n".join(lines)
