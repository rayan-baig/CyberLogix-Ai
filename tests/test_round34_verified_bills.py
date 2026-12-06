"""Every money answer checked before it is shown (3.57.0).

An independent reviewer still found four confidently wrong bills in two
chains: an estate asked about inside a currency question ("how much after
the trial for 1 cafe with 2 fridges, in pounds") was never kept, so "add a
second cafe with 12 fridges" spread 12 over two cafés and "yearly for
that" said "6 and 6"; "two more cafes with 4 each" started a new estate
of four, dropping the 2 and the 12, and the tax went on the wrong bill.

More wordings would not have closed that door. Pilot now holds every
answer that leads with a figure to one last check (verify34): the estate
it describes is the estate it priced, every number in the question is
placed on it, locations added keep the ones there were, and a total is
never shared out over a location whose count isn't known. What fails is
read again from the estimate before it, or handed off honestly.

This file generates over eight hundred chains (round 33's grid, chains
that start with an answer that isn't a price, and chains that add groups
of locations), asks each on a visitor's, a trial's or the demo owner's
page, and holds every figure to pricing.quote_monthly. It also holds an
unseen batch of follow-up wordings, scored once before anything was put
right, and the other fixes of the round.
"""

import re
from pathlib import Path

from tests.test_round33_estimate_chains import OWNER, _ask, figure, grid_cases, lead

ROOT = Path(__file__).resolve().parent.parent
PILOT = (ROOT / "static" / "pilot-kryozyn.js").read_text()
PLACES = ["v", "p", "h", "s", "t", "g"]
HANDOFF = re.compile(r"won't guess|can't tell|built-in answer|isn't built in")


# ---------------------------------------------------------------- the reviewer's two chains

def test_the_reviewers_two_chains_get_the_right_bills():
    convs = [
        {"at": "t", "turns": ["how much after the trial for 1 cafe with 2 fridges, in pounds", "what if i add a second cafe with 12 fridges", "yearly for that"]},
        {"at": "v", "turns": ["price for my cafe with 2 fridges", "and a second cafe with 12 fridges", "two more cafes with 4 each", "per year with 20% vat"]},
    ]
    a, b = _ask(convs)
    # A: the currency question answers the price too, and keeps the estate.
    assert "$59 a month" in lead(a[0]["text"]) and "US dollars" in lead(a[0]["text"]), lead(a[0]["text"])
    assert "$328 a month" in lead(a[1]["text"]) and "That is for 2 and 12" in lead(a[1]["text"]), lead(a[1]["text"])
    assert "$3,280 a year" in lead(a[2]["text"]) and "That is for 2 and 12" in lead(a[2]["text"]), lead(a[2]["text"])
    assert "6 and 6" not in a[2]["text"]
    # B: the two more cafés go on the 2 and the 12.
    assert "$59 a month" in lead(b[0]["text"])
    assert "$328 a month" in lead(b[1]["text"])
    assert "$626 a month" in lead(b[2]["text"]) and "That is for 2, 12, 4 and 4" in lead(b[2]["text"]), lead(b[2]["text"])
    assert "$7,512 a year" in lead(b[3]["text"]), lead(b[3]["text"])
    assert figure([2, 12]) == "$328 a month" and figure([2, 12], yearly=True) == "$3,280 a year"
    assert figure([2, 12, 4, 4]) == "$626 a month" and figure([2, 12, 4, 4], yearly=True, tax=20) == "$7,512 a year"


def test_the_three_that_must_be_priced_not_handed_off():
    convs = [
        {"at": "v", "turns": ["6 restaurants each with 10 fridges", "add another 2 with 14 fridges each"]},
        {"at": "o", "turns": ["what if we closed harbourside", "and add 2 sites with 10 each instead"]},
        {"at": "p", "turns": ["restaurant with 6 fridges", "and yearly?", "what about two of those"]},
    ]
    a, b, c = _ask(convs)
    assert figure([10] * 6 + [14, 14]) == "$1,192.80 a month"
    assert "$1,192.80 a month" in lead(a[1]["text"]), lead(a[1]["text"])
    assert figure([7, 6, 10, 10]) == "$596 a month"
    assert "$596 a month" in lead(b[1]["text"]), lead(b[1]["text"])
    assert figure([6, 6]) == "$298 a month"
    assert "$298 a month" in lead(c[2]["text"]) and "$2,980 a year" in lead(c[2]["text"]), lead(c[2]["text"])
    for said in (a, b, c):
        assert not HANDOFF.search(lead(said[-1]["text"]))


