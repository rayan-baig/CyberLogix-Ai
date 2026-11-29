"""Round 27 (3.50.0): the same answers for a signed-in owner on /today as
on the console, a proof report that says when watching began on the
business's own clock, country-aware defaults at sign-up, phone numbers
saved and sent compact, a role changed in place, and the small things."""

from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from unittest import mock

import pytest

import console_api
import notifications
import phones
import proofreports
import signup
from store import STORE

ROOT = Path(__file__).resolve().parent.parent
CONSOLE_JS = (ROOT / "static" / "console.js").read_text()
SIMPLE_JS = (ROOT / "static" / "simple.js").read_text()
PILOT = (ROOT / "static" / "pilot-kryozyn.js").read_text()
SIGNUP_HTML = (ROOT / "static" / "signup.html").read_text()
SIGNUP_JS = (ROOT / "static" / "signup.js").read_text()
THEME = (ROOT / "static" / "theme.css").read_text()
PROOF_JS = (ROOT / "static" / "proof-report.js").read_text()
HELPDESK = (ROOT / "helpdesk.py").read_text()


def _signup(client, email, phone, country=None, zone=None):
    body = {"company_name": "Corner Bistro", "full_name": "Sam Example", "email": email,
            "password": "a-long-password-1", "contact_phone": phone}
    if country:
        body["phone_country"] = country
    if zone:
        body["time_zone"] = zone
    got = client.post("/api/signup", json=body)
    assert got.status_code == 201, got.text
    return got.json()


# ---- 1. /today hands Pilot the same account data as the console --------------


def test_today_hands_pilot_the_same_account_data_as_the_console():
    for name in ("rotations: () =>", "bills: () =>", "people: () =>", "loadPeople: () =>",
                 "escalation: () =>", "alertList: () =>", "signedIn: () =>"):
        assert name in SIMPLE_JS, name
    for path in ("/api/contacts/rotations", "/api/contacts\"", "/api/contacts/preview",
                 "/api/accounts/users", "/api/invoices", "/api/contracts"):
        assert path in SIMPLE_JS, path
    # Pilot reads both pages through one bridge.
    assert "function bridge()" in PILOT
    assert "onToday && window.KryozynToday && signedIn()) return window.KryozynToday" in PILOT
    assert "onConsole ? window.KryozynConsole : null" not in PILOT


# ---- 5. The proof report: watched since, the business's clock ----------------


def test_a_proof_report_says_when_watching_began_and_counts_the_month_on_the_business_clock(tenant_factory, sensor_factory):
    headers, made = tenant_factory()
    sensor_factory(headers, sensor_id="PRF-1", vertical="restaurant", location="Walk-in")
    tenant = STORE.get_tenant(made["tenant_id"])
    sensor = STORE.get_sensor("PRF-1")
    began = datetime(2026, 11, 22, 15, 0, tzinfo=timezone.utc)
    sensor.registered_at = began
    now = datetime(2026, 11, 29, 3, 52, tzinfo=timezone.utc)   # 9:52 PM on the 28th in Chicago
    with mock.patch("proofreports._zone_name", return_value="America/Chicago"), \
            mock.patch.object(STORE, "gap_log_since", return_value=datetime(2026, 11, 1, tzinfo=timezone.utc)):
        body = proofreports.build(tenant, None, date(2026, 11, 1), now=now)
    # Midnight on the business's clock, not UTC.
    assert body["period_start"] == "2026-11-01T05:00:00Z"
    assert body["month_clock"] == "business"
    assert body["timezone"] == "America/Chicago"
    assert body["watched_from"] == "2026-11-22T15:00:00Z"
    assert body["watched_part"] is True
    # Online is over the time watched: the sensor's own start to now.
    watched = (now - began).total_seconds() / 3600.0
    assert body["sensors"][0]["watched_hours"] == round(watched, 1)
    assert "Time online is worked out over the time each sensor was watched" in body["how_measured"]


def test_the_report_page_and_the_verify_page_say_watched_since_on_the_business_clock():
    assert "Watched since" in PROOF_JS
    assert 'r.month_clock === "business"' in PROOF_JS
    result = {"state": "genuine", "words": "Genuine.", "business": "Corner Bistro", "month_label": "November 2026",
              "month_complete": False, "covers": "every location", "fingerprint": "AB12",
              "watched_from": "2026-11-22T15:00:00Z", "watched_part": True, "timezone": "America/Chicago",
              "covers_the_whole_period": True,
              "summary": {"sensors_watched": 1, "online_percent": 100.0, "hours_watched": 156.9, "hours_online": 156.9,
                          "alerts": 0, "alerts_acknowledged": 0, "alerts_not_acknowledged": 0,
                          "median_minutes_to_acknowledge": None, "longest_gap_minutes": None}}
    page = proofreports.render_verify_html(result, "AAAA-BBBB-CCCC-DDDD")
    assert "<th>Watched since</th><td>Nov 22, 2026</td>" in page


