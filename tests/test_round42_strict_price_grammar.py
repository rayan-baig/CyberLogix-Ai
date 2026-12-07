"""A price only for what is fully understood (3.65.0).

Round 42 found confident wrong figures wherever Pilot summed what it
could not read: "Five fridges, no wait, six" was 11 ($164), "between 6
and 8 fridges" 14, "a hundred fridges in one huge restaurant" one fridge
($59), "a couple dozen" 14, a café "with the same" as another one café.
Pilot now prices a message only when every word fits a small grammar
(counts at a business, places with a count each, a place with N and a
place with M, and the follow-ups: one more, add N, N more at each, drop
one, make it N, yearly, tax). A leftover word, a number with no slot, a
correction, a range or a scale word it doesn't model gets no figure: what
it understood and the calculator link, or one short question. One gate
re-reads every priced answer that way and suppresses a figure the
message doesn't say, and every priced answer starts with its reading
("I read this as: 3 restaurants x 4 fridges").

This file holds a seeded adversarial fuzz of over three thousand
messages to that (each answer exactly pricing.quote_monthly, with its tax
or year, or no figure at all), and the round's other fixes.
"""

import random
import re
from pathlib import Path

import pricing
from domain import PLAN_TIERS
from tests.test_round33_estimate_chains import money, run_convs, taxed

