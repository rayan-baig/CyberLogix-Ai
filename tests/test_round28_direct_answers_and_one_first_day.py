"""Round 28 (3.51.0): Pilot answers a role change, the account's own facts
and the easy questions directly; one first day of watching on the
business's clock everywhere; a month before the first readings said on the
page; a plain sign-up message for a made-up email; the landing page's
promise true for a rotation."""

import re
from datetime import date, datetime, timezone
from pathlib import Path
from unittest import mock

import console_api
import proofreports
from store import STORE

ROOT = Path(__file__).resolve().parent.parent
CONSOLE_JS = (ROOT / "static" / "console.js").read_text()
CONSOLE_HTML = (ROOT / "static" / "console.html").read_text()
SIMPLE_JS = (ROOT / "static" / "simple.js").read_text()
SIGNUP_JS = (ROOT / "static" / "signup.js").read_text()
INDEX = (ROOT / "static" / "index.html").read_text()
PILOT = (ROOT / "static" / "pilot-kryozyn.js").read_text()


def _report(tenant, began, gaps_since, now):
    with mock.patch("proofreports._zone_name", return_value="America/Chicago"), \
            mock.patch.object(STORE, "gap_log_since", return_value=gaps_since):
        return proofreports.build(tenant, None, date(2026, 11, 1), now=now)


def test_the_report_header_and_its_footer_name_one_day_on_the_business_clock(tenant_factory, sensor_factory):
    # The first reading at 2:30 AM UTC on Nov 22 is 8:30 PM on Nov 21 in
    # Chicago: the header said Nov 21 and the footer Nov 22 (UTC).
    headers, made = tenant_factory()
    sensor_factory(headers, sensor_id="DAY-1", vertical="restaurant", location="Walk-in")
    tenant = STORE.get_tenant(made["tenant_id"])
    first = datetime(2026, 11, 22, 2, 30, tzinfo=timezone.utc)
    STORE.get_sensor("DAY-1").registered_at = first
    body = _report(tenant, first, first, datetime(2026, 11, 28, 18, 0, tzinfo=timezone.utc))
    header = proofreports._day_on_clock(body["watched_from"], body["timezone"])
    assert header == "Nov 21, 2026"
    assert body["coverage"]["note"].startswith("Gaps in data have been written down since Nov 21, 2026.")
    assert "Nov 22" not in body["coverage"]["note"]


def test_watching_began_is_the_reports_own_rule(tenant_factory, sensor_factory):
    headers, made = tenant_factory()
    sensor_factory(headers, sensor_id="DAY-2", vertical="restaurant", location="Walk-in")
    sensor_factory(headers, sensor_id="DAY-3", vertical="restaurant", location="Freezer")
    tenant = STORE.get_tenant(made["tenant_id"])
    gaps = datetime(2026, 11, 20, tzinfo=timezone.utc)
    STORE.get_sensor("DAY-2").registered_at = datetime(2026, 11, 22, 2, 30, tzinfo=timezone.utc)
    STORE.get_sensor("DAY-3").registered_at = datetime(2026, 11, 19, tzinfo=timezone.utc)
    with mock.patch.object(STORE, "gap_log_since", return_value=gaps):
        began = proofreports.watching_began(tenant)
        body = proofreports.build(tenant, None, date(2026, 11, 1), now=datetime(2026, 11, 28, tzinfo=timezone.utc))
    # The later of each sensor's first day and the gap log, the earliest of those.
    assert began == gaps
    assert body["watched_from"] == "2026-11-20T00:00:00Z"


def test_the_overview_hands_pilot_when_watching_began(api, tenant_factory, sensor_factory):
    headers, made = tenant_factory()
    overview = api.get("/api/console/overview", headers=headers).json()
    assert overview["watched_since"] is None
    sensor_factory(headers, sensor_id="DAY-4", vertical="restaurant", location="Walk-in")
    tenant = STORE.get_tenant(made["tenant_id"])
    overview = api.get("/api/console/overview", headers=headers).json()
    want = proofreports.watching_began(tenant)
    assert overview["watched_since"] == want.strftime("%Y-%m-%dT%H:%M:%SZ")
    assert console_api._watched_since(tenant) == overview["watched_since"]


def test_pilot_says_monitoring_began_on_the_business_clock():
    assert "dd.watched_since" in PILOT
    assert "const day = dayOn(new Date(began).toISOString(), zone);" in PILOT


def test_pilot_is_told_the_referral_trial_and_growths_size():
    import main
    from domain import PLAN_TIERS
    from pricing import REFERRAL_TRIAL_DAYS

    facts = main.pilot_facts()
    assert facts["referral-days"] == str(REFERRAL_TRIAL_DAYS)
    assert facts["growth-units"] == str(PLAN_TIERS["growth"]["max_sensors"])


def test_a_month_before_the_first_readings_is_said_on_the_page():
    assert re.search(r'<form id="proof-report-form"[^>]*\bnovalidate\b', CONSOLE_HTML)
    assert 'id="proof-report-msg" role="alert"' in CONSOLE_HTML
    assert "No readings before ${monthWords(box.min)}" in CONSOLE_JS
    assert "if (showProofMonthProblem()) return;" in CONSOLE_JS


def test_the_server_still_refuses_a_month_before_the_business_joined(api, tenant_factory, owner_headers):
    headers, made = tenant_factory()
    owner = owner_headers(headers)
    tenant = STORE.get_tenant(made["tenant_id"])
    joined = tenant.activated_at
    before = f"{joined.year - 1}-{joined.month:02d}"
    got = api.post("/api/proof-reports", headers=owner, json={"month": before})
    assert got.status_code == 422
    assert got.json()["detail"] == "That month is before this business joined."


def test_a_made_up_email_domain_gets_a_plain_sentence_and_is_still_refused(api):
    body = {"company_name": "Corner Bistro", "full_name": "Sam Example", "email": "sam@bistro.invalid",
            "password": "a-long-password-1", "contact_phone": "(312) 555-0142"}
    got = api.post("/api/signup", json=body)
    assert got.status_code == 422
    assert got.json()["detail"][0]["loc"][-1] == "email"
    assert 'if (field === "email") return "Please use a real email address you can get mail at.";' in SIGNUP_JS


def test_the_landing_promise_is_true_for_a_rotation():
    assert "keeps calling until one of" not in INDEX
    assert "texts the people on call, and on Growth and up it phones them in turn" in INDEX
    assert "a person is woken until one of them answers" not in INDEX


def test_the_bridges_hand_pilot_each_persons_quiet_hours():
    for page in (CONSOLE_JS, SIMPLE_JS):
        assert "quiet: c.quiet_hours ? `${c.quiet_hours.start} to ${c.quiet_hours.end}" in page


def test_the_version_is_3_51_0():
    assert (ROOT / "VERSION").read_text().strip() == "3.51.0"
    assert "## 3.51.0 — 2026-11-29" in (ROOT / "CHANGELOG.md").read_text()
