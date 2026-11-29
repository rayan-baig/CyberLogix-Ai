"""Phone numbers as they will be texted (3.49.0).

Sign-up and Who gets alerts used to keep a mobile number exactly as it was
typed. "07700 900123" was accepted, saved and made the alert contact, and
the alerting code hands a number to the phone company unchanged: with no
country code, the text either fails or is read as a number in another
country. Nobody finds out until the night it matters.

So a number is written down the way it will be texted. One that starts
with + (or 00) already carries its country; it was kept as typed until
3.50.0, and every number saved before keeps working. One without is read in the
country picked beside the box (which starts on the business's time zone or
the browser's), its leading 0 dropped where that country dials one, and
saved as +44 7700 900123 would be texted: "+447700900123". A number that
can't be made into one is refused with a plain sentence saying why.

3.50.0: a number typed with + is saved compact, as +digits (E.164), and
a trunk written in brackets after the code ("+44 (0) 7700 900123") is
dropped, as is a home trunk 0 typed after the code ("+44 07700 900123").
Numbers saved before keep the spacing they were saved with; `e164` gives
the compact form of any of them, which is what is handed to the phone
company and what an inbound reply's sender is compared with.

No library: a small table of the countries a café or shop is likely to be
in, each with its calling code, whether its numbers start with a trunk 0
at home, and how many digits a number has after the code. A country not
in the table can always be typed with + and its code.
"""

from __future__ import annotations

import re
from typing import Dict, List, Optional, Tuple

# ISO code: (name, calling code, trunk prefix dialled at home, digits after
# the calling code (shortest, longest)).
COUNTRIES: Dict[str, Tuple[str, str, str, Tuple[int, int]]] = {
    "US": ("United States", "1", "1", (10, 10)),
    "CA": ("Canada", "1", "1", (10, 10)),
    "GB": ("United Kingdom", "44", "0", (9, 10)),
    "IE": ("Ireland", "353", "0", (7, 9)),
    "AU": ("Australia", "61", "0", (9, 9)),
    "NZ": ("New Zealand", "64", "0", (8, 10)),
    "DE": ("Germany", "49", "0", (6, 13)),
    "FR": ("France", "33", "0", (9, 9)),
    "ES": ("Spain", "34", "", (9, 9)),
    "IT": ("Italy", "39", "", (6, 11)),
    "NL": ("Netherlands", "31", "0", (9, 9)),
    "BE": ("Belgium", "32", "0", (8, 9)),
    "PT": ("Portugal", "351", "", (9, 9)),
    "CH": ("Switzerland", "41", "0", (9, 9)),
    "AT": ("Austria", "43", "0", (4, 13)),
    "SE": ("Sweden", "46", "0", (7, 9)),
    "NO": ("Norway", "47", "", (8, 8)),
    "DK": ("Denmark", "45", "", (8, 8)),
    "FI": ("Finland", "358", "0", (5, 12)),
    "PL": ("Poland", "48", "", (9, 9)),
    "GR": ("Greece", "30", "", (10, 10)),
    "CZ": ("Czechia", "420", "", (9, 9)),
    "MX": ("Mexico", "52", "", (10, 10)),
    "BR": ("Brazil", "55", "0", (10, 11)),
    "ZA": ("South Africa", "27", "0", (9, 9)),
    "NG": ("Nigeria", "234", "0", (8, 10)),
    "KE": ("Kenya", "254", "0", (9, 9)),
    "AE": ("United Arab Emirates", "971", "0", (8, 9)),
    "IL": ("Israel", "972", "0", (8, 9)),
    "IN": ("India", "91", "0", (10, 10)),
    "SG": ("Singapore", "65", "", (8, 8)),
    "HK": ("Hong Kong", "852", "", (8, 8)),
    "JP": ("Japan", "81", "0", (9, 10)),
    "PH": ("Philippines", "63", "0", (10, 10)),
}

