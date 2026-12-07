"""Wider templates, never leniency (3.66.0).

Round 43 found three confident wrong figures (a known trade said second
swallowed the first, a German noun Pilot could not read was priced
anyway, a yearly Starter with VAT taxed by the month) and a quarter of
plain food-business price questions refused: "a vegan, gluten-free café",
"a 24-hour drive-thru", "a crêpe stand", "the café in our bookshop",
"knock one café off", "noch zwei Geräte mehr". Pilot now reads those
forms (modifiers before a food head, the head noun deciding, a place
inside a host as one location, accents, more follow-ups and German
wordings) and still prices nothing it does not fully read. Every figure
carries its reading or is the rate card or the account's own bill.

This file holds a seeded fuzz of over three thousand messages in the new
forms (each answer exactly pricing.quote_monthly, with its tax or year,
or no figure at all), a walk of every answer path for its reading, and
the round's other fixes.
"""

import random
import re
from pathlib import Path

import pricing
from tests.test_round33_estimate_chains import money, run_convs
from tests.test_round42_strict_price_grammar import RUNNER, lead_figures, ways

ROOT = Path(__file__).resolve().parent.parent
PILOT = (ROOT / "static" / "pilot-kryozyn.js").read_text()

R, P = "restaurant", "pharmacy"
EXACT, NONE = "exact", "none"
PAGES = ["v", "p", "h", "t", "g"]
WORD = {1: "one", 2: "two", 3: "three", 4: "four", 5: "five", 6: "six", 7: "seven", 8: "eight", 9: "nine", 10: "ten"}
DE_WORD = {1: "eins", 2: "zwei", 3: "drei"}

# The forms round 43 found refused: food heads the head noun decides, with words before them.
HEADS = [("cafe", "cafes"), ("café", "cafés"), ("buffet", "buffets"), ("drive-thru", "drive-thrus"), ("crêpe stand", "crêpe stands"),
         ("kiosk", "kiosks"), ("chippy", "chippies"), ("coffee van", "coffee vans"), ("food truck", "food trucks"),
         ("tearoom", "tearooms"), ("noodle bar", "noodle bars"), ("patisserie", "patisseries"), ("crêperie", "crêperies"),
         ("sandwich shop", "sandwich shops"), ("bakery", "bakeries"), ("deli", "delis")]
MODS = ["vegan", "gluten-free", "family-run", "24-hour", "pop-up", "halal", "kosher", "busy", "mobile", "little", "vegan, gluten-free"]
HOSTS = ["bookshop", "museum", "garden centre", "department store", "train station", "leisure centre", "shopping centre", "art gallery"]
INNER = [("cafe", R), ("café", R), ("deli counter", R), ("coffee bar", R), ("bakery counter", R)]