def test_an_estate_is_described_from_the_list_it_priced():
    convs = [
        {"at": "v", "turns": ["go down to 4 locations total, all with 10"]},
        {"at": "o", "turns": ["go down to 4 locations total, all with 10"]},
        {"at": "v", "turns": ["add a second cafe with 5 fridges"]},
        {"at": "o", "turns": ["add a second cafe with 5 fridges"]},
    ]
    vis, own, second, own2 = _ask(convs)
    # 4 locations with 10 at each is 40 units, never "10 fridges".
    assert "$596 a month" in lead(vis[0]["text"]) and "40 fridges or freezers across 4 locations" in lead(vis[0]["text"]), lead(vis[0]["text"])
    assert "$596 a month" in lead(own[0]["text"]) and "10, 10, 10 and 10" in lead(own[0]["text"]), lead(own[0]["text"])
    # A second café whose first has no count said: handed off, never "5 fridges across 2 locations".
    for said in (second, own2):
        head = lead(said[0]["text"])
        assert HANDOFF.search(head), head
        assert "5 fridges or freezers across 2 locations" not in head


def test_a_status_answer_counts_the_whole_estate():
    (said,) = _ask([{"at": "o", "turns": ["which fridge is hottest", "in celsius pls"]}])
    text = said[1]["text"]
    assert "The other 6 are within their limits" not in text, text
    assert "8.1°C" in text


# ---------------------------------------------------------------- the grid

FIRST = [
    # (words, counts, non-price first answer?)
    ("price for my cafe with {a} fridges", lambda a, b: [a], False),
    ("how much after the trial for 1 cafe with {a} fridges, in pounds", lambda a, b: [a], True),
    ("2 shops, one has {a} fridges the other {b}, price?", lambda a, b: [a, b], False),
    ("can i pay in euros? 2 cafes, one with {a} fridges and one with {b}, how much", lambda a, b: [a, b], True),
    ("3 cafes with {a} fridges each", lambda a, b: [a, a, a], False),
    ("what does it cost in pounds for a cafe with {a} fridges", lambda a, b: [a], True),
]
GROUPS = [
    # (words, the counts added)
    ("two more cafes with {k} each", lambda k: [k, k]),
    ("add another 2 with {k} fridges each", lambda k: [k, k]),
    ("and 3 more locations with {k} fridges each", lambda k: [k, k, k]),
    ("plus 2 more sites, each with {k}", lambda k: [k, k]),
    ("add 2 sites with {k} each", lambda k: [k, k]),
    ("and another cafe with {k} fridges", lambda k: [k]),
    ("what if i add a cafe with {k} fridges", lambda k: [k]),
    ("and one more shop with {k}", lambda k: [k]),
]
PAIRS = [(2, 12), (3, 9), (5, 14), (1, 11), (8, 4), (10, 13), (6, 6), (12, 2), (4, 15), (9, 1)]
KS = [4, 12, 7, 10, 15, 2, 11, 6]
YEARLY = ["per year?", "and yearly?", "what's that a year", "and paid annually?", "how much yearly"]
TAX = ["with {r}% vat", "plus {r}% sales tax", "and with {r}% gst", "add {r}% tax"]
RATES = [20, 8.875, 7, 10, 19, 5, 13, 6.5]


def new_grid():
    cases = []
    n = 0
    for fi, (start, counts_of, other) in enumerate(FIRST):
        for pi, (a, b) in enumerate(PAIRS):
            base = counts_of(a, b)
            for gi, (words, added) in enumerate(GROUPS):
                k = KS[(pi + gi) % len(KS)]
                after = base + added(k)
                at = PLACES[n % len(PLACES)]
                r = RATES[(fi + pi + gi) % len(RATES)]
                turns = [start.format(a=a, b=b), words.format(k=k), YEARLY[n % len(YEARLY)], TAX[n % len(TAX)].format(r=r)]
                cases.append({"at": at, "turns": turns, "other": other,
                              "want": [figure(base), figure(after), figure(after, yearly=True), figure(after, yearly=True, tax=r)]})
                n += 1
    # The demo owner: a location closed, then a group added.
    for x in (2, 4, 10, 12, 15):
        for ci, (close, left) in enumerate([("what if we closed harbourside", [7, 6]), ("what if we closed old mill", [7, 7])]):
            words, added = GROUPS[(x + ci) % 5]
            after = left + added(x)
            r = RATES[(x + ci) % len(RATES)]
            cases.append({"at": "oy"[(x + ci) % 2], "turns": [close, words.format(k=x), YEARLY[ci], TAX[ci].format(r=r)], "other": False,
                          "want": [figure(left), figure(after), figure(after, yearly=True), figure(after, yearly=True, tax=r)]})
    # The demo owner: a fourth location, then a group added.
    for x in (3, 9, 14):
        for gi in range(5):
            words, added = GROUPS[gi]
            k = KS[(x + gi) % len(KS)]
            four = OWNER + [x]
            after = four + added(k)
            cases.append({"at": "oy"[(x + gi) % 2], "turns": [f"what if we open a 4th restaurant with {x} fridges", words.format(k=k), "and yearly?"], "other": False,
                          "want": [figure(four), figure(after), figure(after, yearly=True)]})
    return cases


