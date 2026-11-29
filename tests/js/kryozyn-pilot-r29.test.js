// Round 29 (3.52.0): Pilot's what-if bill calculator, typo-tolerant names,
// slot questions (a count, a person's number, a kind's limit), a stricter
// near-match guard, and the reviewer's partial answers, in Node:
// `node --test tests/js/kryozyn-pilot-r29.test.js`. The pages and the
// demo account come from tests/js/pilot-harness.js, shared with
// kryozyn-pilot.test.js; node --test runs the two files side by side.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const H = require("./pilot-harness.js");

const { chatAt, realDemo, realRota, pinClock, PINNED_NOW, DEMO_FIXTURE, DEMO_BILLS, DEMO_PEOPLE, ukTrial, UK_PEOPLE, UK_LIST } = H;

// ---------------------------------------------------------------- the seven places a question is asked
//
// A visitor on the home page and on /pricing; the demo owner (3 locations,
// 20 units, Growth at $447) on the console and on /today; a new US trial
// with 3 units at one location and the bakery fridge's alert open; the UK
// trial (°C, no sensors yet); and a German trial in °C with two units.
function usTrial() {
  const o = realDemo({ trial: true });
  const keep = new Set(["COM-PREP-2", "COM-DRY-1", "COM-WIF-1"]);
  o.sensors = o.sensors.filter((s) => keep.has(s.sensor_id));
  o.incidents = o.incidents.filter((i) => keep.has(i.sensor_id));
  o.sites = o.sites.filter((s) => s.site_id === "SITE-000007").map((s) => ({ ...s, sensor_count: 3, sensors_online: 3 }));
  o.time_zone = "America/New_York";
  o.tenant = { ...o.tenant, company_name: "Maple Street Diner", contact_name: "Sam Doe", country: "US", plan: "trial", plan_name: "Trial",
    seats_used: 3, seats_total: 5, seats_remaining: 2, voice_escalation: false };
  o.summary = { ...o.summary, sensors_total: 3, sensors_online: 3 };
  o.account = { ...o.account, on_trial: true, plan: "trial", days_to_expiry: 9, under_contract: false, has_contract: false,
    expires_at: new Date(Date.now() + 9 * 24 * 3600 * 1000).toISOString() };
  o.subscription = { ...o.subscription, plan: "trial", plan_name: "Trial", units_total: 3, line_items: [], monthly_total_usd: 0,
    after_trial: { plan_name: "Starter", monthly_total_usd: 59 } };
  o.entitlements = { voice_escalation: false, predictive_forecasting: false, calls: { mode: "trial", left: 4, total: 5,
    words: "Your free trial includes 5 phone calls (about a minute each) so you can hear what an alert call sounds like; 4 left." } };
  o.texted_first_names = ["Sam"];
  o.texted_by_rotation = false;
  return o;
}
const US_PEOPLE = [{ name: "Sam", role: "owner" }, { name: "Rosa", role: "operator" }];
const US_LIST = [{ name: "Sam", active: true, texts: true, calls: true, quiet: null, phone: "+1 555 010 0177" },
  { name: "Rosa", active: true, texts: true, calls: true, quiet: "22:00 to 06:00 America/New York", phone: "+1 555 010 0178" }];

function deTrial() {
  const o = ukTrial();
  o.time_zone = "Europe/Berlin";
  o.tenant = { ...o.tenant, company_name: "Café Lindenblatt", contact_name: "Lena Doe", contact_phone: "+49 1512 0000001", country: "DE" };
  const base = realDemo().sensors;
  const fridge = { ...base.find((s) => s.sensor_id === "COM-DRY-1"), sensor_id: "DE-CAKE-1", location_name: "Cake fridge", site_id: null, site_name: null,
    temperature_unit: "C", last_temperature_display: 4.2, danger_above_display: 5, danger_below_display: 0, breaching: false,
    condition: { state: "ok" } };
  const freezer = { ...base.find((s) => s.sensor_id === "COM-WIF-1"), sensor_id: "DE-FRZ-1", location_name: "Chest freezer", site_id: null, site_name: null,
    temperature_unit: "C", last_temperature_display: -19.4, danger_above_display: -12.2, danger_below_display: null, breaching: false,
    condition: { state: "ok" } };
  o.sensors = [fridge, freezer];
  o.summary = { ...o.summary, sensors_total: 2, sensors_online: 2 };
  o.tenant.seats_used = 2; o.tenant.seats_remaining = 3;
  o.subscription = { ...o.subscription, units_total: 2 };
  o.texted_first_names = ["Lena"];
  return o;
}
const DE_PEOPLE = [{ name: "Lena", role: "owner" }];
const DE_LIST = [{ name: "Lena", active: true, texts: true, calls: true, quiet: null, phone: "+49 1512 0000001" }];
// The demo's alert list with the numbers the Team tab shows beside each name.
const DEMO_LIST = DEMO_FIXTURE.alert_list.map((c, k) => ({ ...c, phone: ["+1 555 010 0141", "+1 555 010 0142", "+1 555 010 0143"][k] }));

const R29_AT = {
  v: () => chatAt("/", { signedIn: false }),
  p: () => chatAt("/pricing", { signedIn: false }),
  o: () => chatAt("/console", { overview: realDemo(), rotations: realRota(), people: DEMO_PEOPLE, bills: DEMO_BILLS,
    escalation: DEMO_FIXTURE.escalation, alertList: DEMO_LIST }),
  y: () => chatAt("/today", { overview: realDemo(), rotations: realRota(), people: DEMO_PEOPLE, bills: DEMO_BILLS,
    escalation: DEMO_FIXTURE.escalation, alertList: DEMO_LIST }),
  s: () => chatAt("/console", { overview: usTrial(), rotations: [], people: US_PEOPLE, escalation: { texted: ["Sam", "Rosa"], rung: ["Sam"], calls: true }, alertList: US_LIST }),
  t: () => chatAt("/console", { overview: ukTrial(), rotations: [], people: UK_PEOPLE, escalation: { texted: ["Alfie"], rung: ["Alfie"], calls: true }, alertList: UK_LIST }),
  g: () => chatAt("/console", { overview: deTrial(), rotations: [], people: DE_PEOPLE, escalation: { texted: ["Lena"], rung: ["Lena"], calls: true }, alertList: DE_LIST }),
};
const CELSIUS = new Set(["t", "g"]);
const VISIT = new Set(["v", "p"]);

