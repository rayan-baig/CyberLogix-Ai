"""Round 23 (3.46.0): an alert that is over is told as it happened; the
alert card behind "Closed. What about the food?" says it is closed; "Said
it's fixed" goes in Who did what once per alert; a 320px console with
nothing squeezed; one password rule; plain words in the insurance pack;
OmniArmor said for what it is; the food kept said as the estimate it is.

Pilot's answers (round 23's table of 212 new phrasings, its unseen batch
of 82 and the reviewer's named wrong answers and misses) are in
tests/js/kryozyn-pilot.test.js.
"""

from __future__ import annotations

from datetime import date
from pathlib import Path

import accounts
import demo_account
import firstday
import food_value
import proofreports
from store import STORE

import tests.test_its_fixed_and_one_clock as base
from tests.test_its_fixed_and_one_clock import open_alert

# The same café and the same recording phone as the "It's fixed" tests.
cafe = base.cafe
phone = base.phone

ROOT = Path(__file__).resolve().parent.parent
STATIC = ROOT / "static"
CONSOLE_JS = (STATIC / "console.js").read_text()
CONSOLE_HTML = (STATIC / "console.html").read_text()
ANSWER_JS = (STATIC / "answer.js").read_text()
SIMPLE_JS = (STATIC / "simple.js").read_text()
THEME = (STATIC / "theme.css").read_text()
PILOT = (STATIC / "pilot-kryozyn.js").read_text()
SAMPLE_PACK = (STATIC / "sample-pack.html").read_text()
PASSWORD = "demo-password-for-tests"


def _function(source: str, name: str) -> str:
    start = source.index(f"function {name}")
    return source[start:source.index("\n  }\n", start)]


# --- 2. /today after Close anyway, and "Said it's fixed" once -----------------------


def test_the_alert_card_is_drawn_closed_before_the_food_sheet_opens():
    after = _function(ANSWER_JS, "afterClose")
    # The page draws the closed alert from the server's answer, then looks
    # again, and only then is "Closed. What about the food?" opened.
    assert after.index("cfg.closed(id, body.incident)") < after.index("showModal")
    assert after.index("cfg.done();\n    const d = buildFood();") < after.index("showModal")
    # /today hands over how to draw it.
    assert "closed: (id, incident) => {" in SIMPLE_JS
    assert 'Object.assign(i, incident, { state: "resolved" });' in SIMPLE_JS


def test_said_its_fixed_goes_in_who_did_what_once_per_alert(api, cafe, phone):
    headers, rosa, tenant = cafe
    incident_id = open_alert(api, headers)

    # It's fixed, "OK, keep watching it", and again, three times.
    for _ in range(3):
        resp = api.post(f"/api/voice/resolve/{incident_id}", headers=rosa, json={})
        assert resp.status_code == 409, resp.text

    rows = api.get("/api/accounts/audit?limit=50", headers=rosa).json()["entries"]
    said = [r for r in rows if r.get("action") == "incident.fix_reported"]
    assert len(said) == 1, said
    # The alert keeps who said it first, and the close is still recorded.
    incident = STORE.get_incident(incident_id)
    assert incident.fix_reported_by == "Rosa Test <rosa@cafe.example>"
    closed = api.post(f"/api/voice/resolve/{incident_id}", headers=rosa,
                      json={"close_anyway": True, "note": "Called for a repair"})
    assert closed.status_code == 200, closed.text
    rows = api.get("/api/accounts/audit?limit=50", headers=rosa).json()["entries"]
    assert [r.get("action") for r in rows].count("incident.resolved") == 1


# --- 3. a 320px console ----------------------------------------------------------------


def test_nothing_is_squeezed_beside_its_buttons_under_360px():
    block = THEME[THEME.index("A 320px phone (3.46.0)"):]
    assert "@media (max-width: 359px)" in block
    assert "#hook-form .row > #hook-target { flex: 1 1 100%; }" in block
    assert ".fc-row > .grow, .site-row > .grow { flex: 1 1 100%; }" in block
    assert '<div class="site-row u-d-flex' in CONSOLE_JS


