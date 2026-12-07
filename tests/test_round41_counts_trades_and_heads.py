"""Quantity accounting, mixed trades, the head-noun gate, plain misses and the looks (3.64.0).

- One reader of the ways a count is said (counts41): digits, words, "a dozen and
  a half", "a brace of", "a score of", "fridges x3", "3x bakeries". The three
  tokenizers (estTokens, plain33, toks38) all use it; the old number-word list
  is gone. Every count said is used by the estimate, or the answer hands off
  (qty41); "a few", "several", "two and a half" hand off. A seeded fuzz of
  2,000 messages: each answer is exactly pricing.quote_monthly or a hand-off.
- Mixed trades: each clause keeps its own trade ("my clinic has four fridges,
  and the café downstairs has 2"), and "bolt on / throw in / add a <trade>
  with N" adds a location of that trade. Fuzzes of two- and three-clause
  messages and of add-a-trade chains.
- The flat gate reads the head noun first: a museum café, a hospital canteen,
  a care home kitchen are food; a bakery warehouse is not; a hospital pharmacy
  is a pharmacy; IVF, embryology, stem cell and specimen signs get a quote. A
  new business never inherits the last one (poutine, then a pharmacy with 5%
  GST is $2,089.50). A fuzz of head-noun combinations.
- Plain misses: money slang ("in one go for 12 months"), positional edits
  ("the remaining ones get 2 more each"), currency mid-chain, German short
  forms, the owner's history and account wording.
- The looks: the launcher keeps off the Money tab's agreement card and the
  home page's headline; sign-up at 320px; the add-sensor price hint has room;
  the retention, GDPR and close-account answers are about 30% shorter.
- The round's own pass: 150 new questions, none answered with a wrong figure.
"""

import json
import random
import re
import shutil
import subprocess
from pathlib import Path

import pytest

import pricing
from domain import PLAN_TIERS
from tests.test_round33_estimate_chains import HARNESS, lead, money, taxed
from tests.test_round38_german_owner_pages import _ask

ROOT = Path(__file__).resolve().parent.parent
STATIC = ROOT / "static"
PILOT = (STATIC / "pilot-kryozyn.js").read_text()
HANDOFF = re.compile(r"won't guess|can't tell|built-in answer|isn't built in|exactly right|One more than what")
QUOTE = re.compile(r"priced by quote|Which kind of business")
FIG_HEAD = re.compile(r"\*\*\$\d|: \$\d|is \$\d")

R, P = "restaurant", "pharmacy"
STARTER_MAX = PLAN_TIERS[pricing.STARTER_PLAN]["max_sensors"]

def monthly41(sites):
    """pricing.quote_monthly for [(kind, units)]: Starter for one food place within its allowance."""
    if len(sites) == 1 and sites[0][0] == R and sites[0][1] <= STARTER_MAX:
        return pricing.quote_monthly({R: 1}, plan=pricing.STARTER_PLAN)
    units = {}
    for kind, _ in sites:
        units[kind] = units.get(kind, 0) + 1
    base = pricing.quote_monthly(units)
    extra = sum(pricing.quote_monthly({k: 1}, units_at_each_location={k: n}) - pricing.quote_monthly({k: 1}) for k, n in sites)
    return round(base + extra, 2)

def fig41(sites, yearly=False, tax=None):
    v = monthly41(sites)
    if yearly:
        v = pricing.yearly_price(v)
    if tax is not None:
        v = taxed(v, tax)
    return f"{money(v)} a {'year' if yearly else 'month'}"

WORDS = {1: "one", 2: "two", 3: "three", 4: "four", 5: "five", 6: "six", 7: "seven", 8: "eight", 9: "nine", 10: "ten", 11: "eleven", 12: "twelve"}
# A count said several ways: (words, value).
def count_forms(k):
    out = [str(k)]
    if k in WORDS:
        out.append(WORDS[k])
    out += {2: ["a couple of", "a pair of", "a brace of"], 3: ["a trio of"], 6: ["half a dozen", "a half-dozen"], 12: ["a dozen"],
            18: ["a dozen and a half", "one and a half dozen"], 24: ["two dozen", "2 dozen"], 20: ["a score of"], 36: ["three dozen"]}.get(k, [])
    return out

FOOD = ["café", "cafe", "bakery", "deli", "pizzeria", "taqueria", "bistro", "diner", "creperie", "juice bar", "noodle bar", "sandwich shop", "butcher", "fishmonger", "steakhouse", "food truck", "tea room", "brasserie"]
CARE = ["pharmacy", "chemist"]
UNITS = ["fridges", "freezers", "coolers", "units"]
COUNTS1 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 14, 18, 20, 24]

def unit_of(k, u):
    return u[:-1] if k == 1 and u.endswith("s") else u

def an(phrase):
    return re.sub(r"\ba ([aeiou])", r"an \1", phrase)

