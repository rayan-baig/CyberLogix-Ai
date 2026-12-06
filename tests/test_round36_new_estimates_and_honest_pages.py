"""New estimates, German, honest reports and a calmer phone console (3.59.0).

A reviewer found three confidently wrong bills: the owner's "add a 4th
site with 12 fridges, with 8.25% sales tax" fell back to "Your bill" and
dropped the 12; "what about a dentist with one vaccine fridge" after a
hotel was read as a follow-up to the hotel; and "2 restaurants, one with
12 fridges and one with 3, pay yearly with 10% gst" dropped the yearly.
German questions about cancelling, the app, the power, night calls, the
trial's days, adding a sensor and a setup fee were misses, and the note
under them said German was understood. Owner questions about the yearly
price rise, the chain discount for this account, Slack and the weakest
signal were misses. The insurer's report promised phone calls on a
server where calls are off, and /today's "still too warm, 46.5°F" sat
above a card reading 37.9°F.

This file holds the reviewer's questions, a fuzz of 1,500+ chains in the
three new shapes (another trade named mid-chain, the owner's relative
change with a tax, yearly and a tax in the first message) held to
pricing.quote_monthly, and the other fixes of the round.
"""

import random
import re
from datetime import timedelta
from pathlib import Path

import pytest

import demo_account
import firstday
from store import STORE, utc_now
from tests.test_round33_estimate_chains import OWNER, _ask, lead, money, taxed
from tests.test_round35_invariants import PH, R, figure, monthly

ROOT = Path(__file__).resolve().parent.parent
STATIC = ROOT / "static"
PILOT = (STATIC / "pilot-kryozyn.js").read_text()
CONSOLE_JS = (STATIC / "console.js").read_text()
CONSOLE_HTML = (STATIC / "console.html").read_text()
THEME = (STATIC / "theme.css").read_text()
MOTION = (STATIC / "motion.css").read_text()
HANDOFF = re.compile(r"won't guess|can't tell|built-in answer|isn't built in")


# ---------------------------------------------------------------- the reviewer's bills

def test_the_reviewers_three_wrong_bills_are_right():
    a, b, c, d = _ask([
        {"at": "o", "turns": ["add a 4th site with 12 fridges, with 8.25% sales tax"]},
        {"at": "v", "turns": ["how much for a hotel with 3 kitchens", "what about a dentist with one vaccine fridge"]},
        {"at": "v", "turns": ["2 restaurants, one with 12 fridges and one with 3, pay yearly with 10% gst"]},
        {"at": "v", "turns": ["3 restaurants with 12, 8 and 4 fridges, yearly with 20% vat"]},
    ])
    head = lead(a[0]["text"])
    assert "$626 a month plus 8.25% tax is $677.65 a month" in head, head
    assert "Your bill" not in head and "calc=7,7,6,12" in a[0]["text"]
    # One hotel is one location; the dentist is a new estimate at the pharmacy rate.
    assert "$149 a month" in lead(b[0]["text"]) and "$447 a month" in b[0]["text"], b[0]["text"]
    assert "$199 a month" in lead(b[1]["text"]) and "Clinic or vet" in b[1]["text"], b[1]["text"]
    assert "across 3 locations" not in b[1]["text"]
    assert "$3,608 a year" in lead(c[0]["text"]) and "a month" not in lead(c[0]["text"]), c[0]["text"]
    assert "$5,724 a year" in lead(d[0]["text"]), d[0]["text"]
    assert figure([12, 3], yearly=True, tax=10) == "$3,608 a year"
    assert figure([12, 8, 4], yearly=True, tax=20) == "$5,724 a year"
    assert figure(OWNER + [12], tax=8.25) == "$677.65 a month"


def test_a_count_the_bill_cannot_hold_is_handed_off_not_dropped():
    (said,) = _ask([{"at": "o", "turns": ["what's our bill for 9 sites with 8.25% tax", "our bill with 12 fridges at the new site plus 8% tax"]}])
    for got in said:
        head = lead(got["text"])
        assert "Your bill" not in head, head
    # 9 sites can't be the account's 3: handed off. A new site with 12 beside the 3 is $626, with 8% tax
    # $676.08 (3.61.0: the price check works that out from what was said), or handed off.
    assert HANDOFF.search(lead(said[0]["text"])), said[0]["text"]
    assert HANDOFF.search(lead(said[1]["text"])) or "$676.08 a month" in lead(said[1]["text"]), said[1]["text"]


