"""The price guard: no confident-wrong price, ever (3.61.0).

Every round put right the wordings a reviewer found, and the next one
wrote new ones: "I own 4 burger joints, 7 fridges in each" was 7 fridges
at $149 (it is 4 x 7, $596), "3 bistros, 4 fridges in two of them and 9
in the other" was $492 on 13, 10 and 10 (it is 4, 4 and 9, $447), a
pharmacy with 6 fridges and a deli with 3 linked the deli as "up to 10",
and a breast milk bank, a trade priced by quote, got a restaurant's plan
price.

Pilot now holds every answer that gives a price to one last check
(guard38): every number typed is read again by a reader of its own
(read38), in English and German, number words and "a"/"an"/"one" too;
the estate the answer priced must be the one that was said, count for
count; the figure is worked out again from the price data; and a trade
priced by quote never gets a plan price. Where the guard can't be sure,
Pilot says it wants to get it exactly right and hands over the
calculator with what it understood, or asks one short question.

This file holds the reviewer's questions and a generated grid of over
3,000 chains (random business nouns, made-up ones too, every count frame,
number words, mixed trades, tax, yearly, currency, English and German),
each turn held to pricing.quote_monthly with tax and yearly applied, or a
hand-off. Zero wrong prices. Fixed seeds keep it the same on every run.
"""

import random
import re
from pathlib import Path

import pytest

import pricing
from domain import PLAN_TIERS
from tests.test_round33_estimate_chains import money, run_convs, taxed

ROOT = Path(__file__).resolve().parent.parent
PILOT = (ROOT / "static" / "pilot-kryozyn.js").read_text()
R, PH = "restaurant", "pharmacy"
HANDOFF = re.compile(r"won't guess|can't tell|built-in answer|isn't built in|built in either|exactly right|priced by quote|outside what I can help")

RUNNER = r"""
const H = require(process.argv[1]);
const convs = JSON.parse(require("node:fs").readFileSync(0, "utf8"));
(async () => {
  const restore = H.pinClock(H.PINNED_NOW);
  const out = [];
  for (const c of convs) {
    const chat = (H.AT8[c.at] || H.AT_MORE[c.at])();
    const said = [];
    for (const words of c.turns) {
      if (words === "\u0000clear") { chat.given.forget(); said.push({ topic: null, text: "" }); continue; }
      const got = chat.send(words);
      const text = got.promise ? await got.promise : (got.text || got.note || "");
      said.push({ topic: chat.given.answeredTopic(), text: String(text), read: got.read || "" });
      if (chat.tick) await chat.tick();
    }
    out.push(said);
  }
  restore();
  process.stdout.write(JSON.stringify(out));
})().catch((e) => { console.error(e && e.stack || e); process.exit(1); });
"""


def ask(convs):
    return run_convs(RUNNER, convs, timeout=1500)


def lead(text):
    return re.sub(r"^Here's what I can tell you without an AI key:\s*", "", text).split("\n\n", 1)[0]


def quote(sites):
    """pricing.quote_monthly for [(count, trade), ...]: Starter where it fits, else the rate card."""
    starter = PLAN_TIERS[pricing.STARTER_PLAN]["max_sensors"]
    if len(sites) == 1 and sites[0][1] == R and sites[0][0] <= starter:
        return pricing.quote_monthly({R: 1}, plan=pricing.STARTER_PLAN)
    units = {}
    for _, kind in sites:
        units[kind] = units.get(kind, 0) + 1
    base = pricing.quote_monthly(units)
    extra = 0.0
    for n, kind in sites:
        extra += pricing.quote_monthly({kind: 1}, units_at_each_location={kind: n}) - pricing.quote_monthly({kind: 1})
    return round(base + extra, 2)


def want(sites, yearly=False, tax=None):
    v = quote(sites)
    if yearly:
        v = pricing.yearly_price(v)
    if tax is not None:
        v = taxed(v, tax)
    return f"{money(v)} a {'year' if yearly else 'month'}"


def allowed(sites, tax):
    """Every figure an answer for this estate may lead with: the month, the year, and each with the tax."""
    m = quote(sites)
    y = pricing.yearly_price(m)
    out = {f"{money(m)} a month", f"{money(y)} a year"}
    if tax is not None:
        out |= {f"{money(taxed(m, tax))} a month", f"{money(taxed(y, tax))} a year"}
    return out


FIG = re.compile(r"\$\d[\d,]*(?:\.\d{1,2})?(?:\*\*)? a (?:month|year)")