# The usual country of a time zone, for the picker's first choice. A zone
# not here starts the picker on the United States, as the product always
# has; the person can change it.
_ZONE_COUNTRY = {
    "Europe/London": "GB", "Europe/Belfast": "GB", "Europe/Dublin": "IE",
    "Europe/Berlin": "DE", "Europe/Paris": "FR", "Europe/Madrid": "ES",
    "Atlantic/Canary": "ES", "Europe/Rome": "IT", "Europe/Amsterdam": "NL",
    "Europe/Brussels": "BE", "Europe/Lisbon": "PT", "Europe/Zurich": "CH",
    "Europe/Vienna": "AT", "Europe/Stockholm": "SE", "Europe/Oslo": "NO",
    "Europe/Copenhagen": "DK", "Europe/Helsinki": "FI", "Europe/Warsaw": "PL",
    "Europe/Athens": "GR", "Europe/Prague": "CZ",
    "America/Toronto": "CA", "America/Vancouver": "CA", "America/Edmonton": "CA",
    "America/Winnipeg": "CA", "America/Halifax": "CA", "America/St_Johns": "CA",
    "America/Regina": "CA", "America/Montreal": "CA", "America/Moncton": "CA",
    "America/Mexico_City": "MX", "America/Monterrey": "MX", "America/Cancun": "MX",
    "America/Tijuana": "MX", "America/Sao_Paulo": "BR",
    "Africa/Johannesburg": "ZA", "Africa/Lagos": "NG", "Africa/Nairobi": "KE",
    "Asia/Dubai": "AE", "Asia/Jerusalem": "IL", "Asia/Tel_Aviv": "IL",
    "Asia/Kolkata": "IN", "Asia/Calcutta": "IN", "Asia/Singapore": "SG",
    "Asia/Hong_Kong": "HK", "Asia/Tokyo": "JP", "Asia/Manila": "PH",
    "Pacific/Auckland": "NZ",
}

DEFAULT_COUNTRY = "US"


class PhoneError(ValueError):
    """A number that can't be texted, with a sentence a person can act on."""


def country_for_zone(zone: Optional[str]) -> Optional[str]:
    """The usual country of an IANA time zone, or None."""
    name = (zone or "").strip()
    if not name:
        return None
    if name in _ZONE_COUNTRY:
        return _ZONE_COUNTRY[name]
    if name.startswith("Australia/"):
        return "AU"
    if name.startswith("America/") or name.startswith("US/"):
        return "US"
    return None


def known_country(code: Optional[str]) -> Optional[str]:
    """An ISO code from the table, upper-cased, or None."""
    value = (code or "").strip().upper()
    return value if value in COUNTRIES else None


def has_country_code(raw: Optional[str]) -> bool:
    """Whether a number as saved already says its country (+ or 00)."""
    text = (raw or "").strip()
    return text.startswith("+") or re.sub(r"[\s().-]", "", text).startswith("00")


def _digits_only(raw: str) -> Tuple[bool, str]:
    text = (raw or "").strip()
    if not text:
        raise PhoneError("Type the mobile number alerts should go to.")
    plus = text.startswith("+")
    body = text[1:] if plus else text
    # A home trunk written in brackets after the country code, as UK
    # numbers often are: "+44 (0) 7700 900123" is +447700900123.
    body = re.sub(r"\(\s*0\s*\)", " ", body)
    # Spaces, dashes, dots, brackets and slashes are how people write
    # numbers; anything else is not a number.
    if re.search(r"[^\d\s().\-/]", body):
        raise PhoneError(
            f"“{text}” has something in it that isn't a digit. Type the "
            "mobile number with digits only, for example 07700 900123 or "
            "+44 7700 900123.")
    digits = re.sub(r"\D", "", body)
    if not plus and digits.startswith("00"):
        plus, digits = True, digits[2:]
    if plus:
        digits = _drop_home_trunk(digits)
    return plus, digits


