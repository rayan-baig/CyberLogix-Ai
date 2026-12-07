"""Location counts kept, each place's own kind, one number per figure, one turn per answer (3.67.0).

Round 44 found five confident wrong figures. Four were one shape: "4 cafés
with 3 fridges each" then "actually 2 fridges each" was priced as one
location with 2. The fifth gave a place its neighbour's kind: "a shop with
9 fridges and a pharmacy with 6" was priced as two pharmacies. It also
found a total and a count at each that did not agree ("1,200 fridges across
100 restaurants, 12 at each") read as 20,000, a German "Rechenzentrum" given
the restaurant rate card, an answer held over from the turn before (a
"spedition" quote given to "starter plan paid yearly with 23% VAT"), and a
plain food question in six refused.

Now a follow-up keeps the estimate's number of locations unless it says
the change; every place takes its kind from its own head noun, and a
place with none is refused, never priced as its neighbour; a number with
thousands separators is one number, and a total must agree with the count
at each times the places; a turn's leftovers go with its answer.

This file holds four seeded fuzz families for those (each figure exactly
pricing.quote_monthly, by the month or the year, with its tax, or no figure
at all), proven to catch the round's wrong figures on 3.66.0, and the
round's other fixes.
"""

import random
from pathlib import Path

from tests.test_round33_estimate_chains import money, run_convs
from tests.test_round42_strict_price_grammar import RUNNER, lead_figures, ways

ROOT = Path(__file__).resolve().parent.parent

R, P = "restaurant", "pharmacy"
EXACT, NONE = "exact", "none"
PAGES = ["v", "p", "h", "t", "g"]
WORD = {1: "one", 2: "two", 3: "three", 4: "four", 5: "five", 6: "six", 7: "seven", 8: "eight", 9: "nine", 10: "ten"}

FOOD = [("cafe", "cafes"), ("café", "cafés"), ("restaurant", "restaurants"), ("deli", "delis"), ("bakery", "bakeries"),
        ("shop", "shops"), ("bistro", "bistros"), ("pub", "pubs"), ("taqueria", "taquerias")]
PHARM = [("pharmacy", "pharmacies"), ("chemist", "chemists")]
SHOPS = ["shop", "store", "grocer", "corner shop", "grocery store", "farm shop", "village shop", "convenience store"]
GENERIC = ["site", "location", "place"]
UNKNOWN = ["florist", "gym", "garage", "hair salon", "tattoo studio", "nail bar", "office"]