def judge(text, sites, yearly, tax):
    """'right', 'handoff' or why it is wrong."""
    head = lead(text)
    if sites == "quote":
        if HANDOFF.search(head) or not re.search(r"\$\d", head):
            return "handoff"
        return f"a plan price for a trade priced by quote: {head[:160]}"
    figs = [f.replace("**", "") for f in FIG.findall(head)]
    if HANDOFF.search(head) or not figs:
        return "handoff"
    goal = want(sites, yearly, tax)
    if goal not in figs:
        return f"want {goal}, got {figs}: {head[:200]}"
    stray = [f for f in figs if f not in allowed(sites, tax)]
    if stray:
        return f"stray figure {stray} (want {goal}): {head[:200]}"
    return "right"


# ---------------------------------------------------------------- the reviewer's questions

def test_the_figures_this_file_expects_are_pricing_quote_monthlys():
    assert want([(7, R)] * 4) == "$596 a month"
    assert want([(4, R), (4, R), (9, R)]) == "$447 a month"
    assert want([(6, PH), (3, R)]) == "$348 a month"
    assert want([(7, R)] * 5) == "$670.50 a month"
    assert want([(7, R)] * 3 + [(13, R)] * 2) == "$760.50 a month"
    assert want([(2, PH), (2, PH)]) == "$398 a month"


def test_the_reviewers_confident_wrong_prices_are_right_now():
    a, b, c, d, e = ask([
        {"at": "p", "turns": ["I own 4 burger joints, 7 fridges in each — monthly cost?", "we're adding a fifth", "and if two of them had 13 fridges", "what's that per year"]},
        {"at": "p", "turns": ["we have 3 bistros, 4 fridges in two of them and 9 in the other"]},
        {"at": "p", "turns": ["we've got a pharmacy with 6 fridges and a deli next door with 3, what's the monthly", "add 10% GST and pay yearly", "actually the deli has 12 fridges"]},
        {"at": "p", "turns": ["I run a breast milk bank with 4 freezers"]},
        {"at": "p", "turns": ["we have 4 taquerias, 7 fridges in each"]},
    ])
    assert "$596 a month" in lead(a[0]["text"]) and "calc=7,7,7,7" in a[0]["text"], a[0]["text"]
    assert "$670.50 a month" in lead(a[1]["text"]), a[1]["text"]
    assert "$760.50 a month" in lead(a[2]["text"]), a[2]["text"]
    assert "$7,605 a year" in lead(a[3]["text"]), a[3]["text"]
    assert "$447 a month" in lead(b[0]["text"]) and "calc=4,4,9" in b[0]["text"], b[0]["text"]
    assert "$348 a month" in lead(c[0]["text"]) and "calc=6,3&trades=pharmacy,restaurant" in c[0]["text"], c[0]["text"]
    assert "$3,828 a year" in lead(c[1]["text"]), c[1]["text"]
    # 6 and 12: $199 + $149 + 2 x $15 = $378 a month; yearly $3,780; with the 10% GST $4,158.
    assert "$4,158 a year" in lead(c[2]["text"]), c[2]["text"]
    assert "priced by quote" in lead(d[0]["text"]) and "$149" not in d[0]["text"].split("\n\n")[0], d[0]["text"]
    assert "$596 a month" in lead(e[0]["text"]), e[0]["text"]


def test_mixed_trades_with_one_count_and_a_practice_beside_a_pharmacy():
    a, b, c = ask([
        {"at": "p", "turns": ["a pharmacy and a restaurant, 3 fridges each"]},
        {"at": "p", "turns": ["a GP practice and a pharmacy, 2 fridges each"]},
        {"at": "g", "turns": ["Wir sind eine Tierarztpraxis und ein Restaurant, je 2 Kühlschränke"]},
    ])
    assert "$348 a month" in lead(a[0]["text"]), a[0]["text"]
    assert "$398 a month" in lead(b[0]["text"]), b[0]["text"]
    assert "$348 a month" in lead(c[0]["text"]), c[0]["text"]


def test_an_estate_read_two_ways_at_two_prices_asks_which():
    (said,) = ask([{"at": "p", "turns": ["2 sites with 14 fridges"]}])
    head = lead(said[0]["text"])
    # 3.68.0: the question itself leads, and "won't guess" says no figure is given.
    assert "won't guess" in head and "at each location, or 14 in all" in head, head
    assert not re.search(r"\$\d", head)


