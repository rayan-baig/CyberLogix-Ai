// Round 30 (3.53.0): Pilot robust to wording. A normaliser for
// abbreviations and slang, unit counting before a plan or a price,
// either/or questions answered by naming which, typo-tolerant names on
// every answer, short follow-ups, synonym classes, one country answer
// everywhere, and the rest of the maths, in Node:
// `node --test tests/js/kryozyn-pilot-r30.test.js`. The pages and the
// scoring come from tests/js/pilot-harness.js.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const H = require("./pilot-harness.js");

const { chatAt, realDemo, realRota, pinClock, PINNED_NOW, DEMO_FIXTURE, DEMO_BILLS, DEMO_PEOPLE, ukTrial, UK_PEOPLE, UK_LIST,
  usTrial, deTrial, US_PEOPLE, US_LIST, DE_PEOPLE, DE_LIST, DEMO_LIST, score29, HAS } = H;

// ---------------------------------------------------------------- the eight places a question is asked
//
// Round 29's seven (a visitor on the home page and on /pricing, the demo
// owner on the console and on /today, the US, UK and German trials) and
// the help page, with every country phones.COUNTRIES knows on the script
// tag, as main.pilot_facts puts it there.
const PHONES_ALL = ["US|United States|1|1|10|10", "CA|Canada|1|1|10|10", "GB|United Kingdom|44|0|9|10", "IE|Ireland|353|0|7|9",
  "AU|Australia|61|0|9|9", "NZ|New Zealand|64|0|8|10", "DE|Germany|49|0|6|13", "FR|France|33|0|9|9", "ES|Spain|34||9|9",
  "IT|Italy|39||6|11", "NL|Netherlands|31|0|9|9", "BE|Belgium|32|0|8|9", "PT|Portugal|351||9|9", "CH|Switzerland|41|0|9|9",
  "AT|Austria|43|0|4|13", "SE|Sweden|46|0|7|9", "NO|Norway|47||8|8", "DK|Denmark|45||8|8", "FI|Finland|358|0|5|12",
  "PL|Poland|48||9|9", "GR|Greece|30||10|10", "CZ|Czechia|420||9|9", "MX|Mexico|52||10|10", "BR|Brazil|55|0|10|11",
  "ZA|South Africa|27|0|9|9", "NG|Nigeria|234|0|8|10", "KE|Kenya|254|0|9|9", "AE|United Arab Emirates|971|0|8|9",
  "IL|Israel|972|0|8|9", "IN|India|91|0|10|10", "SG|Singapore|65||8|8", "HK|Hong Kong|852||8|8", "JP|Japan|81|0|9|10",
  "PH|Philippines|63|0|10|10"].join(";");
const D = { data: { phoneCountries: PHONES_ALL } };
const ESC_US = { texted: ["Sam", "Rosa"], rung: ["Sam"], calls: true };
const AT30 = {
  v: () => chatAt("/", { signedIn: false, ...D }),
  p: () => chatAt("/pricing", { signedIn: false, ...D }),
  h: () => chatAt("/help", { signedIn: false, ...D }),
  o: () => chatAt("/console", { overview: realDemo(), rotations: realRota(), people: DEMO_PEOPLE, bills: DEMO_BILLS,
    escalation: DEMO_FIXTURE.escalation, alertList: DEMO_LIST, ...D }),
  y: () => chatAt("/today", { overview: realDemo(), rotations: realRota(), people: DEMO_PEOPLE, bills: DEMO_BILLS,
    escalation: DEMO_FIXTURE.escalation, alertList: DEMO_LIST, ...D }),
  s: () => chatAt("/console", { overview: usTrial(), rotations: [], people: US_PEOPLE, escalation: ESC_US, alertList: US_LIST, ...D }),
  t: () => chatAt("/console", { overview: ukTrial(), rotations: [], people: UK_PEOPLE, escalation: { texted: ["Alfie"], rung: ["Alfie"], calls: true }, alertList: UK_LIST, ...D }),
  g: () => chatAt("/console", { overview: deTrial(), rotations: [], people: DE_PEOPLE, escalation: { texted: ["Lena"], rung: ["Lena"], calls: true }, alertList: DE_LIST, ...D }),
};

// ---------------------------------------------------------------- how a row says where it is asked
//
// [words, want, lead?, "H" for a hard one]. want is an answer id ("a|b"
// for either) for every place, or by place; a lead is the pattern the
// answer's first sentence must match (HAS: anywhere in it), by place too.
const VIS = (id) => ({ v: id, p: id, h: id });
const OY = (id) => ({ o: id, y: id });
const TRI = (id) => ({ s: id, t: id, g: id });
const SIGNED = (id) => ({ o: id, y: id, s: id, t: id, g: id });
const BUY = (id) => ({ v: id, p: id, h: id, s: id, t: id, g: id });
// An either/or question never starts with Yes or No.
const NOTYN = /^(?!(?:Yes|No)\b)/;
const QUOTE = "quote";
const PRICE = "price|quote";
const STATUS = "status|reading|limitnow";
// A number abroad is the country answer (one id everywhere).
const COUNTRY = "country";
const HUMAN = "human";