def fuzz_cases(seed=4444):
    """[(page, turns, [(kind of check, acceptable figures) for each turn], family)]: seeded, the same every run."""
    rnd = random.Random(seed)
    cases = []

    def add(turns, checks, family, page=None):
        cases.append((page or rnd.choice(PAGES), turns, checks, family))

    # A follow-up that changes the fridges at each keeps the number of locations.
    says = ["actually {n} fridges each", "actually {n} each", "no, {n} fridges each", "sorry, {n} at each", "wait, {n} in each",
            "ok so {n} apiece", "make it {n} each", "actually it's {n} fridges at each", "no wait, {n} fridges in each one",
            "actually each one only has {n}"]
    for _ in range(130):
        (s, pl), kind = (rnd.choice(FOOD), R) if rnd.random() < 0.8 else (rnd.choice(PHARM), P)
        k, n, m = rnd.randint(2, 6), rnd.randint(1, 14), rnd.randint(1, 14)
        start = [(kind, n)] * k
        if rnd.random() < 0.3 and k <= 3:
            counts = [rnd.randint(1, 12) for _ in range(k)]
            first = f"{k} {pl}, " + (f"one with {counts[0]} fridges and one with {counts[1]}" if k == 2 else
                                     f"with {counts[0]}, {counts[1]} and {counts[2]} fridges")
            start = [(kind, c) for c in counts]
        else:
            first = rnd.choice([f"{k} {pl} with {n} fridges each", f"we have {k} {pl}, {n} fridges in each, how much?"])
        after = [(kind, m)] * k
        turns, checks = [first, rnd.choice(says).format(n=m)], [(NONE, ways(start)), (EXACT, ways(after))]
        if rnd.random() < 0.5:
            tax = rnd.choice([None, 20, 19])
            turns.append("and paid yearly?" if tax is None else f"plus {tax}% VAT?")
            checks.append((NONE, ways(after, tax)))
        add(turns, checks, "follow")
        # One location stays one location; a change that says its new count of places is read whole.
        add([f"a {s} with {n} fridges", rnd.choice(["actually {n} fridges", "sorry, {n} fridges", "no, {n}"]).format(n=m)],
            [(NONE, ways([(kind, n)])), (NONE, ways([(kind, m)]))], "follow")
        add([f"{k} {pl} with {n} fridges each", f"actually make it {k + 1} {pl} with {m} each"],
            [(NONE, ways([(kind, n)] * k)), (NONE, ways([(kind, m)] * (k + 1)))], "follow")

    # Each place takes its kind from its own head noun: a shop is the food rate, a place with no kind is refused.
    for _ in range(120):
        a, b, c = rnd.randint(1, 12), rnd.randint(1, 12), rnd.randint(1, 12)
        shop, (ph, _) = rnd.choice(SHOPS), rnd.choice(PHARM)
        art = "an" if ph[0] in "aeiou" else "a"
        add([rnd.choice([f"a {shop} with {a} fridges and {art} {ph} with {b}", f"{art} {ph} with {b} fridges and a {shop} with {a}",
                         f"a {shop} with {a} fridges and {art} {ph} with {b}, how much?"])], [(EXACT, ways([(R, a), (P, b)]))], "kinds")
        gen, unk = rnd.choice(GENERIC), rnd.choice(UNKNOWN)
        add([rnd.choice([f"a {gen} with {a} fridges and {art} {ph} with {b}", f"{art} {ph} with {b} fridges and a {gen} with {a}"])],
            [(NONE, set())], "kinds")
        art2 = "an" if unk[0] in "aeiou" else "a"
        other = rnd.choice([f"{art} {ph}", "a cafe", "a restaurant"])
        add([rnd.choice([f"{art2} {unk} with {a} fridges and {other} with {b}", f"{other} with {b} fridges and {art2} {unk} with {a}"])],
            [(NONE, set())], "kinds")
        # "another with N" is another of the place before it.
        if rnd.random() < 0.5:
            add([f"{art} {ph} with {b} fridges and another with {a}"], [(NONE, ways([(P, b), (P, a)]))], "kinds")
        else:
            add([f"a {shop} with {a} fridges, {art} {ph} with {b} and another with {c}"], [(NONE, ways([(R, a), (P, b), (P, c)]))], "kinds")

    # Thousands separators are one number; a total must agree with the count at each times the places.
    for _ in range(90):
        s, pl = rnd.choice(FOOD[:5])
        sites = rnd.choice([100, 125, 200, 250, 500])
        per = 1000 // sites
        add([rnd.choice([f"1,000 fridges across {sites} {pl}, {per} at each", f"1,000 fridges across {sites} {pl}, {per} in each, how much?"])],
            [(EXACT, ways([(R, per)] * sites))], "thou")
        add([f"1,000 fridges across {sites} {pl}, {per + rnd.randint(1, 3)} at each"], [(NONE, set())], "thou")
        add([rnd.choice([f"1,000 fridges across {sites} {pl}", f"1,000 fridges across {sites} {pl}, monthly?"])], [(NONE, set())], "thou")
        big = rnd.choice([1001, 1200, 1500, 2000, 12000])
        add([rnd.choice([f"a {s} with {big:,} fridges", f"{big:,} fridges at one {s}, monthly?"])], [(NONE, set())], "thou")
        k, n = rnd.choice([(2, 500), (4, 250), (5, 200), (10, 100), (20, 50)])
        add([f"{k} {pl} with {n} fridges each, {k * n:,} in all"], [(NONE, ways([(R, n)] * k))], "thou")
        add([f"{k} {pl} with {n} fridges each, {k * n + rnd.choice([100, 200, 1000]):,} in all"], [(NONE, set())], "thou")
        add([f"a {s} with 1,000 fridges"], [(EXACT, ways([(R, 1000)]))], "thou")

    # A turn's leftovers go with its answer: the next, unrelated, question gets only its own figure.
    firsts = [("Was kostet ein Kühlhaus für eine Spedition?", ["spedition"]), ("a florist with 3 fridges", ["florist"]),
              ("price for a tattoo studio with 2 fridges", ["tattoo"]), ("1,000 fridges across 100 restaurants, 12 at each", ["1,200", "12 at each"]),
              ("a tea shop with two to eleven fridges", ["tea shop", "11 fridges"]), ("how much for a zorbing park with 2 fridges", ["zorbing"]),
              ("Preis für eine Gärtnerei mit einem Kühlraum?", ["gärtnerei"]), ("a gym with 2 fridges and a cafe with 3", ["gym"]),
              ("a site with 4 fridges and a pharmacy with 2", ["site with"]), ("1,000 fridges across 100 restaurants", ["1,000"]),
              ("a bistro with somewhere from 10 to 12 fridges", ["bistro", "12 fridges"]), ("Wie viel kostet ein Rechenzentrum?", ["data cent"])]
    seconds = [("starter plan paid yearly with 23% VAT", {590.0, 725.7}), ("Growth monthly with 20% VAT", {149.0, 178.8}),
               ("a cafe with 4 fridges", ways([(R, 4)])), ("2 bakeries with 5 fridges each", ways([(R, 5)] * 2)),
               ("what's Starter paid yearly?", {590.0, 59.0}), ("a pharmacy with 3 fridges, monthly?", ways([(P, 3)]))]
    for _ in range(4):
        for first, words in firsts:
            second, ok = rnd.choice(seconds)
            add([first, second], [(NONE, set()), ("leak", (ok, words))], "turns")
    return cases


