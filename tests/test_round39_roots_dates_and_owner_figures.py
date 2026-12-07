"""The confident-wrong answers fixed at the root, stale state, plain misses, the published rise and the looks (3.62.0).

- The three confident-wrong answers of the 3.61.0 score: a percentage read
  as a tax with no tax word ("any sensor under 30% battery" became "+30%
  tax" on the next bill), a business that isn't a food business given a
  flat plan (a mortuary at $59), and a year read as a count ("in early
  2028" as 2028 fridges). Each has a seeded fuzz beside its repro.
- Stale state: a hand-off forgets the estimate, a message with its own
  business and count is a fresh question, and the calculator link keeps
  each site's trade.
- Plain misses: the trial bill, "between them", counts said several ways,
  surgeries as rooms, named currencies, dates, German, a region never a
  unit name, and the owner's own history figures.
- The round's own pass: its confident-wrong answers and misses, put right.
- The published rule "A term longer than a year rises 5% a year" in the
  records, the demo, the console and Pilot; the add-sensor price; the
  Enterprise card; "Not what you meant?" and the German note once a chat;
  the landing page at 320px; the German console note.
"""

import json
import random
import re
import shutil
import subprocess
from pathlib import Path

import pytest

import tests.test_round13_dialogs_fit as R13
from tests.test_round33_estimate_chains import lead
from tests.test_round38_german_owner_pages import _ask

ROOT = Path(__file__).resolve().parent.parent
STATIC = ROOT / "static"
PILOT = (STATIC / "pilot-kryozyn.js").read_text()
CONSOLE_JS = (STATIC / "console.js").read_text()
CONSOLE_HTML = (STATIC / "console.html").read_text()
HANDOFF = re.compile(r"won't guess|can't tell|built-in answer|isn't built in|don't have a built-in|exactly right")
FIGURE = re.compile(r"\$\d")


def _all(said):
    return " ".join(x["text"] for x in said)


# ---------------------------------------------------------------- 1a. a percentage is a tax only with a tax word

def test_a_battery_percentage_is_never_a_tax_on_the_next_bill():
    (said,) = _ask([{"at": "o", "turns": ["what have we been invoiced so far this year", "any sensor under 30% battery",
                                          "what are we paying per month", "and annually?"]}])
    last = said[-1]["text"]
    assert "$4,470 a year" in lead(last), last
    assert "$5,364" in last, last
    assert not re.search(r"\btax\b|30%", last, re.I), last


def test_fuzz_percentages_that_are_not_taxes_never_reach_a_follow_up():
    rnd = random.Random(3962)
    leads = ["any sensor under {p}% battery", "which sensors are below {p}% signal", "is the battery over {p}%",
             "do you give {p}% off for charities", "can I get {p}% off", "which sensor has the weakest signal, under {p}%?",
             "is there {p}% off for schools", "alert me when the battery is at {p}%"]
    convs = []
    for words in leads:
        for _ in range(2):
            p = rnd.choice([5, 8, 12, 15, 20, 25, 30, 45, 60, 80])
            convs.append({"at": "o", "turns": [words.format(p=p), "what are we paying per month", "and annually?"]})
            convs.append({"at": "p", "turns": ["2 cafes with 3 fridges each", words.format(p=p), "and yearly?"]})
    got = _ask(convs)
    for conv, said in zip(convs, got):
        last = said[-1]["text"]
        want = "$4,470 a year" if conv["at"] == "o" else "$2,980 a year"
        assert want in lead(last), (conv, last)
        assert not re.search(r"\btax\b|\bVAT\b", lead(last), re.I), (conv, last)


def test_a_rate_said_alone_after_the_rate_prompt_is_still_the_tax():
    (said,) = _ask([{"at": "p", "turns": ["2 cafes with 3 fridges each", "and with vat", "20%"]}])
    assert "$357.60 a month" in lead(said[-1]["text"]), said[-1]


# ---------------------------------------------------------------- 1b. a trade that isn't flat-priced never gets a flat plan