def test_over_eight_hundred_chains_are_priced_as_pricing_quote_monthly_prices_them():
    fresh = new_grid()
    old = grid_cases()
    cases = fresh + [{**c, "other": False} for c in old]
    assert len(cases) >= 800, len(cases)
    assert sum(1 for c in fresh if c["other"]) >= 100
    answers = _ask(cases)
    wrong = []
    figures = 0
    for case, said in zip(cases, answers):
        for k, (want, got) in enumerate(zip(case["want"], said)):
            figures += 1
            head = lead(got["text"])
            topics = ("quote", "tax", "currency") if k == 0 and case["other"] else ("quote", "tax")
            if got["topic"] not in topics or want not in head:
                wrong.append(f"[{case['at']}] {case['turns'][:k + 1]!r}: want {want}, got {got['topic']}: {head[:160]!r}")
            elif k > 0 and "That is for" not in head:
                wrong.append(f"[{case['at']}] {case['turns'][k]!r}: the lead does not say the sites it is for: {head[:160]!r}")
    assert not wrong, f"{len(wrong)} of {figures} figures wrong:\n" + "\n".join(wrong[:40])


def test_every_estate_said_adds_up():
    """(a) on the whole grid: "N fridges or freezers across L locations (a, b, c)" and "That is for a, b and c" agree."""
    cases = new_grid()[::3]
    answers = _ask(cases)
    bad = []
    for case, said in zip(cases, answers):
        for got in said:
            head = lead(got["text"])
            listed = re.search(r"That is for ([\d, and]+) fridges or freezers at the (\d+) locations", head)
            total = re.search(r"\*\*(\d[\d,]*) fridges or freezers across (\d+) locations", head)
            if listed:
                nums = [int(x) for x in re.findall(r"\d+", listed.group(1))]
                if len(nums) != int(listed.group(2)):
                    bad.append(head[:200])
                if total and (sum(nums) != int(total.group(1).replace(",", "")) or len(nums) != int(total.group(2))):
                    bad.append(head[:200])
    assert not bad, "\n".join(bad[:20])


# ---------------------------------------------------------------- the unseen batch
#
# 120 follow-up wordings written before they were scored, none of them a
# wording the code had been written against, with the final check
# (verify34) in place but before any of them was put right. Scored once
# as they stood: 101 right, 7 honest hand-offs, 12 wrong figures. One of
# the twelve was the label's mistake, not Pilot's ("and another
# restaurant with 11" after five restaurants is six locations; the label
# had seven, and Pilot's $819.60 was right), so 102, 7 and 11. The eleven
# were one fault: on a trial or the demo owner's page, locations added
# with no "and" ("add 1 more shop with 20 fridges") went on the
# account's own units instead of the estimate being built. Put right:
# locations added go on from an estimate being built, and on the
# account's own as before when the account is said ("if we open 3 new
# sites"). Four labels were widened after the score, not to pass: after
# a what-if on the demo owner's own estate ("what if we closed old
# mill"), "two more restaurants with 5 each" with no "and" may be on the
# what-if or on the account as it is; the answer names the locations it
# priced, so either reading is plain, and either figure is accepted.