def test_location_kind_thousands_and_turn_fuzz_every_figure_is_the_rate_card_or_none():
    cases = fuzz_cases()
    turns = sum(len(t) for _, t, _, _ in cases)
    assert turns >= 1500, turns
    got = run_convs(RUNNER, [{"at": at, "turns": t} for at, t, _, _ in cases], timeout=900)
    wrong, missed, priced, asked = [], [], {}, {}
    for (at, t, checks, family), said in zip(cases, got):
        for words, (how, ok), answer in zip(t, checks, said):
            asked[family] = asked.get(family, 0) + 1
            figs = lead_figures(answer["text"])
            if how == "leak":
                ok, held = ok
                over = [w for w in held if w.lower() in answer["text"].lower()]
                if over or not figs or not figs <= {round(v, 2) for v in ok}:
                    wrong.append(f"{at} [{family}] {words!r} after {t[0]!r}: {sorted(figs)} (held over: {over}): {answer['text'][:160]}")
                else:
                    priced[family] = priced.get(family, 0) + 1
                continue
            if not figs:
                if how == EXACT:
                    missed.append(f"{at} [{family}] {words!r}: {answer['text'][:120]}")
                continue
            priced[family] = priced.get(family, 0) + 1
            if not figs <= {round(v, 2) for v in ok}:
                wrong.append(f"{at} [{family}] {words!r} (after {t[:t.index(words)]}) -> {sorted(figs)}, want one of "
                             f"{sorted(money(v) for v in ok)} or none: {answer['text'][:160]}")
    assert wrong == [], f"{len(wrong)} wrong of {turns}:\n" + "\n".join(wrong[:40])
    # The forms that must be priced are, here: the count at each changed, a shop beside a pharmacy, a total that agrees.
    assert missed == [], f"{len(missed)} missed:\n" + "\n".join(missed[:30])
    # At 3.67.0 (turns priced of asked): follow 777 of 853 (the rest on the signed-in consoles, where a bare "make it 6
    # each" may be about the account, or a one-location change with nothing to say which), kinds 240 of 480 (a shop
    # beside a pharmacy, and "another with N"; a place with no kind of its own is refused), thou 270 of 630 (a total
    # that agrees with the count at each, and one place with 1,000; a total whose split decides the price, a total that
    # disagrees and a count past Enterprise's cap get no figure), turns 48 of 96 (every second turn, with its own figure
    # only). On 3.66.0 the same 2,059 turns gave 205 figures outside the rate card, 174 of them priced answers (one
    # location for "actually 2 fridges each", two pharmacies for a shop and a pharmacy, the rate card for a
    # Rechenzentrum, a "spedition" quote for the next turn's VAT question).
    floors = {"follow": 740, "kinds": 230, "thou": 255, "turns": 48}
    short = {f: (priced.get(f, 0), asked.get(f, 0)) for f, low in floors.items() if priced.get(f, 0) < low}
    assert short == {}, (short, priced, asked)


