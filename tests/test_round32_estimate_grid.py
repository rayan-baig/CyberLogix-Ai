"""Pilot's multi-site estimates, held to pricing.quote_monthly (3.55.0).

"2 shops, one has 3 fridges the other 12, price?" was priced as 3 fridges
and "3 sites now + 2 new ones with 8 fridges each" as the owner's 3 sites:
each wording had been read by a parser of its own. Pilot now reads an
estate once (static/pilot-kryozyn.js est32): a count at each location, by
an anchor ("one has", "the other", "the first", "soho has", "a cafe
with"), before its anchor ("3 at one and 12 at the other"), as a list, in
groups, and locations added to a header or to the account's own. This test
generates over five hundred wordings with known counts, in number words
and digits, above and below each location's allowance and the chain
discount's first step, with and without follow-ups, asks Pilot each one on
the page a visitor or the demo owner would ask it on, and holds the figure
it leads with to what pricing.quote_monthly charges for the same estate.
"""

import json
import shutil
import subprocess
from pathlib import Path

import pytest

import pricing
from domain import PLAN_TIERS

ROOT = Path(__file__).resolve().parent.parent
HARNESS = ROOT / "tests" / "js" / "pilot-harness.js"

RUNNER = r"""
const H = require(process.argv[1]);
const convs = JSON.parse(require("node:fs").readFileSync(0, "utf8"));
(async () => {
  const restore = H.pinClock(H.PINNED_NOW);
  const out = [];
  for (const c of convs) {
    const chat = H.AT8[c.at]();
    const said = [];
    for (const words of c.turns) {
      const got = chat.send(words);
      const text = got.promise ? await got.promise : (got.text || got.note || "");
      said.push({ topic: chat.given.answeredTopic(), text: String(text) });
      await chat.tick();
    }
    out.push(said);
  }
  restore();
  process.stdout.write(JSON.stringify(out));
})();
"""

R = "restaurant"
WORDS = {1: "one", 2: "two", 3: "three", 4: "four", 5: "five", 6: "six", 7: "seven", 8: "eight", 9: "nine",
         10: "ten", 11: "eleven", 12: "twelve", 13: "thirteen", 14: "fourteen", 15: "fifteen", 16: "sixteen",
         20: "twenty"}
OWNER_UNITS = [7, 7, 6]   # the demo account's units at each location (Commissary, Harbourside, Old Mill)


def monthly(counts):
    """What pricing.quote_monthly charges for a count at each location.

    quote_monthly takes a count of locations and one count for every
    location; the extra units are not discounted, so a different count at
    each is the locations' price plus each location's own extra, each
    from quote_monthly too. None is a location within its allowance.
    """
    if len(counts) == 1 and counts[0] is not None and counts[0] <= PLAN_TIERS[pricing.STARTER_PLAN]["max_sensors"]:
        return pricing.quote_monthly({R: 1}, plan=pricing.STARTER_PLAN)
    base = pricing.quote_monthly({R: len(counts)})
    one = pricing.quote_monthly({R: 1})
    extra = sum(pricing.quote_monthly({R: 1}, units_at_each_location={R: n}) - one for n in counts if n is not None)
    return round(base + extra, 2)


def test_the_sum_is_quote_monthly_itself_where_it_can_say_it():
    # The same count at every location is one quote_monthly call: the sum
    # above agrees with it, so a different count at each is held to it too.
    for places in range(2, 26):
        for each in (1, 3, 9, 10, 11, 14, 25):
            assert monthly([each] * places) == pricing.quote_monthly({R: places}, units_at_each_location={R: each})


def money(v):
    whole = abs(v - round(v)) < 1e-9
    return f"${v:,.0f}" if whole else f"${v:,.2f}"


def say(n, words):
    return WORDS.get(n, str(n)) if words else str(n)


