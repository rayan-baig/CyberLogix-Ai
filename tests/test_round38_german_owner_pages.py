"""German, the signed-in account's figures, the owner's gaps and the page polish (3.61.0).

The price guard and its grid are in test_round38_price_guard.py. This file
holds the rest of round 38:

- 50 German questions not asked before, each with its topic: the trial
  called "Test" or "Testzeit" (never the test alert), "kostenlos testen",
  "versteckte Kosten", "monatlich kündigen", "am kältesten", "Wo finde ich
  die Rechnung", a greeting in front ("Hallo, ...", "Moin, ...").
- The signed-in account's own figures: "what's our monthly cost" is the
  paid account's $447 and, on a trial, what the trial turns into ($59 for
  one location with up to 3), then $70.80 with 20% VAT and $708 a year.
- The owner's gaps: 288 readings a day, the 10% off two sites away, whose
  wifi is weakest, the discounts listed, the 2028 bill, a site opening in a
  city (with or without a unit word), and the follow-up's tax on it.
- The page polish: no price line twice on the landing cards and Growth's
  "$149 a location a month", German letters spelled out in a sensor id,
  a freezer's limit as a whole degree (-12°C), the landing page about
  4,500px at 1440 wide.
- The confident-wrong answers of the round's own pass, put right: "can I
  mix Starter at one shop and Growth at another" is no estimate, "a second
  tearoom with 2 fridges" with no first one is not $59, "add a site in
  Leeds with 4" is a site and not the country answer, and "café" with its
  accent is read as "cafe".
"""

import json
import re
import shutil
import subprocess
from pathlib import Path

import pytest

import tests.test_round13_dialogs_fit as R13
from tests.test_round33_estimate_chains import HARNESS, lead

ROOT = Path(__file__).resolve().parent.parent
STATIC = ROOT / "static"
PILOT = (STATIC / "pilot-kryozyn.js").read_text()
CONSOLE_JS = (STATIC / "console.js").read_text()
LANDING_JS = (STATIC / "landing.js").read_text()
INDEX = (STATIC / "index.html").read_text()
HANDOFF = re.compile(r"won't guess|can't tell|built-in answer|isn't built in|don't have a built-in|exactly right")

