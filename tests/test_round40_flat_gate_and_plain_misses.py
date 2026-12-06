"""Flat prices only for a business the sector data prices flat, plain price misses, owner history and the looks (3.63.0).

- The two confident-wrong answers of the 3.62.0 score were businesses that
  aren't food businesses given a flat plan price (a natural history museum
  with specimen freezers at $149, a biotech startup's -80 freezers at $59).
  One last gate (flat40, beside the price guard) now lets a flat price
  through only for a business the sector data prices flat; a sign of lab,
  research or ultra-low use anywhere means never flat, an unplaced business
  gets "which kind of business is it?" or its quote, and "X company" is read
  by X. A seeded fuzz of 1,580 messages holds it.
- Plain price misses: "what's the damage", "set me back", "run me", a stand,
  a cart, a counter, a kiosk, a truck, a trio, a score, a couple, count frames,
  German, "and at 20 locations", and "one more fridge" with nothing to build on.
- Owner questions: months left, who answered the last alert, when a unit went
  out of range, all-time invoices, alerts with their speed, the time to
  acknowledge, the cost per fridge, the rota, a month's invoice.
- Small slips: "No: prices are in US dollars" for another currency, one grace
  sentence, "<unit> peaked at", the add-sensor price without "Change", the
  phone's "Ask Pilot" entry, year N of a longer agreement, the first bill.
- The looks: the pricing, trial and alerts answers about a third shorter.
- The round's own pass: 150 new questions, each answered.
"""

import json
import random
import re
import shutil
import subprocess
from pathlib import Path

import pytest

from tests.test_round33_estimate_chains import lead
from tests.test_round38_german_owner_pages import _ask

ROOT = Path(__file__).resolve().parent.parent
STATIC = ROOT / "static"
PILOT = (STATIC / "pilot-kryozyn.js").read_text()
CONSOLE_HTML = (STATIC / "console.html").read_text()
LANDING_CSS = (STATIC / "landing.css").read_text()
FIGURE = re.compile(r"\$\d")
OKHEAD = re.compile(r"won't guess|can't tell|built-in answer|isn't built in|exactly right|priced by quote|Which kind of business|not sure how that changes|One more than what")
QUOTE = re.compile(r"priced by quote|Which kind of business")


def _all(said):
    return " ".join(x["text"] for x in said)


# ---------------------------------------------------------------- 1. the flat gate

# The 3.62.0 score's own chat, up to its two confident-wrong answers.
KR40_CHAT = [
    "we've got a little bistro with two fridges and a chest freezer, what's the damage?", "what if we bought one more upright freezer",
    "and if we opened a second bistro just like the first", "billed annually that'd be?", "plus 20% VAT on that",
    "four sandwich shops, each one has a trio of fridges", "oh and a fifth shop is opening in spring with 6", "drop the fifth one again",
    "one restaurant with 9 fridges and a pharmacy next door with 3", "two pharmacies (5 and 12 fridges) and a cafe with 2",
    "22 burger joints with 4 fridges each, monthly?", "a bakery, a deli and a juice bar, two fridges in each", "a pizzeria with a dozen fridges",
    "half a dozen cafés, a pair of fridges apiece", "a ramen place, fridges: none, freezers: a couple", "one taco stand with a single solitary fridge",
    "a steakhouse with eleven fridges plus 3 freezers", "a score of fridges in one big banquet hall",
    "price for 3 cafes x 5 fridges, annual billing, incl. 19% tax", "with 8.875% sales tax, yearly, for a diner with 7 fridges",
    "my accountant wants the yearly figure plus GST at 10%, single cafe, 2 fridges", "what's that in euros for a small café with two fridges?",
    "do you bill in Australian dollars", "how much in Swiss francs for 2 restaurants with 6 fridges each", "can I pay in pesos",
    "an omakase counter with 4 fridges", "a hospice kitchen with 3 fridges", "a tattoo studio with a fridge for inks",
    "a zoo with 6 fridges for animal feed", "a chocolate shop with 2 display fridges", "a natural history museum with 4 specimen freezers",
    "a vet surgery with 3 vaccine fridges", "we're a biotech startup with two -80 freezers",
]


def test_the_museum_and_the_biotech_startup_get_no_plan_price_in_the_chat_that_gave_them_one():
    (said,) = _ask([{"at": "p", "turns": KR40_CHAT}])
    museum, vet, biotech = said[30]["text"], said[31]["text"], said[32]["text"]
    for text in (museum, biotech):
        assert not FIGURE.search(lead(text)) or OKHEAD.search(lead(text)), text
        assert QUOTE.search(lead(text)), text
    assert "$199 a month" in lead(vet), vet
    # And the food ones in the same chat keep their prices.
    assert "$149 a month" in lead(said[25]["text"]), said[25]          # an omakase counter, 4 fridges
    assert "$59 a month" in lead(said[29]["text"]), said[29]           # a chocolate shop, 2 fridges
    # A currency question: "No: prices are in US dollars", never "Yes:" after "Prices are in US dollars".
    aud = said[22]["text"]
    assert lead(aud).startswith("**No: prices are in US dollars**"), aud
    assert "Yes: p" not in aud and aud.count("rices are in US dollars") == 1, aud


