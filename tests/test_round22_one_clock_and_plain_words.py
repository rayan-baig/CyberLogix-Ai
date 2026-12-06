"""Round 22 (3.45.0): one clock everywhere, a 320px phone that reads
well, plain words in the bridge, the audit trail, the crew card and the
activity panel.

Pilot's answers (round 22's table of 225 new phrasings, its unseen batch
of 82 and the reviewer's named wrong answers and misses) are in
tests/js/kryozyn-pilot.test.js; the business's clock in CLXWords is in
tests/js/words.test.js.
"""

from __future__ import annotations

import re
from datetime import date
from pathlib import Path

import pytest

import demo_account
import firstday
import proofreports
from store import STORE

ROOT = Path(__file__).resolve().parent.parent
STATIC = ROOT / "static"
CONSOLE_JS = (STATIC / "console.js").read_text()
CONSOLE_HTML = (STATIC / "console.html").read_text()
SIMPLE_JS = (STATIC / "simple.js").read_text()
SIMPLE_CSS = (STATIC / "simple.css").read_text()
THEME = (STATIC / "theme.css").read_text()
INDUSTRY_CSS = (STATIC / "industry.css").read_text()
WORDS_JS = (STATIC / "words.js").read_text()
PILOT = (STATIC / "pilot-kryozyn.js").read_text()
BRIDGE = (ROOT / "hardware_bridge.py").read_text()
PASSWORD = "demo-password-for-tests"


@pytest.fixture()
def demo():
    firstday.forget()
    return demo_account.seed(password=PASSWORD)


def _owner(api):
    resp = api.post("/api/accounts/login", json={"email": demo_account.OWNER[1], "password": PASSWORD})
    assert resp.status_code == 200, resp.text
    return {"Authorization": f"Bearer {resp.json()['token']}"}


def _function(source: str, name: str) -> str:
    start = source.index(f"function {name}")
    return source[start:source.index("\n}\n", start)]


# --- 1. one clock: the business's, as the proof report finds it -------------------


def test_the_overview_carries_the_businesss_clock_for_every_alert(api, demo):
    overview = api.get("/api/console/overview", headers=_owner(api)).json()
    # The demo's on-call rotation keeps Central time, as its proof report does.
    assert overview["time_zone"] == "America/Chicago"
    tenant = STORE.get_tenant(demo["tenant_id"])
    assert proofreports._zone_name(tenant, None) == overview["time_zone"]
    assert overview["incidents"]
    for row in overview["incidents"]:
        assert row["time_zone"] == "America/Chicago"
        # Display only: the stored times stay UTC.
        assert row["opened_at"].endswith("Z") or row["opened_at"].endswith("+00:00"), row["opened_at"]


def test_a_business_naming_no_clock_leaves_the_readers_own(api, tenant_factory, sensor_factory, owner_headers):
    headers, tenant = tenant_factory(plan="growth", company_name="No Clock Cafe")
    sensor_factory(headers, sensor_id="WALK-IN", vertical="restaurant", location="Walk-in fridge", kind="fridge")
    for temp in (37.0, 70.0):
        api.post("/api/sensor-pulse", headers=headers, json={"sensor_id": "WALK-IN", "temperature_fahrenheit": temp})
    overview = api.get("/api/console/overview", headers={**headers, **owner_headers(headers)}).json()
    assert overview["time_zone"] == ""
    assert all(row["time_zone"] == "" for row in overview["incidents"])


def test_the_console_and_today_say_every_time_on_that_clock_labelled():
    assert "CLXWords.setZone(d.time_zone || null);" in _function(CONSOLE_JS, "render(d, health)")
    assert "CLXWords.setZone(data.time_zone || null);" in _function(SIMPLE_JS, "render(data)")
    # The one formatter does it, so the alert card, the timeline, /today,
    # the condition lines and Pilot all say the same time.
    assert "function setZone(zone)" in WORDS_JS
    assert "timeZoneName: \"short\"" in WORDS_JS
    assert "if (pageZone) return labelled(" in WORDS_JS
    assert "setZone, zone };" in WORDS_JS


def test_a_proof_report_old_or_new_still_checks_as_genuine(api, demo):
    tenant = STORE.get_tenant(demo["tenant_id"])
    first = min(r.recorded_at for r in STORE.readings_for(demo_account.HANDLED, complete=True))
    row = proofreports.make(tenant, None, date(first.year, first.month, 1))
    assert proofreports.check(row) == "genuine"
    page = api.get(f"/verify/{row['code']}")
    assert page.status_code == 200 and "genuine" in page.text.lower()


# --- 2. a 320px phone -----------------------------------------------------------------


def test_todays_rows_keep_their_width_on_a_phone():
    assert ":root.pilot-on .thing { padding-right: 60px; }" not in SIMPLE_CSS
    assert ".thing { padding-right" not in SIMPLE_CSS


def test_the_fleet_search_is_short_and_keeps_its_label():
    assert '`Search ${fleetWord === "fridges and freezers" ? "fridges" : fleetWord}…`' in CONSOLE_JS
    assert "location or site`" not in CONSOLE_JS
    assert '<label class="sr" for="fleet-search">Search the fleet</label>' in CONSOLE_HTML


