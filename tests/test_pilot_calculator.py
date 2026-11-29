"""Pilot's what-if bill and pricing.py agree (3.52.0).

Pilot works out a changed bill with no AI key ("if I add a 4th location
what does my bill become"): static/pilot-kryozyn.js priceFor, from the
figures main.pilot_facts puts on Pilot's script tag. These tests load the
script as the browser does, with those very figures, and hold its sums to
the server's own pricing for a grid of estates: pricing.quote_monthly for
the same number of units at every location (Starter where it fits, the
chain discount, the extra units, a year paid up front), and the invoice's
own parts (chain_discount and extra_units_charge) for a different number
at each location.
"""

import json
import re
import shutil
import subprocess
from pathlib import Path

import pytest

import pricing
from domain import PLAN_TIERS
from main import pilot_facts

ROOT = Path(__file__).resolve().parent.parent
SCRIPT = ROOT / "static" / "pilot-kryozyn.js"

RUNNER = r"""
const vm = require("node:vm");
const fs = require("node:fs");
const [script, factsJson, gridJson] = process.argv.slice(1);
const dataset = JSON.parse(factsJson);
let given = null;
const win = { Pilot: { mount: (c) => { given = c; } }, location: { pathname: "/pricing", href: "https://kryozyn.example/pricing" },
  localStorage: { getItem: () => null } };
const doc = { getElementById: () => ({ dataset }), title: "Pricing", addEventListener: () => {}, querySelector: () => null };
vm.runInNewContext(fs.readFileSync(script, "utf8"), { window: win, document: doc, URL, setTimeout });
const out = JSON.parse(gridJson).map((e) => { const r = given.priceFor(e); return { plan: r.plan, monthly: r.monthly, year: r.year }; });
process.stdout.write(JSON.stringify(out));
"""


def _camel(key: str) -> str:
    return re.sub(r"-([a-z])", lambda m: m.group(1).upper(), key)


def _run(grid):
    node = shutil.which("node")
    if node is None:
        pytest.skip("node is not installed")
    facts = {_camel(k): v for k, v in pilot_facts().items()}
    done = subprocess.run([node, "-e", RUNNER, str(SCRIPT), json.dumps(facts), json.dumps(grid)],
                          capture_output=True, text=True, timeout=120)
    assert done.returncode == 0, done.stderr[-2000:]
    return json.loads(done.stdout)


def _server(counts, pharmacy=False, yearly=False):
    """What the invoice's rules charge for this estate, by pricing.py."""
    vertical = "pharmacy" if pharmacy else "restaurant"
    fits = (not pharmacy and len(counts) == 1 and counts[0] <= PLAN_TIERS[pricing.STARTER_PLAN]["max_sensors"])
    if fits:
        return pricing.quote_monthly({vertical: 1}, plan=pricing.STARTER_PLAN, yearly=yearly), "starter"
    if len(set(counts)) == 1:
        monthly = pricing.quote_monthly({vertical: len(counts)},
                                        units_at_each_location={vertical: counts[0]}, yearly=yearly)
        return monthly, "growth"
    rate = pricing.unit_price(vertical)
    total = rate * len(counts)
    total -= pricing.chain_discount(total, len(counts))["amount_usd"]
    total += pricing.extra_units_charge(vertical, counts)["amount_usd"]
    total = round(total, 2)
    return (pricing.yearly_price(total) if yearly else total), "growth"


def test_pilot_prices_every_estate_as_the_invoice_does():
    estates = []
    for locations in list(range(1, 27)) + [40, 60]:
        for each in (1, 3, 4, 7, 10, 11, 14, 30):
            for pharmacy in (False, True):
                estates.append({"counts": [each] * locations, "pharmacy": pharmacy})
    estates += [{"counts": c, "pharmacy": False} for c in ([15, 4], [12, 6, 3], [7, 7, 6, 12], [11, 11, 2, 2, 30],
                                                         [3, 3], [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21])]
    got = _run(estates)
    wrong = []
    for estate, mine in zip(estates, got):
        monthly, plan = _server(estate["counts"], estate["pharmacy"])
        yearly, _ = _server(estate["counts"], estate["pharmacy"], yearly=True)
        if abs(mine["monthly"] - monthly) > 0.005 or mine["plan"] != plan or abs(mine["year"] - yearly) > 0.005:
            wrong.append((estate, mine, monthly, yearly, plan))
    assert not wrong, wrong[:5]


def test_the_reviewers_what_ifs_come_out_as_the_server_says():
    got = _run([{"counts": [7, 7, 6, None]}, {"counts": [7, 7, 6]}, {"counts": [7]}, {"counts": [4]},
                {"counts": [None] * 5}, {"counts": [7, 11, 6]}])
    assert got[0]["monthly"] == pricing.quote_monthly({"restaurant": 4}) == 596
    assert got[1]["monthly"] == 447
    assert got[2]["plan"] == "growth" and got[2]["monthly"] == 149  # a pub's 6 fridges and a cellar
    assert got[3]["plan"] == "growth" and got[3]["monthly"] == 149  # a café's 4 fridges: past Starter's 3
    assert got[4]["monthly"] == pricing.quote_monthly({"restaurant": 5}) == 670.5
    assert got[5]["monthly"] == 462  # Harbourside's 11th unit is $15 more


def test_the_script_tag_carries_the_calculators_rules():
    facts = pilot_facts()
    assert facts["chain-tiers"] == ";".join(f"{a}:{b:g}" for a, b in pricing.CHAIN_DISCOUNT_TIERS)
    assert facts["starter-price"] == f"{pricing.STARTER_MONTHLY_USD:g}"
    assert facts["starter-locations"] == "1"
    assert facts["yearly-charged"] == str(pricing.YEARLY_MONTHS_CHARGED)
