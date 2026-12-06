"""Counts never grow, German read first, the owner's own data (3.60.0).

A reviewer found confidently wrong bills from German and from follow-ups:
"Wir haben drei Filialen mit je 4 Kühlschränken" was $447 for the wrong
reason, "zwei Restaurants mit je 5" lost a location, a dentist or a vet
was priced as a restaurant, "and 5?" on a one-location estimate and "and
if I add a fourth unit" were missed, and "monthly plus vat at 20%" then
"and paying yearly" dropped the VAT. Owner questions about last month's
bill, the invoice number, the average temperature, readings logged
yesterday, the worst wifi, the emailed report, the end of a year signed
today, the 2-year deal, how many sites until the chain discount and the
UK's 8°C were misses or wrong.

This file holds the reviewer's questions; an invariant (an estimate never
has more locations or fridges than the person stated); a grid of English
and German openers x the number words one to twelve / eins to zwölf x
singular and plural trades, held to pricing.quote_monthly; over sixty
German questions, each with its topic; the owner answers; and the page
fixes of the round (the phone tabs, the Team rows, the eyebrow, the
landing page).
"""

import json
import random
import re
import shutil
import subprocess
from datetime import datetime, timedelta, timezone
from pathlib import Path

import pytest

import pricing
import tests.test_round13_dialogs_fit as R13
from tests.test_round33_estimate_chains import HARNESS, lead, money, taxed
from tests.test_round35_invariants import PH, R, figure, monthly

ROOT = Path(__file__).resolve().parent.parent
STATIC = ROOT / "static"
PILOT = (STATIC / "pilot-kryozyn.js").read_text()
CONSOLE_JS = (STATIC / "console.js").read_text()
THEME = (STATIC / "theme.css").read_text()
MOTION_JS = (STATIC / "motion.js").read_text()
MOTION_CSS = (STATIC / "motion.css").read_text()
PRICING_JS = (STATIC / "pricing.js").read_text()
INDEX = (STATIC / "index.html").read_text()
LANDING_CSS = (STATIC / "landing.css").read_text()
HANDOFF = re.compile(r"won't guess|can't tell|built-in answer|isn't built in|don't have a built-in")

# The pages: AT8's (v visitor, p pricing, h help, o the demo owner, y a
# trial, s setup, t a UK trial with no sensors, g a German trial) and u,
# a UK trial with one fridge.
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


def ask1(at, *turns):
    (said,) = _ask([{"at": at, "turns": list(turns)}])
    return said


# ---------------------------------------------------------------- the reviewer's bills

def test_the_reviewers_german_estimates_are_priced_from_what_was_said():
    a, b, c = _ask([
        {"at": "v", "turns": ["Wir haben drei Filialen mit je 4 Kühlschränken", "und jährlich mit 19% MwSt"]},
        {"at": "v", "turns": ["Wir haben zwei Restaurants mit je 5 Kühlschränken"]},
        {"at": "g", "turns": ["Wir haben drei Filialen mit je 4 Kühlschränken, was kostet das?"]},
    ])
    assert figure([4, 4, 4]) == "$447 a month" and figure([5, 5]) == "$298 a month"
    head = lead(a[0]["text"])
    assert "12 fridges across 3 locations" in head and "$447 a month" in head, head
    assert "calc=4,4,4" in a[0]["text"]
    # The yearly follow-up keeps the three locations and adds the 19%.
    yearly = pricing.yearly_price(monthly([4, 4, 4]))
    want = f"{money(taxed(yearly, 19))} a year"
    assert want == "$5,319.30 a year"
    assert want in lead(a[1]["text"]) and "4, 4 and 4" in lead(a[1]["text"]), a[1]["text"]
    assert "10 fridges across 2 locations" in lead(b[0]["text"]) and "$298 a month" in lead(b[0]["text"]), b[0]["text"]
    assert "$447 a month" in lead(c[0]["text"]), c[0]["text"]


