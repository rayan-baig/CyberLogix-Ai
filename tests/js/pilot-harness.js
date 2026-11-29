// The pages Pilot is asked on in the Node tests, shared by
// kryozyn-pilot.test.js and the later rounds' files (3.52.0): Pilot's config
// loaded into a page as the browser loads it, with the page's own bridge
// (the console's or /today's) handing it the account, the demo account's
// real overview with its times moved to now, a pinned clock, and a new UK
// trial. Split out so node --test can run the round files side by side.
"use strict";
const path = require("node:path");
const fsx = require("node:fs");
const vmx = require("node:vm");

const core = (f) => path.join(__dirname, "..", "..", "static", "pilot", f);
const app = (f) => path.join(__dirname, "..", "..", "static", f);
const NAMES = { appName: "Kryozyn", appShort: "Kryozyn", companyName: "MTRX Horizyn", checklistApp: "OmniArmor" };
const Words = require(app("words.js"));
// Compiled once; each page runs it in a fresh context.
const CONFIG_SCRIPT = new vmx.Script(fsx.readFileSync(app("pilot-kryozyn.js"), "utf8"), { filename: "pilot-kryozyn.js" });
const PANEL = (() => { const sb = { window: {}, document: {}, URL }; vmx.runInNewContext(fsx.readFileSync(core("pilot-panel.js"), "utf8"), sb); return sb.window.PilotPanel; })();
const BASE = "https://kryozyn.example";
const DATA = { fromPrice: "59", starterUnits: "3", trialDays: "14", trialUnits: "5", trialCalls: "5", fridgeLimit: "41",
  freezerLimit: "10", offlineMinutes: "30", callAfterMinutes: "10", textWithinSeconds: "60", alertAfterFridge: "20",
  alertAfterFreezer: "30", alertAtOnceDegrees: "15" };

function overviewWith({ ack = false, fixed = false, none = false, quiet = false, waiting = false } = {}) {
  const sensors = [
    { sensor_id: "WALKIN-1", location_name: "Kitchen walk-in", last_temperature_display: 47, temperature_unit: "F",
      danger_above_display: 41, danger_below_display: null, alert_after_minutes: 20,
      condition: { state: "alert", too: "warm", out_since: "2026-11-20T09:55:00Z" } },
    { sensor_id: "FREEZER-1", location_name: "Bar freezer", last_temperature_display: 2, temperature_unit: "F",
      danger_above_display: 10, condition: { state: "ok" } },
    { sensor_id: "PREP-1", location_name: "Prep **fridge** [x](/evil)", last_temperature_display: 38, temperature_unit: "F",
      danger_above_display: 41, condition: { state: "offline" } },
  ];
  if (waiting) sensors.push({ sensor_id: "NEW-1", location_name: "Dessert fridge", last_temperature_display: null, condition: { state: "waiting_first" } });
  const live = { incident_id: "INC-000002", sensor_id: "WALKIN-1", state: ack ? "acknowledged" : "open", temperature_display: 47,
    peak_display: 48.5, temperature_unit: "F", opened_at: "2026-11-20T10:15:00Z", out_since: "2026-11-20T09:55:00Z",
    acknowledged_by: ack ? "Dana Reyes <dana@cafe.example>" : null, acknowledged_by_name: ack ? "Dana Reyes" : null,
    fix_reported_at: fixed ? "2026-11-20T10:18:00Z" : null, fix_reported_by_name: fixed ? "Dana Reyes" : null,
    breach_details: "Too warm: 47°F (limit 41°F).", sms_fanout: [{ contact_name: "Dana Reyes", to: "+15550100" }],
    dispatched_sms_text: "ALERT Kitchen walk-in: 47F. Dana Reyes" };
  const closed = { incident_id: "INC-000001", sensor_id: "PREP-1", state: "resolved", opened_at: "2026-11-19T08:00:00Z",
    out_since: "2026-11-19T07:40:00Z", out_until: "2026-11-19T08:10:00Z", resolved_at: "2026-11-19T08:10:00Z", peak_display: 44,
    back_to_normal_on_its_own: true, resolved_by_name: "Dana Reyes" };
  if (none || quiet) sensors[0].condition = { state: "ok" };
  return { temperature_unit: "F", sensors: quiet ? sensors.slice(0, 2) : sensors, incidents: none || quiet ? [closed] : [live, closed], site_wide_alerts: [] };
}