def test_mortuary_funeral_home_egg_bank_and_ice_rink_are_priced_by_quote():
    asks = ["I run a mortuary with 2 body fridges, what's the price", "a funeral home with 3 fridges, how much",
            "a funeral parlour with 2 fridges", "an egg bank with 2 cryo freezers, price?", "price for a sperm bank with 3 cryo tanks",
            "price for an ice rink with 1 freezer", "we run a crematorium with two cold rooms"]
    got = _ask([{"at": "p", "turns": [q]} for q in asks])
    for q, (said,) in zip(asks, got):
        text = lead(said["text"])
        assert "quote" in text and "$59" not in text and "Starter," not in text, (q, text)


def test_a_wine_bar_and_a_pub_are_hospitality_at_the_food_rate():
    asks = [("a wine bar with 4 fridges", "$149 a month"), ("how much for a wine bar with 4 fridges", "$149 a month"),
            ("a pub with 2 fridges", "$59 a month"), ("a cocktail bar with 3 fridges", "$59 a month")]
    got = _ask([{"at": "p", "turns": [q]} for q, _ in asks])
    for (q, want), (said,) in zip(asks, got):
        assert said["topic"] == "quote" and want in lead(said["text"]), (q, said)


def test_fuzz_an_unknown_business_gets_a_quote_or_which_kind_never_a_flat_plan():
    unknown = ["yoga studio", "car wash", "dry cleaner", "gym", "hair salon", "vape shop", "warehouse", "museum", "church",
               "printing shop", "nail salon", "garage", "bowling alley", "cinema", "laundromat", "photo studio",
               "phone repair shop", "bike shop", "tattoo studio", "pet store", "morgue", "undertaker", "skating rink",
               "cord blood bank", "dental lab", "embalming room"]
    rnd = random.Random(39)
    frames = ["price for a {n} with {k} fridges", "how much for a {n} with {k} fridges", "we're a {n} with {k} freezers, cost?"]
    convs = [{"at": "p", "turns": [rnd.choice(frames).format(n=n, k=rnd.randint(1, 3))]} for n in unknown]
    got = _ask(convs)
    for conv, (said,) in zip(convs, got):
        text = lead(said["text"])
        assert ("quote" in text or "Which kind of business" in text) and "Starter," not in text and "$59 a month" not in text, (conv, text)
    food = ["sushi bar", "pub", "taqueria", "noodle bar", "gastropub", "tapas bar", "diner", "burger joint", "ramen shop", "bistro", "food truck"]
    got = _ask([{"at": "p", "turns": [f"how much for a {n} with 2 fridges"]} for n in food])
    for n, (said,) in zip(food, got):
        assert "$59 a month" in lead(said["text"]), (n, said)


# ---------------------------------------------------------------- 1c. a year is a year, never a count

def test_early_2028_is_a_year_not_2028_fridges():
    a, b = _ask([{"at": "o", "turns": ["how much will we pay per month in early 2028"]},
                 {"at": "p", "turns": ["how much is it in 2027 for 2 cafes with 3 fridges each"]}])
    assert a[0]["topic"] == "billyear" and "$447 a month" in lead(a[0]["text"]), a[0]
    assert "2028 fridges" not in a[0]["text"] and "2,028" not in a[0]["text"]
    assert "$298 a month" in lead(b[0]["text"]) and "2027 fridges" not in b[0]["text"], b[0]


def test_fuzz_a_year_between_2024_and_2040_is_never_a_count():
    rnd = random.Random(2039)
    frames = ["how much will we pay per month in early {y}", "price for 2 cafes with 3 fridges each in {y}",
              "what will 3 restaurants cost by {y}", "in March {y}, how much for one cafe with 2 fridges",
              "from {y} what does a pharmacy with 4 fridges cost", "how much for a bakery until {y}",
              "what's the price for {y}", "late {y}: 4 delis with 6 fridges each", "how much for {y} fridges"]
    convs = []
    for words in frames:
        for at in ("p", "o"):
            convs.append({"at": at, "turns": [words.format(y=rnd.randint(2024, 2040))]})
    got = _ask(convs)
    for conv, (said,) in zip(convs, got):
        y = re.search(r"20[234]\d", conv["turns"][0]).group(0)
        text = said["text"]
        assert not re.search(rf"\b{y}\s+(?:fridges|freezers|locations|sensors|units)|\b{y[0]},{y[1:]}\b|1,000 sensors", text), (conv, text)