# ---------------------------------------------------------------- the round's own messages

def _ask(convs):
    return run_convs(RUNNER, [{"at": at, "turns": t} for at, t in convs])


def head(said):
    return said["text"].split("\n\n")[0]


def _check(rows):
    """rows: (page, turns, {turn index: (lead figures exactly, or None for none; text the first paragraph starts with or
    holds)}). Every turn named is checked; the message, its answer and what was wanted are said for each miss."""
    got = _ask([(at, t) for at, t, _ in rows])
    bad = []
    for (at, t, want), said in zip(rows, got):
        for k, (figs, text) in want.items():
            a = said[k]
            have = lead_figures(a["text"])
            ok = (have == set() if figs is None else have == {round(v, 2) for v in figs}) if figs != "any" else True
            if text:
                ok = ok and (head(a).startswith(text) or text in a["text"])
            if not ok:
                bad.append(f"{at} {t[k]!r} (after {t[:k]}): want {figs} / {text!r}, got {sorted(have)}: {a['text'][:200]!r}")
    assert bad == [], "\n".join(bad)


def test_a_follow_up_keeps_the_number_of_locations():
    _check([
        ("v", ["4 cafés with 3 fridges each", "actually 2 fridges each"], {1: ({596.0}, "**8 fridges or freezers across 4 locations")}),
        ("v", ["3 restaurants with 4 fridges each", "actually 2 fridges each"], {1: ({447.0}, None)}),
        ("v", ["2 delis with 4 fridges each", "actually 12 fridges each"], {1: ({358.0}, None)}),
        ("v", ["4 cafés with 3 fridges each", "actually 5 fridges each", "and paid yearly?"], {1: ({596.0}, None), 2: ({596.0, 5960.0}, None)}),
        ("u", ["we're 4 coffee shops, each with 3 fridges", "actually each one only has 2", "lose one", "now give every shop 2 extra fridges and a freezer"],
         {1: ({596.0}, None), 2: ({447.0}, None), 3: ({447.0}, "**15 fridges or freezers across 3 locations")}),
        ("t", ["3 cafes with 4 fridges each", "no wait, 7 fridges in each one"], {1: ({447.0}, "**21 fridges or freezers across 3 locations")}),
        # An added place said with "and" is a place added ("and a bakery with 4 fridges").
        ("v", ["3 cafes with 2 fridges each", "and a bakery with 4 fridges, how much"], {1: ({596.0}, None)}),
        # A whole new estate said after "make it" is read whole, on any page.
        ("g", ["6 taquerias with 10 fridges each", "actually make it 7 taquerias with 14 each"], {1: ({1358.7}, None)}),
        ("v", ["ballpark monthly for a taqueria running 5 fridges?", "and if it had 12 of them", "actually make it two taquerias, 12 at one and 6 at the other",
               "paid up front for twelve months, what's that come to", "with 8.875% sales tax on top"],
         {1: ({179.0}, None), 2: ({328.0}, None), 3: ({3280.0}, None), 4: ({3280.0, 3571.1, 357.11}, None)}),
        # One location keeps its kind: a pharmacy's new count is still a pharmacy's.
        ("v", ["a pharmacy with 10 fridges", "actually 13 fridges"], {1: ({244.0}, None)}),
        ("v", ["a pharmacy with 4 fridges", "sorry, 10 fridges"], {1: ({199.0}, None)}),
        # "instead" changes the estimate before the last change, not the change it replaces.
        ("v", ["3 cafes with 4 fridges each", "and 2 more at each", "what about 3 more at each instead"], {2: ({447.0}, "**21 fridges or freezers across 3 locations")}),
        ("o", ["if we closed the commissary, what would we pay", "what about 5 more at each", "what about 2 more at each instead"],
         {1: ({343.0}, "**2 locations: Growth, $343 a month"), 2: ({298.0}, "**17 fridges or freezers across 2 locations")}),
        # The owner's "what about if we had 3" after a chat estimate is not about the account's one site.
        ("g", ["4 shops with 5 fridges each", "what about if we had 3"], {1: (None, None)}),
    ])