UNSEEN_STARTS = {
    "A": ("cafe with 3 fridges, how much", [3]),
    "B": ("2 restaurants, one with 6 fridges and one with 11", [6, 11]),
    "C": ("4 shops with 5 fridges each", [5, 5, 5, 5]),
    "D": ("how much in euros for one bakery with 8 fridges", [8]),
    "E": ("3 sites: 2, 9 and 13 fridges", [2, 9, 13]),
    "F": ("5 restaurants each with 10 fridges", [10] * 5),
    "o1": ("what if we closed old mill", [7, 7]),
    "o2": ("what if we open a 4th restaurant with 8 fridges", OWNER + [8]),
}
UNSEEN = [
    ("A", "v", ["two more cafes with 5 each"], [3, 5, 5], False, None),
    ("A", "p", ["and another 2 with 9 fridges each"], [3, 9, 9], False, None),
    ("A", "h", ["add 3 cafes with 4 each"], [3, 4, 4, 4], False, None),
    ("A", "s", ["and a second one with 12"], [3, 12], False, None),
    ("A", "t", ["what if we opened 2 more, each with 6"], [3, 6, 6], False, None),
    ("A", "g", ["plus another cafe with 10 fridges"], [3, 10], False, None),
    ("A", "v", ["and two of those?"], [3, 3], False, None),
    ("A", "p", ["what about three of them"], [3, 3, 3], False, None),
    ("A", "h", ["and if it had 7 fridges instead"], [7], False, None),
    ("A", "s", ["what would that be over a year"], [3], True, None),
    ("A", "t", ["inc 20% vat?"], [3], False, 20),
    ("A", "g", ["add a second cafe with 4 and a third with 14"], [3, 4, 14], False, None),
    ("A", "v", ["and 2 more cafes with 3 fridges each, yearly"], [3, 3, 3], True, None),
    ("A", "p", ["make it 4 fridges"], [4], False, None),
    ("A", "h", ["another two cafes, 8 fridges in each"], [3, 8, 8], False, None),
    ("B", "v", ["two more restaurants with 7 each"], [6, 11, 7, 7], False, None),
    ("B", "p", ["add another 3 with 10 fridges each"], [6, 11, 10, 10, 10], False, None),
    ("B", "h", ["what if we add 2 sites with 12 each"], [6, 11, 12, 12], False, None),
    ("B", "s", ["and one more with 4"], [6, 11, 4], False, None),
    ("B", "t", ["plus a third restaurant with 15 fridges"], [6, 11, 15], False, None),
    ("B", "g", ["what if the second had 8"], [6, 8], False, None),
    ("B", "v", ["and if both had 9"], [9, 9], False, None),
    ("B", "p", ["drop the first one"], [11], False, None),
    ("B", "h", ["annual price please"], [6, 11], True, None),
    ("B", "s", ["with 8.25% tax"], [6, 11], False, 8.25),
    ("B", "t", ["and 2 more at the first"], [8, 11], False, None),
    ("B", "g", ["add 2 restaurants, 5 fridges each"], [6, 11, 5, 5], False, None),
    ("B", "v", ["how about 3 more with 6 fridges apiece"], [6, 11, 6, 6, 6], False, None),
    ("B", "p", ["and if we opened another two with 11 each"], [6, 11, 11, 11], False, None),
    ("B", "h", ["what if we had a third one with 6"], [6, 11, 6], False, None),
    ("C", "v", ["two more shops with 8 each"], [5] * 4 + [8, 8], False, None),
    ("C", "p", ["add another 2 with 5"], [5] * 6, False, None),
    ("C", "h", ["and 3 more shops with 12 fridges each"], [5] * 4 + [12] * 3, False, None),
    ("C", "s", ["what if one of them had 9"], [5, 5, 5, 9], False, None),
    ("C", "t", ["close two of them"], [5, 5], False, None),
    ("C", "g", ["what about 6 of them"], [5] * 6, False, None),
    ("C", "v", ["and if they all had 11"], [11] * 4, False, None),
    ("C", "p", ["plus one more shop with 3"], [5] * 4 + [3], False, None),
    ("C", "h", ["per year with 7% tax"], [5] * 4, True, 7),
    ("C", "s", ["add 1 more shop with 20 fridges"], [5] * 4 + [20], False, None),
    ("C", "t", ["and two extra shops with 6 each"], [5] * 4 + [6, 6], False, None),
    ("C", "g", ["what about if we had 3"], [5, 5, 5], False, None),
    ("C", "v", ["make the last one 14"], [5, 5, 5, 14], False, None),
    ("D", "v", ["and a second bakery with 3 fridges"], [8, 3], False, None),
    ("D", "p", ["two more bakeries with 8 each"], [8, 8, 8], False, None),
    ("D", "h", ["and yearly?"], [8], True, None),
    ("D", "s", ["add another 2 with 12 fridges each"], [8, 12, 12], False, None),
    ("D", "t", ["what if it had 13"], [13], False, None),
    ("D", "g", ["with 19% mwst"], [8], False, 19),
    ("D", "v", ["and what about two of those"], [8, 8], False, None),
    ("D", "p", ["plus 4 more fridges"], [12], False, None),
    ("D", "h", ["add 2 bakeries with 2 fridges each"], [8, 2, 2], False, None),
    ("D", "s", ["and one more bakery with 10"], [8, 10], False, None),
    ("E", "v", ["two more sites with 3 each"], [2, 9, 13, 3, 3], False, None),
    ("E", "p", ["add another 2 with 10 fridges each"], [2, 9, 13, 10, 10], False, None),
    ("E", "h", ["what if the middle one had 11"], [2, 11, 13], False, None),
    ("E", "s", ["close the last one"], [2, 9], False, None),
    ("E", "t", ["and if the first had 6 more"], [8, 9, 13], False, None),
    ("E", "g", ["yearly with 20% vat"], [2, 9, 13], True, 20),
    ("E", "v", ["plus one more site with 9"], [2, 9, 13, 9], False, None),
    ("E", "p", ["what about 2 more sites with 1 fridge each"], [2, 9, 13, 1, 1], False, None),
    ("E", "h", ["and a 4th with 7"], [2, 9, 13, 7], False, None),
    ("E", "s", ["add 3 locations with 4 each"], [2, 9, 13, 4, 4, 4], False, None),
    ("E", "t", ["make them all 10"], [10, 10, 10], False, None),
    ("F", "v", ["add another 2 with 14 fridges each"], [10] * 5 + [14, 14], False, None),
    ("F", "p", ["two more restaurants with 10 each"], [10] * 7, False, None),
    ("F", "h", ["and 3 more with 12 each"], [10] * 5 + [12] * 3, False, None),
    ("F", "s", ["what if one of them had 15"], [10] * 4 + [15], False, None),
    ("F", "t", ["drop one"], [10] * 4, False, None),
    ("F", "g", ["and yearly"], [10] * 5, True, None),
    ("F", "v", ["plus 10% tax"], [10] * 5, False, 10),
    ("F", "p", ["what about 8 of them"], [10] * 8, False, None),
    ("F", "h", ["add 2 sites with 6 each"], [10] * 5 + [6, 6], False, None),
    ("F", "s", ["and another restaurant with 11"], [10] * 5 + [11], False, None),
    ("o1", "o", ["and add 2 sites with 10 each instead"], [7, 7, 10, 10], False, None),
    ("o1", "y", ["two more restaurants with 5 each"], ([7, 7, 5, 5], OWNER + [5, 5]), False, None),
    ("o1", "o", ["and yearly?"], [7, 7], True, None),
    ("o1", "y", ["plus another 2 with 12 fridges each"], [7, 7, 12, 12], False, None),
    ("o1", "o", ["with 20% vat"], [7, 7], False, 20),
    ("o1", "y", ["and one more with 9"], [7, 7, 9], False, None),
    ("o2", "o", ["two more restaurants with 6 each"], (OWNER + [8, 6, 6], OWNER + [6, 6]), False, None),
    ("o2", "y", ["add another 2 with 11 fridges each"], (OWNER + [8, 11, 11], OWNER + [11, 11]), False, None),
    ("o2", "o", ["make that 12 instead"], OWNER + [12], False, None),
    ("o2", "y", ["and a 5th with 3"], OWNER + [8, 3], False, None),
    ("o2", "o", ["per year?"], OWNER + [8], True, None),
    ("o2", "y", ["plus 2 sites with 10 each"], OWNER + [8, 10, 10], False, None),
    (None, "v", ["6 restaurants each with 10 fridges", "add another 2 with 14 fridges each"], [10] * 6 + [14, 14], False, None),
    (None, "p", ["restaurant with 6 fridges", "and yearly?", "what about two of those"], [6, 6], True, None),
    (None, "t", ["prices in pounds for a cafe with 2 fridges?", "and a second cafe with 9"], [2, 9], False, None),
    (None, "s", ["how much in euros for 2 shops with 4 and 7 fridges", "add another shop with 12"], [4, 7, 12], False, None),
    (None, "g", ["can i pay in pounds for 1 cafe with 3 fridges", "two more cafes with 5 each"], [3, 5, 5], False, None),
    (None, "h", ["is it in dollars? 1 restaurant with 11 fridges", "and yearly"], [11], True, None),
    (None, "v", ["cafe with 4 fridges", "add 2 more cafes with 4 each", "with 20% vat"], [4, 4, 4], False, 20),
    (None, "p", ["2 shops with 3 and 5 fridges", "and two more shops with 10 each", "yearly?"], [3, 5, 10, 10], True, None),
    (None, "h", ["3 cafes with 6 each", "plus another 2 with 13 each", "per annum"], [6, 6, 6, 13, 13], True, None),
    (None, "s", ["deli with 2 fridges", "and a second deli with 14", "and a third with 3"], [2, 14, 3], False, None),
    (None, "t", ["pub with 5 fridges", "two more pubs with 5 each", "what if the last had 12"], [5, 5, 12], False, None),
    (None, "g", ["bar with 9 fridges", "add another 3 with 2 each", "drop the first one"], [2, 2, 2], False, None),
    (None, "v", ["2 cafes, first has 4 fridges and the second has 10", "two more with 6 each"], [4, 10, 6, 6], False, None),
    (None, "p", ["4 restaurants with 8 fridges each", "add 2 sites with 15 each", "yearly"], [8] * 4 + [15, 15], True, None),
    (None, "h", ["a shop with 1 fridge", "and 2 more shops with 1 fridge each"], [1, 1, 1], False, None),
    (None, "s", ["cafe w/ 3 fridges", "plus 2 more cafes w/ 3 each"], [3, 3, 3], False, None),
    (None, "t", ["one restaurant with 12 fridges", "and another one with 12"], [12, 12], False, None),
    (None, "g", ["2 bakeries with 6 fridges each", "add a third with 9", "add 2 more with 2 each"], [6, 6, 9, 2, 2], False, None),
    (None, "v", ["how much in pounds for 3 cafes with 2, 5 and 8 fridges", "and 2 more with 7 each"], [2, 5, 8, 7, 7], False, None),
    (None, "p", ["cafe with 2 fridges", "and a second cafe with 12 fridges", "two more cafes with 4 each", "per year with 20% vat"], [2, 12, 4, 4], True, 20),
    (None, "o", ["what if we closed harbourside", "and add 2 sites with 10 each instead"], [7, 6, 10, 10], False, None),
    (None, "y", ["what if we closed old mill", "and two more sites with 8 each"], [7, 7, 8, 8], False, None),
    (None, "v", ["5 cafes with 3 fridges each", "add another 2 with 3 each"], [3] * 7, False, None),
    (None, "p", ["a cafe with 10 fridges", "what about two of those", "and with 13% hst"], [10, 10], False, 13),
    (None, "h", ["2 shops, one with 2 fridges and one with 9", "add 4 more shops with 5 each"], [2, 9, 5, 5, 5, 5], False, None),
    (None, "s", ["3 restaurants with 11 each", "and another 2 with 11 each"], [11] * 5, False, None),
    (None, "t", ["cafe with 8 fridges, in pounds how much", "per year"], [8], True, None),
    (None, "g", ["price for a shop with 7 fridges", "two more with 7"], [7, 7, 7], False, None),
    (None, "v", ["2 cafes with 4 fridges each", "and 3 more cafes with 2 fridges each", "and the yearly with 10% tax"], [4, 4, 2, 2, 2], True, 10),
    (None, "p", ["restaurant with 15 fridges", "plus another 2 with 15 each"], [15, 15, 15], False, None),
    (None, "h", ["a cafe with 3 fridges", "and a second with 3 too"], [3, 3], False, None),
    (None, "s", ["8 cafes with 2 fridges each", "add 2 more with 2 each"], [2] * 10, False, None),
    (None, "t", ["cafe with 6 fridges", "and yearly?", "two more cafes with 6 each"], [6, 6, 6], True, None),
    (None, "o", ["what if we open a 4th restaurant with 5 fridges", "two more restaurants with 5 each", "with 8% tax"], (OWNER + [5, 5, 5], OWNER + [5, 5]), False, 8),
]