# ---------------------------------------------------------------- 2. stale state

def test_a_hand_off_forgets_the_estimate_so_a_tax_after_it_has_no_figure():
    (said,) = _ask([{"at": "t", "turns": ["if I opened a second tearoom with 2 fridges, what's the total", "with 10% tax"]}])
    assert HANDOFF.search(lead(said[0]["text"])), said[0]
    assert not FIGURE.search(lead(said[1]["text"])), said[1]


def test_a_follow_up_to_a_business_pilot_could_not_place_gets_no_figure():
    a, b = _ask([{"at": "v", "turns": ["we run two tebtebes, ten fridges in each, how much?", "and if we pay yearly"]},
                 {"at": "p", "turns": ["I own four velmibs, five fridges in each", "what if 3 of them have 5", "and another one with 14 fridges"]}])
    # 3.65.0: "tebtebes" is no place or trade head noun, so it is handed off, not asked back ("Which kind of business"
    # is asked only for a place or trade head noun).
    assert HANDOFF.search(lead(a[0]["text"])) and not FIGURE.search(lead(a[0]["text"])), a[0]
    assert not FIGURE.search(lead(a[1]["text"])), a[1]
    assert not FIGURE.search(lead(b[2]["text"])), b[2]


def test_a_message_with_its_own_business_and_count_is_a_fresh_question():
    (said,) = _ask([{"at": "p", "turns": ["3 cafes with 2 fridges each", "single bakery with 7 fridges, annual plan, 8.5% tax"]}])
    # One location with 7 fridges: $1,490 a year, plus 8.5%: $1,616.65 (not the three cafes').
    assert "$1,616.65 a year" in lead(said[1]["text"]), said[1]


def test_the_price_keeps_each_sites_trade():
    a, b = _ask([{"at": "p", "turns": ["a pharmacy plus two coffee shops, 4 each"]},
                 {"at": "p", "turns": ["a pharmacy and two coffee shops with 4 fridges each"]}])
    for said in (a, b):
        assert "$497 a month" in lead(said[0]["text"]), said[0]
        assert "3 pharmacies" not in said[0]["text"], said[0]
    assert "trades=" in PILOT and "&trades=${state.sites.map((x) => x.kind).join(\",\")}" in PILOT


# ---------------------------------------------------------------- 3. plain misses

def test_the_counts_and_places_said_several_ways():
    asks = [
        ("u", "what will I owe once it ends", "trialafter", r"Starter, \$59 a month"),
        ("p", "two kebab shops with three fridges between them", "quote", r"\$298 a month"),
        ("p", "seven food trucks, each with a single freezer", "quote", r"\$938\.70 a month"),
        ("p", "a chemist with 11 fridges and a bakery with 2", "quote", r"\$363 a month"),
        ("p", "one dentist with 3 surgeries, a fridge in each", "surgeries39", r"surgery is a room"),
        ("p", "a hotel with 3 kitchens, 15 fridges in total", "quote", r"One hotel is one location: Growth, \$224 a month"),
        ("p", "we have 2 bistros, one with 3 fridges and the other with twice that", "quote", r"\(3 and 6\): Growth, \$298 a month"),
    ]
    got = _ask([{"at": at, "turns": [q]} for at, q, _, _ in asks])
    for (at, q, topic, pattern), (said,) in zip(asks, got):
        assert said["topic"] == topic and re.search(pattern, lead(said["text"])), (q, said)


def test_a_named_currency_gets_the_dollars_answer():
    a, b, c = _ask([{"at": "p", "turns": ["how much in yen for a cafe with 2 fridges", "what's that in rupees"]},
                    {"at": "o", "turns": ["what's our bill", "in yen?"]},
                    {"at": "p", "turns": ["can I pay in Swiss francs"]}])
    # 3.66.0: led "No: prices are in US dollars" (any other currency is a no), so the words are matched in any case.
    assert "prices are in us dollars" in lead(a[0]["text"]).lower() and "$59 a month" in lead(a[0]["text"]), a[0]
    assert a[1]["topic"] == "currency" and "$59 a month" in lead(a[1]["text"]), a[1]
    assert b[1]["topic"] == "currency" and "your bill is $447 a month" in lead(b[1]["text"]), b[1]
    assert c[0]["topic"] == "currency", c[0]