def test_each_place_takes_its_kind_from_its_own_head_noun():
    _check([
        ("v", ["a shop with 9 fridges and a pharmacy with 6"], {0: ({348.0}, None)}),
        ("v", ["a pharmacy with 2 fridges and a grocer with 5"], {0: ({348.0}, None)}),
        ("v", ["a corner shop with 4 fridges and a pharmacy with 2"], {0: ({348.0}, None)}),
        ("v", ["a site with 9 fridges and a pharmacy with 6"], {0: (None, "**I read 2 counts of fridges but could name only 1 place")}),
        ("v", ["a chemist with 2 fridges and a location with 9"], {0: (None, None)}),
        ("v", ["a florist with 3 fridges and a pharmacy with 6"], {0: (None, None)}),
        ("v", ["a pharmacy with 4 fridges and another with 6"], {0: ({398.0}, None)}),
    ])


def test_thousands_are_one_number_and_a_total_must_agree():
    _check([
        ("v", ["1,000 fridges across 100 restaurants, 10 at each"], {0: ({11920.0}, "**1,000 fridges or freezers across 100 locations")}),
        ("v", ["1,000 fridges across 100 restaurants, 12 at each"], {0: (None, "**Is that 12 at each of the 100 restaurants (1,200 in all), or 1,000 in all?")}),
        ("v", ["price for 1,200 fridges across 100 restaurants, 12 at each"], {0: (None, "**1,200 fridges or freezers across 100 locations (12 at each): more than Enterprise's")}),
        # With no count at each, the split decides the price: the plan is named and no figure given (as for "60 across 5").
        ("v", ["1,000 fridges across 100 restaurants"], {0: (None, "**1,000 fridges or freezers in all is past Growth's 50 sensors, so Enterprise;")}),
        ("v", ["12 fridges across 3 cafes"], {0: ({447.0}, None)}),
        ("v", ["a cafe with 12,000 fridges"], {0: (None, "**12,000 fridges or freezers: more than Enterprise's 1,000 sensors")}),
        ("v", ["3 cafes with 4 fridges each, 12 in all"], {0: ({447.0}, "**12 fridges or freezers across 3 locations")}),
        ("v", ["4 cafes with 250 fridges each, 1,200 in all"], {0: (None, "**Is that 1,000 in all, as the fridges at each come to, or 1,200?")}),
        ("v", ["a restaurant with 1,000 fridges"], {0: ({14999.0}, None)}),
    ])