def fuzz41(seed=4141, n=2000):
    rnd = random.Random(seed)
    out = []
    while len(out) < n:
        shape = rnd.random()
        care = rnd.random() < 0.2
        biz = rnd.choice(CARE if care else FOOD)
        kind = P if care else R
        u = rnd.choice(UNITS)
        if shape < 0.40:
            k = rnd.choice(COUNTS1)
            c = rnd.choice(count_forms(k))
            words = rnd.choice(["a {b} with {c} {u}, price?", "how much for a {b} with {c} {u}", "{c} {u} at our {b}, what's the monthly?",
                                "a {b}, {c} {u}, cost per month?", "what's the bottom line for a {b} with {c} {u}"])
            uu = unit_of(k, u) if not c.startswith(("a ", "half", "two dozen", "three dozen", "one and")) else u
            words = words.format(b=biz, c=c, u=uu)
            sites = [(kind, k)]
        elif shape < 0.60:
            k1, k2 = rnd.choice([1, 2, 3, 4, 6]), rnd.choice([1, 2, 3, 6])
            c1, c2 = rnd.choice(count_forms(k1)), rnd.choice(count_forms(k2))
            words = f"a {biz} with {c1} {'fridge' if k1 == 1 and not c1.startswith(('a ', 'half')) else 'fridges'} and {c2} {'freezer' if k2 == 1 and not c2.startswith(('a ', 'half')) else 'freezers'}, how much?"
            sites = [(kind, k1 + k2)]
        elif shape < 0.85:
            L = rnd.choice([2, 3, 4, 5, 6, 12, 20])
            k = rnd.choice([1, 2, 3, 4, 6, 8, 12])
            cl = rnd.choice(count_forms(L))
            ck = rnd.choice(count_forms(k))
            plural = {"café": "cafés", "bakery": "bakeries", "deli": "delis", "pharmacy": "pharmacies", "butcher": "butchers", "fishmonger": "fishmongers", "sandwich shop": "sandwich shops", "juice bar": "juice bars", "noodle bar": "noodle bars", "food truck": "food trucks", "tea room": "tea rooms", "chemist": "chemists"}.get(biz, biz + "s")
            form = rnd.choice(["{cl} {pl} with {ck} {u} each", "{cl} {pl}, {ck} {u} in each, price?", "{b} x{L}, {ck} {u} each", "{L}x {b}, {ck} {u} apiece", "{cl} {pl} with {ck} {u} each, what's the outlay?"])
            words = form.format(cl=cl, pl=plural, ck=ck, u=unit_of(k, u) if ck in (str(k), WORDS.get(k)) else u, b=biz, L=L)
            sites = [(kind, k)] * L
        else:
            # Noise that is no count: a year, a date, a tax rate (priced), a phone extension.
            k = rnd.choice([2, 4, 5, 9])
            noise, tax = rnd.choice([("starting in 2027", None), ("from 3 March", None), ("with 7% tax", 7), ("plus 20% VAT", 20), ("we open on the 14th", None)])
            words = f"a {biz} with {WORDS[k]} {u}, {noise}, how much?"
            out.append({"at": rnd.choice("pv"), "turns": [an(words)], "sites": [(kind, k)], "tax": tax})
            continue
        out.append({"at": rnd.choice("pv"), "turns": [an(words)], "sites": sites, "tax": None})
    return out

FOOD_M = ["café", "deli", "bakery", "restaurant", "pizzeria", "juice bar", "bistro", "sandwich shop"]
CARE_M = ["pharmacy", "chemist"]

CARE_MIX = ["pharmacy", "chemist", "clinic", "dental practice", "vet surgery", "doctor's surgery"]
WHERE = ["", "", "", " downstairs", " next door", " across the road"]


def clause(rnd, kind, k, first):
    biz = rnd.choice(CARE_MIX if kind == P else FOOD_M) + ("" if first else rnd.choice(WHERE))
    c = rnd.choice(count_forms(k)[:2])
    u = "fridge" if k == 1 else "fridges"
    return rnd.choice([f"a {biz} with {c} {u}", f"a {biz} that has {c} {u}", f"one {biz} with {c} {u}"] if first else
                      [f"a {biz} with {c} {u}", f"a {biz} with {c}", f"a {biz} that has {c} {u}"])

def mixed41(seed=4142, n=300):
    rnd = random.Random(seed)
    out = []
    while len(out) < n:
        L = rnd.choice([2, 2, 3])
        kinds = [rnd.choice([R, P]) for _ in range(L)]
        if len(set(kinds)) == 1:
            kinds[rnd.randrange(L)] = P if kinds[0] == R else R
        ks = [rnd.choice([1, 2, 3, 4, 6, 9, 12]) for _ in range(L)]
        parts = [clause(rnd, kd, k, i == 0) for i, (kd, k) in enumerate(zip(kinds, ks))]
        joiner = rnd.choice([" and ", ", plus ", "; ", ", and "])
        words = (", ".join(parts[:-1]) + joiner + parts[-1]) if L == 3 else joiner.join(parts)
        words = rnd.choice(["{w}, how much?", "price for {w}", "{w} - what's the monthly?", "we have {w}"]).format(w=words)
        out.append({"at": rnd.choice("pv"), "turns": [an(words)], "sites": list(zip(kinds, ks)), "tax": None})
    return out

MODS_NF = ["museum", "lab", "biotech", "hospital", "university", "school", "office", "factory", "airport", "gallery", "zoo", "cinema",
           "care home", "nursing home", "hotel", "stadium", "research institute", "cooking school", "college", "library", "gym", "church"]
HEAD_FOOD = ["café", "canteen", "cafeteria", "kitchen", "restaurant", "deli", "bakery", "coffee shop", "bistro", "diner"]
HEAD_CARE = ["pharmacy", "chemist"]
MODS_FOOD = ["chocolate", "pizza", "cheese", "sushi", "bakery", "coffee", "ice cream", "burger", "wine"]
HEAD_NF = ["factory", "museum", "warehouse", "supplier", "distributor", "laboratory", "depot", "wholesaler", "showroom"]