const typedItems = (given, pathname) => PANEL.ownPills(given.welcomePills, BASE + pathname)
  .concat(PANEL.cleanChips(given.chips(given.screen()), BASE + pathname));

// Every page under /for, as main.pilot_facts puts them on Pilot's script
// tag (3.41.0): "slug|name|monthly dollars|per", "" priced by quote.
const SECTORS_DATA = ["cannabis|Licensed Cannabis Cultivation||", "country_club|High-End Country Clubs||", "cryostorage|IVF Clinics & Cryostorage||",
  "cybersecurity|Data centers||", "logistics|High-Stakes Cold-Chain Transport||", "medical_lab|Medical Labs & Blood Banks||",
  "pharmacy|Retail & Hospital Pharmacies|199|pharmacy", "private_aviation|Private Aviation Hangars||", "restaurant|Restaurants & Cafés|149|location",
  "solar_infrastructure|Solar Infrastructure & Storage||", "superyacht|Luxury Superyacht Engine Bays||", "wine_and_art|Fine Wine & Art Storage||",
  "breweries|Breweries||", "butchers|Butchers|149|location", "florists|Florists||", "grocery-stores|Grocery stores|149|location",
  "ice-cream-shops|Ice-cream shops|149|location", "school-cafeterias|School cafeterias|149|location", "vaccine-clinics|Vaccine clinics|199|pharmacy"].join(";");

// phones.COUNTRIES as main.pilot_facts puts it on Pilot's script tag (3.50.0), a few rows of it.
const PHONE_DATA = ["US|United States|1|1|10|10", "CA|Canada|1|1|10|10", "GB|United Kingdom|44|0|9|10", "IE|Ireland|353|0|7|9",
  "AU|Australia|61|0|9|9", "FR|France|33|0|9|9", "DE|Germany|49|0|6|13", "ES|Spain|34||9|9"].join(";");
