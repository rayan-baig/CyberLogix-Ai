"""Every load-bearing word known, the rest let be; terms, trial and invoices before any estimate (3.68.0).

Round 45 found one confident wrong figure: "am I locked in for a year if I
sign up" was given a yearly price. It also found plain food price questions
refused for one ordinary word ("our", "busy", "unsere", "teuer"): only 67%
of fresh wordings were priced. The rule that refused them (3.65.0: every
word of a price question must be known) was right for the words that change
a price and wrong for the rest.

Now only the load-bearing words must be known: numbers and number words,
scale words, unit and place nouns, correction, range and negation words,
and the words that change counts or locations ("each", "per", "total",
"more", "another", "except", ...). Any other word, away from a number and
from a place or unit position, is let be; a short list of risky words never
is. Before any estimate, a question about a term, the trial, payment details
or an invoice gets its own answer.

This file holds a seeded filler fuzz over every round 42 to 44 fuzz family
(each conversation's last message with a word put in: a harmless or neutral
word may leave its figure as it was or take it away, a risky word must take
it away), and tests for the round's other fixes.
"""

import random
from pathlib import Path

from tests.test_round33_estimate_chains import money, run_convs
from tests.test_round42_strict_price_grammar import RUNNER, lead_figures
from tests import test_round42_strict_price_grammar as r42
from tests import test_round43_widened_templates_and_readings as r43
from tests import test_round44_location_counts_kinds_and_turns as r44

ROOT = Path(__file__).resolve().parent.parent

# Said at the start or the end of a message: politeness and asides.
EDGE = ["please", "thanks", "cheers", "hi there,", "quick question,", "honestly,", "just wondering,", "hey,", "ok so", "um,",
        "out of interest,", "for budgeting,", "if you don't mind", "thank you!", "hello,"]
EDGE_DE = ["bitte", "danke", "hallo,", "kurze Frage:", "ehrlich gesagt,", "grüß Gott,", "vielen Dank!"]
# Put in anywhere: adjectives, verbs and nouns that say nothing about how many, where, or what is monitored.
NEUTRAL = ["lovely", "busy", "tiny", "little", "shiny", "noisy", "humming", "trusty", "commercial", "upright", "stainless",
           "rented", "leased", "beloved", "cramped", "chilly", "monitor", "track", "watch", "protect", "connect",
           "need", "want", "hope", "wondering", "thinking", "planning", "looking", "budgeting", "question", "mate", "folks",
           "boss", "owner", "manager", "accountant", "budget", "info", "help", "service", "system", "monitoring", "really",
           "basically", "seriously", "actually-ish", "anyway", "kindly", "gorgeous", "family", "independent", "popular",
           "local", "brand", "hipster", "fancy", "humble", "cosy", "modern", "rustic", "awesome", "ok", "yeah", "hmm"]
NEUTRAL_DE = ["teuer", "unsere", "kleines", "kleine", "gemütliche", "Überwachung", "eigentlich", "schöne", "moderne",
              "beliebte", "stehen", "betreiben", "überwachen", "Frage", "Chef", "Inhaber"]
# Words that make a count a different count, a choice, a negation or a doubt about what is counted: put in right before
# or after a number, no figure may stand ("not 6", "6 or", "6 broken fridges", "except 6").
RISKY = ["not", "never", "or", "minus", "except", "without", "between", "half", "twice", "broken",
         "spare", "unused", "empty", "few", "several", "couple", "nor", "excluding"]
RISKY_DE = ["nicht", "kein", "keine", "oder", "zwischen", "außer", "ohne", "halb", "kaputte"]
# An approximate or planned count ("about 6", "rund 11", "3 future bakeries") is priced at the count said, as before
# 3.68.0: put in beside a number, the figure may stay as it was, or go.
HEDGE = ["maybe", "about", "around", "roughly", "approximately", "approx", "nearly", "almost", "possibly", "perhaps",
         "planned", "future", "max", "upto"]
