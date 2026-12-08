"""No confident wrong answer from a word in the wrong place: counts on units, one building, fees, tax, terms (3.69.0).

Round 46 found seven confident wrong answers, each from one word read in the
wrong place:

- "seventeen-fridge brasserie" took the count as part of the place's name
  and priced one location with no count ($149; true $254).
- "5 fridges at a cafe and 5 at a deli, both in the same building" was
  priced as two locations: the words "in the same building" were dropped
  before the risky-word check as words of where a place is.
- "anything extra on top of the monthly, like installation?" re-priced the
  estimate before it.
- After a refused estimate, "stick 20 percent VAT on that" taxed the trial
  account's own 1-fridge bill; "ex VAT" in "the pub has 12 fridges, ex VAT"
  was read as a change to a tax.
- "chiller count is 6 at my deli, price pls" was read as a temperature.
- "I want my kitchen manager Tom to get the alerts" got a unit's status.
- German lock-in and renewal questions got the yearly price.

Each is fixed by a rule for its class of wording, not for the message. This
file holds tests for each, seeded fuzz families for each class (run on 3.68.0
they find the wrong answers given in the comments), and tests for the
round's smaller fixes.
"""

import random
from pathlib import Path

from tests.test_round33_estimate_chains import money, run_convs
from tests.test_round42_strict_price_grammar import P, R, RUNNER, lead_figures, ways
from tests import test_round44_location_counts_kinds_and_turns as r44

ROOT = Path(__file__).resolve().parent.parent


def _check(rows):
    r44._check(rows)


def _ask(rows):
    return run_convs(RUNNER, [{"at": at, "turns": t} for at, t in rows])


def _head(said):
    return said["text"].split("\n\n")[0]


# ---------------------------------------------------------------- 1. a count glued to a unit before a place

WORDS = {2: "two", 3: "three", 4: "four", 5: "five", 6: "six", 7: "seven", 8: "eight", 9: "nine", 10: "ten", 11: "eleven",
         12: "twelve", 13: "thirteen", 14: "fourteen", 15: "fifteen", 16: "sixteen", 17: "seventeen", 18: "eighteen",
         19: "nineteen", 20: "twenty", 21: "twenty-one", 22: "twenty-two", 25: "twenty-five"}
FOODS = [("brasserie", "brasseries"), ("restaurant", "restaurants"), ("cafe", "cafes"), ("bakery", "bakeries"), ("deli", "delis"),
         ("pub", "pubs"), ("bistro", "bistros"), ("diner", "diners"), ("hotel kitchen", "hotel kitchens"), ("pizzeria", "pizzerias")]
UNITS1 = ["fridge", "freezer", "unit", "cooler", "chiller"]


def hyphen_cases(seed=4646, n=150):
    """[(page, turns, acceptable figures, family)]: a count joined to its unit by a hyphen, in every position."""
    rnd = random.Random(seed)
    out = []
    for _ in range(n):
        k = rnd.choice(sorted(WORDS))
        num = WORDS[k] if rnd.random() < 0.5 else str(k)
        unit = rnd.choice(UNITS1)
        (one, many), kind = (rnd.choice(FOODS), R) if rnd.random() < 0.85 else (("pharmacy", "pharmacies"), P)
        art = "an" if one[0] in "aeiou" else "a"
        form = rnd.randrange(6)
        if form == 0:
            turns, sites = [f"{num}-{unit} {one}, monthly?"], [(kind, k)]
        elif form == 1:
            turns, sites = [f"how much for our {num}-{unit} {one}"], [(kind, k)]
        elif form == 2:
            turns, sites = [f"price for {art} {num}-{unit} {one} please"], [(kind, k)]
        elif form == 3:
            turns, sites = [f"{one}, {num}-{unit}, what's the price?"], [(kind, k)]
        elif form == 4:
            m = rnd.choice([2, 3])
            turns, sites = [f"{WORDS[m]} {num}-{unit} {many}, how much"], [(kind, k)] * m
        else:
            turns, sites = ["how much for a cafe with 2 fridges", f"and {art} {num}-{unit} {one}?"], [(R, 2), (kind, k)]
            out.append((rnd.choice("vp"), turns, ways(sites) | ways([(kind, k)]), "hyphen-chain"))
            continue
        out.append((rnd.choice("vph"), turns, ways(sites), f"hyphen-{form}"))
    return out