def test_the_rate_pilot_asked_for_given_alone_is_read_as_the_rate():
    a, b = _ask([
        {"at": "v", "turns": ["2 restaurants with 8 fridges each", "inc vat", "ok 20%"]},
        {"at": "p", "turns": ["2 restaurants with 8 fridges each", "inc vat", "20"]},
    ])
    for said in (a, b):
        assert "Tell me the rate" in said[1]["text"]
        assert "$357.60 a month" in lead(said[2]["text"]), said[2]["text"]
    assert taxed(298, 20) == 357.60


def test_locations_taken_away_are_taken_from_the_estimate_or_handed_off():
    a, b, c = _ask([
        {"at": "v", "turns": ["5 restaurants with 8 fridges each", "drop 2 sites"]},
        {"at": "v", "turns": ["5 restaurants with 8 fridges each", "take 2 sites off that"]},
        {"at": "v", "turns": ["we've got 4 restaurants with 6, 8, 11 and 13 fridges, what's that a month", "take 2 sites off that"]},
    ])
    assert figure([8] * 3) in lead(a[1]["text"]) and figure([8] * 3) in lead(b[1]["text"])
    head = lead(c[1]["text"])
    assert HANDOFF.search(head) and "different counts" in c[1]["text"], head


# ---------------------------------------------------------------- the fuzz: three new shapes
#
# 1. Another trade named mid-chain ("what about a pharmacy with 4 fridges"
#    after three restaurants): a new estimate of that trade alone.
# 2. The owner's own estate changed, with a tax said beside it.
# 3. Yearly and a tax in the first message.
# Every figure Pilot leads with must be pricing.quote_monthly's (yearly,
# taxed) for the estate meant, or a hand-off with no figure.

FOOD_STARTS = [("3 restaurants with {n} fridges each", lambda n: [n] * 3), ("2 shops, one with {n} fridges and one with 3", lambda n: [n, 3]),
               ("cafe with {n} fridges", lambda n: [n]), ("4 restaurants with {n} fridges each", lambda n: [n] * 4),
               ("2 bakeries with {n} fridges each", lambda n: [n, n]), ("hotel with {n} fridges", lambda n: [n])]
PH_STARTS = [("pharmacy with {n} fridges", lambda n: [n]), ("3 pharmacies with {n} fridges each", lambda n: [n] * 3),
             ("vet practice with {n} vaccine fridges, how much", lambda n: [n])]
TO_PH = ["what about a pharmacy with {m} fridges", "how about a vet practice with {m} fridges", "what about a clinic with {m} fridges, how much",
         "what about a dentist with {m} vaccine fridges, price?", "how about a pharmacy with {m} fridges"]
TO_FOOD = ["what about a cafe with {m} fridges", "how about a restaurant with {m} fridges", "what about a bakery with {m} fridges, how much",
           "what about a pub with {m} fridges, price?"]
OWN_CHANGES = [("add a 4th site with {m} fridges, with {r}% sales tax", lambda m: OWNER + [m]),
               ("add a site with {m} fridges, with {r}% sales tax", lambda m: OWNER + [m]),
               ("if we opened a 4th site with {m} fridges, with {r}% vat", lambda m: OWNER + [m]),
               ("add {m} fridges at harbourside plus {r}% tax", lambda m: [7, 7 + m, 6]),
               ("add {m} fridges at commissary plus {r}% tax", lambda m: [7 + m, 7, 6]),
               ("add 2 sites with {m} fridges each plus {r}% sales tax", lambda m: OWNER + [m, m])]
YEAR_TAX = [("{L} restaurants with {n} fridges each, yearly with {r}% vat", R), ("{L} restaurants with {n} fridges each, pay yearly plus {r}% tax", R),
            ("{L} pharmacies with {n} fridges each, yearly plus {r}% vat", PH), ("{L} pharmacies with {n} fridges each, paid annually with {r}% sales tax", PH)]