def test_a_turns_leftovers_go_with_its_answer():
    got = _ask([("g", ["Was kostet ein Kühlhaus für eine Spedition?", "starter plan paid yearly with 23% VAT"]),
                ("v", ["a florist with 3 fridges", "Growth monthly with 20% VAT"]),
                ("v", ["a tea shop with two to eleven fridges", "a cafe with 4 fridges"])])
    assert head(got[0][1]).startswith("**Starter paid yearly ($590 a year) plus 23% tax is $725.70 a year**")
    assert "spedition" not in got[0][1]["text"].lower()
    assert head(got[1][1]).startswith("**Growth for one location ($149 a month) plus 20% tax is $178.80 a month**")
    assert "florist" not in got[1][1]["text"].lower()
    assert lead_figures(got[2][1]["text"]) == {149.0} and "tea shop" not in got[2][1]["text"]


def test_rechenzentrum_and_serverraum_are_quoted_like_a_data_centre():
    got = _ask([("v", ["Wie viel kostet ein Rechenzentrum?"]), ("g", ["Was kostet ein Serverraum?"]), ("v", ["how much for a data centre"])])
    for said in got:
        assert head(said[0]).startswith("**Data centers are priced by quote**") and not lead_figures(said[0]["text"])


def test_plain_food_wordings_are_priced():
    _check([
        ("v", ["what does it run for a steak house w/ 20 fridges"], {0: ({299.0}, None)}),
        ("v", ["cost for a coffee roaster with 2 fridges"], {0: ({59.0}, None)}),
        ("v", ["a coffee roastery with 2 fridges"], {0: ({59.0}, None)}),
        ("v", ["our little cocktail lounge has 3 fridges behind the bar, monthly?"], {0: ({59.0}, None)}),
        ("v", ["we sell tacos out of a truck, two fridges on board, what's my rate"], {0: ({59.0}, None)}),
        ("v", ["how much is it for a pub with a kitchen, 8 fridges"], {0: ({149.0}, None)}),
        ("v", ["a pub with a kitchen and 8 fridges"], {0: ({149.0}, None)}),
        ("v", ["a carvery pub plus a coffee kiosk, 6 and 2 fridges"], {0: ({298.0}, None)}),
        ("v", ["7 cafes with 4 fridges each", "drop it to six cafes", "add a fridge to each"], {1: ({804.6}, None), 2: ({804.6}, "**30 fridges or freezers across 6 locations")}),
        # A range whose two ends price alike is priced, and said so; one whose ends differ gets both, and no figure.
        ("v", ["a tea shop with two, maybe three fridges"], {0: ({59.0}, None)}),
        ("v", ["we've got between 6 and 9 fridges at our tapas bar"], {0: ({149.0}, None)}),
        ("v", ["6 to 9 fridges at a tapas bar"], {0: ({149.0}, None)}),
        ("v", ["a bistro with somewhere from 10 to 12 fridges"], {0: (None, "**I read this as 1 bistro × 10 or 12 fridges, and the two counts come to different prices, so I won't pick a figure.**")}),
        ("v", ["a cafe with 3 fridges", "and if I add a fourth unit"], {1: ({149.0}, None)}),
        ("u", ["once the free 14 days are over what does this cost me", "what if I add a second fridge and a chest freezer", "plus another under-counter fridge", "yearly on that plus 20% VAT"],
         {0: ({59.0}, "**Your bill after the trial: Starter, $59 a month.**"), 1: ({59.0}, "**3 fridges or freezers at one location"), 2: ({149.0}, "**4 fridges or freezers at one location"),
          3: ({1490.0, 1788.0, 178.8}, None)}),
        ("o", ["what would we pay if we opened a fourth site with 9 fridges", "plus a fifth place running 5 fridges", "knock the fifth one off again", "what would that cost yearly"],
         {1: ({670.5}, None), 2: ({596.0}, "**29 fridges or freezers across 4 locations"), 3: ({596.0, 5960.0}, None)}),
        ("o", ["if we put three more freezers in at Old Mill what's the new bill"], {0: ({447.0}, "**Old Mill with 9 units: Growth, $447 a month (no change).**")}),
    ])