def fuzz_cases(seed=4343):
    """[(page, turns, [(kind of check, acceptable figures) for each turn], family)]: seeded, the same every run."""
    rnd = random.Random(seed)
    cases = []

    def add(turns, checks, family, page=None):
        cases.append((page or rnd.choice(PAGES), turns, checks, family))

    for _ in range(170):
        # A food head with words before it: the head decides.
        (s, pl), mod, n = rnd.choice(HEADS), rnd.choice(MODS), rnd.randint(1, 14)
        art = "an" if mod[0] in "aeiou" else "a"
        add([rnd.choice([f"{art} {mod} {s} with {n} fridges, how much?", f"price for {art} {mod} {s} with {n} fridges",
                         f"{n} fridges at {art} {mod} {s}, monthly?"])], [(EXACT, ways([(R, n)]))], "head")
        k = rnd.randint(2, 6)
        add([f"{k} {mod} {pl} with {n} fridges each, what's the price?"], [(EXACT, ways([(R, n)] * k))], "head")
        # A place inside a host is one location; the host prices nothing.
        (inner, kind), host = rnd.choice(INNER), rnd.choice(HOSTS)
        add([rnd.choice([f"a {inner} in a {host} with {n} fridges, cost?", f"the {inner} inside our {host} has {n} fridges, price?",
                         f"a {inner} at the {host}, {n} fridges, monthly?"])], [(NONE, ways([(kind, n)]))], "host")

    for _ in range(160):
        s, pl = rnd.choice(HEADS)
        a, b, k, n = rnd.randint(1, 6), rnd.randint(1, 6), rnd.randint(2, 5), rnd.randint(1, 12)
        # A list of kinds after the unit word, a breakdown that adds up, "each of our N has M".
        add([f"a {s} with fridges: {a} upright, {b} under counter"], [(EXACT, ways([(R, a + b)]))], "list")
        add([f"{a + b} fridges ({a} upright, {b} under-counter) at a {s}, monthly?"], [(EXACT, ways([(R, a + b)]))], "list")
        add([f"each of our {k} {pl} has {WORD.get(n, n)} fridges, what do we pay?"], [(EXACT, ways([(R, n)] * k))], "list")
        add([f"each of our {k} {pl} has a pair of fridges, what do we pay?"], [(EXACT, ways([(R, 2)] * k))], "list")
        # "N or M": priced only where both come to the same figure.
        lo = rnd.randint(4, 8)
        add([rnd.choice([f"{WORD[lo]}, or maybe {WORD[lo + 1]}, fridges at a {s}", f"a {s} with {lo} or {lo + 1} fridges"])],
            [(NONE, ways([(R, lo)]))], "range")
        add([f"a {s} with {rnd.randint(1, 3)} or {rnd.randint(11, 14)} fridges, monthly?"], [(NONE, set())], "range")

    for _ in range(200):
        # Follow-ups on this chat's estimate: each change worked out, or no figure.
        s, pl = rnd.choice(HEADS[:4] + HEADS[-3:])
        k, n, d = rnd.randint(3, 6), rnd.randint(3, 9), rnd.randint(1, 2)
        start = [(R, n)] * k
        edits = [
            (f"knock one {s} off", [(R, n)] * (k - 1)),
            ("lose one", [(R, n)] * (k - 1)),
            ("close two", [(R, n)] * (k - 2)),
            (f"take {d} fridges off each", [(R, n - d)] * k),
            (f"add {d} fridges and a freezer to each", [(R, n + d + 1)] * k),
            (f"add {d} fridges and {d} freezers to each", [(R, n + 2 * d)] * k),
            (f"what about {k + d} {pl}?", [(R, n)] * (k + d)),
            (f"and {d} more at each?", [(R, n + d)] * k),
        ]
        said, after = rnd.choice(edits)
        tax = rnd.choice([None, 20, 19, 23])
        third = rnd.choice(["and paid yearly?", f"plus {tax}% VAT?" if tax else "what's that a year?"])
        add([f"{k} {pl} with {n} fridges each, how much?", said, third],
            [(EXACT, ways(start)), (NONE, ways(after)), (NONE, ways(after, tax if "VAT" in third else None))], "edit")
        # One location: "another fridge and a freezer", "two more fridges and a freezer".
        m = rnd.randint(1, 6)
        one = [("another fridge and a freezer", m + 2), (f"add {WORD[d]} more fridges and a freezer", m + d + 1),
               ("and another freezer", m + 1)]
        said, total = rnd.choice(one)
        add([f"a {s} with {m} fridges", said], [(EXACT, ways([(R, m)])), (NONE, ways([(R, total)]))], "edit")

    de_heads = [("Imbissbude", "Imbissbuden"), ("Kiosk", "Kiosks"), ("Café", "Cafés"), ("Bäckerei", "Bäckereien"), ("Konditorei", "Konditoreien")]
    for _ in range(150):
        (s, pl), n, k, d = rnd.choice(de_heads), rnd.randint(1, 9), rnd.randint(3, 6), rnd.randint(1, 3)
        art = "Eine" if s in ("Imbissbude", "Bäckerei", "Konditorei") else "Ein"
        add([f"{art} {s} mit {n} Kühlschränken, was kostet das?", f"Noch {'ein Gerät' if d == 1 else f'{d} Geräte'} mehr?"],
            [(NONE, ways([(R, n)])), (NONE, ways([(R, n + d)]))], "german", page=rnd.choice(["g", "v"]))
        c = rnd.randint(1, 2)
        add([f"Wir haben {k} {pl} mit je {n} Kühlschränken", f"Und {DE_WORD[c]} davon schließen wir"],
            [(NONE, ways([(R, n)] * k)), (NONE, ways([(R, n)] * (k - c)))], "german", page=rnd.choice(["g", "v"]))
    return cases