def _drop_home_trunk(digits: str) -> str:
    """+<code>0<number> with the 0 a country dials only at home dropped:
    "+44 07700 900123" is +447700900123. Only for a known code whose
    trunk is 0, and only when what is left is a whole number there."""
    for size in (3, 2, 1):
        head, rest = digits[:size], digits[size:]
        homes = [c for c in COUNTRIES.values() if c[1] == head]
        if not homes:
            continue
        if rest.startswith("0") and any(trunk == "0" and low <= len(rest) - 1 <= high
                                        for _, _, trunk, (low, high) in homes):
            return head + rest[1:]
        return digits
    return digits


def e164(raw: Optional[str]) -> str:
    """The compact form a number is texted and rung at, "+447700900123",
    for any number saved with its country code (spaced, with brackets, a
    written "(0)", or 00 in front); "" for one with no country code, which
    can't be made whole without knowing its country (normalize does that
    when it is typed)."""
    text = (raw or "").strip()
    if not text or not has_country_code(text):
        return ""
    try:
        plus, digits = _digits_only(text)
    except PhoneError:
        return ""
    if not plus or not 7 <= len(digits) <= 15 or digits.startswith("0"):
        return ""
    return "+" + digits


def normalize(raw: str, country: Optional[str] = None) -> str:
    """The number as it will be texted.

    With + (or 00): saved compact, +digits (3.50.0: it was kept as typed),
    once it has a plausible length (7 to 15 digits, not starting 0), with
    a written "(0)" or a home trunk 0 after the code dropped. Without:
    read in `country` (an ISO code from
    COUNTRIES, else the United States), its trunk 0 or 1 dropped, and
    returned as +<code><number>. Raises PhoneError otherwise.
    """
    text = (raw or "").strip()
    plus, digits = _digits_only(text)
    if plus:
        if not 7 <= len(digits) <= 15 or digits.startswith("0"):
            raise PhoneError(
                f"“{text}” isn't a whole phone number: after the + comes the "
                "country code and then the number, 7 to 15 digits in all, for "
                "example +44 7700 900123 or +1 555 010 0100.")
        # Typed with its country: saved compact, as it will be texted
        # (3.50.0). A number saved before keeps the spacing it was saved
        # with; e164() makes any of them compact for sending and matching.
        return "+" + digits
    code = known_country(country) or DEFAULT_COUNTRY
    name, dial, trunk, (shortest, longest) = COUNTRIES[code]
    national = digits
    if trunk and national.startswith(trunk) and len(national) - len(trunk) >= shortest:
        national = national[len(trunk):]
    elif national.startswith(dial) and shortest <= len(national) - len(dial) <= longest:
        # Typed with the country code but no +: "447700900123".
        national = national[len(dial):]
    if not shortest <= len(national) <= longest or national.startswith("0"):
        raise PhoneError(
            f"“{text}” isn't a {name} mobile number. Check the digits, pick "
            "the right country beside the box, or type the number with + and "
            "its country code (for example +44 7700 900123).")
    return f"+{dial}{national}"


def _dial_of(e164: str) -> Tuple[str, str]:
    """(calling code, the rest) for +digits, by the longest known code."""
    digits = re.sub(r"\D", "", e164)
    for size in (3, 2, 1):
        head = digits[:size]
        if any(dial == head for _, dial, _, _ in COUNTRIES.values()):
            return head, digits[size:]
    return digits[:2], digits[2:]


# Germany's two-digit city codes (Berlin, Hamburg, Frankfurt, Munich).
_DE_TWO = ("30", "40", "69", "89")