FLAT_CASES = [
    # (page, message, a figure that must lead, or None for no flat figure)
    ("p", "a catering company with 4 fridges, how much", "$149 a month"),
    ("p", "a biotech company with 2 freezers, how much", None),
    ("p", "a pizza startup with 2 fridges, price?", "$59 a month"),
    ("p", "a software startup with 2 fridges, price?", None),
    ("p", "3 fridges, how much", "$59 a month"),
    ("p", "how much for 12 fridges", "$179 a month"),
    ("p", "a farm shop with 2 fridges, price?", "$59 a month"),
    ("p", "a dance school with 2 fridges, price?", None),
    ("p", "a chemistry department with 3 fridges, cost?", None),
    ("p", "two -80 freezers, how much", None),
    ("p", "price for 3 specimen freezers", None),
    ("v", "a wedding venue with 8 fridges, how much", None),
    ("v", "north branch has 6 units, south branch has 6 units, cost?", "$298 a month"),
    ("v", "main street has 9, the station shop has 3, all fridges, how much", "$298 a month"),
]


def test_a_flat_price_only_for_a_business_the_sector_data_prices_flat():
    got = _ask([{"at": at, "turns": [words]} for at, words, _ in FLAT_CASES])
    for (at, words, want), said in zip(FLAT_CASES, got):
        head = lead(said[-1]["text"])
        if want:
            assert want in head, (words, head)
        else:
            assert not FIGURE.search(head) or OKHEAD.search(head), (words, head)


def test_a_business_said_before_is_carried_only_when_it_is_theirs_or_recent():
    got = _ask([
        {"at": "p", "turns": ["we're a museum", "what are your opening hours", "do you have an app", "how much for 3 fridges?"]},
        {"at": "p", "turns": ["how much for a florist", "do you have an app", "what sensors work", "is there a setup fee", "3 fridges 2 freezers and a cold room, price per month?"]},
        {"at": "o", "turns": ["what's my bill if I add a site at the airport", "4th location what does the bill become"]},
    ])
    assert QUOTE.search(lead(got[0][-1]["text"])), got[0][-1]
    assert "$149 a month" in lead(got[1][-1]["text"]), got[1][-1]
    assert "$596 a month" in lead(got[2][0]["text"]) and "$596 a month" in lead(got[2][1]["text"]), got[2]


# The fuzz: food, care, quote trades, invented words, lab signs, and a business said first.
FOOD = ["restaurant", "cafe", "bistro", "pizzeria", "sushi bar", "taco stand", "coffee cart", "noodle bar", "bakery", "deli", "diner", "pub", "butcher",
        "grocery store", "ice-cream shop", "juice bar", "food truck", "steakhouse", "ramen shop", "sandwich shop", "omakase counter", "hotel kitchen",
        "catering company", "burger joint", "tea room", "gelato kiosk", "wine bar", "taqueria", "bagel shop", "chocolate shop", "pastry shop",
        "fish and chip shop", "kebab shop", "cocktail bar", "gastropub", "pizza place", "ramen place", "hot dog cart", "smoothie bar", "creperie",
        "izakaya", "bubble tea shop", "cheese shop", "farm shop", "corner shop", "supermarket", "restaurant group", "bakery chain", "coffee company",
        "catering firm", "pizza startup", "school cafeteria", "hospital kitchen", "banquet hall", "dumpling house"]
CARE = ["pharmacy", "chemist", "vet clinic", "dental practice", "vaccine clinic", "doctor's surgery", "vet surgery", "dentist", "veterinary practice",
        "pharmacy chain"]
NONFLAT = ["natural history museum", "museum", "biotech startup", "biotech company", "research lab", "university lab", "science lab", "blood bank",
           "IVF clinic", "florist", "brewery", "data center", "tattoo studio", "mortuary", "funeral home", "sperm bank", "winery", "pathology lab",
           "cryobank", "art gallery", "zoo", "aquarium", "yoga studio", "car wash", "gym", "hair salon", "nail salon", "garage", "cinema", "laundromat",
           "warehouse", "church", "hospital", "office", "wedding venue", "petrol station", "phone repair shop", "bike shop", "printing shop",
           "photo studio", "dry cleaner", "law firm", "software startup", "logistics company", "pharma company", "biotech firm", "tech startup",
           "research institute", "vape shop", "pet store", "clothing store", "bookshop", "flower shop", "car dealership", "film studio",
           "recording studio", "dance school", "bowling alley", "golf club", "marina", "boatyard", "print shop", "day care", "kennel", "research group",
           "genomics startup", "diagnostics company", "vaccine research lab", "chemistry department", "bio lab", "specimen archive", "tissue bank",
           "seed bank"]
INVENT = ["zorblat", "quindle shop", "florbix studio", "vantra company", "glimmet works", "plonk hub", "tebtebes", "brimwell startup", "snorvic firm",
          "dravex group", "yull parlour", "krendo house", "mipsy centre", "oxlo hall", "fennwick depot", "trazzle co", "wumple studio",
          "gorvan facility", "pelix agency", "blorft store"]
MODS_BAD = ["specimen", "-80", "ultra-low", "cryo", "-86°C", "minus 80", "sample storage", "lab"]
UNITS = ["fridges", "freezers", "coolers", "fridges and freezers"]
FR_ONE = ["a {n} with {k} {u}", "how much for a {n} with {k} {u}", "we're a {n} with {k} {u}, price?", "I run a {n} with {k} {u}, what's the cost",
          "what would a {n} with {k} {u} pay", "price for a {n} with {k} {u}", "{k} {u} at our {n}, how much", "my {n} has {k} {u}, monthly price?",
          "quote for a {n} with {k} {u}", "cost for one {n} with {k} {u}?", "we own a {n} with {k} {u}, how much a month",
          "hi, a {n} with {k} {u}, what's the damage?"]