TWO = [
    "2 shops, one has {a} fridges the other {b}, price?",
    "{two} cafes, one has {a} fridges and the other has {b}. how much",
    "{a} fridges at one and {b} at the other, how much",
    "two bistros, first has {a} fridges, second has {b}",
    "the first site has {a} units and the second {b}, monthly?",
    "soho has {a} fridges and camden has {b}, what's the price",
    "2 sites with {a} and {b} fridges, how much",
    "a cafe with {a} fridges and a bar with {b}, price per month",
    "2 shops: {a} fridges at the first, {b} at the second",
    "we have 2 restaurants, one with {a} fridges, another with {b}",
    "one pub has {a} fridges, the other pub has {b}",
    "2 kitchens - {a} units in one and {b} in the other. monthly cost?",
    "two delis, the first with {a} fridges and the second with {b}, price",
    "site A has {a} fridges and site B has {b}, how much",
    "2 shops ({a} fridges and {b} fridges) what's the bill",
    "I run 2 cafes, one with {a} fridges, the other with {b}. cost?",
]
PAIRS = [(3, 12), (2, 5), (1, 1), (4, 9), (10, 10), (10, 11), (11, 2), (12, 12), (9, 15), (3, 3), (6, 14), (20, 4),
         (5, 13), (1, 10), (16, 7), (2, 2), (14, 1), (8, 12)]


def two_site_cases():
    cases = []
    for k, (a, b) in enumerate(PAIRS):
        for j, form in enumerate(TWO):
            words = (k + j) % 2 == 1
            text = form.format(a=say(a, words), b=say(b, words), two="two" if words else "2")
            cases.append({"at": "vp"[(k + j) % 2], "turns": [text], "want": [monthly([a, b])], "counts": [a, b]})
    return cases


def many_site_cases():
    cases = []
    for k, counts in enumerate([[2, 5, 11], [1, 2, 3], [12, 6, 3], [10, 10, 11], [4, 4, 4], [9, 15, 2]]):
        words = k % 2 == 1
        a, b, c = (say(n, words) for n in counts)
        for form in ["3 cafes: first has {a}, second has {b}, third has {c} fridges. cost?",
                     "3 shops: {a} fridges at one, {b} at another and {c} at the third, price",
                     "3 restaurants with {a}, {b} and {c} fridges, how much"]:
            cases.append({"at": "v", "turns": [form.format(a=a, b=b, c=c)], "want": [monthly(counts)], "counts": counts})
    for places, k, m, x in [(5, 4, 6, 20), (4, 3, 6, 14), (6, 5, 3, 12), (5, 4, 10, 11), (7, 6, 2, 9), (3, 2, 4, 11),
                            (20, 19, 2, 13), (5, 4, 12, 2)]:
        counts = [m] * k + [x]
        for form in ["{p} sites, {k} of them with {m} fridges and one with {x}",
                     "{p} shops, {k} with {m} fridges and one with {x}"]:
            cases.append({"at": "p", "turns": [form.format(p=places, k=k, m=m, x=x)], "want": [monthly(counts)], "counts": counts})
    for counts in [[2, 3, 4, 5, 12], [3, 3, 3, 15], [1, 1, 1, 1, 1, 1], [11, 11, 11, 11, 11]]:
        listed = ", ".join(str(n) for n in counts[:-1]) + f" and {counts[-1]}"
        cases.append({"at": "h", "turns": [f"{len(counts)} shops with {listed} fridges"], "want": [monthly(counts)], "counts": counts})
    return cases


def added_cases():
    cases = []
    for now, more, each in [(3, 2, 8), (2, 1, 12), (4, 1, 3), (2, 3, 6), (5, 2, 11), (1, 1, 4), (3, 2, 15), (4, 3, 10)]:
        for form, counts in [
            ("{n} sites now plus {m} more, price?", [None] * (now + more)),
            ("i have {n} sites with 5 fridges each now, adding {m} more with {e} each, price?", [5] * now + [each] * more),
            ("{n} cafes now + {m} new ones with {e} fridges each, total?", [None] * now + [each] * more),
        ]:
            text = form.format(n=now, m=more, e=each)
            if now == 1 and "sites now" in form:
                text = text.replace("1 sites", "1 site").replace("1 cafes", "1 cafe")
            cases.append({"at": "s", "turns": [text], "want": [monthly(counts)], "counts": counts})
    # The demo owner: added to the account's own three locations.
    for more, each in [(2, 8), (1, 4), (2, 12), (3, 6), (1, 14), (2, 3), (4, 11), (1, 10)]:
        for form in ["3 sites now + {m} new ones with {e} fridges each, new bill?",
                     "if we open {m} new sites with {e} fridges each what's the new monthly",
                     "we have 3 sites now and are adding {m} more with {e} fridges each, what will we pay"]:
            cases.append({"at": "o", "turns": [form.format(m=more, e=each)], "want": [monthly(OWNER_UNITS + [each] * more)],
                          "counts": OWNER_UNITS + [each] * more})
    return cases