def test_the_placeholders_are_short():
    assert 'placeholder="e.g. 12 High St"' in CONSOLE_HTML
    assert 'placeholder="e.g. Main St"' in CONSOLE_HTML
    assert "12 High Street, Springfield" not in CONSOLE_HTML
    assert 'placeholder="First password, 10+"' in CONSOLE_HTML
    assert 'placeholder="New password, 10+"' in CONSOLE_HTML


def test_one_password_rule_everywhere_as_the_server_enforces_it():
    # The server takes 10 everywhere (sign-up, a new person, a change, a
    # reset); the labels said 10 in one place and 12 in another.
    assert accounts.MIN_PASSWORD_LENGTH == 10
    assert "12 or more" not in CONSOLE_HTML
    assert 'minlength="12"' not in CONSOLE_HTML
    assert CONSOLE_HTML.count('minlength="10"') >= 3


def test_the_robot_keeps_off_the_pricing_headline():
    assert '.concat(path === "/pricing" ? ["main > h1"] : [])' in PILOT


# --- 4. plain words and honest figures ---------------------------------------------


def test_the_insurance_pack_says_earlier_alerts_on_this_unit():
    assert "Earlier alerts on this unit" in CONSOLE_JS
    assert "Earlier alerts on this unit" in SAMPLE_PACK
    assert "Prior incidents on this asset" not in CONSOLE_JS
    assert "Prior incidents on this asset" not in SAMPLE_PACK


def test_omniarmor_is_said_for_what_it_is():
    assert "(our food-safety checklist app)" in CONSOLE_JS
    assert "%%CHECKLIST_APP%% (our food-safety checklist app)" in CONSOLE_HTML
    assert "%%CHECKLIST_APP%%, our food-safety" in CONSOLE_HTML
    # The connection itself stays.
    assert 'id="find-omniarmor"' in CONSOLE_HTML


def test_the_food_kept_is_an_estimate_with_what_it_is_made_of():
    assert "Food kept · 30 days (estimate)" in CONSOLE_JS
    assert "× the subscription" not in CONSOLE_JS
    assert "Not a count of your own stock." in CONSOLE_JS
    assert "Not a count of your own stock." in SIMPLE_JS
    # Each kept alert says whose typical stock it is counted at.
    assert set(food_value.STOCK_USD["food"]) == {"fridge", "freezer", "walk-in fridge", "walk-in freezer"}


def test_the_roi_rows_say_which_kind_of_unit_the_estimate_is_for():
    firstday.forget()
    seeded = demo_account.seed(password=PASSWORD)
    import pricing

    tenant = STORE.get_tenant(seeded["tenant_id"])
    roi = pricing.build_roi(tenant, 30)
    kept = [r for r in roi["detail"] if r["caught_failure"]]
    assert kept and all(r["stock_kind"] for r in kept)
    assert kept[0]["stock_kind"] == "walk-in freezer"


def test_a_proof_report_old_or_new_still_checks_as_genuine(api):
    firstday.forget()
    seeded = demo_account.seed(password=PASSWORD)
    tenant = STORE.get_tenant(seeded["tenant_id"])
    first = min(r.recorded_at for r in STORE.readings_for(demo_account.HANDLED, complete=True))
    row = proofreports.make(tenant, None, date(first.year, first.month, 1))
    assert proofreports.check(row) == "genuine"
    page = api.get(f"/verify/{row['code']}")
    assert page.status_code == 200 and "genuine" in page.text.lower()


# --- 1. Pilot, in the page's own words ------------------------------------------------


def test_pilot_reads_texts_off_from_the_page():
    assert 'textsOff: () => (typeof state.textsOff === "boolean" ? state.textsOff : null),' in CONSOLE_JS
    assert "textsOff: () => (meAsked ? textsOff : null) });" in SIMPLE_JS


# --- the version ------------------------------------------------------------------------


def test_the_changelog_and_version_say_3_46_0():
    assert (ROOT / "VERSION").read_text().strip() == "3.46.0"
    assert (ROOT / "CHANGELOG.md").read_text().split("## ")[1].startswith("3.46.0")