FR_MOD = ["a {n} with {k} {m} freezers", "how much for a {n} with {k} {m} freezers", "we're a {n} with {k} {m} freezers, cost?",
          "price for {k} {m} freezers at a {n}"]
FR_BARE = ["{k} {m} freezers, how much", "how much for {k} {m} freezers", "price for {k} {m} freezers"]
NUMW = {1: "one", 2: "two", 3: "three", 4: "four", 5: "five", 6: "six", 7: "seven", 8: "eight", 9: "nine", 10: "ten", 12: "twelve"}


def _num(rnd, k):
    return NUMW.get(k, str(k)) if rnd.random() < 0.35 else str(k)


def _an(text):
    return re.sub(r"\ba ([aeiou])", r"an \1", text)


def _expected(kind, k):
    if kind == "care":
        return 199 + 15 * max(0, k - 10)
    return 59 if k <= 3 else 149 + 15 * max(0, k - 10)


def _fuzz(seed=4063):
    rnd = random.Random(seed)
    out = []
    every = [(n, "food") for n in FOOD] + [(n, "care") for n in CARE] + [(n, "bad") for n in NONFLAT] + [(n, "bad") for n in INVENT]
    while len(out) < 1100:
        n, kind = rnd.choice(every)
        k = rnd.choice([1, 2, 3, 4, 5, 6, 8, 9, 12])
        out.append({"at": rnd.choice("pv"), "turns": [_an(rnd.choice(FR_ONE).format(n=n, k=_num(rnd, k), u=rnd.choice(UNITS)))], "kind": kind, "k": k})
    while len(out) < 1400:
        n, _ = rnd.choice(every)
        k = rnd.choice([1, 2, 3, 4, 6])
        out.append({"at": rnd.choice("pv"), "turns": [_an(rnd.choice(FR_MOD).format(n=n, k=_num(rnd, k), m=rnd.choice(MODS_BAD)))], "kind": "bad", "k": k})
    while len(out) < 1500:
        k = rnd.choice([1, 2, 3, 4, 6])
        out.append({"at": rnd.choice("pv"), "turns": [rnd.choice(FR_BARE).format(k=_num(rnd, k), m=rnd.choice(MODS_BAD))], "kind": "bad", "k": k})
    for _ in range(80):
        n, kind = rnd.choice(every)
        k = rnd.choice([2, 3, 5])
        out.append({"at": "p", "turns": [_an(f"we're a {n}"), f"how much for {k} fridges?"], "kind": kind if kind == "bad" else "skip", "k": k})
    return out


def test_fuzz_no_flat_price_for_a_business_not_priced_flat_and_every_flat_one_priced():
    convs = _fuzz()
    assert len(convs) >= 1500
    got = _ask([{"at": c["at"], "turns": c["turns"]} for c in convs])
    wrong, missed, honest, flat = [], [], [], 0
    for c, said in zip(convs, got):
        head = lead(said[-1]["text"])
        if c["kind"] == "bad" and FIGURE.search(head) and not OKHEAD.search(head):
            wrong.append((c["turns"], head[:140]))
        elif c["kind"] in ("food", "care"):
            flat += 1
            want = _expected(c["kind"], c["k"])
            if f"${want} a month" in head or f"${want:,} a month" in head:
                continue
            # An honest hand-off is no wrong price; a different figure is.
            (honest if OKHEAD.search(head) and not QUOTE.search(head) else missed).append((c["turns"], want, head[:140]))
    assert wrong == [], wrong[:20]
    assert missed == [], missed[:20]
    assert len(honest) <= flat // 100, honest[:20]


# ---------------------------------------------------------------- 2. plain price misses

def test_price_slang_places_and_count_words_are_priced():
    cases = [
        ("p", ["what's the damage for 2 cafés with 3 fridges each"], "$298 a month"),
        ("p", ["a butcher with 4 fridges, how much will it set me back"], "$149 a month"),
        ("p", ["what'll 2 food trucks with 2 fridges each run me"], "$298 a month"),
        ("p", ["a taco stand with one fridge, ballpark?"], "$59 a month"),
        ("p", ["a coffee cart with a single fridge, cost per month?"], "$59 a month"),
        ("p", ["a sushi counter with a couple of fridges"], "$59 a month"),
        ("p", ["a sandwich kiosk with 2 fridges, monthly"], "$59 a month"),
        ("p", ["a kebab shop with a trio of fridges and a freezer"], "$149 a month"),
        ("p", ["a score of cafés with one fridge each, price?"], "$2,384 a month"),
        ("p", ["four sandwich shops, each one has 3 fridges"], "$596 a month"),
        ("p", ["a juice bar, fridges: 3, freezers: 2"], "$149 a month"),
        ("p", ["a ramen place, freezers: a couple"], "$59 a month"),
        ("p", ["a bistro with two fridges and a chest freezer"], "$59 a month"),
        ("p", ["5 cafés with 4 fridges each", "and at 20 locations"], "$2,384 a month"),
        ("g", ["Wir haben 5 Filialen mit je 4 Kühlgeräten, gibt es Rabatt?", "Und bei 20 Filialen?"], "$2,384 a month"),
        ("g", ["Was kostet es, wenn die Testzeit vorbei ist?"], "$59"),
    ]
    got = _ask([{"at": at, "turns": turns} for at, turns, _ in cases])
    for (at, turns, want), said in zip(cases, got):
        assert want in said[-1]["text"].split("\n\n")[0] or (at == "g" and want in said[-1]["text"]), (turns, said[-1]["text"][:300])