def test_dates_from_a_small_date_reader():
    asks = [
        ("p", "sign up on 3 March, when does the trial end", "trialdate39", r"March 3, 2027, the free trial runs 14 days, to Wednesday, March 17, 2027"),
        ("p", "start on 1 April for a year, when does it renew", "renewdate39", r"April 1, 2027 for 1 year, the term ends and renews on Saturday, April 1, 2028"),
        ("p", "month 18 of a 2-year deal, how many left", "monthleft39", r"6 months are left after month 18 of a 2-year term"),
        ("p", "we're in month 7 of a 12-month contract, how many months are left", "monthleft39", r"5 months are left"),
        ("p", "on a 3-year contract at $298 a month, what's the price in month 25", "monthleft39", r"year 3: \$328\.55 a month"),
        ("p", "if I sign up on 10 January when does the trial end", "trialdate39", r"to Sunday, January 24, 2027"),
    ]
    got = _ask([{"at": at, "turns": [q]} for at, q, _, _ in asks])
    for (at, q, topic, pattern), (said,) in zip(asks, got):
        assert said["topic"] == topic and re.search(pattern, lead(said["text"])), (q, said)
    # The trial's length comes from the config, never typed in the reader.
    assert "F.trialDays" in PILOT[PILOT.index("function TRIALDATE39"):PILOT.index("function TRIALDATE39") + 1200]


def test_the_german_phrases_and_a_region_is_never_a_unit():
    asks = [
        ("g", "Bieten Sie Rabatt für Ketten?", "quote|discounts|chain", r"From 5 locations: 10%"),
        ("g", "Bieten Sie einen Mengenrabatt für Filialen?", "quote|discounts|chain", r"10%"),
        ("g", "Was passiert, wenn meine Testzeit vorbei ist?", "trialafter", r"Your trial ends on"),
        ("g", "Gibt's eine Mindestvertragslaufzeit?", "cancel", r"No lock-in"),
        ("g", "Wie viele Sensoren kann ich im Test nutzen?", "trialunits", r"up to 5 sensors"),
        ("g", "Gibt es eine Kündigungsfrist?", "cancel", r"No notice period"),
        ("t", "what's the max temp for a fridge in Scotland", "limits", r"A fridge: under 5°C"),
        ("t", "what's the max temp for a fridge in Wales", "limits", r"A fridge: under 5°C"),
        ("v", "what's the maximum temperature for a freezer in Bavaria", "limits", r"freezer"),
    ]
    got = _ask([{"at": at, "turns": [q]} for at, q, _, _ in asks])
    for (at, q, topic, pattern), (said,) in zip(asks, got):
        assert said["topic"] and re.fullmatch(topic, said["topic"]) and re.search(pattern, lead(said["text"])), (q, said)
        assert "location called" not in said["text"] and "Test location" not in said["text"], (q, said)


def test_the_owners_history_figures_come_from_the_data():
    asks = [
        ("what was the min and max yesterday", "range39", r"Yesterday: Fridges: highest 39\.8°F .* lowest 33\.7°F"),
        ("what's the median fridge temperature today", "median39", r"15 fridges: median 37\.1°F"),
        ("what's the median freezer temperature right now", "median39", r"5 freezers: median -1\.5°F"),
        ("which sensor is the most stable", "stable39", r"steadiest unit over the last 7 days was Commissary / Walk-in cooler"),
        ("which freezer has been steadiest", "stable39", r"steadiest freezer"),
        ("what's our average time to acknowledge an alert", "week", r"On average, 7 minutes"),
        ("how much have we been invoiced so far this year", "ytd39", r"So far in 2026 you've been invoiced \$447"),
        ("how many readings has the dairy cooler sent this week", "readcount", r"Dairy cooler logged 2,016 readings over the last 7 days"),
        ("how many readings has the dairy cooler sent", "reads39", r"2,016 readings since it was connected"),
    ]
    got = _ask([{"at": "o", "turns": [q]} for q, _, _ in asks])
    for (q, topic, pattern), (said,) in zip(asks, got):
        assert said["topic"] == topic and re.search(pattern, lead(said["text"])), (q, said)