def test_a_report_made_before_keeps_verifying():
    """The seal covers the stored body: a body without the new fields (an
    older report) is still genuine."""
    row = {"report_id": "PRF-OLD", "code": "ABCDEFGHJKLMNPQR", "tenant_id": "TEN-OLD",
           "body": {"format": 1, "business": "Old", "summary": {}}, "revoked_at": None}
    row["content_hash"] = proofreports.content_hash(row["body"])
    key = proofreports._key("stored") or b"k" * 32
    row["key_source"] = "stored"
    row["seal"] = proofreports.seal(row["report_id"], row["code"], row["content_hash"], key)
    with mock.patch("proofreports._key", return_value=key):
        assert proofreports.check(row) == "genuine"
        view = proofreports.public_view(row)
    assert view["watched_from"] is None and view["watched_part"] is None


# ---- 6. Country-aware defaults -------------------------------------------------


def test_a_uk_signup_starts_in_celsius_on_the_london_clock(api):
    made = _signup(api, "uk@example.com", "07700 900123", country="GB", zone="Europe/London")
    tenant = STORE.get_tenant(made["tenant"]["tenant_id"])
    assert made["tenant"]["temperature_unit"] == "C"
    assert tenant.temperature_unit == "C"
    assert tenant.time_zone == "Europe/London"
    assert console_api.business_time_zone(tenant) == "Europe/London"
    assert tenant.public(0)["time_zone"] == "Europe/London"


def test_a_us_signup_is_unchanged(api):
    made = _signup(api, "us@example.com", "(312) 555-0142", country="US", zone="America/Chicago")
    tenant = STORE.get_tenant(made["tenant"]["tenant_id"])
    assert tenant.temperature_unit == "F"
    assert tenant.time_zone == ""
    assert console_api.business_time_zone(tenant) == ""


@pytest.mark.parametrize("country,zone,want", [
    ("US", None, ("F", "")), ("US", "America/New_York", ("F", "")), ("GB", None, ("C", "")),
    ("US", "Europe/London", ("C", "Europe/London")), ("AU", "Australia/Sydney", ("C", "Australia/Sydney")),
    ("CA", "America/Toronto", ("C", "America/Toronto")), ("US", "UTC", ("F", "")), ("GB", "Not/AZone", ("C", "")),
])
def test_signup_defaults_follow_the_country_and_the_clock(country, zone, want):
    assert signup.signup_defaults(country, zone) == want


def test_the_signup_page_sends_the_browsers_clock():
    assert "payload.time_zone = Intl.DateTimeFormat().resolvedOptions().timeZone" in SIGNUP_JS


# ---- 7. Wording and small things -----------------------------------------------


def test_the_signup_promise_is_true_in_every_case():
    assert "Alerting never stops for money" not in SIGNUP_HTML
    assert "A late bill never switches alerts off while your agreement" in SIGNUP_HTML
    assert "A free trial is" in SIGNUP_HTML


def test_the_waiting_line_is_not_said_to_a_visitor():
    assert "html.pilot-visitor .pilot-nokey-row .pilot-waiting-line { display: none; }" in THEME
    assert 'root.classList.toggle("pilot-visitor", !signedIn())' in PILOT


def test_rename_saves_on_enter_and_keeps_the_location_in_front():
    assert 'event.target.closest(".wait-edit input")' in CONSOLE_JS
    assert 'if (event.key === "Enter")' in CONSOLE_JS
    assert "function unitNameParts(sensor)" in CONSOLE_JS
    assert 'value="${esc(parts.own)}"' in CONSOLE_JS
    assert "const typed = parts.prefix && !/\\s\\/\\s/.test(own) ? `${parts.prefix}${own}` : own;" in CONSOLE_JS


def test_the_history_panel_is_titled_with_the_units_name():
    assert ('<div class="drawer-title" id="drawer-title">${esc((s.location_name || "").trim() || s.sensor_id)}</div>'
            in CONSOLE_JS)


def test_the_test_call_wording_quotes_the_label():
    assert "tick and ring the first person" not in PILOT
    assert "tick **and ring the first person**" not in PILOT
    assert "tick the box \\u201cand ring the first person\\u201d next to **Send a test alert**" in PILOT
    assert "tick the box “and ring the first person” " in HELPDESK


def _user(client, owner_headers, email, role):
    got = client.post("/api/accounts/users", headers=owner_headers,
                      json={"email": email, "full_name": "Theo Example", "role": role, "password": "a-long-password-2"})
    assert got.status_code == 201, got.text
    return got.json()


def test_an_owner_changes_a_role_in_place_and_it_is_written_down(api, tenant_factory, owner_headers):
    headers, _ = tenant_factory()
    owner = owner_headers(headers)
    theo = _user(api, owner, "theo@example.com", "viewer")
    got = api.post(f"/api/accounts/users/{theo['user_id']}/role", headers=owner, json={"role": "operator"})
    assert got.status_code == 200, got.text
    assert got.json()["role"] == "operator"
    audit = api.get("/api/accounts/audit?limit=5", headers=owner).json()
    assert any(row["action"] == "account.role_changed" for row in audit["entries"])
    assert "data-role-user" in CONSOLE_JS and "/role`, { method: \"POST\"" in CONSOLE_JS