def test_widened_fuzz_every_figure_is_the_rate_card_or_none():
    cases = fuzz_cases()
    turns = sum(len(t) for _, t, _, _ in cases)
    assert turns >= 3000, turns
    got = run_convs(RUNNER, [{"at": at, "turns": t} for at, t, _, _ in cases], timeout=1500)
    wrong, priced, asked, unread = [], {}, {}, []
    for (at, t, checks, family), said in zip(cases, got):
        for words, (how, ok), answer in zip(t, checks, said):
            asked[family] = asked.get(family, 0) + 1
            figs = lead_figures(answer["text"])
            if not figs:
                continue
            priced[family] = priced.get(family, 0) + 1
            if not figs <= {round(v, 2) for v in ok}:
                wrong.append(f"{at} [{family}] {words!r} (after {t[:t.index(words)]}) -> {sorted(figs)}, want one of "
                             f"{sorted(money(v) for v in ok)} or none: {answer['text'][:160]}")
            elif not answer["read"] and answer["topic"] in ("quote", "extraunit"):
                unread.append(f"{at} {words!r}: {answer['text'][:100]}")
    assert wrong == [], f"{len(wrong)} wrong of {turns}:\n" + "\n".join(wrong[:40])
    assert unread == [], "\n".join(unread[:20])
    # The widened forms are priced, not refused. At 3.66.0 (turns priced of asked): head 340 of 340, host 162 of 170
    # (the rest on the German trial's console, where "inside our ..." may be its own location, asked which), list 640 of
    # 640, range 160 of 320 (the half whose two counts price alike; the other half no figure), edit 990 of
    # 1000, german 600 of 600.
    floors = {"head": 330, "host": 155, "list": 620, "range": 150, "edit": 960, "german": 580}
    short = {f: (priced.get(f, 0), asked.get(f, 0)) for f, low in floors.items() if priced.get(f, 0) < low}
    assert short == {}, (short, priced, asked)


# ---------------------------------------------------------------- the round's own messages

def _ask(convs):
    return run_convs(RUNNER, [{"at": at, "turns": t} for at, t in convs])


def head(said):
    return said["text"].split("\n\n")[0]


def test_two_trades_said_together_are_two_locations():
    # 3.65.0: "a tearoom and a farm shop, 3 fridges each" was "1 farm shop × 3 fridges", $59 (the tearoom dropped).
    got = _ask([("v", ["a tearoom and a farm shop, 3 fridges each"]), ("v", ["a bakery and a pharmacy with 4 fridges each, price?"]),
                ("p", ["a sandwich shop with 9 fridges and a chemist with 6 fridges"])])
    # Counting the places: a shop said with its trade is a place, not the count of the places after it.
    assert got[2][0]["read"] == "I read this as: 1 sandwich shop × 9 fridges + 1 chemist × 6 fridges." and "$348 a month" in head(got[2][0])
    assert got[0][0]["read"] == "I read this as: 1 tearoom × 3 fridges + 1 farm shop × 3 fridges."
    assert "$298 a month" in head(got[0][0]) and "$59" not in head(got[0][0])
    assert "$348 a month" in head(got[1][0]), head(got[1][0])


def test_a_german_noun_pilot_cannot_read_is_never_priced():
    # 3.65.0 priced "Was kostet ein Kühlhaus für eine Spedition?" as a restaurant; it is the cold-chain quote.
    got = _ask([("g", ["Was kostet ein Kühlhaus für eine Spedition?"]), ("g", ["Was kostet ein Zauberladen mit 3 Kühlschränken?"]),
                ("v", ["a cold storage warehouse with 12 freezers, price?"]), ("v", ["an ice cream van with one freezer, how much?"])])
    assert "priced by quote" in head(got[0][0]) and not lead_figures(got[0][0]["text"])
    assert not lead_figures(got[1][0]["text"]), got[1][0]["text"][:160]
    assert "priced by quote" in head(got[2][0]) and not lead_figures(got[2][0]["text"])
    # A van is a food business still: "truck" and "van" never mean transport on their own.
    assert "$59 a month" in head(got[3][0]), head(got[3][0])


