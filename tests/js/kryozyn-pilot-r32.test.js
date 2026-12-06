// Round 32 (3.55.0): an estate read whole. "2 shops, one has 3 fridges
// the other 12" was priced as 3 fridges and "3 sites now + 2 new ones with
// 8 fridges each" as the owner's 3 sites: each wording had been read by a
// parser of its own. Pilot now reads an estate once (est32), carries the
// last what-if through a follow-up that changes one count, asks by the
// year or changes the kind of unit, needs a concept route's own concept,
// compares the plan pair asked about, and reads the account's own "which
// site has the most fridges", readings out of range, the Money tab's
// roles, a call going out now and "heard from". In Node:
// `node --test tests/js/kryozyn-pilot-r32.test.js`. The pages and the
// scoring come from tests/js/pilot-harness.js; the estimates are held to
// pricing.quote_monthly over hundreds of generated wordings by
// tests/test_round32_estimate_grid.py.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const H = require("./pilot-harness.js");

const { chatAt, pinClock, PINNED_NOW, score29, HAS, AT8 } = H;

// [words, want, lead?, "H" for a hard one], as rounds 30 and 31: want is
// an answer id ("a|b" for either) for every place or by place, and a lead
// is the pattern the answer's first sentence must match (HAS: anywhere).
// The eight places (AT8): a visitor on the home page (v), /pricing (p)
// and /help (h); the demo owner on the console (o) and /today (y); the
// US trial (s), the UK trial (t, °C, no sensors) and the German one (g).
const VIS = (id) => ({ v: id, p: id, h: id });
const OY = (id) => ({ o: id, y: id });
const TRI = (id) => ({ s: id, t: id, g: id });
const BUY = (id) => ({ v: id, p: id, h: id, s: id, t: id, g: id });
const Q = "quote";
const STATUS = "status|reading|limitnow";