RATES = [5, 7, 8.25, 10, 19, 20, 6.5, 8.875]


def fuzz36(n=1500, seed=36):
    rnd = random.Random(seed)
    cases = []
    while len(cases) < n:
        shape = len(cases) % 3
        if shape == 0:
            if rnd.random() < 0.6:
                words, fn = rnd.choice(FOOD_STARTS)
                start_kind, to, to_kind = R, rnd.choice(TO_PH), PH
            else:
                words, fn = rnd.choice(PH_STARTS)
                start_kind, to, to_kind = PH, rnd.choice(TO_FOOD), R
            n0, m = rnd.choice([2, 4, 6, 8, 12]), rnd.choice([1, 2, 3, 5, 9, 12, 14])
            cases.append({"at": rnd.choice(["v", "p", "h", "s", "t", "g"]), "turns": [words.format(n=n0), to.format(m=m)],
                          "want": [(fn(n0), start_kind, False, None), ([m], to_kind, False, None)]})
        elif shape == 1:
            words, fn = rnd.choice(OWN_CHANGES)
            m, r = rnd.choice([1, 2, 3, 5, 8, 11, 12, 14]), rnd.choice(RATES)
            cases.append({"at": rnd.choice(["o", "y"]), "turns": [words.format(m=m, r=r)], "want": [(fn(m), R, False, r)]})
        else:
            words, kind = rnd.choice(YEAR_TAX)
            L, n0, r = rnd.choice([1, 2, 3, 4, 5, 6]), rnd.choice([2, 4, 8, 10, 12, 15]), rnd.choice(RATES)
            text = words.format(L=L, n=n0, r=r)
            if L == 1:
                text = text.replace("1 restaurants", "a restaurant").replace("1 pharmacies", "a pharmacy").replace(" each", "")
            cases.append({"at": rnd.choice(["v", "p", "h", "s", "t"]), "turns": [text], "want": [([n0] * L, kind, True, r)]})
    return cases


def _want(counts, kind, yearly, rate):
    v = monthly(counts, kind)
    if yearly:
        import pricing
        v = pricing.yearly_price(v)
    if rate is not None:
        v = taxed(v, rate)
    return f"{money(v)} a {'year' if yearly else 'month'}"


def test_the_fuzz_of_the_three_new_shapes_shows_only_right_figures_or_hand_offs():
    cases = fuzz36()
    assert len(cases) >= 1500
    answers = _ask(cases)
    wrong, right, handed = [], 0, 0
    for case, said in zip(cases, answers):
        for words, want, got in zip(case["turns"], case["want"], said):
            head = lead(got["text"])
            fig = _want(*want)
            if fig in head:
                right += 1
            elif HANDOFF.search(head) and not re.search(r"\*\*\$\d|: \$\d|is \$\d", head.split("What I have")[0]):
                handed += 1
            else:
                wrong.append(f"[{case['at']}] {words!r}: want {fig}, got {got['topic']}: {head[:200]!r}")
    assert not wrong, f"{len(wrong)} wrong of {right + handed + len(wrong)}:\n" + "\n".join(wrong[:40])
    # Nearly all are priced, not handed off.
    assert handed <= (right + handed) // 20, (right, handed)


# ---------------------------------------------------------------- German

GERMAN = [
    ("Wie viele Tage habe ich noch in meiner Testphase?", "trialend"), ("Wie füge ich einen Sensor hinzu?", "connect"),
    ("Welche Temperatur darf ein Kühlschrank haben?", "limits"), ("Kann ich jederzeit kündigen?", "cancel"),
    ("Ruft ihr mich nachts an?", "calls"), ("Funktioniert es mit meinem WLAN-Sensor?", "sensors"), ("Gibt es eine App?", "app"),
    ("Was passiert wenn der Strom ausfällt?", "power"), ("Gibt es eine Einrichtungsgebühr?", "fees"),
]