def test_the_guard_reads_every_number_itself():
    assert "function guard38(" in PILOT and "function read38(" in PILOT and "function cost38(" in PILOT
    # Called from `answered`, so every answer passes it, whatever wrote it.
    assert PILOT.count("guard38(raw38, plain38, got") == 1
    # The trades priced by quote come from the calculator's sector data, not a list here.
    assert "SECTORS.forEach((x) => { if (!x.price)" in PILOT


def test_clear_chat_forgets_the_estimate():
    (said,) = ask([{"at": "u", "turns": ["how much for 2 cafes with 3 fridges each", "\u0000clear", "and 5?"]}])
    assert "$298 a month" in lead(said[0]["text"])
    # After Clear chat "and 5?" is no follow-up to the two cafés: never $298 again.
    assert "$298" not in said[2]["text"], said[2]["text"]
    assert "pilot-clear" in PILOT and "function forget38(" in PILOT


# ---------------------------------------------------------------- the generated grid

EN_WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve",
            "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"]
DE_WORDS = ["null", "eins", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun", "zehn", "elf", "zwölf",
            "dreizehn", "vierzehn", "fünfzehn", "sechzehn", "siebzehn", "achtzehn", "neunzehn", "zwanzig"]
FOOD = ["restaurants", "cafes", "cafés", "bistros", "taquerias", "burger joints", "pubs", "bakeries", "delis", "diners", "pizzerias",
        "food trucks", "coffee shops", "bars", "noodle bars", "ramen shops", "sandwich shops", "kebab shops", "trattorias", "brasseries",
        "locations", "sites", "branches", "shops", "stores", "outlets", "venues", "kitchens", "juice bars", "tea rooms"]
CARE = ["pharmacies", "dental practices", "vet clinics", "GP practices", "chemists", "veterinary practices", "dentists", "clinics"]
QUOTE_TRADES = ["breast milk banks", "medical labs", "blood banks", "florists", "breweries", "tattoo studios"]
SYL = ["glor", "zen", "flum", "qua", "snor", "blix", "trom", "vel", "pask", "drim", "oon", "krel", "mib", "sarn", "teb", "wuz"]
DE_FOOD = ["Filialen", "Cafés", "Restaurants", "Bäckereien", "Standorte", "Läden", "Kneipen", "Imbisse"]
DE_CARE = ["Apotheken", "Tierarztpraxen", "Zahnarztpraxen"]
OPEN = ["", "we have ", "I own ", "we run ", "how much for ", "quote for ", "we've got ", "price for ", "my company has "]
CLOSE = ["", ", what's the monthly?", " — monthly cost?", ", how much?", " how much would that be", ", what would we pay"]
SG = {"pharmacies": "pharmacy", "dental practices": "dental practice", "vet clinics": "vet clinic", "chemists": "chemist", "restaurants": "restaurant",
      "cafes": "cafe", "bistros": "bistro", "taquerias": "taqueria", "delis": "deli", "pubs": "pub", "bakeries": "bakery", "diners": "diner"}


def made_up(rng):
    return "".join(rng.choice(SYL) for _ in range(2)) + rng.choice(["s", "s", "es"])


def num(rng, n, lang="en"):
    if n <= 20 and rng.random() < 0.45:
        return (EN_WORDS if lang == "en" else DE_WORDS)[n]
    return str(n)


def noun(rng):
    roll = rng.random()
    if roll < 0.55:
        return rng.choice(FOOD), R
    if roll < 0.75:
        return made_up(rng), R
    if roll < 0.93:
        return rng.choice(CARE), PH
    return rng.choice(QUOTE_TRADES), "quote"