// ---------------------------------------------------------------- round 32's table
//
// 308 new phrasings, 282 of them hard, written before anything was
// changed and scored as it stood: 583 of 1,715 question-and-page pairs
// right (34.0%), 752 confident wrong (a wrong answer or a wrong lead),
// 380 honest notes; 108 of the 308 right on every page. Now all of them
// (CHANGELOG 3.55.0). Three rows were corrected after the first score,
// none of them to pass: the conversions' leads also take the °C
// account's own way of saying a °F figure ("41 degrees Fahrenheit
// (41°F)"), "is the bakery fridge still too warm" also takes the alarm
// answer (which leads with the reading), and "make that 2 cafes" also
// takes 2 cafés at 15 each.
const ROUND32 = [
  // A. Two sites, unequal: "one has X the other Y", every way.
  ["2 shops, one has 3 fridges the other 12, price?", Q, /\b15\b[^$]*\$328\b/, "H"],
  ["with sales tax 8.875%", BUY("tax"), /\$357\.11/, "H"],
  ["2 cafes, one has 4 fridges the other has 9, how much", Q, /\b13\b[^$]*\$298\b/, "H"],
  ["two shops: one has two fridges, the other has eleven. cost?", Q, /\b13\b[^$]*\$313\b/, "H"],
  ["we have 2 bars, one has 6 units the other 14, monthly?", Q, /\b20\b[^$]*\$358\b/, "H"],
  ["2 kitchens, one's got 5 fridges and the other's got 7 — price", Q, /\b12\b[^$]*\$298\b/, "H"],
  ["2 delis, one with 3 fridges and one with 15", Q, /\b18\b[^$]*\$373\b/, "H"],
  ["price for two pizzerias, one has 8 fridges, other has 12", Q, /\b20\b[^$]*\$328\b/, "H"],
  ["2 restaurants. one has 10 fridges, the other has 10. price?", Q, /\b20\b[^$]*\$298\b/, "H"],
  ["2 shops one has 1 fridge the other 2 how much", Q, /\b3\b[^$]*\$298\b/, "H"],
  ["2 stores, one has 3 freezers the other 12 fridges, price?", Q, /\b15\b[^$]*\$328\b/, "H"],
  ["2 cafés: one has 13 fridges, the other just 2", Q, /\b15\b[^$]*\$343\b/, "H"],
  ["two sites, one of them has 4 fridges and the other one has 16, cost per month?", Q, /\b20\b[^$]*\$388\b/, "H"],
  // B. "X at one and Y at the other".
  ["3 fridges at one and 12 at the other, how much", Q, /\b15\b[^$]*\$328\b/, "H"],
  ["4 at one shop and 9 at the other, price?", Q, /\b13\b[^$]*\$298\b/, "H"],
  ["we've got 11 fridges at one site and 2 at the other, monthly price", Q, /\b13\b[^$]*\$313\b/, "H"],
  ["six fridges in one cafe and fourteen in the other, what would i pay", Q, /\b20\b[^$]*\$358\b/, "H"],
  ["2 units at one place, 5 at the other — price?", Q, /\b7\b[^$]*\$298\b/, "H"],
  ["12 fridges in one restaurant and 12 in the other, how much a month", Q, /\b24\b[^$]*\$358\b/, "H"],
  // C. First / second.
  ["two bistros, first has 4 fridges, second has 13", Q, /\b17\b[^$]*\$343\b/, "H"],
  ["2 shops: the first has 6 fridges and the second has 3, price", Q, /\b9\b[^$]*\$298\b/, "H"],
  ["first shop 2 fridges, second shop 12 fridges, how much", Q, /\b14\b[^$]*\$328\b/, "H"],
  ["3 cafes: first has 2, second has 5, third has 11 fridges. cost?", Q, /\b18\b[^$]*\$462\b/, "H"],
  ["the first site has 15 units and the second 4, monthly?", Q, /\b19\b[^$]*\$373\b/, "H"],
  ["2 locations — 1st with 7 fridges, 2nd with 12", Q, /\b19\b[^$]*\$328\b/, "H"],
  ["two pubs, the first with three fridges and the second with eight, price", Q, /\b11\b[^$]*\$298\b/, "H"],
  // D. Names: "A has X, B has Y".
  ["soho has 4 fridges and camden has 11, what's the price", Q, /\b15\b[^$]*\$313\b/, "H"],
  ["the bakery has 3 fridges, the deli has 12. how much would that be", Q, /\b15\b[^$]*\$328\b/, "H"],
  ["north branch has 6 units, south branch has 6 units, cost?", Q, /\b12\b[^$]*\$298\b/, "H"],
  ["our cafe has 2 fridges and our restaurant has 14, price?", BUY(Q), /\b16\b[^$]*\$358\b/, "H"],
  ["main street has 9, the station shop has 3, all fridges, how much", Q, /\b12\b[^$]*\$298\b/, "H"],
  // E. "N sites now plus M more", "+N new ones with M each".
  ["3 sites now + 2 new ones with 8 fridges each, new bill?", OY(Q), /^5 locations: Growth, \$670\.50/, "H"],
  ["with sales tax 8.875%", OY("tax"), /\$730\.01/, "H"],
  ["we have 3 sites now and are opening 2 more, what will we pay", OY(Q), /5 locations[^$]*\$670\.50/, "H"],
  ["if we open 2 new sites with 12 fridges each what's the new monthly", OY(Q), /5 locations[^$]*\$730\.50/, "H"],
  ["add 1 new site with 4 fridges, new total?", OY(Q), /4 locations[^$]*\$596\b/, "H"],
  ["what if we add two more locations, each with 10 fridges", OY(Q), /5 locations[^$]*\$670\.50/, "H"],
  ["i have 3 sites with 5 fridges each now, adding 2 more with 8 each, price?", BUY(Q), /5 locations[^$]*\$670\.50/, "H"],
  ["2 shops now plus 1 more next year, price then?", BUY(Q), /3 locations[^$]*\$447\b/, "H"],
  ["4 cafes now, opening 1 more with 12 fridges, cost?", BUY(Q), /5 locations[^$]*\$700\.50/, "H"],
  ["we run 2 sites + 3 new ones with 6 fridges each, total?", BUY(Q), /5 locations[^$]*\$670\.50/, "H"],
  // F. Follow-ups that change one number.
  ["if i add a 4th site with 6 fridges", OY(Q), /4 locations[^$]*\$596\b/],
  ["and if that 4th site had 14 instead", OY(Q), /\$656\b/, "H"],
  ["3 restaurants, 12 fridges at each", BUY(Q), /\b36\b[^$]*\$537\b/],
  ["what would that be paid annually", BUY(Q), /\$5,370 a year/, "H"],
  ["2 shops, one has 2 fridges the other 5, price?", BUY(Q), /\b7\b[^$]*\$298\b/, "H"],
  ["and 5 more at the second one", BUY(Q), /\b12\b[^$]*\$298\b/, "H"],
  ["and if the first one had 14", BUY(Q), /\b24\b[^$]*\$358\b/, "H"],
  ["and paid yearly?", BUY(Q), /\$3,580 a year/, "H"],
  ["2 cafes with 4 and 6 fridges, how much", BUY(Q), /\b10\b[^$]*\$298\b/],
  ["what if the second had 13 instead", BUY(Q), /\b17\b[^$]*\$343\b/, "H"],
  ["and a third cafe with 3?", BUY(Q), /\b20\b[^$]*\$492\b/, "H"],
  ["how much for 4 restaurants with 9 fridges each", BUY(Q), /\b36\b[^$]*\$596\b/],
  ["and with 12 each?", BUY(Q), /\b48\b[^$]*\$716\b/, "H"],
  ["what about 5 of them", BUY(Q), /\$820\.50/, "H"],
  ["what limit should a fridge be at in celsius", "limits", /5°C/],
  ["and for a freezer?", "limits|limitnow", /-12\.2°C/, "H"],
  ["what's the fridge limit", VIS("limits"), /41°F/],
  ["and a freezer?", VIS("limits|limitnow"), /10°F/, "H"],
  // G. A concept route needs its concept.
  ["we run a doggy daycare with a fridge for raw food, can we use it", "nonfridge|sector", /^(?![\s\S]*breast)/, "H"],
  ["dog daycare here, raw meat fridge, does this work", "nonfridge|sector", /^(?![\s\S]*breast)/, "H"],
  ["we're a kennel with a fridge for pet food, any good?", "nonfridge|sector", /^(?![\s\S]*breast)/, "H"],
  ["adult day care centre with a meds fridge, can we use it", "nonfridge|sector|pharmacy", /^(?![\s\S]*breast)/, "H"],
  ["daycare kitchen fridge for kids' lunches, is that ok", "nonfridge|sector", /^(?![\s\S]*breast milk)/, "H"],
  ["we keep expressed milk for babies at our creche, can we use it", "nonfridge", /milk|limit/i, "H"],
  ["does one text alert cost anything", "fees", /Nothing|^No\b|free|included/, "H"],
  ["what does the sensor cost", "sensors|price|fees|quote", /^(?![\s\S]*\$59 a month for)/, "H"],
  ["how much does a call cost me on growth", "fees", /Nothing|included|free/, "H"],
  ["when does the trial call allowance reset", "callsleft|trial|calls|trialunits", null, "H"],
  // H. The plan pair asked about.
  ["whats the diff between growth and enterprise", "plan", /Enterprise/, "H"],
  ["growth vs enterprise?", "plan", /Enterprise/, "H"],
  ["difference between starter and growth", "plan", /Starter[^.]*Growth|Growth[^.]*Starter/, "H"],
  ["starter or enterprise, what's different", "plan", /Enterprise/, "H"],
  ["how is enterprise different from growth", "plan", /Enterprise/, "H"],
  ["enterprise vs starter", "plan", /Enterprise/, "H"],
  ["compare growth and enterprise plans", "plan", /Enterprise/, "H"],
  ["what does enterprise add over growth", "plan", /Enterprise/, "H"],
  ["is starter or growth cheaper for us", OY("plan|quote|cheapest"), /Growth/, "H"],
  ["starter or growth for us?", OY("plan|quote|cheapest"), /Growth/, "H"],
  ["would starter work for us", OY("plan|quote|starter|cheapest"), /^No\b/, "H"],
  ["can we go down to starter", OY("plan|quote|starter|cheapest|planchange"), /^No\b|Starter[^.]*one location/, "H"],
  ["is starter or growth cheaper for me", { s: "plan|quote|cheapest|starter" }, /Starter/, "H"],
  // I. Which X has the most / least Y, from the account.
  ["which site has the most fridges", OY("sites"), /Commissary|Harbourside/, "H"],
  ["which location has the most sensors", OY("sites"), /Commissary|Harbourside/, "H"],
  ["which site has the fewest units", OY("sites"), /Old Mill/, "H"],
  ["which branch has the least fridges", OY("sites"), /Old Mill/, "H"],
  ["what site has the most freezers", OY("sites"), /Commissary|Harbourside/, "H"],
  ["which kitchen has the fewest freezers", OY("sites"), /Old Mill/, "H"],
  ["where do we have the most units", OY("sites"), /Commissary|Harbourside/, "H"],
  ["biggest site by fridges?", OY("sites"), /Commissary|Harbourside/, "H"],
  ["smallest location?", OY("sites"), /Old Mill/, "H"],
  ["which sensor has the lowest battery", OY("battery"), /57%/, "H"],
  ["which unit has the weakest battery", OY("battery"), /57%/, "H"],
  ["which fridge has the highest battery", OY("battery"), /97%/, "H"],
  ["which site has the most alerts", OY("worstsite"), /tie|Commissary|Old Mill/i],
  ["which location had the fewest alerts this month", OY("worstsite"), /Harbourside/, "H"],
  ["which fridge is the warmest", OY("warmest"), /bakery/],
  ["which site is warmest right now", OY("warmest|status"), /Commissary|bakery/, "H"],
  ["which freezer is the coldest", OY("warmest"), /-1\.4/, "H"],
  ["which site has the coldest freezer", OY("warmest"), /Harbourside|-1\.4/, "H"],
  ["which unit has been alerting the most", OY("worstsite|rank|week"), null, "H"],
  ["which fridge has the most alerts", OY("worstsite|rank|week"), null, "H"],
  // J. The account's own data, said new ways.
  ["how many readings were out of range this week", OY("outrange"), /\b31\b/, "H"],
  ["how many out of range readings in the last 7 days", OY("outrange"), /\b31\b/, "H"],
  ["number of readings outside the limit this week?", OY("outrange"), /\b31\b/, "H"],
  ["how many bad readings this week", OY("outrange"), /\b31\b/, "H"],
  ["what % of readings were in range", OY("outrange"), /99\.9%/, "H"],
  ["how many readings have we logged", OY("outrange"), /40,320/, "H"],
  ["can priya see the money tab", OY("canrole"), /^Yes\b/, "H"],
  ["can theo see our bills", OY("canrole"), /^Yes\b/, "H"],
  ["can priya change our plan", OY("canrole"), /^No\b/, "H"],
  ["is theo allowed to cancel the account", OY("canrole|closeaccount"), /^No\b/, "H"],
  ["can priya pay the bill", OY("canrole|bill|paycard"), null, "H"],
  ["what's the bakery fridge in C", OY(STATUS), HAS(/8\.1°C/), "H"],
  ["bakery fridge in celsius?", OY(STATUS), HAS(/8\.1°C/), "H"],
  ["what's the walk-in freezer at harbourside in celsius", OY(STATUS), HAS(/-18\.6°C/), "H"],
  ["is anyone getting phoned right now", OY("callingnow"), /^No\b/, "H"],
  ["is the system calling anyone at the moment", OY("callingnow"), /^No\b/, "H"],
  ["has anyone been rung about the bakery fridge", OY("callingnow|whotold|alert"), null, "H"],
  ["are you phoning morgan right now", OY("callingnow"), /^No\b/, "H"],
  ["what does heard from 2 minutes ago mean", { y: "heard", o: "heard" }, /last reading|sensor/i, "H"],
  ["what does 'heard from' mean", { y: "heard", o: "heard" }, /last reading|sensor/i, "H"],
  ["why does it say heard from 5 minutes ago", { y: "heard", o: "heard" }, /last reading|sensor/i, "H"],
  ["what does heard from 2 minutes ago mean", VIS("heard"), /last reading|sensor/i, "H"],
  // K. Another language.
  ["do you have it in german? my staff dont read english well", "lang", /^No\b[^.]*English only/, "H"],
  ["Gibt es das auf Deutsch?", "lang", /^No\b[^.]*English only/, "H"],
  ["is it in spanish? my cooks speak spanish", "lang", /^No\b[^.]*English only/, "H"],
  ["can my staff use it in polish", "lang", /^No\b[^.]*English only/, "H"],
  ["Gibt es eine deutsche Version?", "lang", /^No\b[^.]*English only/, "H"],
  ["¿Está en español?", "lang", /^No\b[^.]*English only/, "H"],
  ["c'est disponible en français ?", "lang", /^No\b[^.]*English only/, "H"],
  ["my team only reads portuguese, is there a version for them", "lang", /^No\b[^.]*English only/, "H"],
  ["can the alert texts be in german", "lang", /English/, "H"],
  ["does the console come in other languages", "lang", /English only/, "H"],
  // L. Trades: from the real sector list and the sign-up options.
  ["is a Konditorei covered", "cafe|sector", /bakery|café|cafe|Restaurant/i, "H"],
  ["we're a patisserie, is that covered", "cafe|sector", /bakery|café|cafe|Restaurant/i, "H"],
  ["which business type do i pick on signup for an ice cream van", "signup|sector|cafe", /Restaurant or café|Other/, "H"],
  ["what do i choose at sign up for a florist", "signup|sector", /Other \/ not listed/, "H"],
  ["sign up option for a vet?", "signup|sector|pharmacy", /Clinic or vet/, "H"],
  ["which kind do i pick for a corner shop", "signup|sector", /Shop or grocery/, "H"],
  ["what business type for a dental practice", "signup|sector|pharmacy", /Clinic or vet/, "H"],
  ["we're a brewery, fermenters run at 18°C, can it watch those", "nonfridge|sector", /range|limit/i, "H"],
  ["can i set 16 to 20°C for fermenting tanks", "nonfridge|limit|sector", /range|limit/i, "H"],
  ["fishmonger here, ice display limits?", "nonfridge|limits|sector", /limit/i, "H"],
  ["what limit for a fish counter on ice", "nonfridge|limits|sector", /limit/i, "H"],
  ["do you do fishmongers", "sector|cafe", null, "H"],
  ["is a cheese shop covered", "sector|cafe", null, "H"],
  ["how much for a florist", "sector|quote", /quote/i],
  ["how much for a brewery", "sector|quote", /quote/i],
  ["is a nursery priced like a cafe", "sector|quote|nonfridge", /quote/i, "H"],
  ["price for a nursery with 2 fridges", "sector|quote|nonfridge", /quote/i, "H"],
  ["how much for a butcher with 4 fridges", Q, /\$149/],
  ["what does an ice-cream shop pay", "sector|quote|cafe", /\$59|\$149/, "H"],
  ["do grocery stores pay the restaurant price", "sector|cafe|quote", /\$149|restaurant/i, "H"],
  ["a school canteen, how much", "sector|cafe|quote", /\$59|\$149/, "H"],
  // M. Wording that must be right.
  ["whats the catch tho", "catch", /\$59|catch/i, "H"],
  ["what's the catch?", "catch", /\$59|catch/i],
  ["whats 5c in f", "celsius", /^5°C is 41(?:°F| degrees Fahrenheit \(41°F\))/, "H"],
  ["what's 41f in c", "celsius", /^41(?:°F| degrees Fahrenheit \(41°F\)) is 5°C/, "H"],
  ["convert -18 c to f", "celsius", /^-18°C is -0\.4(?:°F| degrees Fahrenheit)/, "H"],
  ["0 f in celsius?", "celsius", /^0(?:°F| degrees Fahrenheit \(0°F\)) is -17\.8°C/, "H"],
  ["what is 8 degrees c in fahrenheit", "celsius", /^8°C is 46\.4(?:°F| degrees Fahrenheit)/, "H"],
  ["how hot is 10c in f", "celsius", /^10°C is 50(?:°F| degrees Fahrenheit)/, "H"],
  // N. A UAE number and other countries by name.
  ["how do i write a uae mobile number 0501234567", "number", /\+971 50 123 4567/, "H"],
  ["is 050 123 4567 ok for dubai", "number", /\+971 50 123 4567/, "H"],
  ["my chef's number in germany is 01512 3456789, what's it saved as", "number", /\+49/, "H"],
  ["irish number 087 123 4567 — will it work", "number", /\+353 87/, "H"],
  // O. Estimates with words, above and below the step.
  ["three shops, one has eleven fridges, the other two have four each", Q, /\b19\b[^$]*\$462\b/, "H"],
  ["2 sites: 10 fridges and 11 fridges", Q, /\b21\b[^$]*\$313\b/, "H"],
  ["two sites: ten fridges and eleven fridges. price", Q, /\b21\b[^$]*\$313\b/, "H"],
  ["2 sites with 9 and 10 fridges", Q, /\b19\b[^$]*\$298\b/, "H"],
  ["2 sites with 11 and 11 fridges", Q, /\b22\b[^$]*\$328\b/, "H"],
  ["5 shops with 2, 3, 4, 5 and 12 fridges", Q, /\b26\b[^$]*\$700\.50/, "H"],
  ["4 sites: 3, 3, 3 and 15 fridges, monthly", Q, /\b24\b[^$]*\$671\b/, "H"],
  ["one site with 20 fridges and one with 31", Q, /\b51\b[^$]*Enterprise[^$]*\$763\b/, "H"],
  ["2 shops, one has 30 fridges, the other has 25", Q, /\b55\b[^$]*Enterprise[^$]*\$823\b/, "H"],
  ["2 cafes, one with 3 fridges, another with 3", Q, /\b6\b[^$]*\$298\b/, "H"],
  ["a cafe with 3 fridges and a bar with 12, price per month", Q, /\b15\b[^$]*\$328\b/, "H"],
  ["one pub has 4 fridges, the other pub has 13", Q, /\b17\b[^$]*\$343\b/, "H"],
  ["2 shops (3 fridges and 12 fridges) what's the bill", Q, /\b15\b[^$]*\$328\b/, "H"],
  ["2 shops: 3 + 12 fridges, price?", Q, /\b15\b[^$]*\$328\b/, "H"],
  ["2 shops with 3/12 fridges", Q, /\b15\b[^$]*\$328\b/, "H"],
  // P. Owner what-ifs from their own units.
  ["what if harbourside had 14 fridges", OY(Q), /\$507\b/, "H"],
  ["if old mill gets 6 more fridges", OY(Q), /\$477\b/, "H"],
  ["what if every site had 12", OY(Q), /\$537\b/, "H"],
  ["what if we closed old mill and opened 2 new sites", OY(Q), /4 locations[^$]*\$596\b/, "H"],
  ["add a 4th site with 12 fridges", OY(Q), /\$626\b/, "H"],
  ["and paid yearly?", OY(Q), /\$6,260 a year/, "H"],
  ["what would 2 more sites with 3 fridges each cost us", OY(Q), /\$670\.50/, "H"],
  ["if we opened a 4th and 5th site", OY(Q), /5 locations[^$]*\$670\.50/, "H"],
  ["how much is our bill if harbourside closes", OY(Q), /\$298\b/],
  ["what would 20 locations cost us", OY(Q), /20 locations[^$]*\$2,384\b/, "H"],
  // Q. Visitor and trial: assorted hard ones.
  ["is the price per fridge or per shop", BUY("price|plan|quote"), /location|shop/i, "H"],
  ["do i pay more for an 11th fridge", BUY("extraunit|quote|price"), /\$15/, "H"],
  ["what's the price for 1 shop with 11 fridges", BUY(Q), /\$164\b/, "H"],
  ["one shop, 25 fridges, cost?", BUY(Q), /\$374\b/, "H"],
  ["how much for 7 restaurants", BUY(Q), /\$938\.70/, "H"],
  ["how much for 20 restaurants", BUY(Q), /\$2,384\b/, "H"],
  ["price for 6 cafes with 4 fridges each paid yearly", BUY(Q), /\$8,046 a year/, "H"],
  ["1 cafe 2 fridges yearly price", BUY(Q), /\$590 a year/, "H"],
  ["how much is starter a year", BUY("yearly|starter|quote|price"), /\$590/, "H"],
  ["how much is growth per year for 2 sites", BUY("yearly|quote"), /\$2,980/, "H"],
  // R. The demo owner: assorted.
  ["how many fridges at commissary", OY("count|sites"), /\b7\b|\b5\b/, "H"],
  ["how many freezers do we have in total", OY("count|sites"), /\b5\b/, "H"],
  ["which units are freezers", OY("count|sites"), /freezer/i, "H"],
  ["how many sites do we have", OY("sites"), /\b3\b/],
  ["is the bakery fridge still too warm", OY(STATUS + "|alarm"), HAS(/46\.5/)],
  ["how long has the bakery fridge been warm", OY("alarm|status|alert"), /hour/, "H"],
  ["who's been told about it", OY("whotold|team|alert"), /Morgan/, "H"],
  ["is anyone on the bakery alert", OY("alert|alarm|status|whotold"), /nobody|No\b|not/i, "H"],
  ["what's the avg temp of our fridges", OY("status|warmest|count|avgtemp"), null, "H"],
  ["are all our freezers ok", OY("status"), null, "H"],
  // S. Trials: their own.
  ["2 more sensors on my trial, possible?", TRI("trialunits"), null, "H"],
  ["what plan would i need after the trial for my units", TRI("trialafter|quote|plan"), null, "H"],
  ["what will i pay once the trial's done", TRI("trialafter|quote|bill"), /\$59|Starter|choose/i, "H"],
  ["how many calls have i got left on the trial", TRI("callsleft"), /\b[45]\b/, "H"],
  ["is the cake fridge ok", { g: STATUS }, HAS(/4\.2/)],
  ["and the freezer?", { g: STATUS }, HAS(/-19\.4/), "H"],
  ["what's the chest freezer in fahrenheit", { g: STATUS }, HAS(/-2\.9°F/), "H"],
  // T. Help visitor: rules from the help page.
  ["how long before you text if a fridge goes warm", "wait|speed|limitnow", /20 minutes/],
  ["does it alert at once if the fridge is really hot", "wait|speed|limitnow|alert", /15°F|8\.3°C|at once/, "H"],
  ["what happens if the internet goes down", "power|noreadings|online", null],
  ["do i need wifi", "sensors|power|connect", null],
  // U. Estimates that are sums of named kinds with sites.
  ["2 sites, one with 3 fridges and 2 freezers, the other with 8 fridges", Q, /\b13\b[^$]*\$298\b/, "H"],
  ["2 shops, one has 6 fridges and 6 freezers, the other has 2 fridges", Q, /\b14\b[^$]*\$328\b/, "H"],
  ["2 bakeries: 4 fridges at the first, 2 freezers + 9 fridges at the second", Q, /\b15\b[^$]*\$313\b/, "H"],
  // V. Follow-ups on yearly / kinds after a plain price.
  ["how much for 2 fridges", BUY(Q), /\$59/],
  ["and yearly?", BUY(Q), /\$590 a year/, "H"],
  ["how much for 3 locations", BUY(Q), /\$447/],
  ["per year?", BUY(Q), /\$4,470 a year/, "H"],
  ["and 2 more locations?", BUY(Q), /\$670\.50|\$6,705/, "H"],
  ["what's the price for 1 cafe with 12 fridges", BUY(Q), /\$179\b/],
  ["and 15 fridges?", BUY(Q), /\$224\b/, "H"],
  ["make that 2 cafes", BUY(Q), /\$298\b|\$448\b/, "H"],
  // W. More estimates, number words and odd shapes.
  ["two cafes, one has three fridges and the other has twelve", Q, /\b15\b[^$]*\$328\b/, "H"],
  ["three restaurants, one has 12 fridges and the others have 5 each", Q, /\b22\b[^$]*\$477\b/, "H"],
  ["4 shops, three with 6 fridges and one with 14", Q, /\b32\b[^$]*\$656\b/, "H"],
  ["2 shops - first 9 fridges, second 13 fridges", Q, /\b22\b[^$]*\$343\b/, "H"],
  ["we have two locations; location one has 12 fridges, location two has 7", Q, /\b19\b[^$]*\$328\b/, "H"],
  ["site A has 5 fridges and site B has 15, how much", Q, /\b20\b[^$]*\$373\b/, "H"],
  ["site 1: 3 fridges, site 2: 12 fridges. price?", Q, /\b15\b[^$]*\$328\b/, "H"],
  ["2 shops, 3 and 12 fridges respectively, what's the cost", Q, /\b15\b[^$]*\$328\b/, "H"],
  ["2 shops with 3 fridges in one and 12 in the other", Q, /\b15\b[^$]*\$328\b/, "H"],
  ["one location has 3 fridges, the second location has 12 fridges", Q, /\b15\b[^$]*\$328\b/, "H"],
  ["2 cafes. 1 has 3 fridges. the other has 12. how much", Q, /\b15\b[^$]*\$328\b/, "H"],
  ["i own two shops - one with 3 fridges and one with a dozen", Q, /\b15\b[^$]*\$328\b/, "H"],
  ["2 restaurants, 1 with 20 fridges, 1 with 2 fridges", Q, /\b22\b[^$]*\$448\b/, "H"],
  ["5 sites, 4 of them with 6 fridges and one with 20", Q, /\b44\b[^$]*\$820\.50/, "H"],
  ["six cafes with 3 fridges each and one with 15", Q, /\b33\b[^$]*\$1,013\.70/, "H"],
  ["I have 2 shops now with 4 fridges each and want a third with 12, what would it all cost", Q, /\b20\b[^$]*\$477\b/, "H"],
  ["2 sites with 5 fridges each now, plus 2 new ones with 11 each, monthly", Q, /\b32\b[^$]*\$626\b/, "H"],
  ["we're at 4 locations and adding 3 more", BUY(Q), /7 locations[^$]*\$938\.70/, "H"],
  ["3 locations now + 2 more later", BUY(Q), /5 locations[^$]*\$670\.50/, "H"],
  ["opening a second shop with 6 fridges, first has 3 — what would both cost", BUY(Q), /\b9\b[^$]*\$298\b/, "H"],
  // X. More follow-ups.
  ["3 cafes with 2, 4 and 12 fridges", BUY(Q), /\b18\b[^$]*\$477\b/],
  ["and the third had 9 instead?", BUY(Q), /\b15\b[^$]*\$447\b/, "H"],
  ["and add a fourth with 11", BUY(Q), /\b26\b[^$]*\$611\b/, "H"],
  ["what's that yearly", BUY(Q), /\$6,110 a year/, "H"],
  ["what would 2 restaurants with 10 fridges each cost", BUY(Q), /\$298\b/],
  ["and if one of them had 15?", BUY(Q), /\$373\b/, "H"],
  ["4 sites with 8 fridges each", OY(Q), /\$596\b/],
  ["and 1 more site?", OY(Q), /\$670\.50/, "H"],
  ["what if we add 3 fridges at old mill", OY(Q), /\$447\b/, "H"],
  ["and 8 more there?", OY(Q), /\$552\b/, "H"],
  ["what's the fridge limit in celsius", { g: "limits|limitnow", t: "limits|limitnow" }, /5°C/],
  ["and a freezer's?", { g: "limits|limitnow", t: "limits|limitnow" }, /-12\.2°C/, "H"],
  // Y. Owner which/most, more.
  ["which location has the most units", OY("sites"), /Commissary|Harbourside/, "H"],
  ["which of our sites has fewest sensors", OY("sites"), /Old Mill/, "H"],
  ["most fridges - which site?", OY("sites"), /Commissary|Harbourside/, "H"],
  ["which site has the lowest battery", OY("battery"), /Commissary|57%/, "H"],
  ["which freezer has the lowest battery", OY("battery"), /64%|Ice-cream|57%/, "H"],
  ["which site has the warmest walk-in", OY("warmest|status"), /Old Mill|36\.8/, "H"],
  ["which prep fridge is warmest", OY("warmest|status"), /bakery|46\.5/, "H"],
  ["which unit is closest to its limit", OY("warmest"), /bakery/, "H"],
  ["what's our biggest site", OY("sites"), /Commissary|Harbourside/, "H"],
  ["what's the site with the fewest fridges", OY("sites"), /Old Mill/, "H"],
  // Z. Owner gaps, more.
  ["how many readings broke the limit", OY("outrange"), /\b31\b/, "H"],
  ["out of range readings count?", OY("outrange"), /\b31\b/, "H"],
  ["how many readings did we take this week", OY("outrange"), /40,320/, "H"],
  ["can a viewer see the money tab", OY("canrole|roles"), /^Yes\b/, "H"],
  ["who can see the bills", OY("canrole|roles"), null, "H"],
  ["can theo see the money tab", OY("canrole"), /^Yes\b/, "H"],
  ["is the call going out now for the bakery fridge", OY("callingnow"), /^No\b/, "H"],
  ["is anyone being called", OY("callingnow"), /^No\b/, "H"],
  ["what does last heard mean", { y: "heard", o: "heard" }, /last reading|sensor/i, "H"],
  ["what's the dairy cooler in °C", OY(STATUS), HAS(/2\.5°C/), "H"],
  // AA. Language, more.
  ["habla español?", "lang", /^No\b[^.]*English only/, "H"],
  ["do you speak french", "lang", /^No\b[^.]*English only/, "H"],
  ["any chance of a german version for my team", "lang", /^No\b[^.]*English only/, "H"],
  ["kann ich das auf deutsch benutzen", "lang", /^No\b[^.]*English only/, "H"],
  ["is the app english only?", "lang", /^Yes\b[^.]*English only|English only/, "H"],
  // AB. Trades, more.
  ["is a café-bakery covered", "cafe|sector", null, "H"],
  ["what about a Bäckerei", "cafe|sector", /bakery|café|cafe|Restaurant/i, "H"],
  ["is a gelato shop ok", "cafe|sector", null, "H"],
  ["we run a juice bar, what do i pick on signup", "signup|sector|cafe", /Restaurant or café/, "H"],
  ["what type for a pharmacy at signup", "signup|sector|pharmacy", /Pharmacy/, "H"],
  ["we have a cold room at 2°C for fish, ok?", "nonfridge|limits|limit|sector", /limit/i, "H"],
  ["can a range be 15-20 degrees for wine fermentation", "nonfridge|limit", /limit|range/i, "H"],
  ["can i set a minimum temperature too, not just a max", "limit|nonfridge|limits", /below|lowest|bottom|minimum/i, "H"],
  // AC. Catch and per-plan wording.
  ["any catch with starter", "catch|starter|plan", /calls|Starter/i, "H"],
  ["is there a catch on growth", "catch|plan", null, "H"],
  ["catch?", "catch", null, "H"],
  ["are calls included on starter", "calls|starter|plan", /^No\b/, "H"],
  // AD. Misc.
  ["how many sites can starter have", "plan|starter", /one location|1 location/i, "H"],
  ["max locations on growth?", "plan", null, "H"],
  ["what does the enterprise plan cost", "plan|price|quote", /\$149/, "H"],
  ["is enterprise more expensive than growth", "plan", /same rate|\$149/i, "H"],
  ["how do you charge for 51 sensors", BUY(Q), /Enterprise/, "H"],
];