def test_a_count_on_a_unit_before_a_place_is_the_count():
    _check([
        ("v", ["seventeen-fridge brasserie, monthly?"], {0: ({254.0}, None)}),
        ("v", ["12-fridge restaurant, price?"], {0: ({179.0}, None)}),
        ("v", ["two 5-fridge cafes, how much"], {0: ({298.0}, None)}),
        ("v", ["twenty-two-fridge hotel kitchen, what's the price"], {0: ({329.0}, None)}),
        ("v", ["brasserie, seventeen-fridge, monthly?"], {0: ({254.0}, None)}),
        ("v", ["a 12-fridge pharmacy, how much"], {0: ({229.0}, None)}),
        ("v", ["price for a 12 fridge restaurant"], {0: ({179.0}, None)}),
        # A door count is not a unit count, a hyphen on a group says no place, and no count is a place's name.
        ("v", ["a 3-door fridge at my cafe, price?"], {0: ({59.0}, None)}),
        ("v", ["a 10-unit chain, how much"], {0: (None, None)}),
        ("v", ["a 12-fridge setup, price?"], {0: (None, None)}),
        ("v", ["price for a butcher shop with 2 cold rooms and 3 display counters"], {0: ({149.0}, None)}),
    ])


def test_hyphen_fuzz_every_figure_is_the_count_said():
    cases = hyphen_cases()
    got = _ask([(at, t) for at, t, _, _ in cases])
    wrong, priced = [], 0
    for (at, t, ok, fam), said in zip(cases, got):
        figs = lead_figures(said[-1]["text"])
        if figs:
            priced += 1
            if not figs <= ok:
                wrong.append(f"{at} [{fam}] {t!r} -> {sorted(figs)}, want {sorted(money(v) for v in ok)}: {said[-1]['text'][:140]!r}")
    # On 3.68.0 these 150 gave 31 wrong figures and 109 with no figure (the count read as part of the place's name).
    assert wrong == [], f"{len(wrong)} wrong:\n" + "\n".join(wrong[:30])
    assert priced >= 140, priced


# ---------------------------------------------------------------- 2. one building, two places

SAME = ["both in the same building", "same building", "under one roof", "on the same site", "at the same address",
        "in the same premises", "they share a building", "all under the same roof", "in one building"]
SAME_DE = ["im selben Gebäude", "im gleichen Haus", "unter einem Dach", "an derselben Adresse"]


def same_cases(seed=4647, n=60):
    rnd = random.Random(seed)
    out = []
    for _ in range(n):
        (a, _), (b, _) = rnd.sample(FOODS[:8], 2)
        x, y = rnd.randint(1, 9), rnd.randint(1, 9)
        if rnd.random() < 0.2:
            msg = f"Ein Café mit {x} Kühlschränken und eine Bäckerei mit {y}, {rnd.choice(SAME_DE)}, was kostet das?"
        else:
            msg = rnd.choice([f"how much for {x} fridges at a {a} and {y} at a {b}, {rnd.choice(SAME)}",
                              f"a {a} with {x} fridges and a {b} with {y}, {rnd.choice(SAME)}, price?",
                              f"{x} fridges in our {a} and {y} in the {b} next to it, {rnd.choice(SAME)}. cost?"])
        out.append((rnd.choice("vpo"), [msg], x + y))
    return out


def test_places_in_one_building_ask_one_location_or_two():
    rows = same_cases()
    got = _ask([(at, t) for at, t, _ in rows])
    bad = []
    for (at, t, total), said in zip(rows, got):
        a = said[-1]["text"]
        if lead_figures(a) or not _head(said[-1]).startswith("**Is that one location or two?**"):
            bad.append(f"{at} {t!r}: {a[:160]!r}")
        elif f"calc={total}#" not in a:
            bad.append(f"{at} {t!r}: no calculator filled in as one location with {total}: {a[:200]!r}")
    # On 3.68.0 none of these 60 asked: 4 were priced, the rest refused or misread.
    assert bad == [], "\n".join(bad[:30])


def test_one_place_in_a_shared_building_is_priced():
    _check([
        ("v", ["one restaurant with 8 fridges in a shared building, price?"], {0: ({149.0}, None)}),
        ("v", ["restaurant or pharmacy rate, which is cheaper for one site with 8 fridges"], {0: ({149.0, 199.0}, None)}),
        ("v", ["how much for 5 fridges at a cafe and 5 at a deli"], {0: ({298.0}, None)}),
    ])


# ---------------------------------------------------------------- 3. fees asked after an estimate