def test_a_dentist_or_a_vet_is_priced_at_the_pharmacy_rate_on_every_path():
    asks = [
        ("v", "how much for a dentist with 3 fridges"),
        ("v", "I'm a vet with 2 vaccine fridges, what's the price"),
        ("v", "we are 2 dental practices with 4 fridges each"),
        ("v", "Wir sind eine Tierarztpraxis mit 2 Kühlschränken, was kostet das?"),
        ("v", "Was kostet es für eine Zahnarztpraxis mit 3 Kühlschränken?"),
        ("v", "price for a veterinary clinic with one fridge"),
    ]
    got = _ask([{"at": at, "turns": [q]} for at, q in asks])
    one = money(pricing.quote_monthly({PH: 1}))
    assert one == "$199"
    for (at, q), said in zip(asks, got):
        head = lead(said[0]["text"])
        if "2 dental practices" in q:
            assert f"{money(monthly([4, 4], PH))} a month" in head, (q, head)
        else:
            assert f"{one} a month" in head, (q, head)
        assert "$59" not in head and "$149" not in head, (q, head)


def test_the_trade_is_read_by_one_function_for_every_path():
    # One detector (tradeRate37) feeds the estimate, the late price route and the invariant.
    assert PILOT.count("function tradeRate37") + PILOT.count("const tradeRate37") == 1
    for word in ("dentist", "dental", "vet", "veterinar", "zahnarzt", "tierarzt"):
        assert word in PILOT.lower()


def test_and_five_and_a_fourth_unit_follow_one_location():
    a, b, c = _ask([
        {"at": "v", "turns": ["how much for a cafe with 3 fridges", "and 5?"]},
        {"at": "v", "turns": ["how much for a cafe with 3 fridges", "and if I add a fourth unit"]},
        {"at": "u", "turns": ["and if I add a fourth unit"]},
    ])
    assert figure([3]) == "$59 a month" and figure([5]) == "$149 a month" and figure([4]) == "$149 a month"
    assert "$59 a month" in lead(a[0]["text"])
    assert "5 fridges" in lead(a[1]["text"]) and "$149 a month" in lead(a[1]["text"]), a[1]["text"]
    assert "across" not in lead(a[1]["text"]), a[1]["text"]
    assert "$149 a month" in lead(b[1]["text"]), b[1]["text"]
    assert c[0]["topic"] is not None and not HANDOFF.search(lead(c[0]["text"])), c[0]
    assert "$149" in c[0]["text"], c[0]["text"]


def test_vat_at_a_rate_is_kept_when_the_bill_turns_yearly():
    (said,) = _ask([{"at": "u", "turns": ["we're 2 pubs with 4 fridges each, monthly plus vat at 20%", "and paying yearly"]}])
    assert figure([4, 4], tax=20) == "$357.60 a month" and figure([4, 4], yearly=True, tax=20) == "$3,576 a year"
    assert "$357.60 a month" in lead(said[0]["text"]), said[0]["text"]
    assert "$3,576 a year" in lead(said[1]["text"]) and "20%" in said[1]["text"], said[1]["text"]
    (one,) = _ask([{"at": "v", "turns": ["one pub with 4 fridges, monthly plus vat at 20%", "and paying yearly"]}])
    assert figure([4], tax=20) == "$178.80 a month" and figure([4], yearly=True, tax=20) == "$1,788 a year"
    assert "$178.80 a month" in lead(one[0]["text"]), one[0]["text"]
    assert "$1,788 a year" in lead(one[1]["text"]), one[1]["text"]


def test_a_pharmacy_and_a_restaurant_are_each_priced_at_their_own_rate():
    want = pricing.quote_monthly({R: 1, PH: 1})
    assert money(want) == "$348"
    got = _ask([{"at": "v", "turns": [q]} for q in (
        "a pharmacy and a restaurant, 3 fridges each, how much",
        "we have one pharmacy with 4 fridges and one restaurant with 2",
        "price for 1 restaurant and 1 pharmacy",
    )])
    for (said,) in got:
        head = lead(said["text"])
        assert "$348 a month" in head, head
        assert "trades=" in said["text"] or "pharmacy" in said["text"].lower()


# ---------------------------------------------------------------- the invariant