// ---------------------------------------------------------------- round 32's unseen batch
//
// 124 more new phrasings, 118 of them hard, written after the fixes above
// and scored once before anything more was changed: 637 of 713 pairs
// right (89.3%), 34 confident wrong, 42 honest notes; 109 of the 124
// right on every page. Now all of them (CHANGELOG 3.55.0).
const UNSEEN32 = [
  // Estimates, new shapes.
  ["2 locations: one with 13 fridges and the other with 6, monthly?", Q, /\b19\b[^$]*\$343\b/, "H"],
  ["cost for two cafes where one has 2 fridges and the other has 14", Q, /\b16\b[^$]*\$358\b/, "H"],
  ["2 bars - 1 has 5 fridges, the other has 5 too", Q, /\b10\b[^$]*\$298\b/, "H"],
  ["three shops: one with 4, one with 8 and one with 12 fridges", Q, /\b24\b[^$]*\$477\b/, "H"],
  ["we have 4 sites, 2 with 5 fridges and 2 with 15", Q, /\b40\b[^$]*\$746\b/, "H"],
  ["how much for 2 restaurants: 11 fridges in the first and 9 in the second", Q, /\b20\b[^$]*\$313\b/, "H"],
  ["2 sites, 12 and 4 fridges, what's the monthly", Q, /\b16\b[^$]*\$328\b/, "H"],
  ["what would two shops cost if one had 3 freezers and the other 13 fridges", Q, /\b16\b[^$]*\$343\b/, "H"],
  ["price: 2 cafes, first 1 fridge, second 11 fridges", Q, /\b12\b[^$]*\$313\b/, "H"],
  ["cafe A 4 fridges, cafe B 12 fridges, total cost?", Q, /\b16\b[^$]*\$328\b/, "H"],
  ["2 pubs with ten and twelve fridges respectively", Q, /\b22\b[^$]*\$328\b/, "H"],
  ["i've got two shops, the big one has 18 fridges and the small one 2", Q, /\b20\b[^$]*\$418\b/, "H"],
  ["6 locations, all with 4 fridges except one with 16", Q, /\b36\b[^$]*\$894\.60/, "H"],
  ["5 shops now and 2 more opening, how much then", BUY(Q), /7 locations[^$]*\$938\.70/, "H"],
  ["we run 3 cafes and will open a 4th with 11 fridges, price?", BUY(Q), /4 locations[^$]*\$611\b/, "H"],
  ["1 restaurant now, adding 1 more with 12 fridges, monthly cost", BUY(Q), /2 locations[^$]*\$328\b/, "H"],
  ["2 cafés with 3 fridges each plus a new one with 14", BUY(Q), /\b20\b[^$]*\$507\b/, "H"],
  // Owner what-ifs.
  ["what if we open 3 new sites with 9 fridges each", OY(Q), /6 locations[^$]*\$804\.60/, "H"],
  ["2 more sites with 15 fridges each, what's the bill", OY(Q), /5 locations[^$]*\$820\.50/, "H"],
  ["new bill if we add 1 site with 20 fridges", OY(Q), /4 locations[^$]*\$746\b/, "H"],
  ["we have 3 sites now and might open another 1 with 5 fridges, cost?", OY(Q), /4 locations[^$]*\$596\b/, "H"],
  ["what if commissary had 16 fridges", OY(Q), /\$537\b/, "H"],
  ["and if harbourside had 12 too?", OY(Q), /\$567\b/, "H"],
  ["if we add a 4th location with 9 fridges", OY(Q), /\$596\b/],
  ["and if it had 13 instead?", OY(Q), /\$641\b/, "H"],
  ["what would that be yearly", OY(Q), /\$6,410 a year/, "H"],
  // Follow-ups from scratch.
  ["2 cafes, one has 6 fridges, the other has 8", BUY(Q), /\b14\b[^$]*\$298\b/],
  ["and if the second had 18?", BUY(Q), /\b24\b[^$]*\$418\b/, "H"],
  ["make the first one 12", BUY(Q), /\b30\b[^$]*\$448\b/, "H"],
  ["and annually?", BUY(Q), /\$4,480 a year/, "H"],
  ["2 restaurants with 5 fridges each", BUY(Q), /\$298\b/],
  ["what about 3 of them", BUY(Q), /\$447\b/, "H"],
  ["and with 11 each?", BUY(Q), /\$492\b/, "H"],
  ["how much for 3 shops", BUY(Q), /\$447\b/],
  ["and yearly", BUY(Q), /\$4,470 a year/, "H"],
  ["what's 2 shops, one with 3 fridges the other with 12, plus 10% tax", BUY("tax|quote"), /\$360\.80|\$328/, "H"],
  ["2 shops one has 3 the other 12, how much", BUY(Q), /\b15\b[^$]*\$328\b/, "H"],
  ["with 20% VAT?", BUY("tax"), /\$393\.60/, "H"],
  ["what limit does a fridge alert at in °C", "limits|limitnow", /5°C/],
  ["and a freezer", "limits|limitnow", /-12\.2°C/, "H"],
  ["what's the alert wait for a fridge", "wait|limitnow|speed", /20 minutes/],
  ["and for freezers?", "wait|limitnow|speed", /30 minutes/, "H"],
  // Concepts need their key concept.
  ["we're a pet groomers with a fridge for treats, ok?", "nonfridge|sector", /^(?![\s\S]*breast)/, "H"],
  ["animal shelter with a vaccine fridge, can we use kryozyn", "nonfridge|sector|pharmacy", /^(?![\s\S]*breast)/, "H"],
  ["nursery school kitchen with 2 fridges, is it covered", "sector|nonfridge|quote", /^(?![\s\S]*breast)/, "H"],
  ["we keep breast milk in a fridge at our creche, what limit", "nonfridge|limits", /milk|limit/i, "H"],
  ["how much does each text cost us", "fees", /Nothing|included|free/, "H"],
  ["are sms charged extra on the trial", "fees", /^No\b|Nothing|free|included/, "H"],
  ["is there a charge per call on growth", "fees", /^No\b|Nothing|included/, "H"],
  // Plans compared.
  ["growth or enterprise, what's the difference", "plan", /Enterprise/, "H"],
  ["why would i pick enterprise over growth", "plan", /Enterprise/, "H"],
  ["starter vs growth - which has calls", "plan|calls", /Growth/, "H"],
  ["difference between the starter and enterprise plans?", "plan", /Enterprise/, "H"],
  ["is growth cheaper than enterprise", "plan", /same rate|\$149/i, "H"],
  ["starter or growth, which is cheaper for us", OY("plan|quote|cheapest"), /Growth/, "H"],
  ["is starter enough for us", OY("plan|quote|starter|cheapest"), /^No\b/, "H"],
  ["would starter be enough for my cafe", { s: "plan|quote|starter|cheapest" }, /Starter|Yes/, "H"],
  // Owner: which X has the most / least Y.
  ["which location has the fewest fridges", OY("sites"), /Old Mill/, "H"],
  ["which site has the most units", OY("sites"), /Commissary|Harbourside/, "H"],
  ["which of our kitchens has the most freezers", OY("sites"), /Commissary|Harbourside/, "H"],
  ["what's our smallest site", OY("sites"), /Old Mill/, "H"],
  ["which site has the most sensors?", OY("sites"), /Commissary|Harbourside/, "H"],
  ["which sensor's battery is lowest", OY("battery"), /57%/, "H"],
  ["which unit has the best battery", OY("battery"), /97%/, "H"],
  ["what's our coldest fridge", OY("warmest"), /Blast chiller|34\.9/, "H"],
  ["which site had the most alerts this month", OY("worstsite"), /tie|Commissary|Old Mill/i, "H"],
  ["which location has had the fewest alerts", OY("worstsite"), /Harbourside/, "H"],
  ["which fridge is nearest its limit", OY("warmest"), /bakery/, "H"],
  ["list our freezers", OY("sites|count"), /freezer/i, "H"],
  // Owner data gaps.
  ["how many readings went out of range in the last week", OY("outrange"), /\b31\b/, "H"],
  ["what's our in-range percentage", OY("outrange"), /99\.9%/, "H"],
  ["how many readings have been logged this week", OY("outrange"), /40,320/, "H"],
  ["can theo see the bills", OY("canrole"), /^Yes\b/, "H"],
  ["can priya cancel our plan", OY("canrole|closeaccount|cancel"), /^No\b/, "H"],
  ["can an operator see the money tab", OY("canrole|roles"), /^Yes\b/, "H"],
  ["is morgan allowed to change the plan", OY("canrole"), /^Yes\b/, "H"],
  ["is a call going out right now", OY("callingnow"), /^No\b/, "H"],
  ["is anyone being rung at the moment", OY("callingnow"), /^No\b/, "H"],
  ["has morgan been phoned about the bakery fridge", OY("callingnow|whotold|alert"), null, "H"],
  ["what does 'heard from 3 minutes ago' mean on the today page", { y: "heard", o: "heard", v: "heard" }, /last reading|sensor/i, "H"],
  ["what's the harbourside bar fridge in celsius", OY(STATUS), HAS(/3\.1°C/), "H"],
  ["old mill walk-in freezer in C?", OY(STATUS), HAS(/-18\.4°C/), "H"],
  ["is anybody on the bakery fridge alert", OY("alert|alarm|status"), /nobody|No\b|not/i, "H"],
  // Language.
  ["do you have a spanish version for my kitchen staff", "lang", /^No\b[^.]*English only/, "H"],
  ["Ist die App auf Deutsch verfügbar?", "lang", /^No\b[^.]*English only/, "H"],
  ["est-ce que c'est en français", "lang", /^No\b[^.]*English only/, "H"],
  ["my chefs only speak arabic, is there a version", "lang", /^No\b[^.]*English only/, "H"],
  ["can i switch the console to italian", "lang", /^No\b[^.]*English only/, "H"],
  ["is everything only in english?", "lang", /English only/, "H"],
  // Trades.
  ["is a pâtisserie covered by kryozyn", "cafe|sector", /bakery|café|cafe|Restaurant/i, "H"],
  ["we're a cake shop, what do we sign up as", "signup|sector|cafe", /Restaurant or café/, "H"],
  ["sign up type for a fish shop?", "signup|sector", /Shop or grocery/, "H"],
  ["what should a dentist pick at signup", "signup|sector|pharmacy", /Clinic or vet/, "H"],
  ["what kind do i choose for a brewery", "signup|sector", /Other \/ not listed/, "H"],
  ["can a winery use this for its cellar at 12°C", "nonfridge|sector", /limit|range/i, "H"],
  ["kombucha brewing at 24 degrees, can it alert outside 22-26", "nonfridge|limit", /limit|range/i, "H"],
  ["fish on crushed ice in a display, what limit", "nonfridge|limits|limit", /limit/i, "H"],
  ["how much does a florist pay", "sector|quote", /quote/i, "H"],
  ["what would a brewery with 4 cold rooms pay", "sector|quote", /quote/i, "H"],
  ["is a creche priced like a restaurant", "sector|quote|nonfridge", /quote/i, "H"],
  ["what does a gelato shop pay", "sector|quote|cafe", /\$59|\$149/, "H"],
  ["are cheese shops priced as restaurants", "sector|cafe|quote", /\$59|\$149|restaurant/i, "H"],
  // Wording.
  ["what's the catch with growth", "catch|plan", /Growth/, "H"],
  ["catch?? seems cheap", "catch", null, "H"],
  ["whats 4c in fahrenheit", "celsius", /^4°C is 39\.2(?:°F| degrees Fahrenheit)/, "H"],
  ["38f in c?", "celsius", /^38(?:°F| degrees Fahrenheit \(38°F\)) is 3\.3°C/, "H"],
  ["convert 10 fahrenheit to celsius", "celsius", /^10(?:°F| degrees Fahrenheit \(10°F\)) is -12\.2°C/, "H"],
  ["-20c to f please", "celsius", /^-20°C is -4(?:°F| degrees Fahrenheit)/, "H"],
  ["does starter come with phone calls", "plan|calls|starter", /^No\b/, "H"],
  ["how many locations can i have on growth", "plan", /no limit|location/i, "H"],
  ["what does enterprise cost per month", "plan|price|quote", /\$149/, "H"],
  // Numbers by country.
  ["uae mobile 052 765 4321 - right format?", "number", /\+971 52 765 4321/, "H"],
  ["my manager's in abu dhabi, number 0559876543", "number", /\+971 55 987 6543/, "H"],
  ["australian mobile 0412 345 678 will it work", "number", /\+61/, "H"],
  // Assorted hard ones.
  ["would 11 fridges in one cafe cost more than 10", BUY("quote|extraunit"), /\$164|\$15/, "H"],
  ["2 shops, one has 3 fridges and a freezer, the other has 9 fridges", Q, /\b13\b[^$]*\$298\b/, "H"],
  ["one bakery with 2 fridges and 2 freezers and a cafe with 10 fridges, cost?", Q, /\b14\b[^$]*\$298\b/, "H"],
  ["2 shops, one with eleven, one with twelve fridges", Q, /\b23\b[^$]*\$343\b/, "H"],
  ["8 sites, 7 with 6 fridges and one with 30", Q, /\b72\b[^$]*Enterprise[^$]*\$1,372\.80/, "H"],
  ["does it text straight away if the freezer is way over", "wait|speed|limitnow", /at once|15°F|8\.3°C/, "H"],
  ["will it alert immediately if the walk-in is really warm", "wait|speed|limitnow", /at once|15°F|8\.3°C/, "H"],
  ["trial: can i add 3 more sensors", TRI("trialunits"), null, "H"],
  ["what's the warmest unit at old mill", OY("warmest|status"), /Old Mill/, "H"],
  ["who can change our plan", OY("canrole|roles"), /owner/i, "H"],
];


