# Changelog

What changed in Kryozyn (called CyberLogix AI before 3.34.0), newest
first, in plain words. The number at the top must match the `VERSION`
file; a test checks that it does. Entries before 3.34.0 use the names of
their time.


## 3.70.0 — 2026-12-07

Real 3D and animated graphics. No headline, wording, price, brand, sector
or currency has changed: these are pictures, and a caption under each new
one.

- **The front page's glass fridge.** Beside the headline, the product's
  signature object: a glass fridge with a temperature ring on its door,
  frost drifting around it, and the real Today screen on a phone beside
  it. On load, one moment of about three seconds: the temperature rises,
  the ring turns amber, a pulse runs from the fridge's sensor to the
  phone and it buzzes, "I'm on it" is tapped (the phone then shows the
  real "Being dealt with" screen), and the ring goes back to green. Then
  it idles: a slow float, frost, a heartbeat from the sensor, a few
  degrees of lean with the pointer.
- **Built here, from code.** Hand-written WebGL (static/kryo-hero.js), no
  library and no model file, so there is nothing to license. About 12 KB
  gzipped, fetched only after the page has loaded and when the hero is
  near the screen. Until then, and for anybody who asked for less
  motion, uses Save-Data, has a small device or no WebGL, a still
  picture of the same scene fills the same box (static/gx/kryo-poster,
  made by tools/kryo_poster.py), so nothing moves when the scene
  arrives. Paused off screen and in a hidden tab; at most 2x the
  screen's pixels on a laptop, 1.5x on a phone, 1x and 30 frames a
  second on a computer drawing without a graphics chip.
- **The real product, in device frames.** "An alert that can be slept
  through" shows the console and the Today screen; "The alert is the
  easy half" shows an insurance pack and a proof of monitoring report.
  Each is a screenshot of the demo business (pretend data,
  tools/product_shots.py and tools/hero_shot.js), labelled as an example,
  leaning a few degrees with the scroll and the pointer. On a wide screen
  each sits beside its band's heading, so the page stays about 4700 px at
  1440; on a phone the console's is left out (the hero's phone shows the
  Today screen) and the paperwork's shows once "More" is opened, so the
  page stays under 4300 px at 320.
- **/for, every trade's page and /pricing.** The fridge and the phone as a
  still picture beside the headline, floating gently, and cards that
  rise in once as they come into view. Every figure on /pricing is where
  it was.
- **The console and /today.** Each sparkline draws itself once, the
  summary's "online" and "Readings in range" tiles get a ring that fills
  once, and a figure counts up the first time it is shown and then only
  when it changes (it counted up again on every poll). The dot of every
  unit that is reporting breathes softly, in step however often the list
  is redrawn; cards have a lit edge and lift on hover; /today's rows rise
  in once. Only CSS and SVG, and none of it for reduced motion.
- Pilot keeps clear of the front page's fridge and phone.

## 3.69.0 — 2026-12-07

Pilot fixes the wrong answers and misroutes that round 46 found, each
with a general rule. No price, brand, sector or currency has changed,
and every figure still comes with how Pilot read the message.

- **A count glued to a unit.** "a seventeen-fridge brasserie", "our
  4-freezer deli" and "a 12 fridge cafe" count the fridges; they are no
  longer read as part of the place's name. With a space, only fridge,
  freezer, cooler, chiller and refrigerator count this way, so "3
  display counters" reads as before.
- **One building, two places.** "a cafe and a bakery in the same
  building" (or on the same site, at the same address, under one roof,
  "im selben Gebäude") gets no figure. Pilot asks "Is that one location
  or two?" and links the price calculator filled in as one location
  with all the fridges. The words were dropped before the places were
  counted, which is fixed. One place in a shared building is priced.
- **Fees.** "is there a setup fee?", "any hidden costs?", "gibt es eine
  Einrichtungsgebühr?" get the fees answer, even straight after an
  estimate; the estimate is no longer given again.
- **Tax, a year or a currency on the right figure.** "ex VAT", "excl.
  VAT", "before tax" and "zzgl." are let be in a price question. "plus
  20% VAT", "and yearly?" and "in pounds?" go on the estimate just given
  and on nothing else. After a refusal, or with no estimate in the chat,
  Pilot asks "Which estimate should I add the tax to?". The account's own
  bill is used only when the message names it ("our bill plus 7% tax"),
  or when it was the answer just given.
- **A count is not a temperature.** "fridge count is 6" is a count. The
  reading answer needs a temperature (°, degrees, C or F, or a word such
  as "warm" or "temperature") and never answers a price question.