# ---------------------------------------------------------------- 6. the round's own pass

def test_the_own_pass_confident_wrong_answers_are_right_or_honest():
    a, b, c, d, e = _ask([
        {"at": "p", "turns": ["price for a yoga studio with a fridge"]},
        {"at": "p", "turns": ["we sell flowers and run a cafe, 2 fridges each place"]},
        {"at": "o", "turns": ["will our price go up next year", "what will we pay in 2028"]},
        {"at": "p", "turns": ["three cafes, 2 fridges at each", "swap one cafe for a pharmacy"]},
        {"at": "p", "turns": ["how much for 2025 fridges"]},
    ])
    # 3.65.0: a yoga studio is plainly no food place, so it gets its quote rather than an ask-back.
    assert ("Which kind of business" in lead(a[0]["text"]) or "by quote" in lead(a[0]["text"])) and "$59" not in lead(a[0]["text"]), a[0]
    assert "$59 a month" not in lead(b[0]["text"]), b[0]
    assert "no yearly rise" in lead(c[0]["text"]) and "$469.35" not in c[0]["text"], c[0]
    assert "2028 costs $447 a month" in lead(c[1]["text"]), c[1]
    assert d[1]["topic"] == "swap39" and "$497 a month" in lead(d[1]["text"]), d[1]
    assert "2025 fridges" not in e[0]["text"] and "2,025" not in e[0]["text"], e[0]


def test_the_own_pass_misses_get_their_answers():
    asks = [
        ("p", "what happens if I go over 10 fridges at one site", "extraunit", r"\$15 a month for each fridge or freezer past the 10"),
        ("p", "can I pay quarterly", "quarter39", r"monthly or yearly, nothing in between"),
        ("h", "where do I find my invoices", "invoices39", r"Money tab, under Bills"),
        ("o", "any alerts today", "week", r"1 alert"),
        ("o", "how much notice do I need to give to cancel", "cancel", r"No notice period"),
        ("o", "is the commissary walk-in freezer 1 within its limit", "status", r"Walk-in freezer 1\*\* -0\.8°F, fine"),
        ("s", "does the trial turn into a paid plan by itself", "trialafter", r"No: nothing is charged by itself"),
        ("o", "what's the maximum temperature for the dairy cooler", "limitnow", r"32°F to 41°F"),
        ("u", "which freezer is warmest", "warmest", r"no freezer on the account"),
    ]
    got = _ask([{"at": at, "turns": [q]} for at, q, _, _ in asks])
    for (at, q, topic, pattern), (said,) in zip(asks, got):
        assert said["topic"] == topic and re.search(pattern, lead(said["text"])), (q, said)
    (chain,) = _ask([{"at": "p", "turns": ["one restaurant with 4 fridges", "is that with 10% off?", "5 restaurants with 4 fridges each",
                                           "does that include a discount?"]}])
    assert "$149 a month is the list price" in lead(chain[1]["text"]), chain[1]
    assert "already has the 10% chain discount" in lead(chain[3]["text"]), chain[3]


# ---------------------------------------------------------------- 4. the published rule, everywhere

def test_only_a_term_longer_than_a_year_rises():
    from datetime import datetime, timezone
    from records import Subscription
    now = datetime(2026, 1, 1, tzinfo=timezone.utc)
    one = Subscription(subscription_id="s1", tenant_id="t", term_years=1, escalator_percent=5.0, annual_prepay=False,
                       add_ons=[], started_at=now)
    two = Subscription(subscription_id="s2", tenant_id="t", term_years=2, escalator_percent=5.0, annual_prepay=False,
                       add_ons=[], started_at=now)
    assert one.yearly_rise_percent == 0.0 and one.rate_multiplier(12) == 1.0
    assert two.yearly_rise_percent == 5.0 and two.rate_multiplier(12) == pytest.approx(1.05)
    assert "yearly_rise_percent" in CONSOLE_JS
    demo = (ROOT / "demo_account.py").read_text()
    assert "term_years=1, escalator_percent=0.0" in demo