function chatAt(pathname, opts = {}) {
  let listener = null;
  const box = { value: "" };
  const form = { classList: { contains: (c) => c === "pilot-compose" }, querySelector: (q) => (q === ".pilot-input" ? box : null) };
  let given = null;
  const fetchTrap = () => { throw new Error("an answer called the network"); };
  const signedIn = opts.signedIn !== undefined ? opts.signedIn : true;
  const overview = opts.overview !== undefined ? opts.overview : overviewWith();
  const win = { Pilot: { mount: (c) => { given = c; } }, location: { pathname, href: BASE + pathname },
    localStorage: { getItem: (k) => (signedIn && k === "cyberlogix.session" ? "t" : null) }, CLXWords: Words, fetch: fetchTrap };
  if (pathname === "/console") win.KryozynConsole = { signedIn: () => signedIn, tab: () => "Fridges", overview: () => (signedIn ? overview : null),
    rotations: () => (signedIn && opts.rotations !== undefined ? opts.rotations : null),
    bills: () => (signedIn && opts.bills !== undefined ? opts.bills : null),
    // Who can sign in, by first name and role (3.47.0).
    people: () => (signedIn && opts.people !== undefined ? opts.people : null),
    // Fetched once when a role is asked about first (3.48.0).
    ...(opts.loadPeople ? { loadPeople: opts.loadPeople } : {}),
    // Who an alert reaches now and who is on the list, first names (3.49.0).
    escalation: () => (signedIn && opts.escalation !== undefined ? opts.escalation : null),
    alertList: () => (signedIn && opts.alertList !== undefined ? opts.alertList : null),
    // Texts off on this server (3.46.0), as the page's health check says.
    textsOff: () => (opts.textsOff !== undefined ? opts.textsOff : null) };
  // 3.50.0: /today hands Pilot the same account data as the console (the
  // people, the rotation, the bills, who an alert reaches and the list).
  if (pathname === "/today") win.KryozynToday = { overview: () => overview, did: () => null, textsOff: () => (opts.textsOff !== undefined ? opts.textsOff : null),
    signedIn: () => signedIn,
    rotations: () => (signedIn && opts.rotations !== undefined ? opts.rotations : null),
    bills: () => (signedIn && opts.bills !== undefined ? opts.bills : null),
    people: () => (signedIn && opts.people !== undefined ? opts.people : null),
    ...(opts.loadPeople ? { loadPeople: opts.loadPeople } : {}),
    escalation: () => (signedIn && opts.escalation !== undefined ? opts.escalation : null),
    alertList: () => (signedIn && opts.alertList !== undefined ? opts.alertList : null) };
  const doc = { getElementById: () => ({ dataset: { ...NAMES, ...DATA, restaurantPrice: "149", pharmacyPrice: "199",
    unitsPerLocation: "10", extraUnit: "15", chainFrom: "5", chainPercent: "10", graceDays: "14", sectors: SECTORS_DATA, phoneCountries: PHONE_DATA,
    referralDays: "30", growthUnits: "50",
    // 3.52.0: the what-if bill's rules and a wine cellar's range (main._calculator_facts).
    chainTiers: "5:10;20:20", starterPrice: "59", starterLocations: "1", wineLow: "50", wineHigh: "60",
    ...(opts.data || {}) } }), title: "Restaurants",
    addEventListener: (type, fn, capture) => { if (type === "submit" && capture) listener = fn; },
    querySelector: (q) => (q === ".pilot-input" ? box : null) };
  CONFIG_SCRIPT.runInNewContext({ window: win, fetch: fetchTrap, XMLHttpRequest: fetchTrap, URL, setTimeout, document: doc,
    // The test's clock (3.49.0: pinned where the time of day matters).
    ...(globalThis.Date !== RealDate ? { Date: globalThis.Date } : {}) });
  // Send a question as the core does: the form's submit (this app hears
  // it first), then matchTyped over the welcome and the suggestions, then
  // the answer, or on a miss the note (noKeyReply) and, once drawn, the
  // suggestions again.
  const send = (words) => {
    box.value = words;
    listener({ target: form });
    const hit = PANEL.matchTyped(words, typedItems(given, pathname));
    if (hit) {
      box.value = "";
      const out = hit.link ? `LINK ${hit.link}` : hit.answer({ facts: {}, ready: false, label: words });
      // An answer that waits for the page (3.48.0: the people who can sign in).
      if (out && typeof out.then === "function") return { label: hit.label, text: "(waiting)", promise: out };
      // 3.52.0: a question no item took is answered under itself by the
      // one item that carries its own words (typedCatch), with the honest
      // note when nothing fits; told apart here as the note it is, with
      // `caught` saying it was shown under the question.
      if (hit.label === words && given.answeredTopic() === null) return { label: null, note: String(out), caught: true };
      return { label: hit.label, text: String(out), caught: hit.label === words };
    }
    return { label: null, note: PANEL.noKeyText(given.noKeyReply, true, true) };
  };
  return { given, send, tick: () => new Promise((r) => setTimeout(r, 0)) };
}


const DEMO_BILLS = { ledger: { invoices: [{ invoice_id: "INV-006732", number: "CLX-2026-0001", state: "paid", total_usd: 447,
  issued_at: new Date(Date.now() - 3600 * 1000).toISOString(), paid_at: new Date(Date.now() - 3600 * 1000).toISOString(),
  due_at: "2026-12-28T12:44:25Z", lines: [{ description: "Restaurants & Cafés — 3 locations (20 sensors)" }] }] },
  contract: { next_billing_at: "2026-12-20T12:44:23Z" } };