def test_common_german_questions_get_their_answers_in_english():
    (said,) = _ask([{"at": "g", "turns": [q for q, _ in GERMAN]}])
    for (q, topic), got in zip(GERMAN, said):
        assert got["topic"] == topic, (q, got["topic"], got["text"][:200])
    chain = _ask([{"at": "g", "turns": ["zwei Restaurants mit je 5 Kühlschränken", "jährlich?"]}])[0]
    assert figure([5, 5]) in lead(chain[0]["text"]) and figure([5, 5], yearly=True) in lead(chain[1]["text"])


def test_the_german_note_says_only_what_is_true():
    assert "German words such as Filialen, Kühlschrank and jährlich are understood" not in PILOT
    (said,) = _ask([{"at": "g", "turns": ["Wie hoch ist die Luftfeuchtigkeit im Lager?"]}])
    if said[0]["topic"] is None:
        assert "please ask in English" in said[0]["text"], said[0]["text"]


# ---------------------------------------------------------------- the wrong topics and misses

def test_the_wrong_topics_and_misses():
    v, o = _ask([
        {"at": "v", "turns": ["i sell fish at a market stall, do you cover me?", "is it csv or xlsx", "what's the legal fridge temperature in the UK",
                              "do you integrate with slack", "do you do a discount for charities", "what if I pay for 2 years upfront",
                              "will this lower my insurance premium", "I run an ice cream van, can you watch the freezer?",
                              "do prices go up every year", "do you cover me"]},
        {"at": "o", "turns": ["which sensor has the weakest signal", "do prices go up every year", "how many more sites until we get the discount",
                              "what will we pay next year after the price rise", "do you cover me while I'm on holiday", "can it post to teams"]},
    ])
    topics = [x["topic"] for x in v]
    assert topics[:9] == ["nonfridge", "export", "limits", "slack", "charity", "upfront", "premium", "sector", "pricerise"], topics
    assert "fishmonger" in v[0]["text"] and "CSV, not .xlsx" in v[1]["text"]
    assert "can't promise a lower premium" in v[6]["text"] and "no extra saving" in v[5]["text"]
    assert v[9]["topic"] != "holiday", v[9]
    assert [x["topic"] for x in o] == ["signal", "pricerise", "chainown", "pricerise", "holiday", "slack"], [x["topic"] for x in o]
    assert "weakest signal is" in o[0]["text"]
    # 3.62.0: the demo's term is one year, and only a term longer than a year rises.
    assert "no yearly rise" in lead(o[1]["text"]) and "$447 a month" in lead(o[1]["text"]), o[1]["text"]
    assert "2 more sites" in lead(o[2]["text"]) and "$670.50 a month" in o[2]["text"], o[2]["text"]
    assert "Microsoft Teams" in lead(o[5]["text"])


def test_the_first_answer_s_calculator_link_is_filled_in():
    (said,) = _ask([{"at": "v", "turns": ["3 restaurants with 12, 8 and 4 fridges"]}])
    assert "calc=12,8,4" in said[0]["text"] and "](/pricing#calc-title)" not in said[0]["text"], said[0]["text"]


# ---------------------------------------------------------------- the insurer's report and /today

def test_the_insurers_report_says_when_texts_and_calls_are_off(api, monkeypatch):
    import notifications
    import proofreports

    signed = api.post("/api/signup", json={"company_name": "Report Cafe", "full_name": "Ana Report", "email": "ana@report.example",
                                           "password": "correct-horse-battery", "contact_phone": "+15550142",
                                           "industry_vertical": "restaurant"})
    assert signed.status_code == 201, signed.text
    tenant = STORE.get_tenant(signed.json()["tenant"]["tenant_id"])
    monkeypatch.setattr(notifications, "delivery_ready", lambda: False)
    off = proofreports._who_is_alerted(tenant, None)
    assert off["live"] is False and "switched off on this server" in off["off_note"]
    monkeypatch.setattr(notifications, "delivery_ready", lambda: True)
    on = proofreports._who_is_alerted(tenant, None)
    assert on["live"] is True and on["off_note"] is None
    assert "who.off_note" in (STATIC / "proof-report.js").read_text()