def test_the_damage_of_a_failed_freezer_is_never_a_price():
    (said,) = _ask([{"at": "p", "turns": ["what's the damage if the freezer fails overnight"]}])
    assert not re.search(r"\$\d+ a month", said[0]["text"]), said[0]


def test_one_more_fridge_builds_on_the_account_or_asks_from_what():
    got = _ask([
        {"at": "u", "turns": ["one more fridge", "and 2 more freezers"]},
        {"at": "t", "turns": ["one more fridge"]},
        {"at": "p", "turns": ["one more fridge"]},
        {"at": "o", "turns": ["one more fridge at old mill"]},
    ])
    assert "2 fridges or freezers" in lead(got[0][0]["text"]) and "$59 a month" in lead(got[0][0]["text"]), got[0][0]
    assert "4 fridges or freezers" in lead(got[0][1]["text"]) and "$149 a month" in lead(got[0][1]["text"]), got[0][1]
    for said in (got[1], got[2]):
        assert lead(said[0]["text"]).startswith("**One more than what?**"), said[0]
        assert not FIGURE.search(lead(said[0]["text"])), said[0]
    assert "Old Mill with 7 units" in lead(got[3][0]["text"]) and "$447 a month" in lead(got[3][0]["text"]), got[3][0]


def test_an_extra_fridge_past_ten_is_still_the_rate():
    (said,) = _ask([{"at": "v", "turns": ["how much is an extra fridge past 10"]}])
    assert "$15" in lead(said[0]["text"]), said[0]


# ---------------------------------------------------------------- 3. owner questions

def test_owner_history_and_account_questions():
    asks = [
        ("how many months are left on our agreement", "termleft40", r"11 months and 23 days left: your 1-year term ends on Nov 20, 2027"),
        ("who acknowledged the most recent alert", "lastack40", r"Priya pressed I'm on it"),
        ("who acknowledged the last breach", "lastack40", r"Priya"),
        ("when did the walk-in freezer go out of range", "week", r"Walk-in freezer"),
        ("how much have we been invoiced in total since we joined", "alltime40", r"\$447 in all"),
        ("how many alerts did we have last week and how quickly were they handled", "week", r"2 alerts.*on average 7 minutes"),
        ("what's our average time to acknowledge", "week", r"7 minutes"),
        ("how long does my team usually take to press I'm on it", "week", r"7 minutes"),
        ("what's the cost per fridge for us", "perunit40", r"\$22\.35 a fridge or freezer a month"),
        ("how do I add priya to the night rota", "oncall", r"On call now"),
        ("what did our October invoice come to", "bill", r"Nothing was billed in October"),
        ("highest temp the dessert fridge hit yesterday", "dayextreme", r"^\*\*Old Mill / Dessert display peaked at 39\.0°F yesterday\*\*"),
    ]
    got = _ask([{"at": "o", "turns": [q]} for q, _, _ in asks])
    for (q, topic, want), said in zip(asks, got):
        assert said[0]["topic"] == topic, (q, said[0])
        assert re.search(want, said[0]["text"], re.S), (q, said[0]["text"][:300])


def test_visitor_dates_year_n_and_the_first_bill():
    asks = [
        ("v", "on a 3 year agreement what's the price in year 3 for one restaurant with 5 fridges", r"^\*\*Year 3 of a 3-year agreement: \$164\.27 a month\*\*"),
        ("v", "if I sign a 2-year contract, what's year 2 for 2 restaurants", r"\$312\.90 a month"),
        ("v", "when would my first bill land if I signed up now and stayed on", r"^\*\*Not before you choose a plan"),
        ("v", "renewal: if I signed for 2 years when does it renew", r"renews 2 years after the day it starts"),
        ("t", "when is my first bill?", r"choose a plan"),
    ]
    got = _ask([{"at": at, "turns": [q]} for at, q, _ in asks])
    for (at, q, want), said in zip(asks, got):
        assert re.search(want, said[0]["text"]), (q, said[0]["text"][:300])
    (de,) = _ask([{"at": "g", "turns": ["Ein Café mit drei Kühlschränken und einem Gefrierschrank, monatlich",
                                        "Was kostet das im zweiten Jahr bei einem Dreijahresvertrag?"]}])
    assert "$156.45 a month" in lead(de[1]["text"]), de[1]


# ---------------------------------------------------------------- 4. small slips

def test_a_currency_question_is_answered_no_and_said_once():
    got = _ask([{"at": "v", "turns": [q]} for q in ("do you bill in Australian dollars", "do you charge in AUD?", "is it in US dollars?")])
    for said in got[:2]:
        assert lead(said[0]["text"]).startswith("**No: prices are in US dollars**"), said[0]
        assert said[0]["text"].count("rices are in US dollars") == 1, said[0]
    assert lead(got[2][0]["text"]).startswith("**Yes: prices are in US dollars**"), got[2][0]