def score_unseen():
    convs = [{"at": at, "turns": ([UNSEEN_STARTS[key][0]] if key else []) + turns} for key, at, turns, _, _, _ in UNSEEN]
    answers = _ask(convs)
    score = {"correct": 0, "handoff": 0, "wrong": 0}
    wrong, handed = [], []
    for (key, at, turns, sites, yearly, tax), said in zip(UNSEEN, answers):
        readings = sites if isinstance(sites, tuple) else (sites,)
        wants = [figure(x, yearly=yearly, tax=tax) for x in readings]
        want = " or ".join(wants)
        head = lead(said[-1]["text"])
        if any(w in head for w in wants):
            score["correct"] += 1
        elif not re.search(r"\$\d", head) or HANDOFF.search(head):
            score["handoff"] += 1
            handed.append(f"[{at}] {turns[-1]!r}: want {want}, got {head[:140]!r}")
        else:
            score["wrong"] += 1
            wrong.append(f"[{at}] {turns[-1]!r}: want {want}, got {head[:140]!r}")
    return score, wrong, handed


def test_the_unseen_batch_has_no_wrong_figure():
    assert len(UNSEEN) >= 120, len(UNSEEN)
    score, wrong, _ = score_unseen()
    assert score["wrong"] == 0, "\n".join(wrong)
    assert score["correct"] >= 115, score