def heads41(seed=4143, n=300):
    rnd = random.Random(seed)
    out = []
    while len(out) < n:
        r = rnd.random()
        k = rnd.choice([1, 2, 3, 4, 6, 12])
        u = "fridge" if k == 1 else "fridges"
        c = rnd.choice(count_forms(k)[:2])
        if r < 0.5:
            words, kind = f"a {rnd.choice(MODS_NF)} {rnd.choice(HEAD_FOOD)} with {c} {u}, price?", R
        elif r < 0.65:
            words, kind = f"a {rnd.choice(MODS_NF)} {rnd.choice(HEAD_CARE)} with {c} {u}, how much?", P
        else:
            words, kind = f"a {rnd.choice(MODS_FOOD)} {rnd.choice(HEAD_NF)} with {c} {u}, price?", None
        out.append({"at": rnd.choice("pv"), "turns": [an(words)], "sites": [(kind, k)] if kind else None, "tax": None})
    return out

def chains41(seed=4144, n=120):
    """A place, then another of a different trade added: "bolt on a chemist's with 11"."""
    rnd = random.Random(seed)
    out = []
    while len(out) < n:
        k1 = rnd.choice([R, P]); k2 = P if k1 == R else R
        a, b = rnd.choice([2, 3, 4, 6, 9, 12]), rnd.choice([1, 2, 4, 7, 11, 14])
        b1 = rnd.choice(CARE_M if k1 == P else FOOD_M)
        b2 = rnd.choice((CARE_M + ["chemist's"]) if k2 == P else FOOD_M)
        verb = rnd.choice(["add", "bolt on", "throw in", "tack on", "and add", "what if we add", "plus"])
        out.append({"at": rnd.choice("pv"), "turns": [an(f"a {b1} with {a} fridges"), an(f"{verb} a {b2} with {b} fridges")],
                    "sites": [(k1, a), (k2, b)], "tax": None})
    return out


# ---------------------------------------------------------------- the round's own pass (150 rows)
# A row is (page, question, want, bad): want is a price ("$", sites, yearly, tax) or a pattern; a page ending in "+"
# carries on the conversation above it.
HAND = r"won't guess|can't tell|exactly right|built-in answer|isn't built in|One more than what"
QUOTE_OK = r"priced by quote|Which kind of business|won't guess|exactly right"
FLAT = r"^\*\*[^*\n]*(?:Starter|Growth|\$\d+ a month)[^*\n]*\*\*"
YES_CUR = r"^\*\*Yes|^Yes"


def price(sites, yearly=False, tax=None):
    return ("$", sites, yearly, tax)


