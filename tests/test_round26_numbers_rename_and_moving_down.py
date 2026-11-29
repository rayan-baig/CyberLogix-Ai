"""Round 26 (3.49.0): phone numbers written as they will be texted, a
Rename button for a unit, a move down at renewal asked for on the Money
tab, last night's warmest for Pilot, one name for the plan, the trial's
case beside "Alerting never stops for money", an honest Setup line and
landing claim, and the robot's handle off the notices card.

Pilot's answers (round 26's table of 274 new phrasings, its unseen batch
of 102 and the reviewer's named answers) are in
tests/js/kryozyn-pilot.test.js.
"""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from pathlib import Path
from types import SimpleNamespace

import pytest

import main
import phones
from store import STORE

ROOT = Path(__file__).resolve().parent.parent
STATIC = ROOT / "static"
CONSOLE_JS = (STATIC / "console.js").read_text()
CONSOLE_HTML = (STATIC / "console.html").read_text()
PILOT = (STATIC / "pilot-kryozyn.js").read_text()
SIGNUP_HTML = (STATIC / "signup.html").read_text()
SIGNUP_JS = (STATIC / "signup.js").read_text()
INDEX_HTML = (STATIC / "index.html").read_text()


# ---------------------------------------------------------------- numbers

@pytest.mark.parametrize("raw,country,want", [
    ("07700 900123", "GB", "+447700900123"),
    ("447700900123", "GB", "+447700900123"),
    ("0044 7700 900123", "US", "+447700900123"),
    ("(212) 555-0100", "US", "+12125550100"),
    ("1 212 555 0100", "US", "+12125550100"),
    ("0412 345 678", "AU", "+61412345678"),
    ("089 1234567", "DE", "+49891234567"),
    # Typed with + already: saved compact since 3.50.0 (it was kept as
    # typed in 3.49.0); test_round27 checks the rest of that.
    ("+1-555-0100", None, "+15550100"),
    ("+44 7700 900123", "US", "+447700900123"),
])
def test_a_number_is_written_as_it_will_be_texted(raw, country, want):
    assert phones.normalize(raw, country) == want


@pytest.mark.parametrize("raw,country,why", [
    ("07700 900123", "US", "isn't a United States mobile number"),
    ("555-0100", "US", "isn't a United States mobile number"),
    ("0770090", "GB", "isn't a United Kingdom mobile number"),
    ("call me", None, "isn't a digit"),
    ("+0123", None, "isn't a whole phone number"),
])
def test_a_number_that_cant_be_texted_is_refused_in_plain_words(raw, country, why):
    with pytest.raises(phones.PhoneError) as err:
        phones.normalize(raw, country)
    assert why in str(err.value)


def test_display_and_the_picker():
    assert phones.display("+447700900123") == "+44 7700 900123"
    assert phones.display("+12125550100") == "+1 212 555 0100"
    assert phones.display("+1-555-0100") == "+1-555-0100"
    assert phones.country_for_zone("Europe/London") == "GB"
    assert phones.country_for_zone("America/Chicago") == "US"
    assert phones.country_for_zone("America/Toronto") == "CA"
    assert phones.country_for_zone("Australia/Perth") == "AU"
    assert phones.country_for_zone("Asia/Unknown") is None
    names = [c["name"] for c in phones.countries()]
    assert names == sorted(names) and "United Kingdom" in names
    assert {"code": "GB", "name": "United Kingdom", "dial": "+44"} in phones.countries()


def test_the_phone_check_says_the_number_as_it_will_be_texted(api):
    ok = api.get("/api/signup/phone-check", params={"phone": "07700 900123", "country": "GB"}).json()
    assert ok == {"ok": True, "number": "+447700900123", "display": "+44 7700 900123", "country": "GB",
                  "words": "We'll text +44 7700 900123."}
    bad = api.get("/api/signup/phone-check", params={"phone": "07700 900123"}).json()
    assert bad["ok"] is False and "pick the right country" in bad["error"]
    sectors = api.get("/api/signup/sectors").json()
    assert sectors["phones"]["zones"]["Europe/London"] == "GB"
    assert sectors["phones"]["default"] == "US"


def _signup(api, **more):
    body = {"company_name": "Corner Bistro", "full_name": "Sam Lee", "email": "sam@bistro.example",
            "password": "correct-horse-battery", "industry_vertical": "restaurant"}
    body.update(more)
    return api.post("/api/signup", json=body)


def test_signup_reads_a_number_in_the_country_picked_and_keeps_the_country(api):
    resp = _signup(api, contact_phone="07700 900123", phone_country="GB")
    assert resp.status_code == 201, resp.text
    body = resp.json()
    assert body["phone_words"] == "We'll text +44 7700 900123."
    tenant = STORE.get_tenant(body["tenant"]["tenant_id"])
    assert tenant.contact_phone == "+447700900123"
    assert tenant.country == "GB"
    assert body["tenant"]["country"] == "GB"