def follow_up_cases():
    cases = []
    for a, b in PAIRS[:12]:
        start = f"2 shops, one has {a} fridges the other {b}, price?"
        for k in (1, 5, 9):
            cases.append({"at": "v", "turns": [start, f"and {k} more at the second one"],
                          "want": [monthly([a, b]), monthly([a, b + k])], "counts": [a, b + k]})
        for x in (2, 14):
            cases.append({"at": "p", "turns": [start, f"and if the first one had {x} instead"],
                          "want": [monthly([a, b]), monthly([x, b])], "counts": [x, b]})
        cases.append({"at": "t", "turns": [start, "what would that be paid annually"],
                      "want": [monthly([a, b]), pricing.yearly_price(monthly([a, b]))], "yearly": True, "counts": [a, b]})
        cases.append({"at": "g", "turns": [start, "and a third shop with 11?"],
                      "want": [monthly([a, b]), monthly([a, b, 11])], "counts": [a, b, 11]})
    for x in (6, 10, 11, 14, 20):
        cases.append({"at": "o", "turns": ["if i add a 4th site with 6 fridges", f"and if that 4th site had {x} instead"],
                      "want": [monthly(OWNER_UNITS + [6]), monthly(OWNER_UNITS + [x])], "counts": OWNER_UNITS + [x]})
    return cases


def all_cases():
    return two_site_cases() + many_site_cases() + added_cases() + follow_up_cases()


def _ask(cases):
    node = shutil.which("node")
    if node is None:
        pytest.skip("node is not installed")
    done = subprocess.run([node, "-e", RUNNER, str(HARNESS)], input=json.dumps(cases), capture_output=True, text=True, timeout=600)
    assert done.returncode == 0, done.stderr[-2000:]
    return json.loads(done.stdout)


def lead_figure(text):
    """The figure in the answer's bold first line."""
    head = text.split("\n", 1)[0]
    bold = head.split("**")[1] if head.count("**") >= 2 else head
    return bold


def test_over_five_hundred_wordings_are_priced_as_pricing_quote_monthly_prices_them():
    cases = all_cases()
    wordings = sum(len(c["turns"]) for c in cases)
    assert wordings >= 500, wordings
    answers = _ask(cases)
    wrong = []
    for case, said in zip(cases, answers):
        for k, (want, got) in enumerate(zip(case["want"], said)):
            yearly = case.get("yearly") and k == len(case["turns"]) - 1
            figure = f"{money(want)} a year" if yearly else f"{money(want)} a month"
            lead = lead_figure(got["text"])
            if got["topic"] != "quote" or figure not in lead:
                wrong.append(f"[{case['at']}] {case['turns'][k]!r}: want {figure}, got {got['topic']}: {lead[:110]!r}")
    assert not wrong, f"{len(wrong)} of {wordings} wrong:\n" + "\n".join(wrong[:40])


def test_the_reviewers_estimates_are_the_server_s_own_sums():
    # "2 shops, one has 3 fridges the other 12": 15 units, $149 + $179.
    assert monthly([3, 12]) == 328.0
    # The owner's 3 sites now and 2 new ones with 8 each: 5 locations, the chain discount.
    assert monthly(OWNER_UNITS + [8, 8]) == 670.5
    # A 4th site with 6 fridges, then with 14 instead.
    assert monthly(OWNER_UNITS + [6]) == 596.0
    assert monthly(OWNER_UNITS + [14]) == 656.0
    # 3 restaurants with 12 fridges at each, paid annually.
    assert pricing.quote_monthly({R: 3}, units_at_each_location={R: 12}) == 537.0
    assert pricing.quote_monthly({R: 3}, units_at_each_location={R: 12}, yearly=True) == 5370.0
    # The German trial's "and 5 more at the second one" after 2 and 5: 12 units, two locations.
    assert monthly([2, 10]) == 298.0