OWN41 = [
    # ---- A. counts said many ways (25)
    ("p", "a gelato shop with a dozen and a half freezers, monthly?", price([(R, 18)]), None),
    ("p", "half a dozen cafés with a pair of fridges apiece", price([(R, 2)] * 6), None),
    ("p", "a fishmonger with fridges x3 and freezers x2", price([(R, 5)]), None),
    ("p", "two dozen fridges in one big food hall, cost?", price([(R, 24)]), None),
    ("p", "3x bakeries, 4 fridges each", price([(R, 4)] * 3), None),
    ("v", "a brace of delis, one fridge in each", price([(R, 1)] * 2), None),
    ("p", "a trio of food trucks with a couple of fridges each", price([(R, 2)] * 3), None),
    ("p", "a score of sandwich shops, two fridges apiece, what's the bottom line?", price([(R, 2)] * 20), None),
    ("p", "a pizzeria with eleven fridges and a freezer", price([(R, 12)]), None),
    ("p", "four pharmacies, 3 fridges in each", price([(P, 3)] * 4), None),
    ("p", "a chemist with twelve fridges", price([(P, 12)]), None),
    ("p", "a taqueria with two and a half fridges", HAND, r"\*\*\$\d|: \$\d"),
    ("p", "a café with a few fridges, price?", HAND, r"\*\*\$\d|: \$\d"),
    ("p", "a bistro with 2 fridges, we open on the 14th, how much?", price([(R, 2)]), None),
    ("p", "a deli with 3 fridges, starting in 2027, price?", price([(R, 3)]), None),
    ("v", "2 restaurants with 12 fridges each, plus 20% VAT", price([(R, 12)] * 2, tax=20), None),
    ("p", "a juice bar, fridge count of four, monthly?", price([(R, 4)]), None),
    ("p", "a ramen bar with 3 fridges and 3 freezers", price([(R, 6)]), None),
    ("h", "one dozen fridges at a brasserie, how much a month?", price([(R, 12)]), None),
    ("p", "1 bakery + 1 deli, 2 fridges each", price([(R, 2)] * 2), None),
    ("p", "five cafés with a dozen fridges each, paid yearly", price([(R, 12)] * 5, yearly=True), None),
    ("p", "a butcher with fridges ×4", price([(R, 4)]), None),
    ("p", "a creperie x2, three fridges each", price([(R, 3)] * 2), None),
    ("p", "an ice-cream shop with half a dozen freezers", price([(R, 6)]), None),
    ("p", "a noodle bar with 1 fridge", price([(R, 1)]), None),
    # ---- B. mixed trades (13)
    ("p", "a pharmacy with 6 fridges and a café with 2", price([(P, 6), (R, 2)]), None),
    ("p", "two pharmacies with 4 each and a deli with 12", price([(P, 4), (P, 4), (R, 12)]), None),
    ("p", "a chemist with 3 fridges; a bakery with 5; a pizzeria with 11", price([(P, 3), (R, 5), (R, 11)]), None),
    ("v", "price for a café with 2 fridges plus a pharmacy with 14", price([(R, 2), (P, 14)]), None),
    ("p", "a clinic with 4 fridges and a sandwich shop next door with 3", price([(P, 4), (R, 3)]), None),
    ("p", "a drugstore with 2 fridges, while the restaurant has 9", price([(P, 2), (R, 9)]), None),
    ("p", "one pharmacy with 11 fridges and one café with 11 fridges", price([(P, 11), (R, 11)]), None),
    ("p", "a pharmacy with 2 fridges and a florist with 3 coolers", QUOTE_OK, FLAT),
    ("p", "a café with 2 fridges", price([(R, 2)]), None),
    ("p+", "bolt on a chemist's with 11 fridges", price([(R, 2), (P, 11)]), None),
    ("p+", "throw in a deli with 2", price([(R, 2), (P, 11), (R, 2)]), None),
    ("p", "a pharmacy with 5 fridges", price([(P, 5)]), None),
    ("p+", "tack on a bakery with 4", price([(P, 5), (R, 4)]), None),
    # ---- C. money slang (16)
    ("p", "what's the tab for a bakery with 3 fridges", price([(R, 3)]), None),
    ("p", "the outlay for 2 delis with 5 fridges each?", price([(R, 5)] * 2), None),
    ("p", "how much do I fork out for a café with 6 fridges", price([(R, 6)]), None),
    ("p", "a bistro with 4 fridges, all in?", price([(R, 4)]), None),
    ("p", "3 cafés with 2 fridges each", price([(R, 2)] * 3), None),
    ("p+", "and if we pay the whole year up front?", price([(R, 2)] * 3, yearly=True), None),
    ("p", "a pharmacy with 2 fridges, per annum?", price([(P, 2)], yearly=True), None),
    ("p", "a pizzeria with 8 fridges, upfront for the year?", price([(R, 8)], yearly=True), None),
    ("p", "2 restaurants with 4 fridges each", price([(R, 4)] * 2), None),
    ("p+", "in one go for 12 months?", price([(R, 4)] * 2, yearly=True), None),
    ("v", "what's the bottom line for 5 bakeries with 3 fridges each", price([(R, 3)] * 5), None),
    ("p", "ballpark for a taco truck with a pair of fridges", price([(R, 2)]), None),
    ("p", "what'll a deli with 9 fridges set me back", price([(R, 9)]), None),
    ("p", "a café with 3 fridges", price([(R, 3)]), None),
    ("p+", "what's the damage for the whole year?", price([(R, 3)], yearly=True), None),
    ("p", "a butcher's with 3 fridges, the tab?", price([(R, 3)]), None),
    # ---- D. odd modifiers, read by the head noun (15)
    ("p", "a museum café with 3 fridges", price([(R, 3)]), None),
    ("p", "a hospital canteen with 8 fridges", price([(R, 8)]), None),
    ("p", "a biotech canteen with 2 fridges", price([(R, 2)]), None),
    ("p", "a cooking school kitchen with 5 fridges", price([(R, 5)]), None),
    ("p", "a meal-prep company with 4 fridges", price([(R, 4)]), None),
    ("p", "a lab café with 1 fridge", price([(R, 1)]), None),
    ("p", "an embryology clinic with 2 freezers", QUOTE_OK, FLAT),
    ("p", "a clinic with 3 fridges for tissue samples", QUOTE_OK, FLAT),
    ("p", "a vaccine research lab with 2 freezers", QUOTE_OK, FLAT),
    ("p", "a chocolate factory with 4 fridges", QUOTE_OK, FLAT),
    ("p", "a zoo café with 2 fridges", price([(R, 2)]), None),
    ("p", "a care home kitchen with 4 fridges", price([(R, 4)]), None),
    ("p", "an oxygen bar with 2 fridges", QUOTE_OK, FLAT),
    ("p", "a pizza museum with 3 fridges", QUOTE_OK, FLAT),
    ("p", "a dental practice with 2 fridges", price([(P, 2)]), None),
    # ---- E. chains (22)
    ("p", "2 cafés, 5 and 7 fridges", price([(R, 5), (R, 7)]), None),
    ("p+", "the second one grows to 14", price([(R, 5), (R, 14)]), None),
    ("p+", "3 in the first and 4 in the second", price([(R, 3), (R, 4)]), None),
    ("p+", "add a third with 4", price([(R, 3), (R, 4), (R, 4)]), None),
    ("p+", "paid yearly with 8% sales tax", price([(R, 3), (R, 4), (R, 4)], yearly=True, tax=8), None),
    ("p", "4 delis with 3 fridges each", price([(R, 3)] * 4), None),
    ("p+", "close one of them", price([(R, 3)] * 3), None),
    ("p+", "and if the remaining ones get 2 more each?", price([(R, 5)] * 3), None),
    ("p", "a pharmacy with 4 fridges", price([(P, 4)]), None),
    ("p+", "make it 12", price([(P, 12)]), None),
    ("p+", "with 13% HST", price([(P, 12)], tax=13), None),
    ("u", "one more fridge", price([(R, 2)]), None),
    ("u+", "and a freezer", price([(R, 3)]), None),
    ("u+", "plus 20% VAT", price([(R, 3)], tax=20), None),
    ("p", "3 restaurants with 4 fridges each", price([(R, 4)] * 3), None),
    ("p+", "in Canadian dollars?", r"US dollars", YES_CUR),
    ("p+", "and with 5% GST?", price([(R, 4)] * 3, tax=5), None),
    ("p", "2 bakeries with 6 fridges each", price([(R, 6)] * 2), None),
    ("p+", "what about 12 locations", price([(R, 6)] * 12), None),
    ("p+", "and yearly?", price([(R, 6)] * 12, yearly=True), None),
    ("p", "a poutine shop with 3 fridges", price([(R, 3)]), None),
    ("p+", "pharmacy, 4 fridges, paid annually, with 5% GST", price([(P, 4)], yearly=True, tax=5), None),
    # ---- F. the owner's history and account (20)
    ("o", "what was the peak temp of the ice-cream freezer yesterday", r"peaked at|warmest|up to", None),
    ("o", "how cold did the walk-in freezer get yesterday", r"lowest|coldest|°F", None),
    ("o", "what's the max temperature on the bakery fridge today", r"°F", None),
    ("o", "how warm did old mill's walk-in get yesterday", r"°F", None),
    ("o", "when does our plan roll over?", r"2027", None),
    ("o", "how long have we been customers?", r"Nov 20, 2026", None),
    ("o", "when did we join?", r"Nov 20, 2026", None),
    ("o", "what's the grand total you've billed us so far?", r"\$447 in all", None),
    ("o", "what have we paid to date?", r"in all", None),
    ("o", "who's on call after Priya?", r"After Priya comes Ade", None),
    ("o", "what will we pay in year 3?", r"no yearly rise|\$447", r"Starter|3 fridges"),
    ("o", "year 3 if we signed for 3 years?", r"\$492\.82", None),
    ("o", "who answered the last alert", r"answered|acknowledged|[Nn]obody|Morgan|Priya|Ade", None),
    ("o", "how many readings did the bakery fridge send yesterday", r"readings", None),
    ("o", "which unit was coldest this morning", r"°F", None),
    ("o", "what's our bill plus 10% tax", r"\$491\.70", None),
    ("o", "when did our contract begin?", r"Nov 20, 2026", None),
    ("o", "how much have we been invoiced up to now?", r"in all", None),
    ("o", "is there an alert open right now", r"alert", None),
    ("o", "what was the top temp in the walk-in cooler yesterday", r"°F", None),
    # ---- G. German (21)
    ("g", "Testzeit vorbei, und dann?", r"14 more days|choose a plan", None),
    ("g", "Bis zu welchem Datum kann ich gratis testen?", r"ends on", None),
    ("g", "Wann endet die Testzeit?", r"ends on", None),
    ("g", "Eine Bäckerei mit 4 Filialen à 2 Kühlschränke, monatlich?", price([(R, 2)] * 4), None),
    ("g", "Wir haben 3 Filialen mit je 4 Kühlschränken", price([(R, 4)] * 3), None),
    ("g+", "und mit zwei Filialen dazu", price([(R, 4)] * 5), None),
    ("g+", "noch eine, jede gleich", price([(R, 4)] * 6), None),
    ("g+", "das ganze Jahr vorab zahlen?", price([(R, 4)] * 6, yearly=True), None),
    ("g+", "plus 19% MwSt", price([(R, 4)] * 6, yearly=True, tax=19), None),
    ("g", "Was kostet das dritte Jahr bei einem 3-Jahres-Vertrag für ein Restaurant?", r"\$164\.27", None),
    ("g", "Eine Hausarztpraxis mit zwei Medikamentenkühlschränken, Preis pro Monat?", r"\$199", r"lab, research"),
    ("g", "Ein Naturkundemuseum mit 3 Gefrierschränken für Präparate, Preis?", QUOTE_OK, r"ein naturkundemuseum|" + FLAT),
    ("g", "Wie lange läuft der Vertrag?", r"term|year|month", None),
    ("g", "zwei Dutzend Kühlschränke in einem Restaurant, was kostet das?", price([(R, 24)]), None),
    ("g", "Seit wann sind wir Kunde?", r"free trial", None),
    ("g", "Zwei Apotheken mit je 3 Kühlschränken und ein Café mit 2", price([(P, 3), (P, 3), (R, 2)]), None),
    ("g", "Ein Imbiss mit anderthalb Dutzend Kühlschränken", price([(R, 18)]), None),
    ("g", "Was kostet ein Café mit ein paar Kühlschränken?", HAND, r"\*\*\$\d|: \$\d"),
    ("g", "Zahlen wir in Euro?", r"US dollars", YES_CUR),
    ("g", "Drei Restaurants, jede gleich, mit 5 Kühlschränken", price([(R, 5)] * 3), None),
    ("g", "Was kostet es nach der Testzeit für 3 Kühlschränke?", r"\$59", None),
    # ---- H. more of each (18)
    ("v", "a sushi bar with a brace of fridges and a freezer", price([(R, 3)]), None),
    ("v", "6 cafés with 2 fridges each and a pharmacy with 3", price([(R, 2)] * 6 + [(P, 3)]), None),
    ("h", "how much for a dozen cafés with one fridge each", price([(R, 1)] * 12), None),
    ("v", "a restaurant with 10 fridges and 2 freezers", price([(R, 12)]), None),
    ("p", "a bakery with 4 locations, 2 fridges each", price([(R, 2)] * 4), None),
    ("p", "3 sites now plus 2 more, price?", price([(R, 10)] * 5), None),
    ("p", "a hotel with 3 kitchens, 15 fridges in total", r"\$224 a month", None),
    ("p", "1 restaurant with 14 fridges or 2 restaurants with 7 each, which is cheaper?", r"\$209", None),
    ("p", "a deli with 4 fridges", price([(R, 4)]), None),
    ("p+", "another two freezers", price([(R, 6)]), None),
    ("p+", "and a further 3 fridges", price([(R, 9)]), None),
    ("p+", "one more freezer", price([(R, 10)]), None),
    ("p+", "and another one", price([(R, 11)]), None),
    ("v", "can I pay in Australian dollars?", r"US dollars", YES_CUR),
    ("v", "do you invoice in CAD for a Canadian café?", r"US dollars", YES_CUR),
    ("o", "one more fridge at old mill", r"\$447", None),
    ("t", "one more fridge", r"One more than what", r"\$\d+ a month"),
    ("o", "what if harbourside got 3 more fridges", r"\$447", None),
]