def test_signup_refuses_a_number_it_cant_make_whole(api):
    resp = _signup(api, contact_phone="07700 900123")
    assert resp.status_code == 400
    assert "isn't a United States mobile number" in resp.json()["detail"]
    assert STORE.user_by_email("sam@bistro.example") is None


def test_who_gets_alerts_normalises_and_says_what_it_will_text(api, operator_factory):
    headers, _, _ = operator_factory()
    made = api.post("/api/contacts", headers=headers,
                    json={"full_name": "Priya", "phone": "07700 900123", "phone_country": "GB"})
    assert made.status_code == 201, made.text
    body = made.json()
    assert body["phone"] == "+447700900123"
    assert body["phone_display"] == "+44 7700 900123"
    assert body["words"] == "We'll text +44 7700 900123. Press Send a test alert to check it arrives."
    # No + and no country picked: read in the business's own (here the
    # sign-up number's, +1), and refused when it isn't a number there.
    refused = api.post("/api/contacts", headers=headers, json={"full_name": "Theo", "phone": "07700 900124"})
    assert refused.status_code == 400
    assert "isn't a United States mobile number" in refused.json()["detail"]
    # Change number: the same.
    changed = api.patch(f"/api/contacts/{body['contact_id']}", headers=headers,
                        json={"phone": "07700 900999", "phone_country": "GB"})
    assert changed.status_code == 200, changed.text
    assert changed.json()["phone"] == "+447700900999"
    assert changed.json()["words"].startswith("We'll text +44 7700 900999.")
    listed = api.get("/api/contacts", headers=headers).json()
    assert listed["phone_country"] == "US"
    assert any(c["code"] == "GB" for c in listed["phone_countries"])


def test_a_saved_number_without_a_country_code_is_migrated_or_named(api, operator_factory):
    import contacts

    headers, tenant_body, _ = operator_factory()
    tenant = STORE.get_tenant(tenant_body["tenant_id"])
    whole = STORE.add_contact(tenant_id=tenant.tenant_id, full_name="Ade Okoro", phone="(212) 555-0100")
    broken = STORE.add_contact(tenant_id=tenant.tenant_id, full_name="Old Number", phone="07700 900123")
    assert contacts.migrate_numbers(tenant) == ["Ade Okoro"]
    assert STORE.get_contact(whole.contact_id).phone == "+12125550100"
    assert STORE.get_contact(broken.contact_id).phone == "07700 900123"
    warnings = api.get("/api/contacts/preview", headers=headers).json()["warnings"]
    assert any("Old Number's number 07700 900123 has no country code" in w for w in warnings)
    roster = api.get("/api/contacts", headers=headers).json()["contacts"]
    assert [c["phone_has_country"] for c in roster if c["full_name"] == "Old Number"] == [False]
    trail = api.get("/api/accounts/audit", headers=headers).json()["entries"]
    assert any(e["action"] == "contact.number_fixed" and "(212) 555-0100 written as +1 212 555 0100" in e["detail"] for e in trail)


def test_the_console_and_signup_show_the_picker_and_the_number():
    assert '<select id="phone_country" name="phone_country"' in SIGNUP_HTML
    assert 'id="phone-hint"' in SIGNUP_HTML
    assert "function phonePicker(phones)" in SIGNUP_JS
    assert "Intl.DateTimeFormat().resolvedOptions().timeZone" in SIGNUP_JS
    assert '<select id="ct-country"' in CONSOLE_HTML and 'id="ct-phone-hint"' in CONSOLE_HTML
    assert "phone_country: $(\"ct-country\").value" in CONSOLE_JS
    assert "function checkPhone()" in CONSOLE_JS
    assert 'toast(`Added you. ${out.words' in CONSOLE_JS
    assert "No country code, so the" in CONSOLE_JS


# ---------------------------------------------------------------- rename