// ---------------------------------------------------------------- scoring
//
// Each row: [words, want, lead?]. want is the answer's id ("a|b" for
// either), or { v, p, o, y, s, t, g, all } by place; "miss" is the honest
// note. A lead is a pattern the answer's first sentence must match (by
// place too). On a °C account no answer may say a °F figure on its own:
// one is said in °C, with °F at most in brackets after it.
const firstSentence = (text) => String(text || "").replace(/\*\*/g, "").split(/(?<=[.!?])\s|\n/)[0];
// HAS(/re/): the pattern anywhere in the answer (a unit named in a list
// of its location's units, say), not only in the first sentence.
const HAS = (re) => ({ has: re });
const leadOk29 = (want, text) => (want.has ? want.has.test(String(text || "").replace(/\*\*/g, "")) : want.test(firstSentence(text)));
const loneF = (text) => /-?\d+(?:\.\d+)?\s?°F/.test(String(text || "").replace(/\([^)]*\)/g, ""));
async function score29(table, at = R29_AT) {
  const wrong = [];
  const pairs = new Set();
  const confident = new Set();
  let asked = 0;
  let missed = 0;
  const pages = {};
  const bad = (who, words, topic, why) => { wrong.push(`${who}: ${words} -> ${why}`); pairs.add(`${who}: ${words}`); if (topic) confident.add(`${who}: ${words}`); };
  for (const [words, want, lead] of table) {
    for (const who of Object.keys(at)) {
      const raw = typeof want === "string" ? want : (want[who] || want.all);
      if (!raw) continue;
      const ok = raw.split("|");
      const chat = pages[who] || (pages[who] = at[who]());
      const got = chat.send(words);
      const text = got.promise ? await got.promise : (got.text || got.note || "");
      const topic = got.label ? (/^LINK /.test(got.text || "") ? ({ "See it live": "demo", "Log for the inspector": "log" })[got.label] || null : chat.given.answeredTopic()) : null;
      asked += 1;
      if (!topic) missed += 1;
      if (!ok.includes(topic || "miss")) bad(who, words, topic, `${topic || "miss"} (want ${raw})`);
      else if (topic) {
        const want1 = lead instanceof RegExp || (lead && lead.has) ? lead : lead && lead[who];
        if (want1 && !leadOk29(want1, text)) bad(who, words, topic, `lead "${firstSentence(text).slice(0, 70)}" (want ${want1.has || want1})`);
        else if (CELSIUS.has(who) && loneF(text)) bad(who, words, topic, `says °F on a °C account: ${text.match(/-?\d+(?:\.\d+)?\s?°F/)[0]}`);
        else if (/undefined|NaN|\[object Object|Morgan Hale|\+1 555 010 0141\b(?![\s\S]*Morgan)/.test(text) && !/\bnumber\b|\bphone\b|\bcontact\b/i.test(words)) bad(who, words, topic, "a raw value in the answer");
      }
      if (!topic) assert.match(text, /built-in answer|built in either|outside what I can help with/, `${who}: ${words}`);
      await chat.tick();
    }
  }
  return { wrong, asked, missed, right: asked - pairs.size, confident: confident.size };
}

// ---------------------------------------------------------------- round 29's table
//
// Written before anything was changed and scored as it stood (CHANGELOG
// 3.52.0): 82% of the reviewer's questions were answered, and the rest
// fell back to a near-match. These are new phrasings, harder ones among
// them: a bill worked out for a change, counts, who covers, an insurer
// checking a report, typos in names, and one-liners in other languages.
const OWN = (id, visitor = "miss") => ({ v: visitor, p: visitor, all: id });
const CALC = "quote";
const TEAMN = OWN("teamcount");
const VERIFY = "verify";
const INSV = "insurerview";
// A visitor is told how the rotation works (the on-call answer).
const HOLI = OWN("holiday", "pause|oncall|miss");
const NOPLAN = { v: "trialafter", p: "trialafter", o: "trialafter|cancel|lapse", y: "trialafter|cancel|lapse", all: "trialafter" };
const DEFLIM = "limits";
// The demo's people: a trial account has nobody of those names.
const CONTACT = { o: "contact", y: "contact", all: "miss" };
const HELPM = "helpmenu";
const CUR = "currency";
const USPH = "usphone";
const ADDP = "addperson";
const LANG = "lang";
const QUIET = "quiet";
const COUNT = OWN("count|usage|sites");
const ROUND29 = [
  // 1. What a changed bill would be: the account's own plan, worked out.
  ["if we open a fourth restaurant what's the new monthly bill", CALC, { o: /\$596/, y: /\$596/ }],
  ["what would our bill be with 4 locations", CALC, { o: /\$596/, y: /\$596/, v: /\$596/, p: /\$596/ }],
  ["how much more per month for one more site", CALC, { o: /\+?\$149/, y: /\+?\$149/ }],
  ["adding a 4th site, how much extra", CALC, { o: /\$149/, y: /\$149/ }],
  ["new total if I add two more locations", CALC, { o: /\$670\.50/, y: /\$670\.50/ }],
  ["what if we had 5 locations", CALC, { all: /\$670\.50/ }],
  ["price for 5 sites", CALC, { all: /\$670\.50/ }],
  ["what would 20 locations cost", CALC, { all: /\$2,384/ }],
  ["if I close old mill what would I pay", { o: CALC, y: CALC, all: "miss|quote" }, { o: /\$298/, y: /\$298/ }],
  ["what does my bill become if we drop to 2 sites", CALC, { o: /\$298/, y: /\$298/ }],
  ["add 4 fridges at harbourside, does my bill go up", OWN(CALC, "quote|addunit|miss"), { o: /\$462/, y: /\$462/ }],
  ["if I put 5 more freezers in the commissary what do I pay", OWN(CALC, "quote|extraunit|miss"), { o: /\$477/, y: /\$477/ }],
  ["what if harbourside had 12 units", { o: CALC, y: CALC, all: "miss|quote" }, { o: /\$477/, y: /\$477/ }],
  ["cheapest way to add a fourth location", CALC, { o: /\$596/, y: /\$596/ }],
  ["whats the cheapest way to add another site", CALC, { o: /\$596/, y: /\$596/ }],
  ["with 4 sites paid yearly what's the total", CALC, { all: /\$5,960/ }],
  ["how much would a year cost for 3 locations", CALC, { all: /\$4,470/ }],
  ["could we drop to starter", { v: "starter|plan|planchange", p: "starter|plan|planchange", all: "planchange|starter|quote" }],
  ["a cafe with 4 fridges, what will i pay after the trial", CALC, { all: /\$149/ }],
  ["after my trial, a pub with 6 fridges and a beer cellar costs what", CALC, { all: /\$149/ }],
  ["pub, 6 fridges plus a cellar, monthly price?", CALC, { all: /\$149/ }],
  ["coffee shop with 2 fridges and a freezer price", CALC, { all: /\$59/ }],
  ["bakery with eleven fridges how much a month", CALC, { all: /\$164/ }],
  ["pharmacy with 12 fridges cost", "quote|pharmacy", { all: /\$229/ }],
  ["2 restaurants with 12 fridges each price", CALC, { all: /\$358/ }],
  ["how much for 6 restaurants", CALC, { all: /\$804\.60/ }],
  ["what if I add 2 fridges after the trial", { v: "quote|addunit|trialafter|miss", p: "quote|addunit|trialafter|miss", s: CALC, t: "quote|addunit|trialafter|miss", g: "quote|addunit|trialafter|miss", all: "quote|addunit|extraunit" }, { s: /\$149/ }],
  ["if I added one more fridge would I still be on starter", { s: CALC, v: "quote|starter|plan", p: "quote|starter|plan", all: "quote|starter|extraunit|plan" }, { s: /^No\b|Growth/ }],
  ["how much would my bill be with 30 fridges at one site", CALC, { all: /\$449/ }],
  ["what will I pay when the trial ends", { v: "trialafter|price", p: "trialafter|price", o: "bill|quote|trialafter", y: "bill|quote|trialafter", all: "trialafter|quote" }, { s: /\$59/ }],
  ["what's my bill if I add a site at the airport", OWN(CALC, "quote|addsite|miss"), { o: /\$596/, y: /\$596/ }],
  ["4th location what does the bill become", CALC, { o: /\$596/ }],
  ["if harbourside closes, new price", { o: CALC, y: CALC, all: "miss|quote" }, { o: /\$298/ }],
  ["10 locations monthly?", CALC, { all: /\$1,341/ }],
  ["is it cheaper to pay yearly with 5 sites", "yearly|quote", { all: /\$6,705|yearly|year/i }],
  // 2. Counts, contacts and limits: slot questions about the account.
  ["how many people are on my team", TEAMN, { o: /3\b/, y: /3\b/ }],
  ["how many users do we have", TEAMN], ["how many people can sign in", TEAMN],
  ["how many staff get the alerts", TEAMN], ["count the people on the alert list", TEAMN],
  ["how many people are in our account", TEAMN], ["how many logins do we have", TEAMN],
  ["number of people who get texts", TEAMN],
  ["how many freezers do we have", COUNT, { o: /\b5\b/, y: /\b5\b/ }],
  ["how many fridges are at old mill", COUNT, { o: /\b6\b/ }], ["count of units at commissary", COUNT, { o: /\b7\b/ }],
  ["how many walk-ins have we got", COUNT], ["total number of sensors", OWN("count|usage|sites", "miss|sensors|trialunits")],
  ["how many units are too warm right now", OWN("status|count", "miss|status")],
  ["whats ades number", CONTACT, { o: /\+1 555 010 0143/ }], ["what is priya's phone number", CONTACT, { o: /\+1 555 010 0142/ }],
  ["give me theo's number", CONTACT], ["how do i reach ade", CONTACT], ["ade's mobile?", CONTACT],
  ["what number do you text for morgan", CONTACT], ["rosa's phone", { s: "contact", v: "miss", p: "miss", all: "miss|contact" }],
  ["what's the limit for freezers", { v: DEFLIM, p: DEFLIM, all: "limitnow|limits" }],
  ["fridge limit?", { v: DEFLIM, p: DEFLIM, all: "limitnow|limits" }],
  ["what temperature do the walk-in freezers alarm at", "limitnow|limits"],
  ["limit on the dessert display", { v: "limits|limitnow|miss", p: "limits|limitnow|miss", t: "limitnow|miss", g: "limitnow|miss", all: "limitnow" }],
  // 3. The near-match guard: the question's object and what it asks.
  ["can my insurer check the report is genuine", VERIFY], ["how would an insurer know the report isn't fake", VERIFY],
  ["is there a way to verify a proof report", VERIFY], ["what's the check code on the report for", VERIFY],
  ["can someone tell if the pdf was edited", VERIFY], ["how do insurers confirm the readings are real", VERIFY],
  ["prove to my insurer the log hasn't been changed", VERIFY],
  ["can I give my insurer read only access", INSV], ["can my insurance company log in and look", INSV],
  ["can the insurer have their own login", INSV], ["give the broker a view of our temps", INSV],
  ["can my insurer see the dashboard", INSV], ["does my insurer need an account", INSV],
  ["I'm on holiday next week, who covers", HOLI, { o: /Priya/, y: /Priya/ }],
  ["going on vacation, who takes over the alerts", HOLI], ["who covers me while I'm away", HOLI],
  ["I'm off for two weeks from friday, what happens to my alerts", HOLI],
  ["can priya cover for me next week", HOLI], ["swap my on call week", OWN("holiday|oncall", "miss|oncall")],
  ["what happens if I never pick a plan", NOPLAN, { all: /14 more days|alerts stop/ }],
  ["what if I don't choose a plan when the trial ends", NOPLAN, { all: /14 more days|alerts stop/ }],
  ["day 15 of the trial, then what", NOPLAN, { all: /14 more days|alerts stop/ }],
  ["what happens on day 15", NOPLAN], ["if i just ignore the trial ending", NOPLAN],
  ["do alerts stop if I don't pay after the trial", NOPLAN],
  ["what's the normal fridge limit in celsius", DEFLIM, { all: /5°C/ }],
  ["standard freezer limit", DEFLIM], ["what's the default limit for a fridge", DEFLIM],
  ["usual fridge temperature limit in C", DEFLIM, { all: /5°C/ }], ["normal limit for a freezer in celsius", DEFLIM, { all: /-12/ }],
  ["what is the typical limit for a fridge", DEFLIM],
  // 4. The reviewer's partial answers, put plainly.
  ["can I text my sous chef in spain", "country|number|anyphone", { all: /^Yes: pick Spain \(\+34\)/ }],
  ["my chef lives in spain can he get the texts", "country|number|anyphone", { all: /^Yes: pick Spain \(\+34\)/ }],
  ["set quiet hours 11pm to 6am", QUIET, { all: /^I can't change settings/ }],
  ["make my quiet hours 10pm to 7am", QUIET, { all: /^I can't change settings/ }],
  ["what are my quiet hours", QUIET, { o: /^Nobody/, y: /^Nobody/, t: /^Nobody/, g: /^Nobody/, s: /Rosa/ }],
  ["does anyone have quiet hours set", QUIET, { o: /^No(?:body)?\b/, s: /Rosa/ }],
  ["take ade off the alert list", OWN("removeperson", "removeperson"), { o: /Who gets alerts/ }],
  ["remove priya from the texts", OWN("removeperson", "removeperson")],
  ["who can see my proof report", "proof", { all: /^Nobody until you share its link/ }],
  ["can anyone see the proof report", "proof", { all: /^No(?:body)?\b/ }],
  ["i'm at the bakery fridge it says 46 is the food ok", { v: "food|reading|miss", p: "food|reading|miss", o: "food|alarm", y: "food|alarm", s: "food|alarm", all: "food|reading|alarm" },
    { o: /out of range|above|over/, y: /out of range|above|over/ }],
  ["bakery fridge reads 46, can I still use the food", { v: "food|miss|reading", p: "food|miss|reading", all: "food|alarm|reading" }],
  ["where is the inspector log", "log"], ["does the inspector log show who fixed things", "log", { o: /Yes|who/ }],
  ["what's in the log for the inspector", "log"], ["does the log say what was done with the food", "log"],
  ["what limit should a beer cellar have", "nonfridge"], ["what temperature for a wine cellar", "nonfridge"],
  ["my insurer wants proof we monitor, can I get it on the trial", "proof", { all: /^Yes\b/ }],
  ["is the insurer report included in the free trial", "proof|trial", { all: /^Yes\b/ }],
  // 5. Plain variants, typos and other languages.
  ["is the frezer at old mil ok", OWN("status|reading", "status|miss"), { o: HAS(/Old Mill \/ Walk-in freezer/) }],
  ["whats the temp in the harbursde walk in freezer", OWN("reading|status", "status|miss"), { o: HAS(/Harbourside \/ Walk-in freezer/) }],
  ["is the comissary blast chiller ok", OWN("reading|status", "status|miss"), { o: HAS(/Commissary \/ Blast chiller/) }],
  ["dessrt display temp", OWN("reading|status", "status|miss"), { o: /Dessert display/ }],
  ["how warm is the bakrey fridge", OWN("reading|status|alarm", "status|miss"), { o: /bakery/ }],
  ["any alerts at harbersid this week", OWN("week", "miss"), { o: /Harbourside|No alert/ }],
  ["warmest fridge at comisary", OWN("warmest|worstsite", "miss"), { o: /Commissary/ }],
  ["how do i turn on celcius", "celsius"], ["farenheit please", "celsius"],
  ["wher is the inspecter log", "log"], ["insurence pack", "pack|proof"],
  ["help", HELPM], ["what can you do", "helpmenu|what|about|hello"], ["what can I ask you", HELPM], ["menu", HELPM],
  ["price in pounds", CUR], ["can you show prices in euros", CUR], ["what currency do you charge in", CUR],
  ["is it cheaper in gbp", CUR], ["do you bill in pounds sterling", CUR],
  ["do I need a US phone number", USPH, { all: /^No\b/ }], ["does my number have to be american", USPH, { all: /^No\b/ }],
  ["can the texts go to a uk mobile", "usphone|country|number|anyphone", { all: /^Yes\b/ }],
  ["can I add my sous chef so she can answer alerts", ADDP], ["add my head chef so he can respond to alarms", ADDP],
  ["how do I let my manager acknowledge alerts", ADDP], ["can a new cook get alerts and press I'm on it", ADDP],
  ["wie viel kostet das", LANG, { all: /English/ }], ["combien ça coûte", LANG, { all: /English/ }],
  ["cuánto cuesta", LANG], ["quanto costa al mese", LANG], ["hoeveel kost het", LANG],
  ["funktioniert das in deutschland", LANG], ["parlez-vous français", LANG], ["hablas español", LANG],
  ["can i talk to a real person", "human", { all: /contact form|form/ }], ["is there a contact form", "human"],
  ["how do I contact support", "human"], ["I want to speak to someone", "human"],
  // 7. More of each, harder: two ideas at once, other words for the same thing.
  ["how much would we save a month if we closed one location", OWN(CALC, "quote|miss"), { o: /\$149/ }],
  ["what's the bill for 3 sites with 11 fridges each", CALC, { all: /\$492/ }],
  ["3 cafes 2 fridges each", CALC, { all: /\$447/ }],
  ["one cafe 3 fridges and a freezer", CALC, { all: /\$149/ }],
  ["is a 4th fridge still starter", "quote|starter|plan|extraunit", { all: /^No\b|Growth/ }],
  ["4 fridges on starter possible?", "quote|starter|plan|extraunit", { all: /^No\b|Growth/ }],
  ["what would two shops with 3 fridges each pay", CALC, { all: /\$298/ }],
  ["new bill if we add a 15th location", OWN(CALC, "quote|addsite|miss")],
  ["going from 3 to 6 locations, what's the price", CALC, { all: /\$804\.60/ }],
  ["what if old mill gets 3 more fridges", OWN(CALC), { o: /\$447/ }],
  ["adding 2 coolers at old mill, extra cost?", OWN(CALC, "quote|fees|miss"), { o: /\$447|no extra|nothing more|\$0/i }],
  ["what if every site had 12 fridges", OWN(CALC, "quote"), { o: /\$537/ }],
  ["how much is a 5th location", CALC, { o: /\$670\.50/ }],
  ["does the chain discount kick in at 4", "quote", { all: /^No\b/ }],
  ["at what point do we get a discount for more sites", "quote", { all: /5 locations/ }],
  ["how many people get alerted when something goes wrong", { v: "team|calls|miss", p: "team|calls|miss", all: "teamcount|team|whotold" }],
  ["how many owners are there", TEAMN], ["how many viewers do we have", TEAMN],
  ["list everyone on the team", { v: "miss|team", p: "miss|team", all: "teamcount|team|person" }],
  ["who's on the alert list and how many", { v: "miss|team", p: "miss|team", all: "teamcount|team" }],
  ["how many fridges in total", COUNT], ["number of freezers at harbourside", COUNT, { o: /\b2\b/ }],
  ["how many coolers does old mill have", COUNT],
  ["what's ade's phone", CONTACT], ["priyas mobile number please", CONTACT], ["number for theo?", CONTACT],
  ["can you show me ade's contact details", CONTACT],
  ["what limit are the ice cream freezers on", OWN("limitnow", "limits|miss")],
  ["are all the fridges set to 41", OWN("limitnow|limits", "limits|limitnow")],
  ["what's the limit for vaccine fridges", "limits|pharmacy|sector"],
  ["can the insurance company check our records are authentic", VERIFY],
  ["what is /verify", VERIFY], ["how does the verify page work", VERIFY],
  ["can I send my insurer a link instead of a login", INSV],
  ["can I make a guest login for the insurer", INSV], ["read-only access for our insurance broker", INSV],
  ["who covers the alerts when ade is on holiday", HOLI], ["holiday cover for on call", HOLI],
  ["I'm away next week, can someone else get my alerts", HOLI],
  ["if I go on leave who gets texted", HOLI],
  ["if I never choose a plan do you delete my data", NOPLAN, { all: /14 more days|alerts stop|Nothing is deleted/ }],
  ["trial ended and I didn't pick anything, now what", NOPLAN],
  ["what happens two weeks after the trial if I do nothing", NOPLAN],
  ["what's the standard limit for fridges in fahrenheit", DEFLIM, { all: /41°F/ }],
  ["normal freezer temp limit", DEFLIM], ["what do fridges alert at by default", DEFLIM],
  ["set my quiet hours for 9pm till 7am", QUIET, { all: /^I can't change settings/ }],
  ["turn on quiet hours for priya from midnight to 6", QUIET, { all: /^I can't change settings/ }],
  ["do I have quiet hours", QUIET, { o: /^No(?:body)?\b/, s: /Rosa/ }],
  ["stop texting ade", OWN("removeperson|team", "removeperson")],
  ["remove ade from who gets alerts", OWN("removeperson", "removeperson")],
  ["is the proof report public", "proof", { all: /^No\b/ }],
  ["can my staff see the proof report", "proof"],
  ["the bakery fridge says 46, how long has it been warm", { v: "miss|alarm|food|reading", p: "miss|alarm|food|reading", t: "miss|alarm|reading", g: "miss|alarm|reading", all: "alarm|alert" }],
  ["is the bakery food safe after an hour at 46", { v: "food|miss", p: "food|miss", t: "food|miss", g: "food|miss", all: "food" }],
  ["how do i find the inspector log", "log"], ["does the inspector log show who closed each alert", "log"],
  ["can the inspector see what we did with the food", "log"],
  ["what range should a beer cellar be", "nonfridge"], ["cellar limit?", "nonfridge"],
  ["does the trial include proof of monitoring", "proof|trial", { all: /^Yes\b/ }],
  ["can I make a proof report during the trial", "proof", { all: /^Yes\b/ }],
  ["is the walkin frezer at harboursid ok", OWN("status|reading", "status|miss"), { o: /Harbourside/ }],
  ["temp of the old mil bar fridge", OWN("reading|status", "status|miss"), { o: HAS(/Old Mill \/ Bar fridge/) }],
  ["is the icecream freezer ok", OWN("reading|status", "status|miss"), { o: /Ice-cream freezer/ }],
  ["pastery fridge temperature", OWN("reading|status", "status|miss"), { o: /pastry/ }],
  ["what about the salad fridge at old mil", { o: "status|reading", y: "status|reading", all: "reading|status|limitnow|miss" }, { o: HAS(/salads/) }],
  ["has the dary cooler had alerts", { v: "miss", p: "miss", t: "alarm|miss", g: "alarm|miss", all: "week|pastalert|unitweek" }, { o: /Dairy cooler|No alert/ }],
  ["how many sensors at harboursid", COUNT, { o: /\b7\b/ }],
  ["is the cake fridge ok", { g: "status|reading", v: "status|miss", p: "status|miss", all: "miss|status|reading" }, { g: /Cake fridge/ }],
  ["what's the chest freezer at", { g: "reading|status", v: "miss|status", p: "miss|status", all: "miss|status|reading" }, { g: /-19\.4°C/ }],
  ["what limit is the cake fridge on", { g: "limitnow", v: "miss|limits", p: "miss|limits", all: "miss|limitnow" }, { g: /5°C/ }],
  ["what are the prices in euro", CUR], ["do you charge VAT", "miss|fees|price|currency"],
  ["is it priced in dollars", CUR, { all: /^Yes\b/ }],
  ["does it work with a german mobile number", "usphone|country|number|anyphone", { all: /^Yes\b/ }],
  ["do my staff need american numbers", USPH, { all: /^No\b/ }],
  ["add my bar manager so she can answer alerts", ADDP], ["let a new chef answer alerts", ADDP],
  ["can my sous chef get alerts and acknowledge them", ADDP],
  ["was kostet es im monat", LANG], ["c'est combien par mois", LANG], ["quanto custa", LANG],
  ["hilfe", { all: "lang|helpmenu" }], ["aide", { all: "lang|helpmenu" }],
  ["is there a phone number I can call", "human"], ["can i email you", "human"], ["contact us", "human"],
  ["what can pilot help with", "helpmenu|what|about|hello"], ["options", "helpmenu|plan|miss"],
  ["how much would 4 freezers and 4 fridges at one place cost", CALC, { all: /\$149/ }],
  ["price for 1 location 14 fridges", CALC, { all: /\$209/ }],
  ["what if we go to 25 locations", CALC, { all: /\$2,980/ }],
  ["how much for 2 pharmacies", "quote|pharmacy", { all: /\$398/ }],
  ["yearly price for one cafe on starter", "yearly|quote|starter", { all: /\$590/ }],
  ["how many alerts did we have this week", OWN("week", "miss")],
  ["how many alerts are open", OWN("status|alert|count|week", "miss")],
  ["how many people pressed I'm on it this month", OWN("week|miss", "miss")],
  ["where do I add someone to the alert list", "team|addperson"],
  ["can I see who changed a limit", "miss|history|log|changes|audit|security"],
  ["how do I change the bakery fridge limit to 5", OWN("limit|limitnow", "limit|limits")],
  ["is 5 degrees ok for a fridge", "reading|limits"],
  ["what temperature should my freezer be in celsius", "limits|reading", { t: /°C/, g: /°C/ }],
  ["will it text me at 3am", "calls|quiet|night|alert|texts"],
  ["do i get a text if the power goes off", "power"],
  // 8. A visitor deciding, a trial owner and the Simple view.
  ["food truck with 2 fridges price", CALC, { all: /\$59/ }],
  ["ice cream shop with 5 freezers", CALC, { all: /\$149/ }],
  ["what would a restaurant with 9 fridges pay", CALC, { all: /\$149/ }],
  ["school kitchen with 13 fridges and freezers", CALC, { all: /\$194/ }],
  ["we have 3 shops with 4 fridges in each, price?", CALC, { all: /\$447/ }],
  ["2 sites, one with 3 fridges and one with 12", CALC, { all: /\$328/ }],
  ["how much is it per fridge", "price|extraunit|quote"],
  ["is there a per sensor charge", "price|extraunit|quote"],
  ["what if I only want texts, no calls", "starter|plan|price|calls"],
  ["can a trial have more than 5 fridges", "trialunits|trial"],
  ["how many days left on my trial", { v: "trial|trialend|miss", p: "trial|trialend|miss", o: "miss|trialend|bill", y: "miss|trialend|bill", all: "trialend" }],
  ["will I be charged automatically after the trial", "trialafter|nocard|trial", { all: /^No\b/ }],
  ["what does Starter include", "starter|plan"], ["difference between starter and growth", "plan|starter"],
  ["what if a sensor stops sending", "noreadings|power"],
  ["does it work for a pub cellar", "nonfridge"],
  ["what happens when the fridge door is left open", "door"],
  ["can i try it without a sensor", "try"],
  ["what sensors work in a walk in freezer", "sensors"],
  ["does kryozyn work in germany", "country|canada"],
  ["can it show celsius for the whole team", "celsius"],
  ["how do I add a second person to the alerts", "team|addperson"],
  ["can two people get the alert at the same time", "calls|team"],
  ["is the bakery fridge still warm", OWN("reading|status|alarm|alert", "status|miss"), { o: /bakery/ }],
  ["has anyone answered the bakery alert", OWN("alert|whotold|alarm", "miss|alert")],
  ["who was texted about the bakery fridge", "whotold"],
  ["what's wrong at the commissary", OWN("status", "miss|status")],
  ["is old mill all ok", { o: "status", y: "status", all: "miss|status" }],
  ["how many fridges are fine right now", OWN("status|count", "miss|status")],
  ["what did kryozyn do for us this week", { v: "did|miss|what|about", p: "did|miss|what|about", all: "did|week" }],
  ["how much food have we saved", "saved"],
  ["when does my plan renew", { v: "miss|cancel", p: "miss|cancel", s: "trialend|bill", t: "trialend|bill", g: "trialend|bill", all: "bill" }],
  ["any unpaid bills", { v: "miss|bill", p: "miss|bill", s: "bill|trial", t: "bill|trial", g: "bill|trial", all: "bill" }],
  ["how do I move to yearly", "yearly"],
  ["can i pay by card", "paycard"],
  ["can i pause the account for winter", "pause"],
  ["how do I delete my account", "closeaccount"],
  ["is my data sold", "privacy", { all: /^No\b/ }],
  ["where is my data stored", "datawhere"],
  ["can you guarantee you'll catch every failure", "guarantee"],
  ["how fast is the text", "speed"],
  ["do you call landlines", "number|anyphone|calls|miss"],
  ["what's the alert wait for a freezer", "wait|limits"],
  ["change the wait on the bakery fridge to 30 minutes", OWN("wait", "wait")],
  ["rename the cake fridge", "rename"],
  ["make lena a viewer", { g: "rolechange", v: "miss|rolechange", p: "miss|rolechange", all: "rolechange|miss" }],
  ["how do i add a location", "addsite"],
  ["what time zone are we in", OWN("timezone")],
  ["show me the proof report", "proof"],
  ["make the insurance pack", "pack"],
  ["how long do you keep the readings", "retention"],
  // 6. Things that must stay right.
  ["who is on call tonight", OWN("oncall", "oncall|miss")], ["what plan am i on", { v: "miss|plan|price", p: "miss|plan|price", s: "bill|trial|trialend", t: "bill|trial|trialend", g: "bill|trial|trialend", all: "bill" }],
  ["is any sensor offline", OWN("online", "miss|power")], ["how many locations do we have", OWN("sites")],
  ["can I cancel any time", "cancel"], ["does it do celsius", "celsius"], ["tell me a joke", "miss"],
  ["what's the weather in london", "miss"], ["who won the world cup", "miss"], ["write me a poem about ice cream", "miss"],
];

// For a look at the answers by hand (R29_EXPORT=1 node -e ...).
if (process.env.R29_EXPORT) module.exports = { R29_AT, score29, ROUND29 };

test("3.52.0: round 29's table: a changed bill worked out, counts, a person's number, who covers, an insurer checking, typos and other languages", async () => {
  assert.ok(ROUND29.length >= 300, String(ROUND29.length));
  const restore = pinClock(PINNED_NOW);
  try {
    const { wrong, asked, missed, right, confident } = await score29(ROUND29);
    if (process.env.PILOT_SCORE) console.log(`ROUND29 ${ROUND29.length} phrasings, ${right}/${asked} right, ${confident} confident wrong, ${missed} honest notes\n${wrong.join("\n")}`);
    assert.deepEqual(wrong, []);
  } finally { restore(); }
});

// ---------------------------------------------------------------- round 29's unseen batch
//
// Written after the fixes above, scored once before anything more was
// changed (CHANGELOG 3.52.0 has the score), then put right. A third and
// more are hard: two ideas at once, a changed bill, typos, other
// languages, a person away.
const PERSON29 = { o: "person", y: "person", v: "miss", p: "miss", all: "person|miss" };
const UNSEEN29_PLAIN = [
  ["what's this going to cost me for 2 fridges", CALC, { all: /\$59/ }], ["price for a single location with 8 units", CALC, { all: /\$149/ }],
  ["how much for 4 pharmacies", "quote|pharmacy", { all: /\$796/ }], ["is there a monthly fee", "price|fees"],
  ["do you charge per location", "price|quote|extraunit"], ["can I pay annually", "yearly"], ["what's the trial length", "trial|trialunits"],
  ["does the trial need a credit card", "nocard|trial", { all: /^No\b/ }], ["who gets the texts right now", "team|oncall"],
  ["who's on call this weekend", OWN("oncall", "oncall|miss")], ["which fridges are too warm", OWN("status", "status|warm|miss")],
  ["is anything offline right now", OWN("online", "miss|power|status")],
  ["what is my plan", { v: "miss|plan|price", p: "miss|plan|price", s: "bill|trial|trialend", t: "bill|trial|trialend", g: "bill|trial|trialend", all: "bill" }],
  ["when does my trial end", { v: "trial|trialend|miss", p: "trial|trialend|miss", o: "trialend|trialafter|bill|miss", y: "trialend|trialafter|bill|miss", all: "trialend" }],
  ["how do I add a new fridge", "addunit|connect"], ["how do I connect a sensor", "connect|addunit|steps"], ["what sensors do you support", "sensors"],
  ["can I see readings in celsius", "celsius", { all: /^Yes\b|already/ }], ["how do I download all my data", "export"], ["where is my data kept", "datawhere"],
  ["is my data shared with anyone", "privacy"], ["how do I cancel", "cancel|closeaccount"], ["can I pause my account", "pause"],
  ["what happens if the power goes out", "power"], ["will a door left open set it off", "door"], ["do you ring if nobody answers the text", "calls"],
  ["can I change the alert wait", "wait"], ["how do I change a fridge's limit", "limit|limitnow"],
  ["what's the limit on the walk-in cooler at harbourside", { v: "limits|limitnow|miss", p: "limits|limitnow|miss", s: "limitnow|miss", t: "limitnow|miss", g: "limitnow|miss", all: "limitnow" }],
  ["how many locations are on my account", OWN("sites")], ["how many people get alerts", OWN("teamcount|team", "miss|team")],
  ["what's priya's number", CONTACT], ["who covers when morgan is away", OWN("holiday", "pause|oncall|miss")],
  ["can my insurer verify our records", VERIFY], ["does my insurer get a login", INSV], ["what if I don't pick a plan after the trial", NOPLAN],
  ["standard fridge temperature limit", DEFLIM], ["can I talk to someone at kryozyn", "human"], ["prices in euros please", CUR],
  ["does it need an american phone number", USPH, { all: /^No\b/ }], ["add my sous chef to the alerts", "team|addperson"], ["combien par mois", LANG],
  ["set quiet hours for 10pm to 6am", QUIET, { all: /^I can't change settings/ }], ["who has quiet hours", QUIET],
  ["remove theo from the alert list", OWN("removeperson", "removeperson")], ["who can see the proof of monitoring report", "proof", { all: /^Nobody/ }],
  ["what does the inspector log include", "log"], ["what's a good range for a wine cellar", "nonfridge"],
  ["can I get insurer proof during my free trial", "proof|trial", { all: /^Yes\b/ }],
  ["is the frezzer at harbourside ok", OWN("status|reading", "status|miss")], ["temprature of the dessert display", OWN("reading|status", "status|miss")],
  ["help me", HELPM], ["what's the weather", "miss"], ["who won the match last night", "miss"], ["how do I reset my password", { v: "pwchange|password", p: "pwchange|password", all: "pwchange" }],
  ["can I rename a unit", "rename"], ["is there an app", "app"], ["what is kryozyn", "what|about"], ["is this a real company", "company|about"],
  ["how fast do you text", "speed"], ["will it work in the uk", "country|canada"], ["can I use my own sensors", "sensors"],
  ["does it work without wifi", "power|sensors|noreadings"], ["what happens when the trial ends", "trialafter|trialend"],
  ["can I have more than one location", "addsite"], ["is there a discount for 6 locations", "quote", { all: /^Yes\b/ }],
  ["how much is a 12th fridge", "extraunit"], ["what plan has phone calls", "plan|calls"], ["starter vs growth", "plan|starter"],
  ["how do I make someone a viewer", "rolechange"], ["can theo change limits", { o: "canrole|roles", y: "canrole|roles", all: "roles|canrole|miss" }],
  ["how many test calls are left", { v: "callsleft|calls|trial", p: "callsleft|calls|trial", all: "callsleft" }],
  ["did anyone answer the bakery alert", { v: "miss|alert", p: "miss|alert", t: "alert|whotold|alarm|miss", g: "alert|whotold|alarm|miss", all: "alert|whotold|alarm" }],
  ["how long has the bakery fridge been too warm", { v: "miss|alarm|alert", p: "miss|alarm|alert", t: "alarm|alert|miss", g: "alarm|alert|miss", all: "alarm|alert" }],
  ["how many freezers at old mill", { o: "count|sites", y: "count|sites", v: "miss", p: "miss", all: "count|sites|miss" }, { o: /\b1\b/ }],
  ["how many walk-in coolers are there", OWN("count|usage|sites", "miss|status")], ["price for 3 sites paid yearly", CALC, { all: /\$4,470/ }],
  ["can the texts go to an irish mobile", "country|number|usphone|anyphone", { all: /^Yes\b/ }], ["do you sell sensors", "sensors"],
  ["what does a viewer see", "roles|narrowrole"], ["how do I add someone who can sign in", "addlogin"], ["can my manager only see one site", "narrowrole|sitescope"],
  ["what time zone is the account in", OWN("timezone")], ["who's theo", PERSON29],
];
const UNSEEN29_HARD = [
  ["if we opened two more cafés and paid yearly, what's the annual bill", CALC, { o: /\$6,705/, y: /\$6,705/ }],
  ["we're closing harbourside next month, how much will that save", { o: CALC, y: CALC, all: "quote|miss" }, { o: /\$149/, y: /\$149/ }],
  ["what would a fifth site do to our monthly cost", CALC, { o: /\$670\.50/, y: /\$670\.50/ }],
  ["4 freezers and 7 fridges in one kitchen, monthly?", CALC, { all: /\$164/ }], ["price for a café with 3 fridges plus a chest freezer", CALC, { all: /\$149/ }],
  ["at how many locations does the discount start and what would that cost", "quote", { all: /5 locations/ }],
  ["if harbourside got 3 more fridges would my bill change", { o: CALC, y: CALC, all: "quote|miss" }, { o: /^No\b|no change/i, y: /^No\b|no change/i }],
  ["adding 5 units at commissary, new total?", { o: CALC, y: CALC, all: "quote|miss" }, { o: /\$477/, y: /\$477/ }],
  ["can starter cover 2 locations", "starter|plan|quote", { all: /^No\b/ }],
  ["on the trial now with 3 fridges, what would I pay after", "quote|trialafter|bill", { all: /\$59/ }],
  ["how many people get texted and who are they", OWN("teamcount|team", "miss|team")],
  ["who's on call over christmas", { v: "oncall|miss|pause", p: "oncall|miss|pause", all: "oncall|holiday|miss" }],
  ["ade is on leave next week, who takes his alerts", { o: "holiday", y: "holiday", v: "pause|oncall|miss", p: "pause|oncall|miss", all: "holiday|miss" }, { o: /Ade/, y: /Ade/ }],
  ["how does my broker check the pdf wasn't altered", VERIFY], ["my insurance company wants their own dashboard login, can I set that up", INSV, { all: /^No\b|^Not a login/ }],
  ["what's the fingerprint on the proof report", VERIFY], ["trial's over and I haven't chosen, are my fridges still watched", NOPLAN, { all: /14 more days/ }],
  ["default freezer limit in celsius please", DEFLIM, { all: /-12/ }], ["what temperature do freezers alarm at by default in C", DEFLIM, { all: /-12/ }],
  ["my head chef works in france, can she get the alarms", "country|number|anyphone", { all: /^Yes: pick France \(\+33\)/ }],
  ["do my cooks need US numbers for the texts", USPH, { all: /^No\b/ }], ["how do i let my new sous chef press I'm on it", ADDP],
  ["quanto costa per un ristorante", LANG, { all: /English/ }], ["turn on quiet hours for ade 11pm-7am", QUIET, { all: /^I can't change settings/, o: HAS(/Ade/) }],
  ["does anybody on our team have quiet hours", QUIET, { o: /^Nobody/, s: /Rosa/ }], ["stop sending alerts to priya", OWN("removeperson|quiet|pause", "removeperson|quiet|pause")],
  ["can the insurer see the proof report without me sharing it", "proof|insurerview", { all: /^No/ }],
  ["does the log for the inspector list what happened to the food", "log"], ["what range for a wine cellar in celsius", "nonfridge", { t: /°C/, g: /°C/ }],
  ["the bakery fridge reads 46, how long has it been like that", { v: "miss|reading|alarm", p: "miss|reading|alarm", t: "alarm|miss|reading", g: "alarm|miss|reading", all: "alarm|alert" }],
  ["is the comisary dairy cooler ok", OWN("status|reading", "status|miss"), { o: HAS(/Dairy cooler/) }],
  ["how many fridges at harboursid", OWN("sites|count"), { o: /\b7\b/ }], ["whats theos phone number", CONTACT],
  ["any alerts on the old mil walk-in this week", OWN("week|unitweek|pastalert", "miss"), { o: HAS(/Old Mill/) }],
  ["add a 4th site and 2 more fridges at old mill, new bill?", { o: CALC, y: CALC, all: "quote|miss" }, { o: /\$596/, y: /\$596/ }],
  ["if every location had 11 fridges what would we pay", OWN(CALC, "quote"), { o: /\$492/, y: /\$492/ }],
  ["café with 2 fridges now and a second site later, what does each step cost", "quote|miss"],
  ["what's ade's mobile and is he on call", { o: "contact|oncall|miss", y: "contact|oncall|miss", all: "miss|oncall|contact" }],
  ["how many sensors do we have and how many are offline", OWN("online|count|usage|sites|miss", "miss|power")],
  ["can I pay in pounds or euros", CUR], ["parlez-vous anglais", LANG], ["is the cake fridge too warm", { g: "status|reading", all: "miss|status|reading|warm" }],
  ["what if my only fridge breaks at 2am on a sunday", "ifwarm|calls"], ["how many owners and operators do we have", TEAMN],
  ["price for 21 locations", CALC, { all: /\$2,503\.20/ }], ["what does growth cost for 2 sites with 15 fridges each", CALC, { all: /\$448/ }],
  ["if we downsized to one site with 3 fridges, what plan", { o: "quote|planchange|starter", y: "quote|planchange|starter", all: "quote|starter|plan|planchange" }, { o: /Starter|\$59/, y: /Starter|\$59/ }],
];

test("3.52.0: round 29's unseen batch, scored once before it was put right, gets its answers too", async () => {
  assert.ok(UNSEEN29_PLAIN.length + UNSEEN29_HARD.length >= 120);
  assert.ok(UNSEEN29_HARD.length * 3 >= UNSEEN29_PLAIN.length + UNSEEN29_HARD.length);
  const restore = pinClock(PINNED_NOW);
  try {
    const plain = await score29(UNSEEN29_PLAIN);
    const hard = await score29(UNSEEN29_HARD);
    if (process.env.PILOT_SCORE) {
      console.log(`UNSEEN29 plain ${UNSEEN29_PLAIN.length}: ${plain.right}/${plain.asked} right, ${plain.confident} confident wrong\n${plain.wrong.join("\n")}`);
      console.log(`UNSEEN29 hard ${UNSEEN29_HARD.length}: ${hard.right}/${hard.asked} right, ${hard.confident} confident wrong\n${hard.wrong.join("\n")}`);
    }
    assert.deepEqual(plain.wrong.concat(hard.wrong), []);
  } finally { restore(); }
});