def _grade(cases, said_all):
    """(right, handed off, wrong) for generated cases with "sites" (or None: no flat price at all)."""
    right, hand, wrong = 0, [], []
    for c, said in zip(cases, said_all):
        head = lead(said[-1]["text"])
        if c["sites"] is None:
            if re.search(r"\$\d", head) and not (HANDOFF.search(head) or QUOTE.search(head)):
                wrong.append((c["turns"], "no flat price", head[:200]))
            else:
                right += 1
            continue
        want = fig41(c["sites"], tax=c.get("tax"))
        if want in head:
            right += 1
        elif (HANDOFF.search(head) or QUOTE.search(head)) and not FIG_HEAD.search(head.split("What I understood")[0]):
            hand.append((c["turns"], want, head[:160]))
        else:
            wrong.append((c["turns"], want, head[:200]))
    return right, hand, wrong


# ---------------------------------------------------------------- 1. quantity accounting

def _counts(texts):
    node = shutil.which("node")
    if node is None:
        pytest.skip("node is not installed")
    runner = r"""
const H = require(process.argv[1]);
const texts = JSON.parse(require("node:fs").readFileSync(0, "utf8"));
const chat = H.AT8.p();
process.stdout.write(JSON.stringify(texts.map((t) => chat.given.counts(t))));
"""
    done = subprocess.run([node, "-e", runner, str(HARNESS)], input=json.dumps(texts), capture_output=True, text=True, timeout=120)
    assert done.returncode == 0, done.stderr[-2000:]
    return json.loads(done.stdout)