def _national_groups(dial: str, rest: str) -> Optional[Tuple[int, ...]]:
    """The common national grouping of a number's digits after its
    country code, where it is cheap to know (3.56.0): "+33 6 12 34 56 78",
    "+353 85 123 4567", "+91 98765 43210", "+49 30 1234567". None where
    the general grouping below is as good as any."""
    n = len(rest)
    first = rest[:1]
    if dial == "1" and n == 10:
        return (3, 3, 4)
    if dial == "44" and n == 10:
        # 3.57.0: a mobile 7xxx xxxxxx; London and the other 02 codes
        # 20 7946 0000; a city code with a 1 in it (0161, 0113, 0121)
        # 161 496 0000, as are 03 and 08 numbers; else 1632 960000.
        if first == "2":
            return (2, 4, 4)
        if first in ("3", "8") or (first == "1" and "1" in rest[1:3]):
            return (3, 3, 4)
        return (4, 6)
    if dial == "971":
        return {9: (2, 3, 4), 8: (1, 3, 4)}.get(n)
    if dial == "33" and n == 9:
        return (1, 2, 2, 2, 2)
    if dial == "353":
        if n == 9:
            return (2, 3, 4)
        if n == 8 and first == "1":
            return (1, 3, 4)
        return None
    if dial == "91" and n == 10:
        return (5, 5)
    if dial == "49" and n >= 6:
        # A mobile (15x, 16x, 17x) after its 3-digit prefix; a landline
        # after its area code: two digits for the four big cities, three
        # for the codes that end in 1 (Cologne 221, Stuttgart 711), else four.
        if rest[:2] in ("15", "16", "17"):
            head = 3 if rest[:2] != "15" or n <= 10 else 4
        elif rest[:2] in _DE_TWO:
            head = 2
        elif len(rest) > 3 and rest[2] == "1":
            head = 3
        else:
            head = 4
        return (head, n - head)
    if dial == "61" and n == 9:
        return (3, 3, 3) if first == "4" else (1, 4, 4)
    if dial == "64":
        if first == "2":
            return {8: (2, 3, 3), 9: (2, 3, 4), 10: (2, 4, 4)}.get(n)
        return (1, 3, 4) if n == 8 else None
    if dial == "31" and n == 9:
        return (1, 8) if first == "6" else (2, 3, 4)
    if dial == "32":
        return {9: (3, 2, 2, 2), 8: (1, 3, 2, 2)}.get(n)
    if dial == "41" and n == 9:
        return (2, 3, 2, 2)
    if dial == "46" and n == 9 and first == "7":
        return (2, 3, 2, 2)
    if dial == "47" and n == 8:
        return (3, 2, 3)
    if dial == "45" and n == 8:
        return (2, 2, 2, 2)
    if dial == "358" and n in (9, 10) and first in ("4", "5"):
        return (2, 3, n - 5)
    if dial == "52" and n == 10:
        return (2, 4, 4) if rest[:2] in ("55", "33", "81") else (3, 3, 4)
    if dial == "55":
        return {11: (2, 5, 4), 10: (2, 4, 4)}.get(n)
    if dial == "27" and n == 9:
        return (2, 3, 4)
    if dial == "972":
        return {9: (2, 3, 4), 8: (1, 3, 4)}.get(n)
    if dial == "81":
        return {10: (2, 4, 4), 9: (1, 4, 4)}.get(n)
    if dial == "43" and n >= 6 and first == "6":
        return (3, n - 3)
    if dial == "43" and n >= 6 and first == "1":
        return (1, n - 1)
    return None


def display(number: Optional[str]) -> str:
    """How a saved number reads: "+44 7700 900123", "+1 555 010 0100".

    A number kept as typed with its own spacing is shown as typed; a
    compact one is spaced, in its country's common national grouping
    where that is known (3.56.0), else in groups of three and four. Only
    the display is spaced: the number is kept and sent compact (E.164).
    A number saved before 3.49.0 with no country code is shown as it was
    saved.
    """
    text = (number or "").strip()
    if not text.startswith("+") or re.search(r"[\s().-]", text):
        return text
    dial, rest = _dial_of(text)
    sizes = _national_groups(dial, rest)
    if sizes is None:
        sizes = {7: (3, 4), 8: (4, 4), 9: (3, 3, 3), 10: (3, 3, 4), 11: (3, 4, 4), 12: (4, 4, 4)}.get(len(rest))
    groups = []
    if sizes:
        at = 0
        for size in sizes:
            groups.append(rest[at:at + size])
            at += size
        if at < len(rest):
            groups.append(rest[at:])
    else:
        groups = [rest[i:i + 4] for i in range(0, len(rest), 4)]
    return " ".join([f"+{dial}"] + [g for g in groups if g])