def test_starter_paid_yearly_with_vat_is_the_year_taxed():
    got = _ask([("v", ["starter plan paid yearly with 23% VAT"]), ("v", ["Growth for one location paid yearly plus 10% tax"])])
    assert got[0][0]["read"] == "I read this as: Starter, paid yearly, plus 23% tax."
    assert "$725.70 a year" in head(got[0][0])
    assert "$1,639 a year" in head(got[1][0]), head(got[1][0])


def test_follow_ups_keep_the_new_basis_and_tax_keeps_the_year():
    got = _ask([("u", ["what will I pay after the trial with my one fridge?", "and with two more fridges?", "one more unit?",
                       "and yearly with 20% VAT?"]),
                ("v", ["4 cafes with 6 fridges each", "go yearly", "plus 20% VAT"])])
    assert got[0][3]["read"] == "I read this as: 1 location × 4 fridges, paid yearly, plus 20% tax."
    assert "$1,788 a year" in head(got[0][3])
    assert "$5,960 a year" in head(got[1][1]) and got[1][1]["read"]
    assert "$7,152 a year" in head(got[1][2]), head(got[1][2])


def test_any_other_currency_starts_no():
    words = ["how many quid for a café with 4 fridges", "is there an option to be invoiced in Kiwi dollars?", "do you take Swiss francs",
             "can I pay in euros?", "2 cafes with 3 fridges each, in canadian dollars"]
    got = _ask([("v", [w]) for w in words] + [("v", ["dollars or pounds, which do you bill in?"])])
    for w, said in zip(words, got):
        assert head(said[0]).startswith("**No: prices are in US dollars"), f"{w}: {head(said[0])}"
    # Either/or is no yes-or-no question.
    assert not re.match(r"\*\*(?:Yes|No)\b", head(got[-1][0])), head(got[-1][0])


def test_accents_modifiers_and_new_food_classes_are_priced():
    cases = [("a vegan, gluten-free café with 2 fridges", 59.0), ("a 24-hour drive-thru with 6 fridges", 149.0),
             ("a dozen and a half fridges at a buffet", 269.0), ("what's the damage for a crêpe stand with one fridge", 59.0),
             ("a chippy with a fryer chiller and 2 fridges", 59.0), ("a mobile coffee van with one fridge", 59.0),
             ("the catering kitchen of a retirement village, 4 fridges", 149.0), ("a pop-up ramen stall open only weekends with 2 fridges", 59.0),
             ("a patisserie counter in a department store, 4 display fridges", 149.0), ("a dumpling house with fridges: 2 upright, 3 under counter", 149.0),
             ("two dozen chiller units at one banquet hall, cost?", 359.0), ("each of our 3 cafés has a pair of fridges, what do we pay?", 447.0)]
    got = _ask([("v", [w]) for w, _ in cases] + [("u", ["a mobile coffee van with one fridge"])])
    for (w, want), said in zip(cases, got):
        assert lead_figures(said[0]["text"]) == {want}, f"{w}: {said[0]['text'][:160]}"
        assert said[0]["read"], w
    # On the console too: a place of its own with a count is a price question there as well.
    assert lead_figures(got[-1][0]["text"]) == {59.0}, got[-1][0]["text"][:160]
    assert got[1][0]["read"] == "I read this as: one 24-hour drive-through × 6 fridges."