FEES = ["anything extra on top of the monthly, like installation?", "is there a setup fee?", "any installation charges?",
        "are there hidden fees?", "what about one-off costs?", "do you charge for setup?", "is installation included?",
        "any extra costs on top?", "what does installation cost?", "are there other costs?", "gibt es eine Einrichtungsgebühr?",
        "fallen zusätzliche Kosten an?", "gibt es versteckte Kosten?", "any activation fee?", "is there a one-time fee?"]
STARTS = ["how much for a restaurant with 12 fridges", "3 cafes with 4 fridges each, price?", "a pharmacy with 6 fridges",
          "what's it cost for 2 bakeries with 5 fridges each, paid yearly"]


def test_fees_after_an_estimate_get_the_fees_answer():
    rows = [(at, [s, f]) for s in STARTS for f in FEES for at in ("v",)] + [("o", [f]) for f in FEES[:5]] + [("u", ["what will I owe once it ends", f]) for f in FEES[:5]]
    got = _ask(rows)
    bad = [f"{at} {t!r}: [{s[-1]['topic']}] {s[-1]['text'][:140]!r}" for (at, t), s in zip(rows, got)
           if s[-1]["topic"] != "fees" or "no setup" not in _head(s[-1]).lower()]
    # On 3.68.0, 10 of these 70 re-priced the estimate before them or answered another question.
    assert bad == [], "\n".join(bad[:30])


def test_a_count_with_extra_is_still_an_estimate():
    _check([
        ("o", ["add 3 more fridges at Harbourside, new price?", "and 5 more on top of that at Harbourside"], {1: ({522.0}, None)}),
        ("v", ["what extra do I get on enterprise vs growth"], {0: ("any", "**Growth and Enterprise are the same rate card")}),
    ])


# ---------------------------------------------------------------- 4. tax, a year or a currency after a refusal

def test_ex_vat_is_a_filler_and_tax_is_on_the_last_estimate_only():
    _check([
        ("u", ["the pub has 12 fridges, ex VAT what's the price"], {0: ({179.0}, None)}),
        ("u", ["the pub has 12 fridges, ex VAT what's the price", "stick 20 percent VAT on that"], {1: ({179.0, 214.8}, None)}),
        ("v", ["Hotel-Restaurant mit 12 Kühlschränken, ohne MwSt?"], {0: ({179.0}, None)}),
        ("v", ["price for a restaurant with 9 fridges excl. VAT"], {0: ({149.0}, None)}),
        ("v", ["3 cafes with 2 fridges each, zzgl. MwSt"], {0: ({447.0}, None)}),
        # A question about tax itself keeps its words.
        ("v", ["are your prices ex VAT?"], {0: ("any", "**Prices are before any tax**")}),
        # After a refusal, or with no estimate in the chat: asked, never the account's own bill.
        ("u", ["a gizmo with 4 fridges", "stick 20 percent VAT on that"], {1: (None, "**Which estimate should I add the 20% tax to?**")}),
        ("u", ["plus 7% tax"], {0: (None, "**Which estimate should I add the 7% tax to?**")}),
        ("o", ["yearly plus 7% tax"], {0: (None, "**Which estimate should I add the 7% tax to?**")}),
        ("t", ["a gizmo with 4 fridges", "add 20% VAT to that"], {1: (None, "**Which estimate should I add the 20% tax to?**")}),
        # The account's own bill when it is named, or when it was the answer just given.
        ("o", ["our bill yearly plus 7% tax"], {0: ({4470.0, 4782.9}, None)}),
        ("u", ["what will I owe once it ends", "how much is that with VAT at 20%", "and paying for the year up front?"],
         {1: ({59.0, 70.8}, None), 2: ({590.0, 708.0, 70.8}, None)}),
        ("o", ["how much is our next invoice", "and what's that per year?", "add 21% VAT to that"], {2: ({4470.0, 5408.7, 540.87}, None)}),
    ])


def after_refusal_cases():
    refused = ["a gizmo with 4 fridges", "how much for between 2 and 14 fridges at my cafe then", "a cafe with not 4 fridges"]
    follows = ["stick 20 percent VAT on that", "plus 7% tax", "add 19% VAT", "with VAT at 20%", "and yearly?", "what's that per year",
               "in pounds?", "and in euros?", "zuzüglich 19 Prozent", "plus 8.875% sales tax", "and paid annually with VAT at 20%"]
    return [(at, [r, f]) for at in ("u", "o", "t", "v") for r in refused for f in follows]