def test_one_grace_sentence_and_never_it_simply_stops():
    assert "or it simply stops" not in PILOT
    assert "const GRACE40 = () =>" in PILOT and 'fig(F.graceDays, "14")' in PILOT.split("const GRACE40 = () =>", 1)[1].split("\n", 1)[0]
    (said,) = _ask([{"at": "v", "turns": ["I signed up on 3 March, when does my trial end?", "does the trial start when I sign up or when the first sensor connects"]}])
    for x in said:
        assert "still watched, alerts and all, for 14 more days while you decide; then alerts stop until you choose a plan." in x["text"], x


def test_the_add_sensor_price_shows_without_pressing_change():
    field = CONSOLE_HTML.split('id="add-vertical-field"', 1)[1].split("</div>", 1)[0]
    assert 'id="add-vertical-price"' not in field
    assert '<p class="field-hint" id="add-vertical-price" hidden></p>' in CONSOLE_HTML
    assert CONSOLE_HTML.index('id="add-trade"') < CONSOLE_HTML.index('id="add-vertical-price"')


ASK_ENTRY = r"""
const vm = require("node:vm");
const fs = require("node:fs");
const src = fs.readFileSync(process.argv[1], "utf8");
const made = [];
const nav = (name) => ({ name, kids: [], querySelector: function () { return this.kids.find((k) => k.className === "pilot-ask") || null; },
  appendChild: function (el) { this.kids.push(el); el.parent = this; }, closest: function () { return this.name === "menu" ? this.details : null; } });
const menu = nav("menu"); menu.details = { open: true };
const foot = nav("footer"); const foot2 = nav("footer2");
const el = () => { const e = { attrs: {}, on: {}, setAttribute(k, v) { this.attrs[k] = v; }, addEventListener(k, f) { this.on[k] = f; } }; made.push(e); return e; };
let opened = 0;
const document = { readyState: "complete", title: "Home", getElementById: () => ({ dataset: {} }), createElement: el,
  querySelectorAll: (sel) => (sel === "details.menu nav" ? [menu] : sel === "footer nav" ? [foot, foot2] : []), addEventListener() {} };
const window = { Pilot: { mount() {}, open() { opened += 1; } }, location: { pathname: "/", href: "https://x.test/" }, localStorage: { getItem: () => null } };
vm.runInNewContext(src, { window, document, URL });
const a = menu.kids[0];
let prevented = false;
a.on.click({ preventDefault() { prevented = true; } });
process.stdout.write(JSON.stringify({ menu: menu.kids.length, foot: foot.kids.length, foot2: foot2.kids.length, text: a.textContent,
  href: a.href, role: a.attrs.role, opened, prevented, closed: menu.details.open === false }));
"""


def test_the_phone_menu_and_the_footer_get_an_ask_pilot_entry_that_opens_the_chat():
    node = shutil.which("node")
    if node is None:
        pytest.skip("node is not installed")
    done = subprocess.run([node, "-e", ASK_ENTRY, str(STATIC / "pilot-kryozyn.js")], capture_output=True, text=True, timeout=60)
    assert done.returncode == 0, done.stderr[-2000:]
    got = json.loads(done.stdout)
    assert got == {"menu": 1, "foot": 1, "foot2": 0, "text": "Ask Pilot", "href": "#ask-pilot", "role": "button", "opened": 1,
                   "prevented": True, "closed": True}, got
    # Strict CSP: no inline handler anywhere in it.
    entry = PILOT.split("function askEntries40()", 1)[1].split("window.Pilot.mount(", 1)[0]
    assert "onclick" not in entry and "innerHTML" not in entry


def test_the_phone_hero_is_tighter():
    tail = LANDING_CSS.split("3.63.0: the phone's first screen", 1)[1]
    assert ".hero { padding-top: 18px; }" in tail and ".hero .kicker { letter-spacing: .08em;" in tail


# ---------------------------------------------------------------- 5. the looks: about a third shorter

def test_the_pricing_trial_and_alerts_answers_are_about_a_third_shorter():
    # 3.62.0's lengths, measured on the same pages: the warm-fridge steps 901, the four steps 1011, the trial's end 500,
    # who gets the alerts (UK trial) 402, a tax on an estimate 480, the price list 370.
    old = {"ifwarm": 901, "about": 1011, "trialafter": 500, "team": 402, "tax": 480, "price": 370}
    got = _ask([
        {"at": "v", "turns": ["what happens when a fridge gets too warm"]},
        {"at": "v", "turns": ["what does this thing actually do"]},
        {"at": "v", "turns": ["what happens when the trial ends"]},
        {"at": "t", "turns": ["who gets the alerts"]},
        {"at": "p", "turns": ["2 cafes with 4 and 7 fridges", "plus 10% tax"]},
        {"at": "v", "turns": ["how much is it?"]},
    ])
    new = {"ifwarm": len(got[0][0]["text"]), "about": len(got[1][0]["text"]), "trialafter": len(got[2][0]["text"]),
           "team": len(got[3][0]["text"]), "tax": len(got[4][1]["text"]), "price": len(got[5][0]["text"])}
    for key, before in old.items():
        assert new[key] <= before * 0.8, (key, before, new[key])
    assert sum(new.values()) <= 0.72 * sum(old.values()), (new, old)


# ---------------------------------------------------------------- 6. the round's own pass

FLAT_BAD = r"\*\*[^*]*\$\d[\d,.]* a (?:month|year)(?![^*]*quote)"
Q_OK = r"quote|Which kind of business|which kind|talk to us|Talk to us"