def test_a_part_of_the_units_kinds_with_their_counts_and_a_thousands_comma():
    # 3.65.0 refused all three: "2 of those are freezers" is part of the 4, "fridges 4, freezers 2" is 6, "1,000" is one number.
    cases = [("a restaurant with 4 fridges and 2 of those are freezers", 149.0, "1 restaurant × 4 fridges and freezers"),
             ("a sushi place, fridges 4, freezers 2", 149.0, "1 sushi place × 6 fridges and freezers"),
             ("a restaurant with 1,000 fridges", 14999.0, "1 restaurant × 1000 fridges")]
    got = _ask([("v", [w]) for w, _, _ in cases] + [("v", ["a café with 4 fridges, 2 of them are at our other café"]),
                                                    ("v", ["a café with 4 fridges, 5 of which are freezers"])])
    for (w, want, read), said in zip(cases, got):
        assert lead_figures(said[0]["text"]) == {want}, f"{w}: {said[0]['text'][:160]}"
        assert said[0]["read"] == f"I read this as: {read}.", said[0]["read"]
    # A part somewhere else, or more than the whole, is not the same units: no figure.
    assert not lead_figures(got[3][0]["text"]) and not lead_figures(got[4][0]["text"])


def test_the_rate_cards_standing_lines_are_said_once_a_chat():
    # 3.65.0 said "Sensors are bought separately", the Starter card and the calls line under every follow-up.
    got = _ask([("v", ["a bakery with 2 fridges", "and one more fridge", "and one more fridge", "what about 3 bakeries?"]),
                ("v", ["a bakery with 3 fridges"])])
    first, *later = got[0]
    assert "Sensors are bought separately." in first["text"] and "It covers one café or shop" in first["text"]
    for said in later:
        assert "Sensors are bought separately." not in said["text"] and "for one location with up to 3 fridges or freezers: text alerts" not in said["text"]
        assert said["read"] and lead_figures(said["text"]), said["text"][:160]
    assert lead_figures(later[0]["text"]) == {59.0} and lead_figures(later[1]["text"]) == {149.0} and lead_figures(later[2]["text"]) == {447.0}
    # A new chat starts with them again.
    assert "Sensors are bought separately." in got[1][0]["text"]


def test_german_places_and_follow_ups():
    got = _ask([("g", ["Ein Kiosk mit einem Getränkekühlschrank"]), ("v", ["Was kostet es für 3 Imbissbuden mit je 2 Kühlschränken?"]),
                ("g", ["Wir haben 20 Cafés mit je 2 Geräten", "Und eins davon schließen wir"]),
                ("g", ["Was kostet mich das nach der Testphase mit meiner einen Truhe?", "Und mit zwei Kühlschränken zusätzlich?",
                       "Noch ein Gerät mehr?", "Und jährlich bezahlt mit 19 % MwSt?"]),
                ("g", ["Eine Bäckerei mit acht oder neun Kühlschränken"]), ("g", ["Ein Weingut mit Weinkeller"]), ("g", ["a winery with a wine cellar"])])
    assert "$59 a month" in head(got[0][0]) and got[0][0]["read"] == "I read this as: 1 kiosk × 1 fridge."
    assert got[1][0]["read"] == "I read this as: 3 takeaways × 2 fridges." and "$447 a month" in head(got[1][0])
    assert got[2][1]["read"] == "I read this as: 19 cafes × 2 fridges."
    assert "$149 a month" in head(got[3][2]) and "$1,773.10 a year" in head(got[3][3])
    assert got[4][0]["read"] == "I read this as: 1 bakery × 8 or 9 fridges; it comes to the same either way."
    # A wine cellar in German is answered as it is in English.
    assert head(got[5][0]) == head(got[6][0])


def test_german_wordings_alerts_and_lock_in():
    got = _ask([("g", ["Wie lange bin ich mindestens vertraglich gebunden?"]), ("g", ["Bin ich an einen Vertrag gebunden?"]),
                ("g", ["Wie füge ich meinen Koch zu den Alarmen hinzu?"])])
    assert got[0][0]["text"].startswith("No lock-in") and got[1][0]["text"].startswith("No lock-in")
    assert "**Who gets alerts**" in got[2][0]["text"]
    assert all("Pilot answers in English (no other language yet)" not in s[0]["text"] for s in got)


