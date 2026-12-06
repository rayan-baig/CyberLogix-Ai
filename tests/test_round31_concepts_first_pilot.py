"""Round 31 (3.54.0): Pilot reads concepts first (what one alert costs,
when the calls start, when a sensor counts as offline, a battery, a tax at
a rate, the coldest unit, which button closes an alert), makes more
abbreviations plain, carries follow-ups, keeps each plan's sensor cap,
sums units over unequal sites, and tells a visitor what it tells an
owner; the "Add your AI key" line is only for someone signed in; the
sign-up form's longest country fits at 320px. Pilot's own answers are
tested in Node (tests/js/kryozyn-pilot-r31.test.js, run by
tests/test_pilot.py)."""

from pathlib import Path

import main
from domain import PLAN_TIERS

ROOT = Path(__file__).resolve().parent.parent
PILOT = (ROOT / "static" / "pilot-kryozyn.js").read_text()
SIGNUP_CSS = (ROOT / "static" / "signup.css").read_text()


def test_the_version_is_3_54_0():
    # Its own entry only: later rounds move VERSION on.
    assert "## 3.54.0 — 2026-11-29" in (ROOT / "CHANGELOG.md").read_text()


def test_pilot_knows_each_plans_sensor_cap_from_the_code():
    facts = main.pilot_facts()
    assert facts["growth-units"] == str(PLAN_TIERS["growth"]["max_sensors"])
    assert facts["enterprise-units"] == str(PLAN_TIERS["enterprise"]["max_sensors"])
    # Read from the script tag, never typed into Pilot.
    assert 'enterpriseUnits: d.enterpriseUnits || "",' in PILOT


def test_concepts_are_routed_before_every_other_phrase():
    phrases = PILOT.split("const PHRASES = [", 1)[1]
    assert phrases.index("...R31_PHRASES.map") < phrases.index("...R30_PHRASES.map")
    # The alert's cost comes before the food lost, the battery before the
    # count of every unit, the call's wait before the calls in general.
    r31 = PILOT.split("const R31_PHRASES = [", 1)[1].split("\n  ];", 1)[0]
    for route in ('[alertCost31, "fees"]', '[callWhen31, "calls"]', '[offlineWhen31, "noreadings"]',
                  '[battery31, "battery"]', '[taxMaths31, "tax"]', '[coldest31, "warmest"]'):
        assert route in r31, route


def test_the_key_line_is_only_offered_to_someone_signed_in():
    assert ('get answerMore() { return signedIn() ? "Want more? Add your AI key to ask anything." : false; },'
            in PILOT)


def test_the_longest_country_fits_the_signup_form_at_320px():
    # "+971 United Arab Emirates" lost its last letter at 320px: on a phone
    # the card and the country box give back side padding.
    phone = SIGNUP_CSS.split("3.54.0: at 320px", 1)[1]
    block = phone.split("@media (max-width: 420px) {", 1)[1].split("\n}", 1)[0]
    assert ".card { padding: 22px 14px; }" in block
    assert ".phone-row select { padding-left: 10px; padding-right: 8px; }" in block
    narrow = phone.split("@media (max-width: 360px) {", 1)[1].split("\n}", 1)[0]
    # 3.64.0: the page keeps its 34px phone gutter (and .shell's top padding) down to 320px; there the card and
    # the country box give back a little more side padding instead.
    assert ".card { padding-left: 10px; padding-right: 10px; }" in narrow
    assert ".phone-row select { padding-left: 8px; padding-right: 6px; }" in narrow