def start_en(rng):
    """(question, sites or 'quote')."""
    kind_roll = rng.random()
    o, c = rng.choice(OPEN), rng.choice(CLOSE)
    if kind_roll < 0.12:
        # Mixed trades: a pharmacy with M and a café with K, or both with one count.
        ph, fd = rng.choice(["pharmacy", "dental practice", "vet clinic", "chemist"]), rng.choice(["deli", "cafe", "restaurant", "pub", "bakery", "bistro"])
        a, b = rng.randint(1, 14), rng.randint(1, 14)
        if rng.random() < 0.5:
            first_ph = rng.random() < 0.5
            x, y = (ph, fd) if first_ph else (fd, ph)
            q = f"{o}a {x} with {num(rng, a)} fridges and a {y} with {num(rng, b)}{c}"
            return q, [(a, PH if first_ph else R), (b, R if first_ph else PH)]
        q = f"{o}a {ph} and a {fd}, {num(rng, a)} fridges each{c}"
        return q, [(a, PH), (a, R)]
    nn, kind = noun(rng)
    N = rng.randint(2, 9)
    M = rng.randint(1, 15)
    frame = rng.randrange(8)
    n_s, m_s = num(rng, N), num(rng, M)
    if frame == 0:
        q = f"{o}{n_s} {nn} with {m_s} fridges each{c}"
    elif frame == 1:
        q = f"{o}{n_s} {nn}, {m_s} fridges in each{c}"
    elif frame == 2:
        q = f"{o}{n_s} {nn}, {m_s} fridges each{c}"
    elif frame == 3:
        q = f"{o}{n_s} {nn} with {m_s} fridges apiece{c}"
    elif frame == 4:
        q = f"{o}{n_s} {nn}, {m_s} freezers per site{c}"
    elif frame == 5:
        q = f"{o}{n_s} {nn}, {m_s} fridges in every one{c}"
    elif frame == 6:
        K = rng.randint(1, N - 1)
        P = rng.randint(1, 15)
        other = "the other" if N - K == 1 else rng.choice(["the others", "the rest"])
        q = f"{o}{n_s} {nn}, {m_s} fridges in {num(rng, K)} of them and {num(rng, P)} in {other}{c}"
        if kind == "quote":
            return q, "quote"
        return q, [(M, kind)] * K + [(P, kind)] * (N - K)
    else:
        sg = SG.get(nn, None)
        if not sg:
            q = f"{o}{n_s} {nn} with {m_s} fridges each{c}"
        else:
            q = f"{o}a {sg} with {m_s} fridges{c}"
            if kind == "quote":
                return q, "quote"
            return q, [(M, kind)]
    if kind == "quote":
        return q, "quote"
    return q, [(M, kind)] * N


def start_de(rng):
    N = rng.randint(2, 9)
    M = rng.randint(1, 15)
    care = rng.random() < 0.25
    nn = rng.choice(DE_CARE if care else DE_FOOD)
    kind = PH if care else R
    o = rng.choice(["", "Wir haben ", "Ich habe ", "Was kostet es für ", "Preis für "])
    frame = rng.randrange(3)
    if frame == 0:
        q = f"{o}{num(rng, N, 'de')} {nn} mit je {num(rng, M, 'de')} Kühlschränken"
    elif frame == 1:
        q = f"{o}{num(rng, N, 'de')} {nn} mit jeweils {num(rng, M, 'de')} Kühlschränken"
    else:
        q = f"{o}{num(rng, N, 'de')} {nn}, je {num(rng, M, 'de')} Kühlschränke"
    return q + rng.choice(["", ", was kostet das?", "?"]), [(M, kind)] * N


FOLLOW_TAX = ["plus {t}% VAT", "add {t}% GST", "with {t}% sales tax", "and with {t}% tax", "plus {t} percent VAT", "mit {t}% MwSt"]
FOLLOW_YEAR = ["and yearly", "paid annually", "what's that per year", "and if we pay yearly", "und jährlich", "bei jährlicher Zahlung?"]


def chain(rng):
    """(page, turns, [(sites, yearly, tax) per turn])."""
    de = rng.random() < 0.18
    q, sites = start_de(rng) if de else start_en(rng)
    page = rng.choice(["p", "v", "h"])
    turns, truth = [q], [(sites, False, None)]
    # Tax or yearly in the same question.
    if rng.random() < 0.2 and sites != "quote":
        t = rng.choice([5, 7.5, 8.25, 10, 15, 19, 20])
        turns[0] = f"{q.rstrip('?')}, plus {t}% VAT"
        truth[0] = (sites, False, t)
    elif rng.random() < 0.1 and sites != "quote":
        turns[0] = f"{re.sub(r'(?:,| —)? (?:what.s the monthly|monthly cost)', '', q).rstrip('?')}, paid yearly"
        truth[0] = (sites, True, None)
    elif rng.random() < 0.08 and sites != "quote":
        turns[0] = f"{q.rstrip('?')} in {rng.choice(['euros', 'pounds', 'Swiss francs', 'Australian dollars'])}"
    yearly, tax = truth[0][1], truth[0][2]
    for _ in range(rng.choice([0, 1, 1, 2])):
        if sites == "quote":
            break
        if rng.random() < 0.5 and tax is None:
            tax = rng.choice([5, 7.5, 10, 13, 19, 20, 21])
            turns.append(rng.choice(FOLLOW_TAX).format(t=tax))
        else:
            yearly = True
            turns.append(rng.choice(FOLLOW_YEAR))
        truth.append((sites, yearly, tax))
    return page, turns, truth