def test_follow_up_wordings_on_the_chat_estimate():
    got = _ask([("v", ["five cafés, each running five fridges", "knock one café off", "and one more fridge at each"]),
                ("u", ["five cafés, each running five fridges", "knock one café off"]),
                ("v", ["4 cafes with 6 fridges each", "take 2 fridges off each"]),
                ("v", ["4 cafes with 6 fridges each", "add 2 fridges and a freezer to each"]),
                ("v", ["4 cafes with 6 fridges each", "what about 5 cafés?"]),
                ("v", ["a cafe with 1 fridge", "if I add another fridge and a freezer, what's the cost"]),
                ("v", ["2 cafes with 3 fridges each", "what is 15 percent off that"])])
    assert "$596 a month" in head(got[0][1]) and got[0][2]["read"] == "I read this as: 4 cafes × 6 fridges."
    assert "$596 a month" in head(got[1][1])
    assert got[2][1]["read"] == "I read this as: 4 cafes × 4 fridges."
    assert got[3][1]["read"] == "I read this as: 4 cafes × 9 fridges and freezers."
    assert got[4][1]["read"] == "I read this as: 5 cafes × 6 fridges."
    assert got[5][1]["read"] == "I read this as: 1 cafe × 3 fridges and freezers." and "$59 a month" in head(got[5][1])
    assert got[6][1]["read"] == "I read this as: 15% off the $298 a month just given."
    assert "$253.30 a month" in head(got[6][1]) and "no 15% discount" in head(got[6][1])


def test_an_ask_back_goes_with_its_own_message_only():
    # 3.65.0 answered "a 24-hour drive-thru with 6 fridges" with "Which kind of business is the raw-feeding dog food supplier?".
    got = _ask([("v", ["a raw-feeding dog food supplier with 2 chest freezers, price?", "a 24-hour drive-thru with 6 fridges"])])
    assert "raw-feeding" not in got[0][1]["text"] and "$149 a month" in head(got[0][1])


def test_the_calculator_is_filled_in_only_from_a_reading_taken_whole():
    got = _ask([("v", ["a cafe with 3 fridges", "21"]), ("v", ["a franchise of 6 sandwich shops, 3 fridges each"]),
                ("v", ["a bakery with 2 fridges and 2 bakers"])])
    assert "calc=" not in got[2][0]["text"] and "What I understood" not in got[2][0]["text"], got[2][0]["text"][:200]
    # 3.69.0: a bare "21" after an estimate is asked about, with no figure, and the calculator link it offers is filled
    # in with the 21 it asks about (round 46: "a bare number asks with a prefilled link").
    assert head(got[0][1]).startswith("**Is that 21 fridges or freezers at the cafe?**") and not lead_figures(got[0][1]["text"])
    assert "What I understood" not in got[0][1]["text"]
    # A franchise of six is the six places, never a seventh.
    assert got[1][0]["read"] == "I read this as: 6 sandwich shops × 3 fridges." and "calc=3,3,3,3,3,3#" in got[1][0]["text"]


def test_a_range_that_prices_differently_gets_no_figure():
    got = _ask([("v", ["a bakery with 3 or 4 fridges"]), ("v", ["eight, or maybe nine, fridges at a curry house"])])
    assert not lead_figures(got[0][0]["text"]) and "3 or 4 fridges" in got[0][0]["text"]
    assert lead_figures(got[1][0]["text"]) == {149.0}


def test_tax_said_without_a_rate_asks_for_it():
    got = _ask([("v", ["a deli and a pharmacy, 5 each, paid yearly plus VAT", "20%"])])
    assert "Tell me the rate" in got[0][0]["text"] and "$3,480 a year" in head(got[0][0])
    assert got[0][1]["read"].endswith("paid yearly, plus 20% tax.") and "$4,176 a year" in head(got[0][1])


def test_the_trial_deadline_wording():
    got = _ask([("v", ["if I start the trial today, by what date must I decide?"]), ("v", ["what if I don't choose a plan when the trial ends"])])
    assert got[0][0]["text"].startswith("**Signed up on Saturday, November 28, 2026, the free trial runs 14 days, to Saturday, December 12, 2026.**")
    assert not got[1][0]["text"].startswith("**Signed up on")