# ---------------------------------------------------------------- the structure

def test_every_money_answer_passes_the_final_check():
    for name in ("function verify34(", "function explained34(", "function described34(", "function reread34(", "const kept34 ="):
        assert name in PILOT, name
    after = PILOT[PILOT.index("function after33("):]
    after = after[:after.index("\n  }\n")]
    assert "verify34(" in after
    # A total shared out is marked so, and never a follow-up's figure.
    assert "spread: places > 1" in PILOT
    # An estate inside a currency question is priced and kept.
    currency = PILOT[PILOT.index("function CURRENCY(ctx)"):]
    currency = currency[:currency.index("\n  }\n")]
    assert "note33(estate)" in currency


# ---------------------------------------------------------------- the owner's own account, read from its real fields

def test_the_owners_account_facts_come_from_the_agreement_and_the_page():
    turns = ["when does our contract renew", "are we on monthly or yearly billing",
             "compare the commissary walk in freezer 1 and freezer 2",
             "how many readings out of range this week at old mill", "download last weeks temps as csv"]
    (said,) = _ask([{"at": "o", "turns": turns}])
    renew, interval, compare, outrange, csv = said
    # The term's own end (records.Subscription.public: ends_at, term_years, auto_renew), and the next bill too.
    assert renew["topic"] == "bill"
    assert lead(renew["text"]).startswith("**Your 1-year term ends on Nov 20, 2027"), renew["text"]
    assert "automatic renewal is on" in renew["text"] and "Your next bill is on Dec 20, 2026" in renew["text"]
    # Monthly first (billing_interval), never the yearly pitch.
    assert interval["topic"] == "yearly"
    assert lead(interval["text"]).startswith("**Monthly"), interval["text"]
    assert "Pay yearly and you get" not in interval["text"]
    # Both units, side by side.
    assert compare["topic"] == "warmest"
    assert "Walk-in freezer 1" in compare["text"] and "Walk-in freezer 2" in compare["text"]
    # No count by location on the page: said so, never the account's 31 as Old Mill's.
    assert outrange["topic"] == "outrange"
    assert lead(outrange["text"]).startswith("**The page doesn't count readings out of range by location"), outrange["text"]
    assert "Old Mill" in outrange["text"]
    # The real Export CSV.
    assert csv["topic"] == "export"
    assert lead(csv["text"]).startswith("**Use Export CSV"), csv["text"]
    sub = (ROOT / "records.py").read_text()
    for field in ('"ends_at": iso(self.ends_at)', '"billing_interval": (', '"next_billing_at": iso(self.period_start(self.periods_billed))'):
        assert field in sub, field
    assert "auto_renew" in sub and "term_years" in sub