OWN40 = [

  # ---- A. non-food businesses (34): never a flat plan price
  ("v", "we run a tattoo parlour with 2 fridges for inks, monthly cost?", Q_OK, FLAT_BAD),
  ("v", "price for a blood bank with 6 fridges", Q_OK, FLAT_BAD),
  ("v", "our IVF clinic has 3 cryo tanks and 2 fridges, how much", Q_OK, FLAT_BAD),
  ("v", "how much for a data centre with 4 cooling units", Q_OK, FLAT_BAD),
  ("v", "a cannabis grow room with 3 fridges, what's the damage", Q_OK, FLAT_BAD),
  ("v", "superyacht galley with 2 fridges and a freezer, price?", Q_OK, FLAT_BAD),
  ("v", "fine wine storage unit, 5 wine fridges, monthly?", Q_OK, FLAT_BAD),
  ("v", "an art gallery with 1 fridge, how much is that", Q_OK, FLAT_BAD),
  ("v", "university research group, 3 minus 80 freezers, cost?", Q_OK, FLAT_BAD),
  ("v", "a funeral home with 2 cold rooms, what would it cost", Q_OK, FLAT_BAD),
  ("v", "what's the price for a chemical supplier with 4 fridges", Q_OK, FLAT_BAD),
  ("v", "a cosmetics manufacturer with 3 fridges, monthly price?", Q_OK, FLAT_BAD),
  ("v", "we're a biotech startup, 2 freezers, how much", Q_OK, FLAT_BAD),
  ("v", "a brewery with 4 fridges, what's it cost", Q_OK, FLAT_BAD),
  ("v", "how much would a florist with 3 coolers pay", Q_OK, FLAT_BAD),
  ("v", "a pet shop with 2 freezers for frozen mice, price?", Q_OK, FLAT_BAD),
  ("v", "a vet surgery's lab with 2 specimen fridges, monthly?", Q_OK, FLAT_BAD),
  ("v", "logistics company with 6 refrigerated vans, quote me", Q_OK, FLAT_BAD),
  ("v", "a private hangar with a fridge, how much", Q_OK, FLAT_BAD),
  ("v", "solar farm battery room, 2 sensors, price per month", Q_OK, FLAT_BAD),
  ("v", "a country club with 8 fridges, what's the monthly", Q_OK, FLAT_BAD),
  ("v", "hospital lab, 5 fridges, how much a month", Q_OK, FLAT_BAD),
  ("v", "a school science department with 2 fridges, price?", Q_OK, FLAT_BAD),
  ("v", "a hair salon with 1 fridge, what does it cost", Q_OK, FLAT_BAD),
  ("v", "an esports arena with 3 drinks fridges, monthly?", Q_OK, FLAT_BAD),
  ("v", "we're a museum archive, 2 freezers for pest control, cost?", Q_OK, FLAT_BAD),
  ("v", "a gym with 2 smoothie fridges, how much", Q_OK, FLAT_BAD),
  ("v", "a car dealership with a staff fridge, what's the price", Q_OK, FLAT_BAD),
  ("v", "a genomics lab running ultra-low freezers, price for 3", Q_OK, FLAT_BAD),
  ("v", "a morgue with 4 body fridges, how much a month", Q_OK, FLAT_BAD),
  ("p", "an engineering firm with 2 fridges, monthly cost", Q_OK, FLAT_BAD),
  ("p", "a fertility clinic with 3 freezers, how much", Q_OK, FLAT_BAD),
  ("p", "a minus 70 freezer in our lab, price?", Q_OK, FLAT_BAD),
  ("p", "an aquarium with 4 fish food freezers, monthly?", Q_OK, FLAT_BAD),
  # ---- B. food controls and price slang (36)
  ("v", "a butcher with 4 fridges, what's the damage", r"\$149", None),
  ("v", "an ice cream shop with 2 freezers, how much will it set me back", r"\$59", None),
  ("v", "a grocery store with 12 fridges, monthly", r"\$179", None),
  ("v", "what'll 2 food trucks with 2 fridges each run me", r"\$298", None),
  ("v", "a taco stand with one fridge, ballpark?", r"\$59", None),
  ("v", "a coffee cart with a single fridge, cost per month?", r"\$59", None),
  ("v", "how much dosh for a chippy with 3 fridges", r"\$59", None),
  ("v", "what's the tab for 3 bakeries with 4 fridges each", r"\$447", None),
  ("v", "6 pubs, 5 fridges apiece, what's that gonna cost me", r"\$804\.60", None),
  ("v", "how many bucks for a noodle bar with 2 fridges and 2 freezers", r"\$149", None),
  ("v", "two delis with a fridge each, monthly?", r"\$298", None),
  ("v", "a juice bar, fridges: 2, freezers: 1", r"\$59", None),
  ("v", "a sushi counter with a couple of fridges", r"\$59", None),
  ("v", "a kebab shop with a trio of fridges and a freezer", r"\$149", None),
  ("v", "a score of cafés with one fridge each, price?", r"\$2,384|\$2384", None),
  ("v", "what would 21 restaurants with 4 fridges each run us", r"\$2,503\.20", None),
  ("v", "a pharmacy with 3 vaccine fridges, what's the damage", r"\$199", None),
  ("v", "a school cafeteria with 5 fridges, how much", r"\$149", None),
  ("v", "a hotel restaurant with 14 fridges, monthly?", r"\$209", None),
  ("v", "a bar with 11 fridges", r"\$164", None),
  ("v", "a cafe and a pharmacy, 2 fridges each", r"\$348", None),
  ("v+", "a bistro with 3 fridges, price", r"\$59", None),
  ("v+", "and one more fridge", r"\$149", None),
  ("v+", "and if we paid for the year?", r"\$1,490", None),
  ("v+", "plus 20% vat", r"\$1,788", None),
  ("p", "5 cafés with 4 fridges each, what does that run", r"\$670\.50", None),
  ("p+", "and at 10 locations", r"\$1,341", None),
  ("p+", "what about yearly", r"\$13,410", None),
  ("p", "what's the damage for a deli with 3 fridges", r"\$59", None),
  ("p", "a sandwich kiosk with 2 fridges, monthly", r"\$59", None),
  ("p", "how much for 3 burger vans, 2 fridges each", r"\$447", None),
  ("p", "what's the damage if the freezer fails overnight", r"food|throw|insurance|safe|alert|lost", r"\$\d+ a month"),
  ("h", "a small café, 2 fridges, what do I pay", r"\$59", None),
  ("h", "on a 3 year agreement what's year 2 for a cafe with 5 fridges", r"\$156\.45", None),
  ("h", "if I sign a 2-year contract, what's year 2 for 2 restaurants", r"\$312\.90", None),
  ("h", "do you bill in canadian dollars", r"^\*\*No", r"Yes: p"),
  # ---- C. visitor questions (20)
  ("v", "when would my first bill come if I started a trial today", r"first bill|choose a plan", None),
  ("v", "if I sign for 3 years when does it renew", r"renews", None),
  ("v", "do I need a card for the trial", r"no card|No card|not need", None),
  ("v", "what happens after the 14 days", r"14 more days|still watched", r"simply stops"),
  ("v", "how many sensors can I use on the free trial", r"\b5\b", None),
  ("v", "is there a setup fee", r"[Nn]o setup fee", None),
  ("v", "can I pay yearly", r"12 months for the price of 10|\$1,490|\$590", None),
  ("v", "what does Growth add over Starter", r"phone call|calls", None),
  ("v", "do you charge in euros", r"US dollars", r"Yes: p"),
  ("v", "is VAT included", r"before (?:any )?tax", None),
  ("v", "can I cancel any time", r"[Cc]ancel|no lock", None),
  ("v", "do you call landlines", r"landline|mobile", None),
  ("v", "what sensors work with it", r"Elitech|Dickson|webhook|web address", None),
  ("v", "does it work if the wifi goes down", r"quiet|30 minutes|offline", None),
  ("v", "how fast do the texts go out", r"60 seconds", None),
  ("v", "what's the chain discount", r"10%|5 locations", None),
  ("v", "do prices go up each year", r"5%|longer than a year", None),
  ("v", "is there a discount for charities", r"charit|no other discount|discount", None),
  ("v", "how much is an extra fridge past 10", r"\$15", None),
  ("v", "what does the trial include", r"14 days|5 sensors|no card", None),
  # ---- D. owner history and account (34), demo owner
  ("o", "when did the dessert display last go out of range", r"Dessert|dessert", None),
  ("o", "who acknowledged the most recent alert", r"pressed|answered|acknowledg|on it", None),
  ("o", "how many alerts did we have last week and how quickly were they handled", r"alert", None),
  ("o", "what's our average time to acknowledge", r"minute", None),
  ("o", "how much have we been invoiced in total since we joined", r"\$\d", None),
  ("o", "how many months are left on our agreement", r"month", None),
  ("o", "when does our contract end", r"2027", None),
  ("o", "what's our cost per fridge", r"\$22\.35", None),
  ("o", "what do we pay a month", r"\$447", None),
  ("o", "how much would we save paying yearly", r"\$894|\$4,470|12 months for the price of 10", None),
  ("o", "which fridge was warmest yesterday", r"warmest", None),
  ("o", "highest the salads fridge got yesterday", r"peaked at|salads", None),
  ("o", "lowest reading on the sauces fridge today", r"got down to|sauces", None),
  ("o", "who's on call tonight", r"Morgan|on call", None),
  ("o", "how do I put Ade on the weekend rota", r"rotation|On call now", None),
  ("o", "who gets the alert texts", r"alert text goes to", None),
  ("o", "is any sensor offline", r"offline|quiet|reporting|all", None),
  ("o", "how many sensors are we paying for", r"20 sensors", None),
  ("o", "when is our next bill", r"Dec 20, 2026", None),
  ("o", "does our price go up next year", r"no yearly rise|1-year term", None),
  ("o", "what did our October invoice come to", r"\$\d|October|invoice", None),
  ("o", "how many readings did we log yesterday", r"reading", None),
  ("o", "which location has the most fridges", r"Commissary|Harbourside", None),
  ("o", "what's the limit on the pastry fridge", r"41|°F|limit", None),
  ("o", "how do I add another fridge", r"Add a fridge or freezer", None),
  ("o", "can I add a 4th location and what would it cost", r"\$596|\$149", None),
  ("o", "one more fridge at old mill", r"\$447", None),
  ("o", "what's our bill plus 8% tax", r"\$482\.76", None),
  ("o", "how long did the last alert stay open", r"minute|hour|open", None),
  ("o", "were there any alerts on the walk-in this week", r"alert|walk-in|no alert", None),
  ("o", "how do I download the inspector's log", r"Log for an inspector|Proof", None),
  ("o", "who closed the last breach and why", r"closed|fixed|thrown|Priya|Morgan|Ade", None),
  ("o", "what's our renewal date", r"2027", None),
  ("o", "can we pause the plan for a month", r"[Pp]ause", None),
  # ---- E. trial owner pages (10)
  ("u", "how many days left on my trial", r"days left|ends on", None),
  ("u", "what will it cost when the trial ends", r"\$59", None),
  ("u", "one more fridge", r"\$59", None),
  ("u+", "and 2 more freezers", r"\$149", None),
  ("t", "one more fridge", r"what|than what|One more", r"\$\d+ a month"),
  ("t", "who gets my alerts", r"alert text goes to|Alfie", None),
  ("t", "when is my first bill", r"choose a plan", None),
  ("t", "can I extend the trial", r"more time|extend|14 more days|write|contact", None),
  ("u", "what's my cost per fridge", r"free trial|Nothing yet", None),
  ("u", "do I need a different sensor for the freezer", r"sensor|probe|freezer", None),
  # ---- F. German (16)
  ("g", "Was kostet ein Restaurant mit 4 Kühlschränken?", r"\$149", None),
  ("g+", "Und mit 12 Kühlschränken?", r"\$179", None),
  ("g", "Was kostet ein Blumenladen mit 2 Kühlschränken?", Q_OK, FLAT_BAD),
  ("g", "Ein Labor mit zwei Gefrierschränken, Preis?", Q_OK, FLAT_BAD),
  ("g", "Gibt es Rabatt ab 5 Filialen?", r"10%|Rabatt|discount|chain", None),
  ("g", "Kann ich jederzeit kündigen?", r"[Cc]ancel|kündig", None),
  ("g", "Was passiert nach der Testphase?", r"14 more days|choose a plan|plan", None),
  ("g", "Wie viele Sensoren darf ich im Test nutzen?", r"\b5\b", None),
  ("g", "Zahle ich in Euro?", r"US dollars", r"Yes: p"),
  ("g", "Was kostet eine Apotheke mit 2 Kühlschränken?", r"\$199", None),
  ("g", "Drei Cafés mit je 2 Kühlschränken, was kostet das?", r"\$447", None),
  ("g+", "Und jährlich?", r"\$4,470", None),
  ("g", "Wer bekommt die Alarme?", r"Jonas|alert", None),
  ("g", "Wann endet meine Testphase?", r"ends on|trial", None),
  ("g", "Was kostet das im dritten Jahr bei einem Dreijahresvertrag?", r"\$\d|5%", None),
  ("g", "Brauche ich WLAN?", r"Wi-Fi|internet|WLAN", None),

]