const DEMO_FIXTURE = JSON.parse(fsx.readFileSync(path.join(__dirname, "fixtures", "demo-console.json"), "utf8"));
const ISO_AT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/;
// The demo's overview with every time moved by `shift` ms (3.52.0): the
// fixture is read once, and each call copies it with its times moved,
// instead of parsing the whole file again with a reviver.
const DEMO_TIMES = (() => {
  const paths = [];
  const walk = (v, at) => {
    if (typeof v === "string" && ISO_AT.test(v)) paths.push([at, Date.parse(v)]);
    else if (v && typeof v === "object") for (const k of Object.keys(v)) walk(v[k], at.concat(k));
  };
  walk(DEMO_FIXTURE.overview, []);
  return paths;
})();
function shiftedDemo(shift) {
  const o = structuredClone(DEMO_FIXTURE.overview);
  for (const [at, t] of DEMO_TIMES) {
    let box = o;
    for (let k = 0; k < at.length - 1; k += 1) box = box[at[k]];
    box[at[at.length - 1]] = new Date(t + shift).toISOString();
  }
  return o;
}
function realDemo({ closedByHand = false, trial = false } = {}) {
  const shift = Date.now() - Date.parse(DEMO_FIXTURE.generated_at);
  const o = shiftedDemo(shift);
  if (closedByHand) {
    // The bakery alert closed by hand ("Called for a repair") while the
    // fridge was still at 46.5°F, and the food thrown away.
    const i = o.incidents.find((x) => x.sensor_id === "COM-PREP-2");
    Object.assign(i, { state: "resolved", resolved_at: new Date(Date.now() - 5 * 60000).toISOString(), resolved_by: "Morgan Hale",
      resolved_by_name: "Morgan", closed_how: "person", closed_out_of_range: true, close_display: 46.5, close_note: "Called for a repair",
      product_disposition: "discarded", food_answered_at: new Date(Date.now() - 4 * 60000).toISOString(), food_answer_words: "Thrown away" });
  }
  if (trial) {
    o.account = { ...o.account, on_trial: true, plan: "trial", days_to_expiry: 9 };
    o.subscription = { ...(o.subscription || {}), plan: "trial", plan_name: "Trial" };
  }
  return o;
}
const realRota = () => JSON.parse(JSON.stringify(DEMO_FIXTURE.rotations));
// A clock pinned to one instant that then runs on (3.49.0), for the tests
// whose answers depend on the time of day: the test's own Date (CLXWords,
// realDemo) and Pilot's (chatAt hands it to the page) both read it.
const PINNED_NOW = Date.parse(DEMO_FIXTURE.generated_at) + 40 * 60000;
const RealDate = Date;
function pinClock(at) {
  const started = RealDate.now();
  class PinnedDate extends RealDate {
    constructor(...a) { if (a.length === 0) super(at + (RealDate.now() - started)); else super(...a); }
    static now() { return at + (RealDate.now() - started); }
  }
  globalThis.Date = PinnedDate;
  return () => { globalThis.Date = RealDate; };
}

const DEMO_PEOPLE = [{ name: "Morgan", role: "owner" }, { name: "Priya", role: "operator" }, { name: "Theo", role: "viewer" }];

function ukTrial() {
  const o = realDemo({ trial: true });
  o.temperature_unit = "C";
  o.time_zone = "Europe/London";
  o.watched_since = null;
  o.tenant = { ...o.tenant, company_name: "The Copper Kettle", contact_name: "Alfie Doe", contact_phone: "+44 7700 900111",
    temperature_unit: "C", country: "GB", plan: "trial", plan_name: "Trial", seats_used: 0, seats_total: 5, seats_remaining: 5, voice_escalation: false };
  o.sensors = []; o.incidents = []; o.sites = []; o.site_wide_alerts = [];
  o.summary = { ...o.summary, sensors_total: 0, sensors_online: 0, sensors_breaching: 0, open_incidents: 0, unanswered_incidents: 0, readings_logged: 0 };
  o.account = { ...o.account, on_trial: true, plan: "trial", days_to_expiry: 14, under_contract: false, has_contract: false,
    expires_at: new Date(Date.now() + 14 * 24 * 3600 * 1000).toISOString() };
  o.subscription = { ...o.subscription, plan: "trial", plan_name: "Trial", units_total: 0, line_items: [], monthly_total_usd: 0,
    after_trial: { plan_name: "Starter", monthly_total_usd: 59 } };
  o.entitlements = { voice_escalation: false, predictive_forecasting: false, calls: { mode: "trial", left: 5, total: 5,
    words: "Your free trial includes 5 phone calls (about a minute each) so you can hear what an alert call sounds like; 5 left. After that, alerts are texts only until you move to a plan with calls (Growth)." } };
  o.first_day = { done: 0, total: 4, steps: (o.first_day.steps || []).map((s) => ({ ...s, done: false })) };
  o.this_month = { alerts: 0, answered: 0, food_kept: 0, food_thrown: 0, food_answers: [] };
  o.texted_first_names = ["Alfie"];
  o.texted_by_rotation = false;
  o.recent_loss = null;
  return o;
}
const UK_PEOPLE = [{ name: "Alfie", role: "owner" }];
const UK_LIST = [{ name: "Alfie", active: true, texts: true, calls: true }];

module.exports = { NAMES, BASE, DATA, PANEL, Words, overviewWith, typedItems, SECTORS_DATA, PHONE_DATA, chatAt, DEMO_FIXTURE, ISO_AT, realDemo, realRota, PINNED_NOW, RealDate, pinClock, DEMO_BILLS, DEMO_PEOPLE, ukTrial, UK_PEOPLE, UK_LIST };