def grid(seed, n):
    rng = random.Random(seed)
    return [chain(rng) for _ in range(n)]


SEEDS = [(38001, 800), (38002, 800), (38003, 800), (38004, 800)]


@pytest.mark.parametrize("seed,n", SEEDS)
def test_the_generated_grid_has_no_wrong_price(seed, n):
    chains = grid(seed, n)
    got = ask([{"at": page, "turns": turns} for page, turns, _ in chains])
    wrong, right, handed = [], 0, 0
    for (page, turns, truth), said in zip(chains, got):
        for (sites, yearly, tax), q, s in zip(truth, turns, said):
            verdict = judge(s["text"], sites, yearly, tax)
            if verdict == "right":
                right += 1
            elif verdict == "handoff":
                handed += 1
            else:
                wrong.append(f"[{page}] {' / '.join(turns)} :: {q} -> {verdict}")
    assert not wrong, f"{len(wrong)} wrong of {right + handed + len(wrong)}:\n" + "\n".join(wrong[:40])
    # The guard reads most of the grid whole: hand-offs are the exception, not the rule. 3.65.0: 0.8 -> 0.78 (79.4% and
    # 80.0% of seeds 38001/38004 read whole): the strict grammar (round 42) hands off a made-up trade's follow-ups and
    # leftover words instead of pricing around them.
    assert right >= 0.78 * (right + handed), (right, handed)


def test_the_grid_is_big_and_fixed():
    total = sum(n for _, n in SEEDS)
    assert total >= 3000
    assert grid(38001, 5) == grid(38001, 5)


# ---------------------------------------------------------------- follow-ups that change the estate, and frames the reader was not written for

ORD_WORDS = {3: "third", 4: "fourth", 5: "fifth", 6: "sixth", 7: "seventh", 8: "eighth", 9: "ninth", 10: "tenth"}


def edit_chain(rng):
    """A first estimate of one trade, then a change to it: (page, turns, truth per turn)."""
    nn, kind = rng.choice([(x, R) for x in FOOD] + [(x, PH) for x in CARE] + [(made_up(rng), R)])
    N, M = rng.randint(2, 8), rng.randint(1, 14)
    q = rng.choice(["{o}{n} {nn}, {m} fridges in each", "{o}{n} {nn} with {m} fridges each", "{o}{n} {nn}, {m} fridges apiece"]).format(
        o=rng.choice(OPEN), n=num(rng, N), nn=nn, m=num(rng, M))
    sites = [(M, kind)] * N
    turns, truth = [q], [(sites, False, None)]
    yearly, tax = False, None
    for _ in range(rng.choice([1, 2, 2, 3])):
        roll = rng.random()
        if roll < 0.25 and len(sites) + 1 in ORD_WORDS:
            turns.append(rng.choice(["we're adding a {o}", "and if we add a {o}", "what about a {o} one", "add a {o}"]).format(o=ORD_WORDS[len(sites) + 1]))
            sites = sites + [(sites[0][0], kind)] if all(x == sites[0] for x in sites) else None
        elif roll < 0.45:
            P = rng.randint(1, 16)
            turns.append(rng.choice(["add another with {p}", "and another one with {p} fridges", "plus one more with {p} fridges"]).format(p=num(rng, P)))
            sites = sites + [(P, kind)]
        elif roll < 0.65:
            K, P = rng.randint(1, len(sites)), rng.randint(1, 16)
            if K != len(sites) and len({x for x in sites}) != 1:
                sites = None
            else:
                turns.append(rng.choice(["and if {k} of them had {p} fridges", "what if {k} of them have {p}", "say {k} of them had {p} fridges"]).format(k=num(rng, K), p=num(rng, P)))
                sites = sites[:len(sites) - K] + [(P, kind)] * K
        elif roll < 0.8 and tax is None:
            tax = rng.choice([7, 10, 20, 19])
            turns.append(rng.choice(FOLLOW_TAX).format(t=tax))
        else:
            yearly = True
            turns.append(rng.choice(FOLLOW_YEAR))
        if sites is None:
            turns.pop()
            break
        truth.append((sites, yearly, tax))
    return rng.choice(["p", "v"]), turns, truth


