"""Round 32 (3.55.0): Pilot reads an estate whole (a count at each
location, locations added, follow-ups that change one count, ask by the
year or switch the kind of unit), needs a concept route's own concept,
compares the plan pair asked about, and reads the account's own "which
site has the most", readings out of range, who can see the Money tab, a
call going out now and "heard from"; the key pill is not offered to an
anonymous visitor; the simulated units' counter stays on one line at
375px; the sample alert says a reading to one decimal; a UAE number is
grouped as it is written there. Pilot's own answers are tested in Node
(tests/js/kryozyn-pilot-r32.test.js, run by tests/test_pilot.py) and its
estimates against pricing.quote_monthly by
tests/test_round32_estimate_grid.py."""

from pathlib import Path

import phones
import pricing
import simulator

ROOT = Path(__file__).resolve().parent.parent
PILOT = (ROOT / "static" / "pilot-kryozyn.js").read_text()
THEME = (ROOT / "static" / "theme.css").read_text()


def test_the_version_is_3_55_0():
    assert (ROOT / "VERSION").read_text().strip() == "3.55.0"
    assert "## 3.55.0 — 2026-11-29" in (ROOT / "CHANGELOG.md").read_text()


def test_an_estate_is_read_once_and_routed_first():
    # One reader (est32) for every wording, routed before round 31's concepts.
    assert "function est32(text)" in PILOT
    phrases = PILOT.split("const PHRASES = [", 1)[1]
    assert phrases.index("...R32_PHRASES.map") < phrases.index("...R31_PHRASES.map")
    r32 = PILOT.split("const R32_PHRASES = [", 1)[1].split("\n  ];", 1)[0]
    for route in ('[estAsked32, "quote"]', '[convert32, "celsius"]', '[planPairAsked32, "plan"]', '[siteRank32, "sites"]',
                  '[outRange32, "outrange"]', '[callingNow32, "callingnow"]', '[heard32, "heard"]', '[moneyRole32, "canrole"]'):
        assert route in r32, route
    # A count at each location is priced by the invoice's own sum (priceFor):
    # the chain discount from 5 locations, the extra units undiscounted.
    split = PILOT.split("function splitQuote(counts, pharmacy, typed) {", 1)[1].split("\n  }\n", 1)[0]
    assert "const priced = priceFor({ counts, pharmacy });" in split


def test_a_concept_route_needs_its_concept():
    # Breast milk is the milk itself, never a nursery or a day care alone.
    milk = PILOT.split("const milk31 = (t) =>", 1)[1].split("\n  const ", 1)[0]
    assert "day ?care" not in milk.split("||")[0]
    assert "dog|doggy|pet" in milk


def test_trades_follow_the_pricing_page_and_the_sign_up_kinds():
    import signup

    kinds = [k["name"] for k in signup.COMMON_KINDS] + [signup.OTHER_KIND["name"]]
    for name in kinds:
        assert name in PILOT, name
    # Restaurants and pharmacies per location; every other trade by quote.
    page = (ROOT / "static" / "pricing.html").read_text()
    assert "Every other trade is\n    priced by quote" in page
    assert "It's priced like a café" not in PILOT
    assert "A nursery is priced by quote" in PILOT


def test_the_key_pill_is_for_someone_who_can_add_a_key():
    assert "function keyPillShown() { return ownPage || signedIn(); }" in PILOT
    assert "}).concat(keyPillShown() ? [{ icon: \"key\", label: \"Add my AI key\", action: \"settings\" }] : []);" in PILOT


def test_the_simulated_counter_stays_on_one_line():
    assert ".sim-head #sim-note { flex: 1 0 auto; white-space: nowrap; }" in THEME


def test_the_sample_alert_says_a_reading_to_one_decimal():
    assert simulator._one_place(15.111) == "15.1"
    assert simulator._one_place(4.44) == "4.4"
    assert simulator._one_place(None) == "not reported"
    assert simulator._one_place_text("Too warm: 15.11°C (limit 5°C).") == "Too warm: 15.1°C (limit 5°C)."
    assert simulator._one_place_text("Too warm: 59.2°F (limit 41°F).") == "Too warm: 59.2°F (limit 41°F)."


def test_the_sample_alert_text_in_celsius_has_one_decimal(monkeypatch):
    from store import Tenant

    class Unit:
        unit_id, name, vertical, started, broken_at = "SIM-1", "Walk-in", "restaurant", 0.0, 0.0

    monkeypatch.setattr(simulator, "reading_at", lambda unit, tick: 59.2)
    monkeypatch.setattr(simulator, "_tick_now", lambda unit: 10)
    monkeypatch.setattr(simulator.STORE, "sms_recipients", lambda tenant: [])
    tenant = Tenant.__new__(Tenant)
    tenant.temperature_unit, tenant.company_name = "C", "Copper Kettle"
    shown = simulator.describe(Unit(), tenant)
    text = shown["would_alert"]["text"]
    assert "is at 15.1°C." in text, text
    assert "15.11" not in text


def test_a_uae_number_is_grouped_as_it_is_written_there():
    assert phones.display("+971501234567") == "+971 50 123 4567"
    assert phones.display("+97141234567") == "+971 4 123 4567"
    assert phones.check("050 123 4567", "AE")["display"] == "+971 50 123 4567"
    # Every other country as before.
    assert phones.display("+447700900123") == "+44 7700 900123"
    assert phones.display("+15550100100") == "+1 555 010 0100"
    # Pilot's own copy of phones.display says it the same way.
    assert 'if (dial === "971" && rest.length === 9) return `+971 ${rest.slice(0, 2)} ${rest.slice(2, 5)} ${rest.slice(5)}`;' in PILOT


def test_no_price_changed():
    assert pricing.STARTER_MONTHLY_USD == 59.0
    assert pricing.PRICE_BOOK["restaurant"]["monthly_usd"] == 149.0
    assert pricing.PRICE_BOOK["pharmacy"]["monthly_usd"] == 199.0
    assert pricing.UNITS_PER_LOCATION == 10
    assert pricing.EXTRA_UNIT_MONTHLY_USD == 15.0
    assert pricing.CHAIN_DISCOUNT_TIERS == ((5, 10.0), (20, 20.0))