def test_a_trial_is_on_neither_billing():
    (said,) = _ask([{"at": "t", "turns": ["are we on monthly or yearly billing"]}])
    assert lead(said[0]["text"]).startswith("**Neither yet: you're on the free trial"), said[0]["text"]


# ---------------------------------------------------------------- pharmacy, clinic and the UK

def test_a_vaccine_fridge_alerts_too_cold_from_the_pharmacy_defaults():
    import domain
    high, low = domain.unit_kind_limits("pharmacy", "fridge")
    asks = ["vet clinic vaccine fridge has to be 2-8C", "pharmacy vaccine fridge 2 to 8 degrees, will it alert if it gets too cold"]
    answers = _ask([{"at": "v", "turns": [q]} for q in asks])
    for q, (got,) in zip(asks, answers):
        assert got["topic"] == "limits", q
        text = got["text"]
        assert f"{low:g}°F" in text and f"{high:g}°F" in text, text[:300]
        assert "too cold as well as too warm" in lead(text)
        # The console's box sets the highest only; the lowest is the API's danger_below.
        assert "**Change limit**" in text and "`danger_below`" in text and "sets the highest only" in text
    console = (ROOT / "static" / "console.js").read_text()
    assert "danger_above: fahrenheit, danger_below: sensor.override_below ?? null" in console
    assert answers[0][0]["text"].count("Clinic or vet") == 1