// The hard rows' share of a whole run (follow-ups need the rows before them).
function hardPart(table, wrong) {
  const hard = table.filter((r) => r[3] === "H");
  const names = new Set(hard.map((r) => r[0]));
  const asked = hard.reduce((n, [, want]) => n + Object.keys(AT8).filter((w) => (typeof want === "string" ? want : (want[w] || want.all))).length, 0);
  const bad = new Set(wrong.map((x) => x.split(" -> ")[0]).filter((k) => names.has(k.slice(3))));
  return `${asked - bad.size}/${asked}`;
}
async function scored(table) {
  const restore = pinClock(PINNED_NOW);
  try { return await score29(table, AT8); } finally { restore(); }
}
const ask = async (chat, words) => {
  const got = chat.send(words);
  const text = got.promise ? await got.promise : (got.text || got.note || "");
  await chat.tick();
  return { topic: chat.given.answeredTopic(), text: String(text).replace(/\*\*/g, "") };
};

test("3.55.0: round 32's table: estates read whole, follow-ups carry the what-if, concepts need their concept, the account's own which-has-most", async () => {
  assert.ok(ROUND32.length >= 300, String(ROUND32.length));
  assert.ok(ROUND32.filter((r) => r[3] === "H").length * 2 >= ROUND32.length);
  const { wrong, asked, missed, right, confident } = await scored(ROUND32);
  if (process.env.PILOT_SCORE) {
    console.log(`ROUND32 ${ROUND32.length} phrasings, ${right}/${asked} right, ${confident} confident wrong, ${missed} honest notes; hard ${hardPart(ROUND32, wrong)}\n${wrong.join("\n")}`);
  }
  assert.deepEqual(wrong, []);
});

