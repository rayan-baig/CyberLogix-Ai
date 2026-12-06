// Round 31 (3.54.0): concepts first. A narrow idea (what one alert costs,
// when the calls start, when a sensor counts as offline, a battery, a
// tax at a rate, the coldest unit, which button closes an alert) is
// found from its concepts and answered before a broader route can take
// it, on every page; more abbreviations are made plain; follow-ups carry
// the unit, the site and the figure they follow; each plan's sensor cap
// is kept; units are summed over unequal sites; and a visitor is told
// what a signed-in owner is. In Node:
// `node --test tests/js/kryozyn-pilot-r31.test.js`. The pages and the
// scoring come from tests/js/pilot-harness.js.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const H = require("./pilot-harness.js");

const { chatAt, pinClock, PINNED_NOW, score29, HAS, AT8 } = H;

// ---------------------------------------------------------------- how a row says where it is asked
//
// [words, want, lead?, "H" for a hard one], as round 30: want is an answer
// id ("a|b" for either) for every place or by place, and a lead is the
// pattern the answer's first sentence must match (HAS: anywhere in it).
// The eight places (AT8): a visitor on the home page (v), /pricing (p)
// and /help (h); the demo owner on the console (o) and /today (y); the
// US trial (s), the UK trial (t, °C, no sensors) and the German one (g).
const VIS = (id) => ({ v: id, p: id, h: id });
const OY = (id) => ({ o: id, y: id });
const TRI = (id) => ({ s: id, t: id, g: id });
const BUY = (id) => ({ v: id, p: id, h: id, s: id, t: id, g: id });
const NOTYN = /^(?!(?:Yes|No)\b)/;
const QUOTE = "quote";
const STATUS = "status|reading|limitnow";
const CALLAT = "calls|speed|escalate";
const FEES = "fees";