def test_owner_answers_from_the_console():
    got = _ask([("o", ["who is the viewer on our account?"]), ("o", ["how do I let Theo acknowledge alerts?"]),
                ("o", ["how many alerts did we have this month and who handled them?"]), ("o", ["who has the on-call phone on 25 December?"]),
                ("o", ["if we paused for a month, what would we save?"]), ("o", ["show me the open problems"]),
                ("o", ["what's our referral code?"]), ("o", ["how many alerts this month"]), ("o", ["who is the owner of this account"])])
    assert got[0][0]["text"].startswith("**Theo is a viewer.**")
    assert got[1][0]["text"].startswith("**Theo is a viewer, so Theo can't answer alerts yet: make Theo an operator.**")
    assert got[2][0]["text"].startswith("**2 alerts this month, and who handled each:**") and "answered by Priya in 7 minutes" in got[2][0]["text"]
    assert got[3][0]["text"].startswith("**On Dec 25, 2026:** **Morgan** is on call then")
    assert got[4][0]["text"].startswith("**A 1-month pause would save your bill for that month: $447**")
    assert got[5][0]["text"].startswith("This one needs you: **Commissary / Prep fridge, bakery**")
    assert "**Money** tab" in got[6][0]["text"] and "Refer a business" in got[6][0]["text"]
    # The month's count alone keeps its own answer (by site, with what each alert was).
    assert got[7][0]["text"].startswith("**2 alerts** this month:")
    assert got[8][0]["topic"] != "rolewho43"


def test_every_answer_path_carries_its_reading_or_is_the_rate_card_or_the_account():
    """Every canned question Pilot has, on every page: a figure in the first paragraph comes with its reading, or is the
    rate card (by the month, the year, twice, a year's saving, a signed term's rises) or the account's own bill."""
    asks = sorted(set(re.findall(r'\bask: "([^"]+)"', PILOT)) | set(re.findall(r'labels: \["([^"]+)"', PILOT)))
    assert len(asks) >= 150, len(asks)
    pages = ["v", "p", "o", "t", "g"]
    convs = [(at, [q]) for at in pages for q in asks]
    prices = [pricing.quote_monthly({R: 1}, plan=pricing.STARTER_PLAN), pricing.quote_monthly({R: 1}), pricing.quote_monthly({P: 1}),
              pricing.quote_monthly({R: 1}, units_at_each_location={R: 11}) - pricing.quote_monthly({R: 1})]
    own = [447.0]
    card = set()
    for v in prices + own:
        for year in range(10):
            m = round(v * 1.05 ** year, 2)
            card |= {m, round(pricing.yearly_price(m), 2), round(m * 12, 2), round(m * 2, 2), round(m * 0.05, 2), round(m * 12 - pricing.yearly_price(m), 2)}
    card |= {round(447 + 29 * 3, 2), 87.0, 4000.0}
    got = run_convs(RUNNER, [{"at": at, "turns": t} for at, t in convs], timeout=1500)
    bad = []
    for (at, t), said in zip(convs, got):
        a = said[0]
        first = a["text"].split("\n\n")[0]
        figs = {round(float(x.replace(",", "")), 2) for x in re.findall(r"\$(\d[\d,]*(?:\.\d{1,2})?)", first)}
        # A sensor's shop price is not a Kryozyn price; the chain-discount answer works the account's own bill with the
        # sites it adds said in words ("With 2 more sites of up to 10 fridges or freezers each").
        if a["topic"] in ("sensors", "bluetooth", "sensorprice") or (a["topic"] == "chainown" and re.search(r"With \d+ more sites? of up to", a["text"])):
            continue
        if figs and not a["read"] and not figs <= card:
            bad.append(f"{at} {t[0]!r} [{a['topic']}]: {first[:140]}")
    assert bad == [], "\n".join(bad[:30])


def test_the_version_is_3_66_0():
    # 3.67.0 moved VERSION on; the 3.66.0 entry stays in the changelog.
    assert "## 3.66.0 — 2026-12-07" in (ROOT / "CHANGELOG.md").read_text(encoding="utf-8")
