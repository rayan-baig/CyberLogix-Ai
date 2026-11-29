"""Round 30 (3.53.0): Pilot robust to wording (abbreviations made plain,
every unit counted, either/or named, misspelt names everywhere, short
follow-ups, synonyms, one answer for a number abroad, the rest of the
sums); a free trial's days left in the console and on /today; the help
page no longer calls the trial "text alerts only"; the sign-up form's
country above the number on a phone. Pilot's own answers are tested in
Node (tests/js/kryozyn-pilot-r30.test.js, run by tests/test_pilot.py)."""

from pathlib import Path

import helpdesk
import main

ROOT = Path(__file__).resolve().parent.parent
CONSOLE_HTML = (ROOT / "static" / "console.html").read_text()
CONSOLE_JS = (ROOT / "static" / "console.js").read_text()
SIMPLE_HTML = (ROOT / "static" / "simple.html").read_text()
SIMPLE_JS = (ROOT / "static" / "simple.js").read_text()
WORDS = (ROOT / "static" / "words.js").read_text()
SIGNUP_CSS = (ROOT / "static" / "signup.css").read_text()
PILOT = (ROOT / "static" / "pilot-kryozyn.js").read_text()


# ---- the free trial's days left ---------------------------------------------


def test_the_trial_badge_is_in_the_console_header_and_on_today():
    assert '<span class="chip chip-trial" id="chip-trial" hidden></span>' in CONSOLE_HTML
    assert 'const trialWords = CLXWords.trialBadge(d.account);' in CONSOLE_JS
    assert '$("chip-trial").hidden = !trialWords;' in CONSOLE_JS
    assert '<span class="chip chip-trial" id="trial-badge" hidden></span>' in SIMPLE_HTML
    assert "CLXWords.trialBadge(data.account)" in SIMPLE_JS


def test_the_badge_says_the_days_left_and_the_day_it_ends_only_on_a_trial():
    # words.js, on the business's clock; nothing off a trial.
    assert "function trialBadge(account)" in WORDS
    assert 'if (!a.on_trial) return "";' in WORDS
    assert "`Free trial: ${count(left, \"day\")} left${day ? ` (ends ${day})` : \"\"}`" in WORDS
    assert "...(pageZone ? { timeZone: pageZone } : {})" in WORDS


def test_the_badge_is_not_hidden_with_the_other_chips_on_a_phone():
    theme = (ROOT / "static" / "theme.css").read_text()
    assert ".chip-trial { color: var(--ink); border-color: var(--accent); white-space: nowrap; }" in theme
    for rule in ("body.acct-small #chip-user", ".nav .status-line, #chip-user, #chip-plan, #chip-seats, #chip-spend {"):
        block = theme.split(rule, 1)[1].split("}", 1)[0]
        assert "chip-trial" not in block


def test_a_trial_overview_carries_what_the_badge_reads(api):
    made = api.post("/api/signup", json={
        "company_name": "Badge Cafe", "full_name": "Sam Doe", "email": "sam.badge@badge.example",
        "password": "espresso-shots-44", "contact_phone": "+15550103322", "industry_vertical": "restaurant"})
    assert made.status_code == 201, made.text
    token = made.json()["token"]
    got = api.get("/api/console/overview", headers={"Authorization": "Bearer " + token}).json()
    account = got["account"]
    assert account["on_trial"] is True
    assert isinstance(account["days_to_expiry"], int) and account["days_to_expiry"] >= 13
    assert account["expires_at"]
    assert got.get("time_zone") is None or isinstance(got["time_zone"], str)


# ---- the help page tells the truth about the trial's calls ------------------


def test_the_help_page_no_longer_says_the_trial_is_text_only():
    from costs import TRIAL_CALLS_TOTAL

    answers = " ".join(" ".join(item["a"]) for item in helpdesk.faq())
    assert "Trial: up to 5 sensors, text alerts only." not in answers
    assert f"Trial: up to 5 sensors, with {TRIAL_CALLS_TOTAL} phone calls to try." in answers
    assert "the Trial and Starter plans send texts only" not in answers
    assert "the Starter plan sends texts only." in answers
    assert f"The free Trial includes {TRIAL_CALLS_TOTAL} phone calls in all" in answers
    docs = (ROOT / "docs" / "help.html").read_text()
    assert "text alerts only. Starter" not in docs and "the Trial and Starter plans send texts only" not in docs
    pack = (ROOT / "static" / "pilot-kryozyn-pack.js").read_text()
    assert "Trial and Starter send texts" not in pack


# ---- sign-up on a phone ------------------------------------------------------


def test_the_country_goes_above_the_number_on_a_phone():
    block = SIGNUP_CSS.split("@media (max-width: 420px) {", 1)[1].split("\n}", 1)[0]
    assert ".phone-row { flex-direction: column; gap: 8px; }" in block
    assert ".phone-row select, .phone-row input { flex: 0 0 auto; width: 100%; max-width: 100%; }" in block


# ---- Pilot's facts and its new steps -----------------------------------------


def test_pilot_knows_the_longest_defrost_that_is_held():
    from patterns import DEFROST_MAX_MINUTES

    assert main.pilot_facts()["defrost-max"] == f"{float(DEFROST_MAX_MINUTES):g}"
    assert 'defrostMax: d.defrostMax || "",' in PILOT


def test_pilot_makes_the_words_plain_before_it_matches_them():
    # The submit handler: normalise, then a follow-up read with the last
    # what-if, unit or person, then the misspelt names put right.
    assert "const plain = fixTypos(normalise(text));" in PILOT
    assert "follow = followUp(plain);" in PILOT
    # Every routed question passes the same steps.
    assert "const typed = sending ? asking.text : fixTypos(normalise(said0));" in PILOT
    # An either/or question is never answered Yes or No.
    assert "&& !eitherOr(t);" in PILOT


def test_the_version_is_3_53_0():
    assert (ROOT / "VERSION").read_text().strip() == "3.53.0"
    assert "## 3.53.0 — 2026-11-29" in (ROOT / "CHANGELOG.md").read_text()