def test_one_reader_turns_every_way_a_count_is_said_into_digits():
    cases = {
        "a dozen and a half freezers": "18 freezers",
        "one and a half dozen": "18",
        "two dozen fridges": "24 fridges",
        "half a dozen cafés": "6 cafés",
        "a brace of delis": "2 delis",
        "a trio of food trucks": "3 food trucks",
        "a score of sandwich shops": "20 sandwich shops",
        "fridges x3 and freezers x2": "3 fridges and 2 freezers",
        "3x bakeries": "3 bakeries",
        "eleven fridges": "11 fridges",
        "a couple of fridges": "2 fridges",
        "a pair of fridges": "2 fridges",
    }
    got = _counts(list(cases))
    for (said, want), out in zip(cases.items(), got):
        assert out == want, (said, out)
    # Counts that can't be priced are marked, never read as a number.
    odd = _counts(["two and a half fridges", "a few fridges"])
    assert odd == ["halfcount41 fridges", "fewcount41 fridges"], odd


def test_the_three_tokenizers_share_the_one_reader_and_the_old_word_list_is_gone():
    assert "EST_NUM_WORDS" not in PILOT
    assert PILOT.count("function counts41(") == 1
    for fn in ("function estTokens(", "function plain33(", "function toks38("):
        body = PILOT.split(fn, 1)[1].split("\n  function ", 1)[0]
        assert "counts41(" in body, fn


def test_two_thousand_count_wordings_are_priced_as_quote_monthly_prices_them_or_handed_off():
    cases = fuzz41(n=2000)
    assert len(cases) == 2000
    right, hand, wrong = _grade(cases, _ask([{"at": c["at"], "turns": c["turns"]} for c in cases]))
    assert not wrong, wrong[:10]
    assert right >= 1950, (right, hand[:10])


def test_a_count_that_is_no_number_hands_off_naming_what_was_said():
    convs = [{"at": "p", "turns": [q]} for q in ("a café with a few fridges, price?", "a deli with several fridges, how much?",
                                                  "a café with a handful of fridges, price?", "a taqueria with two and a half fridges")]
    got = _ask(convs)
    for c, said in zip(convs, got):
        head = lead(said[-1]["text"])
        assert HANDOFF.search(head) and not FIG_HEAD.search(head), (c, head)
    assert "“a few” isn't a count" in got[0][-1]["text"]
    assert "“several” isn't a count" in got[1][-1]["text"]
    assert "“a handful” isn't a count" in got[2][-1]["text"]


# ---------------------------------------------------------------- 2. mixed trades

def test_two_and_three_clause_trades_are_priced_per_location():
    cases = mixed41(n=300)
    right, hand, wrong = _grade(cases, _ask([{"at": c["at"], "turns": c["turns"]} for c in cases]))
    assert not wrong, wrong[:10]
    assert right >= 290, (right, hand[:10])


def test_bolt_on_throw_in_or_add_a_trade_adds_a_location_of_that_trade():
    cases = chains41(n=150)
    right, hand, wrong = _grade(cases, _ask([{"at": c["at"], "turns": c["turns"]} for c in cases]))
    assert not wrong, wrong[:10]
    assert right >= 145, (right, hand[:10])


def test_the_clinic_with_a_cafe_downstairs_and_the_cafe_with_a_chemists_added():
    got = _ask([
        {"at": "p", "turns": ["my clinic has four fridges, and the café downstairs has 2"]},
        {"at": "p", "turns": ["a café with 4 fridges", "bolt on a chemist's with 11"]},
        {"at": "p", "turns": ["a café with 5 fridges", "throw in a pharmacy with 2"]},
    ])
    assert "$348 a month" in lead(got[0][-1]["text"]), got[0]
    assert "$363 a month" in lead(got[1][-1]["text"]), got[1]       # 3.63.0: $313, the chemist's priced as a café
    assert "$348 a month" in lead(got[2][-1]["text"]), got[2]


