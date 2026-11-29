"""Round 29 (3.52.0): Pilot works out a changed bill and the account's own
slots (how many people, a person's number, a kind of unit), puts right a
misspelt name, and refuses a near-match; anyone can reach a person through
the help page's contact form; sign-up refuses the example domains; the
Money tab offers Starter only where it fits; the robot keeps off "What you
pay"; a toast is placed again once the page moves; /today names no
currency. Pilot's own answers are tested in Node (tests/js/
kryozyn-pilot-r29.test.js, run by tests/test_pilot.py); its pricing is held
to pricing.py by tests/test_pilot_calculator.py."""

from pathlib import Path

import pytest

import contactform
import digest
import helpdesk
import mail

ROOT = Path(__file__).resolve().parent.parent
CONSOLE_JS = (ROOT / "static" / "console.js").read_text()
SIMPLE_HTML = (ROOT / "static" / "simple.html").read_text()
THEME = (ROOT / "static" / "theme.css").read_text()
PILOT = (ROOT / "static" / "pilot-kryozyn.js").read_text()
CONTACT_JS = (ROOT / "static" / "contact.js").read_text()

NOTE = {"name": "Sam Doe", "email": "sam@diner.example", "message": "Do you have a sensor that fits a chest freezer?"}


# ---- the contact form -------------------------------------------------------


def test_anyone_can_write_to_a_person_and_it_is_kept(api, admin_headers, monkeypatch):
    monkeypatch.setattr(digest, "OPERATOR_EMAIL", "")
    sent = api.post("/api/help/contact", json=NOTE)
    assert sent.status_code == 202, sent.text
    assert sent.json()["message"].startswith("Thank you: your message has reached us.")
    kept = contactform.all_messages()
    assert len(kept) == 1 and kept[0]["email"] == "sam@diner.example" and kept[0]["mailed"] is False
    listed = api.get("/api/help/contact-messages", headers=admin_headers)
    assert listed.status_code == 200
    assert listed.json()["count"] == 1
    assert listed.json()["messages"][0]["message"] == NOTE["message"]


def test_only_the_operator_lists_the_messages(api):
    assert api.get("/api/help/contact-messages").status_code == 401


def test_a_message_is_mailed_to_the_operator_inbox_when_one_is_set(api, monkeypatch):
    seen = []
    monkeypatch.setattr(digest, "OPERATOR_EMAIL", "ops@kryozyn.example")
    monkeypatch.setattr(mail, "send", lambda **kw: seen.append(kw) or {"sent": True})
    assert api.post("/api/help/contact", json=NOTE).status_code == 202
    assert len(seen) == 1
    assert seen[0]["to_address"] == "ops@kryozyn.example"
    assert "Reply to: sam@diner.example" in seen[0]["body"] and NOTE["message"] in seen[0]["body"]
    assert contactform.all_messages()[0]["mailed"] is True


def test_the_hidden_field_is_thanked_and_kept_nowhere(api):
    assert api.post("/api/help/contact", json={**NOTE, "website": "https://spam.example"}).status_code == 202
    assert contactform.all_messages() == []


def test_a_bad_address_or_an_empty_message_is_refused(api):
    assert api.post("/api/help/contact", json={**NOTE, "email": "not-an-address"}).status_code == 422
    assert api.post("/api/help/contact", json={**NOTE, "message": ""}).status_code == 422


def test_the_form_is_rate_limited(api):
    codes = [api.post("/api/help/contact", json=NOTE).status_code for _ in range(contactform.CONTACT_LIMIT.per_caller + 1)]
    assert codes[:-1] == [202] * contactform.CONTACT_LIMIT.per_caller
    assert codes[-1] == 429


def test_the_help_page_has_the_form_and_the_address_only_when_one_is_set(api, monkeypatch):
    monkeypatch.setattr(helpdesk, "SUPPORT_EMAIL", "")
    monkeypatch.setattr(mail, "MAIL_REPLY_TO", "")
    page = api.get("/help").text
    assert 'id="contact"' in page and 'id="contact-form"' in page and "/static/contact.js" in page
    assert "Or write to" not in page
    assert 'href="#contact">the contact form</a>' in page
    monkeypatch.setattr(helpdesk, "SUPPORT_EMAIL", "help@kryozyn.example")
    page = api.get("/help").text
    assert 'Or write to <a href="mailto:help@kryozyn.example">help@kryozyn.example</a>.' in page


def test_the_footers_link_to_the_form():
    for name in ("index.html", "pricing.html", "help.html", "help-sensors.html"):
        assert 'href="/help#contact">Contact us</a>' in (ROOT / "static" / name).read_text(), name


def test_the_form_script_posts_to_the_form_and_says_what_happened():
    assert 'fetch("/api/help/contact"' in CONTACT_JS
    assert "That email address doesn't look right" in CONTACT_JS


# ---- sign-up refuses the example domains -------------------------------------


GOOD = {"company_name": "Maple Street Diner", "full_name": "Sam Doe", "password": "correct-horse-battery",
        "contact_phone": "+15550100", "industry_vertical": "restaurant"}


@pytest.mark.parametrize("address", ["owner@example.com", "owner@example.org", "owner@EXAMPLE.net", "a@mail.example.com"])
def test_sign_up_refuses_the_example_domains(api, address):
    resp = api.post("/api/signup", json={**GOOD, "email": address})
    assert resp.status_code == 422, resp.text
    assert "Please use a real email address you can get mail at." in resp.text


def test_sign_up_still_takes_a_real_looking_address(api):
    assert api.post("/api/signup", json={**GOOD, "email": "sam@maplestreet.example"}).status_code == 201


# ---- the console and /today ---------------------------------------------------


def test_the_money_tab_offers_starter_only_where_it_fits():
    block = CONSOLE_JS[CONSOLE_JS.index("function moveDownBlock(tenant, starter)"):]
    block = block[:block.index("\n}\n")]
    assert "const starterFits = units <= maxUnits && sites <= maxSites;" in block
    assert '.filter((p) => p !== "starter" || starterFits)' in block
    assert "Starter doesn't fit" in block


def test_a_toast_is_placed_again_once_the_page_moves():
    toast = CONSOLE_JS[CONSOLE_JS.index("function toast(message"):]
    toast = toast[:toast.index("\n}\n")]
    assert "[250, 700, 1500].forEach((ms) => setTimeout(again, ms));" in toast
    assert 'window.addEventListener("scroll", onMove, { passive: true });' in toast


def test_the_simple_view_names_no_currency():
    assert "thousands\n       of dollars" not in SIMPLE_HTML and "of dollars" not in SIMPLE_HTML
    assert "is worth a lot\n       of money" in SIMPLE_HTML


def test_the_robot_keeps_off_what_you_pay():
    assert '.concat(onConsole ? ["#find-subscription .card-head"] : [])' in PILOT


def test_nobody_is_told_their_message_waits_in_the_box():
    assert ".pilot-nokey-row .pilot-waiting-line { display: none; }" in THEME


def test_the_bridges_hand_pilot_the_numbers_the_team_tab_shows():
    for page in (CONSOLE_JS, (ROOT / "static" / "simple.js").read_text()):
        assert "phone: c.phone_display || c.phone || null," in page


def test_the_version_is_3_52_0():
    assert (ROOT / "VERSION").read_text().strip() == "3.52.0"
    assert "## 3.52.0 — 2026-11-29" in (ROOT / "CHANGELOG.md").read_text()