def test_the_kind_of_business_shows_its_price_under_the_list_not_in_it():
    fill = CONSOLE_JS[CONSOLE_JS.index('$("add-vertical").innerHTML = ordered'):]
    fill = fill[:fill.index(".join(\"\");")]
    assert "monthly_usd" not in fill and "price_label" not in fill
    assert '<p class="field-hint" id="add-vertical-price" hidden></p>' in CONSOLE_HTML
    price = _function(CONSOLE_JS, "showVerticalPrice")
    # 3.62.0: the rate card's words come from verticalPriceWords (Starter where the account fits it).
    assert "verticalPriceWords(i)" in price
    assert "`$${i.monthly_usd} / ${i.billing_unit}`" in _function(CONSOLE_JS, "verticalPriceWords")
    assert "i.price_label" in price


def test_the_summary_tiles_put_their_words_under_the_figure_at_360px():
    block = THEME[THEME.index("@media (max-width: 360px) {"):]
    block = block[:block.index("}\n}") + 3]
    assert ".tile { grid-template-columns: minmax(0, 1fr); }" in block
    assert ".tile-foot { grid-column: 1 / -1; }" in block


def test_the_industry_pages_have_a_16px_gutter_on_a_phone():
    assert ".wrap > main { padding-left: 0; padding-right: 0; }" in INDUSTRY_CSS
    assert ".wrap { max-width: 760px; margin: 0 auto; padding: 22px 16px 70px; }" in INDUSTRY_CSS
    assert 'path === "/for" || path.startsWith("/for/") ? false : ["main"]' in PILOT


def test_the_robot_keeps_off_the_checklist_ticks_and_every_im_on_it():
    avoid = PILOT[PILOT.index("avoid: ["):PILOT.index("].filter((sel) =>")]
    for sel in ('".checklist .tick"', '"[data-ack]"', '"[data-fixed]"'):
        assert sel in avoid, sel


# --- 4. plain words -----------------------------------------------------------------------


def test_the_bridge_says_what_happened_in_plain_words(api, tenant_factory, owner_headers):
    assert "byod_architecture" not in BRIDGE
    assert '"and the on-call director alerted."' not in BRIDGE
    assert "and the person on call was alerted." in BRIDGE
    headers, tenant = tenant_factory(plan="enterprise", company_name="Harbor")
    owner = owner_headers(headers)
    made = api.post("/api/licenses/me/sensors", headers={**headers, **owner},
                    json={"sensor_id": "FRZ-1", "industry_vertical": "restaurant",
                          "location_name": "Walk-in", "external_device_sn": "556677"})
    assert made.status_code == 201, made.text
    api_key = STORE.get_tenant(tenant["tenant_id"]).api_key
    resp = api.post("/api/v1/bridge/sensor-webhook-ingest",
                    json={"api_key_token": api_key, "device_sn": "556677", "reading_value": 37.5})
    assert resp.status_code == 200, resp.text
    body = resp.json()
    assert "byod_architecture" not in body
    assert body["action_taken_by_ai"] == "Reading recorded; within its limits."
    assert "director" not in str(body)


def test_the_audit_trail_names_each_line_in_plain_words():
    names = CONSOLE_JS[CONSOLE_JS.index("const AUDIT_NAMES = {"):CONSOLE_JS.index("function auditWords")]
    assert '"incident.corrective_action": "Food note added"' in names
    assert '"incident.acknowledged": "Alert answered"' in names
    assert '"doorstep.adopted": "Waiting device added"' in names
    # Every code the server writes has a name of its own.
    codes = set()
    for path in ROOT.glob("*.py"):
        text = path.read_text()
        for call in re.finditer(r"(?:record_audit|write_audit)\(", text):
            codes.update(re.findall(r'"([a-z_]+\.[a-z_.]+)"', text[call.end():call.end() + 400])[:1])
    missing = sorted(c for c in codes if f'"{c}":' not in names and not c.startswith("test."))
    assert missing == [], missing


def test_the_crew_card_says_which_list_it_is():
    staff = _function(CONSOLE_JS, "renderStaff")
    assert '<div class="sub">Nobody on the books yet.' not in staff
    assert "No staff records yet." in staff
    assert "Who gets" in staff and "People who can sign in" in staff
    assert "Staff records (${here.length})" in staff
    assert "A separate list from Who gets alerts and People who can sign in." in CONSOLE_HTML
    assert "person(s)" not in CONSOLE_JS


def test_recent_activity_says_what_it_is_for_when_empty():
    assert 'logToConsole("Session opened."' not in CONSOLE_JS
    assert "Nothing yet on this visit." in CONSOLE_JS
    assert "Who did what, on the Setup tab" in CONSOLE_JS
    assert 'const empty = body.querySelector(".term-empty");' in _function(CONSOLE_JS, "logToConsole")


# --- the version ------------------------------------------------------------------------


def test_the_changelog_and_version_say_3_45_0():
    # 3.46.0 followed; its entry stays in the changelog.
    assert "## 3.45.0" in (ROOT / "CHANGELOG.md").read_text()