def test_tax_year_and_currency_after_a_refusal_never_price_the_account():
    rows = after_refusal_cases()
    got = _ask(rows)
    # The price list itself (in US dollars, or 12 months for the price of 10) may be given; an estimate's figure, or the
    # account's own bill, never.
    lists = ("**No: prices are in US dollars**", "**Pay yearly and you get 12 months for the price of 10")
    bad = [f"{at} {t!r}: {s[-1]['text'][:160]!r}" for (at, t), s in zip(rows, got)
           if lead_figures(s[-1]["text"]) and not _head(s[-1]).startswith(lists)]
    # On 3.68.0, 35 of these 132 put a figure on the account's own bill or on a plan.
    assert bad == [], "\n".join(bad[:30])


# ---------------------------------------------------------------- 5. a count is not a temperature

def count_cases(seed=4648, n=60):
    rnd = random.Random(seed)
    out = []
    for _ in range(n):
        unit = rnd.choice(["chiller", "fridge", "freezer", "unit", "cooler"])
        place, _ = rnd.choice(FOODS[:8])
        k = rnd.randint(2, 9)
        msg = rnd.choice([f"{unit} count is {k} at my {place}, price pls", f"{unit} number is {k} at our {place}, what's the cost",
                          f"my {place}'s {unit} count is {k}, how much", f"total {unit}s is {k} at the {place}, price?",
                          f"the {unit} tally is {k} at my {place}, monthly price?"])
        out.append((rnd.choice("vo"), [msg], ways([(R, k)])))
    return out


def test_a_count_is_never_read_as_a_temperature():
    rows = count_cases()
    got = _ask([(at, t) for at, t, _ in rows])
    bad = []
    for (at, t, ok), said in zip(rows, got):
        a = said[-1]
        figs = lead_figures(a["text"])
        if a["topic"] == "reading" or "°" in _head(a) or (figs and not figs <= ok):
            bad.append(f"{at} {t!r}: [{a['topic']}] {a['text'][:140]!r}")
    # On 3.68.0, 34 of these 60 were answered as a temperature reading or priced wrong.
    assert bad == [], "\n".join(bad[:30])
    _check([
        ("v", ["is 6 degrees ok for a fridge"], {0: (None, None)}),
        ("v", ["my fridge reads 9°C, is that bad?"], {0: (None, None)}),
    ])
    got = _ask([("v", ["is 6 degrees ok for a fridge"]), ("v", ["my fridge reads 9°C, is that bad?"])])
    assert [s[-1]["topic"] for s in got] == ["reading", "reading"], [(s[-1]["topic"], s[-1]["text"][:80]) for s in got]


# ---------------------------------------------------------------- 6. someone else getting the alerts

TEAM = ["I want my kitchen manager {n} to get the alerts, how", "how do I get {n} the texts", "can {n} get the alerts too",
        "I'd like {n} to receive the alerts as well", "add {n} to the alert list", "send the alerts to {n} as well",
        "{n} soll auch die SMS bekommen", "kann {n} auch die Alarme bekommen?", "let {n} get the alarms",
        "should {n} also get the calls?"]


def test_someone_else_getting_the_alerts_is_the_team_answer():
    rows = [(at, [w.format(n=n)]) for w in TEAM for n in ("Tom", "Ana", "Priya") for at in ("v", "o", "u")]
    got = _ask(rows)
    bad = [f"{at} {t!r}: [{s[-1]['topic']}] {s[-1]['text'][:120]!r}" for (at, t), s in zip(rows, got) if s[-1]["topic"] != "team"]
    # On 3.68.0, 63 of these 90 got a unit's status or another answer.
    assert bad == [], "\n".join(bad[:30])
    # A unit getting alerts, a number abroad or a plan's calls keep their own answers.
    got = _ask([("o", ["does the walk-in freezer get alerts"]), ("v", ["my chef lives in spain can he get the texts"]),
                ("u", ["can I get phone calls on the trial"])])
    assert [s[-1]["topic"] for s in got][1:] != ["team", "team"], [s[-1]["topic"] for s in got]
    assert got[0][-1]["topic"] != "team" and got[2][-1]["topic"] != "team", [s[-1]["topic"] for s in got]


# ---------------------------------------------------------------- 7. terms before the yearly price

