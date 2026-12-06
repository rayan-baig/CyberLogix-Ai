"""Round 25 (3.48.0): every leading Yes or No follows the question, proof
of monitoring for an insurer, who closed an alert and why, roles without
opening the Team tab, and the reviewer's misses; a shorter sign-up
picker with a hint, a 320px pack address that fits, quiet hours on the
business's clock, a toast that never blocks a button, a business tool's
AI key note, the robot off cards and the Money tab's add-ons folded.

Pilot's answers (round 25's table of 268 new phrasings, its unseen batch
of 102 and the reviewer's named answers) are in
tests/js/kryozyn-pilot.test.js.
"""

from __future__ import annotations

from pathlib import Path

import main

ROOT = Path(__file__).resolve().parent.parent
STATIC = ROOT / "static"
CONSOLE_JS = (STATIC / "console.js").read_text()
CONSOLE_HTML = (STATIC / "console.html").read_text()
THEME = (STATIC / "theme.css").read_text()
PILOT = (STATIC / "pilot-kryozyn.js").read_text()
SIGNUP_HTML = (STATIC / "signup.html").read_text()
SIGNUP_JS = (STATIC / "signup.js").read_text()


def _function(source: str, name: str) -> str:
    start = source.index(f"function {name}(")
    end = source.index("\n}\n", start)
    return source[start:end]


def test_the_privacy_lead_follows_the_question():
    assert "function privacyLead(typed)" in PILOT
    assert '${privacyLead(ctx && ctx.label)}What we keep:' in PILOT
    assert '"Yes. "}What we keep' not in PILOT


def test_the_people_who_sign_in_reach_pilot_first_names_only():
    names = _function(CONSOLE_JS, "teamFirstNames")
    assert ".split(/\\s+/)[0]" in names and "email" not in names
    assert "state.team = team;" in _function(CONSOLE_JS, "renderTeam")
    assert 'return api("/api/accounts/users")' in CONSOLE_JS
    assert "function peopleLater()" in PILOT


def test_pilot_facts_carry_the_support_address_and_the_uptime():
    import legal
    from helpdesk import support_address

    facts = main.pilot_facts()
    assert facts["support-email"] == (support_address() or "")
    assert facts["uptime-target"] == f"{legal.UPTIME_TARGET_PERCENT:g}"
    assert 'supportEmail: d.supportEmail || "", uptimeTarget: d.uptimeTarget || "",' in PILOT


def test_the_sign_up_picker_is_short_with_a_hint(api):
    offer = api.get("/api/signup/sectors").json()
    common = offer["common"]
    assert [k["key"] for k in common] == ["restaurant", "shop", "pharmacy", "clinic"]
    assert [k["sector"] for k in common] == ["restaurant", "restaurant", "pharmacy", "pharmacy"]
    assert all(len(k["name"]) <= 18 for k in common), [k["name"] for k in common]
    assert all(k["hint"] for k in common)
    assert offer["other"]["name"] == "Other / not listed"
    assert '<span class="hint" id="industry-hint"></span>' in SIGNUP_HTML
    assert '$("industry-hint").textContent = KIND_HINTS[value] || "";' in _function(SIGNUP_JS, "showOther")


def test_a_row_never_runs_past_its_card_at_320px():
    block = THEME[THEME.index("A 320px phone (3.48.0)"):]
    assert ".row { min-width: 0; }" in block
    assert ".row input, .row select, .row textarea { min-width: 0; max-width: 100%; }" in block


def test_quiet_hours_start_on_the_business_clock():
    zone = _function(CONSOLE_JS, "businessZone")
    assert "state.data && state.data.time_zone" in zone
    assert "const zone = businessZone();" in _function(CONSOLE_JS, "rotaDefaults")
    assert '$("qh-tz").value = quiet ? quiet.timezone : businessZone();' in CONSOLE_JS


def test_a_toast_never_blocks_a_button():
    place = _function(CONSOLE_JS, "placeToasts")
    assert "if (!avoid.length && !buttons.length)" in place and "return least;" in place
    assert "covering > 0 && kind !== \"err\" ? 2600 : 5200" in _function(CONSOLE_JS, "toast")
    assert "pointer-events: none; }" in THEME[THEME.index("#toasts {"):THEME.index("#toasts {") + 400]


def test_the_ai_key_note_reads_as_a_business_tool():
    assert 'keyNoteShort: "The account holder adds the AI helper key.",' in PILOT
    assert "grown-ups" not in PILOT
    assert "its terms ask that the key holder be 18 or over." in PILOT


def test_the_robot_keeps_off_cards_on_phones():
    assert '.concat(path === "/demo" ? [".card", ".demo-verdict"] : [])' in PILOT
    assert '.concat(onConsole ? [".tile"] : [])' in PILOT
    assert '.concat(onToday ? [".need", ".verdict", ".month", ".did", ".intro", ".todo"] : [])' in PILOT


def test_the_money_tab_reads_plan_bill_then_the_rest():
    order = [CONSOLE_HTML.index(f'id="find-{card}"') for card in ("subscription", "invoices", "contract", "pause", "referrals")]
    assert order == sorted(order)
    opp = _function(CONSOLE_JS, "opportunities")
    assert '<details class="addons u-mt-14">' in opp and "</details>`;" in opp
    # 3.59.0: "Optional add-ons", named, not totalled.
    assert "<summary class=\"card-note\">Optional add-ons" in opp


def test_the_changelog_says_3_48_0():
    # Its own entry only: later rounds move VERSION on.
    assert "## 3.48.0 — 2026-11-29" in (ROOT / "CHANGELOG.md").read_text()