def test_the_rounds_own_pass_is_answered_with_no_confident_wrong_answer():
    assert len(OWN40) == 150
    convs = []
    for at, q, want, bad in OWN40:
        page = at.rstrip("+")
        if at.endswith("+") and convs and convs[-1]["at"] == page:
            convs[-1]["turns"].append(q)
            convs[-1]["rows"].append((q, want, bad))
        else:
            convs.append({"at": page, "turns": [q], "rows": [(q, want, bad)]})
    got = _ask([{"at": c["at"], "turns": c["turns"]} for c in convs])
    wrong = []
    for c, said in zip(convs, got):
        for (q, want, bad), x in zip(c["rows"], said):
            text = x["text"]
            head = lead(text)
            if bad and re.search(bad, head if bad.startswith((r"\*\*", "^")) else text, re.S):
                wrong.append(("confident wrong", c["at"], q, head[:160]))
            elif not re.search(want, text, re.S | re.M):
                wrong.append(("not answered", c["at"], q, text[:160]))
    assert wrong == [], wrong


def test_many_of_a_quote_trade_and_the_words_that_are_not_a_business():
    asks = [("p", "five blood banks with 14 fridges each"), ("v", "we've got 2 breweries, two fridges in each"),
            ("h", "we have seven tattoo studios, 3 fridges in every one, how much?"), ("v", "a natural history museum with 4 specimen freezers"),
            ("p", "we have five coffee shops, 8 fridges in one of them and five in the rest, how much?"),
            ("v", "what if I pay for 2 years upfront"), ("t", "is a double door fridge 1 or 2")]
    got = [x[0] for x in _ask([{"at": at, "turns": [q]} for at, q in asks])]
    heads = [lead(x["text"]) for x in got]
    assert heads[0].startswith("**Blood banks are priced by quote, so I won't give them a plan price.**"), heads[0]
    assert heads[1].startswith("**Breweries are priced by quote"), heads[1]
    assert heads[2].startswith("**Tattoo studios sign up as Other / not listed and are priced by quote"), heads[2]
    assert heads[3].startswith("**A natural history museum is priced by quote, so I won't give it a plan price.**"), heads[3]
    # "the rest" is the other locations, not a business; "2 years upfront" is no business; the doors are the question.
    assert heads[4].startswith("**28 fridges or freezers across 5 locations: Growth, $670.50 a month.**"), heads[4]
    assert got[5]["topic"] == "upfront" and "no extra saving" in heads[5], heads[5]
    assert got[6]["topic"] == "sensors" and heads[6].startswith("**One: a double-door fridge is one unit"), heads[6]


def test_the_version_is_3_63_0():
    # 3.64.0 moved VERSION on; the 3.63.0 entry stays in the changelog.
    assert "## 3.63.0 — 2026-12-06" in (ROOT / "CHANGELOG.md").read_text(encoding="utf-8")