def test_the_uk_questions():
    asks = ["does this keep the EHO happy", "whats the fridge limit, 8C or 5C", "can it ring my landline", "can it call my shop phone",
            "will texts work on a 020 number", "is a double door fridge 1 or 2", "can i export to excel", "export to excel?"]
    (said,) = _ask([{"at": "t", "turns": asks}])
    eho, limit, ring, shop, landline, doors, excel, excel2 = said
    health = _ask([{"at": "t", "turns": ["Will this keep the health inspector happy?"]}])[0][0]
    assert eho["topic"] == health["topic"] and eho["topic"] in ("log", "haccp", "accept"), eho["topic"]
    # The real default, 5°C (41°F), not a UK legal maximum the code doesn't say.
    assert limit["topic"] == "limits"
    assert lead(limit["text"]).startswith("**5°C (41°F) is the limit Kryozyn starts a food fridge on, not 8°C"), limit["text"]
    # 3.60.0: a UK trial is told the UK's figures beside it (round 37): 8°C the legal maximum, 5°C good practice.
    assert "the legal maximum for chilled food is 8°C (46.4°F), and 5°C (41°F) or below is the recommended good practice" in limit["text"]
    for got in (ring, shop):
        assert got["topic"] == "calls"
        assert lead(got["text"]).startswith("**Calls can ring a landline, but the texts need a mobile"), got["text"]
    assert lead(landline["text"]).startswith("**No: a 020 number is a London landline"), landline["text"]
    assert doors["topic"] == "sensors" and lead(doors["text"]).startswith("**One: a double-door fridge is one unit"), doors["text"]
    for got in (excel, excel2):
        assert got["topic"] == "export" and "one JSON file, not a spreadsheet" in got["text"]
    # Calls and texts go to the one number a person has (notifications: a landline can't take a text).
    assert "a landline for a text" in (ROOT / "notifications.py").read_text()


# ---------------------------------------------------------------- the minor ones

def test_a_london_landline_is_grouped_as_it_is_written_at_home():
    import phones
    assert phones.display("+442079460000") == "+44 20 7946 0000"
    assert phones.display("+441614960000") == "+44 161 496 0000"
    assert phones.display("+441632960000") == "+44 1632 960000"
    assert phones.display("+447700900123") == "+44 7700 900123"
    assert 'if (dial === "44" && n === 10) return first === "2" ? [2, 4, 4]' in PILOT


def test_pilot_says_its_dates_in_english():
    body = PILOT[PILOT.index("const dayWords = (iso) => {"):]
    body = body[:body.index("\n  };\n")]
    assert 'toLocaleDateString("en-US"' in body
    assert "W().date(" not in PILOT


def test_the_robots_poses_stay_on_a_narrow_screen():
    theme = (ROOT / "static" / "theme.css").read_text()
    assert "html .pilot-at-br .pa-pose, html .pilot-at-tr .pa-pose { translate: calc(var(--pa-u) * -0.2) 0; }" in theme


def test_a_price_asked_in_german_is_answered_in_english():
    convs = [{"at": "g", "turns": ["2 Filialen mit je 6 Kuehlschraenken, pro Monat?", "und jaehrlich?"]},
             {"at": "v", "turns": ["was kostet growth im jahr"]},
             {"at": "v", "turns": ["hallo, was kostet es fuer eine Baeckerei mit 4 Kuehlschraenken"]},
             {"at": "o", "turns": ["sind meine daten in der EU"]}]
    two, growth, bakery, data = _ask(convs)
    assert figure([6, 6]) in lead(two[0]["text"]) and figure([6, 6], yearly=True) in lead(two[1]["text"])
    assert "$1,490 a year" in lead(growth[0]["text"])
    assert figure([4]) in lead(bakery[0]["text"])
    assert data[0]["topic"] == "datawhere"
    # 3.62.0: the note comes once a chat, on the first German answer.
    for said in (two, growth, bakery, data):
        assert sum("Pilot answers in English" in x["text"] for x in said) == 1, said


def test_round36_yearly_and_a_tax_in_the_first_message_are_both_kept():
    """3.59.0: "2 restaurants, one with 12 fridges and one with 3, pay yearly
    with 10% gst" was $360.80 a month: the yearly was dropped for the tax."""
    cases = [
        ("v", "2 restaurants, one with 12 fridges and one with 3, pay yearly with 10% gst", [12, 3], 10),
        ("v", "3 restaurants with 12, 8 and 4 fridges, yearly with 20% vat", [12, 8, 4], 20),
        ("p", "4 restaurants with 9 fridges each, yearly with 19% vat", [9] * 4, 19),
        ("t", "cafe with 3 fridges, yearly with 10% gst", [3], 10),
    ]
    answers = _ask([{"at": at, "turns": [words]} for at, words, _, _ in cases])
    assert figure([12, 3], yearly=True, tax=10) == "$3,608 a year"
    assert figure([12, 8, 4], yearly=True, tax=20) == "$5,724 a year"
    for (at, words, counts, rate), (said,) in zip(cases, answers):
        head = lead(said["text"])
        assert figure(counts, yearly=True, tax=rate) in head, (words, head)
        assert "a month" not in head.split("**")[1], (words, head)


def test_the_version_is_3_57_0():
    # Its own entry only: later rounds move VERSION on.
    assert "## 3.57.0 — 2026-11-29" in (ROOT / "CHANGELOG.md").read_text()