def country_of(number: Optional[str]) -> Optional[str]:
    """The table's country for a + number's calling code, when only one
    country has it (+1 is the United States, as the picker starts)."""
    text = (number or "").strip()
    if not has_country_code(text):
        return None
    dial, _ = _dial_of(re.sub(r"\D", "", text).lstrip("0") if not text.startswith("+") else text)
    if dial == "1":
        return "US"
    matches = [code for code, (_, d, _, _) in COUNTRIES.items() if d == dial]
    return matches[0] if len(matches) == 1 else None


def default_country(tenant=None, asked: Optional[str] = None) -> str:
    """The country a number with no + is read in: the one picked beside
    the box, else the business's own (saved at sign-up), else the country
    of its sign-up number, else of its time zone, else the United States."""
    picked = known_country(asked)
    if picked:
        return picked
    if tenant is not None:
        saved = known_country(getattr(tenant, "country", ""))
        if saved:
            return saved
        from_number = country_of(getattr(tenant, "contact_phone", ""))
        if from_number:
            return from_number
        try:
            from console_api import business_time_zone

            zone_country = country_for_zone(business_time_zone(tenant))
        except Exception:  # pragma: no cover - a picker default, never fatal
            zone_country = None
        if zone_country:
            return zone_country
    return DEFAULT_COUNTRY


# 3.58.0: a landline was taken as the number texts go to. "020 7946 0018"
# at sign-up said "We'll text +44 20 7946 0018", and a text to a landline
# fails (notifications: "a landline for a text"), so that owner would never
# have had a text alert. Whether a number is a mobile is read from the first
# digits of the number after its country code, for the countries in the
# table where those digits say so: (mobile pattern, landline pattern). A
# country where they don't (the United States and Canada, whose mobiles
# and landlines share area codes; Denmark, Poland, Mexico and others) is
# not here, and its numbers are "unknown": allowed, with no warning.
_LINE_PREFIXES: Dict[str, Tuple[str, str]] = {
    "44": (r"7[1-57-9]", r"[123]"),              # UK: mobiles 07...; 01, 02, 03 are landlines
    "353": (r"8[3-9]", r"[124-79]"),            # Ireland: mobiles 083-089; 01, 021, 091... landlines
    "61": (r"4", r"[2378]"),                    # Australia: mobiles 04; 02, 03, 07, 08 landlines
    "64": (r"2", r"[34679]"),                   # New Zealand: mobiles 02x; 03, 04, 06, 07, 09 landlines
    "49": (r"1[567]", r"[2-9](?!00)"),          # Germany: mobiles 015, 016, 017; area codes 02-09 landlines
    "33": (r"[67]", r"[1-59]"),                 # France: mobiles 06, 07; 01-05 and 09 fixed lines
    "34": (r"6|7[1-4]", r"[89][1-9]"),          # Spain: mobiles 6, 71-74; 8x and 9x landlines
    "39": (r"3", r"0"),                         # Italy: mobiles 3xx; landlines keep their 0
    "31": (r"6", r"[1-57]"),                    # Netherlands: mobiles 06; area codes 01-05, 07 landlines
    "351": (r"9[1236]", r"2"),                  # Portugal: mobiles 91, 92, 93, 96; 2x landlines
    "41": (r"7[5-9]", r"[2-6]|71"),             # Switzerland: mobiles 075-079; area codes landlines
    "43": (r"6[5-9]", r"[1-57]"),               # Austria: mobiles 065x-069x; area codes landlines
    "46": (r"7[02369]", r"[1-689]"),            # Sweden: mobiles 070, 072, 073, 076, 079
    "47": (r"[49]", r"[2357]"),                 # Norway: mobiles 4x and 9x; 2x, 3x, 5x, 7x landlines
    "30": (r"69", r"2"),                        # Greece: mobiles 69x; 2x landlines
    "420": (r"60[1-8]|70[2-5]|7[2-9]", r"[2-5]"),  # Czechia: mobiles 601-608, 702-705, 72x-79x
    "27": (r"[6-8]", r"[1-5]"),                 # South Africa: mobiles 06x-08x; 01x-05x landlines
    "971": (r"5", r"[2-46-9]"),                 # UAE: mobiles 05x; 02, 03, 04, 06, 07, 09 landlines
    "972": (r"5", r"[2-489]"),                  # Israel: mobiles 05x; 02, 03, 04, 08, 09 landlines
    "91": (r"[6-9]", r"[1-5]"),                 # India: mobiles start 6-9; STD codes 1x-5x landlines
    "65": (r"[89]", r"6"),                      # Singapore: mobiles 8, 9; 6 landlines
    "852": (r"[5679]", r"[23]"),                # Hong Kong: mobiles 5, 6, 7, 9; 2, 3 landlines
    "55": (r"\d\d9", r"\d\d[2-5]"),             # Brazil: after the two-digit area code, 9 is mobile
}