- **Someone else getting the alerts** ("can Tom get the texts too", "Ana
  soll auch die SMS bekommen") gets the team answer, not a unit's status.
- **Terms in German.** Lock-in, renewal, refund, stopping early and
  switching to monthly ("Hänge ich ein Jahr fest?", "Verlängert sich das
  Jahresabo automatisch?", "Bekomme ich Geld zurück?") get the terms
  answer before any yearly price. "Wie viele Sensoren im Test?" gets the
  trial's sensor limit, and bank details (in English or German) get the
  no-card answer.
- **Follow-ups in other words.** "4 is wrong, it's 2", "13 isn't right
  either, 11", "6 statt 4", "zuzüglich 19 %", "same deal, but yearly",
  "billed once a year", "Jahrespreis" and "Monatspreis" are read as the
  changes they are. A bare number after an estimate ("21") is asked
  about, with the calculator filled in with that number.
- **Places in German and new words.** "Saftbar", "Dönerbude",
  "Bierstube", "Bioladen" and "Hofladen" are read as their two words; an
  unknown word before a food place's head ("a smoothie trailer") is let
  be. "whose", "its", "mine", "theirs" and "Spaß" are fillers.
- **A number in a place's name** ("3 fridges at Bar 12", "Cafe 21") counts
  nothing: it was read as a second location with that many fridges.
- **Owner questions.** "which fridge is out of range", "what was our
  slowest response this week", "how many readings have we stored" and
  "we're closing Old Mill, what's the new price" get their own answers.


## 3.68.0 — 2026-12-07

Pilot prices plain questions that carry ordinary extra words, answers
questions about terms, the trial and invoices before it tries to read
an estimate, and keeps its refusals short. Round 45 found one wrong
answer (a question about being locked in got a yearly price) and plain
food price questions refused a third of the time. Each fix is a general
rule, and every figure still comes with how Pilot read the message. No
price, brand, sector or currency has changed.

- **Ordinary words no longer stop a price.** Until now every word had to
  be known. Now only the words that carry the price must be: the counts,
  the units, the places and their kinds. Politeness, adjectives and
  verbs around them ("our busy little bakery with 4 fridges, please")
  are let be.
  - Some words always change what is counted, and with one of them
    beside a count Pilot gives no figure: "not", "never", "nor",
    "without", "excluding", "except", "minus", "between", "half",
    "twice", "few", "several", "couple", "broken", "spare", "unused",
    "empty", and German "nicht", "kein", "ohne", "außer", "kaputt" and
    the like. "6 not 8", "not including VAT" and "ohne MwSt" still work.
  - An unknown word where a place or a unit goes is never read past. A
    word that hides a trade ("a nail leased bar") or splits one place
    in two ("a grocery hmm store") gives no figure. A name never takes
    "a" before it.
  - "fridges/freezers" and "fridges & freezers" are both kinds of unit.
    "1 fridge/freezer" may be one appliance or two, so it is asked.
- **German.** "teuer", "unsere", "stehen", "Überwachung", "klein",
  "im Voraus", "betreiben" and "bei uns" are let be; words that change
  a count ("zusätzlich", "weniger", "nur", "kaputt") are not. An Eisdiele, Pommesbude,
  Biergarten, Gaststätte, Kaffeehaus, Supermarkt or Konditorei is a
  food business; a Kühlregal is a unit. "1.200" is one number, "19
  Prozent" in a follow-up is tax, and "doch lieber 3 Cafés mit je 2" is
  a new estimate.
- **Follow-ups to one location.** After "a pharmacy with 10 fridges",
  "actually 13" (or "13 not 10", "I meant 13") is 13 at the pharmacy,
  $244. "add a third freezer" adds one; "make that 12 units total" sets
  the count; "same again but yearly" changes only the billing.
- **Questions that are not estimates come first.**
  - "Am I locked in?", "is there a minimum term?", "Mindestlaufzeit?"
    and the like get the real terms: no lock-in, cancel any time.
  - "When does my trial end?" in other words gets the date on a trial
    account and the length for a visitor. Payment details during the
    trial and the sensor cap while trialling are answered.
  - An invoice number (CLX-2026-0001) gives that invoice's amount and
    dates to the owner; a visitor is told where invoices are.
  - Owners: who has view-only access, who takes over on call, and the
    saving from switching to yearly are answered from the console.
- **Refusals are short.** Each is at most two sentences and the price
  calculator: what was missing, then what to say. It no longer repeats
  "the estimate before it" after an unrelated question. A place with
  no kind of its own ("a café with 4 and a site with 6") is asked
  about by name.
- **Also fixed.** "a location family with 1" was read as a second
  pharmacy; "excluding 20% VAT" added the tax; a message counting more
  fridges than Starter covers, which Pilot couldn't read, got a page
  that led with Starter's price. "café and a bakery, 3 fridges at the
  café and 8 at the bakery" is now $298.


## 3.67.0 — 2026-12-07

Pilot keeps an estimate's number of locations, gives each place its own
kind of business, reads "1,000" as one number and answers each message
on its own. Round 44 found five wrong figures and a share of plain
questions refused. Each fix is a general rule, and every figure still
comes with how Pilot read the message. No price, brand, sector or
currency has changed.

- **The wrong figures are gone.**
  - "4 cafés with 3 fridges each" then "actually 2 fridges each" is now
    4 cafés with 2 each ($596), not one café with 2. A follow-up keeps
    the estimate's number of locations unless it says the change: "add
    one", "close two", "and a bakery with 4", or a whole new estate.
    If Pilot can't tell, it says so and gives no figure.
  - "a shop with 9 fridges and a pharmacy with 6" is now $348, not two
    pharmacies. Each place takes its kind from its own word; a shop,
    store or grocer is priced at the food rate. A place with no kind of
    its own ("a site with 9 fridges") gets no figure, never its
    neighbour's kind.
  - A pharmacy stays a pharmacy: "a pharmacy with 10 fridges" then
    "actually 13" is $244, not the café rate.
- **One number, one total.** "1,000" and "12,000" are one number each.
  A total said with the count at each must agree ("1,000 fridges across
  100 restaurants, 10 at each" is $11,920); if it doesn't, Pilot asks
  which is right. A total with no count at each names the plan but gives
  no figure, because the split changes the price. Over 1,000 sensors is
  a quote, never the rate card.
- **Each message on its own.** An answer left over from one message (a
  "spedition" quote, a florist) is never given to the next one.
- **German:** "Rechenzentrum" and "Serverraum" are quoted like a data
  centre, and a German noun Pilot can't place never gets the rate card.
  Also understood: "betreiben", Foodtruck, Eiscafé, Kühltheke, "Hotel mit
  Küche", "noch zwei Geräte mehr", one-off setup costs, "Jahresabo",
  "bis wann läuft meine Testphase" and adding the Konditorin to the
  alert texts.
- **More plain wordings:**
  - steak house, coffee roaster, "3 fridges behind the bar", "we sell
    tacos out of a truck, two fridges on board", "a pub with a kitchen,
    8 fridges", "a carvery pub plus a coffee kiosk, 6 and 2 fridges"
  - "two, maybe three fridges", "between 6 and 9", "6 to 9": priced when
    both ends cost the same, and said so; when they don't, both are
    named and no figure is given
  - "add a second fridge and a chest freezer", "plus another
    under-counter fridge", "and if I add a fourth unit"
  - "knock the fifth one off again", "drop it to six cafés", "lose
    one", "no wait, 7 fridges in each one", "what about 3 more at each
    instead" (instead of the last change, not on top of it)
  - "once the free 14 days are over", "the last day of my free period",
    "how many extra fridges can I hook up", "one-off setup fees", "if I
    go annual, when does it renew"
- **Owners:** who can only look, this month's alarms and who picked each
  up, what the referral earns, anything still unresolved, the yearly
  price of their own plan ($4,470 a year for $447 a month), how long the
  last alert took to answer, and "three more freezers at Old Mill".
- **Tests:** four seeded fuzz families (location counts kept, each
  place's kind, thousands and totals, one turn after another), over
  2,000 messages, each priced exactly by the rate card or not at all.
  On 3.66.0 they find 205 wrong figures; now none. Rounds 42 and 43's
  fuzz still have 0 wrong.


## 3.66.0 — 2026-12-07

Pilot prices more of the plain food-business questions people ask, and
still never guesses. Round 43 found three wrong figures and about a
quarter of ordinary price questions refused. The templates are wider
now; nothing is read more loosely. Every figure still comes with how
Pilot read the message, or is the rate card or the account's own bill.
No price, brand, sector or currency has changed.

- **The wrong figures are gone.**
  - "a tearoom and a farm shop, 3 fridges each" is now two locations
    ($298), not the farm shop alone. Two-word trades are read as one,
    and every place word is counted.
  - "Was kostet ein Kühlhaus für eine Spedition?" no longer gets $59 for
    one fridge. A cold store or haulier gets the cold-chain quote, and a
    German noun Pilot can't place gets no figure.
  - "starter plan paid yearly with 23% VAT" is $725.70 a year, with its
    reading.
- **Every figure says how it was read.** An answer that leads with a
  figure starts with "I read this as", or is the rate card or the
  account's own bill. If neither fits, Pilot says it won't give a
  figure. A new test walks every answer Pilot has, on every page.
- **More forms are understood:**
  - words before a food place ("a vegan, gluten-free café", "a 24-hour
    drive-thru", "a mobile coffee van")
  - the head word decides the business ("a patisserie counter in a
    department store")
  - a place inside another is one location ("the café inside our
    bookshop")
  - accents ("crêpe stand", "crêperie")
  - buffets, drive-thrus, chippies, kiosks and Imbissbuden
  - "fridges: 2 upright, 3 under counter at our bistro"
  - "4 fridges (2 upright, 2 under-counter)"
  - "each of our 3 cafés has a pair of fridges"
  - "two dozen chiller units", "1,000 fridges"
  - "4 fridges and 2 of those are freezers" (still 4), "fridges 4,
    freezers 2"
  - "eight, or maybe nine" when both cost the same; when the two counts
    cost different amounts, Pilot says so and gives no figure
- **More follow-ups:**
  - knock one café off, take 2 fridges off each, lose one, close two
  - add 2 fridges and a freezer to each, add 2 fridges and 2 freezers
    to each
  - what about 5 cafés
  - another fridge and a freezer
  - "15 percent off that" (as plain arithmetic; the price list has no
    such discount, and the answer says so)
  - noch zwei Geräte mehr, eins davon schließen wir
  - Follow-ups keep the new basis. A tax keeps the year.
- **On the console too:** a message naming a place of its own with a
  count is priced there as well, and follow-ups to the chat's estimate
  work there.
- **Currency:** a question about any other currency starts "No: prices
  are in US dollars".
- **Tax without a rate:** "paid yearly plus VAT" says the figure is
  before tax and asks for the rate. A bare "20" or "20%" in reply is that rate.
- **Shorter follow-ups:** the rate card's standing lines ("$149 a month
  a location covers up to 10 fridges and freezers there", the Starter
  card, "Sensors are bought separately") come once a chat. A later
  estimate keeps its reading, its figure and what is new in it. "Here's
  what I can tell you without an AI key" was already once a chat.
- **Ask-backs:** "Which kind of business is the ...?" goes only with the
  message it was asked about, never the next one.
- **Hand-offs:** the calculator is filled in only from a reading Pilot
  fully understood.
- **Owners** get answers from the console's own data:
  - who has each role
  - letting a viewer answer alerts
  - this month's alerts and who handled them
  - who is on call on a given date
  - the referral code and reward
  - what a pause saves
  - "show me the open problems"
- **German:** "gebunden" (the lock-in question), adding the cook to the
  alerts, and the wine-cellar answer as in English.
- **Tests:** a seeded fuzz of over 3,000 messages in the new forms, each
  priced exactly by the rate card or not at all. Round 42's fuzz still
  has 0 wrong.


## 3.65.0 — 2026-12-07

Pilot gives a price only for what it fully understood. Every priced
answer now starts with how it read the message, and one last gate checks
every figure against a strict re-reading. Owners get more account
answers, and the getting-started card and the /for pages work better.
No price, brand, sector or currency has changed.

- **A small price grammar.** Pilot prices only messages that fit one of
  these shapes:
  - "N fridges at a café"
  - "3 cafés, 4 each"
  - "a café with 2 and a deli with 5"
  - the follow-ups: one more, add N, N more at each, drop one, make it
    N, yearly, tax, "a 4th site with 6", "the third one has 15"

  Some messages get no figure:
  - a leftover word or a number with no slot
  - a correction ("five, no wait, six")
  - a range ("between 6 and 8")
  - a scale word it doesn't model ("a hundred", "a gross of")
  - a total shared between places ("20 fridges across 3"), which now
    says only which plan the total means

  - "a sensor in a wine fridge", which is where a sensor goes, not two
    locations
  - "a 5th location" when there are 3, which skips one

  Instead Pilot says what it understood and gives the pre-filled
  calculator link, or asks one short question ("Is the café part of
  the pharmacy, or a location of its own?"). It never sums a correction.
- **One final price gate.** The gate re-reads every priced answer
  strictly and drops a figure the message doesn't say. It replaces the
  old sums block. A question with no count in it ("what's the difference
  between Starter and Growth", "how many sensors are we paying for") can
  only carry the rate card, the estimate before it or the account's own
  bill.
- **"I read this as".** Every priced estimate starts with its reading,
  for example "I read this as: 3 restaurants × 4 fridges, paid yearly,
  plus 20% tax".
- **Terms.** A new business always wins over the one before. "One
  restaurant, 3 year term, years 2 and 3?" is $156.45 and $164.27.
- **Asking which business.** Pilot asks "which kind of business?" only
  for a place or trade word, keeping the person's own spelling and never
  echoing a stray number. Salons, studios and aquariums get "priced by
  quote". Blood donor clinics, blood banks, wine cellars and wine storage
  are priced by quote. An animal hospital is a vet's, at the pharmacy
  rate.
- **German.**
  - "aus dem Vertrag raus", "binden" and "Laufzeit" reach the cancel and
    term answers.
  - "N Geräte weniger" takes N away.
  - Compounds split on -kantine, -mensa and -küche, so "Tiefkühltruhe"
    is one freezer and "Kühlraum" is a walk-in.
  - "zwei davon" and verb-last openings ("ein zweites Café ...
    eröffnen") are read.
- **Owner answers.** Pilot now answers what you're charged each month,
  the total with the Kitchen Safety Bundle ($534), who signed the
  agreement, how to add a person to alerts (English and German), the
  chain discount and the PO number on the invoice.
- **Getting started and /for.** On the one-line card, "Send a test"
  stays visible until all four steps are done. /for lists every industry
  and trade as real links in its HTML, and /for/restaurants redirects to
  /for/restaurant.
- **Measured.** We replayed the reviewers' kr36t to kr42t lists: no
  confident wrong answer remains in any list (kr42t had 12), and the
  correct count went up in every list. A seeded fuzz of 3,220 adversarial
  messages has every figure exactly pricing.quote_monthly, with its tax
  or year, or no figure at all: none wrong.


## 3.64.0 — 2026-12-06

Pilot reads every way a count is said with one reader and uses every
count it was given or hands off, keeps each trade to its own location,
reads a business by its head noun, answers more money slang, edits and
owner questions, and four answers and three screens look better. No
price, brand, sector or currency has changed.

- **One reader of counts, and every count used.** Digits, number words,
  "a dozen and a half", "two dozen", "half a dozen", "a brace / pair /
  trio / score of", "fridges x3", "3x bakeries" are read by one reader
  that all three of Pilot's readers use; the old number-word list is gone.
  A last check holds an answer's estimate to the numbers in the question:
  a count it did not use means a hand-off, never a figure. "A few",
  "several", "a handful" and "two and a half" hand off, naming the words
  said. A seeded fuzz of 2,000 messages: every answer is exactly
  pricing.quote_monthly or a hand-off (2,000 right, none wrong).
- **Mixed trades.** Each clause keeps its own trade ("my clinic has four
  fridges, and the café downstairs has 2" is $348, was two pharmacies),
  and "bolt on / throw in / tack on / add a <trade> with N" adds a location
  of that trade ("a café with 4 fridges", then "bolt on a chemist's with
  11" is $363, was $313 with the chemist priced as a café). Fuzzes of 300
  two- and three-clause messages and 150 add-a-trade chains: none wrong.
- **The head noun first.** "a museum café", "a hospital canteen", "a care
  home kitchen", "a cooking school kitchen" are food; "a hospital
  pharmacy" is a pharmacy; "a bakery warehouse", "an ice cream
  distributor" are not food; IVF, embryology, stem cell and specimen signs
  get a quote. A new business is never priced as the one before (a
  poutine shop, then "pharmacy, 4 fridges, paid annually, with 5% GST" is
  $2,089.50). A fuzz of 400 head-noun combinations: none wrong.
- **Plain misses.** "in one go for 12 months?", "12 months up front?";
  "the remaining ones get 2 more each", "2 more fridges at each", "they
  each get 2 fewer" (was two more locations, or every location set to 2);
  another currency mid-chain is "No: prices are in US dollars", never
  "Yes"; German "mit je 4 Kühlgeräten", "noch eine Filiale", "seit wann
  sind wir Kunde"; a German article is not part of a business's name; the
  owner's "roll over", "customers since", "when did we join", "grand total
  so far", "who is on call after Priya", "year 3 if we signed for 3 years"
  ($492.82 on the demo), and the warmest or coldest a unit got.
- **The looks.** The Pilot button keeps off the Money tab's agreement card
  at 1280px and the home page's headline at 320px. Sign-up at 320px keeps
  the gap under the header and the other pages' 34px side margins. The
  add-sensor form has room for its "FRIDGE OR FREEZER?" label. The
  retention, GDPR and close-account answers are about 30% shorter (688,
  863 and 829 characters to 492, 627 and 570), and the trial-end answer
  starts with what happens when the trial ends.
- **Tests.** The long fuzz tests run their conversations in up to four
  node processes at once, in the same order and with the same checks.

## 3.63.0 — 2026-12-06

Pilot gives a flat plan price only to a business the sector data prices
flat, reads more ways of asking a price, answers more of the owner's
questions from the account, and its pricing, trial and alerts answers are
about a third shorter. No price, brand, sector or currency has changed.

- **A flat price only for a business priced flat.** One last check, beside
  the price guard, lets a flat plan figure through only for a business the
  sector data prices per location (food and care, from the sectors on
  Pilot's script tag, not a list in the code). A sign of lab, research,
  specimen or ultra-low use anywhere (a -80 freezer, "minus 80", cryo)
  means never flat; a business it can't place gets "Which kind of
  business is it?" or its quote; "a biotech startup", "a catering
  company" is read by its first word. A message that names no business
  is priced as before. A business said earlier is carried to a later
  price question only when the person said it is theirs ("we're a
  museum") or within the next two questions, and on the owner's own pages
  a place they name ("a site at the airport", "north branch") is one of
  their locations. "a natural history museum with 4 specimen freezers"
  (was $149) and "a biotech startup with two -80 freezers" (was $59) are
  priced by quote. A seeded fuzz of 1,580 messages has no wrong figure
  (3.62.0 gave 313).
- **Price slang and plain misses.** "what's the damage" is a price when a
  count or a price word is near it (never the food lost when a freezer
  fails); "set me back", "run me", "ballpark?"; a stand, cart, counter,
  kiosk or truck is a place; a trio is 3, a score 20, a couple 2;
  "four sandwich shops, each one has 3 fridges", "fridges: 3, freezers:
  2", "freezers: a couple", "a bistro with two fridges and a chest
  freezer"; "Was kostet es, wenn die Testzeit vorbei ist?" and "Und bei
  20 Filialen?" (also "and at 20 locations" in English); "one more
  fridge" on a trial or owner page starts from the account's own units,
  and with nothing to start from Pilot asks "One more than what?",
  never pricing from scratch.
- **Year N of a longer agreement.** "on a 3-year agreement, what's year
  3 for one restaurant with 5 fridges" is $164.27 a month: the first
  year's price up 5% for each year after it.
- **The owner's questions.** Months left on the agreement; who answered
  the last alert and how fast; when a unit last went out of range; all
  that has been invoiced since joining; last week's alerts and how fast
  they were answered, together; the time to "I'm on it" in more wordings;
  the cost per fridge ($447 over 20 sensors, $22.35); "add Priya to the
  night rota" is the rotation; "our October invoice" says nothing was
  billed in October. A visitor's "when would my first bill come" and "if
  I signed for 2 years, when does it renew" are answered.
- **Small slips.** "do you bill in Australian dollars" is "No: prices are
  in US dollars", said once (it said "Prices are in US dollars" and then
  "Yes:"). Every trial-end answer uses one grace sentence from the
  configured 14 days (one said "or it simply stops"). A question about
  one unit says "Old Mill / Dessert display peaked at 39.0°F yesterday",
  not "the warmest fridge yesterday". The add-sensor price shows without
  pressing "Change". On a phone, the landing page's Menu and the public
  pages' footer have an "Ask Pilot" entry that opens the chat. A
  quote's "a" or "an" goes by sound, and many of one trade reads
  "Blood banks are priced by quote" and "Tattoo studios sign up as Other /
  not listed", not "A blood banks is".
- **Looks.** The warm-fridge steps, the four steps, the trial's end, who
  gets the alerts, a tax on an estimate and the price list are about a
  third shorter (the tax answer no longer repeats the plan's terms just
  shown). The phone's hero is a little tighter: less air above it and
  between its parts, and a tighter kicker.


## 3.62.0 — 2026-12-06

Pilot's three confident-wrong answers are fixed where they started, it
forgets an estimate it handed off, and it answers more questions plainly:
dates, named currencies, surgeries, German and the owner's own figures.
The yearly rise now follows the published rule everywhere. No price,
brand, sector or currency has changed.

- **A percentage is a tax only with a tax word.** "any sensor under 30%
  battery" was saved as a tax and added to the next bill's figure. The
  price reader now reads a "%" as tax only beside VAT, tax, GST, MwSt or
  Steuer, or as the reply to "tell me the rate", and keeps no terms from
  an answer with no price in it. "what are we paying per month" then "and
  annually?" is $4,470 a year ($5,364 paid monthly). Seeded fuzz covers
  battery, signal and "N% off" percentages.
- **A business that isn't flat-priced never gets a flat plan.** An
  unknown or non-food business gets a quote or "Which kind of business is
  it?". A mortuary, funeral home, crematorium, sperm or egg bank and ice
  rink are priced by quote; a wine bar, pub or bar is hospitality at the
  food rate (it was wine storage). "we sell flowers" is a florist.
- **A year is a year.** 2024 to 2040 is never a count: "in early 2028" was
  2028 fridges.
- **Stale state.** A hand-off clears the estimate, so a tax after it gets
  no figure, nor does "and if we pay yearly" or "and another one with 14"
  after "Which kind of business is it?"; a message with its own business
  and count (not a correction such as "the first has 9") is a fresh
  question; the calculator link keeps each site's trade ("a pharmacy plus
  two coffee shops, 4 each" is $497, not 3 pharmacies). An estate said
  bare, with no price word, is priced.
- **Plain misses.** "what will I owe once it ends"; "three fridges between
  them"; "seven food trucks, each with a single freezer"; "twice that";
  "a hotel with 3 kitchens, 15 fridges in total" is one location ($224); a
  dentist's surgeries are rooms (one location at one address); yen,
  rupees, francs and other named currencies get the dollars answer, also
  after "what's our bill"; dates from a small date reader (the trial's
  last day from its configured length, a term's renewal, months left and
  the price in month N); German chain discounts, "Testzeit vorbei",
  "Mindestvertragslaufzeit", "im Test", "Kündigungsfrist"; a country or
  region is never a unit name; "can I pay quarterly", "how much notice to
  cancel", "where are my invoices", "is that with 10% off?", "any alerts
  today", "is the walk-in within its limit".
- **The owner's figures.** Highest and lowest yesterday, the median, the
  steadiest unit, the average time to "I'm on it", what has been invoiced
  this year and a unit's readings this week, from the account's own data.
- **The published rise.** "A term longer than a year rises 5% a year": a
  one-year term now renews at its price in the records, the invoices, the
  console's agreement line and Pilot, and the demo is signed without a
  rise (its 2028 bill is $447 a month, was $469.35).
- **The add-sensor price** shows Starter at $59 where the account will be
  on Starter (it showed $149 a location), from the server's terms.
- **The Enterprise card** says what it adds over Growth: more than 50
  sensors (up to 1,000), or a contract by branch, priced side by side.
- **Looks.** "Not what you meant?" and the German "Pilot answers in
  English" come once a chat; answers are shorter; the landing page at
  320px is about 4,250px (was 5,430), with the hero, proof, prices and the
  hacked-controls band kept; a German business sees a short German note
  at the top of the console naming the main buttons.


## 3.61.0 — 2026-12-06

Pilot holds every price it gives to one last check, and when it can't be
sure it hands over the calculator with what it understood instead of a
figure. It reads more German, answers more of the owner's questions from
the account, and the landing page is shorter. No price, brand, sector or
currency has changed, and the agreement's text is unchanged.

- **The price guard.** Every answer with a price is read again by a reader
  of its own (guard38): every number typed is placed (English and German,
  number words, "a"/"an"/"one"), the estate the answer priced must be the
  one that was said, count for count, and the figure is worked out again
  from the price data, with the tax and the yearly price. The same estate
  at the wrong figure is worked out again; another estate than the one
  said, or a change that can be read two ways ("and a third with 14" with
  six locations, "the second" with one), is never priced: "I want to get
  this exactly right — here's the calculator with what I understood", the
  link filled in, and one plain sentence why. "I own 4 burger joints, 7
  fridges in each" is $596 (was 7 fridges at $149), "3 bistros, 4 fridges
  in two of them and 9 in the other" is $447 (was $492), a pharmacy with 6
  and a deli with 3 links 6,3 (was 6 and "up to 10"), and a breast milk
  bank is priced by quote. A follow-up keeps the yearly price and the tax
  of the estimate before; "drop the first one", "close the last one",
  "what if the middle one had 11", "the first cafe has 9 not 6" and "and a
  bakery with 4 fridges" change the estimate as said.
- **German.** The trial said as "Test" or "Testzeit" is the trial, never
  the test alert; "kostenlos testen", "versteckte Kosten", "monatlich
  kündigen", "am kältesten", "Wo finde ich die Rechnung", "Kostet die
  Einrichtung etwas" and a greeting in front ("Hallo, ...", "Moin, ...")
  are read. 50 German questions not asked before each get their answer.
- **The account's own figures.** "what's our monthly cost" on a paid
  account is its own bill ($447 a month); on a trial it is what the trial
  turns into (one location with up to 3 fridges is Starter, $59; with 20%
  VAT $70.80; a year $708), never the price list.
- **The owner's questions.** How many readings each sensor sends a day
  (288 yesterday: one every 5 minutes); how many more sites for the 10%
  off; whose Wi-Fi is weakest; the discounts listed; the bill in 2028
  ($469.35 a month, then $492.82 after the agreement's anniversary); a
  site opening in a city, with or without a unit word ("add a site in
  Leeds with 4": $596), and a tax said after it is on that estimate.
  "Clear chat" forgets the estimate, as a reload does.
- **Read as meant.** "café" with its accent is read as "cafe" (a price
  for a café used to get no answer); "the chain discount" says what it is
  and "what discounts" lists both; a charity's or a school's discount gets
  the charity answer; "what do I need to buy to get started" gets the
  sensors; "can you order me a new fridge" and "can I mix Starter at one
  shop and Growth at another" get no estimate.
- **Pages.** The landing cards say each price once, and Growth's says
  "$149 a location a month" (from the plans API's per_location_usd, not a
  copy). How it works, what you need and the trades are folded on a wide
  screen too, with less space between the bands: the page is about 4,500px
  at 1440 wide (it was about 6,300). A sensor id made from a name spells
  out German letters (KUECHE-TIEFKUEHLER, not K-CHE-TIEFK-HLER). A
  freezer's limit set in whole degrees Fahrenheit reads as a whole degree
  Celsius (-12°C, not -12.22°C or -12.2°C); any other limit keeps one
  decimal (a vaccine fridge's 2.2°C to 7.8°C).
- **Held to pricing.quote_monthly.** tests/test_round38_price_guard.py
  holds the reviewer's questions and a generated grid of 3,200 chains
  (random business nouns, made-up ones too, every count frame, number
  words, mixed trades, tax, yearly, currency, English and German), 600
  chains that change the estate and 500 frames the reader was not written
  for: every turn is pricing.quote_monthly's figure or a hand-off, with no
  wrong price. tests/test_round38_german_owner_pages.py holds the German,
  the account's figures, the owner's questions and the pages.


## 3.60.0 — 2026-12-06

Pilot never prices more locations or fridges than were said, reads German
before it routes a question, and answers more of the owner's own
questions from the console's data. The phone console's tabs and Team rows
fit a 375px screen, and the landing page is shorter. No price, brand,
sector or currency has changed, and the agreement's text is unchanged.

- **Counts never grow.** "Wir haben drei Filialen mit je 4 Kühlschränken"
  was priced as 4 locations ($596) and "zwei Restaurants mit je 5" as 3:
  an estimate may now never have more locations, or more fridges or
  freezers, than were said, and a number left over that can't be placed
  ("5 glorbs with 10 fridges each") is handed off instead of dropped. The
  three Filialen are $447 a month, and yearly with 19% MwSt $5,319.30 a
  year.
- **One trade check.** A dentist's, doctor's or vet's practice is priced
  at the pharmacy rate ($199) on every path, in English and in German
  (Zahnarztpraxis, Tierarztpraxis and their plurals). A pharmacy and a
  restaurant together are $348 a month, and the calculator link fills
  each location's own trade (&trades=).
- **Follow-ups.** "and 5?" after one location is 5 fridges there ($149),
  also on a one-location account; "and if I add a fourth unit" is $149;
  "we're 2 pubs with 4 fridges each, monthly plus vat at 20%" is $357.60
  a month, and "and paying yearly" keeps the VAT ($3,576 a year).
- **German.** A wider German table and German sentence frames (greetings,
  "kann ich ... benutzen", "auf Deutsch", "für wen ist das", "wie lange
  dauert") are read before routing. Over sixty German questions about
  prices, the trial, sensors, alerts, limits, cancelling, the team, bills
  and reports each get their answer.
- **The owner's own data.** Last month's bill names its invoice number
  (CLX-...) with dates on the business's clock; the average temperature
  of a unit, a location or every unit, this week, yesterday or today;
  the readings logged yesterday or today; the warmest or coldest unit of
  a day; the weakest Wi-Fi signal; the emailed monthly summary and weekly
  report; the end date of a year signed today; the 2-year deal in any
  wording; how many sites until the chain discount; the discounts there
  are; cooking temperatures (no); when the trial starts.
- **The UK's 8°C.** In the UK the legal maximum for chilled food is 8°C
  and 5°C or below is the recommended good practice; "is it 8C" is
  answered "Yes, for the law", and a UK account's limits answer says so.
- **Unknown sensors.** A Govee, Inkbird or ThermoPro is no longer "Most
  likely, yes": Pilot says it can't say, and how to check.
- **Pages.** On a phone the console's tabs all show at once in even rows,
  with no sideways scroll, and on the Team tab each name and number keeps
  its line with the buttons below. The landing page's eyebrow shows its
  whole text with a quick fade instead of typing it out, the band
  introductions are shorter (the hero, the proof points and the OCCRP
  section are kept), and the desktop console's tiles are spaced evenly.
- **Held to pricing.quote_monthly.** tests/test_round37_counts_german_owner_data.py
  holds the reviewer's questions, a grid of English and German openers x
  the number words one to twelve and eins to zwölf x singular and plural
  trades (720 questions, each equal to pricing.quote_monthly), the
  German questions, the owner answers and the page fixes.


## 3.59.0 — 2026-12-06

A new question with numbers is now priced as a new estimate, not as a
follow-up to the last one, and the insurer's report says when texts and
calls are switched off. No price, brand, sector or currency has changed,
and the agreement's text is unchanged.

- **Three wrong bills.** On the demo owner's page "add a 4th site with
  12 fridges, with 8.25% sales tax" said "Your bill, $447 a month, plus
  8.25% tax": the 12 and the 4th site were dropped. A change said beside
  a tax now goes through the same editor as one said without it ($626 a
  month plus 8.25% is $677.65, with the calculator filled in at 7, 7, 6
  and 12), and a count the bill can't hold is handed off, never dropped
  for the bill as it is. "What about a dentist with one vaccine fridge"
  after a hotel priced "1 fridge across 3 locations, $447": another trade
  named starts a new estimate, a dentist's, doctor's or vet's practice
  is priced as a pharmacy ($199, with "signs up as Clinic or vet"), and
  no answer may give fewer fridges than locations. One hotel with 3
  kitchens is one location ($149), with $447 said for 3 separate sites.
  "2 restaurants, one with 12 fridges and one with 3, pay yearly with 10%
  gst" was $360.80 a month: the yearly is kept with the tax ($3,608 a
  year; "3 restaurants with 12, 8 and 4 fridges, yearly with 20% vat" is
  $5,724 a year).
- **Smaller money fixes.** After Pilot asks for the rate ("inc vat"),
  "ok 20%" or "20" alone is read as it. "Take 2 sites off that" and
  "drop 2 sites" take locations off the estimate where it can't matter
  which, and hand off where the counts differ. The first answer's "Work
  out your price" link fills in the calculator, as follow-ups' do.
- **Held to pricing.quote_monthly.** tests/test_round36_new_estimates_and_honest_pages.py
  holds the reviewer's questions and a fuzz of 1,500 chains in three new
  shapes (another trade named mid-chain, the owner's change with a tax,
  yearly and a tax in the first message), every figure equal to
  pricing.quote_monthly or an honest hand-off. The round 33, 34 and 35
  grids gain the same cases.
- **German.** "Kann ich jederzeit kündigen?", "Gibt es eine App?", "Was
  passiert wenn der Strom ausfällt?", "Ruft ihr mich nachts an?", "Wie
  viele Tage habe ich noch in meiner Testphase?", "Wie füge ich einen
  Sensor hinzu?", "Funktioniert es mit meinem WLAN-Sensor?", "Gibt es
  eine Einrichtungsgebühr?" and a bare "jährlich?" are read before the
  topic is chosen and answered in English. The note under a German
  question no longer says German is understood where it wasn't: under a
  miss it says which German questions Pilot reads and asks for English.
- **Wrong topics and misses.** "I sell fish at a market stall, do you
  cover me?" got the holiday rota: "cover me" is the rota only with
  away, holiday, sick or a shift said. "Is it csv or xlsx" alone gets
  the export answer; "what's the legal fridge temperature in the UK" is
  the limits, not a fridge called "legal". New answers: the weakest
  sensor signal (from the account), "do prices go up" (the 5% yearly
  rise in a signed agreement, with this account's next figure, $447 to
  $469.35 a month), the chain discount for this account ("2 more
  sites"), Slack and Teams alerts, a charity discount (none on the price
  list), paying two years ahead, and whether it lowers an insurance
  premium (the insurer's decision).
- **The insurer's report.** On a server where texts and calls are
  switched off, the report said "After 10 minutes ... a phone call" as if
  it would ring. It now says, above the steps, that texts and calls were
  off when it was made and the alert showed in the console only.
- **/today and the demo.** "Still too warm, 46.5°F" sat above a card
  reading 37.9°F: the line now uses the card's own reading, and the
  demo's warm fridge closed by hand comes down a step at a time, as it
  does after "It's fixed".
- **Phone console.** The eight figure tiles are a two-line summary on a
  phone (online, out of range, open alerts; readings in range,
  batteries), with "All figures" to show them; the tab strip fades at
  its edge while more tabs scroll.
- **Pilot on a phone** starts each page with the chat closed (the
  conversation is kept): left open, it reopened full-screen over every
  new page.
- **A new unit's sensor key** is scrolled into view whole, below the
  pinned "Needs you now" bar, with "Shown once: copy it now" above it;
  before, the key's first line sat under the bar and the words saying
  it is shown once were hidden.
- **Looks.** Headlines on the public pages fade in quickly with no blur
  (a page caught mid-way looked out of focus), and stay still under
  reduced motion. Sign-up no longer repeats the landing page's headline.
  The Money tab's "Add-ons (3 more, up to $14,364 a year)" is "Optional
  add-ons" with their names, and each keeps its own price.


## 3.58.0 — 2026-11-29

A landline is no longer taken as the number texts go to, and every
follow-up about money is held to five more invariants. No price, brand,
sector or currency has changed, and the agreement's text is unchanged.

- **Landlines (a real product bug).** "020 7946 0018" at sign-up said
  "We'll text +44 20 7946 0018", and the German trial's Team tab showed
  "+49 30 12345678" as "SMS + call": a text to a landline fails
  (notifications.py), so that owner would never have had a text alert.
  phones.line_kind reads the first digits after the country code for the
  countries in the phone table where they tell (UK mobiles 07, landlines
  01, 02, 03; Germany 015, 016, 017; France 06, 07; Ireland 083-089;
  Australia 04; India 6-9; and New Zealand, Spain, Italy, the
  Netherlands, Portugal, Switzerland, Austria, Sweden, Norway, Greece,
  Czechia, South Africa, the UAE, Israel, Singapore, Hong Kong and
  Brazil); the United States and Canada can't be told apart and are
  allowed with no warning. Sign-up and Who gets alerts now say "This
  looks like a landline: texts won't arrive. Calls will still ring it."
  instead of "We'll text", saving is never blocked, and the Team tab
  marks the number "Calls only (landline)".
- **Five invariants on every follow-up (verify35).** A reviewer found
  bills round 34's check let through: "what if one branch has 12 fridges
  instead" after five pharmacies priced one restaurant ($179, not
  $925.50, and $994.91 with 7.5% tax); "restaurant or pharmacy rate,
  which is cheaper for one site with 8 fridges" gave Starter (now $149
  against $199); "1 restaurant with 14 fridges or 2 with 7 each" priced
  one side (now $209 against $298); German number words were ignored
  ("zwei Restaurants mit je 5 Kühlschränken" is $298); and "vets, 3
  practices with 2 vaccine fridges each" after a pharmacy estimate was a
  miss with a stray $59 (now $597, a vet's practice at the pharmacy
  rate). Now (1) a follow-up never has fewer locations unless it says so
  (close, remove, take off, drop, down to, only N, without, or the count
  said); (2) the trade carries over unless another is named; (3) "one
  branch / one of them / one site has N" changes exactly one location;
  (4) an either/or price question prices both options or hands off; (5)
  no estimate line is added to a miss. A follow-up that breaks one is read
  again from the estimate before it, or handed off with what Pilot
  understood and the calculator filled in.
- **Held to pricing.quote_monthly.** tests/test_round35_invariants.py adds
  the reviewer's chains to the grid and a mutation fuzz: 53 seed estates
  and 42 follow-up templates ("one of them has N", "one branch has N
  instead", "actually the first one has N not M", "take N sites off
  that", "annualy", "inc vat" and more), 1,500 chains, every figure equal
  to pricing.quote_monthly or an honest hand-off with no figure. An
  unseen batch of 123 follow-ups was scored once against 3.57.0, before
  anything was put right: 62 right, 34 hand-offs, 27 wrong figures. Now
  119 right, 4 honest hand-offs, none wrong.
- **Currency honesty.** "How much in £ after the trial for 1 cafe with 3
  fridges" answered "$59" with no word on the currency; a question in
  pounds, euros, Australian or Canadian dollars now says "Prices are in
  US dollars: $59 a month" and converts nothing. "inc vat" with no rate
  says the estimate's figure is before tax and asks for the rate.
- **The public demo's last dead link.** "Print the log for these days"
  in "What Kryozyn did for you" was set by the page's script from the
  demo's data to /console?view=full#inspector-log?..., which the link
  checker never saw. relink_pages now maps links inside the demo's data
  too (it goes to the demo console's Log for an inspector), and
  tests/test_public_demo_links.py loads every page in a real browser,
  opens every collapsible section and holds every a[href] in the live
  page to a file and anchor the demo has.
- **Smaller misses.** "How much stock did we save this month" and "how
  much food have we protected" get the food-kept estimate; "fridge limit
  in the UK, is it 8 or 5 degrees" gets the same answer for a visitor as
  for an owner; "how do I make the pretend sensor alarm" points to Make
  it fail; "is the Old Mill bar fridge out of range", "compare the Old
  Mill walk-in freezer with the Harbourside one" and "when does our
  contract end" are answered from the account; "annualy", "per anum" and
  other common misspellings are read as meant; "is it csv or xlsx" says
  CSV; "actually the first bakery has 9 fridges not 6" changes that one;
  a fish market stall gets the fishmonger's answer, not the florists' (a
  stall or a market names no trade by itself); "wann endet meine
  Testphase" gets the trial's end; a brewery taproom's keg coolers, a
  bulk milk tank at 4°C and an ice rink's compressor room are answered
  from the real sectors and the range a unit can be given.


## 3.57.0 — 2026-11-29

Every money answer is checked before it is shown. An independent
reviewer found four confidently wrong bills in two chains: an estate
asked about inside a currency question ("how much after the trial for 1
cafe with 2 fridges, in pounds") was never kept, so "add a second cafe
with 12 fridges" spread 12 fridges over two cafés ($298, not $328) and
"yearly for that" said "6 and 6" ($2,980, not $3,280); and "two more
cafes with 4 each" started a new estate of four cafés, dropping the 2
and the 12 ($596, not $626; $7,152 with VAT, not $7,512). More wordings
would not have closed that door, so this round adds invariants instead.
No price, brand, sector or currency has changed, and the agreement's
text is unchanged.

- **A last check on every figure (verify34).** Whichever reader wrote
  it, an answer that leads with a figure for an estate is held to the
  estate it priced: (a) the words "N fridges or freezers across L
  locations" and "That is for a, b and c" must be that list, units the
  sum of its sites and locations its length, else the answer is written
  again from the list; (b) every number in the question (counts of
  locations and units, "two more", "4 each", "a second", a location's
  place) must be placed on that estate, else it is read again from the
  estimate before it and handed off honestly if it still can't be; (c)
  a follow-up that adds locations ("two more cafes with 4 each",
  "another 2 with 14 each", "add 2 sites with 10 each instead", "what
  about two of those") keeps the ones there were, and only a whole new
  estate starts fresh; (e) a total is never shared out over a location
  whose count isn't known: that is handed off.
- **(d) An estate inside another question is kept.** "How much after the
  trial for 1 cafe with 2 fridges, in pounds" now answers the price and
  the currency together ($59 a month after the trial, in US dollars), and
  the estimate is there for the follow-ups.
- **Groups of locations.** "Add another 2 with 14 fridges each" after six
  restaurants with 10 is $1,192.80; the demo owner's "what if we closed
  harbourside" then "and add 2 sites with 10 each instead" is $596;
  "restaurant with 6 fridges", "and yearly?", "what about two of those"
  is $2,980 a year, and says $298 a month too. "Go down to 4 locations
  total, all with 10" is 40 fridges or freezers across 4 locations
  ($596), never "10 fridges"; "add a second cafe with 5 fridges" with no
  first café said is handed off, never "5 fridges across 2 locations".
- **Held to pricing.quote_monthly.** tests/test_round34_verified_bills.py
  asks 965 chains (round 33's 460, 240 that start with an answer that
  isn't a price, and chains that add groups of locations), 3,829
  figures, each held to pricing.quote_monthly, and checks that every
  estate said adds up. An unseen batch of 120 follow-up wordings was
  scored once with the check in place, before any was put right: 101
  right, 7 honest hand-offs, 12 wrong figures, one of them the label's
  mistake, not Pilot's (so 102, 7 and 11). The eleven were one fault:
  on a trial or the demo owner's page, locations added with no "and"
  went on the account's own units instead of the estimate being built.
  Now 117 right, 3 honest hand-offs, none wrong.
- **The owner's account, from its real fields.** "When does our contract
  renew" gives the term's own end from the agreement (the demo's 1-year
  term ends Nov 20, 2027, automatic renewal on) and the next bill beside
  it. "Are we on monthly or yearly billing" says "Monthly" first, from
  the agreement's billing interval ("Neither yet" on a trial). "Compare
  the commissary walk in freezer 1 and freezer 2" reads both. "How many
  readings out of range this week at old mill" says honestly that the
  page doesn't count them by location, with what it has for Old Mill.
  "Download last weeks temps as csv" points to the real Export CSV.
- **Pharmacy, clinic and the UK.** A vaccine fridge at 2-8°C: a pharmacy
  fridge starts with a low limit as well as a high one (36°F to 46°F,
  from domain.UNIT_KINDS, now on Pilot's facts), so it alerts when too
  cold; Change limit sets the highest, and the lowest is the API's
  danger_below (the console's box sets the highest only). "Does this keep
  the EHO happy" gets the health inspector's answer; "whats the fridge
  limit, 8C or 5C" gives the real 5°C (41°F) default and how to change
  it; "can it ring my landline" and "can it call my shop phone" say calls
  can ring a landline but texts need a mobile; "will texts work on a 020
  number" says no, a 020 number is a landline; a double-door fridge is
  one unit; "export to excel" gets the export answer.
- **The public demo's dead links.** "All the detail" and "Open the full
  console" (/console?view=full), "Forgotten your password?" (/reset), the
  agreements (/legal) and two sensor-guide links (help.html/sensors) were
  error pages on the static copy. build_public_demo.relink_pages points
  every link at a page and anchor the demo has, or shows its words marked
  "(not in this demo)"; docs/ is rebuilt, and
  tests/test_public_demo_links.py crawls every link in docs/*.html and
  scans the pages for personal addresses, secrets and model ids.
- **Smaller.** A London landline shows as +44 20 7946 0000 (and 0161 as
  +44 161 496 0000). Pilot's dates are in English whatever the browser's
  language ("13. Dez. 2026" in an English sentence). The moving robot's
  poses no longer run off a 320px screen. A price, a plan or the data
  asked about in German ("2 Filialen mit je 6 Kühlschränken, pro
  Monat?", "und jährlich?") is answered in English, and says so.


## 3.56.0 — 2026-11-29

Pilot keeps one estimate and never guesses a figure. A reviewer found
five confidently wrong bills, every one from a follow-up: "plus 20% VAT
on that?" after two cafés at $313 a month priced Starter's $590 a year;
"make that 15 fridges instead" repeated the last figure; "what if one of
them only had 9" priced one location; the owner's "what would we pay
yearly" got general words and then a tax on $590; and "3 restaurants now
with 6 fridges each and opening 2 more, each new one with 8" was 6
locations. Each follow-up had been read by a parser of its own. Now there
is one estimate, every follow-up edits it, every figure is worked out
again from the whole of it, and what can't be placed on it is handed off
honestly. No price, brand, sector or currency has changed, and the
agreement's text is unchanged.

- **One estimate (est33).** The conversation's estimate is a list of
  locations, each with its trade and its count of units, monthly or
  yearly, and the tax rate given. Every reader that prices an estate
  notes the estate it priced; a follow-up edits it (one location changed
  by its place, its name or as "that one"; locations added, with or
  without a count; one closed; all of them; a count of locations; yearly;
  a tax rate) and the figure is priced again from the whole estate with
  pricing.quote_monthly's sums (price33). A tax or a year applies to the
  last figure actually quoted; for an owner with no what-if yet, to the
  account's own bill, never to a plan's price.
- **Precision first.** A follow-up whose every number and every "the
  4th" can't be placed on the estimate gets "I'm not sure how that
  changes the estimate, so I won't guess a figure", what Pilot has ("What
  I have is 3 locations (12, 12 and 9 fridges or freezers): $5,070 a
  year") and the price calculator with the figures filled in
  (/pricing?calc=12,12,9&pay=yearly). A first question's numbers must all
  fit the estate it was read as, or it is handed off the same way. Every
  figure says the sites it is for ("That is for 4 and 11 fridges or
  freezers at the 2 locations").
- **The calculator fills itself in** from ?calc= (the units at each
  location), &trade=pharmacy and &pay=yearly.
- **"Growth or Starter, which is less money for my two shops"** says
  Growth: Starter takes one location only.
- **Held to pricing.quote_monthly.** tests/test_round33_estimate_chains.py
  generates 460 chains (a start, a change, a year, a tax) on a visitor's,
  a trial's and the demo owner's pages, 1,824 figures, each held to
  pricing.quote_monthly; and a batch of 107 follow-up wordings written
  before they were scored (scored once: 94 right, 12 honest hand-offs, 1
  wrong figure; now 107 right, none wrong).
- **The export said exactly.** "Can I export my data to Excel" said Yes;
  Download everything is one JSON file. It now says so, and names the one
  spreadsheet export: **Export CSV** under What runs by itself (the last
  7 days, one row per sensor).
- **A unit that runs warm** (a proofing cabinet at 27°C, a hot-holding
  cabinet, a bain-marie) is told it needs its own low and high limits and
  that the default fridge limit would alarm, at once at 27°C: Change
  limit for the highest, the API's danger_below for the lowest.
- **"Not the beer itself"** was said of a fishmonger's fish, a doggy
  daycare's raw food and kombucha; the answer now names what was asked
  about.
- **The Money tab** no longer shows "Move down at renewal" over "Starter
  doesn't fit this account" when there is nothing to move down to.
- **Phone numbers as they are written at home.** The "We'll text …" line
  groups each country's numbers in its common national format where it
  is cheap to know: +33 6 12 34 56 78, +353 85 123 4567, +91 98765 43210,
  +49 30 1234567 (and Australia, New Zealand, the Netherlands, Belgium,
  Switzerland, Sweden, Norway, Denmark, Finland, Mexico, Brazil, South
  Africa, Israel, Japan and Austria). Numbers are kept and sent compact
  (E.164) as before; Pilot spaces them the same way.
- **Narrow phones.** On the Team tab at 320px a rotation's name and turns
  take the whole row, with Change and Stop under them, and a new person's
  country and mobile number each take a row. A trial's account bar at
  375px is two rows, not three: the logo without its name and the days
  left without the date on a phone.
- **The account's own, and honest misses.** "whch site has the most
  units", "convert that to celsius" after the warmest fridge (that unit
  in °C), two units compared ("is the old mill bar fridge warmer than the
  harbourside bar fridge", "which is colder, X or Y"), "can our operator
  see the money tab", "what was the food saved estimate", "what counts as
  one sensor", "call my landline instead of my mobile" (one number a
  person, for the texts and the calls), a tattoo studio's inks (Other /
  not listed, by quote) and a sushi fish fridge under 4°C.
- **The public demo** (docs/index.html, docs/console.html, docs/help.html)
  is rebuilt from 3.56.0.


## 3.55.0 — 2026-11-29

Pilot reads an estate whole. The reviewer's top problem was wrong site
and unit counts giving wrong bills, said confidently: "2 shops, one has 3
fridges the other 12, price?" was priced as 3 fridges ($298, not $328),
and the demo owner's "3 sites now + 2 new ones with 8 fridges each" as 24
fridges at their 3 sites ($447 "no change", not $670.50 at 5 locations
with the chain discount). Each wording had been read by a parser of its
own, so each new one could fall between them. An estate is now read
once, in one place, and held to the server's own pricing over 552
generated wordings. Follow-ups that change one number carry the last
what-if, concept routes need their own concept, the plan pair asked
about is the pair compared, and the account's own data answers more
questions. No price, brand, sector or currency has changed, and the
agreement's text is unchanged.

- **One estate reader (est32).** A question is read as a list of
  locations with a count at each: a header ("2 shops", "3 sites now"),
  a location by its anchor ("one has 3", "the other 12", "the first has
  4", "soho has 4", "site 1: 3 fridges", "a cafe with 3", "one of them
  has 16"), a count before its anchor ("3 at one and 12 at the other"),
  a list ("with 3 and 12 fridges", "10 fridges and 11 fridges", "3/12",
  "3 + 12", "respectively"), groups ("three with 6 and one with 14",
  "the other two have four each", "the others have 5 each", "all with 4
  except one with 16") and locations added ("+ 2 new ones with 8 each",
  "plus 1 more", "opening another 1 with 5"). Number words, "a dozen" and
  "one" as a count ("camden has one") are read too. Signed in, locations
  added to "the 3 sites we have now", or added with no header ("if we
  open 2 new sites with 12 each"), start from the account's own units.
  It is routed first of all (R32_PHRASES), and a count at each location
  is priced by the invoice's own sum (priceFor): the chain discount from
  5 locations, each unit past a location's 10 at $15, not discounted.
  Before, a different count at each location was never given the chain
  discount.
- **Held to pricing.quote_monthly.** tests/test_round32_estimate_grid.py
  generates 552 wordings with known counts (number words and digits;
  "one has X the other Y"; "X at one and Y at the other"; first and
  second; "A has X, B has Y"; "+N new ones with M each"; "N sites now
  plus M more"; counts below, at and above each location's 10 and the
  chain discount's 5; with and without follow-ups), asks each on the page
  a visitor, a trial or the demo owner would ask it on, and holds the
  figure Pilot leads with to quote_monthly for the same estate.
- **Follow-ups carry the what-if.** A follow-up that changes one count
  ("and if that 4th site had 14 instead": $656; "what if the second had
  13", "make the first one 12", "and a third cafe with 3", "and if it had
  13 instead", "with 12 each", "what about 5 of them", "and 8 more
  there"), asks by the year ("what would that be paid annually": $5,370
  for 3 restaurants with 12 fridges at each) or switches the kind of unit
  ("and for a freezer?" after the fridge limit in °C: -12.2°C, not "Sign
  in to see your fridges") gets the new figure. The tax that follows
  applies to the corrected bill ("with sales tax 8.875%": $357.11, and
  $730.01 for the owner's five locations), and a tax with an estate in
  the same question works out that estate's price first. A new full
  sentence ("add a 4th site with 12 fridges") starts afresh from the
  account, at that location's own count ($626, not 12 shared out).
- **Concept routes need their concept.** "we run a doggy daycare with a
  fridge for raw food" got the breast-milk answer: the milk answer now
  needs the milk itself, and a raw-food, pet-food, medicines, fish or
  fermenting fridge gets how to set its own range.
- **The plan pair asked about.** "whats the diff between growth and
  enterprise" compared Starter and Growth; now the two named are
  compared (Growth and Enterprise are the same rate card, $149 a location;
  Enterprise is for more than 50 sensors). Signed in, "is starter or
  growth cheaper for us" says Growth, because Starter can't cover 3
  locations, from the account's own units; "would starter work for us"
  is a "No" with why. What Enterprise costs, how many locations Growth
  takes (no limit; it caps sensors) and whether Starter has calls are
  answered.
- **The account's own data.** "which site has the most fridges" (and
  the fewest, the most freezers, the biggest and smallest site: a tie
  said as one, with each location's fridges and freezers), the highest
  battery, the fewest alerts, which units are freezers, which unit is
  closest to its limit; "how many readings were out of range this week"
  from the dashboard's own tiles (31 of 40,320 in the last 7 days, 99.9%
  in range); "can priya see the money tab" from the roles (yes, everyone
  who can sign in sees the plan and the bills; only an owner changes the
  plan, pauses or cancels); "what's the bakery fridge in C" (8.1°C); "is
  anyone getting phoned right now" from the open alert's call step (no:
  it reached the call step, and calls are off on this server); "is
  anyone on the bakery alert" (no, nobody has answered yet); and on
  /today "what does heard from 2 minutes ago mean".
- **Another language.** "do you have it in german? my staff dont read
  english well" and "Gibt es das auf Deutsch?" both say "No: Kryozyn is
  in English only", as do Spanish, French, Polish, Portuguese and Arabic
  asked any way. A German chef's mobile is still a phone question.
- **Trades, from the sign-up kinds and the pricing page.** A Konditorei,
  pâtisserie or Bäckerei is a bakery or café (Restaurant or café); an ice
  cream van picks Restaurant or café; a fishmonger, cheese shop or corner
  shop picks Shop or grocery; a vet or dentist Clinic or vet; a florist,
  brewery, nursery, day care, kennel or groomer Other / not listed. The
  price follows the pricing page: restaurants, cafés and shops per
  location, pharmacies and clinics per pharmacy, every other trade by
  quote. A nursery was "priced like a café: Starter $59" while florists
  and breweries got "ask for a quote"; now a nursery is by quote too, and
  a trade priced by quote stays by quote with a count of fridges. A
  brewery's fermenters at 18°C: a range of its own, the highest with
  **Change limit** and the lowest through the API's thresholds call
  (`danger_below`), as the console and the API do it.
- **Wording.** "whats the catch" said "Texts and calls are included"
  right after Starter, which has no calls: now texts on every plan, calls
  on Growth and Enterprise, and the catch of one plan named leads with
  what that plan lacks. "whats 5c in f" said "5°C is 5°C (41°F)": a
  conversion is said as asked ("5°C is 41°F"; on a °C account, "5°C is
  41 degrees Fahrenheit (41°F)"), and "8 degrees c in fahrenheit" and
  "how hot is 10c in f" are converted too. A sector's price asked leads
  with the price.
- **A number by its country.** "050 123 4567 for dubai" is read in the
  United Arab Emirates, and a UAE number is grouped as it is written
  there: phones.display and Pilot's copy say +971 50 123 4567 (a mobile)
  and +971 4 123 4567 (a landline), not +971 501 234 567.
- **No key pill for an anonymous visitor.** On the home and pricing
  pages "Add my AI key" opened a panel saying "No key yet. Add one to
  start chatting" while the built-in chat already worked and only an
  account holder can add a key. The welcome's key pill is now shown on
  the console and /today and to anyone signed in, not to an anonymous
  visitor. The panel's own words, and the key pill the core puts under a
  missed question, belong to the shared Pilot core, which the tests pin
  unchanged (core 1.4.3), so they are left for a core release.
- **Small fixes.** The simulated units' "1 of 3" stayed on one line
  beside SIMULATED at 375px instead of wrapping onto three; the sample
  alert says "15.1°C", to one decimal as the cards do, not "15.11°C"; a
  regular expression that compared against a stray control character
  ("does it phone the owner or the whole team") now reads the words.
- **Tests.** Round 32's table, 308 new phrasings (282 hard) across the
  eight places, scored before anything was changed: 583 of 1,715
  question-and-page pairs right (34.0%), 752 confident wrong, 380 honest
  notes. After the fixes, an unseen batch of 124 more (118 hard), scored
  once: 637 of 713 right (89.3%), 34 confident wrong, 42 honest notes.
  Now all of both (tests/js/kryozyn-pilot-r32.test.js), with the
  reviewer's repros word for word, the follow-ups that carry a what-if
  and the key pill; the estimate grid above; and
  tests/test_round32_estates_read_whole.py. The round 31 version test
  checks only its own CHANGELOG entry, as the older ones do.


## 3.54.0 — 2026-11-29

Pilot reads concepts first. The reviewer's fresh wordings broke in four
ways, each a class rather than a sentence: a narrow idea beaten by an
earlier, broader route ("what does one alert cost me on the trial" got
the food thrown away, "nr of sensors with low batt" the count of every
unit), an abbreviation read wrong, a follow-up that lost what it
followed, and a visitor told less than a signed-in owner about the same
rule. Each class is now handled once, in front of every answer. Each
plan's sensor cap is kept, units are summed over unequal sites, a tax
at a given rate is worked out, and a few honest answers are added for
questions that had none. The "Add your AI key" line under a built-in
answer is only shown to someone signed in, and the sign-up form's
longest country fits at 320px. No price, brand, sector or currency has
changed, and the agreement's text is unchanged.

- **Concepts first (R31_PHRASES).** A narrow idea is detected from its
  concepts and routed before any broader phrase can take it, the same on
  every page: a cost and a message (what one alert, text or call costs:
  nothing, it's in the plan's price; on the trial, nothing at all); a
  call and a "when" ("when does it start phoning people", "how long till
  it rings me", "when do the calls kick in": after 10 minutes with no
  answer, with what the account's plan does about calls); offline and a
  "how long" (after 30 minutes with no reading, for a visitor on /help as
  for an owner); a battery (the low ones counted, the lowest, or one
  unit's level, never the count of every unit); a rate and a tax; the
  coldest unit (the mirror of the warmest, by kind and place too); which
  button closes an alert (It's fixed); the trial's days left in any
  words; Growth's cap; the site in another language; a limit in °C;
  GDPR; breast milk or a nursery; "what's the catch"; the inspector's
  log for one location; a vet's or dentist's practice; a forgotten
  password; the wait before a fridge alerts; the open alerts counted;
  who the owner is; and a few more.
- **More abbreviations made plain.** batt, batts, lvl, qty, approx,
  cost/mo, per mo, p/m, "$ for 2 fridges", chg, frzr, frdg, pasword,
  passwrd, wkly, incl, inc tax, MwSt (and BTW, IVA or TVA after a
  percentage) as VAT, and "r" before offline, online or open.
- **Follow-ups carry more.** The one unit an answer named is kept, so
  "which fridge is too warm right now" then "how long has it been like
  that" (or "since when?", "is the food in it ok", "and its battery?")
  is about that unit. A what-if's own sites are kept, so "and 5 more
  fridges at the second one" adds there, and "and a freezer too" adds to
  the last count. The figure an answer led with is kept, so "plus VAT at
  20%?" after a $149 quote is $178.80. A follow-up to a what-if from
  scratch stays from scratch on a trial account too. A unit's whole name
  said picks that unit even when its words name others.
- **Each plan's sensor cap (domain.PLAN_TIERS).** Growth takes up to 50
  sensors in all; past that it is Enterprise, up to 1,000 at the same
  rate card, with a contract and invoices for a chain or an estate, as
  the pricing page's plan table says, with a link to talk to us; past
  1,000, a quote. "8 restaurants with 8 fridges each, which plan and
  price" got Growth for 64; it is Enterprise, $1,072.80 a month. Kept by
  every path that names a plan: the plain price, the what-if bill, a
  count at each site and the plan for a count. Enterprise's cap is on
  Pilot's script tag (main.pilot_facts, enterprise-units).
- **Units summed over unequal sites.** "one with 2 fridges, the other
  with 5", "the first has 3, the second has 2", "one has 11, the other
  has 4", "a bakery with 3 fridges and a deli with 6", "with 1, 2 and 3
  fridges", "12 in one and 3 in the other": the units at each site,
  summed and priced site by site. "I run 2 cafes, one with 2 fridges,
  the other with 5" said 2 units; it is 7, $298 a month.
- **Tax at a rate, worked out.** "$149 plus 19% MwSt" is $177.31; "$447
  plus 8.25% sales tax" $483.88; "what's my bill with 7% sales tax" the
  account's own $447 with it, $478.29; a plan or an estate named with
  the rate is priced first. Worked in cents with halves up, the tax
  shown, and a note that the rate is the asker's. With no rate, prices
  are still "before any tax".
- **Honest answers where there were none.** A vet's, doctor's or
  dentist's practice signs up as "Clinic or vet", which is priced and set
  up as a pharmacy (signup.COMMON_KINDS). The site, console, texts and
  Pilot are in English only; no German version. A fridge's limit in °C
  is 5°C (41°F), a freezer's -12.2°C (10°F). The privacy statement
  doesn't mention GDPR or claim compliance with it, so Pilot doesn't:
  it says what the statement does say (where it's stored, what is kept,
  who else gets a part, download and delete). Breast milk at a nursery:
  no preset for it; a fridge with a limit you set, and what Kryozyn can
  and can't tell you. "What's the catch": the price, the sensors bought
  separately, the trial with no card, and the cancellation rule. The
  inspector's log has no filter for one location (it covers every unit,
  grouped by location), said so. Someone signed in who forgot their
  password is told to sign out and press Forgot your password?. A
  person's quiet hours by name, and when they end.
- **The key line only for someone signed in.** A visitor was offered
  "Want more? Add your AI key to ask anything." with Key settings under
  a built-in answer; it is now shown only to someone signed in.
- **The sign-up form at 320px.** "+971 United Arab Emirates", the
  longest country, lost its last letter: on a phone the form's card and
  the country box give back some side padding, and the page's side
  gutter is 16px at 360px and below.
- **Tests.** Round 31's table (tests/js/kryozyn-pilot-r31.test.js): 328
  new phrasings on eight pages (the home page, /pricing and /help as a
  visitor; the demo owner on the console and /today; the US, UK and
  German trials), 254 of them hard, written before anything was changed
  and scored as it stood: 1,009 of 1,862 question-and-page pairs right
  (54.2%), 405 confident wrong (a wrong answer or a wrong lead), 448
  honest notes; 185 of the 328 phrasings right on every page. Now all
  1,862. An unseen batch of 140 more (124 hard), written after those
  fixes and scored once: 709 of 837 pairs right (84.7%), 58 confident
  wrong, 78 honest notes; 117 of the 140 right on every page. Now all
  837. Besides: the reviewer's repros word for word, a grid of plan
  caps on every path, a grid of tax sums in cents, a grid of unequal
  sites in seven wordings, round 31's abbreviations, the same rules for
  a visitor and an owner, and the key line. Three rows of older tables
  now expect the better answer ("whats the catch", and "I forgot my
  password" signed in). The eight pages are shared in
  tests/js/pilot-harness.js (AT8).
- Not done: a per-location filter on the inspector's log (it would need
  the log's endpoint, the console's form and its link to change, not a
  small change); Pilot says honestly that there isn't one.


## 3.53.0 — 2026-11-29

Pilot is robust to wording: general steps in front of every answer
instead of one more patch per reviewer. Abbreviations and slang are made
plain first, every unit is counted before a plan or a price, an
either/or question is answered by naming which, a misspelt unit or place
is found on every answer, a short follow-up is read with what came
before, near wordings share one answer, a number abroad gets one answer
everywhere, and the sums the reviewer asked for are worked out. A free
trial shows its days left in the console and on /today, the help page
no longer calls the trial "text alerts only", and the sign-up form puts
the country above the number on a phone. No price, brand, sector or
currency has changed, and the agreement's text is unchanged.

- **Abbreviations and slang made plain (normalise).** Before anything is
  matched: nr, no., num → number; hrs, mins, secs; pls, plz; u, ur, r u;
  msg, txt, temp; info; acct; wk, yr, tmrw; rn, b4, w/, w, n, &, +;
  wat, whats, im, dont; "how much 4 a cafe"; "a whole year"; "walk in",
  "reach ins"; "ack"; "free trail"; common misspellings of temperature.
  A greeting in another language ("hola", "bonjour", "hallo", "guten
  tag") is "hello": a short greeting in English with the help menu.
  "ades nr pls" and "quiet hrs?" got the honest note; they get Ade's
  number and the quiet hours on the list. A table test holds the
  normaliser to 34 rows.
- **Every unit counted (unitTotal).** Fridges, freezers, coolers,
  chillers, walk-ins, cellars, reach-ins, display cases, ice-cream
  freezers and the rest, in digits or number words, "a" and "an" as one,
  a bare "and freezer" as one, words that describe a unit passed over,
  two unit words together ("walk-in freezer", "wine fridge") one unit.
  "Café with 3 fridges and a freezer, starter or growth?" said Starter;
  it is 4 units, Growth at $149. Used by the plain price, the what-if
  bill and the cellar's plan alike; a grid test asks 768 wordings.
- **Either/or named.** "Does it phone me or just text" got "No."; "is
  the price in dollars or pounds" got "Yes". An "X or Y?" question is
  never a yes-or-no question (yesNoAsked), so no answer leads with Yes or
  No, and the calls answer names which: "A text first, then a phone call
  on plans with calls", "Both on the free trial, while its 5 calls
  last", "Texts only on your Starter plan", or who it reaches. A test
  asks 14 either/or questions on all eight pages.
- **Misspelt and loose names everywhere.** A unit or a place named with
  nothing else asked ("frezer harbersid", "blast chiller commisary?")
  is what it reads now; "walk-in freezer 2" is the one with 2 in its
  name, and a number nobody has ("freezer 3") is said so with the units
  there are. One unit asked about whose name carries its place leads
  with its reading, and one alert needing you is said in its first line.
- **Follow-ups.** The last what-if (its locations and units, the trade,
  monthly or yearly), the last unit, place and person, and the question
  are kept. A short follow-up starting with "and", "plus", "what about"
  or "how about", or a pronoun after an answer about a person or a unit,
  is read with them: "and 5 more at Old Mill" adds to the last what-if,
  "what about yearly" and "and for 8 sites" change it, "what did she do"
  and "whats her number" are Priya's after an answer about Priya, "and
  ade's?" swaps the person, "and at harbourside?" the place, "what's
  its limit" the unit. Anything else is a new question.
- **Synonyms.** "How big is my team", "team size", "size of the alert
  list" are the team's count; "who gets my alerts", "who's on the alert
  list" list everyone on Who gets alerts, then who is texted now; "what
  happened", "what did Priya do", "how did Priya handle it" and "when
  was the last alert and what happened" are the past alert's story,
  with what that person did first; "can someone call me back" says
  plainly there is no call-back service and gives the contact form.
- **A number abroad, one answer.** By country name, what its people are
  called or its dial code, for every country phones.COUNTRIES knows:
  "Yes: pick Spain (+34) beside the number", the same on the home page,
  the console and a trial, with how many digits a mobile there has. A
  how-to ("how do I add a UK mobile") keeps the number answer and its
  example.
- **The sums.** The chain discount's total ("7 sites": $938.70 a month),
  a year for one restaurant ($1,490, or Starter's $590 with up to 3
  units), the owner's own saving by paying yearly ($894 on $447 a
  month), two trades together at each one's rate with the chain discount
  over both ("a café and a pharmacy": $348), a pharmacy's year ($1,990),
  and tax: the pricing page says "before any tax", and Pilot says so.
- **Answers from the code.** A freezer's own defrost (patterns.py, the
  help page's "My freezer warmed up during defrost"): no text once its
  rhythm is learned, unless it runs long, past 45 minutes
  (DEFROST_MAX_MINUTES, now on Pilot's script tag) or warmer than usual.
  How many sensors can still be added, from the account's own count.
  What an alert costs: nothing per alert, texts and calls are in the
  price, with the daily ceilings. A simulated unit is not a real
  reading, as its card says. After **I'm on it**: sort it, **It's
  fixed**, then the food. A sensor offline: the help page's steps, in
  order. Sensors offline and batteries low, both. The total of fridges
  and freezers first, then by kind and location. The trial's end
  reminders come by email (conversion.py). How long an alert has been
  out, first, when that is asked; a figure asked in °C is said in °C.
- **A free trial's days left.** "Free trial: 9 days left (ends Dec 7)"
  in the console's header and at the top of /today, on the business's
  own clock (CLXWords.trialBadge), only on a trial, and kept on a phone.
- **The help page and the trial's calls.** "Trial: up to 5 sensors,
  text alerts only" sat beside "the free trial includes 5 phone calls".
  The plans answer now says "with 5 phone calls to try", the escalation
  answer no longer counts the trial among the plans that send texts
  only, and the same lines are put right in the public demo's help page
  and Pilot's knowledge pack.
- **Sign-up on a phone.** At 420px and under the country picker sits
  above the number, each the full width: at 320px it read "+1 Un" and
  cut the number short. Checked in a browser at 320, 375 and desktop.
- **Scores.** A table of 308 new phrasings across eight places (the home
  page, /pricing, /help, the demo owner's console and /today, and US, UK
  and German trials), 253 of them hard, was written first and scored as
  it stood: 674 of 1,665 answers right (40%), the hard ones about 410 of
  1,371 (30%). After the work, all 1,665. An unseen batch of 158 more
  (109 hard), written after the fixes and scored once before anything
  else changed: 604 of 778 right (78%), the hard ones 415 of 544 (76%),
  with 105 confident wrong and 69 honest notes; then put right, all 778.
  Older tables' rows that pinned an answer this round improves (a
  dedicated answer where the honest note was, the chain total in its
  lead, "Neither" for an either/or) say so where they changed.

## 3.52.0 — 2026-11-29

Pilot works out a changed bill the way the invoice does, answers the
account's own slots (how many people, a person's number, how many of a
kind of unit), puts right a misspelt name, and gives the honest note
rather than a near-match. Every typed question is answered under itself.
Anyone can reach a person through a contact form on the help page.
Sign-up refuses the example domains, the Money tab offers Starter only
where it fits, and the Simple view names no currency. No price, brand,
sector or currency has changed, and the agreement's text is unchanged.

- **A what-if bill.** "If I add a 4th location what does my bill become",
  "cheapest way to add a 4th site", "a café with 4 fridges after the
  trial" and "a pub with 6 fridges and a cellar" got the plan list or the
  bill as it is. Pilot now has one pricing function (priceFor) with the
  server's rules: Starter's flat price for one location and its few
  units, each location's price, the chain discount off the location
  prices in cents with halves up (and held so a smaller chain never pays
  more), each unit past a location's 10 at $15, not discounted, and a
  year as 10 months. Its figures come from Pilot's script tag
  (main.pilot_facts now carries every chain step, Starter's price and
  its one location), and tests/test_pilot_calculator.py holds its sums
  to pricing.quote_monthly and the invoice's parts for a grid of
  estates. It reads a number of locations or units, a location more or
  fewer (by ordinal, "another", "two more", "drop to 2"), a location
  closed by name, units added at a named location, a count at each, a
  cellar or a freezer besides, and the account's own locations and units
  where it has them. The answer is the number first: "4 locations:
  Growth, $596 a month (+$149)", then why ("At 5 locations, the chain
  discount starts"), and what the account pays now. "How much for 6
  restaurants" said $894 and that the calculator would show the discount;
  it is $804.60, the discount worked out.
- **Slots.** How many people (who can sign in and who gets the alerts,
  by first name, with who is on only one of the lists); a person's number
  (as Who gets alerts shows it to the same person: the console's and
  /today's bridges now hand Pilot each number on the list); how many
  freezers, walk-ins or coolers, by location; a kind's limit.
- **Misspelt names.** "Is the frezer at old mil ok" got the honest note.
  A word Pilot doesn't know is put right when exactly one of the
  account's own names (its units, locations and people) or one of the
  service's words is a letter or two from it, keeping its first letter;
  a word it knows ("milk", "quite", "tests", "cellular") is never changed,
  and a tie is left as typed.
- **No near-match.** The reviewer's confident wrong answers now each get
  their own: how many people are on the team; an insurer checking a
  report is real (/verify, the 16-character code and the fingerprint at
  the report's foot); read-only access for an insurer (the report's link
  and code, and why a viewer's login is the wrong route: it sees the
  whole console); who covers a holiday (the rotation's real turns, how to
  change the order, and Mute); never picking a plan, and day 15 (watched
  14 more days, then alerts stop; nothing is deleted); the normal fridge
  limit in °C ("5°C (41°F)"; "normal" is no longer read as a unit's
  name). The key-idea gate also covers an insurer's view.
- **Partials put right.** A chef in Spain: "Yes: pick Spain (+34) beside
  the number", from the phone table, with no °C, dollar or data lines.
  On a °C account every °F figure in an answer is said in °C first
  ("8.3°C (15°F) or more past the limit"). Quiet hours: setting them is
  "I can't change settings, but here's exactly where", with the times
  typed in the form's own boxes; asking leads with who has them. "Take
  Ade off the alert list" is that step alone. "Who can see my proof
  report" leads "Nobody until you share its link" (only an owner makes,
  opens or lists one). "It says 46, is the food ok" uses the open alert:
  how long it has been out, the worst reading, and the rule of thumb.
  The inspector's log: where it is and what it holds (who answered, who
  closed it and why, the corrective action, the food). A wine cellar
  gets the wine and art storage trade's own range (50°F to 60°F, from
  domain.py, on the script tag); a beer cellar is told plainly there is
  no range of Kryozyn's to suggest. Insurer proof on the trial: Yes
  first.
- **Plain variants.** "Help" alone gets a short menu; prices in pounds or
  euros are US dollars, unconverted; no US number is needed; adding a sous
  chef who can answer alerts is the alert list and an operator sign-in;
  a short question in German, French, Spanish, Italian or Dutch gets a
  note that Pilot answers in English, with the price when that is what
  was asked.
- **Every question answered under itself.** With no key, a question none
  of the page's items took went to the core's note, which doesn't show
  the question: the answer before it read as the reply ("tell me a joke"
  seemed to get the power answer), and "Your message is waiting in the
  box" followed. While a question Pilot isn't sure of is sent, one more
  item carries its words as its label, so the core shows the question and
  Pilot's answer or honest note under it; the waiting line is hidden for
  everyone.
- **A contact form.** /help has "Write to a person": name, email and
  message, rate limited (5 an hour per caller), kept (contactform.py; the
  operator lists them at GET /api/help/contact-messages), and mailed to
  the operator inbox when CYBERLOGIX_OPERATOR_EMAIL is set. A hidden
  field catches form-filling scripts. The support address shows beside it
  only when one is configured. The footers link to it, and Pilot's "talk
  to a real person" points straight to it.
- **Smaller edges.** The Money tab offered "Ask to move to Starter at
  renewal" to 3 locations and 20 units; it now says why Starter doesn't
  fit instead, and Pilot says the same. Sign-up refuses example.com,
  example.org and example.net with the plain sentence ("Please use a real
  email address you can get mail at."); the demo account and seed data
  are made directly, and the tests sign up on .example addresses. The
  robot keeps off the Money tab's "What you pay" header. A toast is
  placed again as the page redraws and scrolls ("Added you" sat on the
  next step's "Add it"). The Simple view's "worth thousands of dollars"
  is "worth a lot of money".
- **The method.** Round 29's table of 316 new phrasings in seven places
  (a visitor on / and on /pricing, the demo's owner on the console and on
  /today, a US trial with three units and the bakery alert open, the UK
  trial in °C, and a German trial in °C with two units) first scored
  1,090 of 2,212 right (490 confident wrong, most of them answers that
  didn't exist yet). It passes now. Rows changed after the fixes, each
  to what the code rightly does: a person, a location or a unit the
  trial accounts don't have is the honest note there; a visitor's
  account question accepts the general answer it gets (the sign-in note,
  how the rotation works); four typo rows check the unit inside its
  location's list rather than in the first sentence; "how many fridges
  at Old Mill" is the locations' own count. An unseen batch of 131 (84
  plain, 47 hard), written after, scored 554 of 588 plain (18 confident
  wrong) and 302 of 329 hard (20 confident wrong) once before any
  further fix; it passes now. Rows changed after that score, to what the
  code rightly says: a visitor's "which fridges are too warm" accepts the
  general answer for a warm fridge, a trial with no bakery fridge accepts
  "No alert is open", a visitor's count of walk-ins accepts the sign-in
  note, and one lead looks for the person's name in the steps rather than
  the first sentence. Every earlier table passes: 3 rows accept this
  round's fuller answers (who covers, a phone number Pilot doesn't have,
  "what does it do"), and 8 assertions in 5 earlier tests follow the new
  answers (the chain discount's real total, the contact form, quiet
  hours' lead, Starter that doesn't fit). The Python tests sign up on
  .example addresses, the contact form is on the authorization matrix's
  list of public doors, and its mail is a must-send kind.
- **A faster suite.** The pages Pilot is asked on moved to
  tests/js/pilot-harness.js, shared by the two Node files, which node
  --test runs side by side; the config is compiled once; a table reuses
  one loaded page per place; the demo's times are moved without parsing
  the file again; Pilot keeps the words it has stemmed. The old file
  runs in about 60 seconds instead of 130.


## 3.51.0 — 2026-11-29

Pilot answers a role change, the account's own facts and the easy
questions it was missing, with the direct answer first. It never calls a
question about someone or something on the account "outside what I can
help with". The proof report, its footer and Pilot name one day for when
watching began, on the business's clock. A month before the first
readings is said on the proof page, a made-up email at sign-up gets a
plain sentence, and the landing page's promise is true for a rotation.
No price, brand, sector or currency has changed, and the agreement's text
is unchanged.

- **A role changed.** "How do I make Theo an operator", "change Priya's
  role to viewer", "make Ade a viewer instead" got "That's outside what I
  can help with" or only the person's role. Any make, change, switch,
  promote or demote of a person to a role now gets the how-to: an owner
  picks the role in the **Role** box beside the person under **People who
  can sign in** on the Team tab and confirms, with the person's role now;
  never your own role, never the last owner. Someone who is on the alert
  list but doesn't sign in (Ade) is said so, with **Add someone**.
- **Never off-topic about the account.** "How do I make Ade…" matched the
  off-topic rule's "how do I make". A question naming a person on the
  account, one of its units or one of its locations is never called
  off-topic: it gets an answer or the honest note.
- **The account's own facts, answered.** How many locations (the count and
  names); the account's time zone and the time on its clock (the
  overview's time_zone, from the rotation, quiet hours or sign-up); "do I
  need to put a card in" (no: the trial takes none, and nothing is charged
  by itself); a longer trial (a referral code typed at sign-up makes it 30
  days, pricing.REFERRAL_TRIAL_DAYS; it can't lengthen a trial already
  running); a 12th fridge ($15 a month past the 10 Growth covers at a
  location, with the account's own counts); the trial's calls left (the
  number the Team tab shows, and that a test call uses one); a real person
  (the support address, or the help page's "How do I get help?"; no phone
  number is said, as none is set); one little coffee shop (Starter, $59
  first); "what happened with the walk-in freezer at Old Mill" (the same
  story as "when did it last go off"); "is any sensor offline" (a live
  count, or the ones offline by name); "will an inspector accept your
  records" (a record, not a certificate, and the inspector decides; then
  the log); Bluetooth sensors (only through a gateway or hub that puts the
  readings online). The sweep: when the plan renews (the next bill's
  date), "which plan are we on", whether anyone has quiet hours (from Who
  gets alerts, which now hands Pilot each person's quiet hours), every
  unit's limit at once, and a unit's limit by name.
- **The direct answer first, as a rule.** A how-many, which-plan,
  yes-or-no or is-there question is answered in its first sentence, and a
  test checks it: "a pub with a beer cellar and 2 fridges, which plan" is
  "Starter: up to 3 units, so 2 fridges plus the cellar fits"; "do
  restaurants with 3 locations get a discount" is "No, the chain discount
  starts at 5 locations"; "can it text my head chef in Spain, +34 …" is
  "Yes: pick Spain (+34) beside the number on the Team tab, or keep the
  +34 as typed", from the phone table; a UK number on a US account is "No,
  not as typed", what it would be saved as in the UK and to pick the
  country; "No alert in October?" is "There were no readings in October:
  monitoring began on Nov 21, 2026"; "which plan has phone calls" is
  Growth and Enterprise; "how many fridges on the cheap plan" is Starter's
  3; "can I cancel any time" is Yes.
- **The account's own scale.** A °C account was told to "press °F" to see
  Celsius. Pilot now names the button the console shows (°F or °C) and
  says when the console already shows the scale asked for.
- **Misses.** "The two closest are first below" is said only when the
  suggestions under it really are close ("The closest is first below"
  for one, "Here are some things I can help with" for none). A word no
  longer counts as near a longer one it starts ("account" and
  "accountant"), so a time-zone question is never offered "Can someone see
  only the bills?"; a clock, a person to reach, Bluetooth and sensors
  online each offer their own answer.
- **One first day.** The proof report's header said "Watched since Nov 21"
  (the business's clock) and its footer "Gaps in data have been written
  down since Nov 22" (UTC); Pilot said Nov 22 too. The footer is now on
  the business's clock, and the overview carries watched_since
  (proofreports.watching_began: the same rule as the report's "Watched
  since"), which Pilot says on the business's clock.
- **The proof month box.** October, before the first readings, was
  stopped only by the browser's own bubble. The page now says "No
  readings before November 2026: pick November 2026 or later" under the
  box (and "That month hasn't started yet" for a month to come); the
  server still refuses both.
- **Sign-up with a made-up email.** A reserved domain showed the
  validator's words. It now says "Please use a real email address you can
  get mail at."; the check itself is unchanged.
- **The landing page.** "Keeps calling until one of them answers" said
  every person is rung; with a rotation only the people on call are. It
  now says it texts the people on call and phones them in turn.
- **The method.** Round 28's table of 263 new phrasings, in five places (a
  visitor on the home page, the demo's owner on the console and on
  /today, a new UK trial on °C and London's clock with no sensors yet on
  the console and on /today), first scored 379 of 1,315 right (421
  confident wrong, most of them a new answer's id that didn't exist yet,
  and every wrong lead counted). It passes now. Rows changed after the
  fixes, each to what the code already did rightly: three visitor rows
  accept the sign-in answer for a unit's reading (status, as since
  3.33.0); a past alert by unit name accepts "week", whose answer for one
  named unit's alert is the same story; two discount leads accept the
  direct answer without a leading Yes or No ("any …" is not a yes-or-no
  question by the tests' own rule); "0412 345 678" on a UK account is a
  Yes, as the phone table reads it there; "is there a setup fee" leads
  "No setup fee". An unseen batch of 109, written after, scored 517 of
  545 (14 confident wrong) once before any further fix; it passes now.
  Every earlier table passes; 12 rows of the earlier tables also accept
  this round's fuller answers (an inspector, a card, a unit's limit, the
  account's clock, a real person, the chain discount), and 6 assertions
  in 4 earlier tests follow the new answers' wording. The Node suite's time limit is now
  300 seconds where pytest runs it (test_pilot.py and rounds 10 and 11):
  this round's two tables add about 20 seconds.


## 3.50.0 — 2026-11-29

A signed-in owner gets the same Pilot answers on the Simple view (/today)
as on the console. Pilot no longer answers a different question with a
confident lead: when a question turns on an idea the answer leaves out
(the most alerts, going bust, a hack, a login for part of the console,
stopping paying, turning a fridge colder), it gives the honest note
instead. The proof of monitoring report says when watching began, in
its header and on the business's own clock. A sign-up outside the US
starts in °C on its own clock. Numbers typed with + are saved and sent
compact. An owner changes a role in place. No price, brand or sector
offered has changed, and the agreement's text is unchanged.

- **The same answers on /today.** The Simple view handed Pilot the
  fridges and the alerts but none of the account: "who's Theo?" got the
  honest note there and Theo's role on the console. /today now reads the
  same account data the console hands Pilot, a moment after it has drawn
  and again every 5 minutes: who can sign in and their role, Who gets
  alerts, the on-call rotation, who a real alert reaches now and the
  bills, by first name only, never a number or an email. Pilot reads both
  pages through one bridge. A test runs every question of round 27 on the
  console and on /today and expects the same answer each time.
- **The key idea a question turns on.** "Which unit has had the most
  alerts" got the open alert; "can our bookkeeper see invoices but nothing
  else" the bills; "what if we just stopped paying you for a couple of
  months" the price list; "what if your company goes bust" how long
  readings are kept; "is my data safe if someone hacks my fridge" "Yes."
  and the privacy blurb. Pilot now looks for the idea a question turns on
  (most, least or ranked alerts; going bust, insolvent or shutting down; a
  hack, an attack or tampering; only, nothing else or read-only; stopping
  or missing a payment; turning a fridge colder; closing the account;
  paying by card; two calls at once; the trial's sensor limit), and an
  answer that doesn't carry it gives way to the honest note, with the
  answers that do carry it offered under it. Each of those now has an
  answer of its own, from the code:
  - the unit with the most alerts in the last 30 days (a tie said as one);
  - going bust: the agreements don't say, and Pilot won't promise what
    they don't; your readings are yours and **Download everything** works
    any time, cancelled or not;
  - a hack: the landing page's separate sensor, read and never
    controlled, with the account's records on our servers, not in the
    fridge; it can't stop an attack, it finds out and tells your team;
  - a bookkeeper: there is no billing-only or partial role; a viewer sees
    everything a viewer sees, the bills included;
  - stopping paying: a late bill never switches alerts off while an
    agreement runs, the trial's 14 days after it ends, and the account
    pause for a closure;
  - turning a fridge colder: no, it never controls a fridge.
- **Partial answers made whole.** A florist (or any trade on the sector
  list) is said to be one of them, with its page. "Proof for my insurer
  for last month" with nothing watched then says there's no data for that
  month and when monitoring began, never "No alert in October". "My
  cook's number is 07700 900456, will that work?" runs the number through
  the server's own steps (phones.py, through Pilot's script tag) and says
  what it would be saved as, or why it's refused in the business's
  country and which country to pick. The test call is "tick the box “and
  ring the first person” next to Send a test alert", in Pilot and on the
  help page. The trial's end says the 14 days of alerts after it, as the
  code does, and "what will it cost per month after the trial" leads with
  the prices. A pub's beer cellar, a wine room or a flower cooler needs a
  limit of its own, and how to set one. "Which plan for a bakery with 4
  fridges" applies the rule to the 4 (Growth). "Can two people get the
  call at the same time": texts go to everyone at once, calls one at a
  time in order. "If I miss the text, who else gets it" names who, from
  the live preview and the rotation.
- **Misses answered.** The price after the 14 free days (and "hw much 4 3
  fridges in 1 shop"); "can it turn my fridge colder by itself"; which
  country the data is in, in more words; who Theo is on /today; a unit's
  coldest or warmest this week, from a new overview figure (each unit's
  lowest and highest reading of the last 7 days, worked out again only
  when a reading comes or 10 minutes pass); what happens if a fridge is
  still warm in an hour (one alert, the calls, Food at risk past 2 hours,
  how it closes); closing the account for good (Cancel my plan, then
  Delete everything); pharmacies for a signed-in owner; paying by card
  (what this server's bills say: bank transfer first, a card link where
  one is set); what to do first; whether the cheap plan is any good (an
  honest Starter summary); a 6th sensor on the trial (no: 5, and how to
  get more). Off-topic questions (the weather, a joke) get "That's outside
  what I can help with", with no "the two closest" and the page's usual
  first questions under it.
- **The proof report's header.** It said "November 2026 · Nov 1 to Nov 29"
  and "100% online" for a business watched from Nov 22, which was only in
  the small print, and "Nov 29" beside "Made Nov 28, 9:52 PM CST". A new
  report counts its month midnight to midnight on the business's clock,
  writes its days on that clock, says "Watched since Nov 22" in the header
  and under Time online, and says in How it was measured that the time
  online is worked out over the time each sensor was watched. The verify
  page shows "Watched since" too. A report made before keeps its UTC days
  and verifies as before: the seal covers each report's own stored body.
- **Country-aware defaults.** A UK sign-up (London's clock, a UK mobile)
  opened in °F with the rotation's clock suggesting New York. Sign-up now
  sends the browser's clock; outside the US, by the country picked or
  that clock, the business starts in °C and keeps that clock as its own
  (the tenant record's new time_zone, after rotations and quiet hours), so
  the console's rotation and quiet hours start on it. A US sign-up is
  unchanged.
- **Phone numbers.** "+44 (0) 7700 900123" drops the "(0)", and so does a
  0 typed after a code whose country dials one at home. A new number typed
  with + is saved compact, +447700900123, and shown spaced. Every text and
  call is handed to the phone company compact, however the number was
  saved, and a reply is matched on the compact form, so "+1 312 555 0142"
  saved earlier still matches a reply from +13125550142.
- **A role changed in place.** On the Team tab an owner picks viewer,
  operator or owner in the **Role** box beside a person, asked first; it
  is written in Who did what, and the server never lets the business's
  last owner be made something else. Pilot says so.
- **Small things.** Sign-up's "Alerting never stops for money" now reads
  "A late bill never switches alerts off while your agreement runs", true
  in every case. "Your message is waiting in the box…" is no longer shown
  to a visitor under a question Pilot can't answer (key settings still say
  it). Rename: Enter saves (and Escape closes) every editor on a unit's
  card, the box holds the unit's own name, and a location written in
  front ("Old Mill / ") is kept and said so. The History panel's title is
  the unit's name, with its sensor code under it.
- **The method.** Round 27's table of 263 new phrasings, in four places (a
  visitor, the demo's paying owner on the console, the same owner on
  /today with the same account data, and a business on the trial), first
  scored 498 of 1,052 right (255 confident wrong, every wrong Yes or No
  lead counted); 256 of the 263 got the same answer on /today as on the
  console. It passes now; two rows were changed after the fixes: one's
  "No" lead was dropped (the tests' own rule reads "if I stopped paying
  would you cut us off" as no yes-or-no question, so a "No" there counts
  as wrong), and one accepts the trial's correct alarm answer for a unit
  in range. An unseen batch of 113, written after, scored 410 of 452 (14
  confident wrong) once before any further fix; it passes now. Every
  earlier table passes; 16 rows of the earlier tables also accept this
  round's fuller answers (a unit's week, the trial's sensors, closing the
  account, turning a fridge colder), and 5 tests' wording follows the new
  answers.


## 3.49.0 — 2026-11-29

Phone numbers are written down the way they will be texted, a unit can be
renamed, and a move down at renewal is asked for on the Money tab. Pilot
says no to a share of the savings, says what the privacy statement says
about where data is stored, knows the business's own name and the people
on the account, gives last night's warmest from the readings, and answers
what stops alerts, the roles, a new password and downloading everything,
each as the code has it. No price, brand or sector offered has changed.

- **Phone numbers as they will be texted.** "07700 900123" was accepted at
  sign-up and on Who gets alerts, saved as typed and handed on unchanged.
  Now sign-up and Add who gets alerts have a country beside the number
  (starting on the browser's time zone at sign-up and on the business's own
  country in the console), a number with no + is read in it and saved as
  +447700900123, and the line under the box says "We'll text +44 7700
  900123" before anything is saved, with the test text to press after. A
  number that can't be made whole is refused with a sentence saying why.
  One typed with + (every number saved before) is kept exactly as typed.
  Numbers saved before with no country code are written with one at start
  when they read as a whole number in the business's own country (in Who
  did what); any other is named on the roster and in its warnings until
  someone presses Change number. Change number, Add me, the weekly text,
  another business's sign-up number and a provisioned account's number go
  through the same check. No new dependency (phones.py).
- **Rename a unit.** A **Rename** button on each unit's card changes only
  its name: the same sensor, key, readings, alerts and limits. It is
  written in Who did what with the old name and the new, an operator or an
  owner can do it, and a name a device reports no longer replaces one a
  person chose.
- **Move down at renewal.** On Growth or Enterprise, **What you pay** has
  **Ask to move to Starter at renewal** (and Growth from Enterprise). The
  request is recorded, written in Who did what, sent to the operator's
  inbox when one is set, and shown as pending with the renewal date and
  whether the business fits the smaller plan now; it can be withdrawn.
  Nothing about the plan or the price changes when it is asked.
- **One name for the plan.** The Money tab said "Restaurants & Cafés"
  where About and Pilot said Growth: the first is the rate a restaurant's
  units are priced at, the second the plan. The card now says "Your plan:
  Growth" first, and each line is "Restaurants & Cafés rate".
- **The trial beside the promise.** Sign-up's "Alerting never stops for
  money" now says that a free trial is not a bill: one that ends without a
  plan is watched for 14 more days, then alerts stop until a plan is
  chosen. Pilot says the same. The agreement's own promise is about bills
  while an agreement runs, which the code keeps, so its text is unchanged.
- **Setup's restaurant shortcut** no longer claims "official local health
  department audit sheets": it puts the readings and every excursion on
  one sheet to show an inspector, a record, not a certificate.
- **The landing page's October attack** is kept with its OCCRP link, which
  a search confirms (the report, 13 October 2026, on supermarket freezers
  driven warm through internet-facing controllers at about 300 of one
  group's stores in France). "Overnight" is taken out: nothing found says
  when in the day it happened.
- **The robot's handle** no longer sits on the "Texts are off" notices
  line at 375 and 320px: the line is on Pilot's avoid list.
- **Pilot: confident wrong answers put right.** "Do you take a percentage
  of the food you save me" got the food kept estimate; it now starts "No:
  a flat price, never a share of what the monitoring saved", with the plan
  prices and that the estimate is charged on nothing. "Is my data kept in
  Europe" got how long readings are kept; it now says the privacy
  statement names no country ("on our servers and our sub-processors'
  servers", and to say before signing up if it must stay in one), so
  Pilot can't say it's in Europe, with the link. "What's the registered
  company name on our account" got the maker; it now says the business's
  own name from the account, that Pilot has no registration details for
  it, and that support changes it (there is no box in the console). "Why
  did Priya keep the food" got the open alert; it now tells Priya's closed
  alert, with what she wrote on it, and that Pilot has nothing beyond it.
- **Pilot: partial answers made whole.** "Anything cheaper than Starter":
  Starter is the cheapest plan, with its price and the free trial. "Which
  sensor brands work" no longer starts "Most likely, yes". "Who gets
  texted if nobody answers" names who is texted now, who is rung in order
  and who takes over next, from the console's live preview. "How much once
  the trial ends" gives the plans' prices. "Who's allowed to change fridge
  limits": an operator or an owner. "Switch monthly to yearly later":
  **Switch to yearly at renewal** under Your agreement. The test call says
  "tick **and ring the first person** beside **Send a test alert**".
  Nobody signed in, on any page, is told to start the free trial: a public
  page now knows the session too.
- **Pilot answers the misses, from the code:** a person on the account by
  first name (their role, whether they're on Who gets alerts and their
  turn in the rotation); last night's warmest or coldest, from each unit's
  readings between 10 PM and 6 AM on the business's clock (a new overview
  figure); Download everything; changing a password (typos too); closed
  for weeks or months (the account pause, "Yes"); "is the bakery food OK"
  (the real time above its limit and the rule of thumb, never a verdict);
  what happens if a bill is late or the trial ends; cooks with no
  smartphones; what to do first; no sensor yet; London and Dublin; the
  roles; pharmacies; and where a miss's two suggestions come from (what
  the question is plainly about, never a shared little word such as
  "off" or "closed").
- **Two Pilot tests no longer fail between 00:00 and 01:00 UTC.** The
  3.45.0 and 3.46.0 "put right, on the real demo account" tests run on a
  pinned clock in both the test and Pilot, so "today" is the same day
  whenever they run. What they check is unchanged.
- **The method.** Round 26's table of 274 new phrasings, in four places
  (a visitor, the demo's paying owner, a business on the trial, and
  someone signed in on a page with none of their data), first scored 549
  of 1,096 right (238 confident wrong, every wrong Yes or No lead
  counted). 30 of its rows had asked for a bare "Yes." or "No." where the
  existing answer already said it in other words ("No setup fee", "We
  don't sell sensors", and one where "Not for signing in" was the true
  answer), and one ("how do I add a UK mobile") left out the country
  answer; with those 31 rows put right before any fix, the honest before
  score is 609 of 1,096 (178 confident wrong). It passes now; three
  rows were changed after the fixes (the business's name is answered to a
  visitor too, honestly, and two rows' leads follow the house rule that a
  Yes or No leads only a question that starts as one). An unseen batch of
  102, written after, scored 348 of 408 (12 confident wrong) once before
  any further fix (six of its rows were added first, unscored, because
  the batch was short of 100); it passes now. Every earlier table passes; 30 rows of
  the earlier tables now also accept this round's answers (last night's
  readings, the cheapest plan, the roles, a person, downloading
  everything, a new password).

## 3.48.0 — 2026-11-29

Every "Yes" or "No" at the start of a Pilot answer now follows what was
asked, proof of monitoring for an insurer has its own answer, and Pilot
says who closed an alert and why. It answers what Kryozyn does, the
sensors you pay for, renaming a unit, changing plan, a chef with no
smartphone and working outside the US, each as the code has it. A
shorter sign-up picker, a 320px pack address that fits, quiet hours on
the business's clock, a toast that never blocks a button, the robot kept
off cards, and the Money tab's add-ons folded away. No price, plan,
brand or sector offered has changed.

- **Pilot: the lead follows the question.** "Is my data sold to anyone"
  got "Yes. ... Nothing is sold". The privacy answer now starts "No." to
  sold, sell, share, a third party, adverts or training, "Yes." to safe,
  secure, private or protected, and nothing otherwise. Every answer that
  wrote a leading Yes or No was checked the same way: "do I need a sensor
  to try it", "do my staff need training", "do I need a computer", "do I
  need a separate account for each site", "is the alert wait fixed", "do
  I have to pay yearly", "is it Fahrenheit only" and "is it only for
  restaurants" each start "No"; "does Starter include phone calls" and
  "is it texts only" say what Starter and the other plans do.
- **Pilot: proof of monitoring.** "How do I give the insurance company
  proof we monitor 24/7" got the food-loss insurance pack. Prove, proof
  or evidence that the units are watched (24/7, around the clock, all the
  time, monitored), or the report by name, is checked before anything
  about insurance: **Proof** tab, **Proof of monitoring**, pick the
  location and month, **Make the report**, then share its link and code.
- **Pilot: who closed it and why.** "Who closed it and why" and "who shut
  the bakery alert and what reason did they give" tell the latest closed
  alert's story (or the named unit's): who closed it, by first name, and
  the reason given, or that none was written. The week's list says who
  closed each alert and the reason ("closed by hand ..., by Morgan
  (“Called for a repair”)"). A unit with its last problem ("when did the
  Old Mill freezer last have a problem") is the story of its latest alert.
- **Pilot: roles without opening the Team tab.** "Is Theo allowed to
  acknowledge alerts" only knew Theo's role once the Team card had loaded;
  the console's bridge never handed the list over. Now it does (first
  names and roles only), and fetches it once when Pilot is asked first.
  "Is Priya an owner?" says "No: Priya is an operator."; a name nobody
  signs in with is said so.
- **Pilot answers the rest of the review:** limits, caps or a maximum on
  texts (the daily text ceiling, never a unit's temperature limit); a
  registered company (who makes it, that Pilot has no registration detail
  to give, and the agreements page and the support address); the phone
  call on the trial (one answer: the trial has 5 alert calls, and **Send a
  test alert** with **and ring the first person** rings one now; Starter
  sends texts only; Growth and Enterprise have calls); what Kryozyn does
  (the home page's four steps); how many sensors you pay for (from the
  bill: "Growth, 3 locations (20 sensors), $447 a month"); renaming a unit
  (there is no rename: add it again with the new name and remove the old
  one, whose readings go with it); a cheaper plan (a trial or Starter
  changes plan on the Money tab; a move down is not a button and goes to
  support); a chef with no smartphone (any mobile that gets texts); the
  UK and other countries (any number with its country code, °C, your own
  limits, prices in US dollars); the warmest or coldest overnight (the log
  and History, and a unit with no alert said so); what an alert cost (what
  your team wrote down); the average time to answer; "mute Priya
  tonight"; the cheapest plan with phone calls; and whether anything can
  promise to catch every failure (no, and what the agreement does promise,
  with its uptime figure read from legal.py).
- **Sign-up picker.** "Clinic (doctor, dentist, vet or vacc..." was cut
  off at 375 and 320px. The choices are "Restaurant or café", "Shop or
  grocery", "Pharmacy", "Clinic or vet" and "Other / not listed", and the
  detail is a hint under the picker that follows the choice. The keys and
  sectors are the same.
- **320px:** the pack address box no longer runs past its card: a row is
  never wider than its form, and no box in a row wider than the row.
- **Quiet hours** start on the business's own time zone (the one the
  console's times use), not the browser's: a browser set to UTC offered
  UTC to a business in Central time. A rotation's form too.
- **The "Added you" toast** no longer covers the button under it on a
  phone: it weighs every button, not only beside a sensor key, goes in
  half the time where nowhere is free, and a tap goes through it.
- **The AI key note** reads "The account holder adds the AI helper key";
  the full note keeps the AI companies' own rule that a key holder be 18
  or over. Nothing in Kryozyn checks an age, and nothing does now.
- **The robot** keeps off the demo's cards, /today's cards and the
  console's tiles at 375 and 320px, and steps aside to its handle at the
  screen's edge where no corner is free.
- **Money tab:** What you pay, then Bills; the agreement's add-ons are
  folded under "Add-ons", and Bring a friend comes last. No price has
  changed.
- **The method, as before.** Round 25's table of 268 new phrasings, in the
  four places Pilot is asked, scored 592 of 1,072 right (131 confident
  wrong, every wrong Yes or No lead counted) before anything was changed;
  it passes now. An unseen batch of 102, written after, scored 316 of 408
  (22 confident wrong) once before any further fix; it passes now. Every
  earlier table passes; five rows of the earlier tables now accept the
  answers this round adds (a country, a rename, a change of plan).

## 3.47.0 — 2026-11-28

Every Pilot answer now says what a question must ask for it to fit, and
that is checked last, after the pick: a loose word match gives way to the
next answer that fits, or to the honest note. Pilot answers a unit's limit
and wait, the past, who can answer by role, what the alert text says and
how many texts go out. /today after Close anyway says it's closed and when
a new alert texts, once; plain words in Who did what; one count of the
kinds of business. No price, plan, brand or sector offered has changed.

- **Pilot: every answer has a fit.** Each review found about four new
  confident wrong answers of one kind: "which of our three sites has the
  most trouble" got "Yes... press Add site", "which fridge was the warmest
  overnight" the warmest now, "how warm can the walk-in get before you
  text me" its reading now, "how long do you hang on to the temperature
  records" how to print the log. Every answer (all 99) now has a fit: the
  cue the question must carry for it (adding a site needs add, open,
  another or new and a site word; the status now needs no past period and
  no limit asked about; the inspector's log needs print, log, inspector,
  show or download; how long records are kept needs how long and keep,
  store or hang on to; the pitch for a trade needs a visitor or "will it
  work for"). A pick that doesn't fit gives way to the next candidate
  that does (a past period to History, a limit to the unit's limit, the
  other phrases the question fits, the answers its words surely point
  at), else the honest note. A test fails when an answer has no fit.
- **"Yes." or "No." only to a yes-or-no question.** "How do I add a
  second location" and "what if nobody answers at 3am" started "Yes.";
  an answer to a question that doesn't start with can, does, is, will and
  the like starts with what it says. A greeting, a sorry or a please
  around a question no longer hides it.
- **Pilot: the limit and the wait.** "How warm can the walk-in get before
  you text me" is the unit's own limit and wait, in the words the console
  uses when a unit is added: "we alert if it stays over 41°F for 20
  minutes, or at once if it reaches 56°F, so a door opened for a minute
  wakes nobody", with Change limit and Alert wait.
- **Pilot: the past is History.** A reading overnight, last night, at
  3am or yesterday ("which fridge was the warmest overnight", "what was
  the walk-in freezer at 6am") is the inspector's log and the unit's
  History button, never the status now.
- **Pilot answers the reviewer's misses:** who did you notify, alert,
  tell, text, message or ping; who closed the bakery alert and why, what
  we did with the food, what we lost in the bakery incident (that alert's
  own story); "can Theo answer alerts" (from the people who can sign in,
  by role: a viewer can't press I'm on it, and anyone texted can reply 1);
  "turn the walk-in down to 36 please"; adding someone to the call list;
  a food truck or a coffee cart (yes, with Wi-Fi or a hotspot that stays
  on); what the alert text says (as the alert code writes it, in one text
  of 160 characters); whether texts are capped (100 a day for a business,
  15 on the trial, read from the server; one text a person an alert); a
  registered company or a side project; the worst of our three sites.
  A question nothing fits on an owner's own page is never offered "Will it
  work for my café?".
- **Checked against 363 new questions** (263 written and scored first,
  then 100 unseen), as a visitor, an owner on /today, a business on the
  trial and the demo's console with the bakery alert closed by hand.
  Before: 526 of 1,052 right, 247 of them confident wrong answers; the
  unseen 100, scored once before any further fix, 333 of 400 right, 42
  confident wrong. After: all of them, and every earlier table still.
- **/today after Close anyway.** "Closed by hand… We'll alert again"
  above "Keep the food cold until it is back in range. It closes by itself
  once it is cold" said it twice, and as if the alert were still open.
  Now: "It's closed (Morgan closed it by hand at 3:35 PM), and it reads
  45.9°F. If it's still over 41°F at 3:55 PM, a new alert texts the list;
  keep the food cold until then", with the unit's own limit and time, and
  no job below for the unit the headline already shows.
- **Plain words.** Who did what said "INC-2-PCST: food thrown away"; it
  says "The alert on Commissary / Prep fridge, bakery: food thrown away".
  Pilot's trial count said "4 mores can be added": "4 more". The signup
  page's kind of business says "Choose one" (it was cut off at 375px).
- **One count of kinds of business.** /for says 19; Pilot's knowledge pack
  said "12 industries in all". The pack now reads the count from the
  server, from the same pages /for counts.
- **A 320px console.** The pack address's Save sat 3px past the card; the
  address box takes the full width under 360px. The Slack address's
  example is shorter. The robot keeps off the demo's fridge cards and the
  header on /for. "Readings logged" no longer repeats "32 out of range"
  from "Readings in range" beside it.
- Display only where it touches records: stored times stay UTC, and sealed
  reports old and new still check as genuine.


## 3.46.0 — 2026-11-28

Pilot tells an alert that is over as it happened, who it reached and
when in the day it came, and answers more of what owners ask; the alert
card behind "Closed. What about the food?" says it is closed, and "Said
it's fixed" goes in Who did what once per alert; a 320px console with
nothing squeezed; one password rule; plainer words in the insurance pack
and around OmniArmor; the food kept said as the estimate it is. No price,
plan, brand or sector offered has changed.

- **Pilot: an alert that is over.** "How long did it take us to respond
  to the bakery alert" and "was the old mill freezer alert our fault" got
  "No alert is open… check the door". How long, how fast, whose fault,
  why, what caused it and how it closed are about an alert that is over:
  that alert's own story, from its record (when it opened, the worst
  reading, who answered and how quickly, how and by whom it closed, what
  happened to the food, and what was written on it). Asked whose fault it
  was, Pilot says it can't say: the record shows what happened, not the
  cause. A question about a unit with no word for now ("now", "still",
  "is") answers from its alert of the last 7 days.
- **Pilot: who an alert reached.** "Which of my staff got notified about
  the bakery problem" got the pitch for bakeries. Which staff, people or
  team were told, "did Priya get the text", "who received the bakery
  alert", "how many people were texted" and "was anyone notified today"
  are answered from the alerts' own texts, by first name. A person asked
  about is said yes or no, with who it went to, the rotation, and the
  alert that did reach them.
- **Pilot: an owner's own bakery, café or bar** is never the pitch for the
  trade: signed in, a question about your units, alerts or people gets
  their answer. A visitor asking about the trade still gets it.
- **Pilot: this morning, this afternoon, this evening** are on the
  business's clock: "this morning" listed a 1:11 PM alert. Now "Nothing
  this morning; one this afternoon at 1:11 PM CST", with that alert.
- **Pilot: why no text.** "Why didn't I get a text when I pressed Send a
  test" got how to press it. With texts off on this server, that is why
  (for an alert's text too); with them on, what to check: the result under
  the button, being on the list, the number, the phone, how often.
- **Pilot answers more:** WhatsApp, Telegram, Signal or Messenger (no:
  texts and calls, and Slack, Teams, PagerDuty or a web address under How
  we reach you); whether the company is real (a product of MTRX Horizyn,
  the agreements, /verify); the sensors in use out of what the account and
  plan allow; the location with the most alerts in 30 days (a count, not a
  verdict); "set the walk-in to 38" (the thermostat is the unit's own;
  Change limit to be alerted above 38°); a food named ("is the custard
  safe": Kryozyn can't judge food, your food safety rules decide, and how
  long the unit was over its limit).
- **Checked against 294 new questions** (212 written and scored first,
  then 82 unseen), as a visitor, an owner on /today, a business on the
  trial and the demo's console with the bakery alert closed by hand. Before:
  378 of 848 right, 238 of them confident wrong answers; the unseen 82,
  scored once before any fix, 285 of 328 right, 24 confident wrong. After:
  all of them, and every earlier table still.
- **/today after Close anyway.** Behind "Closed. What about the food?" the
  alert card still said "Being dealt with… press It's fixed again: Close
  anyway is there". The card is drawn closed from the server's answer
  before the sheet opens, and the page looks again.
- **"Said it's fixed" once per alert.** Pressing It's fixed on a unit still
  out of range, then "OK, keep watching it", wrote a new line in Who did
  what each time. The alert keeps the first time somebody said so, and
  Who did what says it once; the close is recorded as before.
- **A 320px console.** The Slack or Teams address box takes the full width
  under 360px (it was 69px); the insurance-pack rows on Proof and the
  location rows on Setup put their buttons under the name. Shorter
  placeholders: "e.g. 12 High St", "e.g. Main St", "First password, 10+",
  "New password, 10+". The robot keeps off the pricing page's headline.
- **One password rule.** The server takes 10 characters or more everywhere
  (sign-up, a new person, a change, a reset); the change-password box said
  12 and asked for 12. It now says and asks for 10, as everywhere else.
- **Plain words.** The insurance pack's "Prior incidents on this asset" is
  "Earlier alerts on this unit". OmniArmor, on the Advanced tab and its
  card, is "our food-safety checklist app"; the connection is unchanged.
- **The food kept, as an estimate.** "About $4,000, 8.9× the subscription"
  beside one kept alert read as inflated. The Money tab, /today and Pilot
  label it an estimate and say what it is made of ("1 alert × $4,000, what
  a typical walk-in freezer holds"), and that it is not a count of your
  own stock; the multiple of the bill is no longer shown. The figures per
  kind of unit are the server's own (food_value.py); the ROI rows now say
  which kind each is.
- Display only where it touches records: stored times stay UTC, and sealed
  reports old and new still check as genuine.


## 3.45.0 — 2026-11-28

Pilot knows earlier today from now, a weekday's readings from its
alerts, a sensor's scale from Canada and a month from a week, and
answers more of the questions people ask; every alert time on the
console and /today is on the business's clock, as the pack and the
proof report say it; a 320px phone reads cleanly; plainer words in the
bridge, the audit trail, the crew card and the activity panel. No price,
plan, brand or sector offered has changed.

- **Pilot: earlier today is the past.** "Did anyone answer the alert
  from this afternoon" got "No alert is open". This afternoon, this
  evening, this morning, earlier today and today's are the day's alerts,
  with how each was answered, whenever the question is about something
  that happened.
- **Pilot: a weekday's readings.** "Can I see last tuesday's
  temperatures for the salad fridge" got "No alert on Tuesday". A
  weekday's own readings, "last <weekday>" and the weekend are the
  inspector's log and that unit's History button, named.
- **Pilot: a sensor's scale is not Canada.** "My sensor reports in
  celsius, is that a problem" got the answer about Canada. Celsius is
  fine when the reading says so (`temperature_celsius`, a unit beside
  it, °C, or `temp_c`); a reading that doesn't say is held on its card,
  never guessed. Canada is answered for Canada only. An earlier
  question, "does it show celsius", now gets this closer answer too.
- **Pilot: a month is the month.** "How many alerts this month" was
  answered with the last 7 days. This month, last month, a month named
  and the last 30 days are listed from the page's own alerts, with the
  proof of monitoring report for a whole month on one page.
- **Pilot answers more:** a door a cook opens; one unit's reading by
  its own name ("what temp is the dessert display at": its reading and
  limit; a name nobody has is said so, and no unit named gets no
  answer from the data); a key put in with nothing showing; what a
  fridge or freezer should be set to (the limits it starts on, and that
  its thermostat is set on the unit); whether a fridge can be hacked
  (it only reads; one key per sensor; sealed readings); who an alert
  reached, by first name from its own texts; what "Closed by hand"
  means; the texts-off banner (the server's text service, not the plan);
  a sous chef getting the alerts too; a look around without an account.
  A question about cooking or holding temperatures, opening a door or
  opening hours gets the honest note.
- **Pilot: misses fit the person.** A visitor is never offered "Which
  fridges need me?": the demo, the prices and how it works instead.
  "Which fridge is the problem" with nothing wrong is one line, and with
  one wrong, that one and "the other 19 are within their limits".
- **Checked against 307 new questions** (225 written and scored first,
  then 82 unseen), as a visitor, an owner on /today, a business on the
  trial and the demo's console, in the JavaScript tests. Before: 510 of
  900 right, 135 of them confident wrong answers; the unseen 82, scored
  once before any fix, 293 of 328 right, 17 confident wrong. After: all
  of them, and every earlier table still.
- **One clock everywhere.** The console and /today said an alert's time
  on the browser's clock ("6:55 PM") while the pack and the proof report
  said it on the business's ("12:55 PM CST"). The overview now carries
  the business's clock, found as the proof report finds it (its on-call
  rotation, else somebody's quiet hours), and every alert, reading and
  activity time on both pages is said on it, labelled. With none, the
  reader's own clock, as before. Display only: stored times stay UTC,
  and sealed reports old and new still check as genuine.
- **A 320px phone.** /today's fridge rows no longer keep 60px for the
  robot (every name wrapped to six lines). The fleet search says
  "Search fridges…" (its label is unchanged). The add form's "Kind of
  business" lists names only, with the price in a line under it, the
  same price as before. The summary tiles put their few words under the
  figure at 360px and under ("32 / out / of / range" read down a tile).
  /for and each industry page have a 16px gutter, not 50px. The robot
  keeps off the Getting started ticks and every I'm on it and It's
  fixed button.
- **Plain words.** The bridge's responses lose "byod_architecture" and
  say "the person on call was alerted", and say a watched or paused
  reading as what it is. The audit trail names each line ("Food note
  added", "Alert answered", "Waiting device added") instead of reading
  its code aloud. The crew card says it is the staff records, a separate
  list from Who gets alerts and People who can sign in, where it said
  "Nobody on the books yet" beside three people. Recent activity on a
  fresh visit says what it is for, not "Session opened.".


## 3.44.0 — 2026-11-28

Pilot answers from your data only when the question is plainly about
it; after Close anyway the alert still asks what was thrown away;
It's fixed stays on /today; a unit said beside the reading is read; a
sensor already set up is never "not set up yet"; Recent activity looks
like the rest of the console; a rotation's turns in its own clock. No
price, plan, brand or sector offered has changed.

- **Pilot: precision first.** For four reviews each new batch of
  questions found five to seven new confident wrong answers, so an
  answer from the business's own data (units now, a reading, the week,
  the warmest, a place, the alert, the food, who is on call) is now
  given only when the question is plainly about it. A what-if ("if the
  freezer packs in at 3am will you ring me", "if the freezer dies on a
  sunday night who finds out") gets how the alerts work at night, on a
  Sunday or a holiday: the text, the rotation, quiet hours, the call.
  A time of day ("3am", "2:30", "at 2 this morning") is never read as a
  temperature. A change asked for ("I keep getting woken at 2am, can
  someone else cover nights") gets how to change it, never the status.
  Several questions at once, or a place it can't pin down, get the
  honest note with two suggestions.
- **Pilot: a place is that place, by its own words.** The demo's sites
  are "Juniper Harbourside", "Juniper Old Mill" and "Juniper
  Commissary", and "the Harbourside walk-in freezer" named none of them,
  so it got the Old Mill freezer or every site. A site is now named by
  the words no other site has ("Harbourside", "the mill"); "the Juniper
  walk-in" asks which location instead of answering with all three.
  "Earlier this week" is the 7-day list, not today alone.
- **Pilot answers more:** a test alert ("send me a test text"), where
  yesterday's temperatures are (the inspector's log and a unit's
  History), hooking up a sensor, the trial's count and its end, refunds
  (none for time already paid, as checkout says), special thermometers,
  someone else getting the alerts too, and whether a manager can see
  only her site (not for signing in; for the alerts, yes, through the
  API). The food in a unit over its limit with no alert yet says so;
  an alert closed by hand while still out of range says so; a fridge
  below freezing is never "fine". "Canceling", in US spelling.
- **Checked against 342 new questions** (262 written and scored first,
  then 80 unseen), as a visitor, an owner on /today, a business on the
  trial, and the demo's console with its rotation, in the JavaScript
  tests; the demo's console is now the real demo account as the server
  makes it. Before: 692 of 1,048 right, 247 of them confident wrong
  answers; the unseen 80, scored once before any fix, 299 of 320 right,
  8 confident wrong. After: all of them, and every earlier table still;
  two earlier answers about a time of day ("why did I get a text at
  3am") may now be the honest note, and two get the new, closer answer.
- **The alert card after Close anyway.** The reason given for closing
  ("Called for a repair") was quoted as what was thrown away, and "Add
  what was thrown away" hid. The reason is its own "Why it was closed"
  line, on the console's card and on /today, and the button stays until
  a note of what went is added. The pack's "No note of what was thrown
  away yet" shows only when food was thrown away.
- **It's fixed stays on /today** while the alert is open: once its
  dialog was dismissed there was no way back to Close anyway there.
- **A unit in its own field.** `{"temperature": 37.8, "unit": "F"}` was
  held as "unit not stated". A unit, units, scale, temp_unit or
  temperature_unit field beside the reading saying C, F, °C, °F,
  celsius or fahrenheit is read; anything else is still never guessed.
- **A sensor already set up** whose reading came without a unit went
  back under Devices knocking as "not set up yet". The reading is held,
  and the unit's own card says to say the unit in the sensor's settings.
- **Recent activity** is plain timestamped rows in the console's own
  type, with no "> " and no monospace; the header's button says "Recent
  activity", as the panel does, and Pilot keeps off its title.
- **A rotation's turns in its own clock.** The Team tab said "hands over
  at 8:00 AM Central" and listed each turn at "2:00 PM" in the browser's
  clock; every time on the card is now the rotation's, labelled.
- **The console's search box** says "Search…", which fits a 320px phone
  (its label still says "Search the console").


## 3.43.0 — 2026-11-28

Pilot tells the past from the present, a change from a status, and the
night from a phone call; the proof report and the insurance pack say how
an alert really closed; the Team tab and Pilot agree on who is alerted;
plainer words. No price, plan, brand or sector offered has changed.

- **Pilot: the past is the 7-day history.** "Was the Old Mill freezer
  alert on Wednesday handled?" and "Who answered the Wednesday alert?"
  got "No alert is open" and today's alert. A day, "yesterday", "last
  night", "this week" or "was it handled" now lists those alerts only,
  for the unit, the place and the day asked about, with how each closed
  and what happened to the food; a visitor gets the honest note. Pilot
  still names nobody: who answered is on the alert.
- **Pilot: a change is the button that makes it.** "Change the walk-in
  freezer alarm to 5 degrees" got "No alert is open… check the door"; it
  now gets **Change limit**, for the units that fit. "We're defrosting
  the ice-cream freezer, stop it alarming" says honestly that there is no
  pause for one unit, that a freezer's own defrost cycle is learned and
  not texted about, a longer **Alert wait** for a short clean, and **I'm
  on it** for a unit switched off on purpose.
- **Pilot: a unit or a place named is that one.** "Warmest the
  Harbourside walk-in got this week?" gave the bakery fridge. A place
  named keeps every answer to its units; a name nobody here has ("the
  sushi fridge", "the Downtown site") is said so, never answered with
  another unit's numbers.
- **Pilot: the night is quiet hours.** "My phone keeps buzzing at night"
  and "different person woken on weekends" got "Yes, on plans with
  calls"; they get quiet hours, the rotation and Mute. The calls answer
  is for questions about calls or phoning.
- **Pilot answers more:** adding someone to the alerts ("add my sous chef
  Marco to alerts"), why no call came (only on plans with calls, after
  the text goes unanswered, and never from a server with calls off), a
  reading not showing, being charged after 14 days, "6 pizza places",
  the internet dying at night, staff with no training, and email alerts
  (a copy to the business's own address; the list takes mobile numbers).
- **Checked against 235 new questions** (175 written and scored first,
  then 60 unseen), as a visitor, an owner, a business on the trial and
  the demo's console, in the JavaScript tests. Before: 289 of 700 and 176
  of 240 right; after: all of them, and the 591 earlier ones still.
- **The proof report says how an alert closed.** "Back to normal" only
  when it was; an alert closed by hand while still out of range says
  "closed by hand while still out of range at 46.4°F". New reports carry
  how each alert closed, inside their seal; a report made before says
  "closed", and its seal still checks at /verify.
- **The insurance pack:** "What went" is only the note added with "Add
  what was thrown away"; the reason given for closing is its own "Why it
  was closed" line. A demo phone call's row says "pretend call, demo, no
  call placed", not "pretend text".
- **One story on who is alerted.** With a rotation, Pilot says whoever is
  on call in it is texted, not "everyone on the list". The Team tab's
  badge says "3 people · Morgan on call now", from the same live preview
  as "A real alert right now".
- **The Money tab says what the contract does:** billed monthly, the
  price rising 5% each year after the first, a new term starting by
  itself, and cancelling any time with nothing more billed and no fee for
  leaving early, as Pilot's "No lock-in" says.
- **Plainer words.** "AI helper key (optional)" on Setup, without naming a
  provider; "Make a checkable summary" and "Check code for the whole
  record" on the Proof tab, not attestation and digest; the activity log
  is "Recent activity". US spelling: "Vapor", "recognize",
  "authorization", "Programs", "Canceling", "Unrecognized".
- **Polish.** The Team tab's mobile number field is never cut off at
  320px; the industry pages have Pricing and Sign in on every screen;
  /today's robot keeps off the "Texts are not switched on" note; a
  sensor key's reading with no serial number on /api/v1/bridge/any is
  that sensor's, and the business key with no serial gets a plain
  message saying which key to use.


## 3.42.0 — 2026-11-28

Pilot says "I don't have a built-in answer" rather than guess, and
answers more of what visitors and owners ask; the proof report, the
insurance pack, the demo and the console agree on who is alerted and
when things happened; plainer US English. No price, plan, brand or
sector offered has changed.

- **Pilot misses honestly instead of guessing.** With no AI key, a
  question is answered only when its words clearly ask for that answer;
  otherwise Pilot says it has no built-in answer and offers the two
  closest. Put right: "I have a food truck, is that ok?" (the food rule,
  now the café answer), "How do I stop getting texts at 3am?" ("Yes, on
  plans with calls", now quiet hours, the rotation and Mute), "Who gets
  the alerts right now?" (the fridge list, now who is texted), "I threw
  the food away, how do I record that?" (the rule of thumb, now the
  alert's Food kept / Thrown away buttons) and "Which sensor should I
  get for a walk-in freezer?" (the alert steps, now what to buy). "Right
  now", "3am" and "food … ok" alone no longer pick an answer, nor does
  "ok" typed on its own, and questions about calling us, a person or an
  integration get the honest note.
- **Pilot answers more.** A setup fee or hidden fees, how long data is
  kept and what happens to it after cancelling, how fast a text comes,
  paying yearly, two or three restaurants, a flower shop, HACCP, a
  sensor with no readings, adding someone who can sign in, removing a
  fridge, a flat battery, changing the alert wait, and making a proof
  of monitoring report (it gave the insurance pack). Each from what the
  console and the plan figures really have.
- **Checked against over 450 questions** a visitor, an owner and a
  business on the trial type, in the JavaScript tests: each gets its
  answer or the honest note, never a confident wrong one.
- **Add someone who can sign in.** People who can sign in has an Add
  someone form for owners: name, email, role and a first password they
  change when they sign in.
- **One story on who is alerted.** The proof report's "Who gets alerted"
  comes from the same live list as the Team tab: with a rotation, "a
  text to the person whose turn it is", not "all 3 people". Roles are
  "Operator" everywhere, not "manager" in one place.
- **The demo's record agrees with itself.** Its contract and its closed
  alert are in the activity log at the moments they happened, and the
  open alert's "Would have phoned the list" is 10 minutes after it
  opened, as the ladder says.
- **Times on the kitchen's clock.** The proof report and the insurance
  pack show times in the business's time zone (from its rotation),
  labelled ("9:11 AM CST"). Stored times stay UTC, so every report's seal
  still checks. The /verify page writes hours as "3,358.6".
- **Plainer words.** The Licences tab is Staff cards; "analyzed",
  "modeled" and "license" in US spelling; "breaching" is "out of range";
  Setup's "Fetch from a sensor cloud", "OmniArmor connection" and "Your
  business key" are "Sensor maker's cloud", "Send the daily record to
  OmniArmor" and "Key for other software", under Advanced.
- **Polish.** /today starts a unit's sentence with a capital. 88 minutes
  is "1 hour 28 minutes", not "about 1 hour". On a 320px phone the
  pinned alert bar is about 105px instead of 164px, and on /today with an
  alert open the Pilot robot sits beside the alert's words without a
  scroll.


## 3.41.0 — 2026-11-28

Pilot stops giving confident wrong answers with no AI key and answers
more of what owners ask, the Setup tab fits a 320px phone, and the proof
report, the console and the demo agree with each other. No price, plan
or sector offered has changed.

- **Pilot's wrong answers put right.** "The bakery fridge alarm, what
  should I do?" got the sales pitch for bakeries; it now explains the
  alert on that fridge, or says nothing is open on it and what to check.
  "The walk-in is beeping" does the same, and says a beep is the unit's
  own alarm. "Who can see my temperature readings?" and "What sensor do
  you recommend for a walk-in freezer?" got "Sign in to see your
  fridges"; they now get who can see the readings and what to buy. "What
  did I pay last month?", "Show me my last invoice" and "When is my next
  bill?" got the price list; on the console they now answer from your own
  bills, and on /today they say where the bills are. "What if I have 12
  fridges in one restaurant?" is priced as the calculator prices it
  ($179 a month on Growth). "Change the walk-in limit to 38" lists every
  walk-in, each with "(limit 41°F)", not "now over 10°F".
- **Pilot answers more.** Any trade with a page under /for is recognised
  ("Do you do florists?"), with its page and price. Also: what happens
  after the trial (still watched for 14 days, nothing billed, nothing
  deleted), adding a second location, changing the alert wait, taking
  someone off the account, and changing someone's phone number. "Which
  fridges need me?" says "Nothing needs you right now" in one line when
  nothing does. After a question it cannot answer, the two answers it
  offers are never "It's fixed now" with no alert open. The calls answer
  no longer sends you to "Spending limits".
- **The console has the buttons those answers name.** **Change number**
  beside each person under Who gets alerts (same place in the call
  order), and **Remove** under People who can sign in, for owners (their
  sign-in stops; what they did stays in the record).
- **Fits a 320px phone.** The Setup tab was 334px wide, cutting off "Use
  a sensor you already own" and "Set up for your industry".
- **The proof report.** An every-location report says "across 3
  locations", not "at this location". Who is alerted is the real ladder
  (a text to everyone on call at once, then a phone call down the list
  after 10 minutes), not "1. On-call person" three times. Dates read
  "Nov 21, 2026" and hours "3,353.6".
- **The demo agrees with itself.** Its made-up week now has a reading
  every 5 minutes, so the report's "No sensor went 10 minutes or more
  without sending data" is true. Once somebody says the warm fridge is
  fixed, it cools over several readings, not from 46.5°F to 37.8°F at
  once.
- **The console agrees with the pack.** An alert that closed by itself
  after somebody said it was fixed reads "Closed by itself" in the
  timeline, as in the insurance pack, not "Closed by Morgan". An open
  alert's line shows the reading now and the worst so far, each
  labelled, not the reading when it opened.
- **Plainer words.** "About $224 off" and "$87 a month" beside whole
  dollar prices; hand-over at "8:00 AM Central"; one date style on an
  alert card; "Effective Nov 23, 2026" on the legal page (the text and
  its hash are unchanged, so nobody has to accept it again); Setup's
  "3rd-party gateway", "payload", "open endpoint", "Unattended watchdog"
  and "Run sweep now" in plain words; the activity log names units and
  says "prices rise 5% a year"; /for counts its own cards.


## 3.40.0 — 2026-11-28

The demo stays fresh while it is served, quiet sensors that stopped
together are one card on /today, the demo's proof of monitoring report
reads its whole week, the insurance pack calls pretend texts pretend,
Pilot answers more questions with no AI key and gets eight it used to get
wrong right, and the owner's screens use plainer words. No price or plan
term has changed.

- **The demo stays fresh.** Half an hour after it was seeded, the demo's
  /today said "19 things need you now", one "has gone quiet" card per
  unit, because nothing wrote a reading after the seed. While the server
  runs, every sweep now gives each demo unit a fresh reading every 5
  minutes (`demo_account.feed`), straight into the store: no alert opens,
  nothing is counted or billed, and nobody is texted. The unit whose alert
  is still open stays warm, never past its worst reading, until somebody
  says it is fixed; then it cools and its alert closes by itself. A demo
  database never sends a text or places a call, even on a server with the
  text service set up: its numbers are made up.
- **Sensors that stopped together are one card.** When three or more go
  quiet within a few minutes of each other, at one site or several,
  /today shows one card ("19 sensors at 3 sites stopped together —
  probably the internet or power") instead of one each.
- **The demo's report reads its week.** The proof of monitoring report
  said "100% of 3.2 sensor-hours", every unit "0.2 hours watched", beside
  a week of readings: the units were registered at the moment of the seed,
  and the half-hourly made-up history was written down as about 6,700
  gaps in data. The demo's units are now watched from their first reading,
  gaps are counted from then, and the made-up history has no gaps.
- **Pretend texts in the pack.** The insurance pack said "3 on the roster
  texted, 3 delivered" and "The alert was texted to 3 people" for the
  demo's pretend texts. It now says "3 pretend texts (demo); nothing was
  sent", and its console row says "Alert opened", not "Alert texted".
- **Pilot gets eight answers right.** With no AI key, "Does it work for a
  food truck?" got the food-safety rule, "Can I see it on my phone?" phone
  calls, "Turn texts on" who is on call, "What is Kryozyn?" the week's
  summary, "What temperature should my fridge be?" the walk-in's status,
  and "My freezer is at 15 degrees" "You haven't added a freezer". Each
  now gets its own answer: a food truck is watched like a restaurant while
  its fridges have internet; the console works in a phone's browser and
  installs to the home screen; who gets the texts and what "Texts are not
  switched on" means; what Kryozyn is; the limits (a fridge under 41°F, a
  freezer under 10°F); and how far over the freezer's limit 15°F is and
  what to do. "Was the food in the walk-in freezer ok on Wednesday?" finds
  that unit's alert that day and what was recorded. "How many phone calls
  do I have left?" answers from the plan.
- **Pilot answers more.** Hello; insurance or an insurer (the pack); how
  it differs from a thermometer alarm; how long setup takes; what to do
  next (Getting started's next step); when the trial ends and the days
  left; the food kept; the forecast; how many fridges at each location;
  and what a sensor key is. A question with "should", "what is" or "how
  long" is never answered with the list of your fridges by its words
  alone. A table of over a hundred phrasings checks each answer.
- **Plainer words for the owner.** /today's "Being dealt with" says what
  the "It's fixed" dialog says: press It's fixed when the job is done, and
  it closes by itself once it's cold. The console's top bar says "Being
  dealt with" once somebody has said they are on it. Spending limits
  (model calls, cache hits) and the meeting-based Things to do are under
  Advanced only. The agreement has no "Bill what is due" (bills issue on
  their own) and "Renew" says what it does: "Start a new 1-year term now".
  The cancel rule is said once on the Money tab.
- **One date style.** The Team tab's turns, the agreement's dates and the
  pause's return date read like the rest of the console ("until Fri 8:00
  AM", "Dec 4, 8:00 AM", "Dec 20, 2026"), not "Fri 04 Dec 08:00 CST" or
  "2026-12-20".
- **The report's 100% is 100%.** With no time offline anywhere, the proof
  report's total no longer rounds down to 99.9% through a floating-point
  hair.
- **Smaller things.** "$14,364 a year" and "$149 off" in whole dollars
  beside whole-dollar prices. "At its worst: 21.0°F" in the console's
  timeline and "reached 21.0°F" in the proof report, as the pack writes
  it. The agreement's table stays inside its card at 320px. Sign-up says
  "A freezer fails at two", as the home page does.


## 3.39.0 — 2026-11-28

The forecast leaves a fridge that has already failed to the alerts, the
demo's numbers agree with each other, /today says each thing once and
lists the warm fridge first, a restaurant sees its own trade first, Pilot
answers more with no AI key and keeps off the page's words on a phone,
and readings keep their tenth. No price or plan term has changed.

- **No forecast for a fridge that is out of range now.** A fridge at
  46.5°F sat under "Heading for trouble: still fine, but drifting" with
  "in under an hour", and the At-risk tile counted it. A unit out of
  range is an alert, not a forecast: the forecast's list and the tile
  leave it out. The drift reads "+0.7°F/h", to one decimal.
- **The demo agrees with itself.** The open alert opens at the reading
  taken then: "Reading at detection 43.5°F", the same as its own table,
  and 46.5°F is its worst. The handled one opens at its first reading out
  of range (12.5°F), not half an hour later at 21°F, and closes after its
  last warm reading. Its texts are labelled "pretend text, demo" on the
  alert's timeline, in the insurance pack, in What Kryozyn did for you
  ("4 pretend alert texts (demo)", not "4 alert texts delivered") and in
  Pilot's answer, beside "Texts are not switched on". The made-up numbers are spaced as a trial
  types them: "+1 555 010 0141".
- **The Money tab's figure is the food kept.** It said "Loss avoided
  $30,000, 2 real failures caught" while /today said "About $4,000 of food
  kept". It now counts only closed alerts with the food recorded as kept,
  at the same estimate /today uses, "Food kept · 30 days: about $4,000",
  and the multiple of the subscription follows from that.
- **/today says it once.** Under the top banner the alert cards have no
  "Needs you now" of their own in any state: being dealt with, back in
  range or said fixed. A unit's pill says "Back in range", not "Back in
  range: press It's fixed" a third time on one screen. The front page's
  phone picture is taken again without the repeated heading, by a new
  `tools/hero_shot.js`.
- **The warm fridge first.** /today's list puts units out of range
  first, then anything else not fine (back in range, no signal, warming),
  then the fine ones, each by name. On the demo's twenty units the warm
  one was fourth.
- **A restaurant's own trade first.** "Turn meeting notes into jobs" is
  under Advanced only, not the first thing on a restaurant's Money tab.
  The sector lists on /pricing, in the console and on /for go
  restaurants, then other food service, then pharmacies, then the rest A
  to Z; on /for the food trades' pages (butchers, grocery stores,
  ice-cream shops, school cafeterias) come before the niche industries.
  Every sector is still there.
- **The Money tab fits a 320px phone.** "Pause for 3 months / back on
  ..." wraps instead of scrolling the page 52px sideways. The yearly
  escalator is no longer listed with the add-ons as if it were one to
  buy.
- **Pilot answers more with no key.** "How do I add a second fridge?"
  points to Add a fridge or freezer, and opens it. "Can I try it without
  a sensor?" and "Can I see it working before signing up?" get the
  simulated units and /demo. "Do you have an app?" says it installs from
  the browser to the home screen. "How many alerts this week?" counts
  them from the page. A butcher's, a bakery or a deli gets the restaurant
  answer. "15 at one, 4 at the other" is priced location by location, as
  the calculator does. "Which is warmest?" is one line, and "Is the bar
  fridge ok?" is about the bar fridges, with the other eighteen in a
  line.
- **Pilot says less twice.** "Here's what I can tell you without an AI
  key:" shows once in a chat. On-call times read "Fri Dec 4, 8:00 AM".
  Nobody signed in is told to start the free trial; somebody on it is
  told they are on it.
- **Pilot keeps off the words on a phone.** At 320 and 375 the robot no
  longer sits over /today's notice, the pricing page's opening lines or
  a console tile: the words in its corners are kept clear, and it hides
  rather than tuck over them. /today's column gets the side room the
  other pages have.
- **Readings keep their tenth.** Pilot writes "35.0°F" beside "36.4°F",
  the demo's log "(42.0°F)", the pack's humidity "52.0%" beside "48.3%".
  The food card says "1 hour 6 minutes above 41°", never "1.1 hours"
  beside "about 1 hour".
- **A key in the wrong header says which header.** A sensor key sent as
  X-Kryozyn-Key (or as a bearer token) is told to use
  X-Kryozyn-Sensor-Key, and the account key sent as a sensor key is told
  the other way round, in place of a bare "Unrecognised API key."


## 3.38.0 — 2026-11-28

Pilot answers the questions people ask most with no AI key, the demo
reads as a settled business and agrees with itself, the forecast stops
warning about a fridge that has just recovered, and a few rough edges on
/for, the console and /today are smoothed. No price or plan term has
changed.

- **Pilot answers more with no key.** "What happens if nobody answers?"
  gets the phone-call answer. "Is there a contract?" says there is no
  lock-in before how to cancel. "Do I need an electrician?" says no, and
  how setting up goes. Signed in: "What's wrong right now?" lists the
  fridges that need you; "Who is on call this week?" names who is on now,
  until when, and who is next, from the On call now card (first names
  only); "How much am I paying?" gives the plan and the month from the
  account; "Closed for Christmas, can I pause alerts?" explains the real
  1 to 3 month pause on the Money tab, honestly, and that there is no
  shorter one; "Change the bar fridge limit to 38" points to Change limit
  on that fridge's card.
- **"3 restaurants with about 8 fridges each" is 24 fridges.** Pilot's
  price works out 8 at each of the 3, and shares a total over the places
  instead of charging every place for all of them.
- **The demo agrees with itself.** The people on call are added before
  the open alert, and it shows as texted to the person on call, so its
  insurance pack no longer says "nobody was on the list to text" beside a
  call to Morgan Hale. The made-up numbers are full length (+1 555 010
  0141).
- **The demo looks settled.** A week in with a paid invoice, it has sent
  its test alert and accepted the agreements, so "Getting started 3 of 4"
  and "Agreements to accept" are gone.
- **The pack calls a prep fridge a prep fridge.** It uses the unit's own
  kind, and a name that already says fridge, freezer, cooler, chiller or
  display gets nothing after it: "Prep fridge, bakery (walk-in)" is now
  "Prep fridge, bakery".
- **No forecast for a fridge that has just recovered.** For two hours
  after a unit comes back in range there is no forecast, and then only
  the readings since it came back are used. A fridge back at 37.8°F said
  "Could be too warm in about 7.54h" and counted as at risk. The card now
  says "in about 8 hours" or a clock time, and "too cold" when it is
  heading down.
- **/for starts with restaurants**, then other food service and
  pharmacies, and no longer scrolls sideways at 320px.
- **Even tiles on the console.** Seven tiles on a screen with room for
  six read 4 + 3, not six and one alone across the whole width.
  "Readings logged" reads "6,720".
- **/today names the unit in the loss headline as the rest of the page
  does:** "Prep fridge, bakery at Juniper Commissary", not "Commissary /
  Prep fridge, bakery".
- **A new trial hears what is left.** /today says "One thing left to set
  up: send a test alert" instead of "nothing for you to do", and says when
  texts are not switched on for the server.
- **Pilot keeps clear of the console's header** on a phone with the alert
  bar showing.
- **One decimal on every temperature in a list.** "35.0°" beside "36.4°"
  on /today and the demo, not "35°".
- **No "Needs you now" under "An alert needs you now"** on /today.


## 3.37.0 — 2026-11-28

Pilot answers what people actually type, every time is dated when it is
not today, the note of what was thrown away has a way out, the console
is calmer on a phone, and the insurance pack says what happened once and
plainly. No price or plan term has changed.

- **Pilot works out a price for a number.** "How much for 2 fridges?"
  says Starter, $59 a month; "14 units" says Growth with the 4 extra
  units added; "6 restaurants" says the price a location and that the
  chain discount starts at 5. Every figure comes from the plan figures
  the invoice uses.
- **Pilot understands more ways of asking.** The night, "3am" or a call
  get the phone-call answer; the Wi-Fi or the internet dropping, or a
  card saying "No signal", get the power and Wi-Fi answer; a metal
  walk-in or a weak signal get the sensors answer, which now starts with
  what to do about a walk-in's metal walls.
- **Pilot never goes quiet on a question it can't answer.** It says which
  question it has no built-in answer for, and puts the two closest
  answers first underneath. A second question it can't answer used to
  show nothing at all: the note was replaced by the very same note. Now
  each one says so in its own words.
- **A date on every time that is not today.** "Sun 5:54 PM" this week,
  "Nov 22, 5:54 PM" before that, on /today, the console's alert bar and
  cards, and Pilot's answers. A bare "5:54 PM" about Sunday read as an
  hour ago.
- **"Add what was thrown away" has a way out.** Cancel (or Back, when it
  was opened from "Thrown away. What next?"), a tap outside the box, or
  Escape closes it. New notes start "From the Walk-in fridge after…"
  instead of repeating "Thrown away".
- **A calmer console on a phone.** Once readings arrive, Getting started
  is one line with what is left and Show. The notices (texts switched off,
  agreements to accept, who you are signed in as) are one line with
  Details and a cross that puts it away until something changes. A long
  business name ends in "…" instead of being cut mid-word.
- **"Readings in range" never says 100% while a reading was out.** It
  stops at 99.9%, and says beside it when an alert is open now.
- **A clearer insurance pack.** The summary is three short paragraphs and
  says "the Walk-in fridge". An alert that closed by itself after someone
  said it was fixed says exactly that ("Rosa Diaz said it was fixed at
  4:36 AM; it closed by itself at 4:41 AM, back to 38.2°F"), never
  "Closed by Rosa Diaz". A note that starts "Thrown away" is said once.
  The texts table has its heading, "Who was told", and every box prints
  whole on one page. The sample pack shows the same.
- **/today names the site** of the alert at the top on a business with
  more than one.
- **The demo agrees with itself.** Its handled freezer alert is recorded
  as kept, as its note says, so /today no longer asks about that food; the
  freezer alarms over 10°F, so its pack has the warm readings; and the
  alert shows as texted to the people on call.
- **Canada, in plain words.** Pilot's answer no longer names the text
  provider to a visitor.

## 3.36.0 — 2026-11-24

The insurance pack says exactly how people were told, every pop-up fits a
phone, Pilot's welcome follows what is going on, and /today waits quietly
once someone says a fridge is fixed. No price or plan term has changed.

- **"Thrown away. What next?" fits a phone.** At 375px its two buttons ran
  into each other and off the screen. Each now takes the whole width when
  two do not fit, and the words in any pop-up's buttons wrap instead of
  running out. Every pop-up in the app (the alert's three, the plan
  confirmation, Connect your sensor and the insurance pack) is now opened
  in a real browser at 320px and 375px by the tests, which is how the
  serial box in Connect your sensor, 50px too wide at 320px, was found and
  fixed too.
- **An honest summary.** It used to say "The alert was sent automatically
  at detection" whatever happened. Now it says what the alert's own record
  says: "The alert was texted to 2 people at 2:18 AM, after the 20-minute
  wait; it was acknowledged 12 minutes later", or "written but not
  delivered: texts are off", or that the texts failed (and each try
  again). The saved site address is in it, on its own when the site has no
  name. The event's "Alert sent" row says "Alert texted" only when a text
  went through, else "Alert opened". The sample pack says the same.
- **The pack reads better.** "Closed at 4:41 AM", never "Closed: closed at
  4:41 AM"; every reading with one decimal ("52.0°F"); the time zone on the
  issued line; on a phone the table of texts and calls stacks into small
  cards instead of hiding off the right edge; on paper the Recorded
  evidence box stays on one page; and the sample no longer prints a blank
  last page.
- **Pilot follows the situation.** After food was thrown away, "Make the
  insurance pack" is the first button in its welcome. "How do I connect a
  sensor?" goes once a sensor has sent a reading, and "Is the food still
  OK?" once there is nothing left to answer about the food. New answers
  with no AI key: "What does my insurer get?" (with the sample pack), "Is
  it hard to set up?", "Is the food safe to eat?" and "Does it work in
  Canada?" (readings in Celsius, your own limit, texts to Canadian
  numbers, prices in US dollars) for anyone; and signed in, "What was
  thrown away?" (your note, quoted), "Why did nobody get a text?" (what the
  alert's record says: texts off, failed, or how many went, never a list
  of people) and "How do I add my address to the pack?" (with a link that
  opens the box).
- **OmniArmor is called OmniArmor again.** The food-safety checklist app
  the Kitchen Safety Bundle fills in was renamed Aegizyn in 3.34.0; its name
  is back, everywhere it shows (the bundle, its price line, the console's
  connection card, Pilot, the emails and the guides), from the one default
  in brand.py. The console calls `/api/connections/omniarmor` again; the
  `/api/connections/aegizyn` address of the last two releases still
  answers, for a console that has not reloaded. A connection already set
  up keeps working unchanged.
- **/today waits after "It's fixed".** When someone said it is fixed while
  the fridge is still warming back down, the card says "Maya said it's
  fixed. It closes by itself once it's cold." with no "It's fixed" button
  to press again; the bar on the console does the same.

## 3.35.0 — 2026-11-24

The insurance pack reads as evidence an adjuster can trust, Pilot helps at
the moment food is lost, the phone screens are tidier, and you can see a
sample pack before you ever need one. No price or plan term has changed.

- **No made-up humidity.** A sensor that sends no humidity now has none
  recorded. Before, it was written down as 50%, and that 50% went into
  the pack beside every reading. The pack shows a humidity column only
  when a reading really has one. Older readings that say exactly 50% are
  left as they were sealed (changing them would break the seal); the pack
  shows them as "—" and says why.
- **The pack says who issued it.** "Issued by Kryozyn, a product of MTRX
  Horizyn" under its title, and every printed page is numbered ("Page 2
  of 3"). The first section is called "Summary".
- **Plain words for who was told.** "Text: not switched on", never
  "sms / not_configured".
- **The site address.** You can give the address your packs show, in the
  Insurance packs card (optional). A pack without one says "Site: not
  recorded" with an "Add the site address" button right there.
- **The window starts at the first reading,** not twelve hours before a
  sensor existed.
- **A shorter note for the adjuster's IT team:** the chain head, and a link
  to how to check it.
- **Pilot at the loss moment.** "How do I make the insurance pack?" and
  "How do I sign up?" are answered without an AI key. While /today says to
  make the pack, Pilot's welcome offers it first. "Is the food safe to
  eat?" says "You recorded it as thrown away at ..." instead of the rule of
  thumb. Signed in, "Who gets the texts?" names the people on the list, by
  first name only. "What did Kryozyn do for me?" finds the summary.
- **Phone layout.** In "Closed. What about the food?" the two answers have
  a gap between them and "Not sure yet" sits on its own line. Pilot's robot
  keeps off the quoted note of what was thrown away, and when it steps
  aside at the screen's edge it stays wholly on the screen.
- **What your insurer gets.** A sample insurance pack, made with pretend
  data and labelled as a sample, linked from the front page and the
  pricing page (/sample-insurance-pack).
- **Honest numbers.** No "food protected: about $800" for an alert shorter
  than the short-blip time (30 minutes unless the owner changed it): a
  door held open for four minutes saved nothing. The month line on /today
  is two items: "This month: 2 alerts · 1 food answer missing".
- **Alert texts say who they are from.** Every alert, all-clear and
  site-wide text starts "Kryozyn: ".
- **Your download is named for the product:** kryozyn-<your id>.json.


## 3.34.0 — 2026-11-23

Renamed to Kryozyn. The product is now Kryozyn (formerly CyberLogix AI),
at kryozyn.mtrxhorizyn.com, and the food-safety checklist app it fills in
is now called Aegizyn (formerly OmniArmor). The company is still MTRX
Horizyn while its new name is chosen. No price, plan, rule or feature has
changed.

- **The new name everywhere a person reads.** Every page, the installable
  app's name, the emails and their "From" name, the alert texts and calls
  ("Kryozyn: thanks, Rosa..."), Pilot's answers and welcome, the insurance
  pack, the TV screen, the sales sheets, the help and sensor guides, the
  API reference and the demo in docs/. The share picture and the front
  page's phone picture are new, taken from the renamed app.
- **The new address.** kryozyn.mtrxhorizyn.com, and
  staging.kryozyn.mtrxhorizyn.com for the staging copy. A page opened at
  the old cyberlogix.mtrxhorizyn.com address (a bookmark, a proof link in
  an old email, a printed QR code) moves to the same page at the new one.
  Sensors, Twilio and Stripe can keep using the old address until they are
  moved: anything that is not a page visit is answered there as before.
- **The names in one place.** The product's name, the company's name, its
  domain, the app's address and the checklist app's name are set once
  (brand.py, or a setting each), and every page, email, text and Pilot
  answer takes them from there. A test fails if any of them is spelled
  anywhere else, so the company's coming rename is a one-line change.
- **The agreements.** Version 2.10 of the terms, the service level, the
  privacy statement and the acceptable use policy uses the new name.
  Nothing else in them changes; as with every new version, each business
  is asked to accept it once.
- **Nothing set up breaks.** Settings keep their CYBERLOGIX_ names (each
  also works as KRYOZYN_..., which wins when both are set). The API's
  headers are X-Kryozyn-Key, X-Kryozyn-Sensor-Key and so on; devices that
  send the old X-CyberLogix- names keep working. The daily report to
  Aegizyn carries its signature under both names. Sign-ins, the database
  and backups are untouched.
- **For the owner.** DEPLOY.md lists what has to be done outside the code:
  DNS, Render, mail, Stripe, Twilio.


## 3.33.0 — 2026-11-23

The insurance pack now leads with what happened to the food, the morning
after a loss says so calmly, Pilot answers more without a key, and the
front page shows what the app looks like. No price or plan term has
changed.

- **The insurance pack, around the food.** A new "What happened to the
  food" section: the answer (Thrown away, Food kept), who gave it and when,
  the note of what went in the bin, and every change. The covering summary
  says the same, says "The alert closed at 2:40 AM" once it closed (it used
  to say "remains open" for an alert that had closed by itself), and writes
  every date in words in your own time zone ("Nov 23, 2026, 1:58 AM EST")
  instead of "2026-11-23T01:58:35Z". The readings stop at the moment the
  pack is made, never 12 hours in the future. The unit reads "Walk-in
  fridge", not "Walk-in fridge (walk-in)", and the first reading out of
  range is the one quoted ("58.6°F: too warm, over the 41°F limit"). How a
  developer checks the seal is now a small note at the end, "For the
  adjuster's IT team".
- **The note shows where the food's answer shows.** "Two trays of chicken,
  12 lb" sits under "Thrown away" on the alert's card, in its history, on
  the Simple view and in the pack. Saving the note no longer adds
  "Changed to Thrown away" or restarts the 24 hours to change the answer,
  and pressing the answer you already gave changes nothing.
- **The morning after a loss.** For 24 hours after food is thrown away the
  Simple view's headline is "Food thrown away from Walk-in fridge: make the
  insurance pack", with the button (and "Add what was thrown away" until
  the note is saved), instead of "Everything is fine... nothing for you to
  do".
- **Pilot answers more without a key.** "Does this work with my sensor?"
  and "Does it work with Monnit?" (the sensors that work, with the brand's
  guide), "How do I add my chef to get texts?" (Who gets alerts, with a link
  straight to it), what happens if the power or Wi-Fi goes off, a
  pharmacy's price, how to cancel (with the same rule checkout shows), and
  "Is my data safe?" (the privacy statement in five lines). Signed out, "Is
  my walk-in fridge OK?" says to sign in, with the link. "What CyberLogix
  did for you" quotes your week's summary line. "It's fixed now" and "What
  does this alert mean?" are offered only while an alert is open; the
  welcome has "Who gets the texts?" instead. On a phone the robot keeps off
  the summary's list once it is open.
- **The front page shows the app.** Beside "See it live", a real
  screenshot of the Simple view on a phone with an alert open, taken from
  the app with pretend data and labelled as an example.
- **Plurals and names.** "1 reading checked", never "1 readings", on the
  Simple view, the console (the inspector's log, the seal, the sensor
  cloud, the forecast) and the public proof page. The Proof tab lists "2
  alerts an insurance pack can be made for", each by its unit's name and
  what happened to the food, never a sensor id. An alert whose worst
  reading went more than 10°F past its limit no longer closes with
  "probably the door or a delivery".

## 3.32.1 — 2026-11-23

Pilot, the helper robot, moves to the shared Pilot core 1.4.3. It is more
helpful when you haven't added an AI key, and it keeps out of the way a
little better on phones. No price or plan term has changed.

- **No dead end without a key.** If you type a question Pilot can't answer
  by itself, it now says so in the chat ("I need an AI key to answer that
  one") and shows what it can help with right now: this page's answers,
  then the welcome's, then the key button. Your words wait in the box and
  send once you add a key. Before, key settings opened straight away.
  Nothing you type is sent anywhere without a key.
- **Typing a button's words works.** Typing "which fridges need me" or
  "whats in the trial" (any case, with or without the question mark) gets
  that button's own answer, the same as pressing it.
- **"Does" and "this" no longer mislead Pilot.** "Does this work with my
  sensor?" or "What does this button do?" on the console no longer get the
  alert's answer. The stopgap we had for this is gone; Pilot handles it
  itself now.
- **Each suggestion once.** Under one of Pilot's answers the same answer is
  never offered twice, and the one you just got isn't offered again.
- **Easier reading while typing on a phone.** With the keyboard open on a
  small phone, Pilot hides its tagline, the 18+ line and the round buttons
  while you type, so more of the answer shows.
- **More room at the sides on a phone.** The tucked-away robot no longer
  touches the edge of full-width cards, and near the end of a page it moves
  off dense footer words to the other bottom corner when that one is clear.
- **Fixed:** "Is my walk-in fridge OK?" could end the fridge's line with
  two full stops.

## 3.32.0 — 2026-11-23

Short blips look after themselves, losing food takes two taps to record
properly, and a new screen shows what CyberLogix did for you. No price or
plan term has changed.

- **A short blip doesn't ask you anything.** If a fridge or freezer comes
  back in range after less than 30 minutes and never got far too warm,
  CyberLogix records "Food safe: out for 12 minutes" by itself, well inside
  the 2-hour rule. No "One thing to do", no red bar, and no dollars counted
  for it. A "Change" link is right beside it. Longer or hotter alerts, and
  vaccine and medicine fridges, still ask. Whoever runs the server can
  change the 30 minutes (CYBERLOGIX_FOOD_SAFE_MINUTES), or turn it off.
- **Clearer words for a closed alert.** "Back in range in 2 minutes" is now
  "Cold again after 2 minutes out (since 9:10 PM)", on the Simple view, the
  console, its bar and in Pilot. The month is one short line: "3 alerts ·
  all answered · 1 food answer missing".
- **After "Thrown away".** You're offered "Make the insurance pack" and
  "Add what was thrown away", with the note already started ("Thrown away
  from Walk-in fridge after 2 hours out (worst 52°F): "). Any food answer
  can be changed for 24 hours, and every change is kept in the alert's
  history.
- **What CyberLogix did for you.** The week or the month on one screen:
  readings checked, alerts and how fast someone answered, what happened to
  the food, any sensor gone quiet, and the printable log for the same days.
  During the first week of a trial it also shows a sample of a full week,
  marked as a sample.
- **Pilot answers more without a key, on every page.** "How much does it
  cost?" gives the real prices ("Starter $59 a month, up to 3 fridges or
  freezers"), "Do you sell sensors?" says we don't and which ones work, and
  "Which plan for my café?" works everywhere. "Is my walk-in fridge OK?"
  answers with its temperature, and "How is the freezer?" says when you
  haven't added one. When two answers fit, Pilot picks the closer one.
- **Tidier screens.** The TV screen's bar has no buttons and "Leave TV
  screen" sits inside it. Three figures on a phone read one wide, then two.
  The Advanced tab is four sections you open one at a time. The "What this
  is" heading changes as you open and close it. The bring-a-friend reward
  is described in your own plan's terms (no "$149 off" on Starter).

## 3.31.0 — 2026-11-22

Pilot, the helper robot, moves to the shared Pilot core 1.4.2. You can type
a question without an AI key and still get Pilot's own answer, and Pilot is
always easy to find. No price or plan term has changed.

- **Type your question, no key needed.** If what you type fits one of
  Pilot's own answers, you get it straight away: "Is my walk-in fridge OK?"
  shows which fridges need you, "How much does it cost?" points to the
  prices, "Should I throw the food away?" gives the food guidance. It is
  worked out on your device and nothing is sent anywhere. A question Pilot
  can't answer by itself still asks for an AI key, with your words kept.
- **"Sum up my fridges".** On the console and the Simple view, the last
  suggestion is a short summary of your fridges: how many are fine, how
  many need you, open alerts and any food nobody has answered for. It needs
  no key and stays on your device. On the public pages, "Summarise this"
  only shows once you have added an AI key, since it needs one.
- **Pilot is always easy to find.** When the robot steps aside so it
  doesn't cover a button, a temperature or a fridge's status, a small slice
  of it peeks in at the edge of the screen after a moment. Tap it to open
  Pilot. It only shows where it covers nothing you need.
- **Never over the menu on a computer.** On a big screen the robot keeps a
  little further from links and buttons, never sits on the header's links,
  and steps aside when every corner is busy.
- **Easier follow-up questions.** Under one of Pilot's own answers, this
  page's suggestions come first, then the welcome's questions.

## 3.30.0 — 2026-11-22

The food question is asked however an alert closes, and nothing says "food
kept" until somebody says so. A small café's screens are shorter. No price
or plan term has changed.

- **One thing to do, not "Everything is fine".** While nobody has said what
  happened to the food after an alert, the Simple view's headline is "One
  thing to do: check the food in Walk-in fridge", with **Food kept** and
  **Thrown away** right there. The full console's "Needs you now" bar says
  the same. It used to say "Everything is fine... nothing for you to do"
  beside "food at risk on 1: check it".
- **Asked every way an alert closes.** "It's fixed" in range, "It's fixed"
  while still warm and then closed by itself once cold, and an alert that
  came back to normal on its own all ask the same question. Until somebody
  taps, the alert says "Back in range in 12 minutes", never "food kept" or
  "$3,000 protected".
- **Only the saved answer counts.** "Food protected: about $X" and the
  month line's "food kept" follow what somebody tapped, nothing else. The
  monthly email counts food kept, thrown away, at risk and not answered.
- **Who said it, and when.** The alert's history and the month line say
  "Thrown away, Rosa, 4:09 PM" or "Food kept, ...".
- **Back in range, said plainly.** An alert still open on a fridge that is
  cold again says "Back in range: press It's fixed" on the fridge's row and
  in the bar, instead of "38° Too warm" or "1.5°F, too warm".
- **No "calls have stopped" when nobody was called.** Replying 1 before
  any call says "Nobody else will be called"; "No more calls for this
  alert" only once a call really went out. The demo asks about the food
  after **Mark it fixed**.
- **A shorter Setup for a small café.** The OmniArmor connection, "Things
  to do" from a meeting and the full activity log are under **Advanced**.
  The Money tab's plan buttons say what the pricing page says ("Growth ·
  $149 a month a location, up to 10 units a location"). On a desktop, a
  small account shows three figures, with no empty "Readings in range".
- **Pilot's "Log for the inspector"** opens the log for the last week.
- **"What this is" remembers you, not the device.** Folding or opening it
  on /today is saved on your account, so the phone and the office computer
  agree.
- **Messages keep off the sensor key.** "Recorded, not texted" and other
  short messages move to the top of the screen rather than cover a new
  sensor key and its instructions.

## 3.29.0 — 2026-11-22

Pilot, the helper robot, moves to the shared Pilot core 1.4.1. It gets out
of the way on a phone instead of sitting on something, and its own quick
answers stay on your device. No price or plan term has changed.

- **It hides rather than covers.** On a phone, when every corner would put
  the robot over a button, a link, the search box, the console's tabs, a
  temperature or a fridge's status, it fades out and comes back once there
  is room. On a 320px phone with an open alert it used to tuck over the end
  of the search box; now it steps aside.
- **One corner while you scroll.** On a phone the robot stays in one bottom
  corner while the page scrolls, instead of hopping from corner to corner.
- **Ask a second question straight away.** After one of Pilot's own answers
  ("Which fridges need me?", "Will it work for my café?"), the other
  questions come back underneath as small buttons, so you no longer need
  Clear chat to ask the next one. "Want more? Add your AI key" shows once
  per chat, not under every answer.
- **Its own answers stay on your device.** Answers Pilot builds from your
  page (which fridges need you, what an alert means) are never sent to an
  AI company, even after you add an AI key; the AI only learns that Pilot
  showed one.
- **A shorter key note.** "AI keys are for grown-ups (18+)." is one line for
  the whole chat, with More to read the full note.
- **A sharper robot on phones.** It comes in the sizes a phone draws it at.

## 3.28.0 — 2026-11-22

"Food protected" and "we have phoned" are only said when they are true,
a small café's screens are calmer, and the pricing page says which plan a
café gets. No price or plan term has changed.

- **Food protected, honestly.** A closed alert says "Food protected" only
  if somebody answered it and the fridge was back in range within two
  hours, or somebody said the food was kept. Eight hours at 62.5°F used to
  say "Food protected: about $3,000"; now it says **Food at risk: check
  it**, with **Food kept** and **Thrown away** buttons. The monthly email
  adds up the same way and says how many were at risk.
- **"It's fixed" asks about the food.** Once an alert closes, one quick
  question: **Food kept**, **Thrown away** or **Not sure yet**. The answer
  goes in the inspector's log with your name.
- **No "we have phoned" when nobody was phoned.** On a server with calls
  switched off, "Needs you now" says "We would have phoned the list now,
  but calls are off on this server", and the alert's history says "Would
  have phoned the list". A call that failed says so. The same in Pilot,
  the Simple view and the insurance pack.
- **This month, in one line.** The Simple view shows "This month: 1
  alert, answered in 4 minutes, food kept." under your fridges.
- **The repair offer is quieter.** It needs more than one warm spell
  before it says a unit is failing, it goes away once the unit is back and
  somebody marked it fixed, it never says "failing" beside "Fine", and it
  is never on the TV screen.
- **A calmer small café.** One message at a time (Add me, Send a test and
  "All done" no longer stack three deep). On a phone, three figures at the
  top, not six. "What runs by itself", the AI key card and "Set up for
  your industry" wait under Advanced for a small account, and the
  locations box no longer suggests "Store 118 Boca Raton". On a computer,
  your plan, the activity log and the TV screen are in your business's
  menu, not across the top bar. For a returning owner, "What this is"
  is one line, "How this works".
- **Pilot.** It stays off the Simple view's fridge rows and temperatures
  and the demo's cards (on a phone the status label sits under the name,
  so the robot's corner holds nothing that says whether a fridge is OK).
  **It's fixed now** points at the real **It's fixed** button instead of
  asking an AI to close it. **Log for the inspector** no longer offers
  "Sign in" to somebody signed in. **Which plan for a café?** on the
  pricing page answers at once.
- **Pricing says which plan is yours.** "Small café? Starter is $59 a
  month", then three choices: one café with up to three fridges
  (Starter), a restaurant with more or phone calls (Growth), or several
  locations and other trades (work out your price).


## 3.27.0 — 2026-11-22

Pilot helps before anyone adds an AI key. No price or plan term has
changed.

- **Pilot answers the common questions with no AI key.** In the console
  and the Simple view, **Which fridges need me?** lists the fridges and
  freezers that are out of range, alerting, quiet or still waiting for a
  sensor, worst first. **What does this alert mean?** explains the open
  alert from its own record: how warm it is, its limit, when it went out,
  the worst so far, and who has it. **Is the food still OK?** gives what
  was measured and the rule of thumb, always with its note that it is not
  a ruling. **How do I connect a sensor?** opens the connect wizard.
  These are read from what the page already shows: nothing is sent
  anywhere, and no one's name is put in them.
- **On the public pages,** **Will it work for my café?** is a short answer
  with the real limits, timings, starting price and trial, and links to
  the sensor guides, prices, the demo and sign-up. **What does it cost?**,
  **See it live** and **What sensors do I need?** go straight to their
  pages, as before. Most suggestions under them are answered at once too
  (a door left open, the Wi-Fi or power going off, phone calls at night,
  the trial, the inspector's log, setting up step by step); open
  questions still use your AI key. Under an answer, while there is no
  key, Pilot offers one: "Want more? Add your AI key to ask anything."
- **Pilot core 1.4.0,** the same files as the MTRX Horizyn site. It has
  link and answer buttons of its own, so CyberLogix's own catcher for the
  three visitor buttons is gone. It also keeps the robot out of a phone's
  top corners and off links and buttons, so the extra rule that kept it
  off every page's top bar is gone too (checked on every page at phone
  and computer sizes).
- **`/console#connect`** opens "Connect your sensor" once you are signed
  in.


## 3.26.0 — 2026-11-22

A café with one or two fridges gets a simpler console, the alerts say
plainly what happened, and a closed alert says roughly what it saved. No
price or plan term has changed.

- **Three tabs for a small café.** Until there are three fridges, the
  console shows **Fridges**, **Alerts** and **Team** (was People), and
  **More** for the rest. The search box waits under More too. The first
  day opens on Fridges (or Alerts if one is open), not on "Everything".
  On a phone the tabs are one row you can swipe, they no longer stay
  pinned over the cards, and the top bar is two rows, not three (the TV
  screen button is for a computer, not a phone).
- **Pilot stays off the logo.** On a phone the robot sat top-left on the
  logo on a new business's first screen, and jumped there after a long
  scroll on the sensor guides. It now keeps off every page's top bar.
- **Pilot's visitor buttons work without an AI key.** On the public
  pages **See it live** opens the demo, **What does it cost?** the price
  calculator, and **What sensors do I need?** the sensor guides. Only
  typed questions and "Will it work for my café?" need a key.
- **Out of the customer console:** the "work out a price for a big
  customer" calculator, "Simulate hardware pulse", and "How you compare"
  until there are enough businesses to compare with. Server settings are
  never named to a customer ("Ask your provider to switch this on"
  instead). The OmniArmor link's monthly price is not shown during the
  free trial until it is connected. The activity log says "Agreed to the
  acceptable-use rules, the privacy notice…" instead of codes.
- **How we reach you** says whether texts are on, and offers "Also send
  alerts to Slack or Teams (optional)"; it never says "Nothing connected"
  any more.
- **Texts off says so.** On a server with texts switched off, **Send a
  test** says "Recorded, not texted: texts are off on this server." After
  the connect wizard's **Received!** there is a **Next: send a test**
  button.
- **Food protected.** A closed alert that somebody answered, with the food
  kept, says "Food protected: about $800" (or $3,000 for a walk-in), with
  "An estimate: what a typical fridge holds" under it. The monthly email
  adds up the month the same way. The figures are in one file,
  `food_value.py`, for the owner to change (docs/ALERTS.md).
- **Even cards.** A tab whose cards are all in one column (Money, Team,
  Proof) lays them out across the page instead of one narrow column
  beside an empty one.
- **Small things.** "Try again in 2832 seconds" says "about 48 minutes".
  The pricing page says "insurance packs", not "claim packets". A fridge
  with one reading no longer says "awaiting readings" under it. The TV
  screen hides Pilot and the "under Advanced" hint, and "Leave TV screen"
  no longer sits on a tile. A sensor sending a far-too-warm reading gets a
  real message back instead of nothing. In the price calculator the
  café and pharmacy trades come first and the rest are under "Other
  industries".


## 3.25.0 — 2026-11-22

Connecting a sensor is a short wizard, the console is calmer, phone cards
fit, the price calculator picks your plan, and an alert's record says
exactly what was read. No price or plan term has changed.

- **"How to connect it" is a wizard.** On the Getting started list (and
  from the new key's "How to put the key in your sensor") it opens a short
  box: pick your sensor (Monnit, Elitech or Dickson, SensorPush, a gateway
  or script, a maker's cloud, or "something else"), and see only its few
  steps, with this site's address, the fridge's key and its serial already
  filled in and a Copy button by each. Then it waits for the first reading
  and ticks **Received!** the moment it lands. A fridge added without its
  device's serial can be given one right there, and if the key shown when
  it was added is lost, **Make a new key** makes another.
- **A calmer console.** The full console opens on one tab: **Alerts** when
  something is not closed, **Fridges** otherwise (Everything is still a
  tab). On a trial there is no "At-risk forecast: upgrade to unlock" tile
  and no "Heading for trouble: Not on this plan" card. The fridge list's
  search and filter appear from six fridges, and the site filter and
  **Group by site** from two sites. Plainer words: **TV screen** (was
  Wall), **Remove** (was Retire) and **Insurance pack** (was Claim packet).
- **Phone cards that fit.** At 375px a fridge's name has the full width
  with its status label on the row under it, and "Walk-in" no longer
  breaks as "Walk- / in". A closed alert's "was out for 2 minutes" sits on
  its own line under the fridge's name.
- **The price calculator picks the plan.** It opens on **the cheapest plan
  that fits** what you type, and names it: a café with three fridges sees
  **Starter fits you: $59 a month**; with a fourth fridge, **Growth fits
  you: $149 a month**. You can still pick the rate card or
  Starter yourself. "How many pharmacys" now says pharmacies.
- **An exact record of every alert.** The first reading out of range and
  the worst one are kept apart: the timeline says "Went out of range:
  47.2°F" at the time it went out and "At its worst: 60.5°F" at the time
  of the peak, where it used to put the peak beside the first time. The
  insurance pack and the inspector's log use the same two. On a server
  with texts switched off an alert says **Not sent: texts are off on this
  server** instead of "texted 1 person · 0 delivered" and "Alert texts
  failed".
- **Pilot for visitors.** On the public pages Pilot's welcome buttons are
  a visitor's: **Will it work for my café?**, **What does it cost?**, **See
  it live**, **What sensors do I need?** and **Add my AI key**; the
  console and Simple view keep the fridge ones. It never sits on a
  fridge's status label ("Too warm", "Fine").
- **Pilot core 1.3.0**, the same files as the MTRX Horizyn site. The robot
  tucked in a corner is never smaller than a 44px tap target (it was about
  24px on a phone), its first look of a visit no longer sits on the page's
  words, and the welcome asks for an AI key once, with a one-line
  grown-ups note.
- **Small things.** A wrong password is said under the password box, not
  only in a message that disappears. Signed in, the public pages' **Sign
  in** button says **Your console**. A florist, caterer or shop that chose
  "Other / not listed" or "Shop" at sign-up is told its fridges get **Food
  fridge and freezer limits**, not "For restaurants & cafés" (a clinic:
  vaccine and medicine fridge limits).


## 3.24.1 — 2026-11-22

- **Pilot core 1.2.1**, the same files as the MTRX Horizyn site. Opening
  Pilot in the first few seconds of a visit, while the robot is being
  shown off, no longer pulls the robot out of its corner. Nothing else
  changes.


## 3.24.0 — 2026-11-21

Pilot's own welcome for CyberLogix, a short sensor setup page, and smaller
summary tiles on a phone. No price or plan term has changed.

- **Pilot speaks fridge.** Its window now says "Your fridge-alarm helper",
  and its first buttons are what a café asks most: **Which fridges need
  me?**, **What does this alert mean?**, **Is the food still OK?**, **Add a
  fridge** and **Add my AI key**. Signed in, Pilot answers them from your
  own fridges (and asks before it adds anything); on a public page it says
  where to look, since it can't see anybody's fridges there. The page's own
  suggestions sit under them. Its key settings no longer offer picture or
  video keys, which CyberLogix has no use for. A question asked before
  there is a key waits in the box and is sent the moment a key is added.
- **Pilot core 1.2.0**, the same files as the MTRX Horizyn site. When every
  corner of the screen is busy, the robot now shrinks into its corner by the
  core's own setting; 3.23.0's stylesheet fix for that is gone. It steps
  back while the phone's Menu is open.
- **Setting up sensors fits a phone.** Each sensor guide on /help/sensors
  is a fold you open, and "What you need" shows its first lines with the
  rest behind **More** on a phone: about 2,500px on a phone, from about
  14,200. A link to one guide (/help/sensors#monnit) still lands on it and
  opens it, and opening one puts its name in the address, ready to send.
- **The summary tiles are a compact two-column grid on a phone**, each
  figure on one line with its words ("1 of 1 under watch"): about 280px at
  375px wide, from about 530.


## 3.23.0 — 2026-11-21

What the latest strict review found, fixed. No price or plan term has
changed.

- **No "Nothing is spoiling" while a fridge is warm.** After **Close it
  anyway**, /today, the fridge's card and Problems say who closed it, when,
  how warm it is now and when we alert again: "Closed by hand by Maya at
  5:48 PM. Still 47.6°F. We'll alert again at 6:08 PM, or at once if it
  reaches 56°F." While any fridge is out of range, /today's headline names
  it instead of saying nothing is spoiling.
- **A reading far past the limit ends the wait after a close by hand.** 15°F
  or more over the limit is never a door: it alerts everyone at once, even
  just after somebody closed the alert by hand. (If it was already that far
  out when they closed it, it alerts once it has come back under that line
  and gone far out again, or when the usual wait runs out.)
- **The "Open alerts" tile counts every alert that is not closed**, with who
  has it: "1 being handled by Maya". It said 0 while Maya was handling one.
  A fridge's own page counts the same way.
- **The screen turns into the alert as it opens.** The console and /today ask
  again just after a "we'll text at" time instead of up to 20 or 30 seconds
  later, and if that time has passed they say "It stayed out, so we are
  alerting now", never "we'll text at 5:47 PM" at 5:48. With a one-minute
  wait the words count down ("Watching for 40 more seconds") instead of
  "out for 1 minute, we alert if it stays out for 1 minute".
- **Times read "5:50 PM", not "05:50 PM"**, everywhere: the logs, the
  readings table, the audit trail and the proof report use the one shared
  formatter.
- **A lighter first day.** Until Getting started is done, the console is the
  checklist and your fridges, with everything else behind **More**; the
  summary tiles wait until then too. The business key has its own card in
  Setup instead of sitting in the form for adding a fridge. "Fetch from a
  sensor cloud" and the trial's "5 phone calls" are each said once. The
  sensor-cloud card is under **Advanced** for a small business. With no
  fridge yet, the list's search, filters and table view are not shown.
  Sign-up's **Something else** list ends with **Other / not listed**, for
  florists, caterers and the like, on the food fridge and freezer limits.
- **The Fridges tab counts fridges** (it said 2 for one: it counted the
  cards). The Alerts tab shows how many alerts are open, on a phone too.
- **What you pay on a trial shows the plan that fits.** A one-fridge bakery
  sees Starter at $59 a month after the trial, not the $149 restaurant
  location price it would only pay on Growth. A display fix: every price is
  as it was.
- **Pricing fits a phone.** The rates, chain discounts, paying yearly, the
  plans and the extras are folds (open on a desktop), and the opening lines
  no longer repeat them: about 2,900px on a phone, from about 10,200.
- **Pilot stays on the screen.** When every corner is busy, the robot now
  shrinks into its corner, 16px from each edge, instead of hanging half off
  the screen. Done in CyberLogix's own stylesheet; the shared core is
  unchanged (docs/PILOT.md says what a core setting for it would look like).
  It also keeps off the Getting started card.


## 3.22.0 — 2026-11-21

What the latest strict review found, fixed. No price or plan term has
changed, and the alarm itself works as before.

- **An open alert comes first.** Signing in while an alert is open, or
  nobody has answered it, goes straight to the Simple view (/today), where
  **I'm on it** and **It's fixed** are the first thing on the screen. The
  console pins a red **Needs you now** bar under the top bar on every tab,
  with the fridge, how warm, for how long and the two buttons, until it is
  dealt with.
- **"It's fixed" only closes what is fixed.** If the fridge is still out of
  range it says so ("It's still 48°F. We'll close it when it's back under
  41°F."), keeps the alert open, stops the calls because you have it, and
  closes it by itself once the fridge is cold. **Close it anyway** is still
  there, with one line saying why: pick moved the food, called for a
  repair or door was open, or write your own. Every alert closed by hand
  records who closed it and that line, and the inspector's log shows both.
  After a close by hand, nobody is alerted about that fridge again until
  its usual wait has passed again, so nobody is texted 17 seconds later.
- **Every page tells the same story.** The fridge's card, Problems, /today
  and the new bar all use one "out since" (when it went out of range, not
  when the alert opened) and one way of saying how long. While we wait to
  see if a fridge stays warm, all of them say **Watching** and when we will
  text ("We'll text at 3:53 PM if it stays warm") instead of "BREACHING" on
  one and "within its limits" on another.
- **Easier setup.** Sign-up shows four plain choices (restaurant or café;
  shop; pharmacy; clinic) and **Something else** for every other trade. The
  add-a-fridge form takes the kind of business from your sign-up instead of
  asking (with a **Change** link), keeps Sensor ID and serial under
  **Advanced**, and no longer opens on data centres. The alert wait and the
  limit are changed on the fridge's own card, not in a browser pop-up.
  Sign-up, the front page and the console all say four steps.
- **Calmer words.** A new sensor says "Waiting for its first reading", not
  BREACHING, NO FORECAST, an orange "tuned" and a red OFFLINE. States are
  in plain sentence case: Fine, Watching, Too warm, No signal. Screens say
  "Rosa is on it", not her email address. The fridge with a problem comes
  first in the list. The texts-off notice is one plain sentence.
- **Shorter on a phone.** The front page is under half its old length on a
  phone: how it works, what you need, the trades and the plans wait behind
  a tap, and the insurer's report is said once, with the rest of the
  record. The empty gap in the sign-up page's left column on a desktop is
  gone.
- **Pilot core 1.1.1**, copied unchanged from the MTRX Horizyn site: it
  looks again for a free corner as the page scrolls and moves out of the
  way of a box being typed in. It keeps clear of the console's tabs, the
  Needs you now bar and the front page's first-screen facts; once a chat
  has started, the café suggestions come first; and the key settings say
  in one sentence what an AI key is and where to get one.


## 3.21.0 — 2026-11-20

What a strict review found, fixed. No price or plan term has changed.

- **A door opened for a minute no longer wakes anybody.** A fridge has to
  STAY out of range before anyone is texted: 20 minutes for a food fridge,
  30 for a freezer, 10 for a vaccine or lab fridge (15 for a vaccine
  freezer). Each unit can have its own wait (**Alert wait** on its card;
  0 texts on the first reading). A reading 15°F or more past the limit
  still alerts at once, and so does a sensor going quiet. The defrost
  rule and the guard against stretched defrosts work with it: a defrost
  that overruns is alerted on at once, not after another wait.
- **Back to normal before anybody answered: no call.** The alert closes on
  its own with a plain note ("Back to normal after 3 minutes, probably the
  door or a delivery"), the people texted get a short all-clear, and the
  call that was due is cancelled. An alert somebody took is still theirs
  to close.
- **The Simple view puts live alerts first.** "Needs you now" at the top,
  with the fridge, the temperature, how long, and **I'm on it** and
  **It's fixed** buttons. It can no longer say "Everything is fine" while
  an alert is open. The explanation is folded underneath.
- **Readings are kept for 13 months.** Every reading for 30 days, then each
  hour's lowest, highest and average reading until it is 13 months old.
  The inspector's log, the compliance report, the proof report and each
  fridge's daily history read all of it, and **Delete everything** deletes
  all of it. (It was the newest 500 readings, under two days.) Two new
  settings for whoever runs the server: `CYBERLOGIX_KEEP_DETAIL_DAYS` and
  `CYBERLOGIX_KEEP_READINGS_MONTHS`. The database is bigger: see
  docs/LOAD-TEST.md.
- **Easier setup.** Sign-up lists each trade once. "Fridge or freezer?" is
  a choice you make, guessed from the name where it says ("walk-in
  freezer", "milk fridge"). The sensor guide starts with the no-coding way
  and a "We'll help you set it up" email link; the technical detail is
  further down.
- **Plainer words.** "Too warm: 43°F (limit 41°F)", "about 1 minute",
  "Your fridge", "Fridges and freezers online"; the in-range percentage
  waits for a day of readings; sign-in says what it is for. Calls are
  promised only on the plans that make them, and the forecast only where
  the plan has it. The plan box says plainly that a 12-month plan, billed
  monthly, can still be cancelled any time. The front page's food and
  medicine list no longer lists wine storage or trucks (they are on /for),
  and the October 2026 attack links to the report.
- **Shorter on a phone.** Long sections of the front page, and most cards
  of a new account's console, wait behind **More**.
- **Pilot core 1.1.0**, copied unchanged from the MTRX Horizyn site: a
  smaller robot on phones, the moving robot, and it keeps clear of alert
  banners and the buttons that answer an alert. Its first suggestions are
  written for a café.


## 3.20.0 — 2026-11-20

Pilot, the MTRX Horizyn assistant, comes to CyberLogix. No price has
changed, and alerts work exactly as before.

- **Pilot, on your own AI key.** The round robot in the corner of the
  front page, pricing, help, the industry pages, the demo, the console and
  the Simple view. Tap it to chat. It runs on your own key from Anthropic,
  OpenAI, Google Gemini or another compatible service, straight from your
  browser: we never see the key, the chat or the answers, and your AI
  provider bills you. It looks and works the same as on the MTRX Horizyn
  site. It isn't on proof pages, error pages or the operator's book.
- **It knows the product.** How alerts and the calls after them work,
  the 41°F fridge and 10°F freezer limits, what sensors you need, the
  set-up steps, the plans from $59, the trial's 5 calls, proof reports,
  the Simple view and the Advanced console, what happens if the power or
  internet goes off, and an honest list of what CyberLogix does well
  (no other company named).
- **It can help in the console.** Signed in, ask "what's warm now?",
  "show open alerts", "what does this alert mean?", "is the food still
  OK?" (the same careful rule of thumb, with its note that it is not a
  ruling) or "explain this page". It can also acknowledge an alert, mark
  one fixed, add a fridge or freezer (it asks which) or make a proof
  report, **only after you press Allow**, and with your own permissions.
  It can't change your plan, delete anything, change who gets called, or
  send texts or calls.
- **Your own AI key for the alert line.** An owner can save the
  business's Google AI Studio (Gemini API) key under Setup, "Your AI key for alert
  wording". The one line of each alert that says what to check first is
  then written on your key, for your alerts only. It is stored encrypted,
  shown only as its last four characters, never written in our logs, and
  can be removed or tried. If it fails or is slow, the alert goes out on
  time with the plain wording. A new setting,
  `CYBERLOGIX_KEY_ENCRYPTION_SECRET`, must be set on the server for this;
  without it the card says why and hides the form.
- **Agreements 2.8.** The privacy statement now says what Pilot sends and
  to whom, and how a saved AI key is kept and used.
- The security policy lets the browser reach only the AI providers Pilot
  offers (the same list as the MTRX Horizyn site), allows a video Pilot
  made to play, and lets the microphone be used for Pilot's voice input
  on this site only.


## 3.19.0 — 2026-11-19

What an honest review of the product found, fixed. No price has changed.

- **A healthy fridge no longer alarms.** A restaurant's walk-in cooler
  was given a freezer's 32°F limit, so a correct 37°F reading opened a
  critical alarm. The add form now asks **Fridge or freezer?**: a food
  fridge alarms over 41°F and a food freezer over 10°F (vaccine and
  specimen units get their own ranges), and that limit is saved on the
  unit. A restaurant unit added without an answer gets a fridge's 41°F.
  The demo uses the same limits as the product, and the restaurant page
  says 41°F for fridges and 10°F for freezers. **Units you already have
  keep the limit they were alarming on** (32°F for a restaurant unit with
  no limit of its own) until you change it; nothing moved by itself.
- **We say plainly that we do not sell sensors.** The pages used to say
  "its own separate sensors" and "a small battery-powered box". The front
  page, the pricing page and the sensor help page now have **What you
  need**: which wireless sensors work (ones that can send to a web
  address, or whose maker's cloud we can read, such as Monnit and
  SensorPush), roughly what they cost, and the set-up in six steps. No
  shop is linked.
- **What happens if the internet or power goes off** is said on the front
  page and the pricing page: after 30 minutes with no readings we text
  everyone on call, and our alerts still go out from our servers.
- **"Protected" only once readings arrive.** Getting started is four
  steps now: add a sensor, add who gets alerts, **first reading
  received**, and a test alert. Nothing is called protected before the
  sensor has reported.
- **Calls are only promised where they happen.** The console's Who gets
  called card (now "Who gets alerts" on Starter), the escalation preview,
  the Simple view and the proof report for your insurer mention phone
  calls only when your plan includes them. **The free trial can now try
  the call:** 5 alert calls in all (about a minute each), then texts only,
  and every screen says how many are left.
- **No plan changes without a yes.** Moving to a paid plan shows the plan,
  the price, that it is a 12-month plan, what cancelling means and your
  trial days left. Nothing changes until you press **Yes, move**, and the
  server refuses a change that was not confirmed.
- **A small café sees a small console.** On a trial or Starter with a few
  units, the console opens on the Simple view once you are set up, and
  the tools for bigger estates (price quotes for chains, meeting notes,
  staff licences, spending limits, the record's fingerprints, the business
  key, the estate add-ons list) wait under a new **Advanced** tab. A
  search still finds everything. Delete everything is at the bottom of the
  page, away from the add form; the cloud, OmniArmor, password and to-do
  forms are styled; the two columns are about the same length.
- **One price story.** The front page, the plans and the console header
  all start "From $59 a month" (Starter). Each plan lists what it gives,
  the extras say they cost extra, and the four plans sit in one row.
- **The businesses that sign up are first.** Sign-up offers Restaurant or
  café, Shop or grocery, Pharmacy and Clinic first. The front page shows
  food and medicine; data centres, hangars, yachts, solar and growers are
  on /for. "CyberTech Data Centers" is now "Data centers".
- **No more overclaiming.** "Loss avoided" counts only a real failure
  caught in time: answered within two hours, out of range for at least 15
  minutes and at least 5°F warmer than normal. A false alarm is not a
  $15,000 save. The proof report shows the hours watched beside the
  percentage online, and no percentage at all for under an hour.
- **A defrost stretched on purpose still alerts.** Attackers in a real
  2026 incident stretched defrost cycles to hold off alarms. A defrost
  much longer than the unit's normal ones, or longer than 45 minutes at
  all, now alerts.
- **Smaller fixes.** The restaurant page's "We format it as Health
  Inspector Log Formatter" now reads properly. The console no longer asks
  for the forecast on a plan without it. "Mark it fixed" in the demo
  updates at once. The front page has a menu on phones and its sections
  show without scrolling. The operator's page (/book) is a plain "page
  not found" to the public. The help says "Press Add it". Alert and report
  numbers count your own (INC-3-QHKX), not everybody's; old numbers still
  work. Codes in the console are words. "Nobody finds out until seven"
  everywhere.

## 3.18.0 — 2026-11-19

Fast and solid: if alerts stop, you hear about it, and the console opens
fast on a bad phone signal.

- **You are told when alerts stop flowing.** The app now watches its own
  alarm path, from a thread of its own: readings arriving from anybody,
  the alert job running, and texts, calls and alert emails getting
  through. When one stops it emails `CYBERLOGIX_OPERATOR_EMAIL` and texts
  the new `CYBERLOGIX_OPERATOR_PHONE`, once, and again once it is fixed,
  even across a restart. One business's wrong phone number or broken
  chat hook does not count as an outage. The daily digest lists anything
  still wrong.
- **Two checks for an uptime monitor.** `/healthz` says the app is up.
  `/readyz` says whether alerts can get out right now: 200, or 503 with
  the reason in a sentence and the state of each part (database, alert
  job, readings, texts, calls, email). No names, numbers, versions or
  error messages, and cheap to ask every minute. Steps to set up a free
  monitor, and what each alert means, are in docs/OPERATIONS.md under
  "If the app is down".
- **The model can no longer hold an alert back.** The line in the alert
  saying what to check was waiting on the model with no time limit. A
  model service that took the connection and then said nothing held the
  alert text back indefinitely. It now gets 6 seconds
  (`CYBERLOGIX_AI_TIMEOUT_SECONDS`), then the alert goes out with the
  plain line. Every other outgoing call already had a time limit; the
  list is in docs/OPERATIONS.md.
- **No model name in the code.** `CYBERLOGIX_GEMINI_MODEL` has no
  default now. Set it to the model's name to turn the written lines on;
  unset, every message uses its template, as with no key.
- **The console opens fast.** Pages, scripts, stylesheets and JSON are
  compressed, and the files a page names carry a version so the browser
  keeps them. First open: 388 KB down to 109 KB, 8.2 s down to 2.9 s on
  a slow phone connection. Opening it again: 0.6 KB. An open console
  fetches the cards that rarely change every fifth poll, so it sends 8
  requests every 20 seconds instead of 28. Numbers in docs/PERFORMANCE.md.

## 3.17.0 — 2026-11-17

The first five minutes, for a restaurant owner.

- **See it live, with no account.** The landing page has a **See it
  live** button. It opens `/demo`: a console with four pretend units (a
  walk-in cooler, a freezer, a prep fridge and a bar fridge). A minute in,
  the walk-in starts to warm. You watch it go over its limit, the alert
  text go out, the calls start when nobody replies, and what replying 1
  does. It ends with **Start your free trial**.
- **The demo is pretend, and says so.** "Demo — pretend data" is at the
  top of every screen. It runs in your browser. Nothing is sent, nothing
  is saved and no account is made. The server only hands over the story
  and the words a real alert would use, and that is rate limited. The
  public copy on GitHub Pages now has it too (`docs/demo.html`).
- **No AI model name anywhere public.** `/api/health` used to say which
  model writes the alert wording, and the public demo copied that out to
  anyone with the link. It now says only whether that part is working.
  The demo builder refuses to build a page that names a model. The
  label on the console's meeting notes card that named the model now
  says "Written for you".
- **Getting started is three steps.** The checklist at the top of a new
  console is now: add your first sensor, add who gets alerts, send a test
  alert. Each one ticks itself, and the card goes when all three are done.
  "Add me" puts you on the alert list with the mobile you signed up with,
  in one tap. "Send a test" sends the test text from the checklist, with
  no "are you sure", because it says TEST and opens nothing. Adding a site
  is no longer a step; you can still add one under Setup.
- **No blank tabs.** Fridges, Alerts, Proof, Money, People and Licences
  each start with one sentence saying what will show there and a button
  for the next step, until there is something to show. Cards that were
  dead ends now offer the next step too (Bills, Claim packets, How you
  compare, and anything not on your plan). An empty "Devices knocking"
  card no longer shows up on the Fridges tab.
- **Plainer words on the way in.** Sign-up asks for a business name and
  "What kind of business?", hides the code box behind "Have a code?", and
  picks restaurant for you when you come from the demo. After adding a
  sensor, the key box says what to do next and links to the setup guide
  for each brand. The business key is marked as only for connecting other
  software. The "Twilio is not configured" banner says texts and calls are
  switched off, in words. The plain view no longer says "all 0 of your
  fridges are fine".
- **Phones.** The sign-up page had no side margin on a phone; it does now,
  and the form comes before the reasons. The landing page scrolled
  sideways at 360px wide (the plan buttons would not wrap); it does not
  now, and "Start a free trial" and "See it live" are on the first screen.
  In the console the last row of tabs no longer lets cards show through,
  only the tab bar stays pinned on a phone, card headings wrap instead of
  squeezing, buttons and boxes are bigger to tap, and checklist buttons
  land the card below the pinned bar.

## 3.16.2 — 2026-11-17

Follow-ups to the pre-launch review, and three decisions on how money and
pauses work.

- **Renewing during a pause, then coming back early, no longer gives free
  days.** The new contract started after the whole pause, and coming back
  early only shortened the pause on the old one. The pause now moves onto
  the new contract, so its first bill comes forward too.
- **A past year's yearly bill with mid-year additions cannot be voided.**
  Its replacement would have charged those additions again. The operator
  is told to issue a credit note instead. This year's bill can still be
  voided and re-issued as before.
- **The quote matches the contract.** `/api/billing/deal` now works out
  each year exactly as a signed contract bills it, and on a yearly plan
  gives two free months in every year of the term, not only the first.
  Its `total_contract_value_usd` is what the term really bills.
- **No bill is ever below $0.** Whatever the settings, discounts are cut
  back so a bill never owes the customer money, and the line says so. A
  bill that comes to $0 is marked paid at once.
- **A repair lead is charged only once it has gone.** If the email to the
  repair company cannot be sent, nothing is recorded or charged, nothing
  is left to go out later, and the business is told it did not go through.
- **Pausing is limited to 3 months a year.** At most 3 months paused in
  any 12, counting the time actually used. The Pause or cancel card says
  "You can pause for up to 3 months a year." and offers only what fits.
- **On a yearly plan, the offer to stay and the founding member code
  come off what the customer actually pays.** 20% off 3 months' worth is
  now 20% of 3/12 of the yearly price ($74.50 on a $1,490 year), not of
  three list-price months. The founder line says "of the yearly price".
- **Partner refunds take back only the share of what was refunded.** A
  part refund takes back the share of that part; a full refund, the whole
  share of that payment. The business's later payments keep earning its
  partner as usual. The operator's refund form takes an invoice number
  and an amount.
- **Documented:** a switched-off insurance partner keeps earning on the
  businesses it already referred, for the months its share runs.

## 3.16.1 — 2026-11-17

Fixes from a review of 3.13 to 3.16 before launch.

- **A voided yearly bill no longer charges an added location twice.**
  When a location or units were added part-way through a paid year, they
  were billed on their own mid-year invoice. If the year's invoice was
  then voided (a wrong PO, say) and issued again, the new one charged the
  whole year at the bigger size, and the mid-year invoice still stood. The
  re-issued invoice now leaves out what the mid-year invoice already
  charges, on a line that says so, and comes to what the voided one did.
- **A pause no longer skews the charge for a location added on a yearly
  plan.** The rest-of-the-year charge was worked out over a year made
  longer by the pause, so a location added after a pause was charged too
  little, and one added just before a pause was charged for the paused
  months too. Paused days now count on neither side.
- **"Get a repair quote" tapped twice at once sends one lead.** Two taps
  in the same moment both got past the "already sent" check, so the unit
  went to two repair companies and both were charged a lead fee. The
  check and the sending now happen together; the second tap is told the
  unit was already sent.
- **A proof of monitoring report cannot be re-sealed from the database.**
  With `CYBERLOGIX_PROOF_REPORT_KEY` set, a report that claimed to be
  sealed with the database's fallback key was still checked with that
  key, so anyone able to edit the database could change a report's
  numbers, write a key of their own and re-seal it as genuine. With the
  setting on, only a seal made with it is trusted; anything else reads
  "Cannot check". Without the setting nothing changes.
- **A test that failed from the 17th of each month** (a monthly report
  held back for a late bill) now measures lateness from the day the
  report runs, not from today.

## 3.16.0 — 2026-11-15

Founding member codes, on our own invoices.

- **A founding member code.** The company site's early-access list
  promises founding members a launch discount by a code. Our billing is
  our own invoices with payment links, not card-processor checkout, so a
  processor's promotion code has nothing to attach to here. The code is
  taken as one of our own invoice lines instead (`founders.py`).
- **What it gives:** 20% off the first 3 monthly invoices, as a line of
  its own on each ("Founding member: 20% off your first 3 months (month 1
  of 3)"). On a yearly plan it is 20% of 3 months' worth, taken once on
  the first yearly invoice, and the line says so. The percentage is of the
  recurring lines after any chain discount, the same base as the offer to
  stay.
- **Where it is entered:** the code box at sign-up, which already takes a
  friend's or a partner's code, or later on the console's Money tab (the
  Bills card), by an owner, before the first paid invoice. Entered after
  an unpaid first invoice, it starts with the next one. Case and spaces
  do not matter.
- **Limits.** Once per business, ever. Never on the same invoice as the
  offer to stay: when both would apply, the bigger line goes on, and the
  other is not used up by that invoice. A last day to enter it can be set;
  a business that entered it in time keeps the discount after it.
- **Off unless set.** New settings `CYBERLOGIX_FOUNDER_CODE` (empty: off,
  and nothing is shown), `CYBERLOGIX_FOUNDER_PERCENT` (20),
  `CYBERLOGIX_FOUNDER_MONTHS` (3) and `CYBERLOGIX_FOUNDER_UNTIL` (a
  YYYY-MM-DD date, optional). Switching the code off stops new codes; a
  discount already given carries on.
- **The numbers.** Each code entered is counted with no business named,
  and the Money tab of `/book` shows founder codes used in the last 30
  days and ever.

## 3.15.0 — 2026-11-15

Repair partners, pause instead of cancel, and pages for seven more trades.

- **Get a repair quote.** When the pattern check calls a unit failing (warm,
  not a defrost or a door, and not back down) or the forecaster sees it
  drifting warm towards its limit, its card in the console offers "Get a
  repair quote". Nothing is sent until the business reads a confirm
  screen showing exactly what would go, picks the contact (a phone, an
  email, or both) and the address, and ticks the box. Operators and owners
  can send; a viewer cannot.
- **A lead holds four things, nothing else:** the business name, the
  contact chosen, the address, and a plain summary of the problem (fridge
  or freezer and its name, what we saw, since when). No sensor, readings,
  keys or account access. The lead email is blanked from our mail log once
  sent, and logs mask the contact.
- **One repair partner per lead, in turn.** It goes to one approved,
  switched-on partner whose ZIP or postcode prefixes or cities cover the
  address; whoever has waited longest goes first. At most one lead per unit
  every three days. Nobody covering the address means nothing is sent.
- **Repair partners apply** at `/repair-partners` (rate limited, 3 a caller
  an hour). Applications are mailed to `CYBERLOGIX_OPERATOR_EMAIL`; the
  operator approves them on the Partners tab of `/book` and sets their
  areas. Each partner gets a key for their dashboard at
  `/repair-partners/dashboard`: their leads and what they owe.
- **A fee per lead, billed by hand.** Each delivered lead is owed at the
  partner's fee: new setting `CYBERLOGIX_REPAIR_LEAD_FEE_USD` ($35), kept
  with each partner when approved. A partner can mark a lead bad within 7
  days; the operator refuses it (no charge) or keeps the charge. The
  operator emails partners a statement and records their payments.
  Nothing moves money. Every page says we do not do repairs and do not
  vouch for any technician.
- **Pause instead of cancel.** The console's Money tab has a Pause or cancel
  card: pause for 1, 2 or 3 months, the one-time offer to stay, and Cancel
  my plan right below, one press as before. During a pause the next bill
  and every one after move later by exactly the pause, so nothing is billed
  and the days already paid for are kept; readings are kept and nobody is
  texted, called or emailed about a unit, and the console says so at the
  top in red. It ends on its own on the date chosen, with a reminder
  email three days before. Coming back early, or cancelling while paused,
  gives back the unused part.
- **The offer to stay:** 25% off the next 2 months, as a line on each of
  those invoices, once per business ever. New settings
  `CYBERLOGIX_SAVE_OFFER_PERCENT` (25) and `CYBERLOGIX_SAVE_OFFER_MONTHS`
  (2).
- **The numbers.** Pauses, saves and cancels are counted with no business
  named, and shown on the Money tab of `/book`: paused now, and each in
  the last 30 days and ever.
- **Pages for seven more trades** at `/for/florists`, `/for/breweries`,
  `/for/ice-cream-shops`, `/for/butchers`, `/for/school-cafeterias`,
  `/for/vaccine-clinics` and `/for/grocery-stores`: the risk, what we do,
  and the price that applies (the restaurant rate and Starter for food
  shops, the pharmacy rate for a vaccine clinic, "Custom pricing — ask for
  a quote" for florists and breweries). Rendered on the server with their
  own titles and descriptions, listed on `/for` and in the sitemap, as is
  `/repair-partners`.
- **Agreements 2.7.** One sentence in the privacy statement: if you ask for
  a repair quote, the one repair company it goes to gets your business
  name, the contact and address you chose and a short note about the
  problem, and nothing else.

## 3.14.0 — 2026-11-14

Proof of monitoring for insurers, and a partner programme for brokers and
insurers.

- **Proof of monitoring report.** An owner can make a one-page report for
  any location and month (console, Proof tab, or `POST
  /api/proof-reports`): the sensors watched and how much of the time each
  was online, every temperature alert and how fast somebody acknowledged
  it, the longest gap in the data, and who gets alerted by role only (no
  names, phone numbers or emails). It opens on its own page to print or
  save as PDF.
- **A link anyone can check.** Each report has a verify code (80 random
  bits) and a link to `/verify/<code>`. That page says whether the report
  is genuine and unchanged, and shows only the business name and the
  headline numbers. The report is frozen and hashed when it is made, and
  the hash is sealed (HMAC-SHA256) with the server's key, so an edited
  report or a made-up code reads "changed" or "not found". An owner can
  switch a link off, and it then says so. The page and its API are rate
  limited (30 checks a caller in ten minutes).
- **Gaps in data are written down as they happen.** Every silence of 10
  minutes or more is kept when it ends, so time online and the longest gap
  no longer depend on how many readings are kept. Time before this version
  is not counted, and a report says so.
- **Insurance partners.** Brokers and insurers apply at
  `/insurance-partners` (rate limited, 3 a caller an hour). The
  application is mailed to `CYBERLOGIX_OPERATOR_EMAIL`, and the operator
  approves it on the new Partners tab of `/book`. An approved partner gets
  a partner code (`PARTNER-XXXX-XXXX`), a sign-up link and a dashboard
  key. A business that signs up with the code gets the same longer trial
  as a friend's referral.
- **Revenue share, recorded as owed.** A partner earns 10% of what each
  business they referred pays us for its first 12 months from its first
  payment, on money that arrived, to the cent. A late charge, money over
  an invoice's total and a business a reseller looks after earn nothing;
  a refund takes the share back. The operator records payouts by hand;
  nothing moves money. New settings:
  `CYBERLOGIX_INSURANCE_PARTNER_SHARE_PERCENT` (10) and
  `CYBERLOGIX_INSURANCE_PARTNER_SHARE_MONTHS` (12), kept with each partner
  when approved.
- **Partners see names and plans only.** Their dashboard
  (`/insurance-partners/dashboard`) shows the businesses that joined with
  their code by name and plan, what they earned and what was paid. The
  partner key opens nothing else; the only window onto a business's
  fridges is a report link the business chose to share.
- **A section on the front page** for insurers and brokers, in plain
  words: show your insurer proof that your fridges are watched 24/7. It
  says we are a monitoring service, not an insurer, and promises no
  discount.
- **Agreements 2.6.** The privacy statement says, in two short paragraphs,
  that a partner whose code a business used sees its name and plan and
  nothing inside, and that a report is seen only by whoever the business
  gives its link to.
- **New setting `CYBERLOGIX_PROOF_REPORT_KEY`**, the seal's key. Unset, a
  key is made once and kept in the database. The Render blueprint and the
  runbook generate one.

## 3.13.0 — 2026-11-14

Yearly plans at two months free, and chain discounts anyone can see.

- **Pay yearly: 12 months for the price of 10.** A year paid up front is
  ten times the monthly price ("2 months free", about 16.7% off), on
  everything recurring: Starter ($590 a year), each restaurant ($1,490),
  each pharmacy ($1,990), extra units ($150 a year each), the Kitchen
  Safety Bundle and the other extras. One invoice for the year, with the
  two free months on their own line, then nothing until it renews.
- **It replaces the 10% annual prepayment discount.** That was a setting
  (`CYBERLOGIX_ANNUAL_PREPAY_DISCOUNT_PERCENT`, now ignored) quoted as
  "10% off that year". There is one yearly offer now, everywhere. A
  contract that took the old prepay is a yearly contract and renews at
  ten months for twelve, which costs it less.
- **Added part-way through a paid year?** A location or units added
  mid-year are billed at once, for the rest of that year at the yearly
  price, on one small invoice. Taking something off refunds nothing, and
  putting it back is not charged twice.
- **Renewal reminders** 30 and 7 days before a yearly plan renews, each
  sent once, with what the next year will cost.
- **Switch between monthly and yearly at renewal.** From the contract
  card in the console (or `POST /api/contracts/billing-interval`); the
  switch starts when what has been paid for runs out. A renewal can also
  switch.
- **Cancelling, plainly:** nothing more is billed, the service carries on
  to the end of the month or year already paid for, and what was paid is
  not refunded. Said at checkout (the contract form), on the pricing page,
  the help page, sign-up and in the agreement; the cancel response gives
  the date the service runs to.
- **Chain discounts, self-serve:** 10% off each restaurant or pharmacy
  location from 5 locations, 20% off from 20, counted together. On its
  own invoice line ("Chain discount (20 locations): −20%"), from the next
  invoice, with nothing to sign. Location prices only: not Starter, not
  the $15 extra-unit fee, not the extras. No chain pays more than a
  bigger one, so 18 or 19 locations pay the 20-location price. Yearly is
  worked out on the discounted price: 20 restaurants are $119.20 each,
  $2,384 a month or $23,840 a year.
- **One volume discount.** The enterprise ladder (2.5% off for every ten
  units, up to 10%) is gone; volume contracts use the chain tiers, and a
  business on a contract is billed from the contract alone, so nobody
  gets two discounts. Every contract price that changed went down.
- **The pricing page** has a monthly/yearly switch on the calculator, the
  chain discount on the calculator's lines, a "Paid yearly" column, a
  chain table for restaurants and pharmacies, the worked example (worked
  out from `pricing.py`, not typed) and a yearly panel with the
  cancellation rule. The help page has a new question, "Can I pay yearly,
  and what if I cancel?", and the chain discounts under "What does it
  cost?". The sales sheets, sign-up, the console's bill and contract
  cards, the price list API and the margin report say the same.
- **Agreements 2.5.** The subscription agreement now says how paying
  yearly works and what cancelling does. No prices are quoted in it.

## 3.12.2 — 2026-11-14

- **The real address, cyberlogix.mtrxhorizyn.com.** DEPLOY.md, the
  README, the staging, operations, alerts, partners, OmniArmor and sensor
  guides, `.env.example` and the comments in `render.yaml` now name it
  instead of a placeholder, with `help@cyberlogix.mtrxhorizyn.com` for
  customers and `no-reply@cyberlogix.mtrxhorizyn.com` for sending. The app
  still reads every address from its setting (`PUBLIC_BASE_URL`,
  `MAIL_FROM`, `CYBERLOGIX_SUPPORT_EMAIL`), and the in-app sensor guide
  still uses the address it is served from. `CYBERLOGIX_ALLOWED_ORIGINS`
  stays empty: MTRX Horizyn's console asks from its server, not a browser.

## 3.12.1 — 2026-11-14

- **The rate card is only for signed-in businesses.** The two price
  lookups behind the console's chain calculator now need a business key.
  The custom trades show "ask for a quote" on every public page, and these
  addresses no longer give their rates to anyone who asks.
## 3.12.0 — 2026-11-14

New, lower prices; no setup fee; a quote for every trade but two; and
signed Kitchen Safety Bundle reports, so the bundle can include
OmniArmor Pro.

- **Starter, $59 a month** (was $79). Still one location and up to 3
  units, with everything else as before.
- **Restaurants, $149 a month per location** (was $249), for up to 10
  units at that location. **Each unit past 10 at the same location is
  $15 a month**, on its own invoice line ("2 extra units past 10 at a
  location, $15 each"): about what each of the first ten costs, rather
  than a second location for one more fridge. The allowance is per
  location, so 11 units at one shop and 9 at another is one extra unit.
- **Pharmacies, $199 a month per pharmacy** (was $1,299), billed per
  pharmacy with the same 10-unit allowance. It used to count every
  fridge as a "pharmacy", the bug restaurants had before.
- **No setup fee**, on any plan (was $1,500 a site). Gone from invoices
  and a contract's first bill, the deal, the pricing page, the help
  page, the sales sheets and the docs.
- **Every other trade is "Custom pricing — ask for a quote"** on the
  pricing page and its calculator, the front page's sector cards, the
  industry pages, the sales sheets, the help page and the public
  catalogues, with a **Talk to us** link (a mail to the support address,
  also printed as text you can copy). Their rates stay in `pricing.py`,
  so businesses already on them are invoiced exactly as before. The
  calculator says "Ask for a quote" instead of adding up a trade it has
  no price for, and asks how many units each location has so it can add
  the $15 ones.
- **Businesses already on the old prices pay the new ones from their
  next invoice.** Invoices already sent are not changed. A restaurant
  that signed up before the change and has more than 10 units at a shop
  never pays more than its old $249 for that shop.
- **The Kitchen Safety Bundle stays +$29 a month per location, and now
  includes OmniArmor Pro for that location.** OmniArmor waives its Pro
  fee for a workspace whose daily reports arrive signed by a CyberLogix
  server: every report now carries `X-CyberLogix-Signature:
  t=<unix seconds>,v1=<hex HMAC-SHA256(secret, "<t>." + body)>` over the
  exact bytes sent, keyed with the new `KITCHEN_BUNDLE_SECRET` setting
  (the same value on both apps). Unset, no header is sent and reports
  work as before.
- The agreements quote no price or setup fee ("Prices are on your
  order"), so their text and version (2.4) are unchanged.

## 3.11.0 — 2026-11-13

Three ways to earn: a $79 Starter plan, "bring a friend" referrals, and
the CyberLogix side of the Kitchen Safety Bundle with OmniArmor.

- **Starter, $79 a month.** One location and up to 3 fridges or freezers,
  for a small cafe or shop's first yes. Texts, the site-wide alert, the
  inspector's log and the monthly report are on it; phone calls and the
  forecast come with Growth. A real plan beside the others
  (`PLAN_TIERS["starter"]`), priced in `pricing.py`, with no setup fee.
  The fourth unit, a second location, or a unit on another trade's limits
  is refused with a sentence that names Growth and says nothing has been
  charged. Invoices bill one flat line; a move to Growth part-way through
  a period bills, on the next invoice, the rate card less Starter for the
  days after the move, and nothing for the days before. The pricing page,
  its calculator (still tested against `pricing.quote_monthly`), the front
  page's plans, sign-up, the help page, the restaurant sales sheet and the
  console's What you pay card all show it from the code.
- **Bring a friend.** Each business has a referral code and link (Money,
  Bring a friend, owners only). A business that signs up with it gets a
  30-day trial. When it pays its first invoice in full, the referrer gets
  one month free on one location, as a credit on its next invoice. Not for
  yourself or a business that shares a person with yours, once per
  business, nothing for a part payment or a business that cancelled first,
  withdrawn if the payment is refunded (the operator records that on
  /book), and at most 12 a year. A business a reseller partner manages
  earns its partner the commission instead of anyone a referral credit.
  The console shows who joined by business name only, and what was
  earned; the monthly report says so too.
- **Account credit,** which did not exist: a credit comes off the next
  invoice as its own line, never below zero, carries what is left, pays a
  $0 invoice outright so nobody is chased for it, and is given back if
  the invoice it was used on is voided.
- **The Kitchen Safety Bundle, +$29 a month per location,** free on the
  trial. The owner pastes OmniArmor's address and connection key (Setup,
  OmniArmor connection); the key is stored encrypted with AES-GCM under
  the new CYBERLOGIX_CREDENTIAL_KEY setting and never shown again. After
  each site's day ends, one combined report goes to OmniArmor exactly as
  its contract describes: units in range all day, each breach with the
  role that acknowledged it and what was done as fixed codes (never a
  name), the warmest reading, and a link to that day's inspector log.
  429 and 5xx are retried with backoff, respecting Retry-After; each day
  is claimed before it is sent, so it goes once, and again only as a
  correction when what it says has changed. "Last sent 2026-11-12 · OK"
  on the card, a "Send a test report" button, and one email to the owners
  when two days have not got through. The tests send every report through
  OmniArmor's own validation, ported. docs/OMNIARMOR-CONNECTION.md has it
  all.

## 3.10.0 — 2026-11-13

A site-wide alert when many units warm up at once, and a section on the
landing page about fridge controls being taken over.

- **The site-wide alert.** When 3 or more units at one site (or half of
  a site's units, never fewer than 2; 2 at night) start warming within
  20 minutes of each other, or 4 units across 2 or more of a business's
  sites (3 at night), the sweep raises one urgent alert on top of each
  unit's own: "Possible site-wide problem at Main Street: 5 of 7 units
  warming at once. Power cut, open door or tampered controls? Check now."
  It goes straight away to the whole on-call list for those sites and to
  the business's own number, by text, email and, on plans with calls, a
  call to every one of them with no ten-minute wait. Quiet hours do not
  hold it back. It uses the same send path, so spend caps, re-sends and
  outage handling apply, and it is claimed once, so two sweeps at once
  send it once.
- **It is not fooled by a defrost or an outage.** A unit in its own
  learned defrost, or whose defrost is due, is not counted; a defrost
  switched on hours early is. Sensors that have gone silent never count,
  and when half of a site's sensors go silent together it is treated as
  an outage and left to the quiet-sensor text. Another business's units
  never count.
- **"1" acknowledges it,** from anyone it reached including the owner,
  and so do the keypress and the Acknowledge button. Acknowledging it
  also acknowledges the open alerts of the units in it, so one answer
  stops every call for that site.
- **Shown as its own thing:** a red banner above everything in the
  console listing the units, a "Site-wide" card in the incident feed, its
  own section in the inspector's log, and its own lines in the monthly
  summary. It is never counted as an extra excursion.
- **Every figure is a setting** (`CYBERLOGIX_GROUP_ALERT_*`), explained in
  docs/ALERTS.md, and the help page has a new question about it.
- **The landing page** has a section, "Your fridges can be hacked. Your
  alarm shouldn't be.": in October 2026 attackers took over the fridge
  controls at hundreds of supermarkets in France; CyberLogix watches with
  its own sensors and only ever reads, so it still sees the warming and
  cannot be used to change a fridge. It says plainly that it cannot stop
  an attack: it finds out in minutes and calls your team. The restaurant
  and pharmacy pages carry one line saying the same.

## 3.9.0 — 2026-11-03

Server errors reported to one inbox, privacy-friendly usage counts, one
look for every email, and the plan and support address on the About card.

- **A server error is emailed,** if CYBERLOGIX_ERRORS_EMAIL is set: the
  time, the version, the method and route, the error, the reference the
  error page showed, and the stack trace. Never the request body,
  cookies, headers, the caller's IP, or anybody's email address or phone
  number. One email per distinct error an hour and at most 20 a day,
  counted in the database. The fault list is unchanged, and now also
  takes keys and tokens out of the error messages it keeps; before, an
  error message that quoted a key kept it.
- **Daily usage totals** for the operator: sign-ups, sensors added, test
  alerts, alerts acknowledged (by button, text reply and keypress),
  inspector's logs and help page views. Numbers per day, nothing about
  who, deleted after 400 days. In /book under Health, at
  /api/admin/usage, and in /api/stats for MTRX Horizyn's console. The
  privacy statement says so (version 2.4).
- **Every email has a plain-text part and an HTML version** in one
  600px column, made from the same text, with the "CyberLogix is a
  product of MTRX Horizyn" footer once. Before, only the monthly summary
  had an HTML part, and it left out the alerts its text listed.
  Licence reminders and the operator's digest now say where to change
  them; marketing mail keeps its unsubscribe link; alerts, bills and
  password resets say they cannot be switched off.
- **The About and help card shows your plan** and, when the deployment
  sets one, the address to write to for help, beside the version and
  the link to /help.

## 3.8.0 — 2026-11-03

A sheet to print for each industry, an API reference that needs no CDN,
partners set up end to end, and the runbook brought up to date.

- **A one-page sheet for every industry,** at /for/<industry>/sheet and
  linked from each industry page: the problem, the fix, where the alarm
  is set, what the text, email and call say, the prices and the free
  trial. Every figure on it comes from the code that charges and alerts,
  and it prints on one side of A4 or Letter.
- **The pricing page names the one-time setup charge** on a contract's
  first bill, and that terms longer than a year rise each year. Both were
  on the bills and on no page a buyer reads first.
- **An API reference at /developers,** linked from the help page: every
  endpoint a customer can call, the key it needs, its parameters and an
  example body, built from the routes on the server. It loads nothing
  from elsewhere and runs no script, so it works where /docs and /redoc
  are blank. Routes only we can call are not listed, and no key is shown.
- **Partners can be set up from start to finish.** The operator can find
  a business's account ID by its name or email, which attaching it to a
  partner needs and nothing showed before. A business can see the name
  of the partner that looks after it. docs/PARTNERS.md is the whole job.
- **A staging copy that cannot reach real people:** docs/STAGING.md, and
  CYBERLOGIX_NOINDEX, which keeps a copy that is not the live one out of
  search results.
- **DEPLOY.md** now covers the Twilio reply webhook, the support address,
  growing the disk to 5 GB, the restore steps, the monthly summary, the
  demo account, rotations and quiet hours, and checking the version.

## 3.7.0 — 2026-11-03

Paying late never silences an alarm; a monthly summary for owners; five
businesses on one sign-in; how to set up every kind of sensor; a demo
account.

- **A late bill can no longer stop the monitoring.** Under a signed
  contract the licence ran out before the next bill was even due, and
  two weeks later readings were refused and nobody was phoned about a
  warm freezer. While a contract runs, the most an unpaid bill does is
  pause reports, at 45 days, as the agreement says.
- **The console says when a bill is late,** from the day it falls due,
  with a Pay now link for that bill and how long before reports pause.
  It no longer counts a contract customer down to an end date that
  stops nothing.
- **A card payment is listed once.** Paying through the pay link also
  put the same money on the unmatched-payments list, waiting to be
  credited a second time by hand.
- **A monthly compliance summary** goes to each business's owners in the
  first week of the month: units, readings kept, every time something
  went out of range with who answered and how fast, what is still open,
  and a link to the inspector's log for the month. Once per business,
  through restarts; with an unsubscribe link.
- **Signing in opens the business you had open last,** if you have
  several. The link in the monthly summary opens the right business.
- **Setting up sensors, step by step,** at /help/sensors and in
  docs/SENSOR-SETUP.md: your own device, devices that put the key in the
  body, Monnit, SensorPush, a vendor's cloud, and anything that sends
  JSON. Every address, header and field in them is checked against the
  code.
- **A sensor key works where its notice says.** The send-anything
  address now reads X-CyberLogix-Sensor-Key; a device set up as told was
  refused.
- **A new rotation puts the first person on call straight away.** Saved
  before the day's handover time, the last person in the list was on
  call until it.
- **A demo account:** `python demo_account.py --db PATH` seeds a made-up
  restaurant group into a new database, prints how to sign in, refuses a
  database with anything in it, and keeps its backups out of the live
  backup folder.

## 3.6.1 — 2026-11-03

- **Server logs keep people's details out.** Log lines about texts and
  calls show only the last four digits of a phone number, and a provider's
  error text has numbers and addresses blanked. A new trial and a failed
  sign-in log the email address shortened, the way mail log lines already
  did.

## 3.6.0 — 2026-11-03

Who is on call, on a screen; and four fixes from a careful read of the
last two days' changes.

- **On call now.** A card on the People tab, under Who gets called: who
  is on call now and until when, who is next, the next turns in the
  rotation's own time, who is in no rotation and so always on call, and
  each person's quiet hours. Owners and operators build, change and stop
  a rotation there and set quiet hours; a viewer sees it all and can
  change nothing. An empty rotation, or a muted person with turns, is
  named as a gap on the card.
- **A long-named unit's alert costs one text, not two.** A name cut
  short to fit was marked with "~", which a text message sends as two
  characters, so a full-length alert was billed as two. The text is now
  measured the way the network counts it.
- **Removing a location removes its rotation.** Its people were released
  to the whole estate but the rotation still held them to their turns,
  and it could not be stopped or its people put in another one.
- **A sweep that fails waits for the next one.** A pass that raised was
  followed at once by another, back to back, flat out (for example with
  the disk full); it now waits its minute like any other.
- **Phone numbers and email addresses stay out of the fault list.** A
  refused text or email names the number or address, and the fault list
  is kept until somebody clears it, past a business deleting everything.

## 3.5.0 — 2026-11-03

Alerts on time under load, through outages and after a restore.

- **Load tested.** 250 to 5,000 sensors reporting every minute, with
  console users refreshing: no failed or lost readings, and a bad
  reading's text goes out in milliseconds. What we measured, and when to
  move off SQLite, is in docs/LOAD-TEST.md.
- **A restart no longer needs four times the memory.** Readings load one
  at a time, and each takes about a quarter of the room it did, so a
  server that ran all day can start again on the same machine.
- **Backups cannot fill the disk.** A snapshot that would leave the live
  database without room is refused and reported, and snapshots can be
  downloaded, so copying them off the machine is one command.
- **A restore sends nothing twice.** Calls, texts, digests and reports
  already sent before a restore are not sent again, and sensors are not
  reported as gone quiet because the snapshot is old.
- **A call that fails is tried again**, 5 and 15 minutes later, while
  Twilio is down. The alert email waits out a mail outage and goes when
  the mail host is back. If the texts fail, the owner's email says so,
  and the owner is told once if no text ever got through.
- **Rotations and quiet hours.** Take turns on call, handing over at a
  local time, through clock changes. Quiet hours hold back texts to a
  person only while somebody else is awake to get them; a breach always
  reaches somebody.
- **Sweeps run on the minute and one at a time,** and the first one after
  a restart is within seconds.

## 3.4.0 — 2026-11-03

- **Reply 1 to say you have it.** Answering an alert text with "1" or
  "ACK" stops the calls. It only works from a number the alert went to,
  and only for that business's open alert.
- **Alerts say what matters first.** Which unit, where, how far out of
  range, what to check and how to answer, in one text message. The same
  alert goes to the business's email, and the phone call says the same
  things and "press 1".
- **A log for the inspector, in one click.** Pick the dates; every unit's
  temperatures, each time one went out of range and who answered it,
  ready to print or save as PDF.
- **Invoices print on one page,** with the period they cover.
- **Withdraw a join code** you gave to the wrong person, before it is used.
- **Safer pages.** No page runs script or styling written into it, so text
  that reaches a page cannot be made to run.
- The public demo has the help page too.

## 3.3.0 — 2026-11-02

Ready for the first customers.

- **Help when you need it.** A help page answers the questions customers
  actually ask: the trial, prices, how alerts escalate, the test alert,
  and how to download or delete your data. It is linked from the console
  and the front page.
- **A sensor gone quiet comes with steps.** When a sensor shows as
  offline, the console and the simple view link to a short list of
  things to check, in order.
- **A price calculator.** The new pricing page works out a monthly price
  from your sectors and how many units you have, using the same rate card
  the invoices use.
- **A first day that guides itself.** A checklist that ticks itself, and
  a test alert that texts your team without opening a problem.
- **Friendly error pages.** A wrong link shows a page that looks like the
  rest of the site, and a fault never shows its inner workings.
- **Found, and shared, properly.** Icons, link previews, a sitemap of the
  public pages, and private pages kept out of search results.
- **The version is shown** in the console and in the health check.
- The company name is MTRX Horizyn everywhere a person reads it, and the
  service runs on its own subdomain of the company's domain.

## 3.2.0 — 2026-11-02

Alerts you can rely on at 3am.

- A sensor that stops reporting gets the team a text, once.
- An alert text that fails is sent again; a roster change that would leave
  nobody to alert is warned about first.
- A freezer's own defrost cycle no longer wakes anybody.
- An outside scheduler can drive the sweep, and is itself watched.
- Slack, Teams and PagerDuty messages retry once and never hold up a call.
- Readings, forecasts and sector documents use the account's own unit.
- Billing fixes: a part payment, a late fee and a paid period now each
  count for exactly what they should.
- Customer guides in plain words: your data, and the tamper-evident vault.
- Tests on every sector, on two Python versions, with type checks on the
  money code.

## 3.1.0 — 2026-11-01

Safer, and yours to take away.

- One sign-in can run several businesses, with a switcher between them.
- Owners can download everything, or delete everything, themselves.
- Security reviews closed gaps between businesses, in sign-in, in billing
  and in webhook addresses. Keys are stored only as fingerprints, and an
  owner can replace a leaked one.
- Spending caps hold under load, and premium-rate numbers are refused.
- Request sizes are capped, and every package is pinned.
- The tests run on every push.

## 3.0.0 — 2026-10-25

The first release under the CyberLogix AI name: sensors and readings,
breach alerts by text and call, the operations console, its own limits
for each industry, billing and invoices, the tamper-evident record, and
the public front page.