# The pages: AT8's (v visitor, p pricing, h help, o the demo owner, y a
# paid account, s setup, t a UK trial with no sensors, g a German trial)
# and u, a UK trial with one fridge.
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
      said.push({ topic: chat.given.answeredTopic(), text: String(text) });
      if (chat.tick) await chat.tick();
    }
    out.push(said);
  }
  restore();
  process.stdout.write(JSON.stringify(out));
})().catch((e) => { console.error(e && e.stack || e); process.exit(1); });
"""


def _ask(convs):
    node = shutil.which("node")
    if node is None:
        pytest.skip("node is not installed")
    done = subprocess.run([node, "-e", RUNNER, str(HARNESS)], input=json.dumps(convs), capture_output=True, text=True, timeout=900)
    assert done.returncode == 0, done.stderr[-2000:]
    return json.loads(done.stdout)


# ---------------------------------------------------------------- 50 German questions, new this round

GERMAN38 = [
    # (page, question, topics that answer it)
    ("v", "Hallo, was kostet Kryozyn für ein Café?", "price|quote"),
    ("v", "Guten Tag, gibt es eine Testphase?", "trial"),
    ("v", "Was macht ihr eigentlich?", "about|cafe|what|helpmenu"),
    ("v", "Was macht Kryozyn genau?", "about|cafe|what"),
    ("v", "Gibt es Rabatt bei jährlicher Zahlung?", "yearly|discounts"),
    ("v", "Was kostet es bei jährlicher Zahlung?", "yearly|price"),
    ("v", "Wie lange ist die Testzeit?", "trial|trialend"),
    ("v", "Muss ich für den Test eine Kreditkarte angeben?", "nocard"),
    ("v", "Wir haben zwei Cafés mit je 3 Kühlschränken, was kostet das?", "quote"),
    ("v", "Wir haben drei Bäckereien mit je 5 Kühlschränken, was kostet das im Jahr?", "quote"),
    ("v", "Ich habe eine Tierarztpraxis mit 2 Kühlschränken, was kostet das?", "quote"),
    ("v", "Wir sind eine Zahnarztpraxis mit einem Kühlschrank, was kostet das?", "quote"),
    ("v", "Was kostet ein Restaurant mit 12 Kühlschränken?", "quote"),
    ("v", "Vier Filialen mit je 6 Kühlschränken, was kostet das monatlich?", "quote"),
    ("v", "Gibt es eine Kündigungsfrist?", "cancel"),
    ("v", "Kann ich monatlich kündigen?", "cancel"),
    ("v", "Welche Sensoren kann ich benutzen?", "sensors"),
    ("v", "Muss ich Sensoren bei euch kaufen?", "sensors"),
    ("v", "Wie schnell bekomme ich eine SMS?", "speed|ifwarm"),
    ("v", "Was passiert, wenn das WLAN ausfällt?", "power|wifi|internet"),
    ("v", "Was ist, wenn der Strom ausfällt?", "power"),
    ("v", "Wie warm darf ein Kühlschrank sein?", "limits|limitnow"),
    ("v", "Wie kalt muss ein Gefrierschrank sein?", "limits"),
    ("v", "Kostet die Einrichtung etwas?", "fees"),
    ("v", "Gibt es versteckte Kosten?", "fees|price"),
    ("v", "Wo sind meine Daten gespeichert?", "datawhere"),
    ("v", "Wie lange werden die Daten aufbewahrt?", "retention"),
    ("v", "Kann ich die Messwerte als CSV exportieren?", "export"),
    ("v", "Gibt es eine Handy-App?", "app"),
    ("v", "Kann ich das kostenlos testen?", "trial|try"),
    ("v", "Was kostet ein zusätzlicher Kühlschrank?", "extraunit"),
    ("v", "Ab wie vielen Filialen gibt es Rabatt?", "quote|chain|discounts"),
    ("v", "Welche Rabatte gibt es?", "discounts"),
    ("v", "Funktioniert das auch für eine Metzgerei?", "cafe|sector"),
    ("v", "Bekomme ich einen Anruf, wenn niemand antwortet?", "calls|night"),
    ("g", "Wie lange läuft mein Test noch?", "trialend"),
    ("g", "Wie füge ich unseren Koch als Kontakt hinzu?", "team|addperson|addlogin"),
    ("g", "Wie lade ich einen Kollegen ein?", "addlogin|team"),
    ("g", "Welcher Kühlschrank ist gerade am kältesten?", "warmest|coldest|status"),
    ("g", "Wie sende ich eine Test-SMS?", "testalert"),
    ("g", "Wie ändere ich die Grenzwerte?", "limit"),
    ("g", "Wie entferne ich einen Kühlschrank?", "removeunit"),
    ("g", "Was kostet das für uns?", "trialafter|bill|quote"),
    ("g", "Wie viel zahlen wir nach dem Test?", "trialafter"),
    ("g", "Kann ich die Alarme nachts stummschalten?", "pause|night|quiet"),
    ("g", "Wie bekomme ich das Protokoll für den Lebensmittelkontrolleur?", "log|inspector"),
    ("g", "Wo finde ich die Rechnung?", "bill"),
    ("g", "Wie ändere ich meine E-Mail-Adresse?", "email|account|profile"),
    ("g", "Hallo, wie viele Tage habe ich noch?", "trialend"),
    ("g", "Moin, wie füge ich einen Sensor hinzu?", "addunit|connect"),
]


def test_fifty_new_german_questions_each_get_their_answer():
    assert len(GERMAN38) >= 50 and len({q for _, q, _ in GERMAN38}) == len(GERMAN38)
    from tests.test_round37_counts_german_owner_data import GERMAN
    assert not {q for _, q, _ in GERMAN38} & {q for _, q, _ in GERMAN}, "the 50 are new"
    got = _ask([{"at": at, "turns": [q]} for at, q, _ in GERMAN38])
    bad = []
    for (at, q, want), (said,) in zip(GERMAN38, got):
        if said["topic"] is None or not re.fullmatch(want, said["topic"]) or HANDOFF.search(lead(said["text"])):
            bad.append(f"{at}: {q} -> {said['topic']}: {lead(said['text'])[:100]!r} (want {want})")
    assert not bad, "\n".join(bad)


def test_the_trial_said_test_is_the_trial_not_the_test_alert():
    a, b = _ask([{"at": "v", "turns": ["Muss ich für den Test eine Kreditkarte angeben?"]},
                 {"at": "g", "turns": ["Wie sende ich eine Test-SMS?"]}])
    assert a[0]["topic"] == "nocard", a[0]
    assert b[0]["topic"] == "testalert", b[0]


# ---------------------------------------------------------------- the signed-in account's own figures

def test_our_monthly_cost_is_the_accounts_own_figure_and_on_a_trial_what_it_turns_into():
    paid, trial, de = _ask([
        {"at": "o", "turns": ["what's our monthly cost"]},
        {"at": "u", "turns": ["what's our monthly cost", "with 20% vat", "and yearly"]},
        {"at": "g", "turns": ["how much is it for us?"]},
    ])
    assert paid[0]["topic"] == "bill" and "$447 a month" in lead(paid[0]["text"]), paid[0]
    # The trial's own: one location with 1 fridge is Starter, $59; with the 20% $70.80; a year of it $708.
    assert trial[0]["topic"] == "trialafter" and "Starter, $59 a month" in lead(trial[0]["text"]), trial[0]
    assert "$70.80 a month" in lead(trial[1]["text"]), trial[1]
    assert "$708 a year" in lead(trial[2]["text"]), trial[2]
    assert de[0]["topic"] == "trialafter" and "$59 a month" in lead(de[0]["text"]), de[0]


def test_a_visitor_still_gets_the_price_list_for_our_monthly_cost():
    (said,) = _ask([{"at": "v", "turns": ["what's our monthly cost"]}])
    assert said[0]["topic"] != "trialafter" and "Your bill" not in said[0]["text"], said[0]


# ---------------------------------------------------------------- the owner's gaps

def test_the_owners_gaps_are_answered_from_the_account():
    asks = [
        ("how many readings does each sensor send per day", "readsday", r"288 readings yesterday: one about every 5 minutes"),
        ("how many more locations do we need for the 10% off", "chainown", r"you have 3 locations, and the chain discount starts at 5, so 2 more sites"),
        ("whose wifi is weakest", "signal", r"weakest signal is Old Mill / Walk-in freezer: 60%"),
        ("what discounts can we get", "discounts", r"paying yearly .* and the chain discount"),
        # 3.62.0: a one-year term has no yearly rise (it was $469.35 from Nov 20, 2027).
        ("what will our bill be in 2028", "billyear", r"no yearly rise: 2028 costs \$447 a month"),
        ("we're opening in Bristol with 8 fridges, what will our bill be", "opensite", r"across 4 locations with Bristol: Growth, \$596 a month"),
        ("add a site in Leeds with 4", "opensite", r"across 4 locations with Leeds: Growth, \$596 a month"),
    ]
    got = _ask([{"at": "o", "turns": [q]} for q, _, _ in asks])
    for (q, topic, pattern), (said,) in zip(asks, got):
        assert said["topic"] == topic and re.search(pattern, lead(said["text"])), (q, said)


def test_a_tax_after_a_new_site_is_on_the_estimate_with_the_site():
    (said,) = _ask([{"at": "o", "turns": ["we're opening in Bristol with 6 fridges", "and with 20% VAT", "do we get the chain discount"]}])
    # $596 for 7, 7, 6 and 6; with 20%, $715.20. Not the bill without Bristol ($536.40).
    assert "$715.20 a month" in lead(said[1]["text"]), said[1]
    assert said[2]["topic"] == "chainown" and "Not yet" in lead(said[2]["text"]), said[2]


def test_clear_chat_forgets_the_estimate_for_the_next_follow_up():
    node = shutil.which("node")
    if node is None:
        pytest.skip("node is not installed")
    script = r"""