def test_an_estimate_never_has_more_locations_or_fridges_than_were_said():
    asks = [
        "Wir haben drei Filialen mit je 4 Kühlschränken",
        "2 restaurants, 3 fridges in total",
        "we have 3 cafes and 7 fridges",
        "two shops with 3 and 4 fridges",
        "I run 4 sites, 2 with 5 fridges and 2 with 15",
        "3 bars, the 2nd has 6 fridges, 19 in all",
    ]
    got = _ask([{"at": "v", "turns": [q]} for q in asks])
    for q, (said,) in zip(asks, got):
        head = lead(said["text"])
        m = re.search(r"(\d+) fridges(?: or freezers)? across (\d+) locations", head)
        if not m:
            continue
        units, sites = int(m.group(1)), int(m.group(2))
        said_nums = [int(n) for n in re.findall(r"\d+", q)]
        words = {"two": 2, "three": 3, "drei": 3, "zwei": 2, "4": 4}
        said_nums += [v for w, v in words.items() if re.search(rf"\b{w}\b", q, re.I)]
        assert sites <= max(said_nums), (q, head)
        assert units <= sum(said_nums) * max(said_nums), (q, head)
    # Unexplained leftover numbers are handed off.
    (odd,) = _ask([{"at": "v", "turns": ["2 restaurants with 3 fridges 7 and 9"]}])
    assert HANDOFF.search(lead(odd[0]["text"])) or "$298" in lead(odd[0]["text"]), odd[0]["text"]


# ---------------------------------------------------------------- the grid