test("3.55.0: round 32's unseen batch, scored once before it was put right, gets its answers too", async () => {
  assert.ok(UNSEEN32.length >= 120, String(UNSEEN32.length));
  assert.ok(UNSEEN32.filter((r) => r[3] === "H").length * 2 >= UNSEEN32.length);
  const { wrong, asked, right, confident, missed } = await scored(UNSEEN32);
  if (process.env.PILOT_SCORE) {
    console.log(`UNSEEN32 ${UNSEEN32.length} phrasings, ${right}/${asked} right, ${confident} confident wrong, ${missed} honest notes; hard ${hardPart(UNSEEN32, wrong)}\n${wrong.join("\n")}`);
  }
  assert.deepEqual(wrong, []);
});

// ---------------------------------------------------------------- the reviewer's repros, word for word
test("3.55.0: the reviewer's repros get their answers, word for word", async () => {
  const restore = pinClock(PINNED_NOW);
  try {
    // 1. Site and unit counts: the right bill, and the tax on that bill.
    const v = AT8.v();
    let a = await ask(v, "2 shops, one has 3 fridges the other 12, price?");
    assert.equal(a.topic, "quote");
    assert.match(a.text, /^15 fridges or freezers across 2 locations \(3 and 12\): Growth, \$328 a month\./);
    a = await ask(v, "with sales tax 8.875%");
    assert.match(a.text, /^\$328 a month plus 8\.875% tax is \$357\.11 a month/);
    const o = AT8.o();
    a = await ask(o, "3 sites now + 2 new ones with 8 fridges each, new bill?");
    assert.match(a.text, /^5 locations: Growth, \$670\.50 a month \(\+\$223\.50\)\./);
    assert.match(a.text, /10% comes off each location's price \(the chain discount\): \$745 before it, \$74\.50 off/);
    assert.match(a.text, /Now: \$447 a month for 3 locations \(Commissary 7, Harbourside 7, Old Mill 6\)/);
    a = await ask(o, "with sales tax 8.875%");
    assert.match(a.text, /^\$670\.50 a month plus 8\.875% tax is \$730\.01 a month/);
    const g = AT8.g();
    a = await ask(g, "2 shops, one has 2 fridges the other 5, price?");
    assert.match(a.text, /^7 fridges or freezers across 2 locations \(2 and 5\): Growth, \$298 a month/);
    a = await ask(g, "and 5 more at the second one");
    assert.match(a.text, /^12 fridges or freezers across 2 locations: Growth, \$298 a month/);
    a = await ask(g, "two bistros, first has 4 fridges, second has 13");
    assert.match(a.text, /^17 fridges or freezers across 2 locations \(4 and 13\): Growth, \$343 a month/);
    // 2. A follow-up that changes one number gets a new figure.
    await ask(o, "if i add a 4th site with 6 fridges");
    a = await ask(o, "and if that 4th site had 14 instead");
    assert.match(a.text, /^4 locations: Growth, \$656 a month \(\+\$209\)\./);
    const p = AT8.p();
    a = await ask(p, "3 restaurants, 12 fridges at each");
    assert.match(a.text, /^36 fridges across 3 locations: Growth, \$537 a month/);
    a = await ask(p, "what would that be paid annually");
    assert.equal(a.topic, "quote");
    assert.match(a.text, /^36 fridges or freezers across 3 locations: Growth, \$5,370 a year\./);
    await ask(v, "what limit should a fridge be at in celsius");
    a = await ask(v, "and for a freezer?");
    assert.equal(a.topic, "limits");
    assert.match(a.text, /^A freezer: under -12\.2°C \(10°F\)\./);
    // 3. The right topic.
    a = await ask(v, "we run a doggy daycare with a fridge for raw food, can we use it");
    assert.doesNotMatch(a.text, /breast/i);
    assert.match(a.text, /Change limit/);
    a = await ask(p, "whats the diff between growth and enterprise");
    assert.match(a.text, /^Growth and Enterprise are the same rate card, \$149 a month a location; Enterprise is for more than 50 sensors\./);
    a = await ask(o, "is starter or growth cheaper for us");
    assert.match(a.text, /^Growth: Starter can't cover 3 locations\./);
    assert.match(a.text, /you have 3 locations and 20 units, so Growth at \$447 a month/);
    // 4. The account's own data.
    a = await ask(o, "which site has the most fridges");
    assert.match(a.text, /^Juniper Commissary and Juniper Harbourside tie for the most units: 7 units each\. Counting fridges alone, every location has 5\./);
    a = await ask(o, "how many readings were out of range this week");
    assert.match(a.text, /^31 of 40,320 readings in the last 7 days were out of range \(99\.9% in range\)\./);
    a = await ask(o, "can priya see the money tab");
    assert.match(a.text, /^Yes: Priya \(an operator\) can see the Money tab, with the plan and the bills\./);
    assert.match(a.text, /only an owner \(Morgan\) can change the plan, pause or cancel/);
    a = await ask(o, "what's the bakery fridge in C");
    assert.match(a.text, /Prep fridge, bakery \(8\.1°C/);
    a = await ask(o, "is anyone getting phoned right now");
    assert.match(a.text, /^No: no phone is ringing right now\./);
    assert.match(a.text, /calls are off on this server, so no phone rang; it would have phoned Morgan/);
    a = await ask(AT8.y(), "what does heard from 2 minutes ago mean");
    assert.match(a.text, /^“Heard from 2 minutes ago” is how long ago that unit's sensor last sent a reading\./);
    // 5. Another language: "No, English only", whatever the question's own language.
    for (const words of ["do you have it in german? my staff dont read english well", "Gibt es das auf Deutsch?"]) {
      a = await ask(v, words);
      assert.match(a.text, /^No: Kryozyn is in English only, with no German version\./, words);
    }
    // 7. Odd trades, from the sign-up kinds and the pricing page.
    a = await ask(v, "we're a brewery, fermenters run at 18°C, can it watch those");
    assert.match(a.text, /^Yes, with a range you set: Kryozyn has no fermenting preset/);
    assert.match(a.text, /Change limit/);
    assert.match(a.text, /danger_below/);
    a = await ask(v, "fishmonger here, ice display limits?");
    assert.match(a.text, /^Kryozyn has no fish preset: a fish display starts on a food fridge's limit, alert over 41°F \(5°C\) for 20 minutes\./);
    a = await ask(v, "is a Konditorei covered");
    assert.match(a.text, /^Yes: a konditorei is a bakery or café, so it signs up as Restaurant or café/);
    a = await ask(v, "which business type do i pick on signup for an ice cream van");
    assert.match(a.text, /^Pick Restaurant or café for an ice cream van\./);
    // 9. Wording.
    a = await ask(v, "whats the catch tho");
    assert.match(a.text, /Texts are included on every plan, and phone calls on Growth and Enterprise \(Starter sends texts only\)/);
    assert.doesNotMatch(a.text, /Texts and calls are included/);
    a = await ask(v, "whats 5c in f");
    assert.match(a.text, /^5°C is 41°F\./);
    a = await ask(AT8.t(), "whats 5c in f");
    assert.match(a.text, /^5°C is 41 degrees Fahrenheit \(41°F\)\./);
    assert.doesNotMatch(a.text, /5°C is 5°C/);
    a = await ask(v, "is a nursery priced like a cafe");
    assert.match(a.text, /^No: a nursery signs up as Other \/ not listed and is priced by quote/);
    a = await ask(v, "how much for a florist");
    assert.match(a.text, /^Florists are priced by quote/);
    a = await ask(v, "how much for a brewery");
    assert.match(a.text, /^Breweries are priced by quote/);
    // 8. A UAE number as it is written there.
    a = await ask(v, "is 050 123 4567 ok for dubai");
    assert.match(a.text, /saved as \+971 50 123 4567/);
  } finally { restore(); }
});

// ---------------------------------------------------------------- the what-if carried
test("3.55.0: a follow-up that changes a count, asks by the year or changes the kind of unit carries the last what-if", async () => {
  const restore = pinClock(PINNED_NOW);
  try {
    for (const who of ["v", "p", "s", "t"]) {
      const chat = AT8[who]();
      await ask(chat, "2 cafes with 4 and 6 fridges, how much");
      assert.match((await ask(chat, "what if the second had 13 instead")).text, /^17 fridges or freezers across 2 locations: Growth, \$343 a month/, who);
      assert.match((await ask(chat, "and a third cafe with 3?")).text, /^20 fridges or freezers across 3 locations: Growth, \$492 a month/, who);
      assert.match((await ask(chat, "and paid yearly?")).text, /\$4,920 a year/, who);
      await ask(chat, "how much for 4 restaurants with 9 fridges each");
      assert.match((await ask(chat, "and with 12 each?")).text, /^48 fridges or freezers across 4 locations: Growth, \$716 a month/, who);
      assert.match((await ask(chat, "what about 5 of them")).text, /\$820\.50 a month/, who);
    }
    const o = AT8.o();
    await ask(o, "if we add a 4th location with 9 fridges");
    assert.match((await ask(o, "and if it had 13 instead?")).text, /^4 locations: Growth, \$641 a month/);
    assert.match((await ask(o, "what would that be yearly")).text, /\$6,410 a year/);
    // A new sentence is a new what-if, from the account's own units.
    assert.match((await ask(o, "add a 4th site with 12 fridges")).text, /^4 locations: Growth, \$626 a month/);
  } finally { restore(); }
});

// ---------------------------------------------------------------- the key pill
test("3.55.0: \"Add my AI key\" is offered on the console and to someone signed in, never to an anonymous visitor", () => {
  for (const pathname of ["/", "/pricing", "/help"]) {
    const visitor = chatAt(pathname, { signedIn: false });
    const labels = H.PANEL.ownPills(visitor.given.welcomePills, H.BASE + pathname).map((x) => x.label);
    assert.ok(!labels.includes("Add my AI key"), `${pathname}: ${labels}`);
    const member = chatAt(pathname, { signedIn: true });
    assert.equal(H.PANEL.ownPills(member.given.welcomePills, H.BASE + pathname).slice(-1)[0].label, "Add my AI key", pathname);
  }
  const owner = chatAt("/console", { signedIn: true });
  assert.equal(H.PANEL.ownPills(owner.given.welcomePills, `${H.BASE}/console`).slice(-1)[0].label, "Add my AI key");
});