const H = require(process.argv[1]);
(async () => {
  const restore = H.pinClock(H.PINNED_NOW);
  const chat = H.AT8.v();
  const one = chat.send("3 cafes with 4 fridges each");
  const a = one.promise ? await one.promise : one.text;
  chat.given.forget();
  const two = chat.send("and yearly");
  const b = two.promise ? await two.promise : two.text;
  restore();
  process.stdout.write(JSON.stringify([a, b]));
})();
"""
    done = subprocess.run([node, "-e", script, str(HARNESS)], capture_output=True, text=True, timeout=300)
    assert done.returncode == 0, done.stderr[-2000:]
    a, b = json.loads(done.stdout)
    assert "$447 a month" in lead(a)
    assert "$4,470" not in b, b


# ---------------------------------------------------------------- the round's own pass: no confident wrong

def test_the_own_pass_confident_wrong_answers_are_right_or_handed_off():
    a, b, c, d = _ask([
        {"at": "v", "turns": ["how much would 2 ice cream parlours with 6 freezers each cost per year", "can I mix Starter at one shop and Growth at another"]},
        {"at": "t", "turns": ["if I opened a second tearoom with 2 fridges, what's the total"]},
        {"at": "v", "turns": ["how much for a café?", "how much for a Café", "do you charge charities less", "do you offer a discount for schools", "what do I need to buy to get started"]},
        {"at": "v", "turns": ["we run 6 kebab shops, 3 fridges per site, what's the monthly", "I have a cafe and a pharmacy, 4 fridges at each, plus 20% VAT", "what does it cost for a florist with 3 coolers"]},
    ])
    assert "$2,980 a year" in lead(a[0]["text"])
    # No figure for a question with no count in it.
    assert not re.search(r"\$\d", lead(a[1]["text"])), a[1]
    # No first tearoom anywhere: never $59 for one location.
    assert "$59" not in lead(b[0]["text"]) and HANDOFF.search(lead(b[0]["text"])), b[0]
    for said in c[:2]:
        assert said["topic"] == "quote" and "$59 a month" in lead(said["text"]), said
    assert c[2]["topic"] == "charity" and c[3]["topic"] == "charity", c[2:4]
    assert c[4]["topic"] == "sensors", c[4]
    assert "$417.60 a month" in lead(d[1]["text"]), d[1]
    assert "priced by quote" in lead(d[2]["text"]) and "$149" not in lead(d[2]["text"]), d[2]


# ---------------------------------------------------------------- the page polish

def test_the_landing_cards_say_each_price_once_and_growth_per_location():
    # The price line comes from the plans API: Starter's flat price, Growth's and Enterprise's rate a location.
    assert "per_location_usd" in LANDING_JS and "a location a month" in LANDING_JS
    assert "feats.filter(f => f !== price" in LANDING_JS


def test_the_plans_api_carries_the_rate_a_location():
    from fastapi.testclient import TestClient
    import main
    import pricing
    body = TestClient(main.app).get("/api/licenses/plans").json()
    by = {p["plan"]: p for p in body["plans"]}
    assert by["growth"]["per_location_usd"] == pricing.PRICE_BOOK["restaurant"]["monthly_usd"] == 149
    assert by[pricing.STARTER_PLAN]["per_location_usd"] is None and by[pricing.STARTER_PLAN]["monthly_usd"] == 59


def test_a_sensor_id_spells_out_german_letters():
    node = shutil.which("node")
    if node is None:
        pytest.skip("node is not installed")
    start = CONSOLE_JS.index("function idStem(text)")
    body = CONSOLE_JS[start:CONSOLE_JS.index("\n}\n", start) + 3]
    script = body + r"""