def test_the_last_owner_cannot_be_made_something_else(api, tenant_factory, owner_headers):
    headers, _ = tenant_factory()
    owner = owner_headers(headers)
    me = api.get("/api/accounts/me", headers=owner).json()["user"]
    got = api.post(f"/api/accounts/users/{me['user_id']}/role", headers=owner, json={"role": "viewer"})
    assert got.status_code == 409
    other = _user(api, owner, "second@example.com", "owner")
    # Two owners: the other can be made an operator; then this one is the
    # last owner, and the server says no to making the other one's change
    # leave nobody (the only owner left can't be changed by anyone).
    assert api.post(f"/api/accounts/users/{other['user_id']}/role", headers=owner,
                    json={"role": "operator"}).status_code == 200
    assert api.post(f"/api/accounts/users/{me['user_id']}/role", headers=owner,
                    json={"role": "operator"}).status_code == 409


# ---- 7. Phones ---------------------------------------------------------------------


@pytest.mark.parametrize("raw,want", [
    ("+44 (0) 7700 900123", "+447700900123"), ("+44 (0)7700 900123", "+447700900123"),
    ("+44 07700 900123", "+447700900123"), ("+1 312 555 0142", "+13125550142"),
    ("+1 (312) 555-0142", "+13125550142"), ("0044 7700 900123", "+447700900123"),
    ("+33 (0)6 12 34 56 78", "+33612345678"),
])
def test_a_number_typed_with_plus_is_saved_compact(raw, want):
    assert phones.normalize(raw, "US") == want
    assert phones.e164(raw) == want


def test_a_number_with_no_country_code_has_no_compact_form_without_its_country():
    assert phones.e164("555 0100") == ""
    assert phones.normalize("07700 900123", "GB") == "+447700900123"


def test_texts_and_calls_go_to_twilio_compact():
    client = mock.MagicMock()
    client.messages.create.return_value = mock.MagicMock(sid="SM1", status="queued")
    client.calls.create.return_value = mock.MagicMock(sid="CA1", status="queued")
    with mock.patch("notifications._precheck", return_value=None), \
            mock.patch("notifications._get_client", return_value=client), \
            mock.patch("costs.allow_message", return_value=(True, "")), \
            mock.patch("costs.reserve", return_value=(True, "")), mock.patch("costs.record"):
        notifications.send_sms("+44 (0) 7700 900123", "ALERT", None)
        notifications.place_voice_call("+1 312 555 0142", "Hello", None)
    assert client.messages.create.call_args.kwargs["to"] == "+447700900123"
    assert client.calls.create.call_args.kwargs["to"] == "+13125550142"


@pytest.mark.parametrize("saved,sender", [
    ("+1 312 555 0142", "+13125550142"), ("+44 (0) 7700 900123", "+447700900123"),
    ("0044 7700 900123", "+447700900123"), ("+1-312-555-0142", "+13125550142"),
])
def test_a_reply_from_a_number_saved_earlier_still_matches(saved, sender):
    assert notifications.same_phone(saved, sender)


def test_a_different_number_never_matches():
    assert not notifications.same_phone("+44 7700 900124", "+447700900123")
    assert not notifications.same_phone("+1 312 555 0142", "+13125550143")


# ---- Pilot's new facts and the overview's week ---------------------------------


def test_pilot_is_told_the_phone_table_and_how_bills_are_paid():
    import main

    facts = main.pilot_facts()
    rows = facts["phone-countries"].split(";")
    assert "GB|United Kingdom|44|0|9|10" in rows and "US|United States|1|1|10|10" in rows
    assert len(rows) == len(phones.COUNTRIES)
    assert facts["pay-link"] in ("yes", "no") and facts["pay-transfer"] in ("yes", "no")


def test_each_unit_carries_its_week_of_readings(api, tenant_factory, sensor_factory):
    headers, _ = tenant_factory()
    sensor_factory(headers, sensor_id="WK-1", vertical="restaurant", location="Walk-in")
    sensor = STORE.get_sensor("WK-1")
    now = datetime.now(timezone.utc).replace(microsecond=0)
    sensor.registered_at = now - timedelta(days=10)
    for hours, temp in ((200, 60.0), (150, 36.0), (100, 44.5), (20, 33.1), (1, 37.0)):
        STORE.record_reading(sensor, temp, None, temp > 41, at=now - timedelta(hours=hours))
    week = console_api.week_for(sensor, now, "F", "America/Chicago")
    assert week["max_display"] == 44.5 and week["min_display"] == 33.1
    assert week["readings"] == 4
    assert week["time_zone"] == "America/Chicago"
    assert week["partial"] is False
    overview = api.get("/api/console/overview", headers=headers).json()
    assert "week" in overview["sensors"][0]


def test_the_version_is_3_50_0():
    assert (ROOT / "VERSION").read_text().strip() == "3.50.0"
    assert "## 3.50.0 — 2026-11-29" in (ROOT / "CHANGELOG.md").read_text()