def wild_start(rng):
    """Frames written after the reader, each with its true estate."""
    nn, kind = rng.choice([(x, R) for x in FOOD] + [(x, PH) for x in CARE] + [(made_up(rng), R)])
    N, M, P = rng.randint(2, 7), rng.randint(1, 14), rng.randint(1, 14)
    f = rng.randrange(10)
    if f == 0:
        return f"each of our {num(rng, N)} {nn} has {num(rng, M)} fridges, what's the price", [(M, kind)] * N
    if f == 1:
        K = rng.randint(1, N - 1)
        return f"{num(rng, N)} {nn}: {num(rng, K)} with {num(rng, M)} fridges and the rest with {num(rng, P)}", [(M, kind)] * K + [(P, kind)] * (N - K)
    if f == 2:
        T = rng.randint(N, 10 * N)
        return f"{num(rng, T)} fridges across {num(rng, N)} {nn}, price?", "spread", (T, N, kind)
    if f == 3:
        return f"{num(rng, N)} {nn}, {num(rng, M)} fridges at each, monthly?", [(M, kind)] * N
    if f == 4:
        return f"we open at 9am and have {num(rng, N)} {nn} with {num(rng, M)} fridges each", [(M, kind)] * N
    if f == 5:
        return f"call me on 07700 900123: {num(rng, N)} {nn}, {num(rng, M)} fridges each", [(M, kind)] * N
    if f == 6:
        return f"{num(rng, N)} {nn} and {num(rng, M)} fridges in each of them, how much", [(M, kind)] * N
    if f == 7:
        return f"we have {num(rng, N)} {nn}. They all have {num(rng, M)} fridges. Cost?", [(M, kind)] * N
    if f == 8:
        return f"{num(rng, N)} {nn} with about {num(rng, M)} fridges each", [(M, kind)] * N
    return f"how much for {num(rng, N)} {nn} with {num(rng, M)} or {num(rng, P)} fridges each", None


@pytest.mark.parametrize("seed", [38101, 38102])
def test_changes_to_the_estate_are_priced_right_or_handed_off(seed):
    rng = random.Random(seed)
    chains = [edit_chain(rng) for _ in range(300)]
    got = ask([{"at": page, "turns": turns} for page, turns, _ in chains])
    wrong, right = [], 0
    for (page, turns, truth), said in zip(chains, got):
        for (sites, yearly, tax), q, s in zip(truth, turns, said):
            verdict = judge(s["text"], sites, yearly, tax)
            right += verdict == "right"
            if verdict not in ("right", "handoff"):
                wrong.append(f"[{page}] {' / '.join(turns)} :: {q} -> {verdict}")
    assert not wrong, f"{len(wrong)} wrong:\n" + "\n".join(wrong[:40])
    assert right > 600, right


@pytest.mark.parametrize("seed", [38201, 38202])
def test_frames_the_reader_was_not_written_for_are_right_or_handed_off(seed):
    rng = random.Random(seed)
    rows = [wild_start(rng) for _ in range(250)]
    got = ask([{"at": "p", "turns": [row[0]]} for row in rows])
    wrong = []
    for row, said in zip(rows, got):
        text = said[0]["text"]
        if row[1] is None:
            if not HANDOFF.search(lead(text)) and re.search(r"\$\d", lead(text)) and "or" in row[0]:
                figs = FIG.findall(lead(text))
                # 3.66.0: two counts that price the same get that figure, read as both ("× 3 or 6 fridges; it comes to
                # the same either way"); round 43's fuzz checks the figure is exact and that a pair pricing differently
                # gets none.
                same = re.search(r"\d+ or \d+ (?:fridges|freezers)\b.*; it comes to the same either way\.$", said[0].get("read") or "")
                if len(figs) == 1 and not same:
                    wrong.append(f"{row[0]} -> one figure for an either-or: {lead(text)[:160]}")
            continue
        if row[1] == "spread":
            T, N, kind = row[2]
            sites = [(T // N + (1 if i < T % N else 0), kind) for i in range(N)]
        else:
            sites = row[1]
        verdict = judge(text, sites, False, None)
        if verdict not in ("right", "handoff"):
            wrong.append(f"{row[0]} -> {verdict}")
    assert not wrong, f"{len(wrong)} wrong:\n" + "\n".join(wrong[:40])
