"""Round 24 (3.47.0): every Pilot answer has a fit, checked after the pick,
so a loose word match gives way to the next answer that fits or to the
honest note; /today after Close anyway says it's closed and when a new
alert texts, once; plain words in Who did what; one count of kinds of
business; a 320px pack address with its Save on the card; distinct tiles.

Pilot's answers (round 24's table of 263 new phrasings, its unseen batch
of 100, the fit of every answer and the reviewer's named wrong answers and
misses) are in tests/js/kryozyn-pilot.test.js; /today's in
tests/js/today.test.js.
"""

from __future__ import annotations

import subprocess
from pathlib import Path

import main

ROOT = Path(__file__).resolve().parent.parent
STATIC = ROOT / "static"
CONSOLE_JS = (STATIC / "console.js").read_text()
CONSOLE_HTML = (STATIC / "console.html").read_text()
SIMPLE_JS = (STATIC / "simple.js").read_text()
THEME = (STATIC / "theme.css").read_text()
PILOT = (STATIC / "pilot-kryozyn.js").read_text()
PACK = (STATIC / "pilot-kryozyn-pack.js").read_text()
SIGNUP = (STATIC / "signup.html").read_text()


def _function(source: str, name: str) -> str:
    start = source.index(f"function {name}(")
    end = source.index("\n}\n", start)
    return source[start:end]


def test_every_pilot_answer_has_a_fit_checked_after_the_pick():
    assert "const FITS = {" in PILOT
    assert "function sureTopic(text) { const plain = politeStrip(text); return keyed(plain, fitted(plain, sureRaw(plain))); }" in PILOT
    assert "const pick = keyed(politeStrip(typed), fitted(politeStrip(typed), bestTopic(politeStrip(typed), mine)));" in PILOT
    assert "answerFits: () => TOPICS.map((t) => ({ id: t.id, fit: typeof FITS[t.id] === \"function\" }))," in PILOT


def test_today_after_close_anyway_says_it_once_with_the_units_limit():
    held = _function(SIMPLE_JS, "heldWords")
    assert "a new alert texts the list; keep the food cold until then." in held
    assert "unit.danger_above_display" in held and "c.alert_at" in held
    assert "closes by itself once it is cold, and a reading far past its" not in SIMPLE_JS
    assert "if (heldShown) jobs.splice(0, jobs.length, ...jobs.filter((j) => j.held !== heldShown));" in SIMPLE_JS
    # The test that words.js keeps for the console's card stays true.
    assert "is still ${c.word === \"Too cold\" ? \"too cold\" : \"too warm\"}" in SIMPLE_JS


def test_who_did_what_names_an_alert_by_its_unit_not_its_code():
    plain = _function(CONSOLE_JS, "plainAudit")
    script = plain + "\n}\n" + """
const out = [plainAudit("INC-2-PCST: food thrown away."), plainAudit("Note on INC-9-ZZZZ added")];
console.log(JSON.stringify(out));
"""
    state = ("const state = { data: { sensors: [{ sensor_id: 'COM-PREP-2', location_name: 'Commissary / Prep fridge, bakery' }], "
             "incidents: [{ incident_id: 'INC-2-PCST', sensor_id: 'COM-PREP-2' }] } };\n")
    got = subprocess.run(["node", "-e", state + script], capture_output=True, text=True, check=True).stdout
    assert got.strip() == '["The alert on Commissary / Prep fridge, bakery: food thrown away.","Note on an alert added"]'


def test_one_count_of_kinds_of_business():
    facts = main.pilot_facts()
    assert facts["sector-count"] == str(len(main._sector_pages()))
    assert "12 industries in all" not in PACK
    assert 'sectorCount: d.sectorCount || ""' in PILOT


def test_320px_pack_address_and_short_placeholders():
    block = THEME[THEME.index("A 320px phone (3.46.0)"):]
    assert ".addr-form .row > .grow { flex: 1 1 100%; }" in block
    assert "hooks.slack.com/services/..." not in CONSOLE_HTML + CONSOLE_JS
    assert 'placeholder="https://hooks.slack.com/…"' in CONSOLE_HTML
    assert '<option value="">Choose one</option>' in SIGNUP
    assert "you can change it later" not in SIGNUP


def test_the_tiles_never_say_the_same_count_twice():
    assert "function inRangeSaysOut(s) {" in CONSOLE_JS
    assert 'inRangeSaysOut(s) ? "each one sealed in order"' in CONSOLE_JS


def test_the_robot_keeps_off_the_demo_cards_and_the_for_header():
    assert '.concat(path === "/demo" ? [".demo-unit", ".demo-units"] : [])' in PILOT
    assert '.concat(path === "/for" || path.startsWith("/for/") ? ["header.top"] : [])' in PILOT


def test_the_trial_count_reads_as_words():
    assert "${left} more can be added" in PILOT
    assert 'count(left, "more")' not in PILOT


def test_the_changelog_and_version_say_3_47_0():
    # 3.48.0 followed; its entry stays in the changelog.
    assert "## 3.47.0" in (ROOT / "CHANGELOG.md").read_text()