def test_pilot_says_the_one_year_term_keeps_its_price():
    (said,) = _ask([{"at": "o", "turns": ["do prices go up every year"]}])
    assert said[0]["topic"] == "pricerise" and "no yearly rise" in lead(said[0]["text"]), said[0]


def test_the_add_sensor_form_shows_the_price_that_will_really_apply():
    node = shutil.which("node")
    if node is None:
        pytest.skip("node is not installed")
    start = CONSOLE_JS.index("function verticalPriceWords(i)")
    body = CONSOLE_JS[start:CONSOLE_JS.index("\n}\n", start) + 3]
    script = "const state = { data: null };\n" + body + r"""
const cafe = { vertical: "restaurant", monthly_usd: 149, billing_unit: "location" };
const starter = { monthly_label: "$59", verticals: ["restaurant"], max_units: 3, max_locations: 1 };
const out = [];
state.data = { starter, tenant: { plan: "trial" }, sensors: [{ site_id: "a", industry_vertical: "restaurant" }] };
out.push(verticalPriceWords(cafe));
state.data = { starter, tenant: { plan: "trial" }, sensors: [1, 2, 3].map(() => ({ site_id: "a", industry_vertical: "restaurant" })) };
out.push(verticalPriceWords(cafe));
state.data = { starter, tenant: { plan: "growth" }, sensors: [] };
out.push(verticalPriceWords(cafe));
process.stdout.write(JSON.stringify(out));
"""
    done = subprocess.run([node, "-e", script], capture_output=True, text=True, timeout=60)
    assert done.returncode == 0, done.stderr
    one, full, growth = json.loads(done.stdout)
    assert one.startswith("Starter, $59 a month with this one"), one
    assert full == growth == "$149 / location", (full, growth)


def test_the_enterprise_card_says_what_it_adds_over_growth():
    import pricing
    growth, enterprise = pricing.plan_features("growth"), pricing.plan_features("enterprise")
    assert enterprise != growth
    assert any("1,000" in f for f in enterprise) and any("Everything in Growth" in f for f in enterprise), enterprise


# ---------------------------------------------------------------- 5. looks

def test_not_what_you_meant_and_the_german_note_come_once_a_chat():
    a, b = _ask([
        {"at": "p", "turns": ["2 cafes with 3 fridges each", "what if one had 5", "and a third with 2", "and yearly?"]},
        {"at": "g", "turns": ["Was kostet es nach der Testphase?", "Kann ich jederzeit kündigen?", "Welcher Gefrierschrank ist am wärmsten?"]},
    ])
    assert _all(a).count("Not what you meant?") <= 1, _all(a)
    assert _all(b).count("Pilot answers in English") == 1, _all(b)


def test_the_german_console_note_is_markup_and_script_with_no_inline_code():
    assert 'id="de-note"' in CONSOLE_HTML and 'lang="de"' in CONSOLE_HTML and 'id="de-note-close"' in CONSOLE_HTML
    note = CONSOLE_HTML[CONSOLE_HTML.index('id="de-note"') - 200:CONSOLE_HTML.index('id="de-note-close"') + 200]
    assert "onclick" not in note and "style=" not in note and "<script" not in note
    assert "function germanBusiness(d)" in CONSOLE_JS and '["DE", "AT", "CH", "LI"]' in CONSOLE_JS
    assert "Die Konsole ist auf Englisch" in CONSOLE_JS and "renderDeNote(d)" in CONSOLE_JS


server = R13.server
browser = R13.browser


def test_the_landing_page_at_320px_is_at_most_4300px_with_its_key_bands(browser, server):
    ctx = browser.new_context(viewport={"width": 320, "height": 800})
    try:
        page = ctx.new_page()
        page.goto(server + "/", wait_until="networkidle")
        page.wait_for_selector(".plan .plan-price", timeout=15000, state="attached")
        page.wait_for_timeout(500)
        height = page.evaluate("document.documentElement.scrollHeight")
        assert height <= 4300, height
        assert page.evaluate("document.documentElement.scrollWidth") <= 320
        for sel in (".hero", "#proof", "#plans", "#controls"):
            assert page.evaluate(f"(() => {{ const e = document.querySelector('{sel}'); return !!e && e.getBoundingClientRect().height > 40; }})()"), sel
    finally:
        ctx.close()