# ---------------------------------------------------------------- 3. the head noun first

def test_head_noun_combinations_get_the_head_nouns_price_or_none():
    cases = heads41(n=400)
    right, hand, wrong = _grade(cases, _ask([{"at": c["at"], "turns": c["turns"]} for c in cases]))
    assert not wrong, wrong[:10]
    assert right >= 380, (right, hand[:10])


def test_food_and_care_heads_lab_and_medical_signs_and_a_place_it_cannot_tell():
    flat = {"a museum café with 3 fridges": "$59 a month", "a hospital canteen with 4 fridges": "$149 a month",
            "a meal-prep kitchen with 6 fridges": "$149 a month", "a cooking school kitchen with 5 fridges": "$149 a month",
            "a care home kitchen with 4 fridges": "$149 a month", "a clinic with 3 fridges": "$199 a month",
            "a hospital pharmacy with 3 fridges": "$199 a month"}
    quotes = ["an IVF clinic with 3 freezers", "an embryology lab with 2 freezers", "a stem cell clinic with 2 freezers",
              "a clinic with 3 fridges for blood samples", "a nail bar with 2 fridges"]
    got = _ask([{"at": "p", "turns": [q]} for q in list(flat) + quotes])
    for (q, want), said in zip(flat.items(), got):
        assert want in lead(said[-1]["text"]), (q, said[-1]["text"][:200])
    for q, said in zip(quotes, got[len(flat):]):
        head = lead(said[-1]["text"])
        assert QUOTE.search(head) and not FIG_HEAD.search(head), (q, head)
    assert lead(got[len(flat)][-1]["text"]).startswith("**An IVF clinic is priced by quote")
    assert "Which kind of business is the nail bar?" in got[-1][-1]["text"]


def test_a_new_business_never_inherits_the_one_before():
    (said,) = _ask([{"at": "p", "turns": ["a poutine shop with 3 fridges", "pharmacy, 4 fridges, paid annually, with 5% GST"]}])
    assert "$59 a month" in lead(said[0]["text"]), said[0]
    assert "$2,089.50 a year" in lead(said[1]["text"]), said[1]


def test_a_german_article_is_not_part_of_the_business_name():
    (said,) = _ask([{"at": "g", "turns": ["Ein Naturkundemuseum mit 3 Gefrierschränken für Präparate, Preis?"]}])
    head = lead(said[0]["text"])
    # 3.65.0: the business is named with the casing the person wrote ("Naturkundemuseum"), not lower-cased.
    assert head.startswith("**A Naturkundemuseum is priced by quote"), head


# ---------------------------------------------------------------- 4. plain misses

def test_the_noodle_bar_chain_slang_and_positions():
    got = _ask([
        {"at": "p", "turns": ["running two noodle bars, five fridges in the first and seven in the second, monthly total?",
                              "and if the second one grows to fourteen units?", "ok, what if we settle the full twelve months in one go?",
                              "slap 7.5% sales tax on that yearly number"]},
        {"at": "p", "turns": ["2 restaurants with 4 fridges each", "in one go for 12 months?"]},
        {"at": "p", "turns": ["4 delis with 3 fridges each", "close one of them", "and if the remaining ones get 2 more each?"]},
        {"at": "p", "turns": ["4 delis with 3 fridges each", "2 more fridges at each"]},
        {"at": "p", "turns": ["4 cafés with 3 fridges each", "they each get 2 fewer"]},
    ])
    chain = [lead(x["text"]) for x in got[0]]
    for want, head in zip(["$298 a month", "$358 a month", "$3,580 a year", "$3,848.50 a year"], chain):
        assert want in head, (want, chain)
    assert "$2,980 a year" in lead(got[1][-1]["text"]), got[1][-1]
    # 3.63.0: "the remaining ones get 2 more each" added two locations ($670.50).
    assert "$447 a month" in lead(got[2][-1]["text"]) and "5, 5 and 5" in lead(got[2][-1]["text"]), got[2][-1]
    # 3.63.0: "2 more fridges at each" set every location to 2.
    assert "5, 5, 5 and 5" in lead(got[3][-1]["text"]), got[3][-1]
    assert "1, 1, 1 and 1" in lead(got[4][-1]["text"]), got[4][-1]


def test_the_german_chain_short_forms_and_mit_je():
    got = _ask([
        {"at": "g", "turns": ["Wir haben 3 Filialen mit je 5 Kühlschränken", "und mit zwei Filialen dazu", "noch eine Filiale",
                              "das ganze Jahr vorab zahlen", "mit 19 % MwSt. bitte"]},
        {"at": "g", "turns": ["Wir haben 5 Filialen mit je 4 Kühlgeräten, gibt es Rabatt?"]},
    ])
    chain = [lead(x["text"]) for x in got[0]]
    for want, head in zip(["$447 a month", "$670.50 a month", "$804.60 a month", "$8,046 a year", "$9,574.74 a year"], chain):
        assert want in head, (want, chain)
    assert "$670.50 a month" in lead(got[1][0]["text"]), got[1][0]


def test_another_currency_mid_chain_is_no_never_yes():
    got = _ask([{"at": "v", "turns": ["can I pay in Australian dollars?"]},
                {"at": "v", "turns": ["do you invoice in CAD for a Canadian café?"]},
                {"at": "p", "turns": ["3 restaurants with 4 fridges each", "in Canadian dollars?", "and with 5% GST?"]}])
    for said in got:
        for x in said:
            assert not re.match(r"\**Yes", x["text"]), x["text"][:200]
    assert got[0][0]["text"].startswith("**No: prices are in US dollars"), got[0][0]["text"][:200]
    assert "US dollars" in got[2][1]["text"], got[2][1]
    assert "$469.35 a month" in lead(got[2][2]["text"]), got[2][2]           # $447 plus 5%