// ---------------------------------------------------------------- round 31's table
//
// 328 new phrasings, 254 of them hard, written before anything was
// changed and scored as it stood: 1,009 of 1,862 question-and-page pairs
// right (54.2%), 405 confident wrong (a wrong answer or a wrong lead),
// 448 honest notes; 185 of the 328 phrasings right on every page. Now
// all of them (CHANGELOG 3.54.0).
const ROUND31 = [
  // A. What one alert costs, every way it is said (checked before the food loss).
  ["what does one alert cost me on the trial", FEES, /^Nothing|^No\b|free|included/, "H"],
  ["what is the cost of a single alert", FEES, /^Nothing|^No\b|free|included/, "H"],
  ["how much do you charge me each time a fridge alerts", FEES, /^Nothing|^No\b|free|included/, "H"],
  ["what's the price of one text alert", FEES, /^Nothing|^No\b|free|included/, "H"],
  ["cost per alert?", FEES, /^Nothing|^No\b|free|included/, "H"],
  ["does every alarm cost extra", FEES, /^No\b|Nothing|included/, "H"],
  ["will i be billed for each sms", FEES, /^No\b|Nothing|included/, "H"],
  ["how much is a phone call alert", FEES, /Nothing|included|free/, "H"],
  ["are the calls charged per minute", FEES, /^No\b|Nothing|included/, "H"],
  ["alerts cost how much each?", FEES, /Nothing|included|free/, "H"],
  ["what do i pay when an alert goes off", FEES, /Nothing|included|free/, "H"],
  ["is there a fee for every alarm text", FEES, /^No\b|Nothing|included/, "H"],
  ["what does an alert set me back", FEES, /Nothing|included|free/, "H"],
  ["single alert price", FEES, /Nothing|included|free/, "H"],
  ["how much are alerts", FEES, /Nothing|included|free/, "H"],
  // B. Abbreviations that flip a meaning.
  ["nr of sensors with low batt", OY("battery|online"), /\b(?:0|no|none|No)\b/i, "H"],
  ["any low batt?", OY("battery|online"), /\b(?:0|no|none|No)\b/i, "H"],
  ["qty of units w low battery", OY("battery|online"), /\b(?:0|no|none|No)\b/i, "H"],
  ["how many batts need replacing", OY("battery|online"), /\b(?:0|no|none|No)\b/i, "H"],
  ["batt lvl on the walk-in freezer at old mill", OY("battery"), null, "H"],
  ["how many sensors r offline", OY("online"), /\b(?:0|no|none|All|all)\b/, "H"],
  ["no. of fridges w alerts open", OY("status|week|alert|count"), /\b1\b|one/i, "H"],
  ["approx price for 4 fridges", BUY(QUOTE), /\$149/, "H"],
  ["$ for 2 fridges per mo", BUY(QUOTE), /\$59/, "H"],
  ["how much p/m for 5 fridges", BUY(QUOTE), /\$149/, "H"],
  ["cost/mo 3 fridges", BUY(QUOTE), /\$59/, "H"],
  ["whats the temp of the dairy cooler rn", { o: STATUS, y: STATUS, s: STATUS }, HAS(/36\.5/), "H"],
  ["frzr temps at harbourside", OY(STATUS), HAS(/1\.9|-1\.4/), "H"],
  ["msg limit per day?", "textcap", null, "H"],
  ["info abt the trial pls", "trial", HAS(/14 days/), "H"],
  ["do u guys have an app 4 android", "app|mobile", null, "H"],
  ["can i chg my pw", "pwchange|password", null, "H"],
  ["acct owner?", OY("person|roles|bizname|canrole|teamcount"), null, "H"],
  ["mins before a fridge alert goes out", "wait|speed|limitnow", /20 minutes/, "H"],
  ["wkly alerts summary", OY("week|did"), null, "H"],
  // C. A plan's sensor cap respected; past Growth's, Enterprise.
  ["8 restaurants with 8 fridges each, which plan and price", BUY(QUOTE), /Enterprise/, "H"],
  ["6 sites with 10 fridges each, what plan", BUY(QUOTE), /Enterprise/, "H"],
  ["60 fridges across 5 locations price", BUY(QUOTE), /Enterprise/, "H"],
  ["we have 55 sensors in total over 6 restaurants, which plan", BUY(QUOTE), /Enterprise/, "H"],
  ["5 restaurants with 10 fridges each, monthly cost", BUY(QUOTE), /Growth/, "H"],
  ["4 sites, 12 fridges each — growth?", BUY(QUOTE), /Growth/, "H"],
  ["is growth ok for 70 sensors", "quote|plan", /Enterprise|^No\b/, "H"],
  ["max sensors on growth", "plan", /50/, "H"],
  ["what's the most sensors growth can take", "plan", /50/, "H"],
  ["what if i have 1200 sensors", BUY("quote|plan"), /talk to us|Talk to us|quote/i, "H"],
  ["10 locations with 6 fridges each price per month", BUY(QUOTE), /Enterprise/, "H"],
  ["2 locations with 30 fridges each", BUY(QUOTE), /Enterprise/, "H"],
  ["can growth handle 51 units", "quote|plan", /Enterprise|^No\b/, "H"],
  ["which plan for 100 fridges", BUY("quote|plan"), /Enterprise/, "H"],
  // D. When a call starts, every way it is said.
  ["when does it start phoning people", CALLAT, /10 minutes/, "H"],
  ["when do the calls kick in", CALLAT, /10 minutes/, "H"],
  ["how long till it rings me", CALLAT, /10 minutes/, "H"],
  ["after how long do you start calling", CALLAT, /10 minutes/, "H"],
  ["when will it phone me if i ignore the text", CALLAT, /10 minutes/, "H"],
  ["how many minutes before the phone calls start", CALLAT, /10 minutes/, "H"],
  ["at what point does it ring the team", CALLAT, /10 minutes/, "H"],
  ["how soon does the calling begin", CALLAT, /10 minutes/, "H"],
  ["when does the call escalation kick in", CALLAT, /10 minutes/, "H"],
  ["how long before it rings if nobody answers", CALLAT, /10 minutes/, "H"],
  ["when do you start ringing people", CALLAT, /10 minutes/, "H"],
  ["how quickly does a call follow the text", CALLAT, /10 minutes/, "H"],
  // E. Tax worked out when the rate is given; before any tax when it isn't.
  ["what would 5 fridges cost", { t: QUOTE }, /\$149/],
  ["plus VAT at 20%?", { t: "tax" }, /\$70\.80|\$178\.80/, "H"],
  ["what is $149 plus 19% MwSt", "tax", /\$177\.31/, "H"],
  ["how much is $447 plus 8.25% sales tax", "tax", /\$483\.88/, "H"],
  ["$59 with 20% vat", "tax", /\$70\.80/, "H"],
  ["149 + 10% gst", "tax", /\$163\.90/, "H"],
  ["add 13% hst to $149", "tax", /\$168\.37/, "H"],
  ["what's my bill with 7% sales tax", OY("tax"), /\$478\.29/, "H"],
  ["does the price include vat", "tax", /before any tax/, "H"],
  ["is sales tax extra", "tax", /before any tax|tax/i, "H"],
  ["growth for one site incl 21% btw", "tax", /\$180\.29/, "H"],
  ["starter with 5% tax", "tax", /\$61\.95/, "H"],
  // F. Units summed over unequal sites; the site count never read as units.
  ["I run 2 cafes, one with 2 fridges, the other with 5. cost?", BUY(QUOTE), /\b7\b[^$]*\$298/, "H"],
  ["and 5 more fridges at the second one?", BUY(QUOTE), /\b12\b[^$]*\$298/, "H"],
  ["3 shops: 2 fridges at one, 4 at another and 6 at the third, price", BUY(QUOTE), /\b12\b[^$]*\$447/, "H"],
  ["two restaurants, 12 fridges in one and 3 in the other", BUY(QUOTE), /\b15\b[^$]*\$328/, "H"],
  ["2 sites - 4 units at one, 9 at the other. monthly?", BUY(QUOTE), /\b13\b[^$]*\$298/, "H"],
  ["we have 2 bakeries, the first has 3 fridges the second has 2", BUY(QUOTE), /\b5\b[^$]*\$298/, "H"],
  ["3 cafes with 1, 2 and 3 fridges, how much", BUY(QUOTE), /\b6\b[^$]*\$447/, "H"],
  ["2 pubs: one has 11 fridges, the other has 4", BUY(QUOTE), /\b15\b[^$]*\$313/, "H"],
  ["one cafe with 2 fridges and another with 8, price per month", BUY(QUOTE), /\b10\b[^$]*\$298/, "H"],
  ["2 locations, 3 fridges at the first and 3 at the second", BUY(QUOTE), /\b6\b[^$]*\$298/, "H"],
  // G. Follow-ups that carry what was asked before.
  ["how many days have i got left", TRI("trialend"), { s: /9 days/, t: /14 days/, g: /14 days/ }, "H"],
  ["how long have i got on the trial", TRI("trialend"), { s: /9 days/, t: /14 days/, g: /14 days/ }, "H"],
  ["days remaining?", TRI("trialend"), { s: /9 days/, t: /14 days/, g: /14 days/ }, "H"],
  ["which fridge is too warm right now", OY("status|warmest"), HAS(/Prep fridge, bakery/)],
  ["how long has it been like that", OY("alarm|status|alert"), /hour|since/, "H"],
  ["what do i press once i've sorted it", "fixed|warm|onit", /It's fixed/, "H"],
  ["what button do i hit when it's fixed", "fixed|warm|onit", /It's fixed/, "H"],
  ["i've dealt with it, now what do i click", "fixed|warm|onit", /It's fixed/, "H"],
  ["is the walk-in freezer at harbourside ok", OY(STATUS), HAS(/-1\.4/)],
  ["what's its limit?", OY("limitnow|limits"), /10°F/, "H"],
  ["and how about the bar fridge there", OY(STATUS), HAS(/37\.5/), "H"],
  ["what's the cake fridge reading", { g: STATUS }, HAS(/4\.2/)],
  ["what's its limit", { g: "limitnow|limits" }, /5°C/, "H"],
  ["how much for 3 restaurants", BUY(QUOTE), /\$447/],
  ["with 15% tax?", BUY("tax"), /\$514\.05/, "H"],
  ["how much for 2 fridges", BUY(QUOTE), /\$59/],
  ["and with a freezer too?", BUY(QUOTE), /\$59/, "H"],
  ["and one more fridge?", BUY(QUOTE), /\$149/, "H"],
  // H. A visitor on /help gets what the help page says, as a signed-in owner does.
  ["how many hours before a sensor counts as offline", "noreadings|power|online|speed", /30 minutes/, "H"],
  ["how many hrs before a sensor counts as offline", "noreadings|power|online|speed", /30 minutes/, "H"],
  ["when is a sensor considered offline", "noreadings|power|online|speed", /30 minutes/, "H"],
  ["how long can a sensor be silent before you warn me", "noreadings|power|online|speed", /30 minutes/, "H"],
  ["forgot my pasword", "password|pwchange", /Forgot your password/, "H"],
  ["i forgot my passwrd", "password|pwchange", /Forgot your password/, "H"],
  ["cant remember my password", "password|pwchange", /Forgot your password/, "H"],
  ["locked out of my account", "password|pwchange", /Forgot your password/, "H"],
  ["reset pw", "password|pwchange", null, "H"],
  ["what happens when a sensor goes offline", "noreadings|power|online", HAS(/30 minutes/), "H"],
  ["how long is the alert wait for a fridge", "wait|limitnow|speed", /20 minutes/],
  ["what temp does a freezer alert at", "limits|limitnow", /10°F|-12\.2°C/, "H"],
  // I. Gaps: from the real sector list, the code and the privacy statement.
  ["is a vet clinic priced like a pharmacy", "sector|pharmacy", /^Yes\b/, "H"],
  ["do you have pricing for vets", "sector|pharmacy", /vet|clinic|\$199/i, "H"],
  ["how much for a veterinary practice", "sector|pharmacy|quote", /vet|clinic|\$199/i, "H"],
  ["is there a german language version", "lang", /English/, "H"],
  ["can I use the site in spanish", "lang", /English/, "H"],
  ["is the app available in french", "lang", /English/, "H"],
  ["what limit should a fridge be at in celsius", "limits", /5°C/, "H"],
  ["fridge limit in °C?", "limits", /5°C/, "H"],
  ["what's the safe freezer temperature in celsius", "limits", /-12\.2°C/, "H"],
  ["is it GDPR compliant, where is my data stored", "datawhere|privacy", /GDPR|doesn't name|privacy statement/, "H"],
  ["are you gdpr compliant", "datawhere|privacy", /GDPR/, "H"],
  ["is my data kept in the EU", "datawhere", /doesn't name|country/, "H"],
  ["we store breast milk at our nursery, can we use this", "nonfridge|limits|limit|sector", /milk|limit/i, "H"],
  ["what range for a breast milk fridge", "nonfridge|limits|limit", /limit/i, "H"],
  ["whats the catch", "catch", /\$59|catch/i, "H"],
  ["what's the catch with the free trial", "catch|trial", /card|catch/i, "H"],
  ["sounds too good, what's the catch?", "catch", /\$59|catch/i, "H"],
  ["any hidden costs i should know about", "fees|catch", /^No\b|No hidden|setup fee|nothing/i, "H"],
  ["what is the coldest unit we have", OY("warmest"), /Walk-in freezer|-1\.4/, "H"],
  ["which fridge is the coldest", OY("warmest"), /Blast chiller|34\.9/, "H"],
  ["coldest freezer right now?", OY("warmest"), /-1\.4/, "H"],
  ["print the inspector log for the commissary only", OY("log"), /location|site|Commissary/i, "H"],
  ["can i get the inspector log for just one site", "log", /location|site/i, "H"],
  ["log for the health inspector, harbourside only", OY("log"), /location|site|Harbourside/i, "H"],
  // J. The demo owner's own account, said a new way.
  ["anything need my attention", OY("status"), HAS(/Prep fridge, bakery/)],
  ["is everything alright at old mill", OY("status"), null],
  ["temp of the salads fridge", OY(STATUS), HAS(/37\.8/)],
  ["reading on the blast chiller at commissary", OY(STATUS), HAS(/34\.9/), "H"],
  ["what's harbourside's walkin cooler at", OY(STATUS), HAS(/36\.7/), "H"],
  ["which unit is the warmest", OY("warmest"), /bakery/],
  ["warmest freezer?", OY("warmest"), /freezer/i, "H"],
  ["who is on call right now", OY("oncall"), /Morgan/],
  ["who's covering tonight", OY("oncall"), /Morgan/, "H"],
  ["how much do we pay a month", OY("bill"), /\$447/],
  ["when's the next invoice", OY("bill"), /Dec/, "H"],
  ["what plan are we on", OY("bill|plan"), /Growth/],
  ["how many units do we have in total", OY("count|usage"), /\b20\b/],
  ["how many freezers at old mill", OY("count|sites"), /\b1\b/, "H"],
  ["how many sensors can we still add", OY("usage"), /30/, "H"],
  ["who closed the old mill freezer alert", OY("pastalert|week"), /Priya/],
  ["when did that happen", OY("pastalert|week"), null, "H"],
  ["how many alerts this week", OY("week"), /2 alerts/],
  ["has the bakery fridge been answered", OY("alarm|status|alert|whotold"), null, "H"],
  ["who got texted about the bakery fridge", OY("whotold|team|alert"), null, "H"],
  ["what's priya's mobile", OY("contact"), /\+1 555 010 0142/],
  ["is the food in the bakery fridge safe", OY("food"), null],
  ["what does the bakery alert mean", OY("alert|alarm"), null],
  ["what should i do about the bakery fridge", OY("warm|alert|alarm"), null, "H"],
  ["who can see our account", OY("teamcount|roles|canrole|person|addlogin|privacy"), null, "H"],
  ["make me an insurance pack", "pack"],
  ["is any sensor not reporting", OY("online|noreadings"), null, "H"],
  ["any sensors offline at harbourside", OY("online"), null, "H"],
  ["what's the limit on the dessert display", OY("limitnow"), HAS(/41°F/), "H"],
  ["change the limit on the bar fridge to 39", OY("limit"), /Change limit/, "H"],
  ["how do i pause alerts on the blast chiller while we clean it", "unitpause", null, "H"],
  ["what if harbourside closed", OY(QUOTE), /\$298/],
  ["how much would 2 more sites add", OY(QUOTE), /\$670\.50/, "H"],
  ["what would we save paying yearly", OY("yearly|quote"), /\$894/, "H"],
  ["is the commissary walk-in freezer 2 ok", OY(STATUS), HAS(/-1\.3/), "H"],
  ["how's the ice cream freezer doing", OY(STATUS), HAS(/1\.9/), "H"],
  ["pastry fridge harbourside reading?", OY(STATUS), HAS(/37\.9/), "H"],
  ["grill fridge old mill temp", OY(STATUS), HAS(/37\.4/), "H"],
  ["sauce fridge?", OY(STATUS), HAS(/37\.8/), "H"],
  ["how many people get the alerts", OY("teamcount|team"), /3\b/, "H"],
  ["who's ade", OY("person|contact"), null, "H"],
  ["is theo allowed to close alerts", OY("canrole|person|roles"), null, "H"],
  ["what time zone are we on", OY("timezone"), null],
  ["show me last night's readings for the walk-in freezer at old mill", OY("history|overnight|unitweek"), null, "H"],
  // K. The US trial (3 units, the bakery fridge's alert open).
  ["how many calls have i got left", { s: "callsleft" }, /4\b/, "H"],
  ["what's the dairy cooler at", { s: STATUS }, HAS(/36\.5/)],
  ["is the bakery fridge still warm", { s: "status|alarm|alert|reading" }, HAS(/46\.5/), "H"],
  ["who's on my alert list", { s: "team" }, HAS(/Sam[\s\S]*Rosa/), "H"],
  ["what's rosa's number", { s: "contact" }, /\+1 555 010 0178/],
  ["when do my quiet hours for rosa end", { s: "quiet" }, /Rosa/, "H"],
  ["what will i pay after the trial for these 3", { s: "trialafter|quote|bill" }, /\$59/, "H"],
  ["can i add 2 more sensors on the trial", { s: "trialunits|usage|addunit" }, /5\b|\b2\b/, "H"],
  ["what happens on day 15", TRI("trialafter|trialend"), null, "H"],
  ["do i need to cancel before the trial ends", TRI("trialafter|cancel|trial|trialend"), HAS(/nothing moves you|Nothing moves you|No\b/), "H"],
  ["will you charge my card when the trial ends", TRI("trialafter|nocard|trial"), /card|No\b/i, "H"],
  // L. The UK trial (°C, no sensors yet) and the German one (°C, 2 units).
  ["what's a fridge's limit in my units", { t: "limits|limitnow", g: "limits|limitnow" }, HAS(/5°C/), "H"],
  ["how do i connect my first sensor", { t: "connect|addunit|steps" }, null],
  ["no sensors showing, why", { t: "noreadings|connect|next" }, null, "H"],
  ["what's next for me", { t: "next|helpmenu" }, null, "H"],
  ["will my uk mobile get texts", { t: "country" }, /United Kingdom \(\+44\)/, "H"],
  ["is it priced in pounds", { t: "currency", g: "currency" }, /dollars/, "H"],
  ["how much is that in euros", { g: "currency" }, /dollars/, "H"],
  ["what's the chest freezer at", { g: STATUS }, HAS(/-19\.4/)],
  ["is the kuchen fridge ok", { g: "status|miss" }, null, "H"],
  ["what's the freezer limit in celsius", { g: "limitnow|limits", t: "limits" }, HAS(/-12\.2°C/), "H"],
  ["how much will 2 sensors cost me after the trial", { g: "trialafter|quote|bill" }, /\$59/, "H"],
  ["can my partner in munich get the alerts", { g: "country" }, /Germany \(\+49\)/, "H"],
  ["does it show celsius", "celsius", /^Yes|°C/, "H"],
  // M. A visitor, said new ways.
  ["what's this thing do", VIS("about|what"), null, "H"],
  ["how does it know my fridge is warm", "about|sensors|what|warm", null, "H"],
  ["can I try it for free first", "trial|try", /You're on it|14 days|free/i, "H"],
  ["no credit card needed?", "nocard|trial|paycard", /^No\b|no card/i, "H"],
  ["what do i need to buy", "sensors", null, "H"],
  ["do i buy sensors from you", "sensors", null, "H"],
  ["which sensors work with kryozyn", "sensors", null],
  ["how long to set up", "setuptime|easy", null],
  ["can my staff use it without training", "training"],
  ["does it work in australia", "country", null, "H"],
  ["what if the wifi drops overnight", "power|ifwarm", HAS(/30 minutes/), "H"],
  ["will it wake me at 3am", "calls|quiet", null, "H"],
  ["can i stop texts at night", "quiet"],
  ["how quickly will i know", "speed", /60 seconds/],
  ["what happens if nobody answers", "calls|escalate", HAS(/10 minutes/), "H"],
  ["can I export my data", "export|retention"],
  ["how long do you keep readings", "retention"],
  ["will an inspector accept it", "accept|haccp"],
  ["is it haccp compliant", "haccp|accept", null, "H"],
  ["who's behind kryozyn", "company"],
  ["can i cancel any time", "cancel", /^Yes|any time/i],
  ["do you offer refunds", "cancel", /No refunds/],
  ["is there a setup fee", "fees", /^No\b|no setup/i],
  ["monthly vs yearly price", "yearly|price", null, "H"],
  ["what do you charge for a pharmacy", BUY("pharmacy|quote"), /\$199/],
  ["price for a florist", VIS("sector|quote"), HAS(/quote/i), "H"],
  ["do you work with butchers", VIS("sector|cafe"), HAS(/\$149|butcher/i)],
  ["can I use it for a wine cellar", "nonfridge", null],
  ["does it work with a walk-in cooler", "sensors|nonfridge|sector|about", null, "H"],
  ["see a demo", VIS("demo|seeing")],
  ["what does an alert text look like", "alerttext", null],
  ["can alerts go to whatsapp", "channels", /^No\b|text/i],
  ["can alerts go by email too", "email", null],
  ["how many people can get alerts", "team|textcap|addperson", null, "H"],
  ["do i need a smartphone", "anyphone|mobile", null, "H"],
  ["can I see it on my ipad", "mobile|app", null, "H"],
  ["is my data safe", "privacy"],
  ["do you sell my data", "privacy", /^No\b/],
  ["where is the data stored", "datawhere", null],
  ["can it control my fridge", "control|security", /^No\b/],
  ["can someone hack it", "security"],
  ["what if you go bust", "bust"],
  ["help", "helpmenu"],
  ["is there a discount for 6 restaurants", BUY(QUOTE), /10%/, "H"],
  ["7 restaurants paid yearly", BUY(QUOTE), /\$9,387/, "H"],
  ["what's the cheapest plan", "cheapest|price", /\$59/],
  ["starter vs growth difference", "plan|starter|price", null, "H"],
  ["does starter include calls", "starter|calls|plan", /^No\b/, "H"],
  // N. Hard mixes, everywhere.
  ["what does it cost per alert on growth", FEES, /Nothing|included|free/, "H"],
  ["if a fridge alerts 10 times a day do i pay more", FEES, /^No\b|Nothing|included/, "H"],
  ["texts: free or paid?", FEES, NOTYN, "H"],
  ["is calling extra on growth", FEES, /^No\b|included|Nothing/, "H"],
  ["how long after the text does the phone ring", CALLAT, /10 minutes/, "H"],
  ["does it ring straight away or wait", CALLAT, HAS(/10 minutes/), "H"],
  ["if i don't reply how long till the call", CALLAT, /10 minutes/, "H"],
  ["how long before a freezer alert", "wait|speed|limitnow", /30 minutes/, "H"],
  ["how long before an offline text", "noreadings|power|online|speed", /30 minutes/, "H"],
  ["$149 inc tax at 20 percent", "tax", /\$178\.80/, "H"],
  ["what's 3 locations plus 10% tax", BUY("tax"), /\$491\.70/, "H"],
  ["pricing for a 3 site group with 5, 6 and 12 fridges", BUY(QUOTE), /\b23\b[^$]*\$477/, "H"],
  ["one site 20 fridges price", BUY(QUOTE), /\$299/, "H"],
  ["cost for 50 sensors at one site", BUY(QUOTE), /Growth[^$]*\$749|\$749[^.]*Growth/, "H"],
  ["cost for 51 sensors at one site", BUY(QUOTE), /Enterprise/, "H"],
  ["what's the warmest unit and the coldest", OY("warmest"), null, "H"],
  ["how many of our sensors have low battery", OY("battery|online"), /\b(?:0|no|none|No)\b/i, "H"],
  ["any batteries low at commissary", OY("battery|online"), /\b(?:0|no|none|No)\b/i, "H"],
  ["lowest battery?", OY("battery"), /57%|Walk-in freezer 2/, "H"],
  ["which sensor's battery is lowest", OY("battery"), /57%|Walk-in freezer 2/, "H"],
  ["whats the battery like on the sensors", OY("battery|online"), null, "H"],
  ["how do i change a battery", "battery", null, "H"],
  ["i run a nursery with a milk fridge, will it work", VIS("nonfridge|sector|limits|cafe"), null, "H"],
  ["is there a version in german", "lang", /English/, "H"],
  ["sprechen sie deutsch", "lang", /English/, "H"],
  ["what languages does the site come in", "lang", /English/, "H"],
  ["are vets one of your sectors", VIS("sector|pharmacy"), /vet|clinic/i, "H"],
  ["do dental clinics get pharmacy pricing", "sector|pharmacy", /^Yes\b/, "H"],
  ["does the privacy policy mention gdpr", "datawhere|privacy", /GDPR/, "H"],
  ["what's the catch with no card", "catch|nocard|trial", /card/i, "H"],
  ["is there a catch?", "catch", /\$59|catch/i, "H"],
  ["can i filter the inspector log by location", "log", /location|site/i, "H"],
  ["inspector log for one location only?", "log", /location|site/i, "H"],
  ["which is the coldest fridge at harbourside", OY("warmest"), /Prep fridge, hot line|37\.2|Blast chiller|35\.1/, "H"],
  ["what do i press after it's fixed", "fixed|warm|onit", /It's fixed/, "H"],
  ["once it's back to normal what button", "fixed|warm|onit", /It's fixed/, "H"],
  ["how long has the bakery fridge been warm", OY("alarm|status|alert"), /hour|since/, "H"],
  ["how long's it been over", OY("alarm|status|alert"), /hour|since/, "H"],
  ["since when has the bakery fridge been out of range", OY("alarm|status|alert"), /hour|since/, "H"],
  ["trial days left?", TRI("trialend"), { s: /9 days/, t: /14 days/, g: /14 days/ }, "H"],
  ["how much longer do i have free", TRI("trialend"), { s: /9 days/, t: /14 days/, g: /14 days/ }, "H"],
  ["when does my free period run out", TRI("trialend"), null, "H"],
  ["how many days until i have to pay", TRI("trialend|trialafter"), { s: /9 days/, t: /14 days/, g: /14 days/ }, "H"],
  // O. Help-page parity: what a visitor is told matches the signed-in answer.
  ["how long before a fridge alert", "wait|speed|limitnow|door", /20 minutes/, "H"],
  ["how long is a sensor allowed to be offline", "noreadings|power|online|speed", /30 minutes/, "H"],
  ["what counts as offline", "noreadings|power|online", /30 minutes/, "H"],
  ["how do i reset my password", "password|pwchange", null],
  ["password reset link not arriving", "password|pwchange|delivery|noreadings", null, "H"],
  ["how do i add a person to the alerts", "addperson|team", null, "H"],
  ["how do i rename a fridge", "rename"],
  ["how do i remove a sensor", "removeunit"],
  ["what's a sensor key", "sensorkey"],
  ["how do i send a test alert", "testalert"],
  ["why didn't my test text arrive", "testfail|delivery"],
  ["what does closed by hand mean", "closedhand"],
  ["how do i record food thrown away", "foodrecord|lossnote"],
  ["what does I'm on it do", "onit|alert|fixed", null, "H"],
  ["can I change the alert wait", "wait"],
  ["can i stop one fridge alerting during a delivery", "unitpause|door", null, "H"],
  ["will a door left open wake us", "door"],
  ["my sensor isn't sending readings", "noreadings|online"],
  ["do bluetooth sensors work", "bluetooth"],
  ["how do I make a proof report", "proof"],
  ["can my insurer check the report is real", "verify"],
  ["what does a viewer see", "roles|canrole|narrowrole|addlogin", null, "H"],
  ["how do i add someone who can sign in", "addlogin"],
  ["can I get alerts in celsius", "celsius", null, "H"],
  ["what if the power goes out", "power"],
  ["does it work without wifi", "power|sensors", null, "H"],
  ["how much is an extra fridge past 10", "extraunit|price|quote", /\$15/, "H"],
  ["can i pay by card", "paycard"],
  ["what happens if i stop paying", "lapse"],
  ["can I get a longer trial", "longertrial"],
  ["how do I talk to a person", "human"],
  ["can I book a call with sales", "human", null, "H"],
];

// ---------------------------------------------------------------- round 31's unseen batch
//
// 140 more new phrasings, 124 of them hard, written after the fixes above
// and scored once before anything more was changed: 709 of 837 pairs
// right (84.7%), 58 confident wrong, 78 honest notes; 117 of the 140
// right on every page. Now all of them (CHANGELOG 3.54.0).
const UNSEEN31 = [
  // What an alert costs, new words.
  ["any charge when it texts me about a warm fridge", FEES, /^No\b|Nothing|included/, "H"],
  ["do i get billed per notification", FEES, /^No\b|Nothing|included/, "H"],
  ["how much does each phone call alert cost us", FEES, /Nothing|included|free/, "H"],
  ["price per sms?", FEES, /Nothing|included|free/, "H"],
  ["r alerts extra", FEES, /^No\b|Nothing|included/, "H"],
  ["what's an alarm going to cost me", FEES, /Nothing|included|free/, "H"],
  ["cost of 1 text alert", FEES, /Nothing|included|free/, "H"],
  // When the calls start, new words.
  ["when does the robot call me", CALLAT, /10 minutes/, "H"],
  ["how long do you wait before ringing my phone", CALLAT, /10 minutes/, "H"],
  ["at what stage do the phone calls happen", CALLAT, /10 minutes/, "H"],
  ["after the sms how long till a call", CALLAT, /10 minutes/, "H"],
  ["will it call straight after the text", CALLAT, HAS(/10 minutes/), "H"],
  ["how quick does the call escalation start", CALLAT, /10 minutes/, "H"],
  // Batteries, abbreviated and plain.
  ["how many low batts do we have", OY("battery|online"), /\b(?:0|no|No)\b/, "H"],
  ["batt status pls", OY("battery|online"), null, "H"],
  ["which sensors need new batteries", OY("battery|online"), /\b(?:0|no|No)\b/, "H"],
  ["battery % on the ice cream freezer", OY("battery"), /64%/, "H"],
  ["weakest battery at old mill", OY("battery"), /Old Mill/, "H"],
  // Caps: Growth's 50, Enterprise past it.
  ["9 locations each with 7 fridges, which plan", BUY(QUOTE), /Enterprise/, "H"],
  ["52 sensors one site cost", BUY(QUOTE), /Enterprise/, "H"],
  ["how much for 45 fridges at one location", BUY(QUOTE), /Growth/, "H"],
  ["growth plan sensor limit?", "plan", /50/, "H"],
  ["what's the biggest plan and how many sensors", "plan|cheapest|price", /1,000|Enterprise/, "H"],
  ["2000 sensors across our hotels, price?", BUY("quote|plan"), /talk to us|quote/i, "H"],
  ["6 restaurants, 9 fridges each — monthly?", BUY(QUOTE), /Enterprise/, "H"],
  // Tax with a rate.
  ["$59 + 21% vat = ?", "tax", /\$71\.39/, "H"],
  ["whats 149 with 6.5% tax", "tax", /\$158\.69/, "H"],
  ["price incl. 20% VAT for starter", "tax", /\$70\.80/, "H"],
  ["2 restaurants plus 8% sales tax", BUY("tax"), /\$321\.84/, "H"],
  ["add 5% gst to my bill", OY("tax"), /\$469\.35/, "H"],
  ["does the $149 include vat", "tax", /before any tax/, "H"],
  ["how much for 4 fridges", BUY(QUOTE), /\$149/],
  ["and with 25% vat on top?", BUY("tax"), /\$186\.25/, "H"],
  // Unequal sites.
  ["two cafes: 6 fridges in the first, 1 in the second. cost?", BUY(QUOTE), /\b7\b[^$]*\$298/, "H"],
  ["3 sites, one has 2 fridges, one has 4, one has 15, how much", BUY(QUOTE), /\b21\b[^$]*\$522/, "H"],
  ["a bakery with 3 fridges and a deli with 6, what would i pay", BUY(QUOTE), /\b9\b[^$]*\$298/, "H"],
  ["2 shops with 4 and 8 fridges, monthly price", BUY(QUOTE), /\b12\b[^$]*\$298/, "H"],
  ["and 3 more at the first one?", BUY(QUOTE), /\b15\b[^$]*\$298/, "H"],
  ["4 locations with 2, 3, 5 and 11 fridges", BUY(QUOTE), /\b21\b[^$]*\$611/, "H"],
  // Follow-ups.
  ["what's warm right now", OY("status|warmest"), HAS(/bakery/)],
  ["since when?", OY("alarm|status|alert"), /hour|since/, "H"],
  ["is the food in it ok", OY("food"), null, "H"],
  ["how much longer is my free trial", TRI("trialend"), { s: /9 days/, t: /14 days/, g: /14 days/ }, "H"],
  ["how many days are left", TRI("trialend"), { s: /9 days/, t: /14 days/, g: /14 days/ }, "H"],
  ["what do i click when it's back to normal", "fixed|warm|onit", /It's fixed/, "H"],
  ["which button once the fridge is cold again", "fixed|warm|onit", /It's fixed/, "H"],
  ["cost for 3 cafes", BUY(QUOTE), /\$447/],
  ["inc 10% tax?", BUY("tax"), /\$491\.70/, "H"],
  ["what's the ice cream freezer at", OY(STATUS), HAS(/1\.9/)],
  ["and its battery?", OY("battery"), /64%/, "H"],
  // Visitor parity on /help and the public pages.
  ["after how many minutes does a sensor show as offline", "noreadings|power|online|speed", /30 minutes/, "H"],
  ["how long till a dead sensor is flagged", "noreadings|power|online|speed", /30 minutes/, "H"],
  ["sensor silent for an hour, would i know", "noreadings|power|online|speed", HAS(/30 minutes/), "H"],
  ["i've forgotten my password", "password|pwchange", /Forgot your password/, "H"],
  ["password forgoten help", "password|pwchange", /Forgot your password/, "H"],
  ["how do i get back into my account", "password|pwchange|signin", null, "H"],
  // Gaps, new words.
  ["is the website available in german", "lang", /English/, "H"],
  ["can i switch the console to spanish", "lang", /English/, "H"],
  ["do you offer a french version", "lang", /English/, "H"],
  ["vet surgery pricing?", "pharmacy|sector", /vet|clinic|\$199/i, "H"],
  ["we're an animal hospital, what's the price", "pharmacy|sector|quote", /vet|clinic|\$199/i, "H"],
  ["dentist with a vaccine fridge, which price", "pharmacy|sector|quote", /\$199|clinic|dent/i, "H"],
  ["fridge temperature limit in celsius please", "limits", /5°C/, "H"],
  ["what should a freezer be in degrees c", "limits", /-12\.2°C/, "H"],
  ["what does the privacy policy say about gdpr", "datawhere|privacy", /GDPR/, "H"],
  ["are you dsgvo compliant", "datawhere|privacy", /GDPR/, "H"],
  ["daycare with a fridge for babies' milk, can we use it", "nonfridge|sector|limits", /limit|milk/i, "H"],
  ["what's the downside / catch", "catch", /catch/i, "H"],
  ["ok so where's the catch", "catch", /catch/i, "H"],
  ["coldest sensor right now", OY("warmest"), /-1\.4|Walk-in freezer/, "H"],
  ["which freezer is the coldest", OY("warmest"), /-1\.4/, "H"],
  ["can the haccp log be just for old mill", OY("log"), /location|site|Old Mill/i, "H"],
  ["inspector report for a single site?", "log|proof", /location|site/i, "H"],
  // The owner, new words.
  ["anything wrong right now", OY("status"), HAS(/bakery/)],
  ["has anyone acknowledged the bakery fridge", OY("alarm|alert|whotold|status"), null, "H"],
  ["what should we do about the prep fridge in the bakery", OY("alarm|warm|alert"), null, "H"],
  ["no of open alerts", OY("status|week|alert|count"), /\b1\b|one/i, "H"],
  ["who owns this account", OY("roles|person|bizname"), /Morgan/, "H"],
  ["how many units at old mill", OY("count|sites"), /\b6\b/],
  ["what's the dessert display temp", OY(STATUS), HAS(/37\.6/), "H"],
  ["what's my bill per year", OY("bill|yearly|quote"), /\$5,364|\$4,470/, "H"],
  ["if we add 6 fridges at harbourside what's the bill", OY(QUOTE), /\$492/, "H"],
  ["who's priya", OY("person|contact|roles"), /Priya/, "H"],
  ["what's the wait on the walk-in freezer at old mill", OY("limitnow|wait"), /30/, "H"],
  ["how many sensors left before our cap", OY("usage"), /30/, "H"],
  ["what's theo allowed to do", OY("canrole|person|roles"), /viewer/i, "H"],
  // Trials, new words.
  ["how many free calls do i have left", { s: "callsleft", t: "callsleft", g: "callsleft" }, /\b(?:4|5)\b/, "H"],
  ["will my german number get alerts", { g: "country" }, /Germany \(\+49\)/, "H"],
  ["is the cake fridge too warm", { g: STATUS }, HAS(/4\.2/), "H"],
  ["what's the chest freezer's limit in fahrenheit", { g: "limitnow|limits" }, /10°F/, "H"],
  ["after my trial how much is it for these 2", { g: "trialafter|quote|bill" }, /\$59/, "H"],
  ["what do i do first", { t: "next|connect|steps" }, null, "H"],
  ["can i connect a 6th sensor on trial", TRI("trialunits|trialcap"), /5\b/, "H"],
  ["will i be charged automatically after 14 days", TRI("trialafter|nocard|trial|trialend"), /^No\b|Nothing|nothing/, "H"],
  ["can rosa get calls at night", { s: "quiet|calls|person" }, null, "H"],
  // Pricing and how it works, new words.
  ["how much is it for one coffee shop with two fridges", BUY(QUOTE), /\$59/, "H"],
  ["what do 3 pharmacies cost each month", BUY("quote|pharmacy"), /\$597/, "H"],
  ["yearly price for 2 cafes", BUY(QUOTE), /\$2,980/, "H"],
  ["five restaurant group discount?", BUY(QUOTE), /10%/, "H"],
  ["starter or growth with a fridge and 3 freezers", BUY(QUOTE), /^(?!Yes|No).*Growth/, "H"],
  ["can i pay yearly", "yearly", null],
  ["is there a monthly minimum", "cancel|price|fees", null, "H"],
  ["what's included in growth", "plan|price|starter", null, "H"],
  ["phone calls on starter?", "calls|starter", /^No\b|texts/i, "H"],
  ["how fast is the first text", "speed", /60 seconds/, "H"],
  ["does a short door opening set it off", "door", /^No\b/, "H"],
  ["can I set my own fridge limit", "limit|limits", null, "H"],
  ["can 3 people get the texts", "team|textcap|addperson", null, "H"],
  ["does it need wifi", "power|sensors", null, "H"],
  ["what sensors should i buy", "sensors"],
  ["do you have a demo i can click around", VIS("demo|try"), null, "H"],
  ["is there a contract", "cancel", null],
  ["who makes this", "company"],
  ["does it work in canada", "canada|country"],
  ["can it alert my whole team at once", "team|calls|sametime", null, "H"],
  ["how do alerts reach me if i don't have a smartphone", "anyphone", null, "H"],
  ["what's the alert message like", "alerttext", null, "H"],
  ["can I see readings history", "history|log", null, "H"],
  ["is the data encrypted", "privacy|security", null, "H"],
  ["what happens to my data if i leave", "retention|export", null, "H"],
  ["can my insurer see the readings", "insurerview|verify|pack", null, "H"],
  ["how do i get an insurance pack", "pack"],
  ["can i turn off alerts for one freezer for an hour", "unitpause", null, "H"],
  ["what if a freezer defrosts at 2am", "unitpause|defrost", null, "H"],
  ["is a reading of 45f too warm for a fridge", "reading|limits", /Yes|over|too warm|above/i, "H"],
  ["what if the power cuts out overnight", "power|ifwarm", HAS(/30 minutes/), "H"],
  ["text alerts free or paid", FEES, NOTYN, "H"],
  ["is there a cost per call or is it included", FEES, NOTYN, "H"],
  ["help me pick a plan for 2 fridges", BUY("quote|plan"), /Starter|\$59/, "H"],
  ["price per extra fridge after 10", "extraunit|price|quote", /\$15/, "H"],
  ["how many sensors on a trial", "trialunits|trial", /5\b/, "H"],
  ["do i need to give a card for the trial", "nocard|trial", /^No\b/, "H"],
  ["what if i forget to cancel", "trialafter|cancel|trial", null, "H"],
  ["how do I cancel", "cancel"],
  ["refund if I'm unhappy?", "cancel", /No refunds|refund/i, "H"],
  ["can I talk to someone", "human"],
  ["can I get a quote for a lab", "sector|quote|human", null, "H"],
  ["is it for florists", VIS("sector"), null, "H"],
  ["hiya", "hello|helpmenu"],
  ["thx", "hello|helpmenu|miss", null],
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

test("3.54.0: round 31's table: concepts first, abbreviations, caps, unequal sites, tax at a rate, follow-ups, a visitor told what an owner is", async () => {
  assert.ok(ROUND31.length >= 300, String(ROUND31.length));
  assert.ok(ROUND31.filter((r) => r[3] === "H").length * 2 >= ROUND31.length);
  const { wrong, asked, missed, right, confident } = await scored(ROUND31);
  if (process.env.PILOT_SCORE) {
    console.log(`ROUND31 ${ROUND31.length} phrasings, ${right}/${asked} right, ${confident} confident wrong, ${missed} honest notes; hard ${hardPart(ROUND31, wrong)}\n${wrong.join("\n")}`);
  }
  assert.deepEqual(wrong, []);
});

test("3.54.0: round 31's unseen batch, scored once before it was put right, gets its answers too", async () => {
  assert.ok(UNSEEN31.length >= 120, String(UNSEEN31.length));
  assert.ok(UNSEEN31.filter((r) => r[3] === "H").length * 2 >= UNSEEN31.length);
  const { wrong, asked, right, confident, missed } = await scored(UNSEEN31);
  if (process.env.PILOT_SCORE) {
    console.log(`UNSEEN31 ${UNSEEN31.length} phrasings, ${right}/${asked} right, ${confident} confident wrong, ${missed} honest notes; hard ${hardPart(UNSEEN31, wrong)}\n${wrong.join("\n")}`);
  }
  assert.deepEqual(wrong, []);
});

// ---------------------------------------------------------------- the reviewer's repros, word for word
test("3.54.0: the reviewer's repros get their answers, word for word", async () => {
  const restore = pinClock(PINNED_NOW);
  try {
    // 1. What one alert costs, before the food lost.
    const g = AT8.g();
    let a = await ask(g, "what does one alert cost me on the trial");
    assert.equal(a.topic, "fees");
    assert.match(a.text, /^Nothing: alerts cost nothing on the free trial/);
    assert.doesNotMatch(a.text, /thrown away/i);
    const o = AT8.o();
    a = await ask(o, "what is the cost of a single alert");
    assert.equal(a.topic, "fees");
    assert.match(a.text, /^Nothing per alert/);
    // 2. "batt" is a battery, and the low ones are counted: none.
    a = await ask(o, "nr of sensors with low batt");
    assert.equal(a.topic, "battery");
    assert.match(a.text, /^No low batteries: 0 of 20 sensors\./);
    assert.doesNotMatch(a.text, /^20 fridges/);
    // 3. Growth's 50-sensor cap: 64 is Enterprise, as the pricing page's plan table says.
    const p = AT8.p();
    a = await ask(p, "8 restaurants with 8 fridges each, which plan and price");
    assert.match(a.text, /^64 fridges or freezers across 8 locations: Enterprise, \$1,072\.80 a month\./);
    assert.match(a.text, /Growth takes up to 50 sensors in all/);
    assert.match(a.text, /\[Talk to us\]\(\/help#contact\)/);
    // 4. When the calls start: 10 minutes, on /today and the console.
    for (const chat of [AT8.y(), o]) {
      a = await ask(chat, "when does it start phoning people");
      assert.equal(a.topic, "calls");
      assert.match(a.text, /^After 10 minutes with no answer\./);
    }
    // 5. Tax at a rate: worked out, the rate the asker's.
    const t = AT8.t();
    await ask(t, "what would 5 fridges cost");
    a = await ask(t, "plus VAT at 20%?");
    assert.match(a.text, /^\$149 a month plus 20% tax is \$178\.80 a month, \$29\.80 of it tax\./);
    assert.match(a.text, /The 20% is the rate you gave/);
    a = await ask(p, "what is $149 plus 19% MwSt");
    assert.match(a.text, /^\$149 plus 19% tax is \$177\.31/);
    a = await ask(p, "how much is $447 plus 8.25% sales tax");
    assert.match(a.text, /^\$447 plus 8\.25% tax is \$483\.88/);
    a = await ask(p, "does the price include vat");
    assert.match(a.text, /^Prices are before any tax/);
    // 6. Unequal sites summed; the site count is never a unit count.
    a = await ask(p, "I run 2 cafes, one with 2 fridges, the other with 5. cost?");
    assert.match(a.text, /^7 fridges or freezers across 2 locations \(2 and 5\): Growth, \$298 a month\./);
    a = await ask(p, "and 5 more fridges at the second one?");
    assert.match(a.text, /^12 fridges or freezers across 2 locations: Growth, \$298 a month\./);
    // 7. Follow-ups and phrasings that missed.
    a = await ask(AT8.s(), "how many days have i got left");
    assert.match(a.text, /^Your free trial ends on .+: 9 days left\./);
    await ask(o, "which fridge is too warm right now");
    a = await ask(o, "how long has it been like that");
    assert.match(a.text, /^Commissary \/ Prep fridge, bakery has been too warm for 1 hour/);
    a = await ask(AT8.y(), "what do i press once i've sorted it");
    assert.match(a.text, /^Press It's fixed on Commissary \/ Prep fridge, bakery/);
    // 8. A visitor on /help: the offline time and a misspelt password.
    const h = AT8.h();
    for (const words of ["how many hours before a sensor counts as offline", "how many hrs before a sensor counts as offline"]) {
      a = await ask(h, words);
      assert.match(a.text, /^After 30 minutes with no reading, a sensor counts as offline/);
    }
    a = await ask(h, "forgot my pasword");
    assert.equal(a.topic, "password");
    // 9. The gaps, from the code and the pages.
    a = await ask(p, "is a vet clinic priced like a pharmacy");
    assert.match(a.text, /^Yes: a vet's, a doctor's or a dentist's practice signs up as Clinic or vet, which is priced and set up as a pharmacy/);
    a = await ask(p, "is there a german language version");
    assert.match(a.text, /^No: Kryozyn is in English only, with no German version\./);
    a = await ask(p, "what limit should a fridge be at in celsius");
    assert.match(a.text, /^A fridge: under 5°C \(41°F\)\./);
    a = await ask(p, "is it GDPR compliant, where is my data stored");
    assert.match(a.text, /^The privacy statement doesn't mention GDPR or claim compliance with it/);
    assert.match(a.text, /on our servers and our sub-processors' servers/);
    assert.doesNotMatch(a.text, /\bis GDPR compliant\b|\bare GDPR compliant\b/i);
    a = await ask(p, "we store breast milk at our nursery, can we use this");
    assert.match(a.text, /no breast-milk setting of its own/);
    assert.match(a.text, /Change limit/);
    a = await ask(p, "whats the catch");
    assert.equal(a.topic, "catch");
    assert.match(a.text, /no card/);
    assert.match(a.text, /Cancel any time/);
    a = await ask(o, "what is the coldest unit we have");
    assert.match(a.text, /^Harbourside \/ Walk-in freezer is the coldest unit right now: -1\.4°F/);
    a = await ask(o, "print the inspector log for the commissary only");
    assert.equal(a.topic, "log");
    assert.match(a.text, /^The log has no filter for one location/);
  } finally { restore(); }
});

// ---------------------------------------------------------------- each plan's cap, every way a count is said
//
// Starter up to 3 at one location, Growth up to 50 sensors in all,
// Enterprise up to 1,000 (domain.PLAN_TIERS, on Pilot's script tag), and
// past that a quote: by the plain price, the what-if bill, a count at
// each site and a chain alike.
test("3.54.0: every plan-recommendation path keeps each plan's sensor cap", async () => {
  const restore = pinClock(PINNED_NOW);
  try {
    const plan = (n) => (n > 1000 ? "talk" : n > 50 ? "Enterprise" : "Growth");
    for (const who of ["v", "p", "h", "s"]) {
      const chat = AT8[who]();
      for (const n of [4, 49, 50, 51, 64, 999, 1000, 1001, 1500]) {
        for (const words of [`${n} fridges at one site, cost?`, `price for ${n} sensors in one kitchen`]) {
          const a = await ask(chat, words);
          const want = plan(n);
          if (want === "talk") assert.match(a.text, /more than Enterprise's 1,000 sensors, so talk to us/, `${who}: ${words}`);
          else assert.match(a.text, new RegExp(`^${n} (?:fridges?|sensors?|fridges? or freezers?)[^.]*: ${want}, \\$`), `${who}: ${words} -> ${a.text.slice(0, 90)}`);
        }
      }
      for (const [places, each] of [[5, 10], [6, 9], [8, 8], [4, 12], [10, 6]]) {
        const a = await ask(chat, `${places} restaurants with ${each} fridges each, which plan`);
        assert.match(a.text, new RegExp(`^${places * each} fridges(?: or freezers)? across ${places} locations: ${plan(places * each)}, \\$`), `${who}: ${places}x${each} -> ${a.text.slice(0, 90)}`);
      }
      const split = await ask(chat, "two sites, one with 30 fridges and the other with 25, price");
      assert.match(split.text, /^55 fridges or freezers across 2 locations \(30 and 25\): Enterprise, \$/);
    }
    // The cap asked about itself.
    const p = AT8.p();
    assert.match((await ask(p, "max sensors on growth")).text, /^Growth takes up to 50 sensors in all/);
    assert.match((await ask(p, "what's the biggest plan and how many sensors")).text, /^Enterprise is the largest plan: up to 1,000 sensors/);
    assert.match((await ask(p, "is growth ok for 70 sensors")).text, /^No: 70 fridges or freezers: Enterprise/);
  } finally { restore(); }
});

// ---------------------------------------------------------------- tax at a rate, worked in cents
test("3.54.0: a rate given is added to the amount, in cents with halves up; with none, prices are before any tax", async () => {
  const restore = pinClock(PINNED_NOW);
  try {
    const cents = (usd, rate) => Math.floor(Math.round(usd * 100) * rate / 100 + 0.5 + 1e-9);
    const money = (c) => `$${(c / 100).toLocaleString("en-US", { minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;
    for (const who of ["v", "o", "g"]) {
      const chat = AT8[who]();
      for (const usd of [59, 149, 447, 1072.8]) {
        for (const rate of [5, 6.5, 7, 8.25, 10, 13, 19, 20, 21, 25]) {
          for (const words of [`$${usd} plus ${rate}% tax`, `what is $${usd} with ${rate}% vat`, `$${usd} + ${rate}% gst?`]) {
            const a = await ask(chat, words);
            assert.equal(a.topic, "tax", `${who}: ${words}`);
            const total = Math.round(usd * 100) + cents(usd, rate);
            assert.ok(a.text.includes(` is ${money(total)}`), `${who}: ${words} -> ${a.text.slice(0, 80)} (want ${money(total)})`);
            assert.match(a.text, new RegExp(`The ${String(rate).replace(".", "\\.")}% is the rate you gave`));
          }
        }
      }
      for (const words of ["is vat included", "do your prices include sales tax", "is it plus tax"]) {
        assert.match((await ask(chat, words)).text, /^Prices are before any tax/, `${who}: ${words}`);
      }
    }
    // The figure just quoted, the account's own bill, and a plan named.
    const o = AT8.o();
    assert.match((await ask(o, "what's my bill with 7% sales tax")).text, /^Your bill \(\$447 a month\) plus 7% tax is \$478\.29 a month/);
    const v = AT8.v();
    await ask(v, "how much for 3 restaurants");
    assert.match((await ask(v, "with 15% tax?")).text, /^\$447 a month plus 15% tax is \$514\.05 a month/);
    assert.match((await ask(v, "starter with 5% tax")).text, /^Starter \(\$59 a month\) plus 5% tax is \$61\.95 a month/);
  } finally { restore(); }
});

// ---------------------------------------------------------------- units summed over unequal sites
test("3.54.0: units are summed over unequal sites, every way it is said, and a follow-up adds where it is told", async () => {
  const restore = pinClock(PINNED_NOW);
  try {
    const priceOf = (counts) => 149 * counts.length + 15 * counts.reduce((a, n) => a + Math.max(0, n - 10), 0);
    const says = [
      (a, b) => `2 cafes, one with ${a} fridges, the other with ${b}, cost?`,
      (a, b) => `${a} fridges at one, ${b} at the other, how much`,
      (a, b) => `two shops: the first has ${a} fridges, the second has ${b}. price?`,
      (a, b) => `2 pubs, one has ${a} fridges and the other has ${b}`,
      (a, b) => `one cafe with ${a} fridges and another with ${b}, monthly`,
      (a, b) => `2 sites with ${a} and ${b} fridges, how much`,
      (a, b) => `a bakery with ${a} fridges and a deli with ${b}, what would i pay`,
    ];
    for (const who of ["v", "p", "s"]) {
      const chat = AT8[who]();
      for (const [a, b] of [[2, 5], [1, 1], [3, 12], [9, 11], [4, 4]]) {
        for (const say of says) {
          const words = say(a, b);
          const got = await ask(chat, words);
          assert.equal(got.topic, "quote", `${who}: ${words}`);
          assert.match(got.text, new RegExp(`^${a + b} fridges or freezers across 2 locations \\(${a} and ${b}\\): Growth, \\$${priceOf([a, b]).toLocaleString("en-US")} a month`), `${who}: ${words} -> ${got.text.slice(0, 90)}`);
        }
      }
      assert.match((await ask(chat, "3 cafes with 1, 2 and 3 fridges, how much")).text, /^6 fridges or freezers across 3 locations \(1, 2 and 3\): Growth, \$447/);
      await ask(chat, "2 shops with 4 and 8 fridges, monthly price");
      assert.match((await ask(chat, "and 3 more at the first one?")).text, /^15 fridges or freezers across 2 locations: Growth, \$298/);
    }
  } finally { restore(); }
});

// ---------------------------------------------------------------- abbreviations, made plain
const SLANG31 = [
  ["nr of sensors with low batt", "number of sensors with low battery"], ["how many batts", "how many batteries"], ["batt lvl", "battery level"],
  ["qty of units", "number of units"], ["approx price for 4 fridges", "price for 4 fridges"], ["cost/mo 3 fridges", "cost a month 3 fridges"],
  ["$ for 2 fridges per mo", "price for 2 fridges a month"], ["how much p/m", "how much a month"], ["can i chg my pw", "can i change my password"],
  ["frzr temps", "freezer temperatures"], ["2 frzrs", "2 freezers"], ["forgot my pasword", "forgot my password"], ["i forgot my passwrd", "i forgot my password"],
  ["wkly alerts", "weekly alerts"], ["$149 plus 19% MwSt", "$149 plus 19% VAT"], ["growth incl 21% btw", "growth including 21% VAT"],
  ["how many sensors r offline", "how many sensors are offline"], ["$149 inc tax", "$149 including tax"],
];
test("3.54.0: round 31's abbreviations are made plain before anything is matched", () => {
  const chat = AT8.v();
  for (const [given, want] of SLANG31) assert.equal(chat.given.normalise(given), want, given);
});

// ---------------------------------------------------------------- visitor and owner alike
test("3.54.0: a visitor is told the same rule as a signed-in owner: the offline time, the call wait, the button, the password", async () => {
  const restore = pinClock(PINNED_NOW);
  try {
    const rules = [
      ["when is a sensor considered offline", /^After 30 minutes with no reading, a sensor counts as offline/],
      ["how long till it rings me", /^After 10 minutes with no answer\./],
      ["what do i click when it's back to normal", /It's fixed/],
      ["how long before a freezer alert", /^A freezer waits 30 minutes out of range before anybody is texted/],
    ];
    for (const who of Object.keys(AT8)) {
      const chat = AT8[who]();
      for (const [words, lead] of rules) assert.match((await ask(chat, words)).text, lead, `${who}: ${words}`);
      const pw = await ask(chat, "forgot my pasword");
      assert.match(pw.text, /Forgot your password\?/, `${who}`);
    }
  } finally { restore(); }
});

// ---------------------------------------------------------------- a unit carried, and the coldest
test("3.54.0: a follow-up carries the unit an answer named; the coldest is the mirror of the warmest", async () => {
  const restore = pinClock(PINNED_NOW);
  try {
    const o = AT8.o();
    await ask(o, "what's warm right now");
    assert.match((await ask(o, "since when?")).text, /^Commissary \/ Prep fridge, bakery has been too warm for 1 hour/);
    await ask(o, "what's the ice cream freezer at");
    assert.match((await ask(o, "and its battery?")).text, /^Harbourside \/ Ice-cream freezer: battery 64%/);
    assert.match((await ask(o, "which fridge is the coldest")).text, /^Commissary \/ Blast chiller is the coldest fridge right now: 34\.9°F/);
    assert.match((await ask(o, "coldest freezer right now?")).text, /^Harbourside \/ Walk-in freezer is the coldest freezer right now: -1\.4°F/);
    assert.match((await ask(o, "warmest freezer?")).text, /^Harbourside \/ Ice-cream freezer is the warmest freezer for its limit/);
    assert.match((await ask(o, "lowest battery?")).text, /^The lowest battery is Commissary \/ Walk-in freezer 2, at 57%/);
  } finally { restore(); }
});

// ---------------------------------------------------------------- the key line, only for someone who can use it
test("3.54.0: \"Add your AI key\" under a built-in answer is offered only to someone signed in", () => {
  assert.equal(chatAt("/", { signedIn: false }).given.answerMore, false);
  assert.equal(chatAt("/help", { signedIn: false }).given.answerMore, false);
  assert.equal(chatAt("/", { signedIn: true }).given.answerMore, "Want more? Add your AI key to ask anything.");
});