HEDGE_DE = ["ungefähr", "etwa", "rund", "fast", "vielleicht", "maximal", "geplante", "künftige"]
NUMBER = ("one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "a dozen",
          "eins", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun", "zehn", "zwölf")

GERMAN = ("mit", "je", "und", "Kühl", "kühl", "Gefrier", "Filiale", "Bäckerei", "Apotheke", "was kostet", "monatlich", "jährlich",
          "Standort", "zwei", "drei", "vier", "fünf")


def _german(text):
    return any(w in text for w in GERMAN) and not any(w in text.lower().split() for w in ("with", "each", "and", "the", "a"))


def _put(rnd, text, word, where):
    ws = text.split()
    if where == "number":
        # A count, never a rate ("20% VAT").
        at = [k for k, w in enumerate(ws) if (any(ch.isdigit() for ch in w) and "%" not in w and not (k + 1 < len(ws) and ws[k + 1].startswith("%")))
              or w.lower().strip(",.?:;") in NUMBER]
        if not at:
            return None
        k = rnd.choice(at) + rnd.choice([0, 1])
    else:
        k = rnd.randint(0, len(ws)) if where == "anywhere" else rnd.choice([0, len(ws)])
    return " ".join(ws[:k] + [word] + ws[k:])


def filler_cases(seed=4545, per_module=520):
    """[(page, turns, checks, family, kind)]: each conversation of a sample of the round 42 to 44 fuzzes with one word put
    into its last message. kind is "edge" (at its start or end) or "neutral" (anywhere): its figure may stay as it was,
    or go; or "risky" (right before or after a number): no figure."""
    rnd = random.Random(seed)
    out = []
    for mod in (r42, r43, r44):
        cases = mod.fuzz_cases()
        rnd.shuffle(cases)
        for at, turns, checks, family in cases[:per_module]:
            last = turns[-1]
            de = _german(last)
            roll = rnd.random()
            kind = "edge" if roll < 0.2 else "neutral" if roll < 0.6 else "hedge" if roll < 0.7 else "risky"
            pool = {"edge": EDGE_DE if de else EDGE, "neutral": NEUTRAL_DE if de else NEUTRAL, "hedge": HEDGE_DE if de else HEDGE,
                    "risky": RISKY_DE if de else RISKY}[kind]
            word = rnd.choice(pool)
            said = _put(rnd, last, word, {"edge": "edge", "neutral": "anywhere", "hedge": "number", "risky": "number"}[kind])
            if said is None:
                kind, word = "neutral", rnd.choice(NEUTRAL_DE if de else NEUTRAL)
                said = _put(rnd, last, word, "anywhere")
            how, ok = checks[-1]
            if how == "leak":
                ok = ok[0]
            out.append((at, turns[:-1] + [said], checks[:-1] + [(how, set() if kind == "risky" else set(ok))], f"{mod.__name__[-9:]}:{family}", kind, word))
    return out


def _filler_run(cases):
    got = run_convs(RUNNER, [{"at": at, "turns": t} for at, t, *_ in cases], timeout=900)
    wrong, priced, asked = [], {}, {}
    for (at, t, checks, family, kind, word), said in zip(cases, got):
        answer = said[-1]
        asked[kind] = asked.get(kind, 0) + 1
        figs = lead_figures(answer["text"])
        if not figs:
            continue
        priced[kind] = priced.get(kind, 0) + 1
        ok = checks[-1][1]
        if not figs <= {round(v, 2) for v in ok}:
            wrong.append(f"{at} [{family} {kind} {word!r}] {t[-1]!r} (after {t[:-1]}) -> {sorted(figs)}, want "
                         f"{sorted(money(v) for v in ok) if ok else 'no figure'}: {answer['text'][:160]}")
    return wrong, priced, asked


def test_filler_fuzz_a_word_put_in_never_changes_a_figure():
    cases = filler_cases()
    assert len(cases) >= 1500, len(cases)
    wrong, priced, asked = _filler_run(cases)
    assert wrong == [], f"{len(wrong)} wrong of {len(cases)}:\n" + "\n".join(wrong[:40])
    # At 3.68.0 (last messages priced of asked): edge 180 of 318, neutral 213 of 728, hedge 24 of 116, risky 0 of 398,
    # and none wrong. On 3.67.0 the same 1,560 gave edge 170, neutral 170, risky 46 priced, and 58 wrong (most of them a
    # risky word read past). Most of the rest are asked because the conversation they were put into is asked anyway.
    floors = {"edge": 165, "neutral": 195}
    short = {k: (priced.get(k, 0), asked.get(k, 0)) for k, low in floors.items() if priced.get(k, 0) < low}
    assert short == {}, (short, priced, asked)


# ---------------------------------------------------------------- the round's own messages

def _check(rows):
    r44._check(rows)


def test_plain_food_wordings_with_ordinary_words_are_priced():
    _check([
        ("v", ["how much for our busy little bakery with 4 fridges"], {0: ({149.0}, None)}),
        ("v", ["what would it cost to monitor the 3 fridges in my cafe please"], {0: ({59.0}, None)}),
        ("v", ["my lovely family-run deli has 2 fridges, what's the monthly price"], {0: ({59.0}, None)}),
        ("v", ["keep an eye on 12 fridges at our restaurant, how much"], {0: ({179.0}, None)}),
        ("v", ["a hotel kitchen running 22 fridges, what's the price"], {0: ({329.0}, None)}),
        ("v", ["8 fridges including 3 freezers at my restaurant, cost?"], {0: ({149.0}, None)}),
        ("v", ["15 fridges over 3 cafés, 5 each"], {0: ({447.0}, None)}),
        ("v", ["price for 3 fridges/freezers at my cafe"], {0: ({59.0}, None)}),
        ("v", ["a cafe with 4 fridges/freezers and a bakery with 2"], {0: ({298.0}, None)}),
        ("v", ["we're a 3-person café with 2 fridges"], {0: ({59.0}, None)}),
        # The risky words still refuse, and an unknown noun where a place or unit goes is never read past.
        ("v", ["how much for our bakery with 4 broken fridges"], {0: (None, None)}),
        ("v", ["a cafe with not 4 fridges"], {0: (None, None)}),
        ("v", ["a gizmo with 4 fridges"], {0: (None, None)}),
        ("v", ["how much is it for 0 fridges lol"], {0: (None, None)}),
        ("v", ["cafe with 1 fridge/freezer"], {0: (None, "**“fridge/freezer” could be one unit or two")}),
        ("v", ["a café with 4 and a site with 6"], {0: (None, "**I couldn't tell what kind of place “site” is")}),
        # A signed-out console counts fridges in a message as an estimate, never "Sign in to see your fridges".
        ("v", ["a hotel kitchen running 22 fridges"], {0: ({329.0}, None)}),
    ])


def test_german_load_bearing_words_places_and_follow_ups():
    _check([
        ("v", ["Was kostet die Überwachung für unsere kleine Eisdiele mit 2 Kühltruhen?"], {0: ({59.0}, None)}),
        ("v", ["Wir haben 2 Gaststätten, in jeder stehen 5 Kühlschränke"], {0: ({298.0}, None)}),
        ("v", ["Was kostet ein Biergarten mit 6 Kühlschränken?"], {0: ({149.0}, None)}),
        ("v", ["Ein Kaffeehaus mit 3 Kühlschränken"], {0: ({59.0}, None)}),
        ("v", ["Wir haben 3 Cafés mit je 4 Kühlschränken", "doch lieber 3 Cafés mit je 2"], {1: ({447.0}, None)}),
        ("p", ["Wir haben 3 Cafés mit je 4 Kühlschränken", "doch je 6"], {1: ({447.0}, None)}),
        ("v", ["Ein Café mit 3 Kühlschränken", "und mit 19 Prozent MwSt?"], {1: ({59.0, 70.21}, "**$59 a month plus 19% tax is $70.21 a month**")}),
        ("v", ["1.200 Kühlschränke in 100 Restaurants, je 12"], {0: (None, None)}),
        ("v", ["Café mit 5 Kühlschränken/Gefrierschränken"], {0: ({149.0}, None)}),
        ("u", ["Wann läuft der kostenlose Test ab?"], {0: (None, "**Your free trial ends on Dec 12, 2026")}),
        ("u", ["Muss ich während der Testphase Zahlungsdaten hinterlegen?"], {0: (None, "**The free trial takes no card.**")}),
        ("u", ["Wie schnell komme ich wieder raus, wenn es mir nicht gefällt?"], {0: (None, "No lock-in")}),
        ("u", ["bin ich an einen Vertrag gebunden?"], {0: (None, "No lock-in")}),
    ])


def test_a_bare_number_after_one_location_is_its_new_count():
    _check([
        ("v", ["a pharmacy with 10 fridges", "actually 13"], {1: ({244.0}, None)}),
        ("v", ["a pharmacy with 10 fridges", "13 not 10"], {1: ({244.0}, None)}),
        ("v", ["a pharmacy with 10 fridges", "I meant 13"], {1: ({244.0}, None)}),
        ("v", ["a chemist with 6 fridges", "protect actually 13 fridges"], {1: ({244.0}, None)}),
        ("v", ["a cafe with 3 fridges", "add a third freezer"], {1: ({149.0}, None)}),
        ("v", ["a cafe with 3 fridges", "add another fridge"], {1: ({149.0}, None)}),
        ("v", ["a cafe with 3 fridges", "add a 12th fridge"], {1: ({15.0, 179.0}, None)}),
        ("v", ["a cafe with 6 fridges", "sorry I meant 8 not 6"], {1: ({149.0}, None)}),
        ("v", ["a cafe with 2 fridges", "5 actually"], {1: ({149.0}, None)}),
        ("v", ["a cafe with 3 fridges", "and if we add a third freezer?"], {1: ({149.0}, None)}),
        ("v", ["a restaurant with 9 fridges", "make that 12 units total"], {1: ({179.0}, None)}),
        ("v", ["a restaurant with 9 fridges", "same again but yearly"], {1: ({149.0, 1490.0}, "**9 fridges or freezers at one location: Growth, $1,490 a year.**")}),
        ("v", ["a taqueria with 3 fridges and a pharmacy next door with 3", "same again but yearly"], {1: ({348.0, 3480.0}, None)}),
        ("v", ["a cafe with 3 fridges", "between 6 and 9 then"], {1: ({149.0}, None)}),
        ("v", ["a cafe with 3 fridges", "between 2 and 14 then"], {1: (None, None)}),
        # A location count said before stays: three cafés, then "actually 13", is no single location.
        ("v", ["3 cafes with 4 fridges each", "actually 13"], {1: (None, None)}),
    ])


def test_terms_trial_and_invoices_before_any_estimate():
    _check([
        ("u", ["am I locked in for a year if I sign up"], {0: (None, "No lock-in")}),
        ("u", ["how long is the contract"], {0: (None, "No lock-in")}),
        ("u", ["do I have to commit to a year"], {0: (None, "No lock-in")}),
        ("v", ["how much for 4 fridges at my cafe", "is there a minimum term if I go yearly"], {1: (None, "No lock-in")}),
        ("v", ["what's the shortest commitment I can sign up for?"], {0: (None, "No lock-in")}),
        ("u", ["on which date does my free period stop"], {0: (None, "**Your free trial ends on Dec 12, 2026")}),
        ("v", ["say I start the trial this afternoon, what's the last day of it"], {0: (None, "**Signed up on")}),
        ("v", ["if I sign up on 10 January when does my trial finish"], {0: (None, "**Signed up on")}),
        ("u", ["is there a cap on sensors while I'm trialling"], {0: (None, "**The free trial lasts 14 days for up to 5 sensors.**")}),
        ("v", ["how many sensors can I connect while trialling"], {0: (None, "**The free trial lasts 14 days for up to 5 sensors.**")}),
        ("u", ["do I need to put in payment details during the trial"], {0: (None, "**No: the free trial takes no card.**")}),
        ("o", ["what was invoice CLX-2026-0001 for"], {0: ("any", "**Invoice CLX-2026-0001: $447, issued")}),
        ("o", ["CLX-2026-0001"], {0: ("any", "**Invoice CLX-2026-0001: $447")}),
        ("o", ["tell me about invoice CLX-2026-0007"], {0: (None, "**No invoice CLX-2026-0007 on this account.**")}),
        ("u", ["invoice CLX-2026-0001?"], {0: (None, "**No invoice CLX-2026-0001 on this account: you're on the free trial")}),
        ("v", ["what was invoice CLX-2026-0001 for"], {0: (None, "**Invoices are in the console")}),
        # A price asked with it is still the price.
        ("v", ["how much if I commit to a year for a cafe with 2 fridges"], {0: ({590.0}, None)}),
    ])


def test_owner_answers_from_the_console():
    _check([
        ("o", ["is there anybody with view-only access on our account"], {0: (None, "**Theo is a viewer.**")}),
        ("o", ["going yearly instead of monthly would knock off how much"], {0: ("any", "**Paying yearly would save you $894 a year**")}),
        ("o", ["whose turn is it to be on call at the moment", "who takes over from them"], {1: (None, "On call now: **Morgan**")}),
        ("o", ["if I add 3 fridges at the commissary does my price change"], {0: ({447.0}, "**Commissary with 10 units: Growth, $447 a month (no change).**")}),
        # "who's next after that" after a handover still goes one further.
        ("o", ["who's on call after Morgan", "and who's next after that"], {1: (None, None)}),
    ])


def test_a_refusal_is_two_short_sentences_and_the_calculator():
    rows = [("v", ["a gizmo with 4 fridges"]), ("v", ["a cafe with 4 fridges lol jk"]), ("v", ["between 2 and 5 fridges at my creperie"]),
            ("v", ["3 cafes with 4 fridges each", "what's the weather like", "and the gizmo?"]), ("v", ["a café with 4 and a site with 6"]),
            ("v", ["20 fridges between 3 cafes"])]
    got = r44._ask(rows)
    bad = []
    for (at, t), said in zip(rows, got):
        a = said[-1]["text"]
        if "won't guess" not in a and "won't pick" not in a:
            # Not a refusal (a figure, or another topic's answer): only never the estimate before it.
            if "estimate before it was" in a:
                bad.append(f"{t[-1]!r}: {a!r}")
            continue
        body = a.replace("**", "")
        sentences = [x for x in __import__("re").split(r"(?<=[.!?])\s+(?=[A-Z“\"(])", body) if x.strip()]
        if "price calculator" not in a or len(sentences) > 2 or "estimate before it was" in a or "\n\n" in a.strip():
            bad.append(f"{t[-1]!r}: {a!r}")
    assert bad == [], "\n".join(bad)


def test_the_version_is_3_68_0():
    # 3.69.0 moved VERSION on; the 3.68.0 entry stays in the changelog.
    assert "## 3.68.0 — 2026-12-07" in (ROOT / "CHANGELOG.md").read_text(encoding="utf-8")