def test_owner_synonyms_and_year_n_of_a_term_signed_today():
    qs = ["does our agreement roll over automatically?", "how long have we been customers?", "when did we join?",
          "what's the grand total we've paid so far?", "who is on call after Priya?", "year 3 if we signed for 3 years?",
          "and the second year on a 3-year term?", "what was the max on the walk-in yesterday?"]
    got = _ask([{"at": "o", "turns": [q]} for q in qs])
    texts = [said[-1]["text"] for said in got]
    assert "2027" in texts[0] and re.search(r"renew|carries on", texts[0]), texts[0][:200]
    assert "Nov 20, 2026" in texts[1] and "Nov 20, 2026" in texts[2], (texts[1][:200], texts[2][:200])
    assert "$447 in all" in texts[3], texts[3][:200]
    assert texts[4].startswith("**After Priya comes Ade**"), texts[4][:200]
    assert "$492.82 a month" in lead(texts[5]), texts[5][:200]                # $447 x 1.05^2
    assert "$469.35 a month" in lead(texts[6]), texts[6][:200]
    assert "°F" in lead(texts[7]), texts[7][:200]


# ---------------------------------------------------------------- 5. the looks

def test_retention_gdpr_and_close_account_answers_are_about_a_third_shorter_and_keep_the_facts():
    qs = ["how long do you keep my data?", "are you GDPR compliant?", "how do I close my account?", "what happens to my data when the trial ends?"]
    keep, gdpr, close, lapse = [said[-1]["text"] for said in _ask([{"at": "v", "turns": [q]} for q in qs])]
    # 3.63.0: 688, 863, 829 and 688 characters.
    assert len(keep) <= 500 and len(gdpr) <= 640 and len(close) <= 600 and len(lapse) <= 460, (len(keep), len(gdpr), len(close), len(lapse))
    assert "13 months" in keep and "30 days" in keep and "nothing is deleted" in keep and "Setup" in keep
    assert "doesn't mention GDPR" in gdpr and "Twilio" in gdpr and "Setup tab" in gdpr
    assert "Cancel my plan" in close and "Delete everything" in close and "Download everything" in close and "password" in close
    # The trial ending: what happens first, then how long things are kept; no cancelling line.
    assert lapse.startswith("**When the trial ends, nothing is deleted:**") and "14 more days" in lapse and "13 months" in lapse
    assert "If you cancel" not in lapse


def test_the_launcher_keeps_off_the_agreement_card_and_the_home_headline():
    assert '.concat(onConsole ? ["#find-contract", "#contract-body"] : [])' in PILOT
    assert '.concat(path === "/" ? [".hero-inner h1", ".hero-inner .lede", ".hero .lede"] : [])' in PILOT


def test_signup_at_320_keeps_the_header_gap_and_the_add_sensor_hint_has_room():
    css = (STATIC / "signup.css").read_text()
    assert ".wrap { padding: 0 16px; }" not in css
    m = re.search(r"@media \(max-width: 720px\) \{\s*\.wrap\.shell \{ padding-left: 34px; padding-right: 34px; \}", css)
    assert m, "sign-up's phone gutter"
    theme = (STATIC / "theme.css").read_text()
    assert "#add-vertical-price { margin: 0 0 16px; }" in theme


# ---------------------------------------------------------------- 6. the round's own pass

def test_the_rounds_own_pass_has_no_wrong_figure_and_no_plain_miss():
    assert len(OWN41) == 150
    convs = []
    for at, q, want, bad in OWN41:
        page = at.rstrip("+")
        if at.endswith("+") and convs and convs[-1]["at"] == page:
            convs[-1]["turns"].append(q)
            convs[-1]["rows"].append((q, want, bad))
        else:
            convs.append({"at": page, "turns": [q], "rows": [(q, want, bad)]})
    got = _ask([{"at": c["at"], "turns": c["turns"]} for c in convs])
    ok = re.compile(HAND + r"|built in either|priced by quote|Which kind of business")
    tally, bad_rows = {"C": 0, "HM": 0, "CW": 0, "P": 0}, []
    for c, said in zip(convs, got):
        for (q, want, bad), x in zip(c["rows"], said):
            text = x["text"]
            head = lead(text)
            if isinstance(want, tuple):
                fig = fig41(want[1], yearly=want[2], tax=want[3])
                g = "C" if fig in head else "HM" if ok.search(head) and not FIG_HEAD.search(head.split("What I understood")[0]) else "CW" if re.search(r"\$\d", head) else "P"
            else:
                if bad and re.search(bad, head if bad.startswith(("^", r"\*\*")) else text, re.S | re.M):
                    g = "CW"
                elif re.search(want, text, re.S | re.M):
                    g = "C"
                else:
                    g = "HM" if ok.search(head) else "P"
            tally[g] += 1
            if g in ("CW", "P"):
                bad_rows.append((g, q, head[:200]))
    assert not bad_rows, bad_rows
    assert tally["C"] >= 145, tally


def test_the_version_is_3_64_0():
    # 3.65.0 moved VERSION on; the 3.64.0 entry stays in the changelog.
    assert "## 3.64.0 — 2026-12-06" in (ROOT / "CHANGELOG.md").read_text(encoding="utf-8")