TERMS = [("Hänge ich nach dem Abschluss ein Jahr fest?", "No lock-in"),
         ("Bin ich beim Jahresabo ein Jahr gebunden?", "No lock-in"),
         ("Verlängert sich das Jahresabo automatisch?", "renews by itself"),
         ("Verlängert sich der Vertrag automatisch?", "carries on by itself"),
         ("Bekomme ich Geld zurück, wenn ich mitten im Jahr kündige?", "not refunded"),
         ("Kann ich das Jahresabo vorzeitig kündigen?", "cancel any time"),
         ("Kann ich nach einem Jahr auf monatlich wechseln?", "Switch to monthly at renewal"),
         ("does it auto-renew if I pay annually", "renews by itself"),
         ("can I swap to monthly after going yearly", "Switch to monthly at renewal"),
         ("what if I want to stop after one month on yearly billing", "cancel any time"),
         ("can I get a refund if I paid the year up front and leave in month 3", "not refunded"),
         ("what's the notice period if I want to leave a yearly plan", "No notice period"),
         ("will the yearly plan renew by itself?", "renews by itself")]


def test_lock_in_renewal_refund_and_switch_get_the_terms():
    rows = [(at, [q]) for q, _ in TERMS for at in ("v", "u")]
    got = _ask(rows)
    want = {q: w for q, w in TERMS}
    bad = [f"{at} {t!r}: [{s[-1]['topic']}] {s[-1]['text'][:160]!r}" for (at, t), s in zip(rows, got)
           if s[-1]["topic"] != "cancel" or want[t[0]].lower() not in _head(s[-1]).lower() or lead_figures(s[-1]["text"])]
    assert bad == [], "\n".join(bad)
    # A renewal date asked keeps its dated answer.
    _check([("v", ["signed a yearly plan on 15 March 2027, when's renewal?"], {0: (None, "**Starting on Monday, March 15, 2027")})])


def test_german_trial_cap_and_bank_details():
    _check([
        ("g", ["Gibt es während des Tests eine Obergrenze für Fühler?"], {0: (None, "**The free trial lasts 14 days for up to 5 sensors.**")}),
        ("u", ["do you need my bank details before the trial finishes"], {0: (None, "**No: the free trial takes no card and no bank details.**")}),
        ("u", ["Brauchen Sie meine Bankdaten?"], {0: (None, "**The free trial takes no card and no bank details.**")}),
    ])


# ---------------------------------------------------------------- should-fix: follow-ups and plain wordings

def test_follow_ups_in_other_words():
    _check([
        ("v", ["Was kostet ein Café mit 4 Kühlschränken?", "nein, 6 statt 4", "zuzüglich 19 Prozent"], {1: ({149.0}, None), 2: ({149.0, 177.31}, None)}),
        ("v", ["Was kostet ein Café mit 4 Kühlschränken?", "im Voraus?", "plus 19 Prozent"], {1: ({149.0, 1490.0}, None), 2: ({1490.0, 1773.1, 177.31}, None)}),
        ("v", ["Restaurant mit 10 Kühlschränken, was kostet das?", "doch lieber 13", "und das Ganze jährlich"], {1: ({194.0}, None), 2: ({194.0, 1940.0}, None)}),
        # On a trial's console too, and a year said in German stays for the tax after it.
        ("g", ["Restaurant mit 10 Kühlschränken, was kostet das?", "doch lieber 13", "und wenn ich das ganze Jahr im Voraus zahle?", "plus 19 Prozent"],
         {1: ({194.0}, None), 2: ({194.0, 1940.0}, None), 3: ({1940.0, 2308.6, 230.86}, "**$1,940 a year plus 19% tax is $2,308.60 a year**")}),
        ("v", ["how much for a cafe with 6 fridges", "same deal, but yearly"], {1: ({149.0, 1490.0}, None)}),
        ("v", ["how much for a cafe with 6 fridges", "same thing but billed once a year"], {1: ({149.0, 1490.0}, None)}),
        ("v", ["price for a restaurant with 4 fridges", "4 is wrong, it's 2"], {1: ({59.0}, None)}),
        ("p", ["pharmacy with 10 fridges, how much", "oops, I meant 13", "hmm, 13 isn't right either, 11"], {2: ({214.0}, None)}),
        ("v", ["price for a cafe with 4 fridges", "plus 19%"], {1: ({149.0, 177.31}, None)}),
        # A bare number after an estimate is asked about, with the calculator filled in.
        ("v", ["price for a restaurant with 12 fridges", "13"], {1: (None, "**Is that 13 fridges or freezers at the restaurant?**")}),
        ("v", ["price for a restaurant with 12 fridges", "13", "make it 13"], {2: ({194.0}, None)}),
        # A percentage of something else is no tax.
        ("v", ["do you offer 10% off for charities?"], {0: (None, None)}),
    ])
    got = _ask([("v", ["price for a restaurant with 12 fridges", "13"])])
    assert "/pricing?calc=13#calc-title" in got[0][-1]["text"], got[0][-1]["text"]