def test_rename_changes_only_the_name_and_is_written_down(api, operator_factory, sensor_factory):
    headers, tenant_body, _ = operator_factory()
    sensor_factory(headers, sensor_id="BAR-1", vertical="restaurant", location="Bar fridge")
    api.post("/api/sensor-pulse", headers=headers, json={"sensor_id": "BAR-1", "temperature_fahrenheit": 37.0})
    before = len(STORE.readings_for("BAR-1"))
    resp = api.post("/api/licenses/me/sensors/BAR-1/name", headers=headers, json={"location_name": "  Bar  fridge 2 "})
    assert resp.status_code == 200, resp.text
    assert resp.json()["message"] == "Renamed Bar fridge 2. Its readings, alerts, limits and sensor stay as they were."
    sensor = STORE.get_sensor("BAR-1")
    assert sensor.location_name == "Bar fridge 2" and sensor.named_by_person
    assert len(STORE.readings_for("BAR-1")) == before
    trail = api.get("/api/accounts/audit", headers=headers).json()["entries"]
    assert any(e["action"] == "sensor.renamed" and e["detail"] == "“Bar fridge” renamed “Bar fridge 2”." for e in trail)
    # A device's own label no longer replaces a name a person chose.
    STORE.update_sensor_location(sensor, "Remote Node 7")
    assert STORE.get_sensor("BAR-1").location_name == "Bar fridge 2"
    assert api.post("/api/licenses/me/sensors/NOPE/name", headers=headers, json={"location_name": "x"}).status_code == 404


def test_a_viewer_cant_rename(api, operator_factory, sensor_factory):
    headers, _, _ = operator_factory()
    sensor_factory(headers, sensor_id="BAR-1", vertical="restaurant", location="Bar fridge")
    made = api.post("/api/accounts/users", headers=headers, json={
        "email": "theo@example.com", "full_name": "Theo", "password": "correct-horse-battery", "role": "viewer"})
    assert made.status_code == 201, made.text
    token = api.post("/api/accounts/login", json={"email": "theo@example.com", "password": "correct-horse-battery"}).json()["token"]
    resp = api.post("/api/licenses/me/sensors/BAR-1/name", headers={"Authorization": f"Bearer {token}"},
                    json={"location_name": "Mine"})
    assert resp.status_code == 403


def test_the_card_has_a_rename_button():
    assert '<button class="btn btn-sm" data-rename="${esc(s.sensor_id)}">Rename</button>' in CONSOLE_JS
    assert '/api/licenses/me/sensors/${encodeURIComponent(sensor.sensor_id)}/name' in CONSOLE_JS
    assert '"sensor.renamed": "Unit renamed"' in CONSOLE_JS


# ---------------------------------------------------------------- moving down

def test_moving_down_at_renewal_is_recorded_shown_and_withdrawn(api, operator_factory):
    headers, tenant_body, _ = operator_factory(plan="growth")
    asked = api.post("/api/licenses/me/plan/move-down", headers=headers, json={"plan": "starter"})
    assert asked.status_code == 200, asked.text
    pending = asked.json()["plan_request"]
    assert pending["plan"] == "starter" and pending["plan_name"] == "Starter"
    assert pending["words"].startswith("Pending: you asked to move to Starter at renewal, on ")
    assert "until then nothing changes, and the price stays as it is" in pending["words"]
    tenant = STORE.get_tenant(tenant_body["tenant_id"])
    assert tenant.plan == "growth"  # nothing changes when it is asked
    overview = api.get("/api/console/overview", headers=headers).json()
    assert overview["account"]["plan_request"]["plan"] == "starter"
    trail = api.get("/api/accounts/audit", headers=headers).json()["entries"]
    assert any(e["action"] == "plan.move_down_requested" and "from Growth to Starter at renewal" in e["detail"] for e in trail)
    gone = api.delete("/api/licenses/me/plan/move-down", headers=headers)
    assert gone.status_code == 200 and gone.json()["plan_request"] is None
    assert api.get("/api/console/overview", headers=headers).json()["account"]["plan_request"] is None
    again = api.delete("/api/licenses/me/plan/move-down", headers=headers)
    assert again.json()["message"] == "There was no request to move down."


def test_moving_down_only_goes_down(api, operator_factory):
    headers, _, _ = operator_factory(plan="growth")
    up = api.post("/api/licenses/me/plan/move-down", headers=headers, json={"plan": "enterprise"})
    assert up.status_code == 409 and "isn't a move down" in up.json()["detail"]
    trial_headers, _, _ = operator_factory(plan="trial", company_name="Trial Cafe", email="t@example.com")
    trial = api.post("/api/licenses/me/plan/move-down", headers=trial_headers, json={"plan": "starter"})
    assert trial.status_code == 409


def test_the_money_tab_offers_and_shows_the_move_down():
    assert "function moveDownBlock(tenant, starter)" in CONSOLE_JS
    assert 'data-move-down="${p}">Ask to move to ${esc(names[p])} at renewal</button>' in CONSOLE_JS
    assert "Move down at renewal · <span class=\"s-warning\">pending</span>" in CONSOLE_JS
    assert "Withdraw the request" in CONSOLE_JS


# ---------------------------------------------------------------- one name for the plan

def test_the_money_tab_names_the_plan_and_calls_each_line_a_rate():
    assert "Your plan: <b>${esc(tenant.plan_name)}</b>" in CONSOLE_JS
    assert '<span class="u-c-ink-2">${esc(l.industry)} rate' in CONSOLE_JS