LANDLINE_WORDS = "This looks like a landline: texts won't arrive. Calls will still ring it."


def line_kind(number: Optional[str]) -> str:
    """"mobile", "landline" or "unknown" for a number with its country code,
    from the first digits after the code (3.58.0). A country where those
    digits can't tell (the United States, Canada, ...) is always "unknown",
    as is a number with no country code."""
    compact = e164(number)
    if not compact:
        return "unknown"
    dial, rest = _dial_of(compact)
    rule = _LINE_PREFIXES.get(dial)
    if rule is None or not rest:
        return "unknown"
    mobile, landline = rule
    if re.match(mobile, rest):
        return "mobile"
    if re.match(landline, rest):
        return "landline"
    return "unknown"


def is_landline(number: Optional[str]) -> bool:
    """Whether a number is plainly a landline: texts to it won't arrive."""
    return line_kind(number) == "landline"


def check(raw: str, country: Optional[str] = None) -> Dict[str, object]:
    """What the forms show while a number is typed: the number as it will
    be texted ("We'll text +44 7700 900123"), or why it can't be.

    3.58.0: a number that is plainly a landline is still accepted (calls
    ring it, and saving is never blocked), but says so instead of "We'll
    text": "landline": True and the warning in "words" and "warning"."""
    code = known_country(country) or DEFAULT_COUNTRY
    try:
        number = normalize(raw, code)
    except PhoneError as err:
        return {"ok": False, "error": str(err), "country": code}
    shown = display(number)
    if is_landline(number):
        return {"ok": True, "number": number, "display": shown, "country": code,
                "landline": True, "warning": LANDLINE_WORDS,
                "words": f"{shown}: {LANDLINE_WORDS}"}
    return {"ok": True, "number": number, "display": shown, "country": code,
            "words": f"We'll text {shown}."}


def texted_words(number: Optional[str]) -> str:
    """"We'll text +44 7700 900123." for a mobile; for a plain landline,
    the warning instead (3.58.0), so no form says a landline will be texted."""
    shown = display(number)
    if is_landline(number):
        return f"{shown}: {LANDLINE_WORDS}"
    return f"We'll text {shown}."


def countries() -> List[Dict[str, str]]:
    """The picker's choices, by name, each with its calling code."""
    rows = [{"code": code, "name": name, "dial": f"+{dial}"}
            for code, (name, dial, _, _) in COUNTRIES.items()]
    return sorted(rows, key=lambda r: r["name"])


def zone_countries() -> Dict[str, str]:
    """Time zone to the picker's first choice, for the browser to read."""
    return dict(_ZONE_COUNTRY)