@pytest.fixture()
def demo():
    firstday.forget()
    return demo_account.seed(password="demo-password-for-tests")


def test_closed_by_hand_while_warm_the_demo_unit_cools_over_readings(demo):
    still = next(i for i in STORE.incidents_for(demo["tenant_id"]) if i.sensor_id == demo_account.STILL_OPEN)
    warm = STORE.get_sensor(demo_account.STILL_OPEN).last_temperature
    STORE.resolve_incident(still, "Priya <priya@juniper-vine.example>", note="Closed anyway", out_of_range=True, temperature_f=warm)
    start = utc_now()
    demo_account.feed(now=start + timedelta(minutes=6))
    first = STORE.get_sensor(demo_account.STILL_OPEN).last_temperature
    # Never from 46.5°F to a normal reading at once: it comes down a step at a time.
    assert first >= warm - demo_account.COOLS_PER_READING - 0.01, (warm, first)


def test_the_simple_views_held_words_use_the_cards_reading():
    simple = (STATIC / "simple.js").read_text()
    held = simple[simple.index("function heldWords"):]
    held = held[:held.index("\n}\n")]
    assert "unit.last_temperature_display != null ? unit.last_temperature_display : c.temperature_display" in held


# ---------------------------------------------------------------- ease and looks

def test_the_phone_console_folds_its_tiles_into_two_lines_with_a_toggle():
    assert 'id="tiles-sum"' in CONSOLE_HTML and 'id="tiles-toggle"' in CONSOLE_HTML
    assert CONSOLE_HTML.index('id="tiles-sum"') < CONSOLE_HTML.index('id="tiles"')
    assert "function tilesSummary" in CONSOLE_JS and "tiles-open" in CONSOLE_JS
    assert ".tiles-sum:not([hidden]) + #tiles:not(.tiles-open) { display: none; }" in THEME
    assert ".f-tabs.more-right" in THEME and "function tabsEdge" in CONSOLE_JS


def test_pilot_starts_each_page_closed_on_a_phone():
    block = PILOT[PILOT.index("3.59.0: on a phone the open chat fills the screen"):PILOT.index("window.Pilot.mount({")]
    assert '"(max-width: 720px)"' in block and '"cyberlogix-pilot-ui"' in block and "{ open: false }" in block
    assert 'storagePrefix: "cyberlogix-pilot"' in PILOT


def test_a_new_units_sensor_key_is_shown_in_full_below_the_pinned_bars():
    assert "Shown once: copy it now." in CONSOLE_HTML
    fn = CONSOLE_JS[CONSOLE_JS.index("function showIssuedKey"):]
    fn = fn[:fn.index("\n}\n")]
    assert "stickyHeight()" in fn and 'finder.reveal.add(card.id)' in fn and "preventScroll: true" in fn
    assert '"Added. Copy its sensor key now: it is shown once."' in CONSOLE_JS


def test_headlines_fade_in_without_a_blur_and_sit_still_under_reduced_motion():
    word = MOTION[MOTION.index(".motion .w {"):]
    word = word[:word.index("}")]
    assert "blur" not in word and "filter" not in word
    assert "blur(" not in MOTION
    assert "@media (prefers-reduced-motion: reduce)" in MOTION


def test_sign_up_does_not_repeat_the_landing_headline():
    signup = (STATIC / "signup.html").read_text()
    index = (STATIC / "index.html").read_text()
    h1 = re.search(r"<h1>(.*?)</h1>", signup, re.S).group(1)
    assert "fails at two" in index and "fails at two" not in h1 and "until seven" not in h1


def test_the_money_tabs_add_ons_are_named_not_totalled():
    opp = CONSOLE_JS[CONSOLE_JS.index("function opportunities"):]
    opp = opp[:opp.index("\n}\n")]
    assert '", up to $" +' not in opp and "Optional add-ons <span" in opp
    assert "Math.round(yearly)" not in opp


def test_the_version_is_3_59_0():
    # Its own entry only: later rounds move VERSION on.
    assert "## 3.59.0 — 2026-12-06" in (ROOT / "CHANGELOG.md").read_text()