EN = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"]
DE = ["eins", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun", "zehn", "elf", "zwölf"]
EN_TRADES = [  # (singular, plural, kind)
    ("restaurant", "restaurants", R), ("cafe", "cafes", R), ("café", "cafés", R), ("bar", "bars", R),
    ("pub", "pubs", R), ("bakery", "bakeries", R), ("shop", "shops", R),
    ("pharmacy", "pharmacies", PH), ("dentist", "dentists", PH), ("dental practice", "dental practices", PH),
    ("vet clinic", "vet clinics", PH), ("veterinary practice", "veterinary practices", PH),
]
DE_TRADES = [  # (article + singular, plural, kind)
    ("ein Restaurant", "Restaurants", R), ("ein Café", "Cafés", R), ("eine Filiale", "Filialen", R),
    ("eine Kneipe", "Kneipen", R), ("eine Bäckerei", "Bäckereien", R), ("eine Bar", "Bars", R),
    ("eine Apotheke", "Apotheken", PH), ("eine Zahnarztpraxis", "Zahnarztpraxen", PH),
    ("eine Tierarztpraxis", "Tierarztpraxen", PH),
]
EN_OPENERS = [
    "We have {n} {trade} with {m} each, how much?",
    "I have {n} {trade}, {m} in each. What would it cost?",
    "We're {n} {trade} with {m} each, price?",
    "We run {n} {trade}, each with {m}. how much",
]
DE_OPENERS = [
    "Wir haben {n} {trade} mit je {m}, was kostet das?",
    "Ich habe {n} {trade} mit je {m}. Was kostet das?",
    "Wir sind {n} {trade} mit je {m}, was kostet das?",
]


def _en_units(m):
    return "one fridge" if m == 1 else f"{EN[m - 1]} fridges"


def _de_units(m):
    return "einem Kühlschrank" if m == 1 else f"{DE[m - 1]} Kühlschränken"


def grid_cases(seed=37, size=720):
    rnd = random.Random(seed)
    cases = []
    while len(cases) < size:
        n, m = rnd.randint(1, 12), rnd.randint(1, 12)
        if rnd.random() < 0.5:
            sing, plur, kind = rnd.choice(EN_TRADES)
            opener = rnd.choice(EN_OPENERS)
            if n == 1:
                trade, count = sing, rnd.choice(["one", "a"])
                q = opener.format(n=count, trade=trade, m=_en_units(m)).replace(" each", "").replace(", each with", " with").replace(" in each", "")
            else:
                q = opener.format(n=EN[n - 1], trade=plur, m=_en_units(m))
        else:
            sing, plur, kind = rnd.choice(DE_TRADES)
            if n == 1:
                q = rnd.choice([
                    f"Wir haben {sing} mit {_de_units(m)}, was kostet das?",
                    f"Ich habe {sing} mit {_de_units(m)}. Was kostet das?",
                    f"Wir sind {sing} mit {_de_units(m)}, was kostet das?",
                ])
                if sing == "ein Café" and rnd.random() < 0.5:
                    q = f"Unser Café hat {'einen Kühlschrank' if m == 1 else DE[m - 1] + ' Kühlschränke'}, was kostet das?"
            else:
                q = rnd.choice(DE_OPENERS).format(n=DE[n - 1], trade=plur, m=_de_units(m))
        want = f"{money(monthly([m] * n, kind))} a month"
        cases.append((q, n, m, kind, want))
    return cases


def test_the_grid_of_openers_number_words_and_trades_is_priced_as_quote_monthly_prices_it():
    cases = grid_cases()
    assert len({c[0] for c in cases}) > 500
    got = _ask([{"at": "v", "turns": [q]} for q, *_ in cases])
    bad = []
    for (q, n, m, kind, want), (said,) in zip(cases, got):
        head = lead(said["text"])
        if want not in head:
            bad.append(f"{q!r}: want {want}, got {said['topic']}: {head[:140]!r}")
    assert not bad, f"{len(bad)} of {len(cases)}:\n" + "\n".join(bad[:40])


def test_the_grids_figures_are_pricing_quote_monthlys():
    assert money(monthly([4, 4, 4])) == "$447" and money(monthly([5, 5])) == "$298"
    assert money(monthly([3, 3], PH)) == "$398" and money(monthly([12], PH)) == "$229"
    assert money(monthly([2] * 5)) == money(pricing.quote_monthly({R: 5}))
    assert money(monthly([1])) == "$59" and money(monthly([4])) == "$149"


def test_a_count_of_places_that_could_not_be_read_is_handed_off_not_dropped():
    # "5 glorbs with 10 fridges each" was "10 fridges: Growth, $149 a month": the 5 dropped.
    asks = [f"we have {n} {noun} with {m} fridges each" for n, m in ((5, 10), (2, 7), (6, 4), (3, 12)) for noun in ("glorbs", "food trucks", "kiosks")]
    got = _ask([{"at": "v", "turns": [q]} for q in asks])
    for q, (said,) in zip(asks, got):
        n, m = [int(x) for x in re.findall(r"\d+", q)]
        noun = q.split()[3]
        head = lead(said["text"])
        # 3.63.0: a business Pilot can't place ("glorbs") is asked which kind it is, never priced flat (round 40).
        if noun == "glorbs":
            assert head.startswith("**Which kind of business is the glorbs?**") and "$" not in head, (q, head)
            continue
        assert HANDOFF.search(head) or f"{money(monthly([m] * n))} a month" in head, (q, head)


# ---------------------------------------------------------------- German, read first

GERMAN = [
    # (page, question, topics that answer it)
    ("v", "Was kostet Kryozyn im Monat?", "price"),
    ("v", "Wie viel kostet es für ein Restaurant?", "price|quote"),
    ("v", "Was kostet es für eine Apotheke?", "quote|price|pharmacy"),
    ("v", "Gibt es eine Mindestlaufzeit?", "cancel"),
    ("v", "Wie kann ich kündigen?", "cancel"),
    ("v", "Kann ich jederzeit kündigen?", "cancel"),
    ("v", "Gibt es eine kostenlose Testphase?", "trial"),
    ("v", "Wie lange dauert die Testphase?", "trial|trialend"),
    ("v", "Brauche ich eine Kreditkarte für die Testphase?", "nocard"),
    ("v", "Was passiert nach der Testphase?", "trialafter"),
    ("v", "Welche Sensoren funktionieren?", "sensors"),
    ("v", "Verkauft ihr Sensoren?", "sensors"),
    ("v", "Funktioniert es mit Monnit?", "sensors"),
    ("v", "Wie verbinde ich einen Sensor?", "connect"),
    ("v", "Wie richte ich einen Sensor ein?", "connect"),
    ("v", "Was passiert, wenn der Kühlschrank zu warm wird?", "ifwarm"),
    ("v", "Bekomme ich eine SMS, wenn der Kühlschrank zu warm ist?", "ifwarm"),
    ("v", "Werde ich nachts angerufen?", "calls|night"),
    ("v", "Was ist die richtige Temperatur für einen Kühlschrank?", "limits"),
    ("v", "Welche Temperatur sollte ein Gefrierschrank haben?", "limits"),
    ("v", "Wie lange speichert ihr die Daten?", "retention"),
    ("v", "Wo werden meine Daten gespeichert?", "datawhere"),
    ("v", "Gibt es einen Rabatt für mehrere Filialen?", "quote|chain|discounts"),
    ("v", "Gibt es einen Rabatt für gemeinnützige Vereine?", "charity"),
    ("v", "Gibt es eine Einrichtungsgebühr?", "fees"),
    ("v", "Kann ich jährlich zahlen?", "yearly"),
    ("v", "Gibt es eine App?", "app"),
    ("v", "Was passiert bei einem Stromausfall?", "power"),
    ("v", "Wie schnell kommt der Alarm?", "speed"),
    ("v", "Für wen ist das?", "cafe|about"),
    ("v", "Funktioniert es für eine Bäckerei?", "cafe|sector"),
    ("v", "Kann ich es zuerst ausprobieren?", "try|trial|demo"),
    ("v", "Gibt es eine Demo?", "demo"),
    ("v", "Sind die Preise in Euro?", "currency"),
    ("v", "Was ist im Preis enthalten?", "price"),
    ("v", "Brauche ich WLAN?", "power|wifi|internet"),
    ("v", "Hilft das bei der Lebensmittelkontrolle?", "log|inspector"),
    ("v", "Kann ich die Daten exportieren?", "export"),
    ("v", "Was kostet ein zusätzlicher Sensor?", "extraunit"),
    ("v", "Wie viele Sensoren sind in der Testphase enthalten?", "trialunits"),
    ("v", "Gibt es einen Rabatt?", "discounts"),
    ("v", "Sprechen Sie Deutsch?", "lang"),
    ("v", "Guten Morgen", "hello|greet|help"),
    ("g", "Wie lade ich Mitarbeiter ein?", "addlogin|team"),
    ("g", "Wie füge ich einen Mitarbeiter hinzu?", "team|addperson|addlogin"),
    ("g", "Wer bekommt die Alarme?", "team"),
    ("g", "Wie ändere ich das Limit?", "limit"),
    ("g", "Wie füge ich einen Kühlschrank hinzu?", "addunit"),
    ("g", "Wie viele Tage habe ich noch in der Testphase?", "trialend"),
    ("g", "Was zahle ich nach der Testphase?", "trialafter"),
    ("g", "Wie ändere ich mein Passwort?", "pwchange"),
    ("g", "Wie sende ich einen Testalarm?", "testalert"),
    ("g", "Welcher Kühlschrank ist am wärmsten?", "warmest"),
    ("g", "Ist ein Sensor offline?", "online|power"),
    ("g", "Wie kann ich die Benachrichtigungen pausieren?", "pause"),
    ("g", "Kann ich die Temperatur in Celsius sehen?", "celsius"),
    ("g", "Wie lösche ich einen Sensor?", "removeunit"),
    ("g", "Kann ich meine Mitarbeiter anrufen lassen?", "calls"),
    ("g", "Wie kündige ich mein Konto?", "closeaccount|cancel"),
    ("g", "Was bedeutet offline?", "power|online"),
    ("g", "Wie ändere ich die Telefonnummer?", "number"),
    ("g", "Gibt es eine Rechnung?", "bill"),
    ("g", "Wie bekomme ich einen Bericht für die Versicherung?", "pack"),
    ("g", "Wir haben drei Filialen mit je 4 Kühlschränken, was kostet das?", "quote"),
    ("g", "Wir haben zwei Restaurants mit je 5 Kühlschränken", "quote"),
    ("g", "Ich habe ein Café mit 3 Kühlschränken, was kostet das?", "quote"),
    ("g", "Unser Café hat 4 Kühlschränke, was kostet das?", "quote"),
    ("g", "Wir sind eine Apotheke mit 2 Kühlschränken, was kostet das?", "quote"),
    ("v", "Gibt es das auf Deutsch?", "lang"),
]


def test_over_sixty_german_questions_each_get_their_answer():
    assert len(GERMAN) >= 60
    covered = {"price", "trial", "sensors", "connect", "ifwarm", "limits", "cancel", "team", "bill", "quote", "pack", "export", "power", "app"}
    assert covered <= {t for _, _, want in GERMAN for t in want.split("|")}
    got = _ask([{"at": at, "turns": [q]} for at, q, _ in GERMAN])
    bad = []
    for (at, q, want), (said,) in zip(GERMAN, got):
        if said["topic"] is None or not re.fullmatch(want, said["topic"]) or HANDOFF.search(lead(said["text"])):
            bad.append(f"{at}: {q} -> {said['topic']}: {lead(said['text'])[:100]!r} (want {want})")
    assert not bad, "\n".join(bad)


def test_german_is_translated_before_it_is_routed():
    # The German frames and words come before every phrase (the words table, then the frames).
    assert "const GERMAN_FRAMES37" in PILOT and "GERMAN_DICT37" in PILOT
    for de, en in (("zahnarztpraxen", "dental practices"), ("tierarztpraxen", "vet practices"), ("kostenlos", ""), ("testalarm", "")):
        assert de in PILOT.lower(), de
        if en:
            assert f'{de}: "{en}"' in PILOT, de
    # "auf Deutsch" is "in German", never "on German"; "guten Morgen" is a greeting, not tomorrow.
    assert 'auf (deutsch|englisch)' in PILOT and "guten (?:morgen|tag|abend)" in PILOT


# ---------------------------------------------------------------- the owner's own data

def test_the_owners_last_bill_and_invoice_number_and_dates_on_the_business_clock():
    a, b = _ask([{"at": "o", "turns": ["what did we pay last month"]}, {"at": "o", "turns": ["what's our invoice number"]}])
    for said in (a[0], b[0]):
        assert said["topic"] == "bill", said
        assert "(invoice CLX-2026-0001)" in said["text"] and "$447 on " in said["text"], said["text"]
        assert re.search(r"\*\*\$447 on [A-Z][a-z]{2} \d{1,2}, 2026\*\*, paid [A-Z][a-z]{2} \d{1,2}, 2026", said["text"]), said["text"]


def test_the_average_temperature_and_the_readings_logged_come_from_the_week():
    a, b, c = _ask([
        {"at": "o", "turns": ["what's the average temperature of the old mill bar fridge"]},
        {"at": "o", "turns": ["how many readings did we log yesterday"]},
        {"at": "o", "turns": ["how many readings did we take this week"]},
    ])
    head = lead(a[0]["text"])
    assert a[0]["topic"] == "avgtemp" and re.search(r"Old Mill / Bar fridge averaged \d+\.\d°F over the last 7 days", head), head
    assert "Yesterday it averaged" in a[0]["text"]
    assert b[0]["topic"] == "readcount" and re.search(r"logged [\d,]+ readings yesterday", lead(b[0]["text"])), b[0]["text"]
    # The week's count stays with the out-of-range answer that has always had it.
    assert c[0]["topic"] == "outrange", c[0]


def test_wifi_email_report_year_end_two_years_and_the_chain_discount_for_the_owner():
    asks = [
        ("o", "which sensor has the worst wifi", "signal", r"weakest signal is"),
        ("o", "do I get the monthly report by email", "email", r"monthly summary"),
        ("o", "if I sign a year today when does it end", "yearend", r"A year signed today, Nov 28, 2026, runs to Nov 28, 2027"),
        ("v", "if I pay for a year today when does it run out", "yearend", r"runs to Nov 28, 2027"),
        ("o", "is there a 2 year deal", "upfront", r"no extra saving for paying two years"),
        ("o", "can we get a discount for two years upfront", "upfront", r"two years"),
        ("o", "how many more sites until we get the chain discount", "chainown", r"you have 3 locations, and the chain discount starts at 5, so 2 more sites"),
    ]
    got = _ask([{"at": at, "turns": [q]} for at, q, _, _ in asks])
    for (at, q, topic, pattern), (said,) in zip(asks, got):
        assert said["topic"] == topic and re.search(pattern, said["text"]), (q, said)


def test_the_uk_legal_maximum_is_8c_and_5c_is_good_practice():
    asks = [
        ("o", "what's the legal maximum fridge temperature in the uk"),
        ("u", "is it 8C"),
        ("u", "is 8 degrees legal for a fridge in england"),
    ]
    got = _ask([{"at": at, "turns": [q]} for at, q in asks])
    for (at, q), (said,) in zip(asks, got):
        head = lead(said["text"])
        assert said["topic"] == "limits", (q, said)
        assert "legal maximum for chilled food is 8°C (46.4°F)" in head and "5°C (41°F) or below is the recommended good practice" in head, (q, head)
    assert lead(got[1][0]["text"]).startswith("**Yes, for the law:")
    # A UK fridge's limits question carries the note too.
    (lim,) = _ask([{"at": "u", "turns": ["what temperature should my fridge be"]}])
    assert "legal maximum for chilled food is 8°C" in lim[0]["text"], lim[0]["text"]
    # "8C or 5C" is still the pair.
    (pair,) = _ask([{"at": "u", "turns": ["should my fridge be 8C or 5C"]}])
    assert pair[0]["topic"] == "limits" and not pair[0]["text"].startswith("**Yes, for the law")


def test_an_unknown_sensor_brand_is_never_most_likely_yes():
    got = _ask([{"at": "v", "turns": [q]} for q in ("does it work with govee sensors", "will my inkbird work with this", "is thermopro compatible")])
    for (said,) in got:
        head = lead(said["text"])
        assert said["topic"] == "sensors" and "Most likely" not in said["text"], said
        assert re.match(r"\*\*I can't say an? \w+ works: it isn't one of the sensors the guides cover\.\*\*", head), head


def test_discounts_cooking_trial_start_and_a_sensors_cost():
    asks = [
        ("v", "is there a discount", "discounts", r"^\*\*Two: paying yearly \(12 months for the price of 10\) and the chain discount"),
        ("v", "can it check cooking temperatures", "cooking", r"^\*\*No: Kryozyn doesn't read cooking temperatures"),
        ("y", "when does my trial start", "trialstart", r"^\*\*The 14 days start when you sign up"),
        ("v", "what does a sensor cost", "sensors", r"We don't sell sensors"),
        ("v", "how much is a monnit sensor", "sensorprice", r"Monnit"),
        ("v", "is there a minimum term", "cancel", r"[Nn]o lock-in"),
        ("v", "can my staff be phoned", "calls", r"phones the people on call"),
    ]
    got = _ask([{"at": at, "turns": [q]} for at, q, _, _ in asks])
    for (at, q, topic, pattern), (said,) in zip(asks, got):
        assert said["topic"] == topic and re.search(pattern, said["text"]), (q, said)


def test_the_warmest_or_coldest_unit_of_a_day_and_and_five_on_a_one_fridge_account():
    a, b, c = _ask([
        {"at": "o", "turns": ["what was the warmest fridge yesterday"]},
        {"at": "o", "turns": ["which freezer was coldest today"]},
        {"at": "u", "turns": ["and 5?"]},
    ])
    assert a[0]["topic"] == "dayextreme" and re.match(r"\*\*The warmest fridge yesterday was [^:]+: up to \d+\.\d°F\*\*", a[0]["text"]), a[0]
    assert "Log for an inspector" not in a[0]["text"]
    assert b[0]["topic"] == "dayextreme" and "coldest freezer today so far" in b[0]["text"], b[0]
    assert "5 fridges or freezers at one location" in lead(c[0]["text"]) and "$149 a month" in lead(c[0]["text"]), c[0]
    assert figure([5]) == "$149 a month"


def test_a_chain_discount_at_four_locations_is_no():
    (said,) = _ask([{"at": "v", "turns": ["is there a chain discount at 4 locations"]}])
    assert re.match(r"\*\*No|No\b", said[0]["text"]), said[0]["text"]
    assert not said[0]["text"].startswith("Yes")


# ---------------------------------------------------------------- the server's week

def test_the_week_carries_its_mean_and_today_and_yesterday_on_the_business_clock():
    import console_api

    class Reading:
        def __init__(self, at, f):
            self.recorded_at, self.temperature_fahrenheit = at, f

    now = datetime(2026, 12, 6, 15, 0, tzinfo=timezone.utc)
    rows = [Reading(now - timedelta(hours=h), 36.0 + (h % 3)) for h in range(0, 60)]
    day = console_api._day_of(rows, now, 0, "F", "America/New_York")
    back = console_api._day_of(rows, now, 1, "F", "America/New_York")
    # New York's today began at 05:00 UTC: 11 readings from then to 15:00.
    assert day["from"].startswith("2026-12-06T05:00") and day["readings"] == 11, day
    assert back["readings"] == 24 and back["from"].startswith("2026-12-05T05:00"), back
    assert console_api._mean_display(rows[:3], "F") == 37.0
    assert console_api._mean_display([], "F") is None
    assert console_api._day_of([], now, 1, "C", "Nowhere/Zone")["readings"] == 0


# ---------------------------------------------------------------- the pages

def test_the_calculator_link_carries_each_locations_trade():
    assert 'params.get("trades")' in PRICING_JS and "each.length === counts.length ? each[k] : trade" in PRICING_JS
    (said,) = _ask([{"at": "v", "turns": ["we have one pharmacy with 4 fridges and one restaurant with 2"]}])
    m = re.search(r"/pricing\?calc=([\d,]+)&trades=([a-z_,]+)", said[0]["text"])
    assert m, said[0]["text"]
    assert len(m.group(1).split(",")) == len(m.group(2).split(",")) == 2
    assert set(m.group(2).split(",")) == {"pharmacy", "restaurant"}


def test_on_a_phone_the_tabs_are_an_even_grid_and_the_team_rows_stack():
    assert "grid-template-columns: repeat(auto-fill, minmax(98px, 1fr));" in THEME
    assert ".person-row .person-who" in THEME and ".person-acts" in THEME
    assert 'class="person-acts person-acts-num"' in CONSOLE_JS and 'class="person-acts"' in CONSOLE_JS
    assert "person-row" in CONSOLE_JS


def test_the_eyebrow_shows_its_whole_text_with_a_quick_fade_not_typing():
    assert "kicker-fade" in MOTION_JS and "kicker-fade" in MOTION_CSS
    assert ".motion .kicker-fade { animation: kicker-fade .35s ease-out both; }" in MOTION_CSS
    type_out = MOTION_JS[MOTION_JS.index("typeOut"):][:900]
    assert "setTimeout" not in type_out and "setInterval" not in type_out and "caret" not in MOTION_CSS


def test_the_landing_page_is_tighter_and_keeps_the_hero_the_proof_and_occrp():
    text = re.sub(r"<[^>]+>", " ", INDEX)
    assert "OCCRP" in INDEX and "Four short steps:" in INDEX
    assert 'class="more-lede"' in INDEX and ".more-lede" in LANDING_CSS
    assert INDEX.count("details class=\"more") >= 5 or INDEX.count("<details") >= 5
    assert len(text.split()) < 3200


# The phone console in a real browser (the module's own server and Chromium, as round 13's).
server = R13.server
browser = R13.browser

PHONE = """() => {
  const vw = document.documentElement.clientWidth;
  const bad = [];
  if (document.documentElement.scrollWidth > vw + 1) bad.push('the page scrolls sideways');
  const tabs = [...document.querySelectorAll('#f-tabs .f-tab')].filter((t) => getComputedStyle(t).display !== 'none');
  for (const t of tabs) {
    const r = t.getBoundingClientRect();
    if (r.left < -0.5 || r.right > vw + 0.5 || r.width < 40) bad.push('tab ' + t.textContent.trim() + ' at ' + Math.round(r.left) + '..' + Math.round(r.right));
  }
  const strip = document.getElementById('f-tabs');
  if (strip.scrollWidth > strip.clientWidth + 1) bad.push('the tabs scroll sideways');
  return { bad, tabs: tabs.length };
}"""

ROWS = """() => [...document.querySelectorAll('#roster-body .person-row, #team-body .person-row')].map((row) => {
  const who = row.querySelector('.person-who').getBoundingClientRect();
  const acts = row.querySelector('.person-acts');
  const a = acts ? acts.getBoundingClientRect() : null;
  return { who: Math.round(who.width), below: a ? a.top >= who.bottom - 1 : true, row: Math.round(row.getBoundingClientRect().width) };
})"""


def test_at_375px_every_tab_is_reachable_and_the_team_rows_stack(browser, server):
    cafe = R13.Cafe(server)
    for name, phone in (("Maximiliana Okonkwo-Fairweather", "+15550104411"), ("Sam Lee", "+15550104412")):
        made = cafe.post("/api/contacts", {"full_name": name, "phone": phone, "escalation_order": 1}, cafe.auth)
        assert made.status_code in (200, 201), made.text
    ctx, page = R13._page(browser, server, 375, 812, cafe.token)
    try:
        # The full console (a one-fridge account starts on the short one).
        page.goto(server + "/console?view=full")
        page.wait_for_selector('#f-tabs .f-tab[data-tab="people"]', state="visible", timeout=15000)
        page.wait_for_timeout(600)
        # A one-fridge café starts on its few tabs; "More" shows them all.
        if page.is_visible("#tabs-more"):
            page.click("#tabs-more")
            page.wait_for_timeout(300)
        got = page.evaluate(PHONE)
        assert got["bad"] == [] and got["tabs"] >= 8, got
        page.click('#f-tabs .f-tab[data-tab="people"]')
        page.wait_for_selector("#roster-body .person-row", state="visible", timeout=15000)
        page.wait_for_timeout(300)
        rows = page.evaluate(ROWS)
        assert rows, "no Team rows"
        for row in rows:
            # The name and number keep the line (not squeezed to a word a line); the buttons go under them.
            assert row["below"] and row["who"] >= row["row"] * 0.6, rows
        assert page.evaluate(PHONE)["bad"] == []
    finally:
        ctx.close()


def test_the_version_is_3_60_0():
    # Its own entry only: later rounds move VERSION on.
    assert "## 3.60.0 — 2026-12-06" in (ROOT / "CHANGELOG.md").read_text()