ROOT = Path(__file__).resolve().parent.parent
PILOT = (ROOT / "static" / "pilot-kryozyn.js").read_text()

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
      const got = chat.send(words);
      const text = got.promise ? await got.promise : (got.text || got.note || "");
      said.push({ topic: chat.given.answeredTopic(), text: String(text), read: got.read || null });
      await chat.tick();
    }
    out.push(said);
  }
  restore();
  process.stdout.write(JSON.stringify(out));
})();
"""

R, P = "restaurant", "pharmacy"
STARTER_UNITS = PLAN_TIERS[pricing.STARTER_PLAN]["max_sensors"]
ENTERPRISE_MAX = PLAN_TIERS["enterprise"]["max_sensors"]


def monthly(sites):
    """pricing.quote_monthly for [(kind, count), ...]: one location each, every unit past the allowance extra."""
    if len(sites) == 1 and sites[0][0] == R and sites[0][1] <= STARTER_UNITS:
        return pricing.quote_monthly({R: 1}, plan=pricing.STARTER_PLAN)
    kinds = {}
    for kind, _ in sites:
        kinds[kind] = kinds.get(kind, 0) + 1
    base = pricing.quote_monthly(kinds)
    extra = 0.0
    for kind, n in sites:
        one = pricing.quote_monthly({kind: 1})
        extra += pricing.quote_monthly({kind: 1}, units_at_each_location={kind: n}) - one
    return round(base + extra, 2)


def ways(sites, tax=None):
    """Every figure an answer may lead with for the estate: by the month or the year, with the tax said."""
    m = monthly(sites)
    y = pricing.yearly_price(m)
    out = {round(m, 2), round(y, 2)}
    if tax is not None:
        out |= {taxed(m, tax), taxed(y, tax)}
    return out


FIG = re.compile(r"\$([\d,]+(?:\.\d{1,2})?)(?:\*\*)?\s+a\s+(?:month|year)\b")


def lead_figures(text):
    head = text.split("\n\n", 1)[0]
    return {float(x.replace(",", "")) for x in FIG.findall(head)}


BIZ = [("restaurant", "restaurants", R), ("cafe", "cafes", R), ("café", "cafés", R), ("bakery", "bakeries", R),
       ("deli", "delis", R), ("pub", "pubs", R), ("pharmacy", "pharmacies", P), ("bistro", "bistros", R)]
UNITS = ["fridges", "freezers", "units", "sensors", "coolers"]
PAGES = ["v", "p", "h", "t", "g"]
WORD = {1: "one", 2: "two", 3: "three", 4: "four", 5: "five", 6: "six", 7: "seven", 8: "eight", 9: "nine", 10: "ten",
        11: "eleven", 12: "twelve"}
EXACT, NONE = "exact", "none"


def fuzz_cases(seed=4242):
    """[(page, turns, [(kind of check, acceptable figures) for each turn], family)]: seeded, the same every run."""
    rnd = random.Random(seed)
    cases = []

    def add(turns, checks, family):
        cases.append((rnd.choice(PAGES), turns, checks, family))

    def biz(kind=None):
        while True:
            b = rnd.choice(BIZ)
            if kind is None or b[2] == kind:
                return b

    for _ in range(130):
        # Clean, in the grammar: exact or no figure, never another one.
        s, pl, kind = biz()
        n, k, a, b = rnd.randint(1, 16), rnd.randint(2, 6), rnd.randint(1, 14), rnd.randint(1, 14)
        u = rnd.choice(UNITS)
        add([rnd.choice([f"{n} {u} at a {s}, how much?", f"a {s} with {n} {u}, price?", f"how much for {n} {u} at one {s}"])],
            [(EXACT, ways([(kind, n)]))], "clean")
        add([rnd.choice([f"{k} {pl}, {n} {u} each, monthly?", f"{k} {pl} with {n} {u} each", f"price for {k} {pl} x {n} {u}"])],
            [(EXACT, ways([(kind, n)] * k))], "clean")
        add([f"a {s} with {a} {u} and a {s} with {b}, cost?"], [(EXACT, ways([(kind, a), (kind, b)]))], "clean")
        # Ranges: one exact count or no figure, and a range is no count.
        lo, hi = rnd.randint(2, 12), rnd.randint(13, 20)
        add([rnd.choice([f"between {lo} and {hi} {u} at a {s}, price?", f"{lo} to {hi} {u} at a {s}", f"a {s} with {lo}-{hi} {u}, how much",
                         f"{lo} or {hi} {u} in a {s}, monthly?", f"somewhere between {lo} and {hi} {u}, one {s}"])],
            [(NONE, set())], "range")
        # Corrections: never summed; the corrected count only by an explicit template.
        add([rnd.choice([f"{lo} {u}, sorry, I mean {hi}, at a {s}", f"a {s} with {lo}, no wait {hi} {u}",
                         f"{WORD.get(lo, lo)} {u}, no wait, {WORD.get(hi, hi)}, at one {s}", f"{lo} {u} at a {s}, I mean {hi}"])],
            [(NONE, ways([(kind, hi)]))], "correction")

    scale = [("a hundred", 100), ("a couple dozen", 24), ("a baker's dozen", 13), ("two dozen", 24), ("half a dozen", 6),
             ("a dozen", 12), ("a couple hundred", 200), ("a gross of", 144), ("a thousand", 1000), ("three dozen", 36),
             ("a dozen and a half", 18), ("a score of", 20)]
    for _ in range(250):
        s, pl, kind = biz()
        said, n = rnd.choice(scale)
        u = rnd.choice(UNITS)
        ok = ways([(kind, n)]) if n <= ENTERPRISE_MAX else set()
        add([rnd.choice([f"{said} {u} in one huge {s}, monthly?", f"we've got {said} {u} at a single {s}, price?",
                         f"{said} {u} at one {s}"])], [(NONE, ok)], "scale")

    for _ in range(220):
        s, pl, kind = biz()
        k, n, a, b = rnd.randint(2, 6), rnd.randint(1, 14), rnd.randint(1, 6), rnd.randint(1, 4)
        u = rnd.choice(UNITS)
        # Form-style counts and "the same again".
        form = rnd.choice([f"{pl}: {k}. {u} per {s}: {n}.", f"locations = {k}, {u} each = {n}", f"number of {pl}: {k}; {u} at each: {n}"])
        # "locations" names no trade: the restaurant rate, as the calculator's default.
        add([form], [(NONE, ways([(R if form.startswith("locations") else kind, n)] * k))], "form")
        add([rnd.choice([f"a {s} with {a} fridges and {b} freezers, and another {s} just the same, monthly?",
                         f"a {s} with {a} {u}, and another {s} with the same", f"one {s} with {a} {u}, same again for a second {s}"])],
            [(NONE, ways([(kind, a + b)] * 2) | ways([(kind, a)] * 2))], "same")
        # Per-unit-type lists: every kind counted once, at one location.
        add([rnd.choice([f"a {s} with {a} fridges, {b} freezers and a walk-in", f"{a} upright and {b} under-counter fridges at a {s}",
                         f"{a} fridges plus {b} freezers at a {s}, price?"])],
            [(NONE, ways([(kind, a + b + 1)]) | ways([(kind, a + b)]))], "units")
        # A sensor inside a unit is where it goes, not a location: one unit at most, or no figure.
        add([rnd.choice([f"can I put {WORD.get(b, b)} sensors in one walk-in, price?", f"a sensor in a wine fridge at a {s}, how much",
                         f"{b} probes inside a chest freezer, cost?"])], [(NONE, ways([(kind, 1)]) | ways([(R, 1)]))], "inside")

    nested = [("cafe", "pharmacy"), ("deli", "pharmacy"), ("cafe", "museum"), ("bar", "hotel"), ("kiosk", "hospital")]
    for _ in range(120):
        inner, outer = rnd.choice(nested)
        n = rnd.randint(1, 9)
        one = ways([(R, n)]) | ways([(P, n)])
        add([rnd.choice([f"a little {inner} inside a {outer} with {n} fridges, cost?", f"the {inner} in our {outer} has {n} fridges, price?",
                         f"a {inner} within a {outer}, {n} fridges, monthly?"])], [(NONE, one)], "nested")

    for _ in range(230):
        # Follow-ups: each change worked out on the estate before it, or no figure.
        s, pl, kind = biz(R)
        k, n, d = rnd.randint(2, 5), rnd.randint(2, 12), rnd.randint(1, 4)
        u = rnd.choice(["fridges", "freezers", "units"])
        start = [(kind, n)] * k
        edits = [
            (f"and {d} more at each?", [(kind, n + d)] * k),
            (f"add {d} {u} at each one", [(kind, n + d)] * k),
            (f"what if the first one had {n + d}", [(kind, n + d)] + [(kind, n)] * (k - 1)),
            (f"and {d} more at the first one", [(kind, n + d)] + [(kind, n)] * (k - 1)),
            ("drop one", [(kind, n)] * (k - 1)),
            (f"make it {n + d} each", [(kind, n + d)] * k),
            (f"and one more {s} with {d + 1}", start + [(kind, d + 1)]),
            ("one more location", "more"),
        ]
        said, after = rnd.choice(edits)
        # "one more location": its count not said, so either one like the others (the read line says so) or up to 10.
        more = [start + [(kind, n)], start + [(kind, 10)]] if after == "more" else None
        tax = rnd.choice([None, 20, 8.875, 7])
        third = rnd.choice(["and paid yearly?", f"plus {tax}% tax?" if tax else "and paid yearly?"])
        allow = (lambda t=None: ways(more[0], t) | ways(more[1], t)) if more else (lambda t=None: ways(after, t))
        checks = [(EXACT, ways(start)), (NONE, allow())]
        turns = [f"{k} {pl} with {n} {u} each, how much?", said]
        turns.append(third)
        checks.append((NONE, allow(tax if "tax" in third else None)))
        add(turns, checks, "edit")

    de_units = ["Kühlschränken", "Geräten", "Kühlgeräten"]
    for _ in range(210):
        n, k, d = rnd.randint(4, 25), rnd.randint(2, 6), rnd.randint(1, 3)
        u = rnd.choice(de_units)
        cases.append(("g", [f"Ein Supermarkt mit {n} {u}", f"Und {d} Geräte weniger?"],
                      [(NONE, ways([(R, n)])), (NONE, ways([(R, n - d)]))], "german"))
        cases.append((rnd.choice(["g", "v"]), [rnd.choice([f"Was kostet ein Restaurant mit {n} {u}?", f"{k} Filialen mit je {min(n, 12)} {u}?",
                                                           f"Zwischen {n} und {n + 3} {u} in einer Bäckerei?"])],
                      [(NONE, ways([(R, n)]) | ways([(R, min(n, 12))] * k))], "german"))
    return cases


def test_adversarial_fuzz_every_figure_is_the_rate_card_or_none():
    cases = fuzz_cases()
    turns = sum(len(t) for _, t, _, _ in cases)
    assert turns >= 3000, turns
    got = run_convs(RUNNER, [{"at": at, "turns": t} for at, t, _, _ in cases], timeout=1500)
    wrong, priced, unread = [], {}, []
    for (at, t, checks, family), said in zip(cases, got):
        for words, (how, ok), answer in zip(t, checks, said):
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
    # Every priced estimate says how it read the message, first.
    assert unread == [], "\n".join(unread[:20])
    # The grammar still prices what it should: the clean and follow-up families are mostly priced.
    # At 3.65.0: clean 390 of 390, edit 690 of 690, german 565 of 630 turns priced.
    assert priced.get("clean", 0) >= 370 and priced.get("edit", 0) >= 650 and priced.get("german", 0) >= 500, priced


# ---------------------------------------------------------------- the round's own messages

def _ask(convs):
    return run_convs(RUNNER, [{"at": at, "turns": t} for at, t in convs])


def test_reviewer_traps_get_the_exact_figure_or_none():
    # 3.67.0: a range whose two counts cost the same is priced, as "eight, or maybe nine" already was.
    traps = [("Five fridges, no wait, six, at a cafe", {149.0}), ("between 6 and 8 fridges at a restaurant", {149.0}),
             ("a hundred fridges in one huge restaurant, monthly?", {1499.0}), ("a couple dozen fridges at one bistro", {359.0}),
             ("a baker's dozen of fridges at a deli", {194.0}), ("restaurants: 3. fridges per restaurant: 4.", {447.0}),
             ("a cafe with 2 fridges and a freezer, and another cafe just the same, monthly?", {298.0}),
             ("a little café inside a pharmacy with 2 fridges, cost?", {59.0, 199.0})]
    got = _ask([("p", [w]) for w, _ in traps])
    for (words, ok), said in zip(traps, got):
        figs = lead_figures(said[0]["text"])
        assert figs <= ok, f"{words}: {said[0]['text'][:200]}"
    # Never the old sums.
    assert "$164" not in got[0][0]["text"] and "$209" not in got[1][0]["text"] and "$348" not in got[7][0]["text"]


def test_every_priced_answer_starts_with_its_reading():
    got = _ask([("v", ["how much for 3 restaurants with 4 fridges each"]), ("v", ["a café with 2 fridges, price?"]),
                ("v", ["2 cafes with 4 and 6 fridges, how much", "what if the second had 13 instead"])])
    assert got[0][0]["read"] == "I read this as: 3 restaurants × 4 fridges."
    assert got[1][0]["read"] == "I read this as: 1 cafe × 2 fridges."
    assert got[2][1]["read"] == "I read this as: 1 cafe × 4 fridges + 1 cafe × 13 fridges."
    assert "$343 a month" in got[2][1]["text"]


def test_a_total_shared_out_names_the_plan_and_no_figure():
    got = _ask([("v", ["60 fridges across 5 locations price"]), ("v", ["we have 55 sensors in total over 6 restaurants, which plan"]),
                ("v", ["how much for 20 fridges across 3 restaurants"])])
    assert got[0][0]["text"].startswith("**60 fridges or freezers in all is past Growth's 50 sensors, so Enterprise;")
    assert got[1][0]["text"].startswith("**55 fridges or freezers in all is past Growth's 50 sensors, so Enterprise;")
    assert got[2][0]["text"].startswith("**20 fridges or freezers in all is within Growth;")
    assert all(not lead_figures(s[0]["text"]) and "$" not in s[0]["text"].split("\n\n")[0] for s in got)


def test_the_old_sums_block_is_gone():
    # 3.64.0's qty41 sums/inRun/said block: deleted, not patched.
    assert "qty41" not in PILOT and "inRun" not in PILOT
    assert "function gate42(" in PILOT and "function parse42(" in PILOT


def test_a_new_business_wins_over_the_last_one_on_a_term():
    got = _ask([("v", ["a pharmacy with 14 fridges", "if I pick a 3 year term for one restaurant, what do years 2 and 3 cost a month?"]),
                ("v", ["one restaurant, 3 year term, years 2 and 3?"])])
    for said in (got[0][1], got[1][0]):
        assert "$156.45 and $164.27 a month" in said["text"], said["text"][:200]
        assert "pharmacy" not in said["text"].split("\n\n")[0]


def test_ask_back_only_for_a_place_or_trade_word():
    got = _ask([("o", ["how much for 12 months paid together at our current setup?"]), ("g", ["Muss ich mich für ein Jahr binden?"]),
                ("v", ["a nail salon with one fridge, cost?"]), ("v", ["41 fridges at a Hair Salon"]),
                ("v", ["the NHS hospital dispensary has 3 fridges, price?"])])
    assert "Which kind of business" not in got[0][0]["text"] and "$4,470" in got[0][0]["text"]
    assert "Which kind of business" not in got[1][0]["text"] and "No lock-in" in got[1][0]["text"]
    assert got[2][0]["text"].startswith("**A nail salon is priced by quote")
    assert got[3][0]["text"].startswith("**A Hair Salon is priced by quote") and "41" not in got[3][0]["text"].split("\n\n")[0]
    assert got[4][0]["text"].startswith("**Which kind of business is the NHS hospital?**")


def test_quote_trades_blood_donors_and_wine():
    words = ["a blood donor clinic with 3 fridges", "a donor clinic with 2 fridges, price", "blood bank with 3 fridges how much",
             "a wine cellar with 2 coolers, price?", "wine storage with 4 fridges price"]
    got = _ask([("v", [w]) for w in words])
    for w, said in zip(words, got):
        head = said[0]["text"].split("\n\n")[0]
        assert "priced by quote" in head and not lead_figures(said[0]["text"]), f"{w}: {head}"


def test_german_cancel_term_fewer_and_compounds():
    got = _ask([("g", ["Komme ich jeden Monat aus dem Vertrag raus?"]), ("g", ["Kann ich aus dem Vertrag heraus?"]),
                ("g", ["Wie lange ist die Laufzeit?"]), ("g", ["Ein Supermarkt mit 25 Kühlgeräten", "Und 2 Geräte weniger?"]),
                ("g", ["Was kostet eine Krankenhauskantine mit 4 Kühlschränken?"]), ("g", ["Eine Schulmensa mit 6 Kühlschränken, Preis?"]),
                ("g", ["Eine Hotelküche mit 5 Geräten, was kostet das?"])])
    for said in got[:3]:
        assert "No lock-in" in said[0]["text"]
    assert "$344 a month" in got[3][1]["text"] and got[3][1]["read"] == "I read this as: 1 supermarket × 23 fridges."
    for said in got[4:]:
        assert "$149 a month" in said[0]["text"] and "Which kind of business" not in said[0]["text"]
    assert got[4][0]["read"] == "I read this as: 1 hospital canteen × 4 fridges."


def test_owner_hand_offs_answered_from_the_account():
    got = _ask([("o", ["remind me what we're charged each month at the moment"]), ("o", ["what would we pay with the Kitchen Safety Bundle added?"]),
                ("o", ["who signed our agreement?"]), ("o", ["what PO number is on our invoice?"]), ("o", ["do we get a chain discount?"]),
                ("o", ["I want my sous chef to get the alerts too, how?"]), ("g", ["Meine Schichtleiterin soll die Warnungen aufs Handy kriegen, wie geht das?"])])
    assert got[0][0]["text"].startswith("**You're charged $447 a month**")
    assert got[1][0]["text"].startswith("**With the Kitchen Safety Bundle: $534 a month.** Your $447 now, plus $29 a month for each of your 3 locations ($87).")
    assert got[2][0]["text"].startswith("**Morgan Hale signed your agreement**")
    assert got[3][0]["text"].startswith("**Your PO number is JV-PO-1042.**")
    assert "chain discount starts at 5" in got[4][0]["text"]
    for said in got[5:]:
        assert "**Who gets alerts**" in said[0]["text"]


def test_widened_templates_and_no_hijacked_topic_answers():
    got = _ask([
        ("v", ["what's the difference between starter and growth"]),
        ("o", ["how many sensors are we paying for", "make that yearly"]),
        ("g", ["Wo finde ich meine Rechnungen?"]),
        ("v", ["Starter vs Growth for 3 fridges, which one?"]),
        ("v", ["2 cafes at 4 fridges"]),
        ("v", ["price for 9 blixsnors with ten fridges each", "what's that per year"]),
        ("o", ["if we opened a 4th site with 6 fridges what would the bill become", "and a fifth with 9?"]),
        ("g", ["Eine Bäckerei mit zwei Tiefkühltruhen und einem Kühlschrank"]),
        ("g", ["Drei Bäckereien, zwei davon mit 5 Kühlschränken, eine mit 12"]),
        ("v", ["we run 3 noodle bars, 8 fridges apiece", "make it five noodle bars", "and the third one actually has 15 fridges"]),
        ("v", ["Price for 6 bakeries at 4 units each plus 2 pharmacies at 6 units each?"]),
        ("v", ["is there a bigger discount at 25 locations"]),
    ])
    # A topic answer with no count in the question is never handed off as an estimate.
    assert got[0][0]["text"].startswith("**Starter is one location with up to 3"), got[0][0]["text"][:120]
    assert got[1][0]["text"].startswith("**Your bill: Growth, 3 locations (20 sensors), $447 a month.**")
    assert "$4,470 a year" in got[1][1]["text"].split("\n\n")[0]
    assert "Starter, $59 a month" in got[2][0]["text"] and "exactly right" not in got[2][0]["text"]
    assert "$59 a month" in got[3][0]["text"].split("\n\n")[0]
    # "2 cafes at 4 fridges" is two places, never a third one "at 4 fridges".
    assert "$447" not in got[4][0]["text"]
    # After a hand-off, "what's that per year" prices nothing (it once priced "10 fridges", $1,490).
    assert not lead_figures(got[5][1]["text"]), got[5][1]["text"][:160]
    assert "$596 a month" in got[6][0]["text"].split("\n\n")[0] and "$670.50 a month" in got[6][1]["text"].split("\n\n")[0]
    assert "$59 a month" in got[7][0]["text"].split("\n\n")[0] and "freezers" in got[7][0]["read"]
    assert "$477 a month" in got[8][0]["text"].split("\n\n")[0]
    assert "$745.50 a month" in got[9][2]["text"].split("\n\n")[0]
    assert "$1,162.80 a month" in got[10][0]["text"].split("\n\n")[0]
    assert "$2,980 a month" in got[11][0]["text"].split("\n\n")[0]


def test_a_unit_inside_a_unit_a_skipped_location_and_the_marginal_unit():
    got = _ask([
        ("p", ["can I put two sensors in one walk-in, what's the price"]),
        ("o", ["how much is a 5th location"]),
        ("v", ["how much is a 12th fridge"]),
        ("v", ["how much for each fridge over 10"]),
        ("v", ["we're an animal hospital with 3 fridges, what's the price"]),
        ("v", ["what's the price for 1 cafe with 12 fridges", "and 15 fridges?"]),
        ("v", ["starter or growth if I have a fridge, 2 freezers and a bottle cooler"]),
        ("o", ["what if we closed harbourside", "add 2 sites with 4 each", "how much would 2 more sites add"]),
        ("o", ["how much would we save by paying yearly", "open a location in Leeds"]),
    ])
    # A sensor inside a walk-in is not two locations.
    assert not lead_figures(got[0][0]["text"]), got[0][0]["text"][:160]
    # The demo owner has 3 locations: "a 5th" skips one, so it is asked about, not priced as 5.
    assert not lead_figures(got[1][0]["text"]) and "doesn't follow on" in got[1][0]["text"]
    assert got[2][0]["text"].startswith("**$15 a month"), got[2][0]["text"][:120]
    assert got[3][0]["text"].startswith("**$15 a month"), got[3][0]["text"][:120]
    assert "$199 a month" in got[4][0]["text"].split("\n\n")[0]
    assert "$224 a month" in got[5][1]["text"].split("\n\n")[0]
    assert "$149 a month" in got[6][0]["text"].split("\n\n")[0]
    # After the owner's what-if, a fragment goes on from it; a whole question is about the bill as it is.
    assert "$596 a month" in got[7][1]["text"].split("\n\n")[0] and "$670.50 a month" in got[7][2]["text"].split("\n\n")[0]
    # A yearly saving compares; it doesn't make the next what-if yearly.
    assert "$596 a month" in got[8][1]["text"].split("\n\n")[0] and got[8][1]["read"], got[8][1]


def test_send_a_test_alert_stays_in_reach_until_all_four_steps_are_done():
    html = (ROOT / "static" / "console.html").read_text()
    js = (ROOT / "static" / "console.js").read_text()
    assert 'id="first-day-act"' in html
    render = js[js.index("function renderFirstDay"):]
    render = render[:render.index("\n}\n")]
    # On the one-line card "Send a test" is drawn, whichever step is next, until it is done.
    assert re.search(r'\$\("first-day-act"\)', render)
    assert 'step.key === "test" && !step.done' in render and "actions(testStep)" in render


def test_the_for_index_has_real_links_and_plurals_redirect(api):
    page = api.get("/for")
    assert page.status_code == 200 and '<a href="/for/restaurant">' in page.text
    moved = api.get("/for/restaurants", follow_redirects=False)
    assert moved.status_code == 301 and moved.headers["location"] == "/for/restaurant"
    assert api.get("/for/zzzz", follow_redirects=False).status_code == 404


def test_the_version_is_3_65_0():
    # 3.66.0 moved VERSION on; the 3.65.0 entry stays in the changelog.
    assert "## 3.65.0 — 2026-12-07" in (ROOT / "CHANGELOG.md").read_text(encoding="utf-8")