// ---------------------------------------------------------------- round 30's table
//
// Written before anything was changed and scored as it stood (CHANGELOG
// 3.53.0 has the score). New phrasings, more than half of them hard:
// several units summed, abbreviations, misspelt names, follow-ups,
// either/or, mixed units and sums.
const ROUND30 = [
  // A. Unit counting: every unit word summed before the plan or the price.
  ["café with 3 fridges and a freezer, which plan do I need", BUY(QUOTE), /Growth.*\$149|\$149.*Growth/, "H"],
  ["deli: two fridges, one freezer and a display case, monthly cost?", BUY(QUOTE), /\$149/, "H"],
  ["i have a fridge and a freezer, what plan", BUY("quote|plan"), /Starter|\$59/, "H"],
  ["small bakery, 1 walk-in and 2 reach-ins, price?", BUY(QUOTE), /Starter.*\$59|\$59/, "H"],
  ["shop with 2 chillers + an ice cream freezer how much", BUY(QUOTE), /\$59/, "H"],
  ["restaurant w/ 8 fridges, 2 freezers and a walk-in cooler, cost per month", BUY(QUOTE), /\$164/, "H"],
  ["price for five fridges and three freezers", BUY(QUOTE), /\$149/, "H"],
  ["bar with a cellar and 3 fridges how much a month", BUY(QUOTE), /\$149/, "H"],
  ["two cafes each with 4 fridges price", BUY(QUOTE), /\$298/, "H"],
  ["3 fridges, a freezer and a wine fridge at one cafe, total monthly?", BUY(QUOTE), /\$149/, "H"],
  ["how much for 12 fridges and 3 freezers in one kitchen", BUY(QUOTE), /\$224/, "H"],
  ["pizza place, 2 fridges 1 freezer, cheapest plan?", BUY("quote|cheapest"), /\$59/, "H"],
  ["food truck w 1 fridge and 1 freezer, cost", BUY(QUOTE), /\$59/, "H"],
  ["we've got 4 display cases and 2 freezers, monthly?", BUY(QUOTE), /\$149/, "H"],
  ["how much for 3 fridges plus 2 freezers", BUY(QUOTE), /\$149/],
  ["ice cream shop with six ice cream freezers price", BUY(QUOTE), /\$149/, "H"],
  ["4 frdges and a freezr how much", BUY(QUOTE), /\$149/, "H"],
  ["a cafe with 2 fridges and a freezer, starter or growth?", BUY(QUOTE), /^(?!Yes|No).*Starter.*\$59/, "H"],
  ["starter or growth for 5 fridges", BUY(QUOTE), /^(?!Yes|No).*Growth.*\$149/, "H"],
  ["is starter enough for 2 fridges and 2 freezers", BUY("quote|starter"), /^No\b.*Growth|Growth.*\$149/, "H"],
  ["what do i pay for 2 upright fridges, a chest freezer and a walk in", BUY(QUOTE), /\$149/, "H"],
  ["one fridge only, what's the price", BUY(QUOTE), /\$59/],
  ["coffee shop with one under-counter fridge and one freezer monthly fee", BUY(QUOTE), /\$59/, "H"],
  ["butcher with 2 walk-ins, 3 display cases and a freezer cost", BUY(QUOTE), /\$149/, "H"],
  ["3 fridges and 1 freezer and 1 cooler price per month", BUY(QUOTE), /\$149/, "H"],
  ["cafe, 3 fridges + freezer = which plan", BUY(QUOTE), /Growth/, "H"],
  ["price for a restaurant with ten fridges and two freezers", BUY(QUOTE), /\$179/, "H"],
  ["how much is it for 2 fridges", BUY(QUOTE), /\$59/],
  ["what's the cost for 9 fridges", BUY(QUOTE), /\$149/],
  ["two locations with 6 fridges and a freezer each, price", BUY(QUOTE), /\$298/, "H"],
  ["what plan for a fridge, a freezer and a beer cooler", BUY("quote|plan"), /Starter|\$59/, "H"],
  ["i run a small cafe with 4 units what would it cost", BUY(QUOTE), /\$149/],
  ["a pub with 2 cellars and 2 fridges, price", BUY(QUOTE), /\$149/, "H"],
  ["one fridge and two freezers, is starter ok", BUY("quote|starter"), /^Yes\b|Starter/, "H"],
  ["7 fridges how much", BUY(QUOTE), /\$149/],
  ["15 fridges one location cost", BUY(QUOTE), /\$224/],
  // B. Either/or: named, never a Yes or No first.
  ["will it call or only send texts", "calls", NOTYN, "H"],
  ["do you ring or just sms", "calls", NOTYN, "H"],
  ["texts or calls when a fridge warms up?", "calls", NOTYN, "H"],
  ["do I pay monthly or yearly", "yearly|price|cancel", NOTYN, "H"],
  ["is it celsius or fahrenheit", "celsius", NOTYN, "H"],
  ["do I buy the sensors or do you send them", "sensors", NOTYN, "H"],
  ["is the trial 14 days or 30", "trial|trialend|longertrial", /^(?!Yes|No).*14/, "H"],
  ["is the price per site or per fridge", "price|plan|quote", NOTYN, "H"],
  ["is the price in dollars or pounds", "currency", /^(?!Yes|No).*dollars/, "H"],
  ["email or text alerts?", "email|channels", NOTYN, "H"],
  ["does the alert go to everyone or just whoever is on call", SIGNED("team|oncall"), NOTYN, "H"],
  ["does it phone the owner or the whole team", "calls|team", NOTYN, "H"],
  ["starter or growth for a cafe with 3 fridges", BUY(QUOTE), /^(?!Yes|No).*Starter/, "H"],
  ["growth or starter, I've got 8 fridges", BUY(QUOTE), /^(?!Yes|No).*Growth/, "H"],
  ["wifi or cellular sensors?", "sensors|power", NOTYN, "H"],
  ["is the log a pdf or printed", "log", NOTYN, "H"],
  ["can I pay by card or invoice", "paycard|card", NOTYN, "H"],
  ["do I get a text or an email when the trial ends", "trialafter|trialend|trial", NOTYN, "H"],
  // C. Abbreviations and slang, put plain first.
  ["whats priyas nr", OY("contact"), /\+1 555 010 0142/, "H"],
  ["ade's no. pls", OY("contact"), /\+1 555 010 0143/, "H"],
  ["morgans num?", OY("contact"), /\+1 555 010 0141/, "H"],
  ["quiet hrs for rosa?", { s: "quiet" }, /Rosa/, "H"],
  ["how many mins b4 u text me", "wait|speed|limitnow|door", null, "H"],
  ["temp in walk-in cooler at old mill pls", OY(STATUS), /36\.8/, "H"],
  ["u guys do calls?", "calls", null, "H"],
  ["ur cheapest plan pls", VIS("cheapest|price"), /\$59/, "H"],
  ["how do i change my acct password", SIGNED("pwchange"), null, "H"],
  ["how many alerts this wk", OY("week"), /2 alerts/, "H"],
  ["info on pricing pls", VIS("price"), /\$59/, "H"],
  ["max temp b4 an alert?", "limitnow|limits", null, "H"],
  ["can u text 2 ppl at once", "team|sametime|addperson|textcap", null, "H"],
  ["pls show temps", OY("status"), null, "H"],
  ["nr of sensors on the trial?", "trialunits|trialcap", /5\b/, "H"],
  ["quiet hrs for priya?", OY("quiet"), null, "H"],
  ["who gets the msg when a fridge is warm", { o: "team", y: "team", s: "team" }, null, "H"],
  ["how long is the trial in wks", "trial|trialend", /14|two weeks|2 weeks/, "H"],
  ["plz help", "helpmenu", null, "H"],
  ["thx, and wats the price", VIS("price"), /\$59/, "H"],
  ["whats the temp of the bakery fridge rn", OY(STATUS), /46/, "H"],
  ["msg when its fixed?", "fixed|alert|calls|speed|miss", null, "H"],
  ["how do i add a temp sensor", "connect|addunit|steps", null, "H"],
  ["can u call me at nite if a freezer dies", "calls|ifwarm|quiet", null, "H"],
  ["is there a min contract", "cancel|planchange", null, "H"],
  ["whats ur refund policy", "cancel", null, "H"],
  ["any setup fee? thx", "fees", /^No\b|No setup fee/, "H"],
  ["how do i add ppl to the alerts", "team|addperson", null, "H"],
  ["wheres the inspector log pls", "log", null, "H"],
  ["acct closed how?", "closeaccount|cancel", null, "H"],
  ["sensor offline wat do", "noreadings|power", null, "H"],
  ["how many temps does it log per hr", "log|speed|history|miss", null, "H"],
  ["tmrw is my trial over?", TRI("trialend"), null, "H"],
  ["who's on call this wk", SIGNED("oncall"), null, "H"],
  ["msg the team a test pls", SIGNED("testalert"), null, "H"],
  // D. Misspelt and loose names of units and locations.
  ["frezer harbursde temp", OY(STATUS), HAS(/Harbourside \/ Ice-cream freezer[\s\S]*Harbourside \/ Walk-in freezer|Harbourside \/ Walk-in freezer[\s\S]*Harbourside \/ Ice-cream freezer/), "H"],
  ["how is the dessrt display at old mil", OY(STATUS), /37\.6/, "H"],
  ["comissary walkin freezer 2 temp", OY(STATUS), /Walk-in freezer 2.*-1\.3/, "H"],
  ["temp of walk-in freezer 1", OY(STATUS), /Walk-in freezer 1.*-0\.8/, "H"],
  ["temp of the walk in freezer", OY(STATUS), HAS(/Walk-in freezer 1[\s\S]*Walk-in freezer 2/), "H"],
  ["blast chiller commisary?", OY(STATUS), /34\.9/, "H"],
  ["is the bakrey fridge still warm", OY("status|alarm|alert|reading"), /46/, "H"],
  ["pastrey fridge harbourside", OY(STATUS), /37\.9/, "H"],
  ["bar fridge at old mil ok?", OY(STATUS), /37\.1/, "H"],
  ["ice crem freezer temp", OY(STATUS), /1\.9/, "H"],
  ["walkin cooler harboursid", OY(STATUS), /36\.7/, "H"],
  ["the dairy coolr reading", { o: STATUS, y: STATUS, s: STATUS }, /36\.5/, "H"],
  ["salad fridge old mill temp", OY(STATUS), /37\.8/, "H"],
  ["grill fridge?", OY(STATUS), /37\.4/, "H"],
  ["sauce fridge at the commissary", OY(STATUS), /37\.8/, "H"],
  ["hot line fridge temp", OY(STATUS), /37\.2/, "H"],
  ["harbourside bar fridge", OY(STATUS), /37\.5/, "H"],
  ["cake fridge temp", { g: STATUS }, /4\.2/, "H"],
  ["chest freezr?", { g: STATUS }, /-19\.4/, "H"],
  ["is the walkin freezer ok", { s: STATUS }, /Walk-in freezer 1/, "H"],
  ["freezer 2 commissary", OY(STATUS), /-1\.3/, "H"],
  ["old mill freezer", OY(STATUS), /-1\.1/, "H"],
  ["how cold is harbursides walk in freezer", OY(STATUS), /-1\.4/, "H"],
  ["commisary blast chilller", OY(STATUS), /34\.9/, "H"],
  ["dessert disply", OY(STATUS), /37\.6/, "H"],
  ["all the freezers temps", OY("status|count"), HAS(/Walk-in freezer 1[\s\S]*Ice-cream freezer|Ice-cream freezer[\s\S]*Walk-in freezer 1/), "H"],
  ["temp of freezer 3", OY("status|miss"), null, "H"],
  // E. Follow-ups: the last what-if, unit or person kept.
  ["what if I add 3 fridges at Harbourside", OY(QUOTE), /\$447/],
  ["and 5 more at Old Mill", OY(QUOTE), /\$462/, "H"],
  ["what about yearly", OY(QUOTE), /\$4,620/, "H"],
  ["how much for 2 restaurants", VIS(QUOTE), /\$298/],
  ["what about 7?", VIS(QUOTE), /\$938\.70/, "H"],
  ["and yearly?", VIS(QUOTE), /\$9,387/, "H"],
  ["how about one restaurant paid yearly", VIS(QUOTE), /\$1,490/, "H"],
  ["who closed the old mill freezer alert", OY("pastalert|whotold"), /Priya/],
  ["what did she do", OY("pastalert|whotold"), /Priya/, "H"],
  ["whats her number", OY("contact"), /\+1 555 010 0142/, "H"],
  ["and ade's?", OY("contact"), /\+1 555 010 0143/, "H"],
  ["temp of the dessert display", OY(STATUS), /37\.6/],
  ["and the bar fridge at harbourside?", OY(STATUS), /37\.5/, "H"],
  ["what about the walk-in cooler", OY(STATUS), HAS(/36\.3|36\.7|36\.8/), "H"],
  ["how much after the trial for 3 fridges", TRI(QUOTE), /\$59/],
  ["and with 2 more?", TRI(QUOTE), /\$149/, "H"],
  ["what's priya's number", OY("contact"), /0142/],
  ["and morgan's", OY("contact"), /0141/, "H"],
  ["how many units at old mill", OY("count|sites"), /\b6\b/],
  ["and at harbourside?", OY("count|sites"), /\b7\b/, "H"],
  ["what would 4 locations cost", VIS(QUOTE), /\$596/],
  ["plus 2 more?", VIS(QUOTE), /\$804\.60/, "H"],
  ["is the ice cream freezer ok", OY(STATUS), /1\.9/],
  ["what's its limit", OY("limitnow|limits"), /10°F/, "H"],
  ["price for 6 sites", VIS(QUOTE), /\$804\.60/],
  ["and for 8 sites", VIS(QUOTE), /\$1,072\.80/, "H"],
  // F. Synonym classes.
  ["how big is the team", OY("teamcount"), /3\b/, "H"],
  ["team size?", OY("teamcount"), /3\b/, "H"],
  ["how many ppl get alerts", OY("teamcount"), /3\b/, "H"],
  ["headcount on our account", OY("teamcount"), null, "H"],
  ["who receives the alerts", OY("team"), HAS(/Morgan[\s\S]*Priya[\s\S]*Ade/), "H"],
  ["who's on the alert list", OY("team"), HAS(/Morgan[\s\S]*Priya[\s\S]*Ade/), "H"],
  ["list everyone who gets texted", OY("team"), HAS(/Morgan[\s\S]*Priya[\s\S]*Ade/), "H"],
  ["who gets my alerts", { s: "team" }, HAS(/Sam[\s\S]*Rosa/)],
  ["who is getting alerts", OY("team"), HAS(/Morgan[\s\S]*Priya[\s\S]*Ade/), "H"],
  ["what happened with the old mill freezer", OY("pastalert"), /Priya|closed/, "H"],
  ["what happened last time", OY("pastalert|week"), null, "H"],
  ["what did priya do", OY("pastalert"), /Priya/, "H"],
  ["how was the last alert handled", OY("pastalert"), null, "H"],
  ["what happened with the alert on thursday", OY("pastalert|week"), null, "H"],
  ["can someone ring me back", HUMAN, /^No\b|call(?:-| )?back/i, "H"],
  ["can I speak to someone on the phone", HUMAN, null, "H"],
  ["is there a phone number I can call", HUMAN, null, "H"],
  ["request a callback", HUMAN, null, "H"],
  ["could a person call me", HUMAN, null, "H"],
  ["hola", "hello|helpmenu", /^(?:Hi|Hello)/, "H"],
  ["bonjour", "hello|helpmenu", /^(?:Hi|Hello)/, "H"],
  ["hallo", "hello|helpmenu", /^(?:Hi|Hello)/, "H"],
  ["ciao!", "hello|helpmenu", /^(?:Hi|Hello)/, "H"],
  ["buenos dias", "hello|helpmenu", /^(?:Hi|Hello)/, "H"],
  ["guten tag", "hello|helpmenu", /^(?:Hi|Hello)/, "H"],
  ["how many people can log in", OY("teamcount"), /3\b/],
  ["staff count", OY("teamcount"), null, "H"],
  ["who's on my team", OY("teamcount|team"), HAS(/Morgan[\s\S]*Priya/), "H"],
  ["how many on the alert list", OY("teamcount"), /3\b/, "H"],
  ["what happened to the bakery fridge", OY("status|alarm|alert|pastalert|whotold"), /46/, "H"],
  ["can you call me back tomorrow", HUMAN, null, "H"],
  ["i want a call from sales", HUMAN, null, "H"],
  // G. A number abroad, the same answer everywhere.
  ["my sous chef has a french number, will alerts reach him", COUNTRY, /^Yes: pick France \(\+33\)/, "H"],
  ["can I use a +353 number", COUNTRY, /^Yes: pick Ireland \(\+353\)/, "H"],
  ["will texts go to a german mobile", COUNTRY, /^Yes: pick Germany \(\+49\)/, "H"],
  ["my manager lives in australia, can she get the alerts", COUNTRY, /^Yes: pick Australia \(\+61\)/, "H"],
  ["does +44 work", COUNTRY, /^Yes: pick the United Kingdom \(\+44\)/, "H"],
  ["can I add a canadian number", COUNTRY, /^Yes: pick Canada \(\+1\)/, "H"],
  ["my chef's phone is spanish (+34)", COUNTRY, /^Yes: pick Spain \(\+34\)/, "H"],
  ["texts to ireland?", COUNTRY, /^Yes: pick Ireland/, "H"],
  ["+61 numbers ok?", COUNTRY, /^Yes: pick Australia/, "H"],
  ["can a +49 phone get calls", COUNTRY, /^Yes: pick Germany/, "H"],
  ["will it text a number in spain", COUNTRY, /^Yes: pick Spain/, "H"],
  ["do you support italian mobiles", COUNTRY, /^Yes: pick Italy \(\+39\)/, "H"],
  ["our cook is in portugal, can he be on the alert list", COUNTRY, /^Yes: pick Portugal \(\+351\)/, "H"],
  ["a dutch number for alerts, fine?", COUNTRY, /^Yes: pick the Netherlands \(\+31\)/, "H"],
  ["can alerts go to +91", COUNTRY, /^Yes: pick India \(\+91\)/, "H"],
  ["mexican cell phone ok for texts", COUNTRY, /^Yes: pick Mexico \(\+52\)/, "H"],
  ["can I add someone with a japanese number", COUNTRY, /^Yes: pick Japan \(\+81\)/, "H"],
  ["my partner is in new zealand, can she get texts", COUNTRY, /^Yes: pick New Zealand \(\+64\)/, "H"],
  ["swiss number ok?", COUNTRY, /^Yes: pick Switzerland \(\+41\)/, "H"],
  ["will a +33 number work for the alerts", COUNTRY, /^Yes: pick France/, "H"],
  ["can my brother in belgium get alerts", COUNTRY, /^Yes: pick Belgium \(\+32\)/, "H"],
  ["phone numbers from south africa?", COUNTRY, /^Yes: pick South Africa \(\+27\)/, "H"],
  ["texts to the uae?", COUNTRY, /^Yes: pick the United Arab Emirates \(\+971\)/, "H"],
  ["polish mobile for the alert list", COUNTRY, /^Yes: pick Poland \(\+48\)/, "H"],
  // H. Sums from pricing.py.
  ["chain discount total for 8 locations", BUY(QUOTE), /\$1,072\.80/, "H"],
  ["how much do 7 restaurants cost with the discount", BUY(QUOTE), /\$938\.70/, "H"],
  ["what does the chain discount look like for 9 sites", BUY(QUOTE), /\$1,206\.90/, "H"],
  ["yearly price for 1 restaurant", BUY(QUOTE), /\$1,490/, "H"],
  ["annual cost of starter", "yearly|price|quote|starter", /\$590/, "H"],
  ["how much would I save going yearly", OY("yearly|quote|saved"), /\$894/, "H"],
  ["what's my saving if I switch to annual", OY("yearly|quote"), /\$894/, "H"],
  ["how much cheaper is yearly for us", OY("yearly|quote"), /\$894/, "H"],
  ["a cafe and a pharmacy, monthly total", BUY(QUOTE), /\$348/, "H"],
  ["one restaurant plus two pharmacies price", BUY(QUOTE), /\$547/, "H"],
  ["2 restaurants and 3 pharmacies cost", BUY(QUOTE), /\$805\.50/, "H"],
  ["does the price include vat", "tax", /before any tax|tax/i, "H"],
  ["are prices plus tax", "tax", /tax/i, "H"],
  ["is sales tax on top", "tax", /tax/i, "H"],
  ["do you charge tax", "tax", /tax/i, "H"],
  ["how much is growth per year", "yearly|quote|price", /\$1,490/, "H"],
  ["what's 5 restaurants yearly", BUY(QUOTE), /\$6,705/, "H"],
  ["20 locations with discount?", BUY(QUOTE), /\$2,384/, "H"],
  ["a bakery and a pharmacy together how much", BUY(QUOTE), /\$348/, "H"],
  ["what would a pharmacy cost per year", BUY("quote|pharmacy"), /\$1,990/, "H"],
  ["how much do we pay a year", OY("bill|yearly|quote"), /\$5,364|\$447/, "H"],
  ["monthly vs yearly for 2 sites", BUY("quote|yearly"), /\$298|\$2,980/, "H"],
  ["is it cheaper to pay for the year up front", "yearly", /2 months|12 months|cheaper|Yes/],
  ["how much is starter a year", "yearly|price|quote|starter", /\$590/, "H"],
  ["total for 3 sites paying annually", BUY(QUOTE), /\$4,470/, "H"],
  // I. What the code and help text say.
  ["will defrost cycles set off alarms", "unitpause|defrost", /^No\b/, "H"],
  ["my freezer goes into defrost at 2am, will I get a text", "unitpause|defrost", /^No\b/, "H"],
  ["does the defrost cycle trigger an alert", "unitpause|defrost", /^No\b/, "H"],
  ["what happens during a defrost", "unitpause|defrost", null, "H"],
  ["how many sensors can I still add", { s: "trialunits|usage", g: "trialunits|usage", t: "trialunits|usage" }, { s: /\b2\b/, g: /\b3\b/, t: /\b5\b/ }, "H"],
  ["how many sensors can I add", { s: "trialunits|usage", o: "usage|count|plan" }, { s: /\b2\b/, o: /30|50/ }, "H"],
  ["sensor limit on the trial", "trialunits|trialcap", /5\b/],
  ["how many sensors does starter allow", "starter|plan|planchange|trialunits", HAS(/\b3\b/), "H"],
  ["max units on growth", "plan|starter|extraunit|quote", HAS(/50|10/), "H"],
  ["does each alert cost extra", "alertcost|fees|textcap", /^No\b/, "H"],
  ["am I charged per text", "alertcost|fees|textcap", /^No\b/, "H"],
  ["are the phone calls charged", "alertcost|fees|textcap|calls", /^No\b|included/i, "H"],
  ["what does a text alert cost me", "alertcost|fees|textcap", /included|nothing|No\b/i, "H"],
  ["what temp for a beer cellar", "nonfridge|limits", /no (?:built-in|beer cellar range)/i, "H"],
  ["ideal wine cellar temperature", "nonfridge|limits", /50.*60/, "H"],
  ["beer cellar limit to set", "nonfridge|limits|limit", /no (?:built-in|beer cellar range)/i, "H"],
  ["is the simulated unit a real reading", SIGNED("simreal|try"), /^No\b/, "H"],
  ["is the simulator real data", SIGNED("simreal|try"), /^No\b/, "H"],
  ["I hit I'm on it, now what", "onit", /It's fixed|fixed/, "H"],
  ["after pressing im on it what do i do", "onit", /It's fixed|fixed/, "H"],
  ["what's the next step after I'm on it", "onit", /It's fixed|fixed/, "H"],
  ["last alert, what happened?", OY("pastalert"), null, "H"],
  ["when was the most recent alert and how was it closed", OY("pastalert|week"), null, "H"],
  ["sensor shows offline, steps?", "noreadings|power", HAS(/power[\s\S]*(?:gateway|Wi-Fi)[\s\S]*signal/i), "H"],
  ["what do i check if a sensor is offline", "noreadings|power", HAS(/power[\s\S]*(?:gateway|Wi-Fi)[\s\S]*signal/i), "H"],
  ["any offline or low batteries?", OY("online|battery"), HAS(/offline[\s\S]*batter|batter[\s\S]*offline/i), "H"],
  ["sensors offline? batteries low?", OY("online|battery"), HAS(/offline[\s\S]*batter|batter[\s\S]*offline/i), "H"],
  ["how many units do I monitor in total", OY("count|usage|sites"), /^20\b|\b20 (?:units|fridges)/, "H"],
  ["how many fridges and freezers have we got", OY("count|usage|sites"), /^20\b|\b20\b/, "H"],
  ["total fridges + freezers?", OY("count|usage|sites"), /\b20\b/, "H"],
  ["does the trial include calls", "calls|trial|callsleft", /5\b/],
  ["is the trial text only", "calls|trial|callsleft", /5\b|call/i, "H"],
  ["what does the alert text say", "alerttext", null],
  ["how fast do texts arrive", "speed", /60 seconds/],
  ["what happens if no one answers", "calls|escalate", null],
  // J. Plain ones that must stay right.
  ["how much is it", VIS("price"), /\$59/],
  ["what does it cost per month", VIS("price"), /\$59/],
  ["who's on call", SIGNED("oncall"), null],
  ["what's wrong right now", OY("status"), /Prep fridge, bakery/],
  ["which fridge is too warm", OY("status"), /Prep fridge, bakery/],
  ["what plan am I on", OY("bill"), /Growth/],
  ["what am I paying", OY("bill"), /\$447/],
  ["how do I add a fridge", SIGNED("addunit|connect"), null],
  ["how do I cancel", "cancel", null],
  ["is my data safe", "privacy", null],
  ["do you work with monnit", "sensors", null],
  ["can I try it without a sensor", "try", null],
  ["do you have an app", "app|mobile", null],
  ["how long does setup take", "setuptime|easy", null],
  ["when does my trial end", TRI("trialend"), null],
  ["is the food still ok", OY("food"), null],
  ["what does the alert mean", OY("alert"), null],
  ["how do I make the inspector log", "log", null],
  ["what happens if the wifi goes down", "power", null],
  ["will a door left open wake us", "door", /^No\b/],
  ["can I change the limit", "limit", null],
  ["who can see my data", "privacy", null],
  ["how do I add someone to the alerts", "team|addperson", null],
  ["what's the chain discount", "quote|price", /5 locations|10%/],
  ["are you a real company", "company", null],
  ["do you work in canada", "canada|country", null],
  ["what sensors do I need", "sensors", null],
  ["how do I send a test alert", "testalert", null],
  ["can I pause alerts for a holiday", "pause", null],
  ["what time zone am I on", OY("timezone"), null],
  // K. Two ideas at once, mixed units and slang together.
  ["fridge limit in C and F?", "limits|limitnow|celsius", /5°C|41°F/, "H"],
  ["whats 41F in celsius", "limits|celsius|limitnow", /5°C|5 ?°C/, "H"],
  ["is 8C too warm for a fridge", "reading|limits|limitnow", /too warm|over|above|limit/i, "H"],
  ["freezer at -10c ok?", "reading|limits|limitnow", null, "H"],
  ["fridge at 39 F ok?", "reading|limits|limitnow", /within|under|fine|OK/i, "H"],
  ["how many hrs can food sit above 5C", "food|limits|reading", /2 hours|hour/i, "H"],
  // The lead as first written (/texts only|no phone call|Growth/i) missed
  // the answer's own correct words, "Starter sends texts, not phone calls";
  // corrected after the before-score, the answer unchanged.
  ["my cafe has 3 fridges, will starter call me at night", BUY("calls|quote|starter|plan"), /texts only|no phone call|not phone calls|Growth/i, "H"],
  ["does growth call or text first", "calls", /^(?!Yes|No).*[Tt]ext/, "H"],
  ["price for 3 fridges and does that include calls", BUY("quote|calls"), /\$59/, "H"],
  ["how much 4 a cafe w/ 2 fridges n a freezer", BUY(QUOTE), /\$59/, "H"],
  ["how mch for 6 fridges", BUY(QUOTE), /\$149/, "H"],
  ["wat does 2 sites cost per yr", BUY(QUOTE), /\$2,980/, "H"],
  ["pls tell me the price for 1 fridge n 1 freezer", BUY(QUOTE), /\$59/, "H"],
  ["2 fridges and a freezer at each of 2 cafes, how much", BUY(QUOTE), /\$298/, "H"],
  ["do u guys charge per text or flat", "alertcost|fees|commission|price", NOTYN, "H"],
  ["is it 59 or 149 for a cafe", BUY("plan|price|quote|cafe"), NOTYN, "H"],
  ["will it text me, or do i need the app open", "app|mobile|calls", NOTYN, "H"],
  ["is the alert list same as the people who log in", OY("teamcount|team|roles"), null, "H"],
  ["whats the bakery fridge at + is food ok", OY("food|status|alarm"), /46/, "H"],
  ["temp + limit of the dessert display", OY("limitnow|status|reading"), /37\.6|41/, "H"],
];

// For a look at the answers by hand (R30_EXPORT=1 node -e ...).
if (process.env.R30_EXPORT) module.exports = { AT30, ROUND30 };

// The hard rows' share of a whole run (follow-ups need the rows before them).
function hardPart(table, wrong) {
  const hard = table.filter((r) => r[3] === "H");
  const names = new Set(hard.map((r) => r[0]));
  const asked = hard.reduce((n, [, want]) => n + Object.keys(AT30).filter((w) => (typeof want === "string" ? want : (want[w] || want.all))).length, 0);
  const bad = new Set(wrong.map((x) => x.split(" -> ")[0]).filter((k) => names.has(k.slice(3))));
  return `${asked - bad.size}/${asked}`;
}
async function scored(table) {
  const restore = pinClock(PINNED_NOW);
  try { return await score29(table, AT30); } finally { restore(); }
}

test("3.53.0: round 30's table: units summed, either/or named, abbreviations, misspelt names, follow-ups, synonyms, a number abroad, sums", async () => {
  assert.ok(ROUND30.length >= 300, String(ROUND30.length));
  assert.ok(ROUND30.filter((r) => r[3] === "H").length * 2 >= ROUND30.length);
  const { wrong, asked, missed, right, confident } = await scored(ROUND30);
  if (process.env.PILOT_SCORE) {
    const h = hardPart(ROUND30, wrong);
    console.log(`ROUND30 ${ROUND30.length} phrasings, ${right}/${asked} right, ${confident} confident wrong, ${missed} honest notes; hard ${h}\n${wrong.join("\n")}`);
  }
  assert.deepEqual(wrong, []);
});

// ---------------------------------------------------------------- every unit counted, in a grid
//
// Fridges and freezers said every way (digits, number words, "a"), with
// cellars, walk-ins and display cases besides: the plan and price are
// always for the total, by pricing.py's rules (Starter up to 3 at one
// location, then Growth's $149 for up to 10, and $15 for each past that).
const WORD = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const priceOf = (n) => (n <= 3 ? 59 : 149 + 15 * Math.max(0, n - 10));
test("3.53.0: units are summed before the plan or the price, in a grid of wordings", () => {
  const restore = pinClock(PINNED_NOW);
  try {
    const say = (n, one, many, style) => (style === "digits" ? `${n} ${n === 1 ? one : many}` : n === 1 ? `a ${one}` : `${WORD[n]} ${many}`);
    let asked = 0;
    for (const who of ["v", "p", "s"]) {
      const chat = AT30[who]();
      for (let f = 1; f <= 8; f += 1) {
        for (let z = 0; z <= 3; z += 1) {
          for (const style of ["digits", "words"]) {
            for (const extra of ["", "cellar", "walk-in", "display case"]) {
              const parts = [say(f, "fridge", "fridges", style)];
              if (z) parts.push(say(z, "freezer", "freezers", style));
              if (extra) parts.push(`a ${extra}`);
              const n = f + z + (extra ? 1 : 0);
              const list = parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
              const words = `cafe with ${list}, how much a month`;
              const got = chat.send(words);
              assert.equal(chat.given.answeredTopic(), "quote", `${who}: ${words}`);
              const lead = String(got.text || "").split("\n")[0];
              assert.match(lead, new RegExp(`^\\*\\*${n} (?:fridges?|freezers?)(?: or freezers?)?[^$]*\\$${priceOf(n).toLocaleString("en-US")} a month`), `${who}: ${words} -> ${lead}`);
              assert.match(lead, n <= 3 ? /Starter/ : /Growth/, `${who}: ${words} -> ${lead}`);
              asked += 1;
            }
          }
        }
      }
    }
    assert.ok(asked >= 700, String(asked));
  } finally { restore(); }
});

// ---------------------------------------------------------------- abbreviations and slang, made plain
const SLANG30 = [
  ["whats priyas nr", "what's priyas number"], ["ade's no. pls", "ade's number please"], ["quiet hrs?", "quiet hours?"],
  ["how many mins b4 u text me", "how many minutes before you text me"], ["temp of the walk-in pls", "temperature of the walk-in please"],
  ["ur cheapest plan plz", "your cheapest plan please"], ["acct password", "account password"], ["alerts this wk", "alerts this week"],
  ["trial ends tmrw?", "trial ends tomorrow?"], ["msg me", "message me"], ["temps rn", "temperatures right now"],
  ["info on pricing thx", "information on pricing thanks"], ["how many ppl", "how many people"], ["15 secs", "15 seconds"],
  ["2 yrs", "2 years"], ["per yr", "per year"], ["food truck w 1 fridge", "food truck with 1 fridge"], ["w/ 3 freezers", "with 3 freezers"],
  ["how much 4 a cafe", "how much for a cafe"], ["1 fridge n 1 freezer", "1 fridge and 1 freezer"], ["fridges + freezers", "fridges and freezers"],
  ["wat does it cost", "what does it cost"], ["im on it", "I'm on it"], ["dont text me", "don't text me"], ["is there a min contract", "is there a minimum contract"],
  ["a walk in", "a walk-in"], ["2 reach ins", "2 reach-ins"], ["a whole year", "a year"], ["hola", "hello"], ["bonjour, prix?", "hello prix?"],
  ["the U.S. number", "the U.S. number"], ["+44 number", "+44 number"], ["no thanks", "no thanks"], ["my phone no.", "my phone number"],
];
test("3.53.0: abbreviations and slang are made plain before anything is matched", () => {
  const chat = AT30.v();
  for (const [given, want] of SLANG30) assert.equal(chat.given.normalise(given), want, given);
});

// ---------------------------------------------------------------- either/or: named, never Yes or No
const EITHER30 = ["does it phone me or just text", "do you call or only text", "is it texts or calls at night", "monthly or yearly?",
  "celsius or fahrenheit?", "do I buy sensors or do you supply them", "is it dollars or pounds", "starter or growth for 2 fridges",
  "is the trial 14 days or a month", "email or text?", "does the alert go to the whole team or just me", "can I pay by card or bank transfer",
  "is it per fridge or per site", "is the inspector log a pdf or paper"];
test("3.53.0: an either/or question never starts with Yes or No, on any page", async () => {
  const restore = pinClock(PINNED_NOW);
  try {
    for (const who of Object.keys(AT30)) {
      const chat = AT30[who]();
      for (const words of EITHER30) {
        const got = chat.send(words);
        const text = got.promise ? await got.promise : (got.text || got.note || "");
        assert.doesNotMatch(String(text).replace(/\*\*/g, ""), /^(?:Yes|No)\b/, `${who}: ${words}`);
        await chat.tick();
      }
    }
  } finally { restore(); }
});

// ---------------------------------------------------------------- a number abroad, one answer everywhere
test("3.53.0: a number abroad gets the same answer on every page, by country name or dial code", async () => {
  const restore = pinClock(PINNED_NOW);
  try {
    const rows = PHONES_ALL.split(";").map((r) => r.split("|"));
    const answers = new Map();
    for (const who of Object.keys(AT30)) {
      const chat = AT30[who]();
      for (const [, name, dial] of rows) {
        for (const words of [`can my chef in ${name} get the alerts`, `will a +${dial} number work for texts`]) {
          const got = chat.send(words);
          const text = String(got.text || got.note || "");
          assert.equal(chat.given.answeredTopic(), "country", `${who}: ${words}`);
          assert.match(text, new RegExp(`^\\*\\*Yes: pick (?:the )?[^*]*\\(\\+${dial}\\) beside the number\\*\\*`), `${who}: ${words}`);
          if (!words.includes("+")) assert.ok(text.includes(name), `${who}: ${words}`);
          if (!answers.has(words)) answers.set(words, text);
          else assert.equal(text, answers.get(words), `${who}: ${words} differs from another page`);
          await chat.tick();
        }
      }
    }
  } finally { restore(); }
});

// ---------------------------------------------------------------- follow-ups
test("3.53.0: a short follow-up is read with the last what-if, person or unit, and nothing else is", async () => {
  const restore = pinClock(PINNED_NOW);
  try {
    const ask = async (chat, words) => { const got = chat.send(words); const text = got.promise ? await got.promise : (got.text || got.note || ""); await chat.tick(); return { topic: chat.given.answeredTopic(), text: String(text) }; };
    const o = AT30.o();
    assert.match((await ask(o, "what if I add 3 fridges at Harbourside")).text, /\$447 a month \(no change\)/);
    assert.match((await ask(o, "and 5 more at Old Mill")).text, /^\*\*Old Mill with 11 units: Growth, \$462 a month \(\+\$15\)/);
    assert.match((await ask(o, "what about yearly")).text, /\$4,620 a year/);
    // A new question is new: the account's own estate again.
    assert.match((await ask(o, "what if we had 5 locations")).text, /\$670\.50/);
    const v = AT30.v();
    assert.match((await ask(v, "how much for 2 restaurants")).text, /\$298/);
    assert.match((await ask(v, "what about 7?")).text, /^\*\*7 locations: Growth, \$938\.70 a month/);
    assert.match((await ask(v, "and yearly?")).text, /\$9,387 a year/);
    // Not a follow-up: a whole question.
    assert.equal((await ask(v, "is my data safe")).topic, "privacy");
    const y = AT30.y();
    await ask(y, "who closed the old mill freezer alert");
    assert.match((await ask(y, "what did she do")).text, /^\*\*Priya answered/);
    assert.match((await ask(y, "whats her number")).text, /\+1 555 010 0142/);
    assert.match((await ask(y, "and ade's?")).text, /\+1 555 010 0143/);
    await ask(y, "is the ice cream freezer ok");
    assert.match((await ask(y, "what's its limit")).text, /10°F/);
    // A pronoun after an answer about something else is left alone.
    await ask(y, "do you sell sensors");
    assert.equal((await ask(y, "does it work with Dickson")).topic, "sensors");
  } finally { restore(); }
});

// ---------------------------------------------------------------- round 30's unseen batch
//
// Written after the fixes above, scored once before anything more was
// changed (CHANGELOG 3.53.0 has the score, the hard half separately).
// New questions, none of them the reviewer's or the table's: half hard.
const UNSEEN30 = [
  // A visitor on the home page, /pricing and /help.
  ["what's the monthly fee for a single site", VIS(PRICE), /\$59|\$149/],
  ["how quickly will I hear about a warm fridge", "speed", /60 seconds/],
  ["do I have to sign a contract", "cancel"],
  ["can I see a demo first", VIS("demo|try")],
  ["what brands of sensor are supported", "sensors"],
  ["does it work for a florist", VIS("sector|nonfridge")],
  ["is there an app for iphone", "app|mobile"],
  ["how is my data protected", "privacy|security"],
  ["who makes kryozyn", "company"],
  ["can I stop alerts at night", "quiet"],
  ["3 fridges 2 freezers and a cold room, price per month?", BUY(QUOTE), /\$149/, "H"],
  ["bakery: 4 display fridges + 1 walk in freezer, which plan", BUY("quote|plan"), /Growth/, "H"],
  ["how much would 2 cafés w/ 3 fridges each cost", BUY(QUOTE), /\$298/, "H"],
  ["price for twelve fridges at one place", BUY(QUOTE), /\$179/, "H"],
  ["is it cheaper if i pay up front for the year", "yearly", /2 months|12 months|cheaper|Yes/, "H"],
  ["what's 3 locations paid annually", BUY(QUOTE), /\$4,470/, "H"],
  ["chain price for 5 restaurants?", BUY(QUOTE), /\$670\.50/, "H"],
  ["a restaurant + a vaccine clinic, total per month", BUY(QUOTE), /\$348/, "H"],
  ["do prices include sales tax", "tax", /tax/i],
  ["will i get rung or texted", "calls", NOTYN, "H"],
  ["texts or phone calls on starter?", "calls", NOTYN, "H"],
  ["can a french mobile get the texts", COUNTRY, /^Yes: pick France \(\+33\)/, "H"],
  ["+353 ok for alerts?", COUNTRY, /^Yes: pick Ireland \(\+353\)/, "H"],
  ["my manager's in dubai, will the texts reach her", COUNTRY, /^Yes: pick the United Arab Emirates \(\+971\)/, "H"],
  ["bonjour!", "hello|helpmenu", /^(?:Hi|Hello)/, "H"],
  ["pls explain how the alerts work", "about|what|warm|speed|calls|alert", null, "H"],
  ["nr of free calls on trial?", "calls|trial|callsleft", /5\b/, "H"],
  ["temp limit for a freezer in C?", "limits|limitnow", /-12\.2°C/, "H"],
  ["how many hrs is the free trial", "trial|trialend", /14 days/, "H"],
  ["what's the cancellation policy", "cancel"],
  ["can i get a refund if i cancel mid month", "cancel", /No refunds|not refunded|^No\b/],
  ["do u support celsius", "celsius", /^Yes/, "H"],
  ["wifi down = no alerts?", "power", null, "H"],
  ["what if nobody answers the text", "calls|escalate"],
  ["does it work with sensorpush", "sensors", /^Yes/],
  ["is there a setup fee or monthly only", "fees", NOTYN, "H"],
  ["annual or monthly, which is cheaper", "yearly", /^(?!Yes|No).*(?:yearly|12 months|2 months)/i, "H"],
  ["how much for a sushi bar with 3 fridges and a freezer", BUY(QUOTE), /\$149/, "H"],
  ["food truck, one fridge — cost?", BUY(QUOTE), /\$59/, "H"],
  ["hotel kitchen w 10 fridges + 2 walk-ins", BUY(QUOTE), /\$179/, "H"],
  ["school canteen: 5 fridges, 2 freezers. price?", BUY(QUOTE), /\$149/, "H"],
  ["price 4 2 fridges", BUY(QUOTE), /\$59/, "H"],
  ["can i get starter with 4 fridges", BUY("quote|starter"), /^No\b.*Growth|Growth/, "H"],
  ["cheapest plan w calls", "cheapest|plan|price|calls", /Growth/, "H"],
  // The demo owner, on the console and /today.
  ["is anything too warm", OY("status"), HAS(/Prep fridge, bakery/)],
  ["who's on call tonight", OY("oncall"), /Morgan/],
  ["what's my monthly bill", OY("bill"), /\$447/],
  ["show this week's alerts", OY("week"), /2 alerts/],
  ["how many units at harbourside", OY("count|sites"), /\b7\b/],
  ["what's the limit on the bar fridge at old mill", OY("limitnow"), HAS(/41°F/)],
  ["is the food in the bakery fridge ok", OY("food")],
  ["who can sign in", OY("teamcount|roles|canrole|person|addlogin")],
  ["where's the insurance pack", "pack"],
  ["how do I rename a unit", "rename"],
  ["ice-crem freezer harbourside temp?", OY(STATUS), HAS(/1\.9/), "H"],
  ["salads fridge at old mil, reading pls", OY(STATUS), HAS(/37\.8/), "H"],
  ["commissary freezer 1", OY(STATUS), HAS(/-0\.8/), "H"],
  ["temp walkin freezer no. 2", OY(STATUS), HAS(/-1\.3/), "H"],
  ["freezer 4 at commissary?", OY("status|miss"), HAS(/can't find|Walk-in freezer 1/), "H"],
  ["whats morgans mobile", OY("contact"), /\+1 555 010 0141/, "H"],
  ["priya's nr?", OY("contact"), /\+1 555 010 0142/, "H"],
  ["theo's num pls", OY("contact|person"), null, "H"],
  ["how many folks on the team", OY("teamcount"), /3\b/, "H"],
  ["size of the alert list?", OY("teamcount|team"), /3\b/, "H"],
  ["who's on our text list", OY("team"), HAS(/Morgan[\s\S]*Priya[\s\S]*Ade/), "H"],
  ["everyone who gets an alert, pls", OY("team"), HAS(/Morgan[\s\S]*Priya[\s\S]*Ade/), "H"],
  ["what did morgan do last week", OY("pastalert|week"), null, "H"],
  ["how did priya handle the old mill freezer", OY("pastalert"), /Priya/, "H"],
  ["how many fridges at commissary", OY("count|sites"), /\b7\b/],
  ["and old mill?", OY("count|sites"), /\b6\b/, "H"],
  ["what if i close harbourside", OY(QUOTE), /\$298/],
  ["what if we open a 4th site", OY(QUOTE), /\$596/],
  ["and a 5th?", OY(QUOTE), /\$670\.50/, "H"],
  ["what about paying yearly for that", OY(QUOTE), /\$6,705/, "H"],
  ["how much do I save with annual billing", OY("yearly|quote"), /\$894/, "H"],
  ["our yearly total if paid monthly?", OY("yearly|bill|quote"), /\$5,364/, "H"],
  ["any low batteries or dead sensors?", OY("online|battery"), HAS(/batter[\s\S]*(?:offline|online)|(?:offline|online)[\s\S]*batter/i), "H"],
  ["how many coolers do we have", OY("count"), /\b4\b/, "H"],
  ["what's the total number of units", OY("count|usage"), /\b20\b/],
  ["is the defrost on the walk-in freezer going to trigger texts", "unitpause|defrost", /^No\b/, "H"],
  ["i'm on it — what's next?", "onit|alert|fixed", /It's fixed|fixed/, "H"],
  ["after i ack an alert what happens", "onit|alert|fixed", null, "H"],
  ["can you call me back tomorrow morning", HUMAN, /^No\b|call(?:-| )?back/i, "H"],
  ["hey can someone ring me", HUMAN, null, "H"],
  ["add my head chef, she's in france", "country|addperson", null, "H"],
  ["how many sensors left on our plan", OY("usage"), /30/, "H"],
  ["simulated freezer, is that data real?", SIGNED("simreal|try"), /^No\b/, "H"],
  ["what's the alert wait on freezers", "wait|limitnow|limits", /30 minutes/],
  ["temp of the bakery fridge in celsius", OY(STATUS), HAS(/°C/), "H"],
  ["pls list the units at old mill", OY("count|status|sites"), HAS(/Dessert display/), "H"],
  // A trial: the US diner (3 units), the UK café (none yet), the German café (°C, 2 units).
  ["how long left on the trial", TRI("trialend"), { s: /9 days/, t: /14 days/, g: /14 days/ }],
  ["trial over when?", TRI("trialend"), /Dec/, "H"],
  ["can i add a 6th sensor on the trial", "trialunits|trialcap", /5\b/],
  ["how many more sensors can i connect", TRI("usage|trialunits"), { s: /\b2\b/, t: /\b5\b/, g: /\b3\b/ }, "H"],
  ["price after trial for my 3 units", TRI("quote|trialafter|bill"), /\$59/, "H"],
  ["what's the cake fridge at", { g: STATUS }, HAS(/4\.2°C/)],
  ["chest frezer temp", { g: STATUS }, HAS(/-19\.4/), "H"],
  ["is the dairy coolr ok", { s: STATUS }, HAS(/36\.5/), "H"],
  ["do i get calls on the trial or just texts", TRI("calls|trial"), /^(?!Yes|No).*(?:5|Both|calls)/, "H"],
  ["will a uk number work", { t: COUNTRY }, /^Yes: pick the United Kingdom \(\+44\)/, "H"],
  ["can my german sous chef get alerts", { g: COUNTRY }, /^Yes: pick Germany \(\+49\)/, "H"],
  ["what happens when my trial runs out", TRI("trialafter|trialend"), /14 more days/],
  ["do i need a card to keep going after the trial", "nocard|trialafter|trial|paycard|card"],
  ["how do i add my first sensor", { t: "connect|addunit" }],
  ["what fridge limit do you start with in celsius", { t: "limits|limitnow", g: "limits|limitnow" }, /5°C/],
  ["rosa's quiet hrs", { s: "quiet" }, /Rosa/, "H"],
  ["who gets texts right now", { s: "team|oncall" }, /Sam/],
  ["sams number", { s: "contact" }, /\+1 555 010 0177/, "H"],
  ["is sam an owner", { s: "person|roles|canrole" }, /owner/],
  // Two ideas, either/or, sums and slang, everywhere.
  ["starter or growth if I have a fridge, 2 freezers and a bottle cooler", BUY(QUOTE), /^(?!Yes|No).*Growth/, "H"],
  ["1 site w/ 13 units, monthly cost?", BUY(QUOTE), /\$194/, "H"],
  ["8 locations, yearly with the chain discount", BUY(QUOTE), /\$10,728/, "H"],
  ["how much are 4 pharmacies a month", BUY("quote|pharmacy"), /\$796/, "H"],
  ["price for 6 pharmacies", BUY("quote|pharmacy"), /\$1,074\.60/, "H"],
  ["2 cafes and a pharmacy, monthly", BUY(QUOTE), /\$497/, "H"],
  ["is vat added on top", "tax", /tax/i, "H"],
  ["does a text alert cost money", "fees", /^No\b|included|Nothing/, "H"],
  ["are sms alerts free?", "fees", /^Yes|included/, "H"],
  ["per-call charges?", "fees", /Nothing|^No\b|included/, "H"],
  ["is it 14 or 30 days free", "trial", /^(?!Yes|No).*14/, "H"],
  ["texts, calls, or both?", "calls", NOTYN, "H"],
  ["my sous chef has a nokia, will he get alerts", "anyphone", /^Yes/, "H"],
  ["what's 10C in F", "celsius", /50°F/, "H"],
  ["fridge at 7c — too warm?", "reading|limits|limitnow", /Yes|over|too warm|above/i, "H"],
  ["beer cooler range?", "nonfridge|limits", null, "H"],
  ["wine fridge temperature to set?", "nonfridge|limits", HAS(/50/), "H"],
  ["can I pause one fridge while it's being cleaned", "unitpause"],
  ["does the freezer defrost cause false alarms", "unitpause|defrost", /^No\b/, "H"],
  ["comissary dairy coolr", { o: STATUS, y: STATUS, s: STATUS }, HAS(/36\.5/), "H"],
  ["harbersid pastry fridge temp", OY(STATUS), HAS(/37\.9/), "H"],
  ["old mil walkin cooler?", OY(STATUS), HAS(/36\.8/), "H"],
  ["bakrey fridge, how long has it been warm", OY("alarm|status|alert"), /hour|since/, "H"],
  ["is the blast chiller at harbourside fine", OY(STATUS), HAS(/35\.1/)],
  ["how many alerts r open", OY("week|status|alert|count"), null, "H"],
  ["pls make me a log for the inspector", "log", null, "H"],
  ["proof report 4 my insurer pls", "proof|verify|pack", null, "H"],
  ["can my insurer log in?", "insurerview"],
  ["cost for 3 restaurants", VIS(QUOTE), /\$447/],
  ["and 4?", VIS(QUOTE), /\$596/, "H"],
  ["what about 9", VIS(QUOTE), /\$1,206\.90/, "H"],
  ["and per year?", VIS(QUOTE), /\$12,069/, "H"],
  ["what if harbourside had 3 more fridges", OY(QUOTE), /\$447/],
  ["and commissary 4 more?", OY(QUOTE), /\$462/, "H"],
  ["how about yearly", OY(QUOTE), /\$4,620/, "H"],
  ["who sorted out the old mill freezer", OY("pastalert|week"), /Priya/, "H"],
  ["what's her role", OY("person|roles"), /operator/, "H"],
  ["is the cake fridge ok", { g: STATUS }, HAS(/4\.2/)],
  ["and the chest freezer?", { g: STATUS }, HAS(/-19\.4/), "H"],
  ["can 2 phones get the same alert", "sametime|team|calls"],
  ["is there a limit on how many people get texts", "team|textcap|addperson"],
  ["what does the sms actually say", "alerttext", null, "H"],
  ["does the alert say which fridge", "alerttext", /^Yes/],
  ["who's on call this weekend", SIGNED("oncall")],
  ["whats the wait b4 a freezer alerts", "wait|limitnow|speed|limits", /30 minutes/, "H"],
  ["harbourside vs old mill, which has more units", OY("count|sites|usage|worstsite"), null, "H"],
  ["wat r the plans", "price|plan", /\$59|Starter/, "H"],
  ["hola, cuanto cuesta?", "lang|price", /\$59/, "H"],
  ["guten morgen", "hello|helpmenu", /^(?:Hi|Hello)/, "H"],
];

test("3.53.0: round 30's unseen batch, scored once before it was put right, gets its answers too", async () => {
  assert.ok(UNSEEN30.length >= 150, String(UNSEEN30.length));
  assert.ok(UNSEEN30.filter((r) => r[3] === "H").length * 2 >= UNSEEN30.length);
  const { wrong, asked, right, confident, missed } = await scored(UNSEEN30);
  if (process.env.PILOT_SCORE) {
    console.log(`UNSEEN30 ${UNSEEN30.length} phrasings, ${right}/${asked} right, ${confident} confident wrong, ${missed} honest notes; hard ${hardPart(UNSEEN30, wrong)}\n${wrong.join("\n")}`);
  }
  assert.deepEqual(wrong, []);
});

// ---------------------------------------------------------------- the free trial's days left
test("3.53.0: the trial badge says the days left and the day it ends, on the business's clock, only on a trial", () => {
  const W = H.Words;
  const was = W.zone();
  try {
    W.setZone("America/Chicago");
    assert.equal(W.trialBadge({ on_trial: true, days_to_expiry: 9, expires_at: "2026-12-07T05:30:00Z" }), "Free trial: 9 days left (ends Dec 6)");
    W.setZone("Europe/London");
    assert.equal(W.trialBadge({ on_trial: true, days_to_expiry: 1, expires_at: "2026-12-07T05:30:00Z" }), "Free trial: 1 day left (ends Dec 7)");
    assert.equal(W.trialBadge({ on_trial: true, days_to_expiry: 0, expires_at: "2026-12-07T05:30:00Z" }), "Free trial: ends today (Dec 7)");
    assert.equal(W.trialBadge({ on_trial: false, days_to_expiry: 395 }), "");
    assert.equal(W.trialBadge(null), "");
  } finally { W.setZone(was); }
});