process.stdout.write(JSON.stringify([idStem("Küche Tiefkühler"), idStem("Straße 5"), idStem("Café Öl"), idStem("Walk-in #2")]));
"""
    done = subprocess.run([node, "-e", script], capture_output=True, text=True, timeout=60)
    assert done.returncode == 0, done.stderr
    assert json.loads(done.stdout) == ["KUECHE-TIEFKUEHLER", "STRASSE-5", "CAFE-OEL", "WALK-IN-2"]
    assert "idStem(noun)" in CONSOLE_JS and "idStem(location)" in CONSOLE_JS


def test_a_freezers_limit_reads_as_a_whole_degree_and_a_fridges_keeps_one_decimal():
    from domain import display_limit, limit_temperature
    assert display_limit(10.0, "C") == -12.0 and limit_temperature(10.0, "C") == "-12°C"
    assert display_limit(0.0, "C") == -18.0
    assert display_limit(41.0, "C") == 5.0 and display_limit(46.0, "C") == 7.8 and display_limit(36.0, "C") == 2.2
    assert display_limit(90.0, "C") == 32.2
    assert display_limit(41.0, "F") == 41.0 and limit_temperature(41.0, "F") == "41°F"
    assert display_limit(None, "C") is None and limit_temperature(None, "C") == "not set"


def test_the_landing_page_folds_how_it_works_and_the_trades_on_a_wide_screen_too():
    assert INDEX.count('<details class="more" data-open-wide>') == 3
    how = INDEX[INDEX.index('id="how"'):INDEX.index('id="controls"')]
    assert "<details class=\"more\">" in how and "%%WHAT_YOU_NEED%%" in how


server = R13.server
browser = R13.browser


def test_the_landing_page_is_about_4500px_at_1440_and_each_card_says_its_price_once(browser, server):
    ctx = browser.new_context(viewport={"width": 1440, "height": 900})
    try:
        page = ctx.new_page()
        page.goto(server + "/", wait_until="networkidle")
        page.wait_for_selector(".plan .plan-price", timeout=15000)
        height = page.evaluate("document.documentElement.scrollHeight")
        assert 3500 <= height <= 4800, height
        cards = page.evaluate("[...document.querySelectorAll('.plan')].map(e => ({name: e.querySelector('.plan-name').textContent.trim(), price: e.querySelector('.plan-price').textContent.trim(), lines: [...e.querySelectorAll('li')].map(l => l.textContent.trim())}))")
        by = {c["name"]: c for c in cards}
        assert by["Growth"]["price"] == "$149 a location a month", by["Growth"]
        assert by["Starter"]["price"] == "$59 a month, flat", by["Starter"]
        for c in cards:
            figure = re.search(r"\$\d[\d,.]*|Free", c["price"])
            if figure:
                assert not any(re.search(r"(^|[^\d.,])" + re.escape(figure.group(0)) + r"(?![\d.,])", line) for line in c["lines"]), c
    finally:
        ctx.close()


def test_the_changelog_has_the_3_61_0_entry():
    assert "## 3.61.0 — 2026-12-06" in (ROOT / "CHANGELOG.md").read_text()