def test_plain_wordings():
    _check([
        ("v", ["taco trailer with 2 fridges, cost?"], {0: ({59.0}, None)}),
        ("v", ["kebab caff with 5 fridges, price?"], {0: ({149.0}, None)}),
        ("v", ["poke house with 4 fridges, price?"], {0: ({149.0}, None)}),
        ("v", ["Dönerbude mit 3 Kühlschränken, was kostet das?"], {0: ({59.0}, None)}),
        ("v", ["Saftbar mit 4 Kühlschränken, Preis?"], {0: ({149.0}, None)}),
        ("v", ["Bierstube mit 6 Kühlschränken, Preis?"], {0: ({149.0}, None)}),
        ("v", ["Bioladen mit 5 Kühlschränken, was kostet das?"], {0: ({149.0}, None)}),
        ("v", ["Was kostet es für unseren Hofladen mit 2 Kühlschränken?"], {0: ({59.0}, None)}),
        ("v", ["the deli and its 4 fridges, price?"], {0: ({149.0}, None)}),
        ("v", ["what's the price for a pizza place whose 6 fridges are all brand new"], {0: ({149.0}, None)}),
        ("v", ["Was kostet der Spaß für ein Café mit 4 Kühlschränken?"], {0: ({149.0}, None)}),
        ("v", ["Jahrespreis für ein Café mit 4 Kühlschränken?"], {0: ({1490.0}, None)}),
        ("v", ["price for a farm shop cafe with 9 chillers"], {0: ({149.0}, None)}),
        ("v", ["corner grocery with 14 cases what's the monthly"], {0: ({209.0}, None)}),
        ("v", ["cafe on 5th avenue, 2 fridges, price?"], {0: ({59.0}, None)}),
        ("v", ["a bakery with fridges: 4"], {0: ({149.0}, None)}),
        # A number that names a place counts nothing ("Bar 12" is one bar; 3.68.0 priced it as a 2nd location of 12).
        ("v", ["3 fridges at Bar 12 on Main Street, price?"], {0: ({59.0}, None)}),
        ("v", ["2 fridges at Cafe 21, cost?"], {0: ({59.0}, None)}),
        ("v", ["3 fridges at Cafe 1 and 4 at Cafe 2, price"], {0: ({298.0}, None)}),
        ("v", ["price for 12 fridges at my bar"], {0: ({179.0}, None)}),
        # Still refused: a risky or unplaceable word.
        ("v", ["vape trailer with 2 fridges, cost?"], {0: (None, None)}),
        ("v", ["Waffenladen mit 3 Kühlschränken, Preis?"], {0: (None, None)}),
        ("v", ["a trailer with 2 fridges, cost?"], {0: (None, None)}),
    ])


def test_owner_questions_from_the_page():
    _check([
        ("o", ["which fridge is out of range"], {0: (None, "This one needs you: **Commissary / Prep fridge, bakery**")}),
        ("o", ["any unit outside its range?"], {0: (None, "This one needs you")}),
        ("o", ["what was the slowest response to an alert"], {0: (None, "**The slowest answer in the last 7 days: 7 minutes")}),
        ("o", ["total count of temperature readings stored so far"], {0: (None, "**40,320 readings logged in the last 7 days**")}),
        ("o", ["for how many months do you hang on to our readings"], {0: (None, "**Readings: 13 months.**")}),
        ("o", ["we're closing Old Mill, what does the bill drop to"], {0: ({298.0}, None)}),
        ("o", ["if we switched to yearly plus 7% tax how much is the year"], {0: ({4470.0, 4782.9}, None)}),
        ("o", ["the alert says too cold, what do I do"], {0: (None, None)}),
    ])
    got = _ask([("o", ["the alert says too cold, what do I do"])])
    assert got[0][-1]["topic"] != "status", got[0][-1]["topic"]


def test_the_version_is_3_69_0():
    # 3.70.0 moved VERSION on; the 3.69.0 entry stays in the changelog.
    assert "## 3.69.0 — 2026-12-07" in (ROOT / "CHANGELOG.md").read_text(encoding="utf-8")