def test_german_wordings():
    _check([
        ("v", ["Wir betreiben drei Cafés, jedes hat zwei Kühlschränke. Monatlicher Preis?"], {0: ({447.0}, None)}),
        ("v", ["Eine Metzgerei mit Kühlraum und 4 Kühltheken"], {0: ({149.0}, None)}),
        ("v", ["Wir haben eine Pizzeria mit 6 Kühlschränken und ein Eiscafé mit 3"], {0: ({298.0}, None)}),
        ("v", ["Was kostet ein Hotel mit Küche und 15 Kühlgeräten?"], {0: ({224.0}, None)}),
        ("v", ["Was kostet ein Foodtruck mit einem Kühlschrank?"], {0: ({59.0}, None)}),
        ("v", ["Ein Café mit 3 Kühlschränken", "noch zwei Geräte mehr"], {1: ({149.0}, None)}),
        ("g", ["Was kostet das für unsere Bäckerei mit 4 Kühlschränken?", "Und wenn wir noch eine zweite Filiale mit 3 Geräten aufmachen?", "Noch zwei Kühlschränke in der zweiten",
               "Was wäre das jährlich mit 19 % MwSt.?"], {1: ({298.0}, None), 2: ({298.0}, None), 3: ({2980.0, 3546.2, 354.62}, None)}),
        ("g", ["Fallen einmalige Kosten für die Einrichtung an?"], {0: ("any", "**No setup fee, and no hidden fees.**")}),
        ("g", ["Bis wann läuft meine kostenlose Testphase?"], {0: (None, "**Your free trial ends on Dec 12, 2026")}),
        ("g", ["Läuft das Jahresabo nach 12 Monaten einfach weiter?"], {0: (None, "**A 1-year term renews 1 year after the day it starts")}),
        ("g", ["Wie bekommt meine Konditorin auch die SMS-Alarme?"], {0: (None, "Right now an alert text goes to")}),
        # A contract question keeps its own answer ("Verlängert sich der Vertrag automatisch?").
        ("g", ["Verlängert sich der Vertrag automatisch?"], {0: (None, None)}),
    ])


def test_trial_fees_and_renewal_wordings():
    _check([
        ("u", ["what's the last day of my free period"], {0: (None, "**Your free trial ends on Dec 12, 2026: 14 days left.**")}),
        ("u", ["how many extra fridges can I hook up before I pay"], {0: (None, "**4 more sensors on the free trial")}),
        ("v", ["are there any one-off setup fees?"], {0: ("any", "**No setup fee, and no hidden fees.**")}),
        ("v", ["if I go annual, when does it renew"], {0: (None, "**A 1-year term renews 1 year after the day it starts")}),
        # A sensor question after an estimate is about sensors, not a change to the estimate.
        ("u", ["3 restaurants with 4 fridges each", "roughly what does one of those wireless thermometers set me back"], {1: (None, "A basic Wi-Fi sensor is about")}),
    ])


def test_owner_answers_from_the_console():
    _check([
        ("o", ["which person on our team can only look and not change anything"], {0: (None, "**Theo is a viewer.**")}),
        ("o", ["rundown of this month's alarms and who picked each one up"], {0: (None, "**2 alerts this month, and who handled each:**")}),
        ("o", ["what's in it for me when they join"], {0: (None, "**Your referral code is on the Money tab**")}),
        ("o", ["anything still unresolved I need to look at?"], {0: (None, "This one needs you: **Commissary / Prep fridge, bakery**")}),
        ("o", ["switch us to yearly, what's the price"], {0: ({447.0, 4470.0}, "**Paid yearly, your plan would be $4,470 a year**")}),
        ("o", ["how long did it take us to respond to the last alert"], {0: (None, "**Nobody has answered the latest alert yet")}),
    ])


def test_the_version_is_3_67_0():
    # 3.68.0 moved VERSION on; the 3.67.0 entry stays in the changelog.
    assert "## 3.67.0 — 2026-12-07" in (ROOT / "CHANGELOG.md").read_text(encoding="utf-8")