# ---------------------------------------------------------------- overnight

def test_the_night_window_is_last_night_on_the_business_clock(monkeypatch):
    import console_api

    monkeypatch.setattr(console_api, "business_time_zone", lambda tenant: "America/Chicago")
    tenant = SimpleNamespace()
    afternoon = datetime(2026, 11, 29, 20, 0, tzinfo=timezone.utc)  # 2 PM Chicago
    night = console_api.overnight_window(tenant, afternoon)
    assert night["from"] == datetime(2026, 11, 29, 4, 0, tzinfo=timezone.utc)  # 10 PM on the 28th
    assert night["to"] == datetime(2026, 11, 29, 12, 0, tzinfo=timezone.utc)   # 6 AM on the 29th
    assert night["so_far"] is False
    late = datetime(2026, 11, 30, 7, 0, tzinfo=timezone.utc)  # 1 AM Chicago
    tonight = console_api.overnight_window(tenant, late)
    assert tonight["from"] == datetime(2026, 11, 30, 4, 0, tzinfo=timezone.utc)
    assert tonight["to"] == late and tonight["so_far"] is True


def test_a_units_overnight_warmest_and_coldest(monkeypatch):
    import console_api

    start = datetime(2026, 11, 29, 4, 0, tzinfo=timezone.utc)
    night = {"from": start, "to": start + timedelta(hours=8), "time_zone": "America/Chicago", "so_far": False}
    rows = [SimpleNamespace(recorded_at=start - timedelta(hours=1), temperature_fahrenheit=50.0),
            SimpleNamespace(recorded_at=start + timedelta(hours=1), temperature_fahrenheit=36.0),
            SimpleNamespace(recorded_at=start + timedelta(hours=3), temperature_fahrenheit=44.5),
            SimpleNamespace(recorded_at=start + timedelta(hours=5), temperature_fahrenheit=35.2)]
    monkeypatch.setattr(console_api.STORE, "readings_for", lambda sensor_id, since=None: rows)
    got = console_api.overnight_for(SimpleNamespace(sensor_id="X"), night, "F")
    assert got["max_display"] == 44.5 and got["min_display"] == 35.2 and got["readings"] == 3
    assert got["max_at"] == "2026-11-29T07:00:00Z"
    monkeypatch.setattr(console_api.STORE, "readings_for", lambda sensor_id, since=None: rows[:1])
    assert console_api.overnight_for(SimpleNamespace(sensor_id="X"), night, "F") is None


def test_the_overview_carries_each_units_overnight(api, operator_factory, sensor_factory):
    headers, _, _ = operator_factory()
    sensor_factory(headers, sensor_id="BAR-1", vertical="restaurant", location="Bar fridge")
    unit = api.get("/api/console/overview", headers=headers).json()["sensors"][0]
    assert "overnight" in unit


# ---------------------------------------------------------------- trust

def test_the_trial_case_is_said_beside_the_promise():
    # 3.50.0: the heading is true in every case now (test_round27).
    assert "A late bill never switches alerts off while your agreement" in SIGNUP_HTML
    assert "A free trial is\n        not a bill: one that ends without a plan is watched for 14 more\n        days, then alerts stop until you choose one." in SIGNUP_HTML
    assert "A free trial is different: it isn't a bill." in PILOT


def test_setup_no_longer_claims_official_audit_sheets():
    from domain import INDUSTRY_PROFILES

    words = INDUSTRY_PROFILES["restaurant"]["shortcut_description"]
    assert "official" not in words and "a record, not a certificate" in words


def test_the_landing_page_says_only_what_was_checked():
    assert "warmed them up overnight" not in INDEX_HTML
    assert "of supermarkets in France and warmed them up, as" in INDEX_HTML


def test_the_robot_keeps_off_the_notices_card():
    assert '"#delivery-banner", "#notice-line",' in PILOT


def test_pilot_reads_the_late_bill_days_from_the_code():
    from contracts import DELINQUENT_AFTER_DAYS

    assert main.pilot_facts()["delinquent-days"] == str(DELINQUENT_AFTER_DAYS)
    assert 'delinquentDays: d.delinquentDays || ""' in PILOT


def test_the_console_hands_pilot_who_an_alert_reaches_by_first_name():
    assert "escalation: () => (state.token ? whoAlertReaches() : null)," in CONSOLE_JS
    assert "alertList: () => (state.token ? alertListNames() : null)," in CONSOLE_JS
    assert "function whoAlertReaches()" in CONSOLE_JS and "function alertListNames()" in CONSOLE_JS


def test_the_changelog_says_3_49_0():
    # Its own entry only: later rounds move VERSION on.
    assert "## 3.49.0 — 2026-11-29" in (ROOT / "CHANGELOG.md").read_text()
