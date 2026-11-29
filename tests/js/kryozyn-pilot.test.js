// Kryozyn's Pilot pack and console tools, run in Node:
// `node --test tests/js/kryozyn-pilot.test.js`. tests/test_pilot.py runs
// it too. The console API and the AI provider are both mocked: no request
// leaves this machine.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

const core = (f) => path.join(__dirname, "..", "..", "static", "pilot", f);
const app = (f) => path.join(__dirname, "..", "..", "static", f);
const Store = require(core("pilot-store.js"));
const Providers = require(core("pilot-providers.js"));
globalThis.PilotProviders = Providers;
const Engine = require(core("pilot-engine.js"));

// The names, as main.pilot_facts puts them on Pilot's script tag (brand.py).
const NAMES = { appName: "Kryozyn", appShort: "Kryozyn", companyName: "MTRX Horizyn", checklistApp: "OmniArmor" };
const FACTS = {
  ...NAMES,
  fromPrice: "59", starterUnits: "3", restaurantPrice: "149", pharmacyPrice: "199", unitsPerLocation: "10",
  extraUnit: "15", trialDays: "14", trialUnits: "5", trialCalls: "5", fridgeLimit: "41", freezerLimit: "10",
  offlineMinutes: "30", callAfterMinutes: "10", textWithinSeconds: "60",
};

const OVERVIEW = {
  temperature_unit: "F",
  account: { paused: null },
  sensors: [
    { sensor_id: "WALKIN-1", location_name: "Kitchen walk-in", asset_noun: "walk-in", last_temperature_display: 47,
      danger_above_display: 41, danger_below_display: null, online: true, breaching: true, last_seen: "2026-11-20T10:00:00Z",
      tenant_id: "TEN-SECRET", site_name: "Harbor Grill" },
    { sensor_id: "FREEZER-1", location_name: "Bar freezer", asset_noun: "walk-in", last_temperature_display: 2,
      danger_above_display: 10, danger_below_display: null, online: true, breaching: false, hours_until_breach: 3,
      last_seen: "2026-11-20T10:00:00Z" },
    { sensor_id: "PREP-1", location_name: "Prep fridge", asset_noun: "walk-in", last_temperature_display: 38,
      danger_above_display: 41, online: false, breaching: false, last_seen: "2026-11-20T08:00:00Z" },
  ],
  incidents: [
    { incident_id: "INC-000001", sensor_id: "WALKIN-1", state: "open", temperature_display: 47, opened_at: "2026-11-20T09:55:00Z",
      minutes_open: 5, notified_count: 2, acknowledged_at: null, acknowledged_by: "Dana Reyes", resolved_at: null,
      voice_escalated_at: null, breach_details: "47°F is above the 41°F limit.",
      sms_fanout: [{ contact_name: "Dana Reyes", to: "+15550100" }], dispatched_sms_text: "ALERT Kitchen walk-in: 47F." },
    { incident_id: "INC-000000", sensor_id: "PREP-1", state: "resolved", resolved_at: "2026-11-19T09:00:00Z" },
  ],
  site_wide_alerts: [],
};

function memoryStorage(data = new Map()) {
  return { data, getItem: (k) => (data.has(k) ? data.get(k) : null), setItem: (k, v) => { data.set(k, String(v)); },
    removeItem: (k) => { data.delete(k); } };
}

const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

// A browser page at `where`, signed in or not, with the console's API mocked.
function page({ where = "/today", signedIn = true, bridge = false } = {}) {
  const calls = [];
  const added = [];
  const local = memoryStorage();
  if (signedIn) local.setItem("cyberlogix.session", "session-token");
  const answer = (url, init) => {
    const method = (init && init.method) || "GET";
    calls.push({ url, method, auth: init && init.headers && init.headers.Authorization, body: init && init.body });
    if (url === "/api/console/overview") return json(200, OVERVIEW);
    if (url.startsWith("/api/disposition/")) {
      return json(200, { window_hours: 24, headline: "Under two hours.", detail: "1.2 hours above 41°.", band: "cool_it_down",
        measured: { hours_above: 1.2, peak_f: 47, still_warm: false }, not_a_ruling: "This is a measurement and a widely-taught rule of thumb, not a food safety decision." });
    }
    if (url.startsWith("/api/voice/acknowledge/")) return json(200, { status: "ACKNOWLEDGED", message: "Escalation ladder halted." });
    if (url.startsWith("/api/voice/resolve/")) return json(200, { status: "RESOLVED" });
    if (url === "/api/proof-reports" && method === "GET") return json(200, { locations: [{ site_id: "SITE-1", name: "Harbor Grill" }] });
    if (url === "/api/proof-reports") return json(201, { report_id: "PRF-000001", month_label: "November 2026", location: "Harbor Grill", verify_code: "AAAA-BBBB" });
    return json(404, { detail: "no" });
  };
  const fakeFetch = async (url, init) => answer(url, init);
  globalThis.fetch = fakeFetch;
  globalThis.window = {
    location: { pathname: where },
    localStorage: local,
    Pilot: { config: { facts: FACTS, screen: () => ({ name: "Test screen" }) } },
    PilotPanel: { screenText: () => "## Your fridges\nKitchen walk-in 47°" },
  };
  if (bridge) {
    globalThis.window.KryozynConsole = {
      signedIn: () => signedIn,
      api: async (p, init) => { const r = await fakeFetch(p, { ...init, headers: { Authorization: "Bearer session-token" } });
        const b = await r.json(); if (!r.ok) throw new Error(b.detail); return b; },
      tab: () => "Alerts",
      sector: () => ({ vertical: "restaurant", name: "Restaurants", kinds: [{ kind: "fridge", alarm: "over 41°F" }, { kind: "freezer", alarm: "over 10°F" }] }),
      addSensor: async (location, kind) => { added.push({ location, kind });
        return { added: location, sensor_id: "BAR-1A2B", alarm_above: kind === "freezer" ? 10 : 41, units_used: "4 of 5" }; },
      refresh: () => {},
    };
  }
  delete require.cache[app("pilot-kryozyn-pack.js")];
  const pack = require(app("pilot-kryozyn-pack.js"));
  return { pack, calls, added, tools: Object.fromEntries(pack.tools().map((t) => [t.name, t])) };
}

function engineWith(pack, { replies, confirmAnswers = [] }) {
  const store = Store.create({ prefix: "c", local: memoryStorage(), session: memoryStorage() });
  store.saveSettings({ provider: "anthropic", key: "test-key", model: "test-model", maxTokens: 0 });
  const sent = [];
  const asked = [];
  const providers = { ...Providers, chat: async (s, req) => { sent.push(req); return { raw: {}, toolCalls: [], stop: "done", ...replies.shift() }; } };
  const host = { confirm: async (label) => { asked.push(label); return confirmAnswers.length ? confirmAnswers.shift() : false; },
    plan: async () => "cancel" };
  const engine = Engine.create({ store, providers, host,
    config: { appName: "Kryozyn", knowledge: () => pack.knowledge, strengths: () => pack.strengths, tools: () => pack.tools(),
      kidView: () => false, screen: () => ({ name: "Simple view" }) } });
  return { engine, sent, asked };
}

const toolResult = (sent, id) => sent[sent.length - 1].messages.find((m) => m.role === "tool").results.find((r) => r.id === id).content;

// ---------------------------------------------------------------- the pack

test("the knowledge pack has the real facts, with the server's figures", () => {
  const { pack } = page();
  for (const fact of ["over 41°F", "over 10°F", "From $59 a month", "5 alert calls", "What you need", "does not sell sensors",
    "proof of monitoring report", "Simple view (/today)", "Advanced tab", "If the power or the internet goes off",
    "after 30 minutes", "within 60 seconds", "within 10 minutes", "14 days", "$149 a month per location", "not a ruling",
    "Your AI key for alert wording"]) {
    assert.ok(pack.knowledge.includes(fact), fact);
  }
  assert.ok(pack.strengths.length >= 8);
  for (const s of pack.strengths) assert.doesNotMatch(s, /competitor|rival|unlike|better than/i, s);
  delete globalThis.window;
});

test("the tools: five that read, four that change and ask first, all accepted by the engine", () => {
  const { pack } = page();
  const tools = pack.tools();
  assert.deepEqual(tools.filter((t) => t.kind === "read").map((t) => t.name),
    ["show_units_out_of_range", "show_open_alerts", "explain_alert", "is_the_food_ok", "explain_this_page"]);
  assert.deepEqual(tools.filter((t) => t.kind === "change").map((t) => t.name),
    ["acknowledge_alert", "mark_alert_fixed", "add_sensor", "make_proof_report"]);
  for (const t of tools) assert.ok(Engine.checkTool(t), t.name);
  delete globalThis.window;
});

test("no console tools on a public page or when signed out; adding a unit only on the console", () => {
  for (const where of ["/", "/pricing", "/help", "/for/restaurant", "/demo"]) {
    const { pack } = page({ where });
    assert.deepEqual(pack.tools().filter((t) => t.available()).map((t) => t.name), ["explain_this_page"], where);
  }
  const out = page({ where: "/today", signedIn: false });
  assert.deepEqual(out.pack.tools().filter((t) => t.available()).map((t) => t.name), ["explain_this_page"]);
  const today = page({ where: "/today" });
  assert.equal(today.tools.add_sensor.available(), false);
  assert.equal(today.tools.show_open_alerts.available(), true);
  const consolePage = page({ where: "/console", bridge: true });
  assert.equal(consolePage.tools.add_sensor.available(), true);
  delete globalThis.window;
});

// ---------------------------------------------------------------- reading

test("which units are warm: through the console's API with the person's own session, and nothing private", async () => {
  const { tools, calls } = page();
  const r = await tools.show_units_out_of_range.run({});
  assert.deepEqual(r.out_of_range_now.map((u) => u.unit), ["Kitchen walk-in"]);
  assert.deepEqual(r.heading_out_of_range.map((u) => u.unit), ["Bar freezer"]);
  assert.deepEqual(r.not_reporting.map((u) => u.unit), ["Prep fridge"]);
  assert.equal(calls[0].url, "/api/console/overview");
  assert.equal(calls[0].auth, "Bearer session-token");
  assert.doesNotMatch(JSON.stringify(r), /TEN-SECRET/);
  delete globalThis.window;
});

test("open alerts and what an alert means carry no person's name or number", async () => {
  const { tools } = page();
  const open = await tools.show_open_alerts.run({});
  assert.deepEqual(open.open_alerts.map((a) => a.alert_id), ["INC-000001"]);
  const meant = await tools.explain_alert.run({});
  assert.match(meant.meaning, /Nobody has said they're on it/);
  for (const text of [JSON.stringify(open), JSON.stringify(meant)]) {
    assert.doesNotMatch(text, /Dana|\+1555/);
  }
  delete globalThis.window;
});

test("is the food still OK: the careful rule of thumb, always with its not-a-ruling note", async () => {
  const { tools, calls } = page();
  const r = await tools.is_the_food_ok.run({});
  assert.equal(r.unit, "Kitchen walk-in");
  assert.match(r.not_a_ruling, /not a food safety decision/);
  assert.ok(calls.some((c) => c.url === "/api/disposition/WALKIN-1?hours=24"));
  assert.match(tools.is_the_food_ok.description, /never a food safety ruling/);
  delete globalThis.window;
});

// ---------------------------------------------------------------- confirm first

test("acknowledging waits for Allow: Cancel sends nothing, Allow posts through the console API", async () => {
  for (const [answer, posted] of [[false, 0], [true, 1]]) {
    const { pack, calls } = page();
    await pack.tools().find((t) => t.name === "show_open_alerts").run({}); // the card names the unit
    const { engine, asked, sent } = engineWith(pack, { confirmAnswers: [answer],
      replies: [{ toolCalls: [{ id: "a", name: "acknowledge_alert", args: { alert_id: "INC-000001" } }] }, { text: "ok" }] });
    await engine.send("I'm on it");
    assert.deepEqual(asked, ["Acknowledge the alert on “Kitchen walk-in” (you're on it; nobody else is called about it)"]);
    const posts = calls.filter((c) => c.method === "POST");
    assert.equal(posts.length, posted, String(answer));
    if (posted) {
      assert.equal(posts[0].url, "/api/voice/acknowledge/INC-000001");
      assert.equal(posts[0].auth, "Bearer session-token");
    } else {
      assert.match(toolResult(sent, "a"), /said no/);
    }
    delete globalThis.window;
  }
});

test("marking fixed and making a proof report also wait for Allow", async () => {
  const { pack, calls } = page();
  const { engine, asked } = engineWith(pack, { confirmAnswers: [false, false],
    replies: [{ toolCalls: [{ id: "f", name: "mark_alert_fixed", args: { alert_id: "INC-000001" } }] },
      { toolCalls: [{ id: "p", name: "make_proof_report", args: { month: "2026-10" } }] }, { text: "ok" }] });
  await engine.send("Close it and make the report");
  assert.equal(asked.length, 2);
  assert.match(asked[0], /^Mark the alert on .* as fixed/);
  assert.match(asked[1], /^Make a proof of monitoring report for 2026-10, for every location/);
  assert.equal(calls.filter((c) => c.method === "POST").length, 0);
  delete globalThis.window;
});

test("adding a sensor asks fridge or freezer, waits for Allow, and never hands the key to the AI", async () => {
  const { pack, added } = page({ where: "/console", bridge: true });
  const tool = pack.tools().find((t) => t.name === "add_sensor");
  assert.deepEqual(tool.parameters.properties.kind.enum, ["fridge", "freezer"]);
  assert.deepEqual(tool.parameters.required, ["location", "kind"]);
  assert.match(tool.description, /ask the person whether it is a fridge or a freezer/);
  const { engine, asked, sent } = engineWith(pack, { confirmAnswers: [true],
    replies: [{ toolCalls: [{ id: "s", name: "add_sensor", args: { location: "Bar freezer 2", kind: "freezer" } }] }, { text: "done" }] });
  await engine.send("Add a freezer for the bar");
  assert.deepEqual(asked, ["Add a freezer called “Bar freezer 2”; it alarms if it stays over 10°F"]);
  assert.deepEqual(added, [{ location: "Bar freezer 2", kind: "freezer" }]);
  assert.doesNotMatch(toolResult(sent, "s"), /ingest|clx_/);
  // Without a kind, the engine refuses before anything is asked or added.
  const again = page({ where: "/console", bridge: true });
  const second = engineWith(again.pack, { confirmAnswers: [true],
    replies: [{ toolCalls: [{ id: "s", name: "add_sensor", args: { location: "Bar" } }] }, { text: "Fridge or freezer?" }] });
  await second.engine.send("Add one for the bar");
  assert.deepEqual(second.asked, []);
  assert.deepEqual(again.added, []);
  delete globalThis.window;
});

// ---------------------------------------------------------------- never

test("never: plan changes, deleting, the on-call list, texts or calls are refused", async () => {
  const { pack, calls, tools } = page({ where: "/console", bridge: true });
  // No tool for any of them...
  for (const t of pack.tools()) {
    assert.doesNotMatch(t.name, /plan|delete|remove|contact|roster|call|sms|text|message|escalat|pay|subscri/, t.name);
  }
  // ...the engine would refuse one by its name anyway...
  for (const name of ["change_plan_upgrade", "delete_sensor", "remove_contact", "send_sms_to_team", "email_everyone", "make_payment"]) {
    assert.equal(Engine.checkTool({ name, kind: "change", describe: () => "", run: () => {} }), null, name);
  }
  // ...and the tools' own gate refuses every such address before a request is made.
  for (const [method, url] of [["POST", "/api/licenses/me/plan"], ["DELETE", "/api/contacts/CON-1"], ["PATCH", "/api/contacts/CON-1"],
    ["PUT", "/api/contacts/rotations"], ["POST", "/api/contacts/test-alert"], ["POST", "/api/voice/escalate/INC-000001"],
    ["DELETE", "/api/licenses/me/sensors/WALKIN-1"], ["POST", "/api/accounts/business/erase"], ["POST", "/api/contracts/cancel"],
    ["GET", "/api/contacts"], ["DELETE", "/api/proof-reports/PRF-1"], ["POST", "/api/proof-reports/PRF-1/revoke"]]) {
    assert.equal(pack.allowed(method, url), false, `${method} ${url}`);
  }
  // A model that asks for a tool that isn't there gets nothing run.
  const { engine, asked } = engineWith(pack, { confirmAnswers: [true],
    replies: [{ toolCalls: [{ id: "x", name: "change_plan", args: {} }, { id: "y", name: "send_text", args: {} }] }, { text: "I can't do that." }] });
  await engine.send("Upgrade my plan and text everyone");
  assert.deepEqual(asked, []);
  assert.equal(calls.length, 0);
  assert.ok(tools.acknowledge_alert);
  delete globalThis.window;
});

// 3.26.0 kept the robot off the logo by listing every header bar in this
// app's avoid list; core 1.4.0 fixes the cause (a phone tries its bottom
// corners first, a bar that stays put is busy, and a link it would cover
// is weighed). This runs the core's own choosePlace on a new business's
// phone screen with the avoid list as the config has it now, with no
// header bar in it: the robot stays at the bottom.
test("core 1.4.0: on a new business's phone screen the robot stays at the bottom, with no header bar in the avoid list", () => {
  const fs = require("node:fs");
  const M = require(core("pilot-mascot.js"));
  const config = fs.readFileSync(app("pilot-kryozyn.js"), "utf8");
  const list = config.slice(config.indexOf("avoid: ["), config.indexOf("],", config.indexOf("avoid: [")));
  const avoid = new Set(Array.from(list.matchAll(/"([^"]+)"/g), (m) => m[1]));
  // 3.38.0: the console's header is listed (the robot sat in it beside
  // °F at 375px with the alert bar showing); the other headers are not.
  for (const sel of [".top", ".demo-top"]) assert.ok(!avoid.has(sel), sel);
  assert.ok(avoid.has("#app > .nav"));
  const view = { width: 375, height: 812 };
  const size = { width: 56, height: 54 };
  const page = [
    { sel: "#first-day", box: { left: 30, top: 250, right: 345, bottom: 1400 } },
    { sel: ".checklist-acts", box: { left: 79, top: 690, right: 300, bottom: 726 } },
  ];
  // The logo and Sign in (links) at the top; the card's words stop short of
  // the side room, so the bottom corners have a few words at most.
  const links = [{ left: 16, top: 20, right: 42, bottom: 46, kind: "control" }, { left: 290, top: 14, right: 359, bottom: 52, kind: "control" }];
  const blocks = page.filter((p) => avoid.has(p.sel)).map((p) => p.box);
  const busy = (box) => links.some((w) => M.overlaps(box, w, 0));
  const cost = (box) => M.costOf(links.filter((w) => M.overlaps(box, w, 0)), box);
  for (const narrow of [true, undefined]) {
    const place = M.choosePlace({ corner: "br", view, size, gap: 12, blocks, hard: [], busy, cost, narrow,
      keep: { scale: 0.82, margin: 3 } });
    assert.equal(place.corner[0], "b", `robot went to ${place.corner}`);
  }
  // Even with every bottom corner busy, a phone never takes a top corner over the logo.
  const all = M.choosePlace({ corner: "br", view, size, gap: 12, blocks, hard: [], busy: () => true,
    cost: (box, c) => (c[0] === "t" ? 100 : 2000), narrow: true, keep: { scale: 0.82, margin: 3 } });
  assert.equal(all.corner[0], "b");
});

// ---------------------------------------------------------------- core 1.4.0: useful before a key

const fsx = require("node:fs");
const vmx = require("node:vm");
const Words = require(app("words.js"));
const CONFIG = fsx.readFileSync(app("pilot-kryozyn.js"), "utf8");
const PANEL = (() => { const sb = { window: {}, document: {}, URL }; vmx.runInNewContext(fsx.readFileSync(core("pilot-panel.js"), "utf8"), sb); return sb.window.PilotPanel; })();
const BASE = "https://kryozyn.example";
const DATA = { fromPrice: "59", starterUnits: "3", trialDays: "14", trialUnits: "5", trialCalls: "5", fridgeLimit: "41",
  freezerLimit: "10", offlineMinutes: "30", callAfterMinutes: "10", textWithinSeconds: "60", alertAfterFridge: "20",
  alertAfterFreezer: "30", alertAtOnceDegrees: "15" };

// A console overview as /api/console/overview gives it, with the server's
// `condition` on each unit. The people in it must never reach an answer.
const NOW = Date.parse("2026-11-20T10:20:00Z");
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

// The config on a page, with what that page's own bridge hands over.
// fetch is a trap: an answer that touched the network fails the test.
function mountAt(pathname, { data, signedIn = true, overview, did } = {}) {
  let given = null;
  const fetchTrap = () => { throw new Error("an answer called the network"); };
  const win = { Pilot: { mount: (c) => { given = c; } }, location: { pathname, href: BASE + pathname },
    localStorage: { getItem: (k) => (signedIn && k === "cyberlogix.session" ? "t" : null) }, CLXWords: Words, fetch: fetchTrap };
  if (pathname === "/console") {
    win.KryozynConsole = { signedIn: () => signedIn, tab: () => "Fridges", overview: () => (signedIn ? overview : null),
      // The console's own session, for "What Kryozyn did for you" only (3.33.0).
      api: async (url) => { if (url === "/api/console/did-for-you?period=week" && did) return did; throw new Error(`not mocked: ${url}`); } };
  }
  if (pathname === "/today") win.KryozynToday = { overview: () => overview, did: () => did || null };
  vmx.runInNewContext(CONFIG, { window: win, fetch: fetchTrap, XMLHttpRequest: fetchTrap, URL,
    document: { getElementById: () => ({ dataset: { ...NAMES, ...(data || DATA) } }), title: "Restaurants" } });
  return given;
}
const pills = (given, pathname) => PANEL.welcomePills(given.welcomePills, BASE + pathname);
// 3.33.0: "What does this alert mean?" is a suggestion shown while an alert
// is open, not a welcome pill.
const chipOf = (given, label) => given.chips(given.screen()).find((c) => c.label === label);
const meaningOf = (pathname, overview) => chipOf(mountAt(pathname, { overview }), "What does this alert mean?");
// Arrays made inside the vm are compared as plain data.
const J = (x) => JSON.parse(JSON.stringify(x));
const ask = (pill) => (typeof pill.answer === "function" ? pill.answer({ facts: {}, ready: false, label: pill.label }) : pill.answer);
const NO_PEOPLE = /Dana|Reyes|dana@|\+1555|\]\(\/evil/;

test("3.32.0: the visitor's pills: the price and the sensors answered from the real figures (with their pages linked), See it live a core link; the 3.26.0 click catcher is gone", () => {
  for (const pathname of ["/", "/pricing", "/help", "/help/sensors", "/for/restaurant", "/demo"]) {
    const p = pills(mountAt(pathname), pathname);
    assert.deepEqual(J(p.map((x) => x.label)), ["Will it work for my café?", "What does it cost?", "See it live", "What sensors do I need?", "Add my AI key"], pathname);
    const price = ask(p[1]);
    assert.ok(price.includes("**Starter $59 a month, up to 3 fridges or freezers**"), price);
    assert.ok(price.includes("**Growth $149 a month a location**") && price.includes("[See all prices](/pricing)"), price);
    assert.equal(p[2].link, `${BASE}/demo`);
    const sensors = ask(p[3]);
    assert.ok(sensors.startsWith("We don't sell sensors."), sensors);
    assert.ok(sensors.includes("[Which sensors work, brand by brand](/help/sensors)"), sensors);
    assert.equal(p[4].action, "settings");
    assert.equal(p[4].builtin, true);
  }
  assert.ok(!CONFIG.includes("LINK_PILLS"));
  assert.ok(!CONFIG.includes("stopImmediatePropagation"));
  assert.ok(!CONFIG.includes('closest(".pilot-pill")'));
  assert.equal(mountAt("/").answerMore, "Want more? Add your AI key to ask anything.");
});

test("1.4.0: 'Will it work for my café?' is a short answer with the real figures and links, no key needed", () => {
  const text = ask(pills(mountAt("/"), "/")[0]);
  for (const bit of ["41°F", "10°F", "20 minutes", "60 seconds", "$59 a month", "up to 3 fridges", "14 days, no card",
    "[See it live](/demo)", "[start a free trial](/signup)", "[See prices](/pricing)", "[which sensors work](/help/sensors)"]) {
    assert.ok(text.includes(bit), bit);
  }
  assert.ok(text.split("\n").length <= 8, "short");
  // Figures from the server's tag, not written into the config.
  assert.ok(ask(pills(mountAt("/", { data: { ...DATA, fromPrice: "65", fridgeLimit: "40" } }), "/")[0]).includes("$65 a month"));
});

test("1.4.0: 'Which fridges need me?' lists the units out of range or quiet from the page's own data, worst first, with no names of people", () => {
  for (const pathname of ["/console", "/today"]) {
    const p = pills(mountAt(pathname, { overview: overviewWith() }), pathname);
    // 3.36.0: a sensor has reported, so no "How do I connect a sensor?".
    assert.deepEqual(J(p.map((x) => x.label)), ["Which fridges need me?", "Is the food still OK?",
      "Who gets the texts?", "Do you phone us?", "Add my AI key"], pathname);
    const text = ask(p[0]);
    assert.match(text, /These 2 need you, worst first:\n- \*\*Kitchen walk-in\*\*/);
    assert.match(text, /- \*\*Kitchen walk-in\*\* \(47.0°F\): Too warm for /);
    assert.match(text, /- \*\*Prep fridge x\(\/evil\)\*\*: No signal|- \*\*Prep fridge x\(\/evil\)\*\*: We have not heard/);
    // 3.32.0: a fine unit is not in the list, but its temperature is under it.
    assert.ok(!/- \*\*Bar freezer/.test(text), "a fine unit is not listed");
    assert.ok(text.includes("The rest are fine: Bar freezer 2.0°F."), text);
    assert.ok(text.indexOf("Kitchen walk-in") < text.indexOf("Prep fridge"), "worst first");
    assert.match(text, /Nobody has answered an alert yet: press \*\*I'm on it\*\*/);
    assert.doesNotMatch(text, /\]\(\/evil\)/, "a unit's name can't add a link");
    assert.doesNotMatch(text, /Dana|Reyes|dana@|\+1555/);
  }
  // All fine: says so, with the count, in one line (3.41.0).
  assert.equal(ask(pills(mountAt("/console", { overview: overviewWith({ quiet: true }) }), "/console")[0]),
    "Nothing needs you right now: all 2 are within their limits.");
  // A unit still waiting for its sensor: the wizard.
  assert.match(ask(pills(mountAt("/console", { overview: overviewWith({ waiting: true }) }), "/console")[0]),
    /\*\*Dessert fridge\*\* is waiting for a first reading\. \[Connect a sensor\]\(\/console#connect\)/);
  // No units yet.
  assert.match(ask(pills(mountAt("/console", { overview: { sensors: [], incidents: [] } }), "/console")[0]),
    /no fridges or freezers added yet\. \[Connect your first sensor\]\(\/console#connect\)/);
});

test("1.4.0: 'What does this alert mean?' explains the open alert from its own record", () => {
  const open = ask(meaningOf("/console", overviewWith()));
  assert.match(open, /^\*\*Kitchen walk-in\*\* is too warm: 47.0°F, above its 41°F limit\./);
  assert.match(open, /It went out of range at .+ and has been out for .+; worst so far 48\.5°F\./);
  assert.match(open, /It stayed out longer than its 20-minute wait, so we alerted\./);
  // A reading far past the limit alerts at once: it never claims the wait passed.
  const fast = overviewWith();
  fast.incidents[0].opened_at = fast.incidents[0].out_since;
  fast.incidents[0].temperature_display = 57;
  assert.match(ask(meaningOf("/console", fast)),
    /It went far enough past its limit to alert at once, without its 20-minute wait\./);
  // Opened early but only 6°F over (3.41.0): never "far enough to alert
  // at once", and never that the wait passed.
  const early = overviewWith();
  early.incidents[0].opened_at = early.incidents[0].out_since;
  const said = ask(meaningOf("/console", early));
  assert.doesNotMatch(said, /alert at once|stayed out longer than its/);
  assert.match(open, /Nobody has answered yet\. Press \*\*I'm on it\*\* at the top of the page/);
  assert.match(open, /Check the door is shut/);
  assert.match(open, /\*\*Is the food still good\?\*\* button/);
  assert.doesNotMatch(open, NO_PEOPLE);
  // Someone has it: never their name.
  const ack = ask(meaningOf("/today", overviewWith({ ack: true })));
  assert.match(ack, /Someone on your team is on it\./);
  assert.doesNotMatch(ack, NO_PEOPLE);
  const fixed = ask(meaningOf("/today", overviewWith({ ack: true, fixed: true })));
  assert.match(fixed, /Someone on your team said it is fixed\. It closes by itself once it is back in range\./);
  // On /today the buttons are on the alert at the top of the page (3.38.0:
  // its card has no "Needs you now" heading under the alert's headline).
  assert.match(ask(meaningOf("/today", overviewWith())), /\*\*I'm on it\*\* on the alert at the top of the page/);
  // No alert open (3.33.0): no such suggestion, but typed it says so, and the last one in a line.
  assert.equal(meaningOf("/console", overviewWith({ none: true })), undefined);
  const none = typedAnswer("/console", "What does this alert mean?", { overview: overviewWith({ none: true }) });
  assert.match(none, /^No alert is open right now\. The last one: \*\*Prep fridge x\(\/evil\)\*\* was out of range for 30 minutes and came back on its own\. It is closed\./);
  assert.doesNotMatch(none, NO_PEOPLE);
});

test("1.4.0: 'Is the food still OK?' gives what was measured and the rule of thumb, always with its not-a-ruling note", () => {
  const text = ask(pills(mountAt("/console", { overview: overviewWith() }), "/console")[1]);
  assert.match(text, /\*\*Kitchen walk-in\*\* has been out of range for .+, at worst 48\.5°F, and it is not back yet\./);
  assert.match(text, /under 2 hours above the limit, cool it back down; 2 to 4 hours, use it straight away/);
  assert.match(text, /That is guidance, not a ruling: .+ your written food safety plan and local code decide\./);
  // Signed out: the rule and the note, and where to sign in; never a guess about their food.
  const out = ask(pills(mountAt("/console", { signedIn: false }), "/console")[1]);
  assert.match(out, /not a ruling/);
  assert.match(out, /\[sign in\]\(\/console\)/);
});

test("1.4.0: signed out, the console's answers say where to look instead of guessing; 'How do I connect a sensor?' opens the wizard", () => {
  const given = mountAt("/console", { signedIn: false });
  // The console's sign-in keeps the console's five (the page is the person's own).
  const p = pills(given, "/console");
  assert.match(ask(p[0]), /Sign in to see your fridges: \[sign in\]\(\/console\)/);
  // 3.32.0: an answer with the link, so a typed sensor question gets the right one too.
  assert.match(ask(p[2]), /\[Open Connect your sensor\]\(\/console#connect\)/);
  // Its suggestions need no key either: how to sign in, the reset page, the trial.
  const chips = PANEL.cleanChips(given.chips(), BASE + "/console");
  assert.match(ask(chips[0]), /email and password you signed up with, on \[the console\]\(\/console\)/);
  assert.equal(chips[1].link, `${BASE}/reset`);
  assert.equal(chips[2].link, `${BASE}/signup`);
  // The console follows "#connect" to "Connect your sensor", once.
  const js = fsx.readFileSync(app("console.js"), "utf8");
  const follow = js.slice(js.indexOf("function followConnectLink"), js.indexOf("// A link followed while the console is already open"));
  assert.ok(follow.includes('location.hash !== "#connect"'));
  assert.ok(follow.includes("history.replaceState(null, \"\", location.pathname + location.search);"));
  assert.ok(follow.includes('openConnect("");'));
  assert.ok(js.includes("  followConnectLink();\n  followPacketLink();\n  followInspectorLink().catch"), "and while the console is open");
  // The pages hand over what they loaded, and nothing else is fetched for it.
  assert.ok(js.includes("overview: () => (state.token ? state.data : null),"));
  const simple = fsx.readFileSync(app("simple.js"), "utf8");
  assert.ok(simple.includes("window.KryozynToday = Object.freeze({ overview: () => lastData,"));
});

test("1.4.0: page suggestions that are facts are answered at once; open questions stay AI prompts; every answer is local", () => {
  const kinds = (pathname, opts) => J(PANEL.cleanChips(mountAt(pathname, opts).chips(), BASE + pathname)
    .map((c) => (c.link ? "link" : c.answer !== undefined ? "answer" : "ai")));
  assert.deepEqual(kinds("/"), ["answer", "answer", "answer"]);
  assert.deepEqual(kinds("/pricing"), ["answer", "answer", "answer"]);
  assert.deepEqual(kinds("/help"), ["answer", "answer", "answer"]);
  assert.deepEqual(kinds("/help/sensors"), ["ai", "answer", "answer"]);
  assert.deepEqual(kinds("/for/restaurant"), ["ai", "ai", "answer"]);
  assert.deepEqual(kinds("/demo"), ["answer", "answer", "link"]);
  // "Log for the inspector" goes straight to the log once signed in (3.30.0).
  // 3.32.0: "What Kryozyn did for you" in place of the proof report, which needed a key.
  // 3.33.0: with an alert open, what it means and "It's fixed now" first; with none, the
  // week's summary (quoted, an answer now) and the power.
  assert.deepEqual(kinds("/console", { overview: overviewWith() }), ["answer", "answer", "link"]);
  assert.deepEqual(kinds("/console", { overview: overviewWith({ none: true }) }), ["link", "answer", "answer"]);
  const texts = {};
  for (const pathname of ["/", "/pricing", "/help", "/help/sensors", "/for/restaurant", "/demo"]) {
    for (const c of mountAt(pathname).chips()) if (c.answer) texts[c.label] = ask(c);
  }
  assert.match(texts["Will a door left open wake us?"], /^No\. A door opened for a minute doesn't alert anybody/);
  assert.match(texts["Will a door left open wake us?"], /20 minutes for a food fridge, 30 for a freezer/);
  assert.match(texts["Wi-Fi or power goes off?"], /after 30 minutes with nothing from a sensor everyone on call is texted/);
  assert.match(texts["Do you phone at night?"], /^Yes, on plans with calls\. If nobody answers the alert text within 10 minutes, Kryozyn phones the people on call/);
  assert.match(texts["What's in the trial?"], /14 days for up to 5 sensors, needs no card, and includes 5 alert calls/);
  assert.match(texts["Set up step by step"], /^1\. Buy one sensor/);
  for (const [label, text] of Object.entries(texts)) {
    assert.ok(text.length > 40 && text.length < 1200, label);
    // Links only to this site's own pages.
    for (const m of text.matchAll(/\]\(([^)]+)\)/g)) assert.match(m[1], /^\/[a-z]/, `${label}: ${m[1]}`);
  }
});

test("3.28.0: 'It's fixed now' points at the real button, and never closes anything itself", () => {
  const fixedChip = (pathname, opts) => J(mountAt(pathname, opts).chips()).find((c) => c.label === "It's fixed now");
  for (const pathname of ["/console", "/today"]) {
    const given = mountAt(pathname, { overview: overviewWith() });
    const chip = given.chips().find((c) => c.label === "It's fixed now");
    assert.equal(chip.prompt, undefined, "not an AI prompt any more");
    const text = ask(chip);
    assert.match(text, /^Press \*\*It's fixed\*\* on \*\*Kitchen walk-in\*\*/);
    assert.match(text, pathname === "/today" ? /on the alert at the top of the page/ : /top of the page/);
    assert.match(text, /was the food kept or thrown away/);
    assert.doesNotMatch(text, NO_PEOPLE);
  }
  // 3.33.0: with no alert open it isn't offered at all.
  assert.equal(mountAt("/today", { overview: overviewWith({ none: true }) }).chips()
    .find((c) => c.label === "It's fixed now"), undefined);
  assert.equal(fixedChip("/console", { overview: overviewWith() }).prompt, undefined);
});

test("3.30.0: 'Log for the inspector' links straight to the log once signed in, and a visitor gets Sign in", () => {
  const chip = (pathname, opts) => PANEL.cleanChips(mountAt(pathname, opts).chips(), BASE + pathname)
    .find((c) => /og for the inspector/.test(c.label));
  // From /today: the full console, opened on the last week's log.
  assert.equal(chip("/today", { overview: overviewWith() }).link, `${BASE}/console?view=full#inspector-log?open=1`);
  // On the console itself only the # changes, so nothing reloads.
  assert.equal(chip("/console", { overview: overviewWith() }).link, `${BASE}/console#inspector-log?open=1`);
  // A visitor still gets the way in.
  assert.match(ask(mountAt("/help").chips().find((c) => c.label === "A log for the inspector")), /\[Sign in\]\(\/console\)/);
});

test("3.28.0: 'Which plan for a café?' answers with Starter first, from the server's figures", () => {
  const chip = mountAt("/pricing").chips().find((c) => c.label === "Which plan for a café?");
  const text = ask(chip);
  assert.match(text, /^\*\*One café or shop with up to 3 fridges or freezers: Starter, \$59 a month\.\*\*/);
  assert.match(text, /Growth, \$149 a month a location/);
  assert.ok(ask(mountAt("/pricing", { data: { ...DATA, fromPrice: "65", restaurantPrice: "160" } }).chips()
    .find((c) => c.label === "Which plan for a café?")).includes("$65 a month"));
});

test("3.28.0: 'What does this alert mean?' says 'we have phoned' only when a call really went out", () => {
  const meaning = (extra) => {
    const o = overviewWith();
    Object.assign(o.incidents[0], extra);
    return ask(meaningOf("/console", o));
  };
  assert.match(meaning({ voice_escalated_at: "2026-11-20T10:25:00Z", phoned: true }), /Nobody has answered yet, and we have phoned\./);
  const off = meaning({ voice_escalated_at: "2026-11-20T10:25:00Z", phoned: false, calls_off: true });
  assert.doesNotMatch(off, /we have phoned/);
  assert.match(off, /We would have phoned the list now, but calls are off on this server/);
  const failed = meaning({ voice_escalated_at: "2026-11-20T10:25:00Z", phoned: false, calls_off: false });
  assert.match(failed, /the call did not go through/);
  assert.doesNotMatch(meaning({}), /phoned/);
});

test("3.28.0: the robot keeps off /today's fridge rows and temperatures and the demo cards", () => {
  const avoid = J(mountAt("/today", { overview: overviewWith() }).avoid);
  // 3.42.0: on /today the alert's own words and buttons, not its whole
  // cards, so the robot's handle has an edge to peek in at on a phone.
  for (const sel of [".thing-temp", ".thing-name", ".demo-unit-temp", ".demo-unit-top", ".need-what", ".need-when", ".need-acts", "#verdict > *"]) {
    assert.ok(avoid.includes(sel), sel);
  }
  // 3.48.0: the robot sat over the alert's card border at 320px, so the
  // cards are listed whole again (".need", ".verdict"): it steps aside to
  // its handle, which peeks in once the page scrolls past them.
  for (const sel of ["#needs", "#verdict"]) assert.ok(!avoid.includes(sel), sel);
  for (const sel of [".need", ".verdict"]) assert.ok(avoid.includes(sel), sel);
  // The console keeps its whole cards listed.
  const consoleAvoid = J(mountAt("/console", { overview: overviewWith() }).avoid);
  for (const sel of ["#needs", ".need", "#verdict", "#needs-wrap"]) assert.ok(consoleAvoid.includes(sel), sel);
});

// ---------------------------------------------------------------- core 1.4.1 (3.29.0)

test("1.4.1: after one of this app's own answers the welcome's pills come back underneath, without the one just asked", () => {
  const row = (pathname, asked, keyPill) => {
    const given = mountAt(pathname, { overview: overviewWith() });
    const list = PANEL.ownPills(given.welcomePills, BASE + pathname);
    const msgs = [{ role: "user", text: asked }, { role: "assistant", text: "…", local: true }];
    return J(PANEL.againPills(msgs, list, keyPill)).map((p) => p.label);
  };
  // The console and /today: Which fridges need me? leaves the other three (the key pill
  // waits while the "Want more?" line right above offers the key). 3.36.0: the
  // welcome of the situation (a sensor reports, an alert is live).
  for (const pathname of ["/console", "/today"]) {
    assert.deepEqual(row(pathname, "Which fridges need me?"), ["Is the food still OK?", "Who gets the texts?", "Do you phone us?"], pathname);
    // Under a later answer (no "Want more?" there: once per chat), the key pill comes back.
    assert.deepEqual(row(pathname, "Is the food still OK?", true),
      ["Which fridges need me?", "Who gets the texts?", "Do you phone us?", "Add my AI key"], pathname);
  }
  // A visitor: Will it work for my café? leaves the three links.
  for (const pathname of ["/", "/pricing", "/help/sensors", "/demo"]) {
    assert.deepEqual(row(pathname, "Will it work for my café?"), ["What does it cost?", "See it live", "What sensors do I need?"], pathname);
  }
});

test("1.4.1: the console's own answers never reach the AI provider once a key is added; the stand-in takes their place", async () => {
  const given = mountAt("/console", { overview: overviewWith() });
  const text = ask(chipOf(given, "What does this alert mean?"));
  assert.ok(text.includes("Kitchen walk-in"), text);
  // Shown with no key and kept in the chat, then a key is added and the next question is asked.
  const store = Store.create({ prefix: "c141", local: memoryStorage(), session: memoryStorage() });
  store.saveChat([{ role: "user", text: "What does this alert mean?" }, { role: "assistant", text, local: true },
    { role: "note", kind: "more", text: given.answerMore }]);
  store.saveSettings({ provider: "anthropic", key: "test-key", model: "test-model", maxTokens: 0 });
  const sent = [];
  const providers = { ...Providers, chat: async (st, req) => { sent.push(req); return { raw: {}, toolCalls: [], stop: "done", text: "Sure." }; } };
  const engine = Engine.create({ store, providers, host: { confirm: async () => false, plan: async () => "cancel" },
    config: { appName: "Kryozyn", tools: () => [], kidView: () => false, screen: () => ({ name: "Console" }) } });
  await engine.send("And what should I check first?");
  assert.equal(sent.length, 1);
  const wire = JSON.stringify(sent[0].messages);
  assert.ok(!wire.includes("Kitchen walk-in") && !wire.includes("47"), wire);
  assert.ok(wire.includes(Engine.LOCAL_STANDIN));
  assert.ok(wire.includes("What does this alert mean?") && wire.includes("And what should I check first?"));
  // Still on screen, unchanged.
  assert.equal(store.loadChat().find((m) => m.local).text, text);
});

test("1.4.1: the config gives the one-line key note, leaves hideWhenCrowded at its default, keeps the temperatures and status labels in avoid, and leaves the search box and tabs to the core", () => {
  for (const pathname of ["/", "/console", "/today"]) {
    const given = mountAt(pathname, { overview: overviewWith() });
    assert.equal(given.keyNoteShort, "The account holder adds the AI helper key.");
    assert.ok(given.keyNote.length > given.keyNoteShort.length);
    assert.equal("hideWhenCrowded" in given, false, "the core's default: hide rather than cover on a phone");
    const avoid = J(given.avoid);
    for (const sel of [".thing-temp", ".thing-word", ".sensor-top", ".demo-unit-temp", ".demo-word", ".badge", "#needs-bar"]) {
      assert.ok(avoid.includes(sel), sel);
    }
    // The console's search box and tabs are left to the core (below).
    assert.ok(!avoid.includes(".finder") && !avoid.includes(".f-tab"));
  }
  assert.ok(!CONFIG.includes("hideWhenCrowded:"));
});

// At 320px with an open alert, the pinned "Needs you now" bar fills the top
// and the console's search box crosses the bottom (measured in Chromium at
// y=500: bar 0,0-320,124, search box 30,562-290,663). Core 1.4.0 tucked the
// robot over the search box's end; core 1.4.1 with this app's avoid list,
// which no longer names the search box or tabs, hides it there instead.
test("1.4.1: the 320px console with an open alert: the robot hides rather than tuck over the search box, with no .finder in avoid", () => {
  const M = require(core("pilot-mascot.js"));
  const avoid = J(mountAt("/console", { overview: overviewWith() }).avoid);
  const view = { width: 320, height: 640 };
  const size = { width: 56, height: 54 };
  const keep = { scale: 0.82, margin: 3 };
  const bar = { left: 0, top: 0, right: 320, bottom: 124 };
  const finder = { left: 30, top: 562, right: 290, bottom: 663, kind: "control" };
  // Only what the config lists is a block; the search box is the core's own find (a box: a control).
  const blocks = avoid.includes("#needs-bar") ? [bar] : [];
  assert.equal(blocks.length, 1);
  const found = [{ ...bar, kind: "pinned" }, finder];
  const under = (box) => found.filter((w) => M.overlaps(box, w, 0));
  const o = { corner: "bl", view, size, gap: 12, keep, blocks, hard: [], narrow: true,
    busy: (box) => under(box).length > 0, cost: (box) => M.costOf(under(box), box) };
  const place = M.choosePlace({ ...o, away: true });
  assert.equal(place.hide, true, JSON.stringify(place));
  assert.equal(place.corner[0], "b", "hidden, it keeps a bottom corner");
});

// ---------------------------------------------------------------- core 1.4.2 (3.31.0)

// What the window compares a typed question with, with no key (core 1.4.2's
// typedHere): the welcome's pills and this page's suggestions.
const typedItems = (given, pathname) => PANEL.ownPills(given.welcomePills, BASE + pathname)
  .concat(PANEL.cleanChips(given.chips(given.screen()), BASE + pathname));
const typed = (pathname, words, opts) => {
  const given = mountAt(pathname, { overview: overviewWith(), ...opts });
  const hit = PANEL.matchTyped(words, typedItems(given, pathname));
  return hit ? hit.label : null;
};

test("1.4.2: with no key, a typed question finds this app's own answer on the console, /today and the public pages", () => {
  for (const pathname of ["/console", "/today"]) {
    for (const [words, want] of [["Is my walk-in fridge OK?", "Which fridges need me?"], ["why is my freezer warm", "Which fridges need me?"],
      ["What does the alert mean?", "What does this alert mean?"], ["Is the food safe?", "Is the food still OK?"],
      ["Should I throw the food away?", "Is the food still OK?"],
      ["Where is the inspector log?", "Log for the inspector"], ["How do I close this alert?", "It's fixed now"], ["fridge", "Which fridges need me?"]]) {
      assert.equal(typed(pathname, words), want, `${pathname}: ${words}`);
    }
    // 3.39.0: adding one more points to Add a fridge or freezer (it was the
    // connect answer, for the last unit added).
    assert.match(typedAnswer(pathname, "How do I add a new fridge?"), /^Press \*\*Add a fridge or freezer\*\* in the console/, pathname);
  }
  // Signed out on the console: its own sign-in suggestions.
  assert.equal(typed("/console", "How do I sign in?", { signedIn: false }), "How do I sign in?");
  assert.equal(typed("/console", "I forgot my password", { signedIn: false }), "I forgot my password");
  // A visitor.
  for (const pathname of ["/", "/pricing", "/help", "/help/sensors", "/for/restaurant", "/demo"]) {
    for (const [words, want] of [["Will it work for my restaurant?", "Will it work for my café?"], ["Is it good for a coffee shop?", "Will it work for my café?"],
      ["How much does it cost?", "What does it cost?"], ["How much is it?", "What does it cost?"], ["Can I see a demo?", "See it live"],
      ["What sensor should I buy?", "What sensors do I need?"]]) {
      assert.equal(typed(pathname, words), want, `${pathname}: ${words}`);
    }
  }
  // Each page's own facts.
  assert.equal(typed("/", "What if the wifi goes down?"), "Wi-Fi or power goes off?");
  assert.equal(typed("/", "Will opening the door set off the alarm?"), "Will a door left open wake us?");
  assert.equal(typed("/", "Do you call at night?"), "Do you phone at night?");
  assert.equal(typed("/pricing", "Which plan for my cafe?"), "Which plan for a café?");
  assert.equal(typed("/pricing", "Do I need a card for the trial?"), "What's in the trial?");
  assert.equal(typed("/help", "My fridge is too warm, what do I do?"), "A fridge is warm: what now?");
  assert.equal(typed("/help/sensors", "How do I set up a sensor?"), "Set up step by step");
  assert.equal(typed("/demo", "What am I seeing?"), "What am I seeing?");
});

test("1.4.2: anything else typed with no key still goes to key settings: no guess, and \"does this\" never picks the alert's answer", () => {
  const never = ["Write me a poem about fridges", "What's the weather like?", "Tell me a joke", "ok", "Is it ok?", "Who made you?",
    "What can you do?", "How do I install a fridge sensor with my wifi router?", "Explain this page", "Add my AI key", "", "   ",
    // Core 1.4.2 counts "does" and "this" (as "doe" and "thi"); both are in "What does this alert mean?".
    "Does this work for a bakery?", "Does this work with my sensor?", "What does this button do?", "What does this page do?", "this"];
  for (const pathname of ["/console", "/today", "/", "/pricing", "/help", "/help/sensors", "/for/restaurant", "/demo"]) {
    for (const words of never) {
      const got = typed(pathname, words);
      if (pathname === "/" || pathname === "/pricing" || pathname === "/help" || pathname === "/help/sensors"
        || pathname === "/for/restaurant" || pathname === "/demo") {
        // A visitor asking if it works for a bakery gets the café answer: that one is right.
        if (words === "Does this work for a bakery?") { assert.equal(got, "Will it work for my café?", pathname); continue; }
        if (words === "Does this work with my sensor?") { assert.equal(got, "What sensors do I need?", pathname); continue; }
      }
      // 3.33.0: on the person's own pages too, the sensors answer (3.36.0: through
      // whichever item carries its words, the connect pill being gone once a sensor reports).
      if (words === "Does this work with my sensor?") { assert.match(typedAnswer(pathname, words), /^Most likely, yes\./, pathname); continue; }
      assert.equal(got, null, `${pathname}: ${words}`);
    }
  }
  // Every answer or link this app gives with no key carries its own words, and none is a prompt or a built-in.
  for (const [pathname, signedIn] of [["/console", true], ["/console", false], ["/today", true], ["/", false], ["/pricing", false],
    ["/help", false], ["/help/sensors", false], ["/for", false], ["/for/restaurant", false], ["/demo", false]]) {
    const given = mountAt(pathname, { overview: overviewWith(), signedIn });
    for (const item of typedItems(given, pathname)) {
      const plain = Boolean(item.link || item.answer !== undefined);
      assert.equal(Boolean(item.match && item.match.length), plain, `${pathname}: ${item.label}`);
    }
  }
});

test("1.4.2: on the console and /today the suggestion after the page's own is this app's summary, with no key and nothing sent; the public pages keep the core's (key only)", () => {
  for (const pathname of ["/console", "/today"]) {
    const given = mountAt(pathname, { overview: overviewWith() });
    const chip = PANEL.screenChip(given.screenChip, false, BASE + pathname);
    assert.equal(chip.label, "Sum up my fridges");
    assert.equal(typeof chip.answer, "function");
    assert.equal(chip.prompt, undefined, "never sent to the AI");
    // With a key too, the same (the core's "Summarise this" would send the screen).
    assert.equal(PANEL.screenChip(given.screenChip, true, BASE + pathname).label, "Sum up my fridges");
    const text = ask(chip);
    assert.ok(text.startsWith("**3 fridges and freezers:** 1 fine, 2 need you."), text);
    assert.ok(text.includes("1 alert is open, and nobody has answered it."), text);
    assert.ok(text.includes("Ask **Which fridges need me?** for each one."), text);
    assert.doesNotMatch(text, NO_PEOPLE);
    // Someone on it, and a quiet day.
    const ack = ask(PANEL.screenChip(mountAt(pathname, { overview: overviewWith({ ack: true }) }).screenChip, false, BASE + pathname));
    assert.ok(ack.includes("1 alert is open, and someone is on it."), ack);
    assert.doesNotMatch(ack, NO_PEOPLE);
    const quiet = ask(PANEL.screenChip(mountAt(pathname, { overview: overviewWith({ quiet: true }) }).screenChip, false, BASE + pathname));
    assert.equal(quiet, "**2 fridges and freezers:** 2 fine.\n\nNo alert is open.\n\nNothing needs you right now.");
    // Not loaded yet, or signed out: where to look instead.
    const out = ask(PANEL.screenChip(mountAt(pathname, { signedIn: false }).screenChip, false, BASE + pathname));
    assert.match(out, /sign in/i);
  }
  for (const pathname of ["/", "/pricing", "/help", "/demo"]) {
    const given = mountAt(pathname);
    assert.equal(given.screenChip, undefined);
    assert.equal(PANEL.screenChip(given.screenChip, false, BASE + pathname), null, "no suggestion that only asks for a key");
    assert.equal(PANEL.screenChip(given.screenChip, true, BASE + pathname).label, "Summarise this");
  }
});

test("1.4.2: the config leaves the handle and typed matching on and sets no core stopgap", () => {
  for (const pathname of ["/", "/console", "/today"]) {
    const given = mountAt(pathname, { overview: overviewWith() });
    // Not the logo: on /today with an alert at 320px the handle's only free spot on the first screen is beside it.
    for (const sel of [".brand", ".brand-mark", ".brand-name"]) assert.ok(!J(given.avoid).includes(sel), sel);
    assert.equal("handle" in given, false, "the handle at the screen's edge stays on (the core's default)");
    assert.equal("matchTyped" in given, false, "typed questions are matched (the core's default)");
    assert.equal("hideWhenCrowded" in given, false);
  }
  assert.ok(!CONFIG.includes("--pilot-keep-d"));
});

// ---------------------------------------------------------------- 3.32.0: built-in answers on every page

const typedAnswer = (pathname, words, opts) => {
  const given = mountAt(pathname, { overview: overviewWith(), ...opts });
  const hit = PANEL.matchTyped(words, typedItems(given, pathname));
  if (!hit) return null;
  return hit.link ? `LINK ${hit.link}` : String(typeof hit.answer === "function" ? hit.answer({ facts: {}, ready: false, label: words }) : hit.answer);
};
const EVERY = ["/console", "/today", "/", "/pricing", "/help", "/help/sensors", "/for/restaurant", "/demo"];

test("3.32.0: the price, the sensors and the café plan are answered on every page, from the real figures, with no key", () => {
  for (const pathname of EVERY) {
    const price = typedAnswer(pathname, "How much does it cost?");
    assert.ok(price && price.includes("Starter $59 a month, up to 3 fridges or freezers"), `${pathname}: ${price}`);
    assert.ok(typedAnswer(pathname, "how much is starter").includes("Starter $59 a month"), pathname);
    const sensors = typedAnswer(pathname, "Do you sell sensors?");
    assert.ok(sensors && sensors.startsWith("We don't sell sensors."), `${pathname}: ${sensors}`);
    assert.ok(typedAnswer(pathname, "What sensor should I buy?").startsWith("We don't sell sensors."), pathname);
    const plan = typedAnswer(pathname, "Which plan for my café?");
    assert.ok(plan && plan.includes("Starter, $59 a month"), `${pathname}: ${plan}`);
  }
  // The figures are the server's, not written into the config.
  const given = mountAt("/console", { data: { ...DATA, fromPrice: "65", starterUnits: "4" }, overview: overviewWith() });
  const hit = PANEL.matchTyped("How much does it cost?", typedItems(given, "/console"));
  assert.ok(hit.answer({ label: "How much does it cost?" }).includes("Starter $65 a month, up to 4 fridges or freezers"));
});

test("3.32.0: 'is my fridge OK' gives temperatures, the unit asked about first, and says which kind isn't there", () => {
  const ok = { temperature_unit: "F", incidents: [], site_wide_alerts: [], sensors: [
    { sensor_id: "W-1", location_name: "Walk-in fridge", unit_kind: "fridge", last_temperature_display: 37.9, temperature_unit: "F", condition: { state: "ok" } },
    { sensor_id: "P-1", location_name: "Prep fridge", unit_kind: "fridge", last_temperature_display: 38.4, temperature_unit: "F", condition: { state: "ok" } }] };
  for (const pathname of ["/console", "/today"]) {
    const walk = typedAnswer(pathname, "Is my walk-in fridge OK?", { overview: ok });
    assert.ok(walk.startsWith("**Walk-in fridge** 37.9°F, fine."), walk);
    // The rest in one line (3.41.0), not listed.
    assert.ok(walk.includes("Nothing needs you right now: the other one is within its limits too."), walk);
    const freezer = typedAnswer(pathname, "How is the freezer?", { overview: ok });
    assert.ok(freezer.startsWith("You haven't added a freezer. [Connect one](/console#connect)"), freezer);
    // Pressed, with nothing to do: one line (3.41.0), not every unit.
    const pressed = ask(pills(mountAt(pathname, { overview: ok }), pathname)[0]);
    assert.equal(pressed, "Nothing needs you right now: all 2 are within their limits.");
    assert.ok(!pressed.includes("haven't added"), pressed);
  }
});

test("3.32.0: a typed question gets the closest answer, whichever pill the core matched; the misses still miss", () => {
  // Matched to "It's fixed now" (it carries the words), answered by the closest: calls, power.
  assert.match(typedAnswer("/console", "Do you call at night?"), /^Yes, on plans with calls/);
  assert.match(typedAnswer("/today", "What if the wifi goes down?"), /^Sensors send their readings over your internet/);
  // On the person's own pages a warm fridge is theirs, not the visitor's explainer.
  assert.match(typedAnswer("/console", "My fridge is too warm, what do I do?"), /need you|within their limits/);
  assert.match(typedAnswer("/help", "My fridge is too warm, what do I do?"), /^When a fridge stays out of range/);
  for (const pathname of EVERY) {
    for (const words of ["Write me a poem about fridges", "What's the weather like?", "What does this button do?", "Tell me a joke"]) {
      assert.equal(typedAnswer(pathname, words), null, `${pathname}: ${words}`);
    }
  }
});

test("3.32.0: the food question's line says when it went out, in the reader's clock", () => {
  const ov = overviewWith({ quiet: true });
  ov.incidents = [{ incident_id: "INC-3", sensor_id: "WALKIN-1", state: "resolved", resolved_at: "2026-11-20T10:00:00Z",
    food_question: { word: "food", at_risk: false, words: "Cold again after 2 minutes out", out_since: "2026-11-20T09:58:00Z", ask_on_today: true } }];
  const text = ask(pills(mountAt("/today", { overview: ov }), "/today")[0]);
  assert.ok(text.includes(`Cold again after 2 minutes out (since ${Words.clock("2026-11-20T09:58:00Z")})`), text);
});

// ---------------------------------------------------------------- core 1.4.3 (3.32.1)

const PAGES_143 = [["/console", true], ["/console", false], ["/today", true], ["/", false], ["/pricing", false], ["/help", false],
  ["/help/sensors", false], ["/for", false], ["/for/restaurant", false], ["/demo", false]];
const answerOf = (item, label) => (item.link ? `LINK ${item.link}`
  : String(typeof item.answer === "function" ? item.answer({ facts: {}, ready: false, label }) : item.answer));

test("1.4.3: every pill's and suggestion's own words, typed, get that item and the answer it gives when pressed", () => {
  let checked = 0;
  for (const [pathname, signedIn] of PAGES_143) {
    const given = mountAt(pathname, { overview: overviewWith(), signedIn });
    const items = typedItems(given, pathname);
    for (const item of items.filter((x) => x.link || x.answer !== undefined)) {
      const pressed = answerOf(item, item.label);
      for (const words of [item.label, item.label.toLowerCase().replace(/[?’'!.:]/g, ""), ` ${item.label.toUpperCase()} `]) {
        const hit = PANEL.matchTyped(words, items);
        assert.ok(hit && PANEL.sameItem(hit, item), `${pathname}: "${words}" -> ${hit && hit.label}`);
        // The routed answer treats its own label typed as a press (3.32.0 routed only an exact match).
        assert.equal(answerOf(hit, words), pressed, `${pathname}: "${words}"`);
        checked += 1;
      }
    }
  }
  assert.ok(checked >= 90, checked);
  // Accents aside, for this app's own answer too.
  const given = mountAt("/", {});
  const cafe = PANEL.ownPills(given.welcomePills, `${BASE}/`).find((p) => p.label === "Will it work for my café?");
  assert.equal(answerOf(cafe, "will it work for my cafe"), answerOf(cafe, cafe.label));
});

test("1.4.3: the \"does/this\" workaround is gone; \"does\" and \"this\" alone never pick an answer, the labels still do", () => {
  assert.doesNotMatch(CONFIG, /"doe thi"|\bdoe thi\b/);
  const match = CONFIG.slice(CONFIG.indexOf("const MATCH = {"), CONFIG.indexOf("const TOPICS = ["));
  assert.doesNotMatch(match, /"does"|"this"/);
  for (const pathname of ["/console", "/today"]) {
    for (const words of ["What does this button do?", "How does this work?", "What is this?", "Does it?"]) {
      assert.equal(typed(pathname, words), null, `${pathname}: ${words}`);
    }
    // 3.33.0: "work" and "sensor" are two words of the sensors answer.
    assert.match(typedAnswer(pathname, "Does this work with my sensor?"), /^Most likely, yes\./);
    assert.equal(typed(pathname, "What does this alert mean?"), "What does this alert mean?");
    assert.equal(typed(pathname, "what does the alert mean"), "What does this alert mean?");
    assert.equal(typed(pathname, "Is my walk-in fridge OK?"), "Which fridges need me?");
  }
  for (const pathname of ["/", "/pricing", "/help", "/demo"]) {
    assert.equal(typed(pathname, "How much does it cost?"), "What does it cost?", pathname);
    assert.ok(typedAnswer(pathname, "How much does it cost?").includes("Starter $59 a month"), pathname);
  }
});

test("1.4.3: with no key, a question nothing fits gets the core's note in the chat with this page's own answers under it, never a prompt", () => {
  for (const [pathname, signedIn] of PAGES_143) {
    const given = mountAt(pathname, { overview: overviewWith(), signedIn });
    // 3.37.0: this app's own note, for the question that missed; with no
    // question being sent, nothing, so the core's own words.
    assert.equal(given.noKeyReply, "", "no question, no note of this app's own");
    const pillsHere = PANEL.ownPills(given.welcomePills, BASE + pathname);
    const chipsHere = PANEL.cleanChips(given.chips(given.screen()), BASE + pathname);
    const row = Array.from(PANEL.noKeyItems(pillsHere, chipsHere, true));
    assert.equal(row[row.length - 1].label, "Add my AI key", pathname);
    assert.ok(row.length >= 3 && row.length <= PANEL.AGAIN_MOST + 1, `${pathname}: ${row.length}`);
    for (const item of row.slice(0, -1)) assert.ok(item.link || item.answer !== undefined, `${pathname}: ${item.label}`);
    assert.equal(new Set(row.map((x) => x.label)).size, row.length, `${pathname}: each once`);
    assert.equal(PANEL.noKeyText(given.noKeyReply, true, row.length > 1),
      "I need an AI key to answer that one. Here's what I can help with right now:");
    assert.equal(PANEL.matchTyped("Write me a poem about fridges", typedItems(given, pathname)), null, pathname);
  }
  // On the console, signed in: the live suggestions first, then the welcome's answers.
  const given = mountAt("/console", { overview: overviewWith() });
  const row = J(PANEL.noKeyItems(PANEL.ownPills(given.welcomePills, `${BASE}/console`), PANEL.cleanChips(given.chips(given.screen()), `${BASE}/console`), true));
  assert.deepEqual(row.map((x) => x.label), ["What does this alert mean?", "It's fixed now", "Log for the inspector",
    "Which fridges need me?", "Is the food still OK?", "Who gets the texts?", "Add my AI key"]);
});

test("3.32.1: the unit asked about, when it needs you, ends its line with one full stop", () => {
  const ov = overviewWith();
  ov.sensors[0].condition = { state: "alert", too: "warm", out_since: "2026-11-20T09:55:00Z" };
  for (const pathname of ["/console", "/today"]) {
    const text = typedAnswer(pathname, "Is my kitchen walk-in OK?", { overview: ov });
    assert.ok(text.startsWith("**Kitchen walk-in** (47.0°F): "), text);
    assert.doesNotMatch(text, /\.\.(\s|$)/, text);
    assert.match(text.split("\n")[0], /[.!?]$/, text);
  }
});

// ---------------------------------------------------------------- 3.33.0 (round 11)

const ROUND11 = [
  ["Does this work with my sensor?", /^Most likely, yes\. Kryozyn works with any wireless sensor that can send its readings to a web address/],
  ["Does it work with Monnit?", /^Yes, \*\*Monnit\*\* works: .+\[The Monnit guide\]\(\/help\/sensors#monnit\)/],
  ["does it work with sensorpush", /^Yes, \*\*SensorPush\*\* works/],
  ["how do I add my chef to get texts", /\*\*Who gets alerts\*\* in the console \(the \*\*Team\*\* tab\): .*name and .*mobile number/],
  ["What if the power goes out?", /^Sensors send their readings over your internet\. If the power or the Wi-Fi goes off/],
  ["what happens if the wifi goes down", /^Sensors send their readings over your internet/],
  ["How much for a pharmacy?", /^\*\*Pharmacies: \$199 a month per pharmacy\*\*, for up to 10 fridges and freezers there; each one past that is \$15 a month\./],
  ["pharmacy price", /^\*\*Pharmacies: \$199 a month per pharmacy\*\*/],
  ["How do I cancel my subscription?", /^In the console: \*\*Money\*\* tab, \*\*Pause or cancel\*\*, then \*\*Cancel my plan\*\*\./],
  ["cancel subscription", /^In the console: \*\*Money\*\* tab/],
  ["Is my data safe?", /^Yes\. What we keep: .+\n- Nothing is sold or used to train anything\.[\s\S]+\[Read the privacy statement\]\(\/legal#privacy\)$/],
];

test("3.33.0: sensors, the team, the power, a pharmacy's price, cancelling and the data: answered with no key on every page, an alert open or not", () => {
  for (const pathname of EVERY) {
    const states = pathname === "/console" || pathname === "/today"
      ? [overviewWith(), overviewWith({ none: true }), overviewWith({ quiet: true })] : [overviewWith()];
    for (const overview of states) {
      for (const [words, want] of ROUND11) {
        const got = typedAnswer(pathname, words, { overview });
        assert.match(got || "(no answer)", want, `${pathname} (${overview.incidents.length} alerts): ${words}`);
        assert.doesNotMatch(got, NO_PEOPLE);
      }
    }
  }
  // Signed out on the console too.
  for (const [words, want] of ROUND11) assert.match(typedAnswer("/console", words, { signedIn: false }) || "", want, words);
  // A visitor adding the chef: the way in. Signed in: the console's Team card, opened by its link.
  // A visitor (3.49.0: signed in on a public page, nobody is pitched the trial).
  assert.match(typedAnswer("/", "how do I add my chef to get texts", { signedIn: false }), /\[Start a free trial\]\(\/signup\)$/);
  assert.doesNotMatch(typedAnswer("/", "how do I add my chef to get texts"), /Start a free trial/);
  assert.match(typedAnswer("/today", "how do I add my chef to get texts"), /\[Add someone\]\(\/console\?view=full#team\)$/);
  assert.match(typedAnswer("/console", "how do I add my chef to get texts"), /\[Add someone\]\(\/console#team\)$/);
  // Cancelling quotes the rule checkout shows (main.pilot_facts "cancel-rule"); its fallback is the same words.
  assert.ok(typedAnswer("/pricing", "How do I cancel?", { data: { ...DATA, cancelRule: "Cancel any time. RULE." } }).includes("Cancel any time. RULE."));
  assert.ok(CONFIG.includes("What you have already paid is not refunded, in part or in full."));
  // The figures are the server's.
  assert.ok(typedAnswer("/", "How much for a pharmacy?", { data: { ...DATA, pharmacyPrice: "210" } }).startsWith("**Pharmacies: $210 a month"));
  // The misses still miss, the "does/this" ones included.
  for (const pathname of EVERY) {
    for (const words of ["How does this work?", "Write me a poem about fridges", "What does this button do?", "Tell me a joke", "Does it?"]) {
      assert.equal(typedAnswer(pathname, words), null, `${pathname}: ${words}`);
    }
  }
});

test("3.33.0: signed out, 'Is my walk-in fridge OK?' says to sign in, with the link, on every page", () => {
  for (const pathname of EVERY) {
    const got = typedAnswer(pathname, "Is my walk-in fridge OK?", { signedIn: false, overview: null });
    assert.match(got || "(no answer)", /^Sign in to see your fridges: \[sign in\]\(\/console\)/, pathname);
  }
});

test("3.33.0: 'What Kryozyn did for you', pressed or typed, quotes the week's summary line, an alert open or not", async () => {
  const did = { period: "week", label: "This week", figures: { readings: 1, alerts: 2 },
    lines: ["Checked 1 reading from 1 fridge or freezer, 100% in range.", "2 alerts, 1 answered in 4 minutes.", "Every sensor is reporting."] };
  for (const pathname of ["/today", "/console"]) {
    for (const overview of [overviewWith({ none: true }), overviewWith()]) {
      const got = await Promise.resolve((() => {
        const given = mountAt(pathname, { overview, did });
        const hit = PANEL.matchTyped("What Kryozyn did for you", typedItems(given, pathname));
        return hit.answer({ facts: {}, ready: false, label: "What Kryozyn did for you" });
      })());
      assert.ok(got.startsWith("**This week: 1 reading checked, 2 alerts.**"), `${pathname}: ${got}`);
      assert.ok(got.includes("- 2 alerts, 1 answered in 4 minutes."), got);
      // A link Pilot draws (a bare "#did" was printed as words).
      assert.ok(got.endsWith("[Open What Kryozyn did for you](/today#did)"), got);
    }
    // Pressed, with no alert open, the same.
    const chip = chipOf(mountAt(pathname, { overview: overviewWith({ none: true }), did }), "What Kryozyn did for you");
    assert.ok((await ask(chip)).startsWith("**This week: 1 reading checked, 2 alerts.**"));
  }
  // Nothing loaded yet: where it is.
  assert.match(await ask(chipOf(mountAt("/today", { overview: overviewWith({ none: true }) }), "What Kryozyn did for you")),
    /^\*\*What Kryozyn did for you\*\* shows this week or this month/);
});

test("3.33.0: 'It's fixed now' and 'What does this alert mean?' are offered only while an alert is open", () => {
  for (const pathname of ["/console", "/today"]) {
    const calm = mountAt(pathname, { overview: overviewWith({ none: true }) });
    const labels = J(typedItems(calm, pathname).map((x) => x.label));
    assert.ok(!labels.includes("It's fixed now") && !labels.includes("What does this alert mean?"), `${pathname}: ${labels}`);
    assert.deepEqual(J(calm.chips(calm.screen()).map((c) => c.label)), ["Log for the inspector", "What Kryozyn did for you", "Wi-Fi or power goes off?"]);
    const live = mountAt(pathname, { overview: overviewWith() });
    assert.deepEqual(J(live.chips(live.screen()).map((c) => c.label)), ["What does this alert mean?", "It's fixed now", "Log for the inspector"]);
    // Not loaded yet counts as none open.
    const loading = mountAt(pathname, { overview: null });
    assert.ok(!J(loading.chips(loading.screen()).map((c) => c.label)).includes("It's fixed now"));
  }
  // The console follows "#team" to Who gets alerts, once.
  const js = fsx.readFileSync(app("console.js"), "utf8");
  const follow = js.slice(js.indexOf("function followTeamLink"), js.indexOf("// A link followed while the console is already open"));
  assert.ok(follow.includes('location.hash !== "#team"') && follow.includes('goTo("oncall");'));
});

test("3.33.0: the robot keeps off the opened summary's list on /today", () => {
  const avoid = J(mountAt("/today", { overview: overviewWith() }).avoid);
  for (const sel of ["#did-lines", "#did-sample-lines", ".did-tabs"]) assert.ok(avoid.includes(sel), sel);
});

// ---------------------------------------------------------------- 3.35.0

// A day after food was thrown away: the alert closed, the answer
// recorded, /today's headline saying to make the pack.
function lossOverview({ note = "Two trays of chicken" } = {}) {
  const data = overviewWith({ quiet: true });
  data.incidents = [{ incident_id: "INC-000009", sensor_id: "WALKIN-1", state: "resolved", opened_at: "2026-11-20T08:00:00Z",
    out_since: "2026-11-20T07:50:00Z", out_until: "2026-11-20T09:10:00Z", resolved_at: "2026-11-20T09:10:00Z", peak_display: 58,
    product_disposition: "discarded", food_answered_at: "2026-11-20T09:12:00Z", food_answered_by_name: "Dana Reyes", food_auto: false }];
  data.recent_loss = { incident_id: "INC-000009", unit: "Kitchen walk-in", at: "2026-11-20T09:12:00Z", by_name: "Dana", note };
  data.texted_first_names = ["Dana", "Sam"];
  return data;
}

test("3.35.0: 'How do I make the insurance pack?' and 'How do I sign up?' are answered with no key", () => {
  for (const pathname of ["/", "/pricing", "/help", "/help/sensors", "/demo"]) {
    // A visitor: signed out (3.49.0: a public page now knows the session).
    const pack = typedAnswer(pathname, "How do I make the insurance pack?", { signedIn: false });
    assert.match(pack || "(none)", /\[See a sample pack\]\(\/sample-insurance-pack\)/, pathname);
    const signup = typedAnswer(pathname, "How do I sign up?", { signedIn: false });
    assert.match(signup || "(none)", /^Press \[Start a free trial\]\(\/signup\): your business name/, pathname);
    assert.match(signup, /14 days for up to 5 sensors/);
  }
  // Signed in, a day after a loss: straight to that alert's pack.
  for (const pathname of ["/today", "/console"]) {
    const got = typedAnswer(pathname, "How do I make the insurance pack?", { overview: lossOverview() });
    assert.match(got || "(none)", /^For the food thrown away from \*\*Kitchen walk-in\*\*: \[Make the insurance pack\]\(\/console[^)]*#packet=INC-000009\)/, pathname);
    assert.doesNotMatch(got, /Add a line saying what went/);
    const bare = typedAnswer(pathname, "How do I make the insurance pack?", { overview: lossOverview({ note: null }) });
    assert.match(bare, /Add a line saying what went in the bin first/);
    // With no loss: where the button is.
    assert.match(typedAnswer(pathname, "How do I make the insurance pack?", { overview: overviewWith({ none: true }) }) || "",
      /open \*\*Insurance packs\*\* on the \*\*Proof\*\* tab/);
  }
  assert.match(typedAnswer("/today", "How do I sign up?", { overview: overviewWith() }) || "", /^You are already signed in\./);
});

test("3.35.0: while the loss headline shows, the welcome offers the pack first", async () => {
  for (const pathname of ["/today", "/console"]) {
    // 3.36.0: the welcome's first pill, not a suggestion under it.
    const given = mountAt(pathname, { overview: lossOverview() });
    const labels = J(pills(given, pathname).map((c) => c.label));
    assert.equal(labels[0], "Make the insurance pack", `${pathname}: ${labels}`);
    assert.match(await ask(pills(given, pathname)[0]), /#packet=INC-000009\)/);
    assert.ok(!J(given.chips(given.screen()).map((c) => c.label)).includes("Make the insurance pack"), "said once");
    // An alert open outranks it; nothing lost, no pack pill.
    const live = mountAt(pathname, { overview: { ...lossOverview(), incidents: overviewWith().incidents } });
    assert.equal(J(live.chips(live.screen()).map((c) => c.label))[0], "What does this alert mean?");
    assert.ok(!J(pills(live, pathname).map((c) => c.label)).includes("Make the insurance pack"));
    const calm = mountAt(pathname, { overview: overviewWith({ none: true }) });
    assert.ok(!J(pills(calm, pathname).map((c) => c.label)).includes("Make the insurance pack"));
  }
});

test("3.35.0: 'Is the food safe to eat?' respects a recorded 'Thrown away'", () => {
  for (const pathname of ["/today", "/console"]) {
    const got = typedAnswer(pathname, "Is the food safe to eat?", { overview: lossOverview() });
    assert.match(got || "(none)", /You recorded it as thrown away at (?:[A-Z][a-z]{2} \d{1,2}, |[A-Z][a-z]{2} )?\d{1,2}:\d\d [AP]M, so there is nothing left to decide about that food\./, pathname);
    assert.doesNotMatch(got, /rule of thumb/, "no rule of thumb over food already in the bin");
    assert.match(got, /#packet=INC-000009\)/);
    assert.doesNotMatch(got, NO_PEOPLE);
  }
});

test("3.35.0: 'Who gets the texts?' names the people on the list, first names only, when signed in", () => {
  for (const pathname of ["/today", "/console"]) {
    const got = typedAnswer(pathname, "Who gets the texts?", { overview: lossOverview() });
    assert.match(got || "(none)", /^Right now an alert text goes to \*\*Dana and Sam\*\*\./, pathname);
    assert.doesNotMatch(got, /Reyes|\+1555|@/);
  }
  // A visitor: no names.
  assert.doesNotMatch(typedAnswer("/", "Who gets the texts?") || "", /Right now/);
});

test("3.35.0: 'What did Kryozyn do for me?' finds the summary, an alert open or not", () => {
  for (const pathname of ["/today", "/console"]) {
    for (const overview of [overviewWith({ none: true }), overviewWith(), lossOverview()]) {
      const given = mountAt(pathname, { overview });
      const hit = PANEL.matchTyped("What did Kryozyn do for me?", typedItems(given, pathname));
      assert.ok(hit, `${pathname} (${overview.incidents.length}): no item`);
      const got = hit.answer({ facts: {}, ready: false, label: "What did Kryozyn do for me?" });
      assert.match(String(got && got.then ? "async" : got), /async|What Kryozyn did for you/, pathname);
    }
  }
});

test("3.35.0: every item's words still fit the core's 20", () => {
  for (const pathname of EVERY.concat(["/sample-insurance-pack"])) {
    for (const overview of [overviewWith(), overviewWith({ none: true }), lossOverview()]) {
      const given = mountAt(pathname, { overview });
      for (const item of [...given.welcomePills, ...given.chips(given.screen())]) {
        assert.ok(!item.match || item.match.length <= 20, `${pathname} ${item.label}: ${item.match && item.match.length}`);
      }
    }
  }
});

// ---------------------------------------------------------------- 3.36.0

// A business whose overview says what the welcome should follow.
function situationOverview({ reported = true, food = "kept", loss = false, texts = "landed" } = {}) {
  const data = overviewWith({ quiet: true });
  if (!reported) data.sensors = [{ sensor_id: "NEW-1", location_name: "Walk-in fridge", last_temperature_display: null, condition: { state: "waiting_first" } }];
  const closed = { incident_id: "INC-000020", sensor_id: "WALKIN-1", state: "resolved", opened_at: "2026-11-20T08:20:00Z",
    out_since: "2026-11-20T08:00:00Z", resolved_at: "2026-11-20T09:00:00Z", peak_display: 52 };
  if (food === "kept") Object.assign(closed, { product_disposition: "kept", food_answered_at: "2026-11-20T09:02:00Z" });
  if (food === "waiting") closed.food_question = { word: "food", at_risk: true, words: "Food at risk: check it", out_since: closed.out_since, ask_on_today: true, note: "" };
  if (texts === "off") Object.assign(closed, { texts_off: true, sms_fanout: [{ contact_name: "Dana Reyes", to: "+15550100", delivered: false, status: "not_configured" }] });
  if (texts === "failed") Object.assign(closed, { alert_texts_failed: true, sms_fanout: [{ contact_name: "Dana Reyes", to: "+15550100", delivered: false, status: "failed" },
    { contact_name: "Sam Lee", to: "+15550101", delivered: false, status: "failed" }] });
  if (texts === "landed") Object.assign(closed, { texts_landed: true, sms_fanout: [{ contact_name: "Dana Reyes", to: "+15550100", delivered: true },
    { contact_name: "Sam Lee", to: "+15550101", delivered: true }] });
  data.incidents = food === "none" ? [] : [closed];
  if (loss) return lossOverview();
  return data;
}
const labelsOf = (pathname, overview) => J(pills(mountAt(pathname, { overview }), pathname).map((p) => p.label));

test("3.36.0: the welcome follows the situation: the pack first after a loss, no connect pill once a sensor reports, no food pill once answered", () => {
  for (const pathname of ["/today", "/console"]) {
    // After food was thrown away: the pack first; the food answered and a sensor reporting, so neither of those.
    const loss = labelsOf(pathname, lossOverview());
    assert.equal(loss[0], "Make the insurance pack", `${pathname}: ${loss}`);
    assert.ok(!loss.includes("Is the food still OK?") && !loss.includes("How do I connect a sensor?"), `${pathname}: ${loss}`);
    // A new business, its sensor not heard from yet: how to connect it, and nothing about food.
    const fresh = labelsOf(pathname, situationOverview({ reported: false, food: "none" }));
    assert.ok(fresh.includes("How do I connect a sensor?"), `${pathname}: ${fresh}`);
    assert.ok(!fresh.includes("Is the food still OK?"), `${pathname}: ${fresh}`);
    // The food answered: no food pill. Still to answer: the food pill.
    assert.ok(!labelsOf(pathname, situationOverview({ food: "kept" })).includes("Is the food still OK?"));
    assert.ok(labelsOf(pathname, situationOverview({ food: "waiting" })).includes("Is the food still OK?"));
    // An alert live: the food pill, whatever else.
    assert.ok(labelsOf(pathname, overviewWith()).includes("Is the food still OK?"));
    // Before the page has loaded: the four, as before.
    assert.deepEqual(labelsOf(pathname, null), ["Which fridges need me?", "Is the food still OK?", "How do I connect a sensor?",
      "Who gets the texts?", "Add my AI key"]);
    // Always five at most, the key last, each once.
    for (const ov of [lossOverview(), situationOverview(), situationOverview({ reported: false, food: "none" }), overviewWith()]) {
      const l = labelsOf(pathname, ov);
      assert.ok(l.length <= 5 && l[l.length - 1] === "Add my AI key" && new Set(l).size === l.length, `${pathname}: ${l}`);
    }
  }
  // The visitor's welcome is unchanged.
  assert.deepEqual(labelsOf("/", null), ["Will it work for my café?", "What does it cost?", "See it live", "What sensors do I need?", "Add my AI key"]);
});

test("3.36.0: signed out, the insurer, setting up, the food and Canada are answered with no key", () => {
  for (const pathname of ["/", "/pricing", "/help", "/help/sensors", "/for/restaurant", "/demo", "/sample-insurance-pack"]) {
    const insurer = typedAnswer(pathname, "What does my insurer get?", { signedIn: false, overview: null });
    assert.match(insurer || "(none)", /^Your insurer gets an \*\*insurance pack\*\*: the readings around the alert, who was texted and when/, pathname);
    assert.match(insurer, /\[See a sample pack\]\(\/sample-insurance-pack\)/);
    const easy = typedAnswer(pathname, "Is it hard to set up?", { signedIn: false, overview: null });
    assert.match(easy || "(none)", /^Not hard, and no coding\./, pathname);
    assert.match(easy, /\[Step-by-step guides\]\(\/help\/sensors\)/);
    const food = typedAnswer(pathname, "Is the food safe to eat?", { signedIn: false, overview: null });
    assert.match(food || "(none)", /^The widely taught rule of thumb: under 2 hours above the limit/, pathname);
    assert.match(food, /That is guidance, not a ruling/);
    const canada = typedAnswer(pathname, "Does it work in Canada?", { signedIn: false, overview: null });
    assert.match(canada || "(none)", /^Yes\. Kryozyn can show every reading in Celsius/, pathname);
    assert.match(canada, /over 41°F \(5°C\) unless you set your own with \*\*Change limit\*\*/);
    // 3.37.0: in plain words, no text provider's name for a visitor.
    assert.match(canada, /reach any mobile number written with its country code: a Canadian number \(\+1\)/);
    assert.doesNotMatch(canada, /Twilio/);
    assert.match(canada, /Prices are in US dollars/);
  }
  // On the person's own pages too.
  for (const pathname of ["/today", "/console"]) {
    assert.match(typedAnswer(pathname, "Does it work in Canada?") || "", /Celsius/, pathname);
    assert.match(typedAnswer(pathname, "Is it hard to set up?") || "", /^Not hard, and no coding\./, pathname);
  }
  // The limit is the server's.
  assert.match(typedAnswer("/", "Does it work in Canada?", { data: { ...DATA, fridgeLimit: "40" } }), /over 40°F \(4°C\)/);
  // The misses still miss.
  for (const words of ["Write me a poem about fridges", "Tell me a joke", "How does this work?"]) assert.equal(typedAnswer("/", words), null, words);
});

test("3.36.0: signed in, what was thrown away, why nobody got a text, and the pack's address, from the page's own record", () => {
  for (const pathname of ["/today", "/console"]) {
    // The note, quoted.
    const thrown = typedAnswer(pathname, "What was thrown away?", { overview: lossOverview() });
    assert.match(thrown || "(none)", /^Recorded for \*\*Kitchen walk-in\*\* at .+: \u201cTwo trays of chicken\u201d/, pathname);
    assert.match(thrown, /#packet=INC-000009\)/);
    const bare = typedAnswer(pathname, "What was thrown away?", { overview: lossOverview({ note: null }) });
    assert.match(bare, /nobody has written down what went yet/);
    assert.match(typedAnswer(pathname, "What was thrown away?", { overview: situationOverview() }), /^Nothing has been recorded as thrown away/);
    // Texts off: written, not delivered; never the people.
    const off = typedAnswer(pathname, "why did nobody get a text", { overview: situationOverview({ texts: "off" }) });
    assert.match(off || "(none)", /^The alert for \*\*Kitchen walk-in\*\* at .+ was written but not delivered: texts are off on this server, so nobody was texted\./, pathname);
    assert.doesNotMatch(off, /Dana|Sam|Reyes|\+1555|Right now an alert text goes to/);
    const failed = typedAnswer(pathname, "Why didn't I get a text?", { overview: situationOverview({ texts: "failed" }) });
    assert.match(failed || "(none)", /went to 2 people and failed: none went through\./, pathname);
    assert.doesNotMatch(failed, /Dana|Sam|Reyes|\+1555/);
    const landed = typedAnswer(pathname, "nobody got the alert text", { overview: situationOverview({ texts: "landed" }) });
    assert.match(landed || "(none)", /was texted to 2 people, and the phone network took both\./, pathname);
    assert.match(landed, /\*\*Send a test alert\*\*/);
    // The address: where the box is, with a link that opens it.
    for (const overview of [overviewWith(), situationOverview(), lossOverview()]) {
      const addr = typedAnswer(pathname, "How do I add my address to the pack?", { overview });
      assert.match(addr || "(none)", /type it in \*\*Site address\*\* and press \*\*Save\*\*/, pathname);
      assert.match(addr, /\[Add the address\]\([^)]*#site-address\)/);
    }
  }
  // The console follows "#site-address" to the box.
  const js = fsx.readFileSync(app("console.js"), "utf8");
  assert.ok(js.includes('location.hash !== "#site-address"') && js.includes('goTo("address")'));
});

test("3.36.0: every item's words fit the core's 20 in every situation", () => {
  const states = [overviewWith(), overviewWith({ none: true }), overviewWith({ ack: true, fixed: true }), lossOverview(), situationOverview(),
    situationOverview({ reported: false, food: "none" }), situationOverview({ food: "waiting" }), null];
  for (const pathname of EVERY.concat(["/sample-insurance-pack", "/for"])) {
    for (const overview of states) {
      for (const signedIn of [true, false]) {
        const given = mountAt(pathname, { overview, signedIn });
        for (const item of [...given.welcomePills, ...given.chips(given.screen())]) {
          assert.ok(!item.match || item.match.length <= 20, `${pathname} ${item.label}: ${item.match && item.match.length}`);
        }
      }
    }
  }
});

// ---------------------------------------------------------------- 3.37.0: what a typed question is after, and every miss

// The config on a page with a real chat box: the core's submit is the
// chat box's own form, which this app listens to (capture), then the core
// matches the question against the items as they are at that moment.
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
    ...(opts.data || {}) } }), title: "Restaurants",
    addEventListener: (type, fn, capture) => { if (type === "submit" && capture) listener = fn; },
    querySelector: (q) => (q === ".pilot-input" ? box : null) };
  vmx.runInNewContext(CONFIG, { window: win, fetch: fetchTrap, XMLHttpRequest: fetchTrap, URL, setTimeout, document: doc,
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
      return { label: hit.label, text: String(out) };
    }
    return { label: null, note: PANEL.noKeyText(given.noKeyReply, true, true) };
  };
  return { given, send, tick: () => new Promise((r) => setTimeout(r, 0)) };
}

test("3.37.0: a price with a number is worked out from the plan figures, on every page", async () => {
  for (const pathname of EVERY) {
    const chat = chatAt(pathname);
    const two = chat.send("how much for 2 fridges?");
    assert.ok(two.label, `${pathname}: answered with no key`);
    assert.match(two.text, /^\*\*2 fridges: Starter, \$59 a month\.\*\* It covers one café or shop with up to 3 fridges or freezers/, pathname);
    await chat.tick();
    const five = chat.send("What would 5 fridges cost?");
    assert.match(five.text || "", /^\*\*5 fridges: Growth, \$149 a month\*\* \(Starter covers up to 3\)\./, `${pathname}: ${five.text}`);
    await chat.tick();
    const fourteen = chat.send("price for 14 units");
    assert.match(fourteen.text || "", /^\*\*14 fridges or freezers: Growth, \$209 a month\*\*/, `${pathname}: ${fourteen.text}`);
    assert.match(fourteen.text, /each one past that is \$15 a month: 4 more is \$60/);
    await chat.tick();
    const chain = chat.send("How much for 6 restaurants?");
    assert.match(chain.text || "", /^\*\*6 locations: Growth, \$894 a month\*\*/, `${pathname}: ${chain.text}`);
    assert.match(chain.text, /From 5 locations, 10% comes off/);
    await chat.tick();
    const pharmacy = chat.send("how much for 2 pharmacies");
    assert.match(pharmacy.text || "", /^\*\*2 pharmacies: \$398 a month\*\*, \$199 a pharmacy\./, `${pathname}: ${pharmacy.text}`);
    await chat.tick();
  }
});

test("3.37.0: the night, 3am and a call get the calls answer; the Wi-Fi dropping the power answer; metal and walk-ins the sensors", async () => {
  for (const pathname of EVERY) {
    const chat = chatAt(pathname);
    for (const words of ["What happens at 3am?", "Will you call me at night?", "do you ring people overnight", "If nobody answers at 2 am do you phone?"]) {
      const got = chat.send(words);
      // 3.47.0: "Yes" only to a yes-or-no question; "What happens at
      // 3am?" gets the same answer without it.
      assert.match(got.text || "(missed)", /^What happens/.test(words) ? /^If nobody answers the alert text within 10 minutes/ : /^Yes, on plans with calls/, `${pathname}: ${words}`);
      await chat.tick();
    }
    for (const words of ["What if the wifi drops?", "our internet keeps dropping", "What happens when the sensor is offline?", "power cut last night", "My fridge says no signal"]) {
      const got = chat.send(words);
      assert.match(got.text || "(missed)", /^Sensors send their readings over your internet/, `${pathname}: ${words}`);
      await chat.tick();
    }
    for (const words of ["Will a sensor work in a metal walk-in?", "Does the signal get through a walk-in freezer's walls?", "steel box, will it reach the wifi?"]) {
      const got = chat.send(words);
      assert.match(got.text || "(missed)", /^A walk-in's metal walls and door can block a wireless signal/, `${pathname}: ${words}`);
      assert.match(got.text, /The sensors that work:\n- One that sends each reading to a web address/);
      await chat.tick();
    }
    // A door left open at night is the door's answer, not the calls.
    assert.match(chat.send("Will a door left open wake us at night?").text || "", /^No\. A door opened for a minute/, pathname);
    await chat.tick();
  }
});

test("3.37.0: every miss gets a note naming the question and the two closest answers first; a second miss is never silent", async () => {
  for (const [pathname, signedIn] of PAGES_143) {
    const chat = chatAt(pathname, { signedIn });
    const first = chat.send("Write me a poem about fridges");
    assert.equal(first.label, null, pathname);
    // 3.51.0: "the two closest" only when both really are close.
    assert.match(first.note, /^I don't have a built-in answer for “Write me a poem about fridges”\. (?:The two closest are first below|The closest is first below|Here are some things I can help with)\. With an AI key, I can answer anything\.$/);
    await chat.tick();
    const near = PANEL.cleanChips(chat.given.chips(chat.given.screen()), BASE + pathname);
    assert.equal(near.length, 2, pathname);
    for (const c of near) assert.equal(typeof c.answer, "function", `${pathname}: ${c.label}`);
    // Fridges: the status answer first on the person's own pages.
    if (signedIn && (pathname === "/console" || pathname === "/today")) assert.equal(near[0].label, "Which fridges need me?");
    // Under the note the two lead the row, the key pill last.
    const row = Array.from(PANEL.noKeyItems(PANEL.ownPills(chat.given.welcomePills, BASE + pathname), near, true));
    assert.deepEqual(J(row.slice(0, 2).map((x) => x.label)), J(near.map((x) => x.label)));
    assert.equal(row[row.length - 1].label, "Add my AI key");
    // A second miss: other words in the note, so the chat changes.
    // 3.50.0: not "Tell me a joke", which is now plainly outside what Pilot helps with.
    const second = chat.send("Can you print labels for my jars");
    assert.match(second.note, /^That one isn't built in either: “Can you print labels for my jars”\. (?:The two closest are first below|The closest is first below|Here are some things I can help with)\. With an AI key, I can answer anything\.$/);
    assert.notEqual(second.note, first.note);
    await chat.tick();
    // The same words again: still a different note from the one before.
    const third = chat.send("Can you print labels for my jars");
    assert.notEqual(third.note, second.note, pathname);
    await chat.tick();
    // Pressing one of the two answers it, and the page's own suggestions come back.
    const pressed = PANEL.cleanChips(chat.given.chips(chat.given.screen()), BASE + pathname)[0];
    assert.ok(String(pressed.answer({ facts: {}, ready: false, label: pressed.label })).length > 20);
    const after = chat.given.chips(chat.given.screen()).map((c) => c.label);
    assert.notDeepEqual(J(after), J(near.map((x) => x.label)), `${pathname}: back to the page's own`);
  }
});

test("3.37.0: the earlier typed answers still go where they did, and every item's words still fit the core's 20", async () => {
  for (const pathname of ["/console", "/today"]) {
    const chat = chatAt(pathname);
    assert.equal(chat.send("Is my walk-in fridge OK?").label !== null, true);
    await chat.tick();
    assert.match(chat.send("How much does it cost?").text, /Starter \$59 a month, up to 3 fridges or freezers/);
    await chat.tick();
    assert.match(chat.send("Is the food safe?").text, /rule of thumb|recorded/);
    await chat.tick();
  }
  for (const pathname of EVERY) {
    const chat = chatAt(pathname);
    chat.send("how much for 2 fridges?");
    for (const item of typedItems(chat.given, pathname)) assert.ok(!item.match || item.match.length <= 20, `${pathname}: ${item.label}`);
    await chat.tick();
  }
});

// ---------------------------------------------------------------- 3.38.0: the core questions with no key

// An account as the overview gives it, with the plan, the people texted
// now and the sites (first names only ever reach an answer).
function accountOverview({ trial = false, paused = false } = {}) {
  const o = overviewWith();
  o.sensors[1].location_name = "Harbourside / Bar fridge";
  o.sensors[1].site_name = "Harbourside";
  o.sensors[1].danger_above_display = 41;
  o.sensors[0].site_name = "Old Mill";
  o.sites = [{ site_id: "SITE-1", name: "Harbourside" }, { site_id: "SITE-2", name: "Old Mill" }];
  o.texted_first_names = ["Morgan"];
  o.account = { on_trial: trial, plan: trial ? "trial" : "growth", collections: { overdue_usd: 0 },
    paused: paused ? { resume_on: "1 February 2027", words: "Paused until 1 February 2027. No bills and no alerts until then." } : null };
  o.subscription = trial
    ? { plan: "trial", plan_name: "Trial", units_total: 3, monthly_total_usd: 149,
      after_trial: { plan_name: "Starter", monthly_total_usd: 59 }, line_items: [] }
    : { plan: "growth", plan_name: "Growth", units_total: 20, monthly_total_usd: 447,
      line_items: [{ description: "3 locations (20 sensors)" }] };
  return o;
}
const ROTA_NOW = [{ scope: "estate", on_shift_now: { contact_id: "C1", full_name: "Morgan Hale" },
  schedule: [{ full_name: "Morgan Hale", ends_local: "Fri 04 Dec 08:00 CST" }, { full_name: "Priya Lund", ends_local: "Fri 11 Dec 08:00 CST" }] }];

test("3.38.0: a visitor's nobody answering, a contract, and an electrician are answered with no key, on every page", async () => {
  for (const pathname of EVERY) {
    const chat = chatAt(pathname, { signedIn: pathname === "/console" || pathname === "/today" });
    for (const words of ["What happens if nobody answers?", "what if no one answers the text", "And if the chef doesn't answer?"]) {
      assert.match(chat.send(words).text || "(missed)", /^If nobody answers the alert text within 10 minutes, Kryozyn phones the people on call/, `${pathname}: ${words}`);
      await chat.tick();
    }
    for (const words of ["Is there a contract or can I leave any time?", "Is there a commitment?", "am I locked in?"]) {
      const got = chat.send(words).text || "(missed)";
      assert.match(got, /^No lock-in: you pay by the month, or by the year if you choose, and can leave any time\. A signed term sets your price and renews by itself, but canceling still stops the bills, with no fee for leaving early\.\n\nIn the console: \*\*Money\*\* tab/, `${pathname}: ${words}`);
      await chat.tick();
    }
    for (const words of ["Do I need an electrician?", "is it hard to install?", "Is there any wiring?"]) {
      assert.match(chat.send(words).text || "(missed)", /^Not hard, and no coding\. No electrician either: the sensors are wireless/, `${pathname}: ${words}`);
      await chat.tick();
    }
  }
  // Pressed, "How do I cancel?" stays as it was: no lock-in line it wasn't asked for.
  const chat = chatAt("/pricing", { signedIn: false });
  assert.match(chat.send("How do I cancel my subscription?").text, /^In the console: \*\*Money\*\* tab/);
});

test("3.38.0: signed in, what's wrong, who is on call, the bill, a pause and a limit come from the page's own data", async () => {
  for (const pathname of ["/console", "/today"]) {
    const overview = accountOverview();
    const chat = chatAt(pathname, { overview, rotations: ROTA_NOW });
    const wrong = chat.send("What's wrong right now?");
    assert.equal(wrong.label !== null, true, pathname);
    assert.match(wrong.text, /^These 2 need you, worst first:\n- \*\*Kitchen walk-in\*\* \(47.0°F\)/, pathname);
    await chat.tick();
    assert.match(chat.send("status").text, /^These 2 need you/, pathname);
    await chat.tick();

    const oncall = chat.send("Who is on call this week?").text || "(missed)";
    // 3.50.0: /today hands over the rotation too, so both say the same.
    assert.match(oncall, /^On call now: \*\*Morgan\*\* until Fri Dec 4, 8:00 AM, then \*\*Priya\*\*\./, pathname);
    assert.match(oncall, /\[Open On call now\]\(/);
    assert.doesNotMatch(oncall, /Hale|Lund|\+1555/);
    await chat.tick();

    const bill = chat.send("How much am I paying?").text || "(missed)";
    assert.match(bill, /^You're on \*\*Growth: \$447 a month\*\*, for 3 locations \(20 sensors\)\. Nothing is overdue\./, `${pathname}: ${bill}`);
    await chat.tick();

    const pause = chat.send("We're closed for Christmas, can I pause alerts?").text || "(missed)";
    assert.match(pause, /^There's no pause for a few days\. The shortest is the account pause, 1, 2 or 3 months/);
    assert.match(pause, /\*\*Money\*\* tab, under \*\*Pause or cancel\*\*/);
    assert.match(pause, /\*\*Mute\*\*/);
    await chat.tick();

    const limit = chat.send("change the bar fridge limit to 38").text || "(missed)";
    assert.match(limit, /^For \*\*Bar fridge\*\* at Harbourside \(limit 41°F\): Press \*\*Change limit\*\* on its card/, `${pathname}: ${limit}`);
    assert.match(limit, /type 38 under \*\*Text us if it goes over\*\*, and press \*\*Save\*\*/);
    await chat.tick();
  }
  // A trial is never billed; a paused account says until when.
  assert.match(chatAt("/today", { overview: accountOverview({ trial: true }) }).send("how much am I paying?").text,
    /^You're on the free trial: nothing is billed\. Your 3 units would be \*\*Starter, \$59 a month\*\* after it\./);
  assert.match(chatAt("/console", { overview: accountOverview({ paused: true }) }).send("closed for the holidays: can I pause alerts?").text,
    /^Paused until 1 February 2027\./);
  // A visitor asking what they pay gets the prices; who is on call, how it works.
  assert.match(chatAt("/pricing", { signedIn: false }).send("How much am I paying?").text || "", /^\*\*Starter \$59 a month/);
  assert.match(chatAt("/", { signedIn: false }).send("Who is on call this week?").text || "", /set a rotation on the \*\*Team\*\* tab/);
  assert.match(chatAt("/", { signedIn: false }).send("Can I change the limit to 38?").text || "", /^Every fridge and freezer has its own limit\. Press \*\*Change limit\*\*/);
});

test("3.38.0: '3 restaurants with about 8 fridges each' is 24 fridges across 3, priced at each location's share", async () => {
  for (const pathname of ["/", "/pricing", "/console"]) {
    const chat = chatAt(pathname);
    for (const words of ["How much for 3 restaurants with about 8 fridges each?", "price for 3 restaurants, 8 fridges per restaurant"]) {
      assert.match(chat.send(words).text || "(missed)", /^\*\*24 fridges across 3 locations: Growth, \$447 a month\*\*/, `${pathname}: ${words}`);
      await chat.tick();
    }
    // A total over the places is shared out: 20 over 3 is under 10 at each, no extras.
    assert.match(chat.send("how much for 20 fridges across 3 restaurants").text || "", /^\*\*20 fridges across 3 locations: Growth, \$447 a month\*\*\./);
    await chat.tick();
    // 12 at each of 2 is 2 past the allowance at each.
    assert.match(chat.send("2 restaurants with 12 fridges each, how much?").text || "", /^\*\*24 fridges across 2 locations: Growth, \$358 a month\*\*/);
    await chat.tick();
  }
});

// ---------------------------------------------------------------- 3.39.0: more with no key, and quieter

// A twenty-unit business as the demo is, with a week's alerts dated from
// now, a bar fridge at each of two sites, and one unit warm.
function bigOverview({ trial = false } = {}) {
  const o = accountOverview({ trial });
  const ago = (h) => new Date(Date.now() - h * 3600 * 1000).toISOString();
  const fine = ["Walk-in cooler", "Prep fridge, grill", "Prep fridge, salads", "Dessert display", "Dairy cooler", "Blast chiller",
    "Prep fridge, sauces", "Walk-in freezer 1", "Walk-in freezer 2", "Ice-cream freezer", "Prep fridge, hot line", "Prep fridge, pastry",
    "Walk-in freezer", "Old Mill / Bar fridge", "Prep fridge, bakery", "Blast chiller 2"];
  fine.forEach((name, n) => o.sensors.push({ sensor_id: `U-${n}`, location_name: name, last_temperature_display: n % 2 ? 36.4 : 35,
    temperature_unit: "F", danger_above_display: 41, site_name: n % 2 ? "Old Mill" : "Harbourside", condition: { state: "ok" } }));
  o.sensors[1].last_temperature_display = 37.2;
  o.incidents = [
    { incident_id: "INC-9", sensor_id: "WALKIN-1", state: "open", opened_at: ago(1), out_since: ago(1.5), temperature_display: 43.5,
      sms_fanout: [{ contact_name: "Morgan Hale", to: "+1 555 010 0141", delivered: true, status: "delivered", demo: true }] },
    { incident_id: "INC-8", sensor_id: "U-7", state: "resolved", opened_at: ago(72), acknowledged_at: ago(71.9), resolved_at: ago(70.5) },
    { incident_id: "INC-1", sensor_id: "U-3", state: "resolved", opened_at: ago(24 * 9), resolved_at: ago(24 * 9 - 1) },
  ];
  return o;
}

test("3.39.0: another fridge, trying with no sensor, and an app, answered with no key on every page", async () => {
  for (const pathname of EVERY) {
    const own = pathname === "/console" || pathname === "/today";
    const chat = chatAt(pathname, { signedIn: own, overview: bigOverview() });
    for (const words of ["How do I add a second fridge?", "can I add another sensor?", "adding a freezer"]) {
      const got = chat.send(words).text || "(missed)";
      if (own) {
        assert.match(got, /^Press \*\*Add a fridge or freezer\*\* in the console \(the \*\*Setup\*\* tab\)/, `${pathname}: ${words}`);
        assert.match(got, /\[Add a fridge or freezer\]\([^)]*#add-unit\)/);
      } else assert.match(got, /^Once you've signed up, \*\*Add a fridge or freezer\*\* in the console adds each one/, `${pathname}: ${words}`);
      await chat.tick();
    }
    for (const words of ["Can I try it without a sensor?", "can I see it working before signing up?"]) {
      const got = chat.send(words).text || "(missed)";
      assert.match(got, own ? /^Yes\. On the console's \*\*Fridges\*\* tab an owner can press \*\*Simulate\*\*/ : /^Yes, with no sensor at all:/, `${pathname}: ${words}`);
      assert.match(got, /\[See it live\]\(\/demo\)/);
      assert.match(got, /\*\*Simulate\*\*/);
      await chat.tick();
    }
    for (const words of ["Do you have an app?", "Is there an iPhone app?"]) {
      const got = chat.send(words).text || "(missed)";
      assert.match(got, /^There's no app to download from an app store: Kryozyn installs from the browser\./, `${pathname}: ${words}`);
      assert.match(got, /\*\*Add to Home Screen\*\*/);
      await chat.tick();
    }
  }
  // The console opens Add a fridge or freezer from "#add-unit".
  const js = fsx.readFileSync(app("console.js"), "utf8");
  assert.ok(js.includes('location.hash !== "#add-unit"') && js.includes('goTo("sensor")'));
});

test("3.39.0: a butcher, a bakery and a deli get the restaurant answer", async () => {
  for (const pathname of ["/", "/pricing", "/for/restaurant", "/today"]) {
    const chat = chatAt(pathname, { signedIn: pathname === "/today" });
    for (const [words, shop] of [["Will it work for my butcher shop?", "butcher's"], ["Do you do bakeries?", "bakery"], ["Is it any good for a deli?", "deli"]]) {
      const got = chat.send(words).text || "(missed)";
      assert.ok(got.startsWith(`Yes: a ${shop} is watched the same way as a restaurant, on the restaurant plan with its food limits.`), `${pathname}: ${words}: ${got}`);
      assert.match(got, /A fridge alarms over 41°F/);
      await chat.tick();
    }
  }
  // A unit called "Deli fridge" is a fridge, not a question about delis.
  assert.doesNotMatch(chatAt("/today", { overview: bigOverview() }).send("Is the deli fridge ok?").text || "", /^Yes: a deli/);
  // A price with a number is still a price.
  assert.match(chatAt("/pricing", { signedIn: false }).send("how much for a bakery with 2 fridges?").text, /^\*\*2 fridges: Starter, \$59 a month\.\*\*/);
});

test("3.39.0: signed in, this week's alerts and the warmest come from the page's own data, in a line or a short list", async () => {
  for (const pathname of ["/console", "/today"]) {
    const chat = chatAt(pathname, { overview: bigOverview() });
    const week = chat.send("How many alerts this week?").text || "(missed)";
    assert.match(week, /^\*\*2 alerts in the last 7 days\*\*, 1 still open:\n- \*\*Kitchen walk-in\*\*, .+: open, nobody has answered yet\n- \*\*Walk-in freezer 1\*\*, .+: closed, answered in 6 minutes$/, `${pathname}: ${week}`);
    await chat.tick();
    const warm = chat.send("Which is warmest?").text || "(missed)";
    assert.equal(warm, "**Kitchen walk-in** is the warmest for its limit: 47.0°F, 6.0° over its 41°F limit.", pathname);
    assert.ok(!warm.includes("\n"), "one line");
    await chat.tick();
    // The bar fridges asked about, and the other eighteen in a line.
    const bar = chat.send("Is the bar fridge ok?").text || "(missed)";
    assert.match(bar, /^- \*\*Harbourside \/ Bar fridge\*\* 37\.2°F, fine\.\n- \*\*Old Mill \/ Bar fridge\*\* 36\.4°F, fine\./, `${pathname}: ${bar}`);
    assert.match(bar, /2 others need you: Kitchen walk-in, Prep fridge x\(\/evil\)\. Ask \*\*Which fridges need me\?\*\* for the list\./);
    assert.ok(!bar.includes("Dessert display"), "not all twenty");
    await chat.tick();
  }
});

test("3.39.0: readings always have their tenth, and the demo's pretend texts are called pretend", async () => {
  const chat = chatAt("/today", { overview: bigOverview() });
  const all = chat.send("Which fridges need me?").text;
  assert.match(all, /Walk-in cooler 35\.0°F/);
  assert.match(all, /Prep fridge, grill 36\.4°F/);
  await chat.tick();
  const told = chat.send("Why did nobody get a text?").text || "(missed)";
  assert.match(told, /was a pretend text to 1 person \(demo\): nothing is really sent from the demo\./);
  assert.doesNotMatch(told, /phone network took/);
});

test("3.39.0: a different count at each location is priced location by location, as the calculator does", async () => {
  for (const pathname of ["/", "/pricing", "/console"]) {
    const chat = chatAt(pathname, { signedIn: pathname === "/console" });
    for (const words of ["How much for 15 fridges at one restaurant and 4 at the other?", "15 at one, 4 at the other: what would it cost?",
      "price for fifteen at one and four at the other"]) {
      const got = chat.send(words).text || "(missed)";
      assert.match(got, /^\*\*19 fridges or freezers across 2 locations \(15 and 4\): Growth, \$373 a month\.\*\*/, `${pathname}: ${words}: ${got}`);
      assert.match(got, /\$149 a month a location covers up to 10 fridges and freezers there; each one past that is \$15 a month: 5 past it at the one with 15, \$75 in all\./);
      await chat.tick();
    }
    const three = chat.send("How much for 12 at the first, 6 at the second and 3 at the third?").text || "(missed)";
    assert.match(three, /^\*\*21 fridges or freezers across 3 locations \(12, 6 and 3\): Growth, \$477 a month\.\*\*/, three);
    await chat.tick();
    const pharm = chat.send("Two pharmacies, 12 at one and 3 at the other: how much?").text || "(missed)";
    assert.match(pharm, /^\*\*15 fridges or freezers across 2 pharmacies \(12 and 3\): \$428 a month\*\*, \$199 a pharmacy\./, pharm);
    await chat.tick();
  }
});

test("3.39.0: signed in, nobody is told to start the free trial; on the trial they are told they are on it", async () => {
  for (const pathname of ["/console", "/today"]) {
    for (const words of ["How much does it cost?", "Which plan for my café?", "How much for 6 restaurants?", "How much for a pharmacy?"]) {
      const paid = chatAt(pathname, { overview: bigOverview() }).send(words).text || "(missed)";
      assert.doesNotMatch(paid, /Start with the free|start with the free|start a free trial/i, `${pathname}: ${words}: ${paid}`);
      const trial = chatAt(pathname, { overview: bigOverview({ trial: true }) }).send(words).text || "(missed)";
      assert.doesNotMatch(trial, /Start with the free|start with the free/, `${pathname}: ${words}`);
      assert.match(trial, /You're on the free trial now: nothing is billed until you choose a plan on the console's \*\*Money\*\* tab\./, `${pathname}: ${words}: ${trial}`);
    }
    assert.match(chatAt(pathname, { overview: bigOverview({ trial: true }) }).send("What's in the trial?").text || "", /^You're on it now\. The free trial lasts 14 days/);
    assert.match(chatAt(pathname, { overview: bigOverview() }).send("What's in the trial?").text || "", /^You're past the free trial/);
  }
  // A visitor still gets the trial.
  assert.match(chatAt("/pricing", { signedIn: false }).send("How much does it cost?").text, /Start with the free 14-day trial, no card\./);
});

test("3.39.0: on-call times read \"Fri Dec 4, 8:00 AM\", in the rotation's own time", async () => {
  const rota = [{ scope: "estate", on_shift_now: { contact_id: "C1", full_name: "Morgan Hale" },
    schedule: [{ full_name: "Morgan Hale", ends_local: "Sat 12 Dec 20:30 CST" }, { full_name: "Priya Lund", ends_local: "Sat 19 Dec 20:30 CST" }] }];
  const got = chatAt("/console", { overview: accountOverview(), rotations: rota }).send("Who is on call this week?").text;
  assert.match(got, /^On call now: \*\*Morgan\*\* until Sat Dec 12, 8:30 PM, then \*\*Priya\*\*\./);
  assert.doesNotMatch(got, /CST|20:30/);
});

test("3.39.0: \"Here's what I can tell you without an AI key:\" shows once in a chat, not before every answer", async () => {
  let given = null;
  const LEAD = "Here's what I can tell you without an AI key:";
  const R = { render: (text) => text };
  const win = { Pilot: { mount: (c) => { given = c; } }, location: { pathname: "/pricing", href: BASE + "/pricing" },
    localStorage: { getItem: () => null }, CLXWords: Words, PilotRender: R, PilotPanel: { MATCH_LEAD: LEAD } };
  vmx.runInNewContext(CONFIG, { window: win, URL, Promise, document: { getElementById: () => ({ dataset: { ...NAMES, ...DATA } }), title: "Pricing" } });
  const first = PANEL.welcomePills(given.welcomePills, BASE + "/pricing").find((p) => typeof p.answer === "function");
  first.answer({ facts: {}, ready: false, label: "How much is it?" });
  const local = { local: BASE + "/pricing" };
  // One drawing of the chat: two typed answers, then one pressed.
  const drawn = [R.render(`${LEAD}\n\nOne.`, null, local), R.render(`${LEAD}\n\nTwo.`, null, local), R.render("Three.", null, local)];
  assert.deepEqual(drawn, [`${LEAD}\n\nOne.`, "Two.", "Three."]);
  // The next drawing starts again from the top: the first keeps it.
  await Promise.resolve();
  assert.equal(R.render(`${LEAD}\n\nOne.`, null, local), `${LEAD}\n\nOne.`);
  // An AI's answer (not local) is never touched.
  assert.equal(R.render(`${LEAD} x`, null, undefined), `${LEAD} x`);
});

test("3.39.0: on a phone the words in the robot's corners are named for it to keep off; on a desktop nothing is added", () => {
  const make = (width) => {
    let given = null;
    const attrs = new Set();
    const text = { nodeType: 3, textContent: "Texts are not switched on" };
    const para = { childNodes: [text], setAttribute: (k) => attrs.add(k), removeAttribute: (k) => attrs.delete(k) };
    const doc = { getElementById: () => ({ dataset: { ...NAMES, ...DATA } }), title: "Today",
      querySelector: () => null,
      elementsFromPoint: (x, y) => (x > width - 80 && y > 812 - 130 ? [para] : []),
      createRange: () => ({ selectNodeContents() {}, getClientRects: () => [{ left: width - 70, right: width - 16, top: 760, bottom: 780, width: 54 }] }) };
    const win = { Pilot: { mount: (c) => { given = c; } }, location: { pathname: "/today", href: BASE + "/today" }, innerWidth: width, innerHeight: 812,
      localStorage: { getItem: () => "t" }, CLXWords: Words, KryozynToday: { overview: () => bigOverview(), did: () => null } };
    vmx.runInNewContext(CONFIG, { window: win, URL, document: doc });
    return { given, attrs };
  };
  const phone = make(375);
  assert.deepEqual(J(phone.given.yieldTo), ["[data-pilot-text]"]);
  assert.ok(phone.attrs.has("data-pilot-text"));
  assert.deepEqual(J(phone.given.gutter), ["body > .wrap"], "/today's column gets the side room <main> has elsewhere");
  const desk = make(1280);
  assert.deepEqual(J(desk.given.yieldTo), []);
  assert.ok(!desk.attrs.has("data-pilot-text"));
});

// ---------------------------------------------------------------- 3.40.0
//
// The phrasings a review asked with no key, and more like them: each with
// the built-in answer it must get. Signed in on /today with twenty units;
// the visitor's rows on /pricing. `topicFor` is the config's own answer to
// "which built-in answer does this get?"; the chat must also answer it.
const OWN_ONLY = new Set(["sites", "week", "warmest", "status", "bill"]);
const PHRASINGS = [
  // Wrong before 3.40.0.
  ["Does it work for a food truck?", "cafe"], ["Would this suit a food truck?", "cafe"], ["We do catering, is it for us?", "cafe"],
  ["Can I see it on my phone?", "mobile"], ["Does it work on mobile?", "mobile"], ["Can I check my fridges from my phone?", "mobile"],
  ["Will it work on an iPad?", "mobile"],
  ["Turn texts on", "texts"], ["How do I turn on text alerts?", "texts"], ["Switch on SMS", "texts"], ["Why are texts not switched on?", "texts"],
  ["enable texts", "texts"],
  ["Was the food in the walk-in freezer ok on Wednesday?", "food"], ["Is the food still OK?", "food"], ["Is the food in the walk-in safe?", "food"],
  ["was the stock ok yesterday", "food"], ["Is the food safe to eat?", "food"],
  ["What is Kryozyn?", "what"], ["what's kryozyn", "what"], ["What does Kryozyn do?", "what"], ["How does it work?", "what"],
  ["Tell me about Kryozyn", "what"], ["what is this app?", "what"],
  ["What temperature should my fridge be?", "limits"], ["How cold should a freezer be?", "limits"],
  ["What's the right temperature for a walk-in?", "limits"], ["What is the safe temperature for a fridge?", "limits"],
  ["what temp should the freezer be at", "limits"], ["ideal fridge temperature", "limits"],
  ["My freezer is at 15 degrees", "reading"], ["the walk-in is at 45", "reading"], ["my fridge says 44F", "reading"],
  ["Our freezer reads 2 degrees", "reading"], ["fridge is at 5C", "reading"],
  ["How many phone calls do I have left?", "callsleft"], ["how many calls are left on my trial", "callsleft"], ["calls remaining?", "callsleft"],
  // New.
  ["hi", "hello"], ["Hello!", "hello"], ["hey", "hello"], ["Hi there", "hello"], ["good morning", "hello"],
  ["insurance", "pack"], ["Can you help with my insurance?", "pack"], ["What does my insurer need?", "pack"],
  ["Will it help with an insurance claim?", "pack"],
  ["How is this different from a cheap thermometer alarm?", "versus"], ["Why not just buy a $20 thermometer?", "versus"],
  ["What's the difference between this and a fridge alarm?", "versus"], ["Is it better than a data logger?", "versus"],
  ["How long does setup take?", "setuptime"], ["how long to set up", "setuptime"], ["How quickly can I get it running?", "setuptime"],
  ["How long will it take to install?", "setuptime"],
  ["What do I do next?", "next"], ["What's next?", "next"], ["next steps", "next"], ["Where do I start?", "next"], ["what's left to set up", "next"],
  ["When does my trial end?", "trialend"], ["How many days left in my trial?", "trialend"], ["Is my trial over?", "trialend"],
  ["how long is the free trial", "trialend"],
  ["How much has this saved me?", "saved"], ["How much money have I saved?", "saved"], ["Has it paid for itself?", "saved"],
  ["what has it saved us", "saved"],
  ["Is anything about to go wrong?", "forecast"], ["Show me the forecast", "forecast"], ["Which fridge is going to fail?", "forecast"],
  ["anything at risk?", "forecast"], ["Are any units drifting?", "forecast"],
  ["How many fridges at Old Mill?", "sites"], ["How many fridges at each location?", "sites"],
  ["how many units do we have at Harbourside", "sites"], ["How many sensors do I have?", "sites"], ["fridges per location", "sites"],
  ["What is a sensor key?", "sensorkey"], ["I lost my sensor key", "sensorkey"], ["what's the key for?", "sensorkey"],
  ["How long has the walk-in been warm?", "alert"], ["How long is the wait before an alert?", "door"],
  // The earlier ones still go where they did.
  ["Which fridges need me?", "status"], ["Is my walk-in fridge OK?", "status"], ["What's wrong right now?", "status"],
  ["What's the walk-in at?", "status"], ["How cold is the bar fridge?", "status"],
  ["How much does it cost?", "price"], ["how much for 2 fridges?", "quote"], ["How much for 3 fridges at 2 locations?", "quote"],
  ["price for 3 restaurants, 8 fridges per restaurant", "quote"], ["Do you sell sensors?", "sensors"],
  ["What if the wifi goes down?", "power"], ["Do you call at night?", "calls"], ["What happens if nobody answers?", "calls"],
  ["Will a door left open wake us?", "door"], ["Who is on call?", "oncall"], ["How do I cancel?", "cancel"], ["Can I pause alerts?", "pause"],
  ["Change the bar fridge limit to 38", "limit"], ["How many alerts this week?", "week"], ["Which is warmest?", "warmest"],
  ["Do you have an app?", "app"], ["How do I add a second fridge?", "addunit"], ["Is there a contract?", "cancel"],
  ["Does it work in Canada?", "canada"], ["Is it hard to set up?", "easy"], ["How do I make the insurance pack?", "pack"],
  // 3.41.0: wrong or missed before.
  ["the bakery fridge alarm, what should i do", "alarm"], ["the walk-in is beeping", "alarm"], ["the prep fridge alarm keeps going off", "alarm"],
  ["Who can see my temperature readings?", "privacy"], ["Can your staff see my data?", "privacy"], ["Is my data private?", "privacy"],
  ["what sensor do you recommend for a walk-in freezer?", "sensors"], ["Which sensor is best for a freezer?", "sensors"],
  ["What did I pay last month?", "bill"], ["show me my last invoice", "bill"], ["When is my next bill?", "bill"],
  ["what if I have 12 fridges in one restaurant?", "quote"], ["We have 2 restaurants with 12 fridges each", "quote"],
  ["Change the walk-in limit to 38", "limit"],
  ["Do you do florists?", "sector"], ["good for a florist shop?", "sector"], ["Do you work with breweries?", "sector"],
  ["Is it for data centers?", "sector"], ["Do you do labs?", "sector"], ["What about ice cream shops?", "sector"],
  ["What happens after the trial?", "trialafter"], ["what happens when my trial ends?", "trialafter"],
  ["Can I add a second location?", "addsite"], ["How do I add another site?", "addsite"],
  ["Can I change the alert wait to 30 minutes?", "wait"], ["can it wait longer before texting?", "wait"],
  ["remove Theo from the account", "removeperson"], ["How do I remove someone from the team?", "removeperson"],
  ["How do I change Priya's phone number?", "number"], ["Morgan has a new mobile number", "number"],
  ["Which fridges need me right now?", "status"],
];

test("3.40.0: about a hundred phrasings each get the answer they are after, with no key", async () => {
  assert.ok(PHRASINGS.length >= 100, String(PHRASINGS.length));
  for (const [where, signedIn] of [["/today", true], ["/console", true], ["/pricing", false]]) {
    for (const [words, want] of PHRASINGS) {
      if (!signedIn && OWN_ONLY.has(want)) continue;
      const chat = chatAt(where, { signedIn, overview: bigOverview() });
      assert.equal(chat.given.topicFor(words), want, `${where}: ${words}`);
      const got = chat.send(words);
      assert.ok(got.label, `${where}: ${words}: answered, not missed (${got.note})`);
      await chat.tick();
    }
  }
});

test("3.40.0: 'should', 'what is' and 'how long' never get the list of your fridges by their words alone", async () => {
  for (const words of ["What temperature should my fridge be?", "What is the meaning of the blue dot?", "How long have I been a customer?",
    "How should I clean the fridge?"]) {
    const chat = chatAt("/today", { overview: bigOverview() });
    assert.notEqual(chat.given.topicFor(words), "status", words);
    assert.doesNotMatch(chat.send(words).text || "", /^- \*\*|need you, worst first|Nothing needs you right now/, words);
    await chat.tick();
  }
});

// The demo as /api/console/overview gives it: a plan with calls and the
// forecast, Getting started, the food kept, and a closed alert on the
// walk-in freezer last Wednesday.
function lastWeekday(day) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  while (d.getDay() !== day || d.getTime() > Date.now()) d.setDate(d.getDate() - 1);
  return d;
}
function demoOverview({ trial = false, starter = false, steps = 4 } = {}) {
  const o = bigOverview({ trial });
  const wed = lastWeekday(3);
  const iso = (ms) => new Date(ms).toISOString();
  o.sensors.push({ sensor_id: "OML-WIF-1", location_name: "Old Mill / Walk-in freezer", site_name: "Old Mill", unit_kind: "freezer",
    last_temperature_display: -1.2, temperature_unit: "F", danger_above_display: 10, condition: { state: "ok" } });
  o.incidents.push({ incident_id: "INC-W", sensor_id: "OML-WIF-1", state: "resolved", opened_at: iso(wed.getTime()), out_since: iso(wed.getTime()),
    out_until: iso(wed.getTime() + 90 * 60000), resolved_at: iso(wed.getTime() + 92 * 60000), peak_display: 21, temperature_display: 12.5,
    product_disposition: "unaffected", food_auto: false, food_answered_at: iso(wed.getTime() + 90 * 60000) });
  // Last Wednesday's alert is the walk-in freezer's at Old Mill only
  // (3.41.0): bigOverview's 72-hours-ago alert on "Walk-in freezer 1" fell
  // on a Wednesday afternoon too when the suite ran on a Saturday
  // afternoon, and was the newer of the two. Here it is the walk-in
  // cooler's.
  o.incidents.filter((i) => i.incident_id === "INC-8").forEach((i) => { i.sensor_id = "U-0"; });
  o.entitlements = trial ? { voice_escalation: false, predictive_forecasting: false,
    calls: { mode: "trial", left: 3, total: 5, words: "Your free trial includes 5 phone calls (about a minute each) so you can hear what an alert call sounds like; 3 left. After that, alerts are texts only until you move to a plan with calls (Growth)." } }
    : starter ? { voice_escalation: false, predictive_forecasting: false, calls: { mode: "none", left: null, total: null, words: "Your Starter plan sends texts, not phone calls. Growth includes phone calls." } }
      : { voice_escalation: true, predictive_forecasting: true, calls: { mode: "plan", left: null, total: null, words: "If nobody answers the text, we phone them until somebody does." } };
  o.account.expires_at = trial ? "2026-12-12T09:00:00Z" : "2027-12-28T11:09:31Z";
  o.account.days_to_expiry = trial ? 9 : 395;
  const names = ["Add your first sensor", "Add who gets alerts", "First reading received", "Send a test alert"];
  o.first_day = { steps: names.map((label, n) => ({ key: String(n), label, detail: n === 3 ? "A text that starts TEST and says nothing is wrong." : "", done: n < steps })),
    done: steps, total: 4, complete: steps === 4 };
  o.roi = { period_days: 30, quantified_saves: 1, loss_avoided_usd: 4000, return_multiple: 8.9 };
  o.this_month = { food_usd: 4000 };
  o.sensors[2].hours_until_breach = 1.5; // quiet: its forecast is stale, never "heading the wrong way"
  o.sensors[3].hours_until_breach = 2.4;
  return o;
}

test("3.40.0: the eight wrong answers are put right, each true to the product", async () => {
  const chat = chatAt("/today", { overview: demoOverview() });
  const say = async (words) => { const got = chat.send(words).text || "(missed)"; await chat.tick(); return got; };
  assert.match(await say("Does it work for a food truck?"), /^Yes, while its fridges have internet: a food truck is watched the same way as a restaurant, on the restaurant plan with its food limits\./);
  const phone = await say("Can I see it on my phone?");
  assert.match(phone, /^Yes\. The console and the Simple view \(Today\) work in your phone's browser/);
  assert.match(phone, /\*\*Add to Home Screen\*\*/);
  assert.doesNotMatch(phone, /presses 1|phones the people/);
  const texts = await say("Turn texts on");
  assert.match(texts, /^Alert texts go to everyone under \*\*Who gets alerts\*\* on the console's \*\*Team\*\* tab who isn't muted/);
  assert.match(texts, /Texts are not switched on for this server/);
  const wed = await say("Was the food in the walk-in freezer ok on Wednesday?");
  assert.match(wed, /^\*\*Old Mill \/ Walk-in freezer\*\* went out of range at .+ for 1 hour 30 minutes, at worst 21\.0°F \(limit 10°F\), and it is closed\. It was recorded as \*\*kept\*\*/, wed);
  assert.match(await say("Was the food in the walk-in freezer ok on Thursday?"),
    /^No alert on \*\*Walk-in freezer 1\*\*, \*\*Walk-in freezer 2\*\*, \*\*Walk-in freezer\*\* and 1 more on Thursday: they stayed in range/);
  assert.match(await say("What is Kryozyn?"), /^Kryozyn watches the temperature of your fridges and freezers, day and night\./);
  const limits = await say("What temperature should my fridge be?");
  assert.match(limits, /^\*\*A fridge: under 41°F\. A freezer: under 10°F\.\*\*/);
  assert.match(limits, /\*\*Change limit\*\*/);
  const fifteen = await say("My freezer is at 15 degrees");
  assert.match(fifteen, /^\*\*15°F is 5° over a freezer's 10°F limit\.\*\* Check the door is shut/);
  assert.match(fifteen, /If it stays over for 30 minutes, everyone on call is texted\./);
  assert.doesNotMatch(fifteen, /haven't added/);
  assert.match(await say("My fridge is at 38"), /^\*\*38°F is under a fridge's 41°F limit\*\*, so that's fine/);
  assert.match(await say("the walk-in is at 60"), /^\*\*60°F is 19° over a fridge's 41°F limit\.\*\*[\s\S]*this far over, it alerts at once/);
  assert.match(await say("How many phone calls do I have left?"), /^Your plan includes phone calls, so there's no number of calls to use up/);
  const trial = chatAt("/today", { overview: demoOverview({ trial: true }) });
  assert.match(trial.send("How many phone calls do I have left?").text, /^\*\*3 of your free trial's 5 phone calls are left\*\*/);
  const starter = chatAt("/console", { overview: demoOverview({ starter: true }) });
  assert.match(starter.send("How many calls do I have left?").text, /^(?:\*\*)?Your Starter plan sends texts, not phone calls\./);
  assert.match(chatAt("/pricing", { signedIn: false }).send("How many phone calls do I have left?").text,
    /^Signed in, I can tell you from your plan\. The free trial includes 5 alert calls/);
});

test("3.40.0: hello, insurance, a thermometer alarm, setup time, the next step, the trial, the food kept, the forecast, each location and the key", async () => {
  const chat = chatAt("/today", { overview: demoOverview({ steps: 2 }) });
  const say = async (words) => { const got = chat.send(words).text || "(missed)"; await chat.tick(); return got; };
  assert.match(await say("hi"), /^Hi\. Ask me about your fridges and freezers/);
  assert.match(chatAt("/pricing", { signedIn: false }).send("Hello!").text, /^Hi\. I'm Pilot\. I can tell you what Kryozyn costs/);
  assert.match(await say("Can you help with my insurance?"), /\*\*Insurance packs\*\*|insurance pack/i);
  assert.match(chatAt("/", { signedIn: false }).send("insurance").text, /^Your insurer gets an \*\*insurance pack\*\*/);
  const versus = await say("How is this different from a cheap thermometer alarm?");
  assert.match(versus, /^A thermometer alarm beeps in the kitchen, so it only helps if somebody is there to hear it\./);
  assert.match(versus, /texted within 60 seconds/);
  assert.match(await say("How long does setup take?"), /^About five minutes for the first fridge, once the sensor is in your hands/);
  assert.match(await say("What do I do next?"), /^Next under \*\*Getting started\*\* \(2 steps of 4 done\): \*\*First reading received\*\*\./);
  assert.match(chatAt("/today", { overview: demoOverview() }).send("What do I do next?").text, /^Getting started is done\. Right now an alert needs somebody/);
  assert.match(await say("When does my trial end?"), /^You're not on the free trial: you're on Growth\./);
  const trial = chatAt("/today", { overview: demoOverview({ trial: true }) });
  assert.match(trial.send("When does my trial end?").text, /^\*\*Your free trial ends on Dec 12, 2026: 9 days left\.\*\* Nothing is billed during it/);
  assert.match(chatAt("/pricing", { signedIn: false }).send("When does the trial end?").text, /^The free trial lasts 14 days/);
  // 3.46.0: labelled an estimate, with what it is made of, and no
  // "8.9× the subscription" beside one kept alert.
  const saved = await say("How much has this saved me?");
  assert.match(saved, /^\*\*An estimate: about \$4,000 of food kept in the last 30 days\.\*\* It is 1 closed alert with the food recorded as kept, at what a typical fridge or freezer of that kind holds/);
  assert.doesNotMatch(saved, /× the subscription/);
  const forecast = await say("Is anything about to go wrong?");
  assert.match(forecast, /^\*\*Heading the wrong way:\*\*\n- \*\*Walk-in cooler\*\* 35\.0°F: at this rate it passes its limit in about 2 hours/, forecast);
  assert.match(forecast, /already out of range: that's an alert, not a forecast/);
  assert.match(chatAt("/today", { overview: demoOverview({ starter: true }) }).send("Show me the forecast").text, /Your plan doesn't include it; Growth does\./);
  assert.equal(await say("How many fridges at Old Mill?"), "**Old Mill**: 10 fridges and freezers.");
  assert.match(await say("How many fridges at each location?"), /^\*\*20 fridges and freezers across 2 locations:\*\*\n- Old Mill: 10\n- Harbourside: 9\n- Not at a location yet: 1$/);
  const key = await say("What is a sensor key?");
  assert.match(key, /^A sensor key is the password one sensor uses to send its readings to Kryozyn\./);
  assert.match(key, /\*\*New key\*\*/);
});

// ---------------------------------------------------------------- 3.41.0
//
// The review's confident wrong answers and misses, each answered from the
// product's own rules and the page's own data.
function bakeryAlert() {
  const o = demoOverview();
  const bakery = o.sensors.find((u) => u.location_name === "Prep fridge, bakery");
  bakery.location_name = "Commissary / Prep fridge, bakery";
  bakery.last_temperature_display = 46.5;
  bakery.condition = { state: "alert", too: "warm", out_since: o.incidents[0].out_since };
  bakery.alert_after_minutes = 20;
  const walk = o.sensors.find((u) => u.sensor_id === "WALKIN-1");
  walk.condition = { state: "ok" };
  walk.last_temperature_display = 37.1;
  o.incidents[0].sensor_id = bakery.sensor_id;
  o.incidents[0].peak_display = 46.5;
  return o;
}
const DEMO_BILLS = { ledger: { invoices: [{ invoice_id: "INV-006732", number: "CLX-2026-0001", state: "paid", total_usd: 447,
  issued_at: new Date(Date.now() - 3600 * 1000).toISOString(), paid_at: new Date(Date.now() - 3600 * 1000).toISOString(),
  due_at: "2026-12-28T12:44:25Z", lines: [{ description: "Restaurants & Cafés — 3 locations (20 sensors)" }] }] },
  contract: { next_billing_at: "2026-12-20T12:44:23Z" } };

test("3.41.0: an alarm on a unit named gets that unit's alert, never the pitch for its trade", async () => {
  for (const where of ["/today", "/console"]) {
    const chat = chatAt(where, { overview: bakeryAlert() });
    const bakery = chat.send("the bakery fridge alarm, what should i do").text || "(missed)";
    assert.match(bakery, /^\*\*Commissary \/ Prep fridge, bakery\*\* is too warm: 46\.5°F, above its 41°F limit\./, `${where}: ${bakery}`);
    assert.match(bakery, /Nobody has answered yet\. Press \*\*I'm on it\*\*/);
    assert.doesNotMatch(bakery, /watched the same way as a restaurant|Starter is \$59/);
    await chat.tick();
    const beep = chat.send("the walk-in is beeping").text || "(missed)";
    assert.match(beep, /^No alert is open on any of the \d+ that fit: all are within their limits\./, `${where}: ${beep}`);
    assert.match(beep, /A beep in the kitchen is the unit's own alarm, not Kryozyn's/);
    assert.match(beep, /The alert open now is on \*\*Commissary \/ Prep fridge, bakery\*\*/);
    await chat.tick();
  }
  // Nothing open on the bakery fridge: what it reads, and what to do.
  const calm = chatAt("/today", { overview: demoOverview() });
  const quiet = calm.send("the bakery fridge alarm, what should i do").text;
  assert.match(quiet, /^No alert is open on \*\*Prep fridge, bakery\*\*: it reads 35\.0°F, under its 41°F limit\./, quiet);
  assert.match(quiet, /Check the door is shut and sealing/);
  // Signed out: what happens when a fridge is warm, never the bakery pitch.
  const visitor = chatAt("/", { signedIn: false }).send("the bakery fridge alarm, what should i do").text;
  assert.match(visitor, /^When a fridge stays out of range past its wait, everyone on call is texted/);
  // A bakery as a business is still a bakery.
  assert.match(chatAt("/", { signedIn: false }).send("Do you work for a bakery?").text, /^Yes: a bakery is watched the same way as a restaurant/);
});

test("3.41.0: who can see the readings and which sensor to buy are answered before anything about your fridges", () => {
  for (const [where, signedIn] of [["/", false], ["/pricing", false], ["/today", true]]) {
    const who = chatAt(where, { signedIn, overview: bigOverview() }).send("Who can see my temperature readings?").text || "(missed)";
    assert.match(who, /^The people who can sign in to your account see your readings: owners, operators and viewers/, `${where}: ${who}`);
    assert.match(who, /Nobody else gets your readings in bulk\./);
    assert.match(who, /\[Read the privacy statement\]\(\/legal#privacy\)/);
    assert.doesNotMatch(who, /Sign in to see your fridges|need you/);
    const sensor = chatAt(where, { signedIn, overview: bigOverview() }).send("what sensor do you recommend for a walk-in freezer?").text || "(missed)";
    assert.match(sensor, /^We don't sell sensors\. We don't back one brand either/, `${where}: ${sensor}`);
    assert.match(sensor, /probe on a thin cable/);
    assert.match(sensor, /\[Which sensors work, brand by brand\]\(\/help\/sensors\)/);
  }
});

test("3.41.0: the bills come from the page's own bills, never the price list", async () => {
  const chat = chatAt("/console", { overview: accountOverview(), bills: DEMO_BILLS });
  const paid = chat.send("What did I pay last month?").text || "(missed)";
  const month = new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1).toLocaleDateString("en-US", { month: "long" });
  assert.match(paid, new RegExp(`^Nothing was billed in ${month}\\. Your last bill: \\*\\*\\$447 on [A-Z][a-z]{2} \\d{1,2}, \\d{4}\\*\\*, paid [A-Z][a-z]{2} \\d{1,2}, \\d{4}, for Restaurants & Cafés — 3 locations \\(20 sensors\\)\\. It's your first bill\\.`), paid);
  assert.match(paid, /\[Open the bill\]\(\/console#invoice=INV-006732\)/);
  assert.doesNotMatch(paid, /Starter \$59|a month a location/);
  await chat.tick();
  assert.match(chat.send("show me my last invoice").text, /^Your last bill: \*\*\$447 on /);
  await chat.tick();
  assert.match(chat.send("When is my next bill?").text, /^\*\*Your next bill is on Dec 20, 2026\*\*: about \$447, for 3 locations \(20 sensors\), at the units you have today\. \[Open your bills\]\(\/console#bills\)/);
  // /today loads no bills: where they are, and the plan.
  const today = chatAt("/today", { overview: accountOverview() }).send("What did I pay last month?").text;
  assert.match(today, /^Your bills are on the console's \*\*Money\*\* tab, under \*\*Bills\*\*/);
  assert.match(today, /\[Open your bills\]\(\/console\?view=full#bills\)/);
  // On the trial, nothing is billed.
  assert.match(chatAt("/console", { overview: accountOverview({ trial: true }), bills: DEMO_BILLS }).send("When is my next bill?").text,
    /^You're on the free trial: nothing is billed\./);
});

test("3.41.0: a count in one place is priced as the calculator prices it; a limit lists every unit that fits, with its limit", async () => {
  for (const [where, signedIn] of [["/", false], ["/today", true]]) {
    const q = chatAt(where, { signedIn, overview: bigOverview() }).send("what if I have 12 fridges in one restaurant?").text || "(missed)";
    assert.match(q, /^\*\*12 fridges: Growth, \$179 a month\*\* \(Starter covers up to 3\)\./, `${where}: ${q}`);
    assert.match(q, /each one past that is \$15 a month: 2 more is \$30/);
  }
  const o = demoOverview();
  const limit = chatAt("/today", { overview: o }).send("Change the walk-in limit to 38").text;
  const walkIns = o.sensors.filter((u) => /walk-in/i.test(u.location_name || "")).length;
  assert.match(limit, new RegExp(`The ${walkIns} that fit:\\n`), limit);
  assert.match(limit, /- \*\*Walk-in freezer\*\* at Old Mill \(limit 10°F\)/);
  assert.match(limit, /\(limit 41°F\)/);
  assert.doesNotMatch(limit, /now over/);
  assert.equal((limit.match(/^- /gm) || []).length, walkIns);
});

test("3.41.0: any sector with a page is recognised, with its page and its price", () => {
  for (const words of ["Do you do florists?", "good for a florist shop?"]) {
    const got = chatAt("/", { signedIn: false }).send(words).text || "(missed)";
    assert.match(got, /^Yes: Kryozyn is set up for florists, with limits of their own\./, words);
    assert.match(got, /The price: priced for what you run: ask for a quote on its page\./);
    assert.match(got, /\[Kryozyn for florists\]\(\/for\/florists\)/);
  }
  assert.match(chatAt("/", { signedIn: false }).send("What about ice cream shops?").text, /\$149 a month per location, for up to 10 fridges and freezers there\.[\s\S]*\(\/for\/ice-cream-shops\)/);
  assert.match(chatAt("/pricing", { signedIn: false }).send("Do you work with breweries?").text, /\(\/for\/breweries\)/);
  assert.match(chatAt("/pricing", { signedIn: false }).send("Is it for data centers?").text, /\(\/for\/cybersecurity\)/);
  assert.match(chatAt("/pricing", { signedIn: false }).send("Do you do labs?").text, /\(\/for\/medical_lab\)/);
  // Every sector on the script tag is reached by its own page's name.
  for (const row of SECTORS_DATA.split(";")) {
    const [slug, name] = row.split("|");
    if (["restaurant", "pharmacy", "butchers"].includes(slug)) continue;
    const got = chatAt("/", { signedIn: false }).send(`Do you work for ${name.toLowerCase()}?`).text || "(missed)";
    assert.ok(got.includes(`(/for/${slug})`), `${name}: ${got}`);
  }
  // Words that only look like a sector stay where they were.
  const plain = chatAt("/", { signedIn: false });
  assert.equal(plain.given.topicFor("Is my data private?"), "privacy");
  assert.notEqual(plain.given.topicFor("Does it work in my country?"), "sector");
});

test("3.41.0: after the trial, a second location, the alert wait, taking someone off and a new number, true to the console", async () => {
  const trial = chatAt("/console", { overview: demoOverview({ trial: true }) });
  const after = trial.send("What happens after the trial?").text || "(missed)";
  assert.match(after, /^Your trial ends on \*\*Dec 12, 2026\*\*\. When it ends, nothing is billed and nothing moves you to a paid plan by itself\./);
  assert.match(after, /still watched, alerts and all, for 14 more days while you decide\. After that, alerts stop until you choose a plan\. Nothing is deleted/);
  await trial.tick();
  assert.match(trial.send("Can I add a second location?").text, /^Yes\. On the console's \*\*Setup\*\* tab, open \*\*Your locations\*\*, type the new one's name and press \*\*Add site\*\*\. The free trial takes as many locations as you like/);
  await trial.tick();
  assert.match(chatAt("/", { signedIn: false }).send("What happens after the trial?").text, /^When it ends, nothing is billed/);
  const growth = chatAt("/today", { overview: demoOverview() });
  assert.match(growth.send("Can I add a second location?").text, /On Growth a restaurant pays \$149 a month a location, for up to 10 fridges and freezers there/);
  await growth.tick();
  const wait = growth.send("Can I change the alert wait to 30 minutes?").text || "(missed)";
  assert.match(wait, /^Yes\. Press \*\*Alert wait\*\* on the unit's card in the console \(the \*\*Fridges\*\* tab\), pick \*\*30 min\*\*, and press \*\*Save\*\*\./, wait);
  assert.match(wait, /a reading 15°F or more past the limit is sent at once/);
  await growth.tick();
  const off = growth.send("remove Theo from the account").text || "(missed)";
  assert.match(off, /To stop alert texts and calls to Theo: press \*\*Remove\*\* beside the name under \*\*Who gets alerts\*\*/);
  assert.match(off, /To stop Theo signing in: press \*\*Remove\*\* beside the name under \*\*People who can sign in\*\*/);
  assert.match(off, /\[Open People who can sign in\]\(\/console\?view=full#people\)/);
  await growth.tick();
  const num = growth.send("How do I change Priya's phone number?").text || "(missed)";
  assert.match(num, /^Under \*\*Who gets alerts\*\* on the console's \*\*Team\*\* tab, press \*\*Change number\*\* beside Priya/, num);
  assert.match(num, /Priya keeps the same place in the call order/);
});

test("3.41.0: nothing needing you is one line; a miss offers two sensible answers, never 'It's fixed now' with no alert open", async () => {
  const calm = bigOverview();
  calm.incidents = calm.incidents.filter((i) => i.state === "resolved");
  calm.sensors.forEach((u) => { u.condition = { state: "ok" }; });
  for (const words of ["Which fridges need me?", "Which fridges need me right now?"]) {
    const got = chatAt("/today", { overview: calm }).send(words).text || "(missed)";
    assert.equal(got.split("\n").length, 1, `${words}: ${got}`);
    assert.match(got, /^Nothing needs you right now: all \d+ (?:fridges )?are within their limits/, words);
  }
  const busy = chatAt("/today", { overview: bigOverview() }).send("Which fridges need me right now?").text;
  assert.match(busy, /^These 2 need you, worst first:/, busy);
  // A miss: two answers under the note, neither of them about an alert
  // when none is open.
  const chat = chatAt("/today", { overview: calm });
  const miss = chat.send("can you sing me a song about penguins");
  assert.equal(miss.label, null);
  await chat.tick();
  const offered = chat.given.chips(chat.given.screen()).slice(0, 2).map((c) => c.label);
  assert.equal(offered.length, 2);
  for (const label of offered) assert.ok(!["It's fixed now", "What does this alert mean?"].includes(label), label);
});

test("3.41.0: the calls answer has no owner jargon", () => {
  const got = chatAt("/today", { overview: demoOverview() }).send("How many phone calls do I have left?").text;
  assert.doesNotMatch(got, /Spending limits|Advanced/);
  assert.match(got, /daily cap on calls/);
});
// ---------------------------------------------------------------- 3.42.0: an adversarial table
//
// Questions a visitor (signed out, /pricing), an owner (signed in on
// /today, a paid plan) and a business on the free trial (signed in on the
// console) really type: varied wording, typos, run-ons, and unit names or
// food words that turn up only in passing. Each has the answer it must
// get, "a|b" when either is right, and "miss" where no built-in answer
// fits and the honest note is right: a confident wrong answer is worse
// than a miss. A string is for all three; {v, o, t} for each.
// An earlier table's row that now also accepts an answer a later round
// added (3.49.0: last night's warmest from the overview, the cheapest
// plan, the roles and a person on the account): every place but a
// visitor's, unless `everywhere`.
function plus(want, id, everywhere) {
  const base = typeof want === "string" ? { all: want } : want;
  const out = {};
  for (const k of ["v", "o", "t", "d", "s", "all"]) {
    const w = base[k] !== undefined ? base[k] : base.all;
    out[k] = k === "v" && !everywhere ? w : `${w}|${id}`;
  }
  return out;
}
const ADVERSARIAL = [
  // Prices, fees, the year.
  ["how much is it", "price"], ["Whats the price per month?", "price"], ["is it expensive", "price"],
  ["how much dose it cost", "price"], ["Is the price per fridge or per location?", "price"],
  ["how much for 4 fridges", "quote"], ["price for 2 restaurants", "quote"], ["how much for 6 restaurants", "quote"],
  ["how much does it cost for a pharmacy", "pharmacy"],
  ["Is there a setup fee?", "fees"], ["any hidden fees?", "fees"], ["are there any extra charges I should know about", "fees"],
  ["Do you charge for installation?", "fees|easy"], ["Are texts extra?", "fees"], ["do you charge per text", "fees|price"],
  ["is there a discount if I pay yearly", "yearly"], ["Can I pay annually?", "yearly"], ["yearly plan price?", "yearly"],
  ["do you do an annual discount", "yearly"], ["Is it cheaper if I pay for the whole year?", "yearly"],
  ["what does it cost per year", "yearly|price"], ["is there a monthly contract or yearly", "cancel|yearly"],
  ["is there a cheaper plan for small cafes", "plan|price|cheapest"], ["which plan should i pick for my coffee shop", "plan"],
  ["Whats the difference between starter and growth", "plan"], ["do i need growth for phone calls", "plan|calls"],
  ["Do you have a chain discount?", "miss|price"], ["do sensors come included in the price", "sensors|price"],
  ["hi how much is it for a small cafe with 2 fridges and a freezer", "quote|plan|price"],
  ["we have a walk in and two reach ins and a bar fridge what plan do we need", "plan|quote"],
  ["food truck pricing", "cafe|price"], ["how many sensors can I have", "price|plan|trial|addunit|miss"],
  ["Does it work with 5 fridges?", "quote|plan|cafe"],
  // Cancelling, the data, how long it is kept.
  ["can i get a refund", "cancel"], ["how do i cancel", "cancel"], ["I want to cancel", "cancel"],
  ["is there a contract or can i leave anytime", "cancel"],
  ["What happens to my data if I cancel?", "retention"], ["if i cancel do you delete everything", "retention"],
  ["How long do you keep my temperature records?", "retention"], ["how long is data stored", "retention"],
  ["how far back can i see readings", "retention"], ["do you keep records for 2 years?", "retention"],
  ["how long do you store data after I cancel", "retention"], ["do you delete readings", "retention"],
  ["how many months of history do you keep", "retention"], ["will I lose my records if I stop paying", "retention|trialafter"],
  ["Can I export my data before I leave?", "retention|privacy|export"], ["please delete my account", "retention|cancel|privacy"],
  ["is my data safe", "privacy"], ["who can see our readings", "privacy"], ["do you sell my data", "privacy"],
  // The trial, signing up, the demo.
  ["how long is the free trial", "trialend|trial"], ["do I need a credit card for the trial", "trial"],
  ["whats included in the trial", "trial"], ["is ther a free trail", "trial|miss"],
  ["what happens when the trial ends", "trialafter"], ["will you charge me automatically after the trial?", "trialafter|trial"],
  ["do I have to pay when the trial ends", "trialafter"], ["how do I sign up", { v: "signup", o: "signup|miss", t: "signup|miss" }],
  ["can i try it without buying sensors", "try"], ["is there a demo", "demo|try"], ["show me a demo", "demo|try"],
  ["am I on the trial", { v: "trial|trialend|miss", o: "trialend|trial|bill", t: "trialend|trial|bill" }],
  ["can I add more than 5 sensors on the trial", "trial|addunit|miss"],
  // Who it is for.
  ["I have a food truck, is that ok?", "cafe"], ["will it work in a food truck", "cafe"], ["do you support bakeries", "cafe"],
  ["I run a small deli", "cafe|miss"], ["We're a pizza place with 3 fridges, does this work?", "cafe|quote"],
  ["is it good for a coffee shop", "cafe"], ["Will it work for my restaurant?", "cafe"], ["cn i use it 4 my resturant", "cafe|miss"],
  ["do you work with flower shops", "sector"], ["I own a flower shop", "sector"], ["flower shop", "sector"],
  ["is this for florists", "sector"], ["can a brewery use it", "sector"], ["can i use it for a florist cooler", "sector|miss"],
  ["We're a flower shop with one cooler", "sector|miss"], ["do you do pharmacies", "pharmacy"],
  ["is it suitable for a vaccine fridge", "pharmacy|sector"],
  ["Can I use it for two restaurants?", "addsite"], ["I have three restaurants, can I see them all in one place?", "addsite"],
  ["We own 2 cafes", "addsite|quote"], ["does it work for multiple locations", "addsite"], ["can one account cover two sites", "addsite"],
  ["do you work in canada", "canada"], ["does it show celsius", "celsius|canada"], ["do you work in the UK?", "country"],
  ["Is it HACCP compliant?", "haccp"], ["does it help with haccp", "haccp"], ["is haccp included", "haccp"],
  ["do you give me a haccp plan", "haccp"], ["what about food safety compliance", "haccp|log"],
  ["Will this keep the health inspector happy?", "log|haccp"], ["can i print a temperature log for the inspector", "log"],
  ["do I still need paper logs", "log|haccp"],
  ["I have a fridge full of food at home, can I use this?", "miss|cafe"], ["we sell ice cream from a cart", "sector|cafe|miss"],
  // Sensors and batteries.
  ["Which sensor should I get for a walk-in freezer?", "sensors"], ["what sensors work with this", "sensors"],
  ["do you sell the sensors", "sensors"], ["does it work with monnit", "sensors"], ["can i use my existing sensorpush sensors", "sensors"],
  ["will a sensor work inside a metal walk in", "sensors"], ["best probe for a chest freezer", "sensors"],
  ["what thermometer do i need", "sensors"], ["how much are the sensors", "sensors|price"], ["wat sensors do i need", "sensors"],
  ["Which sensor for a pharmacy vaccine fridge?", "sensors|pharmacy"], ["what's the range of the sensor", "sensors"],
  ["Can I put a sensor in a wine fridge?", "sensors|sector|miss"], ["do the sensors fit in a small bar fridge", "sensors|miss"],
  ["Does the walk-in freezer need its own sensor?", "sensors|addunit|connect"], ["do the sensors need wifi", "sensors|power"],
  ["can the sensor run on cellular", "sensors|miss"], ["does it work without wifi", "power|sensors"],
  ["Do the sensors need batteries?", "battery"], ["how long do sensor batteries last", "battery"],
  ["what happens when the battery dies", "battery"], ["the sensor battery is dying", "battery"], ["low battery warning?", "battery"],
  ["the sensor battery is low what do i do", "battery"], ["how do I know if a battery is dying", "battery"], ["replace battery", "battery"],
  ["do I need an electrician", "easy"], ["is it hard to install", "easy"], ["how long does setup take", "setuptime"],
  ["how do i connect a sensor", "connect"], ["how do i set it up", "connect|steps|easy|setuptime"], ["What's a sensor key", "sensorkey"],
  // How the alerts work.
  ["how quickly will i get a text", "speed"], ["How fast are the alerts?", "speed"],
  ["how long does it take for the text to arrive", "speed"], ["is the text instant", "speed"],
  ["if the freezer breaks how soon do i find out", "speed"], ["how long until i get the text after the fridge gets warm", "speed|door"],
  ["will a door left open set it off", "door"], ["what if someone leaves the walk-in door open for a minute", "door"],
  ["Will it wake me up every time the door opens?", "door"], ["I'm worried about false alarms", "door"],
  ["too many false alarms with our old system", "door|miss"],
  ["my last system texted me at 3am for nothing because someone opened the door, does yours do that", "door"],
  ["my staff keep leaving the walk in door open", "door"], ["can it tell me who left the door open", "door|miss"],
  ["how long does it wait before alerting", "door|wait"], ["Can I change how long it waits before alerting?", "wait"],
  ["can i make it wait longer before it texts", "wait"], ["change the alert wait to 30 minutes", "wait"],
  ["can i change the temperature limit", "limit"], ["can i set my own limits", "limit"], ["can I set different limits for each fridge", "limit"],
  ["how do I change the limit on the walk-in to 38", "limit"], ["can operators change limits", "limit|miss|roles"],
  ["what temperature does it alert at", "limits"], ["what temp should a walk in cooler be", "limits"],
  ["what should my freezer be set to", "limits"], ["how cold should the walk in be", "limits"],
  ["Is 38 ok for a fridge", "limits|reading"], ["is 5 degrees too warm for a freezer", "limits|reading"],
  ["do you call at 3am", "calls"], ["Do you phone if nobody answers the text?", "calls"], ["what if nobody responds", "calls"],
  ["do u call at nite", "calls|miss"], ["what if my phone is off", "calls|miss"], ["can it call my landline", "calls|miss"],
  ["How do I stop getting texts at 3am?", "quiet"], ["can I turn off alerts at night for one person", "quiet"],
  ["does it have quiet hours", "quiet"], ["can I mute someone", "quiet"], ["my manager doesnt want texts on her day off", "quiet|miss"],
  ["i dont want to be woken up at night by texts", "quiet"], ["stop texting me at night", "quiet"],
  ["Can I stop alerts while we're closed for christmas", "pause"], ["can i pause it for the winter", "pause"],
  ["what if the wifi goes down", "power"], ["what happens in a power cut", "power"], ["what if the sensor goes offline", "power"],
  ["if the power goes out at night do you still text me", "power"], ["does it still work if the internet is down at night", "power"],
  ["who gets the texts", "team"], ["Who gets the alerts?", "team"], ["can more than one person get alerts", "team"],
  ["can i add my chef to the alerts", "team"], ["how many people can get texts", "team"], ["can it text my whole team at once", "team"],
  ["Who gets the alerts right now?", "team|oncall"], ["add my sous chef to the texts", "team"],
  ["Do you send emails as well as texts?", "email"], ["Can I get alerts by email", "email"],
  ["can I get texts only for the walk-in", "miss|team"],
  ["is there an app", "app"], ["can i see it on my phone", "mobile"], ["does it work on android", "app|mobile"],
  ["how is this better than a cheap fridge thermometer", "versus"], ["what does kryozyn do", "what"], ["how does it work", "what"],
  ["what is this", "what|miss"], ["hi", "hello"], ["hello there", "hello"],
  ["what's the insurance pack", "pack"], ["will my insurer accept this", "pack"],
  ["can it help me make an insurance claim after a power cut", "pack"], ["can i get my insurance cheaper with this", "pack|miss"],
  // Not ours to answer: the honest note, never a guess.
  ["thanks", "miss"], ["ok", "miss"], ["lol", "miss"], ["What's the weather tomorrow?", "miss"], ["can you write me a menu", "miss"],
  ["how do I cook a turkey safely", "miss"], ["what's the best chicken recipe", "miss"], ["do you have a phone number I can call", "miss"],
  ["Can I talk to a human?", "miss"], ["is your company legit", "miss"], ["Where are you based?", "miss"],
  ["can i monitor the temperature of my food deliveries", "miss"], ["can it track food expiry dates", "miss"], ["does it count stock", "miss"],
  ["can it monitor my oven", "miss"], ["can I monitor humidity", "miss"], ["how do I clean the fridge", "miss"],
  ["my fridge is making a weird noise", "miss"], ["the freezer door seal is broken, who should I call", "miss"],
  ["can you recommend a fridge repair company", "miss"], ["what fridge should I buy for my restaurant", "miss"],
  ["is it ok to keep raw chicken above cooked food", "miss"], ["how long can food stay out of the fridge", "food|miss"],
  ["is it safe to refreeze thawed meat", "miss|food"], ["do I need a thermometer in every fridge by law", "miss|log|haccp|sensors"],
  ["can it post to slack", "miss"], ["do you integrate with toast pos", "miss"], ["is there an api", "miss"],
  ["how do I log out", "miss"], ["what can a viewer do", plus("miss|addlogin", "roles", true)], ["is the food truck generator a problem", "power|cafe|miss"],
  ["how do I change my password", plus({ v: "password", o: "miss", t: "miss" }, "pwchange", true)], ["I forgot my password", { v: "password", o: "miss", t: "miss" }],
  ["how do I sign in", { v: "signin", o: "miss", t: "miss" }],
  // Your own fridges, signed in. Signed out, these say to sign in.
  ["which fridges need me", "status"], ["is the walk-in ok", "status"], ["how's the bar fridge doing", "status"],
  ["whats the freezer at right now", "status"], ["anything wrong?", "status"], ["Is everything ok right now?", "status"],
  ["what's the temperature in the dairy cooler", "status"], ["what's the fridge temperature right now", "status"],
  ["what does this alert mean", { v: "alert|warm", o: "alert", t: "alert" }],
  ["why is the walk-in alarming", { v: "alarm|warm|miss", o: "alarm|alert", t: "alarm|alert" }],
  ["the walk in cooler is beeping", { v: "alarm|warm|miss", o: "alarm", t: "alarm" }],
  ["i got a text saying walk in cooler too warm what do i do", { v: "warm|alarm|miss", o: "alert|alarm", t: "alert|alarm" }],
  ["got an alert but the fridge feels cold", { v: "warm|alarm|miss", o: "alert|alarm", t: "alert|alarm" }],
  ["how long has the walk in been warm", { v: "alert|miss", o: "alert", t: "alert" }],
  ["did anyone answer the walk in alert", { v: "alert|delivery|miss", o: "alert|delivery", t: "alert|delivery" }],
  ["who answered the alert", { v: "miss|alert", o: "alert|miss", t: "alert|miss" }], ["is someone on it already", "alert|miss"],
  ["how do I acknowledge the alert", { v: "alert|warm|miss", o: "alert|miss", t: "alert|miss" }],
  ["hey so the walk in has been warm since like 2am and nobody answered whats going on", { v: "calls|warm|miss", o: "alert|alarm|status|calls", t: "alert|alarm|status|calls" }],
  ["ok the freezer alarm went off last night but its fine now do i need to do anything", { v: "warm|alarm|miss", o: "alarm|alert|food|fixed|week", t: "alarm|alert|food|fixed|week" }],
  // 3.44.0: a time of day gets no guess at the data then; the honest note.
  ["why did I get a text at 3am", { v: "miss|calls|quiet|alert", o: "alert|alarm|week|quiet|miss", t: "alert|alarm|week|quiet|miss" }],
  ["my alert says nobody answered, what now", { v: "calls|warm|alarm", o: "calls|alert|alarm", t: "calls|alert|alarm" }],
  ["the alarm keeps going off for no reason", { v: "door|warm|miss", o: "door|alarm|miss", t: "door|alarm|miss" }],
  ["can i snooze an alert", "alert|pause|miss|fixed"],
  ["its fixed", { v: "miss|fixed", o: "fixed", t: "fixed" }], ["I fixed the door, how do I close the alert?", { v: "miss|fixed|warm", o: "fixed", t: "fixed" }],
  ["is the food still ok", "food"], ["Is the chicken in the walk-in still safe to use?", "food"], ["should i throw out the milk", "food"],
  ["can I still serve the fish from the prep fridge", "food"], ["the fridge was at 50 for an hour is the food ok", "food|reading"],
  ["I threw the food away, how do I record that?", "foodrecord"], ["how do i mark the food as thrown away", "foodrecord"],
  ["where do I say we kept the food", "foodrecord"], ["we binned everything in the freezer, where do I log it", "foodrecord"],
  ["what was thrown away", { v: "miss|foodrecord", o: "lossnote", t: "lossnote" }],
  ["Who is getting texted tonight", "oncall|team"], ["who's on call this weekend", "oncall"], ["who is on call", "oncall"],
  ["how do I add someone who can log in", "addlogin"], ["can my manager have their own login", "addlogin"],
  ["give my business partner access to the console", "addlogin"], ["how do i invite a coworker", "addlogin"],
  ["can my staff have their own logins", "addlogin"], ["can more than one person log in", "addlogin"],
  ["does each manager get a separate login", "addlogin"], ["can my accountant see the bills", "addlogin|privacy|miss"],
  ["remove Theo from the account", "removeperson"], ["Jess left, how do I stop her getting texts", "removeperson|quiet"],
  ["how do I change Priya's phone number", "number"],
  ["how do I remove a fridge", "removeunit"], ["we got rid of the old chest freezer, how do I delete it", "removeunit"],
  ["delete a sensor", "removeunit"], ["how do i get rid of a unit we don't use anymore", "removeunit"],
  ["remove the old bar fridge", "removeunit"], ["stop monitoring the ice cream freezer", "removeunit|pause|miss"],
  ["how do i add another fridge", "addunit"], ["I bought a new freezer, how do I add it", "addunit"],
  ["my sensor isn't showing readings", "noreadings"], ["the new sensor says waiting for first reading", "noreadings"],
  ["why is my sensor not sending data", "noreadings"], ["sensor shows no signal", "power|noreadings"],
  ["the prep fridge sensor stopped reporting", "noreadings|power"], ["no readings from my sensor", "noreadings"],
  ["can I stop alerts for the bar fridge, its being repaired", "unitpause|pause|miss"],
  ["how much am i paying", { v: "price", o: "bill", t: "bill" }], ["when is my next bill", { v: "miss|price", o: "bill", t: "bill" }],
  ["show me my last invoice", { v: "miss|price", o: "bill", t: "bill" }], ["what plan am i on", { v: "miss|price|plan", o: "bill", t: "bill" }],
  ["how many alerts this week", "week"], ["which unit is warmest", "warmest"], ["how many fridges do we have at old mill", "sites"],
  ["how much has it saved us", "saved"], ["is anything about to fail", "forecast"],
  ["make a log for the inspector", "log"], ["I need the temperature records for last month for the health department", "log"],
  ["make the insurance pack", "pack"], ["add my address to the insurance pack", "address"],
  ["why didn't I get a text", "delivery"], ["nobody got the alert text last night", "delivery"], ["turn on texts", "texts"],
  ["how many calls do I have left", "callsleft"], ["when does my trial end", "trialend"], ["how many days left on my trial", "trialend"],
  ["what do I do next", "next"], ["what did kryozyn do for me this week", "did"],
  ["My freezer is at 15 degrees", "reading"], ["the walk-in says 45", "reading"], ["the dessert display is at 44, is that bad?", "reading|status|miss"],
  ["can i see the temperature history", "history|log|status|miss"], ["can i download a graph of the fridge temps", "log|miss"],
  ["export to csv", "log|retention|miss"],
  // Two more rounds, written after the first was put right, to check the
  // fixes are the pattern and not the instances.
  ["whats the monthly cost for one location", "price|quote"], ["do you charge a startup fee", "fees"], ["any fees on top of the monthly price?", "fees"],
  ["is there a discount for paying up front for 12 months", "yearly"], ["how much do i save going annual", "yearly"],
  ["what happens to all my temperature logs if we close down", "retention"], ["do you keep the alerts forever", "retention"],
  ["how soon after the fridge warms up do I hear about it", "speed|door"], ["are alerts sent in real time", "speed"],
  ["can I set a quiet time for my sous chef", "quiet"], ["I don't want my phone buzzing at 2am", "quiet"],
  ["how to stop alerts going to me at the weekend", "quiet"], ["who will get texted if the walk-in fails", "team"],
  ["Which people get notified", "team"], ["the milk was thrown out, where do I put that", "foodrecord"],
  ["how do I tell the system we kept the stock", "foodrecord"], ["we're a food trailer, would it work", "cafe"],
  ["I run a juice bar", "miss|cafe"], ["do you do florist shops", "sector"], ["flower stall with a cooler room", "sector|miss"],
  ["ive got 2 restaurants can i use one account", "addsite|quote"], ["can it cover both of my cafes", "addsite"],
  ["does this meet HACCP requirements", "haccp"], ["do you help with food safety audits", "haccp|log"],
  ["new sensor not showing up", "noreadings"], ["the sensor isnt connecting", "noreadings"], ["I plugged in the sensor and nothing happens", "noreadings|miss"],
  ["can my head chef log in too", "addlogin"], ["set up a login for my manager", "addlogin"],
  ["get rid of the dessert fridge from my list", "removeunit"], ["we sold the bar freezer, remove it", "removeunit"],
  ["the battery on the walk in sensor is at 10%", "battery"], ["do batteries need changing", "battery"],
  ["what sensor would you buy for a reach-in", "sensors"], ["recommend me a probe for the walk in", "sensors"],
  ["my walk in freezer is at 12, is that bad", "reading"], ["is 43 too warm for a fridge", "reading|limits"],
  ["how cold does a freezer need to be", "limits"], ["will it text me if my chef leaves the door open all night", "door|calls"],
  ["does it ring my phone if no one replies", "calls"], ["can i get phone calls on starter", "plan|calls"],
  ["can I see the walk-in temp now", "status"], ["anything I need to deal with?", "status"], ["is everything cold", "status|miss"],
  ["whats going on with the prep fridge", "status|alarm"], ["the bar fridge alarm went off", { v: "alarm|warm|miss", o: "alarm", t: "alarm" }],
  ["is the cheese ok after the power cut", "food|power"], ["should we bin the chicken", "food"],
  ["how do i get the inspection report", "log"], ["print my temperature sheets", "log"],
  ["our health inspection is next week what do I need", "log|haccp"], ["what does the insurer get", "pack"],
  ["can I get a demo first", "demo|try"], ["do I have to give a card for the trial", "trial"],
  ["what happens on day 15 of the trial", "trialafter|trial|miss"], ["can I cancel any time", "cancel"],
  ["who do I call for support", "miss"], ["do you integrate with my POS", "miss"], ["what's your refund policy", "cancel"],
  ["can it measure the temperature of food on the pass", "miss"], ["how do i defrost a freezer", "miss"],
  ["can I use it at home for my wine", "miss|sector"], ["is my info shared with anyone", "privacy"],
  ["can I change the number that gets the texts", "number"], ["how do I add another freezer", "addunit"],
  ["what's the cheapest plan", plus("price|plan", "cheapest", true)], ["can I set the limit to 5C", "limit|canada"],
  ["our pastry chef wants to know if the walk-in is cold enough", "status"], ["is the ice cream freezer ok", "status"],
  ["can you text my partner as well when there's a problem", "team"], ["how many phone numbers can I add for alerts", "team"],
  ["what does the text message look like", "miss|alert|team|alerttext"], ["can I customise the alert message", "miss"],
  ["I run a catering company with 2 vans", "cafe|addsite|quote"], ["is this ok for a school kitchen", "sector|cafe|miss"],
  ["do you work with hospitals", "sector|pharmacy|miss"], ["can a pharmacy with 3 vaccine fridges use it", "pharmacy|quote"],
  ["whats the catch", "fees|miss"], ["is it really free for 14 days", "trial"], ["do I get charged if I forget to cancel the trial", "trialafter|trial"],
  ["will my data be deleted when the trial ends", "retention|trialafter"], ["how long do readings stay in the system", "retention"],
  ["how fast do you call if nobody answers", "calls|speed"], ["is there a delay before the text", "speed|door"],
  ["can it email me a weekly report", "did|miss"], ["send me a summary every monday", "did|miss"],
  ["can I see last weeks alerts", { v: "miss", o: "week", t: "week" }], ["the freezer was at 20 for 3 hours, can I keep the meat", "food|reading"],
  ["is frozen chicken safe after a power cut", "food|power"], ["will a power cut set off an alert", "power"],
  ["what if the router reboots", "power"], ["will it work in a basement walk in with no signal", "sensors|power"],
  ["do sensors work in a blast chiller", "sensors|miss"], ["can I put two sensors in one walk-in", "sensors|miss|addunit"],
  ["my manager is on holiday, can she stop getting alerts", "quiet|pause"], ["mute the alerts for tonight", "quiet|pause"],
  ["how do I make sure someone always gets the alert at night", "quiet|oncall|team|calls|miss"], ["set up a rota for the weekend", "oncall"],
  ["Remove Sam's access", "removeperson"], ["take Lucy off the alert list", "removeperson"],
  ["delete the test fridge I added", "removeunit"], ["I added the wrong freezer by mistake", "removeunit|miss"],
  ["whats the sensor battery level", "battery"], ["how long does a sensor last", "battery|sensors|miss"],
  ["do I need to keep paper records as well", "log|haccp"], ["what records does the inspector want", "log|haccp"],
  ["will this lower my insurance premium", "pack|miss"], ["how do I prove to my insurer the fridge was fine", "pack"],
  ["where is the bill", { v: "miss|price", o: "bill", t: "bill" }], ["upgrade to growth", "plan|miss|planchange"],
  ["how do I switch plans", "plan|miss|bill|planchange"], ["can I downgrade", "plan|miss|cancel|planchange"],
  ["the alert says too cold, what do I do", { v: "alarm|warm|miss", o: "alarm|alert", t: "alarm|alert" }],
  ["the reading looks wrong", "miss|noreadings"], ["my sensor shows 99 degrees", "miss|reading|noreadings"],
  ["thank you!", "miss"], ["you're useless", "miss"], ["how old are you", "miss"],
  ["Make a proof report", "proof"], ["make a proof of monitoring report", "proof"], ["how do I make a proof report for my insurer", "proof"],
];

// The answers only a signed-in business gets, and the ones only somebody
// signed out gets: elsewhere they are a miss.
const SIGNED_IN_ONLY = new Set(["lossnote", "bill", "week", "warmest", "sites"]);
const SIGNED_OUT_ONLY = new Set(["signin", "password", "warm"]);
const ADVERSARIAL_AT = {
  v: () => chatAt("/pricing", { signedIn: false }),
  o: () => chatAt("/today", { overview: bigOverview() }),
  t: () => chatAt("/console", { overview: bigOverview({ trial: true }) }),
};

test("3.42.0: an adversarial table of over 300 questions: each gets its answer or the honest note, never a confident wrong one", async () => {
  assert.ok(ADVERSARIAL.length >= 300, String(ADVERSARIAL.length));
  const wrong = [];
  for (const [words, want] of ADVERSARIAL) {
    for (const who of ["v", "o", "t"]) {
      const ok = String(typeof want === "string" ? want : want[who]).split("|")
        .map((x) => ((who === "v" && SIGNED_IN_ONLY.has(x)) || (who !== "v" && SIGNED_OUT_ONLY.has(x)) ? "miss" : x))
        .concat(NOW_BETTER[words] && !(who === "v" && NOW_BETTER[words] === "unitweek") ? [NOW_BETTER[words]] : []);
      const chat = ADVERSARIAL_AT[who]();
      const got = chat.send(words);
      const topic = got.label ? (chat.given.answeredTopic() || (/^LINK /.test(got.text || "") ? ({ "See it live": "demo", "Log for the inspector": "log" })[got.label] || null : null)) : null;
      if (!ok.includes(topic || "miss")) wrong.push(`${who}: ${words} -> ${topic || "miss"} (want ${ok.join("|")})`);
      // A miss is the note naming the question, never a list of fridges.
      if (!topic) assert.match(got.note || got.text || "", /built-in answer|built in either|outside what I can help with/, `${who}: ${words}`);
      else assert.doesNotMatch(got.text || "", /undefined|NaN|\[object Object|Morgan Hale|\+1 555/, `${who}: ${words}`);
      await chat.tick();
    }
  }
  assert.deepEqual(wrong, []);
});

test("3.42.0: the five named misroutes get the right answer, true to the console", async () => {
  const visitor = chatAt("/pricing", { signedIn: false });
  assert.match(visitor.send("I have a food truck, is that ok?").text, /^Yes, while its fridges have internet: a food truck is watched the same way as a restaurant/);
  await visitor.tick();
  const night = visitor.send("How do I stop getting texts at 3am?").text;
  assert.match(night, /\*\*Quiet hours\*\*/);
  assert.match(night, /\*\*A rotation\*\*/);
  assert.match(night, /\*\*Mute\*\* beside a name under \*\*Who gets alerts\*\*/);
  assert.doesNotMatch(night, /Yes, on plans with calls/);
  await visitor.tick();
  const sensor = visitor.send("Which sensor should I get for a walk-in freezer?").text;
  assert.match(sensor, /^We don't sell sensors\.[\s\S]*For a walk-in or a freezer, pick one made for freezer temperatures/);
  await visitor.tick();
  const trial = chatAt("/console", { overview: bigOverview({ trial: true }) });
  assert.match(trial.send("Who gets the alerts right now?").text, /^Right now an alert text goes to \*\*Morgan\*\*\./);
  await trial.tick();
  const thrown = trial.send("I threw the food away, how do I record that?").text;
  assert.match(thrown, /\*\*Food kept\*\* or \*\*Thrown away\*\*\. Press \*\*Thrown away\*\*, then \*\*Add what was thrown away\*\*/);
  assert.doesNotMatch(thrown, /rule of thumb/);
});

test("3.42.0: the new answers say only what the product does, from the server's figures", async () => {
  const v = chatAt("/pricing", { signedIn: false });
  const ask = async (words) => { const got = v.send(words); await v.tick(); return got.text || "(missed)"; };
  assert.match(await ask("Is there a setup fee?"), /^\*\*No setup fee, and no hidden fees\.\*\* You pay the plan's monthly price: Starter \$59 a month/);
  assert.match(await ask("How long do you keep my temperature records?"), /^\*\*Readings: 13 months\.\*\* Every reading is kept in full for 30 days/);
  assert.match(await ask("What happens to my data if I cancel?"), /^\*\*If you cancel\*\*, nothing is deleted: the service runs to the end of what you have paid for/);
  assert.match(await ask("how quickly will i get a text"), /^\*\*Within 60 seconds of the alert opening\*\*/);
  assert.match(await ask("is there a discount if I pay yearly"), /^\*\*Yes: pay yearly and you get 12 months for the price of 10 \(2 months free\)\.\*\* Starter is then \$590 a year, and Growth \$1,490 a year a location/);
  assert.match(await ask("Is it HACCP compliant?"), /It is a record, not a certificate/);
  assert.match(await ask("Can I use it for two restaurants?"), /^Yes\. Once you've signed up, on the console's \*\*Setup\*\* tab, open \*\*Your locations\*\*/);
  assert.match(await ask("I own a flower shop"), /\(\/for\/florists\)/);
  assert.match(await ask("my sensor isn't showing readings"), /\*\*Waiting for its first reading\*\* until one arrives/);
  assert.match(await ask("can my manager have their own login"), /\*\*People who can sign in\*\* on the console's \*\*Team\*\* tab: \*\*Add someone\*\*/);
  assert.match(await ask("how do I remove a fridge"), /^Press \*\*Remove\*\* on the unit's card on the console's \*\*Fridges\*\* tab/);
  assert.match(await ask("the sensor battery is dying"), /after 30 minutes everyone on call is texted that it has/);
  assert.match(await ask("Can I change how long it waits before alerting?"), /^Yes\. Press \*\*Alert wait\*\* on the unit's card in the console/);
  // The figures are the server's: a setup fee or another yearly offer would show.
  const data = { setupFee: "25", yearlyCharged: "11", yearlyCovered: "12", keepReadingsMonths: "24" };
  const sent = (words) => chatAt("/pricing", { signedIn: false, data }).send(words).text || "(missed)";
  assert.match(sent("Is there a setup fee?"), /^\*\*(?:Yes: a|A) one-off setup fee of \$25 a location/);
  assert.match(sent("Can I pay annually?"), /12 months for the price of 11 \(1 month free\)/);
  assert.match(sent("how long is data stored"), /^\*\*Readings: 24 months\.\*\*/);
  // Signed in, the battery and the readings answers name the units.
  const own = bigOverview();
  own.sensors[2].battery_low = true;
  own.sensors[2].battery_percent = 12;
  const o = chatAt("/today", { overview: own });
  assert.match(o.send("low battery warning?").text, /^Low now: \*\*Prep fridge x\(\/evil\)\*\* \(12%\)\./);
});

// ---------------------------------------------------------------- 3.43.0: history, changing settings, nights, named places
//
// Round 20's table: new phrasings, written before anything was changed and
// scored as they stood (CHANGELOG 3.43.0), each with the answer it should
// get or the honest note. Asked by a visitor (v), an owner on /today (o),
// a business on the trial on the console (t), and the demo's console with
// last Wednesday's Old Mill freezer alert and a rotation (d). Something in
// the past is the 7-day history, never what is happening now; a change is
// the button that makes it; the night is quiet hours, never "Yes, on
// plans with calls"; a unit or a place named is that one, never another's.
const ROUND20 = [
  // In the past: the 7-day history, never the alert open now.
  ["Was the Old Mill freezer alert on Wednesday handled?", "week"], ["Who answered the Wednesday alert?", "week"],
  ["Warmest the Harbourside walk-in got this week?", "week"], ["what happened yesterday with the freezer", "week"],
  ["did anyone deal with the alert last night", "week"], ["any alerts over the weekend?", "week"],
  ["how many times did the walk-in go warm this week", "week"], ["was there an alarm on monday", "week"],
  ["who handled the alert on tuesday", "week"], ["show me alerts from last week", "week"],
  ["did the bar fridge alarm yesterday", "week"], ["what time did the alert start on wednesday", "week"],
  ["how long did it take someone to answer the last alert", "week"], ["was the freezer ok last night", "week"],
  ["did the dessert display go out of range this week", "week"], ["has anything gone wrong this week", "week"],
  ["what alerts did we get yesterday", "week"], ["list last week's alarms", "week"],
  ["Was the walk-in cooler alert closed?", "week"], ["when was the last alert", "week"],
  ["Did someone answer the Old Mill alert?", "alert|week"], ["who was on call when the freezer alarmed on thursday", "week|oncall"],
  ["what happened with the alarm on sunday morning", "week"], ["were there any problems last month", "week|log|miss"],
  ["how warm did the ice-cream freezer get yesterday", "week|miss"], ["highest temperature the bakery fridge hit this week", "week|miss"],
  ["did texts go out for the wednesday alert", "week|delivery"], ["Was Morgan the one who answered on Wednesday?", "week"],
  ["who closed the alert yesterday", "week"], ["did we throw food away after the last alert", "week|lossnote|foodrecord"],
  ["how quickly did we respond to alerts this week", "week"], ["Was the Harbourside bar fridge alarm handled?", "week"],
  ["what went wrong earlier today", "week|status"], ["did the alert get answered", "alert|week"],
  ["any alarms overnight", "week"], ["how many alerts yesterday", "week"], ["what did the alert say yesterday", "week"],
  ["any issues this morning", "week|status"], ["was it warm overnight", plus("week", "overnight")],
  // Changing a setting: the button that does it, never the status.
  ["Change the walk-in freezer alarm to 5 degrees", "limit"], ["set the bar fridge limit to 38", "limit"],
  ["raise the dessert display alarm to 45", "limit"], ["lower the freezer threshold", "limit"],
  ["can I adjust the temperature the walk-in alerts at", "limit"], ["make the bakery fridge alarm at 40 instead", "limit"],
  ["change the alarm temperature for the ice-cream freezer", "limit"], ["I want the walk-in to alert at 39", "limit"],
  ["set the walk-in cooler alarm higher", "limit"], ["adjust the freezer alert", "limit|wait"],
  ["change the Old Mill walk-in freezer limit", "limit"], ["can I have different limits for each fridge", "limit"],
  ["We're defrosting the ice-cream freezer, stop it alarming", "unitpause"], ["how do I pause one freezer while we clean it", "unitpause"],
  ["we're deep cleaning the walk-in tomorrow, will it go off?", "unitpause"], ["can I silence the walk-in while the engineer fixes it", "unitpause"],
  ["turn off alerts for the blast chiller during cleaning", "unitpause"], ["snooze the bar fridge for an hour", "unitpause"],
  ["mute the dessert display alarm", "unitpause"], ["the freezer is being defrosted, how do I stop texts", "unitpause"],
  ["stop alerts on the walk-in, we're moving stock", "unitpause"], ["pause monitoring for the prep fridge", "unitpause"],
  ["is there a maintenance mode", "unitpause"], ["can I turn a unit off for a few hours", "unitpause"],
  ["the freezer alarms every time we defrost", "unitpause"], ["is the defrost cycle going to set off alerts", "unitpause"],
  ["change how long before it alerts to 45 minutes", "wait"], ["make the freezer wait longer before texting", "wait"],
  ["change the alert delay on the walk-in", "wait"], ["stop the alarms", "pause|quiet|unitpause"],
  ["mute alerts for Sam", "quiet"], ["silence alerts at night", "quiet"], ["change the text message wording", "miss"],
  ["can I stop it alarming when the door is open for deliveries", "door|wait|unitpause"],
  ["how do I turn the alarm off", "fixed|unitpause|pause|quiet|miss"],
  // Nights and weekends: quiet hours, a rotation, Mute; calls only when asked.
  ["My phone keeps buzzing at night", "quiet"], ["different person woken on weekends", "quiet|oncall"],
  ["I don't want to be woken up at 2am", "quiet"], ["can someone else get the alerts on weekends", "quiet|oncall"],
  ["how do I set weekend cover", "oncall|quiet"], ["texts keep waking me up", "quiet"],
  ["can my night manager get the alerts instead of me", "quiet|oncall|team"], ["I need sleep, stop the overnight texts", "quiet"],
  ["who gets alerted at night", "team|quiet|oncall"], ["set quiet hours for me", "quiet"],
  ["only alert me during business hours", "quiet"], ["can alerts go to the chef on saturdays and me on weekdays", "oncall|quiet"],
  ["do you phone at night", "calls"], ["will it ring my phone at 3am if nobody answers the text", "calls"],
  ["will you call me in the middle of the night", "calls"], ["my phone buzzed at 4am, why", "alert|miss"],
  ["can we take turns being on call", "oncall"], ["who is on call this weekend", "oncall"],
  ["the alerts are annoying at night", "quiet"], ["do not disturb mode", "quiet"],
  ["can I stop getting woken for the bar fridge", "quiet|unitpause|door|wait|limit"], ["weekend rota", "oncall"],
  ["rotate who gets woken", "oncall|quiet"], ["night shift alerts", "quiet|oncall|miss"],
  ["why did I get woken up", "alert"], ["what happens if nobody answers", "calls"],
  // A unit or a place named: that one, or that it isn't there.
  ["Is the Harbourside walk-in ok?", "status"], ["how's the old mill bar fridge", "status"],
  ["what's the bakery fridge at", "status"], ["what is the temperature of the dessert display", "status|miss"],
  ["Is the sushi fridge ok?", "status|miss"], ["how is the Old Mill walk-in freezer doing", "status"],
  ["are all the Old Mill units fine", "status"], ["is the ice cream freezer cold enough", "status"],
  ["warmest unit at Old Mill right now", { v: "status|miss", o: "warmest", t: "warmest", d: "warmest" }], ["which is the warmest fridge at Harbourside", "warmest"],
  ["how many fridges at Old Mill", "sites"], ["the walk-in at harbourside is beeping", "alarm"],
  ["Old Mill alarm going off", { v: "alarm|miss", o: "alarm", t: "alarm", d: "alarm" }], ["is the pastry fridge ok", "status"],
  ["is the blast chiller 2 working", "status"], ["what's the dairy cooler reading", "status"],
  ["is the wine fridge ok", "status|miss"], ["Downtown site fridges ok?", "status|miss"],
  // Adding people.
  ["add my sous chef Marco to alerts", "team"], ["how do I add a new staff member to get texts", "team"],
  ["put Jess on the alert list", "team"], ["add my manager's number", "team"],
  ["can I add my business partner so she gets alerts too", "team"], ["add another phone number", "team"],
  ["my new chef needs the alerts", "team"], ["invite my manager to the dashboard", "addlogin"],
  ["give my assistant manager a login", "addlogin"], ["add a second person for texts", "team"],
  ["how do I add Priya", "team|addlogin"], ["can 3 people get the texts", "team"],
  ["add the night porter to alerts", "team"], ["who gets the texts", "team"],
  ["how do I add my husband to alerts", "team"], ["can I get the alerts on two phones", "team"],
  ["text my sous chef too", "team"], ["who gets alerted when the alarm goes off", "team"],
  ["does the whole team get texted", "team"], ["do you call everyone at once", "calls|team"],
  // Common questions, each to its answer.
  ["why wasn't I called?", "whycall"], ["why didn't I get a phone call", "whycall"],
  ["nobody phoned me when the freezer was warm", "whycall"], ["I thought you would call me", "whycall"],
  ["why no call last night", "whycall"], ["the reading isn't showing up", "noreadings"],
  ["temperature not showing", "noreadings"], ["no temperature on the new fridge", "noreadings"],
  ["do I get charged automatically after 14 days?", "trialafter"], ["will my card be charged when the trial ends", "trialafter"],
  ["I own 6 pizza places, monthly bill?", "quote"], ["what would 4 cafes cost a month", "quote"],
  ["what if my internet dies at night?", "power"], ["what if the wifi goes down overnight", "power"],
  ["power cut at night, what happens", "power"], ["can my staff use it without training?", "training"],
  ["is it easy for my staff", "training|easy"], ["do my staff need training", "training"],
  ["will my cooks understand the alerts", "training"], ["email alerts instead of text?", "email"],
  ["can I get alerts by email", "email"], ["do you send emails when it's warm", "email"],
  ["can the alerts go to my email", "email"], ["whatsapp alerts?", "miss|email|texts|channels"],
  ["can I see the history of a fridge", "log|retention|week|miss"], ["is there a weekly email", "did|miss|email"],
  ["how do I change who gets called first", "team|oncall|miss"], ["can I get a text when the alert is fixed", "miss"],
  ["do I need to keep the website open", "app|mobile|miss|what"], ["can I test the alerts", "testalert|texts|team|miss"],
  ["my staff left, remove her", "removeperson"], ["change Marco's number", "number"],
  ["the alert keeps coming back after I close it", "miss|fixed|alert"], ["how do I mark the alert done", "fixed"],
  ["I didn't get the text last night", "delivery|week"], ["the fridge was at 50 last night, is the food ok", "food|reading|week"],
  ["can my staff see the dashboard without me", "addlogin|privacy"],
];

// Round 20's unseen batch: written after the table above passed, scored
// once as it stood (CHANGELOG 3.43.0), then put right where it missed.
const ROUND20_UNSEEN = [
  ["Did the Harbourside dairy cooler have any trouble on Tuesday?", "week"], ["what was the worst alert this week", "week"],
  ["tell me about the alert from friday", "week"], ["who acknowledged yesterday's alarm", "week"],
  ["was anybody texted on saturday", "week|delivery"], ["How did we do on alerts last week?", "week"],
  ["did the ice-cream freezer warm up overnight", plus("week", "overnight")], ["previous alarms for the pastry fridge", "week"],
  ["has the Old Mill bar fridge alarmed this week", "week"], ["how fast was the last alert answered", "week"],
  ["bump the dairy cooler alarm up to 42", "limit"], ["can the freezer alarm be set at 0 instead of 10", "limit"],
  ["I'd like the Harbourside walk-in freezer to alert at 5F", "limit"], ["drop the bar fridge threshold to 39", "limit"],
  ["the walk-in cooler alarm is too sensitive, raise it", "limit|wait"], ["we're doing a deep clean on the blast chiller tonight", "unitpause"],
  ["freezer's being serviced tomorrow, can I switch off its alerts", "unitpause"], ["temporarily disable the dessert display", "unitpause"],
  ["hold alerts on the prep fridge while we restock it", "unitpause"], ["we turn the walk-in off to defrost it every sunday", "unitpause"],
  ["can it wait an hour before alerting on the walk-in", "wait"], ["alerts wake my whole family at night", "quiet"],
  ["I only want texts in the daytime", "quiet"], ["can the alerts skip me when I'm asleep", "quiet"],
  ["my partner gets woken by my phone buzzing", "quiet"], ["sundays I'm off, can someone else cover", "oncall|quiet"],
  ["can it call my manager at night instead of texting", "calls"], ["do you ring people in the night", "calls"],
  ["will the phone call wake me", "calls"], ["is the Old Mill dessert display ok", "status"],
  ["how cold is the Harbourside walk-in freezer", "status"], ["is the meat fridge ok", "status|miss"],
  ["what's the temperature at Riverside", "status|miss"], ["hottest unit at Harbourside", "warmest"],
  ["Is everything ok at Old Mill?", "status"], ["add Tom from the kitchen to the texts", "team"],
  ["my head chef should get alerts too", "team"], ["put my wife's number on the list", "team"],
  ["can I add 2 more people to get alerts", "team"], ["how does someone new get the alarm texts", "team"],
  ["why did nobody ring me when the freezer died", "whycall"], ["I never got a call about the warm fridge", "whycall"],
  ["you were meant to phone me", "whycall"], ["no temperatures coming through from the new sensor", "noreadings"],
  ["the sensor shows nothing", "noreadings|miss"], ["after the free trial will it take money automatically", "trialafter"],
  ["what if our broadband dies overnight", "power"], ["do you do email notifications", "email"],
  ["can it email me as well as text", "email"], ["is it simple enough for teenage staff", "training|easy"],
  ["do I have to train my kitchen team", "training"], ["I run 3 pizza shops, what's the monthly price", "quote"],
  ["is there a lock-in contract", "cancel"], ["the money page says it renews automatically, can I still cancel", "cancel"],
  ["why didn't anyone call me last night", "whycall"], ["stop the freezer texting me during defrost", "unitpause"],
  ["did someone close the walk-in alert on monday", "week"], ["when did the bar fridge last alarm", "week"],
  ["change the ice cream freezer limit", "limit"], ["silence the walk-in alarm while we move stock", "unitpause"],
];
const ROUND20_AT = { ...ADVERSARIAL_AT, d: () => chatAt("/console", { overview: demoOverview(), rotations: ROTA_NOW }) };

function scoreTable(table, at) {
  const wrong = [];
  let asked = 0;
  return (async () => {
    for (const [words, want] of table) {
      for (const who of Object.keys(at)) {
        const ok = String(typeof want === "string" ? want : want[who]).split("|")
          .map((x) => ((who === "v" && SIGNED_IN_ONLY.has(x)) || (who !== "v" && SIGNED_OUT_ONLY.has(x)) ? "miss" : x))
          .concat(NOW_BETTER[words] && !(who === "v" && NOW_BETTER[words] === "unitweek") ? [NOW_BETTER[words]] : []);
        const chat = at[who]();
        const got = chat.send(words);
        const topic = got.label ? (chat.given.answeredTopic() || (/^LINK /.test(got.text || "") ? ({ "See it live": "demo", "Log for the inspector": "log" })[got.label] || null : null)) : null;
        asked += 1;
        if (!ok.includes(topic || "miss")) wrong.push(`${who}: ${words} -> ${topic || "miss"} (want ${ok.join("|")})`);
        if (!topic) assert.match(got.note || got.text || "", /built-in answer|built in either|outside what I can help with/, `${who}: ${words}`);
        else assert.doesNotMatch(got.text || "", /undefined|NaN|\[object Object|Morgan Hale|\+1 555/, `${who}: ${words}`);
        await chat.tick();
      }
    }
    return { wrong, asked };
  })();
}

test("3.43.0: round 20's table: history, changes, nights, named places and people each get their answer or the honest note", async () => {
  assert.ok(ROUND20.length >= 150, String(ROUND20.length));
  const { wrong, asked } = await scoreTable(ROUND20, ROUND20_AT);
  if (process.env.PILOT_SCORE) console.log(`ROUND20 ${asked - wrong.length}/${asked} right, ${wrong.length} wrong\n${wrong.join("\n")}`);
  assert.deepEqual(wrong, []);
});

test("3.43.0: round 20's unseen batch, scored once before it was put right, gets its answers too", async () => {
  assert.ok(ROUND20_UNSEEN.length >= 60, String(ROUND20_UNSEEN.length));
  const { wrong, asked } = await scoreTable(ROUND20_UNSEEN, ROUND20_AT);
  if (process.env.PILOT_SCORE) console.log(`UNSEEN ${asked - wrong.length}/${asked} right, ${wrong.length} wrong\n${wrong.join("\n")}`);
  assert.deepEqual(wrong, []);
});

test("3.43.0: the reviewer's confident wrong answers are put right, true to the console", async () => {
  const demo = chatAt("/console", { overview: demoOverview(), rotations: ROTA_NOW });
  const ask = async (chat, words) => { const got = chat.send(words); await chat.tick(); return got.text || got.note || "(missed)"; };
  const limit = await ask(demo, "Change the walk-in freezer alarm to 5 degrees");
  assert.match(limit, /^Press \*\*Change limit\*\* on its card \(the \*\*Fridges\*\* tab\), type 5 under \*\*Text us if it goes over\*\*/);
  assert.doesNotMatch(limit, /No alert is open|check the door|Check the door/);
  const handled = await ask(demo, "Was the Old Mill freezer alert on Wednesday handled?");
  assert.match(handled, /^\*\*1 alert\*\* on the 3 freezers at \*\*Old Mill\*\* on Wednesday:\n- \*\*Old Mill \/ Walk-in freezer\*\*, Wed .+ \(worst 21\.0°F\): closed, food kept$/);
  const who = await ask(demo, "Who answered the Wednesday alert?");
  assert.match(who, /on Wednesday:/);
  assert.doesNotMatch(who, /Nobody has answered yet|Kitchen walk-in/);
  assert.match(who, /Pilot doesn't name people: who answered and who closed it are on the alert itself, under \*\*Alerts\*\*\./);
  const warmest = await ask(demo, "Warmest the Harbourside walk-in got this week?");
  assert.match(warmest, /at \*\*Harbourside\*\* in the last 7 days/);
  assert.doesNotMatch(warmest, /bakery|Kitchen walk-in|Old Mill/);
  assert.match(warmest, /\*\*Log for an inspector\*\*/);
  const defrost = await ask(demo, "We're defrosting the ice-cream freezer, stop it alarming");
  assert.match(defrost, /^There's no switch that pauses one unit's alerts/);
  assert.match(defrost, /\*\*Alert wait\*\*[\s\S]*\*\*Use the usual\*\*[\s\S]*\*\*I'm on it\*\*/);
  assert.doesNotMatch(defrost, /No alert is open|Check the door/);
  for (const words of ["My phone keeps buzzing at night", "different person woken on weekends"]) {
    const got = await ask(demo, words);
    assert.match(got, /\*\*Quiet hours\*\*[\s\S]*\*\*A rotation\*\*[\s\S]*\*\*Mute\*\*/, words);
    assert.doesNotMatch(got, /Yes, on plans with calls/, words);
  }
  // A place named is that place; a name nobody has is said so.
  const harbour = await ask(demo, "Is the Harbourside walk-in ok?");
  assert.match(harbour, /^At \*\*Harbourside\*\*:\n\n- \*\*Walk-in cooler\*\* 35\.0°F, fine\./);
  assert.doesNotMatch(harbour, /Kitchen walk-in|Old Mill/);
  const sushi = await ask(demo, "Is the sushi fridge ok?");
  assert.match(sushi, /^I can't find a unit or a location called “sushi fridge”, so I won't guess with another one's numbers\./);
  assert.doesNotMatch(sushi, /°F/);
  assert.match(await ask(demo, "which is the warmest fridge at Harbourside"), /^\*\*Harbourside \/ Bar fridge\*\* is the warmest at Harbourside for its limit/);
  // Who is texted: with a rotation, whoever is on call in it.
  const team = await ask(demo, "who gets the texts");
  assert.match(team, /^Right now an alert text goes to \*\*Morgan\*\*\./);
  assert.match(team, /With your rotation, whoever is on call in it is texted when a fridge stays too warm/);
  assert.doesNotMatch(team, /Everyone on the list is texted/);
  const noRota = chatAt("/today", { overview: bigOverview() });
  assert.match(noRota.send("who gets the texts").text, /Everyone on the list is texted when a fridge stays too warm/);
  const rotaToday = bigOverview();
  rotaToday.texted_by_rotation = true;
  assert.match(chatAt("/today", { overview: rotaToday }).send("who gets the texts").text, /With your rotation, whoever is on call in it is texted/);
});

test("3.43.0: the common questions get their answers: who to add, why no call, no reading, the trial, a quote, the Wi-Fi, training, email", async () => {
  const v = chatAt("/pricing", { signedIn: false, data: { callsLive: "no" } });
  const ask = async (words) => { const got = v.send(words); await v.tick(); return { topic: got.label ? v.given.answeredTopic() : "miss", text: got.text || got.note || "" }; };
  assert.equal((await ask("add my sous chef Marco to alerts")).topic, "team");
  const call = await ask("why wasn't I called?");
  assert.equal(call.topic, "whycall");
  assert.match(call.text, /^A phone call comes only on a plan with calls \(Growth and Enterprise; the free trial has 5 to try\), and only when nobody has answered the alert text within 10 minutes\./);
  assert.match(call.text, /\*\*Calls are off on this server\*\*: it has no phone service switched on/);
  assert.doesNotMatch((await ask("why didn't I get a phone call")).text, /^Yes, on plans with calls/);
  assert.equal((await ask("the reading isn't showing up")).topic, "noreadings");
  assert.equal((await ask("do I get charged automatically after 14 days?")).topic, "trialafter");
  const pizza = await ask("I own 6 pizza places, monthly bill?");
  assert.equal(pizza.topic, "quote");
  assert.match(pizza.text, /6 locations/);
  assert.equal((await ask("what if my internet dies at night?")).topic, "power");
  const training = await ask("can my staff use it without training?");
  assert.match(training.text, /^Yes\. Nobody has to learn the console to answer an alert/);
  const email = await ask("email alerts instead of text?");
  assert.match(email.text, /There's no email-only choice for a person: \*\*Who gets alerts\*\* takes mobile numbers\./);
  assert.match(email.text, /Each alert is also emailed once, as a copy, to the business's own email address/);
  // Signed in on Starter, the plan's own words; on a live server, nothing about calls being off.
  const starter = chatAt("/console", { overview: demoOverview({ starter: true }), data: { callsLive: "yes" } });
  const why = starter.send("why wasn't I called?").text;
  assert.match(why, /^\*\*Your plan sends texts, not phone calls\.\*\* Your Starter plan sends texts, not phone calls\./);
  assert.doesNotMatch(why, /Calls are off on this server/);
});

// ---------------------------------------------------------------- 3.44.0: precision first
//
// Round 21. For four rounds each review found five to seven new confident
// wrong answers among questions nobody had written yet, so Pilot now
// answers from the business's own data only when the question is plainly
// about that data: a what-if, a time of day ("3am", "at 2"), a place or
// a unit it can't pin down exactly, a change mixed with a status word, or
// several questions at once get the honest note and two suggestions, or
// the how-to answer. The demo's console here is the real demo account
// (demo_account.seed: "Juniper Harbourside", "Juniper Old Mill" and
// "Juniper Commissary", sharing "Juniper"), saved as the server made it,
// its times moved to now.
const DEMO_FIXTURE = JSON.parse(fsx.readFileSync(path.join(__dirname, "fixtures", "demo-console.json"), "utf8"));
const ISO_AT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/;
function realDemo({ closedByHand = false, trial = false } = {}) {
  const shift = Date.now() - Date.parse(DEMO_FIXTURE.generated_at);
  const o = JSON.parse(JSON.stringify(DEMO_FIXTURE.overview), (k, v) => (typeof v === "string" && ISO_AT.test(v) ? new Date(Date.parse(v) + shift).toISOString() : v));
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
const ROUND21_AT = {
  v: () => chatAt("/pricing", { signedIn: false }),
  o: () => chatAt("/today", { overview: realDemo() }),
  t: () => chatAt("/console", { overview: bigOverview({ trial: true }) }),
  d: () => chatAt("/console", { overview: realDemo(), rotations: realRota() }),
};
// The places, by the word that tells each apart.
const PLACE_WORDS = { harbourside: /\bharbou?rside\b/i, "old mill": /\bold mill\b|\bmill\b/i, commissary: /\bcommissary\b/i };

// Each question's answer or the honest note, as before, and two checks
// more: a question naming one place is answered with that place's units
// only, never another's; a time of day is never read as a temperature.
// 3.50.0: rows written before an answer existed that now answers them
// more fully, from the account's own data or the code: each also takes it.
const NOW_BETTER = {
  "what if I need more than 5 sensors on the trial": "trialunits", "how many units does the trial cover": "trialunits",
  "how many fridges can I put on the trial": "trialunits", "how many freezers does the free trial allow": "trialunits",
  "can I add more than 5 sensors on the trial": "trialunits", "can I set the fridge temperature from here": "control",
  "please delete my account": "closeaccount",
  // 3.51.0: an inspector, a card, a unit's own limit and the account's clock.
  "will a health inspector accept your logs": "accept", "is a card needed to start": "nocard",
  "do i need a credit card for the trial": "nocard", "do I need a card for the trial": "nocard",
  "what's the limit on the dessert display": "limitnow", "what temperature is the walk-in set to": "limitnow",
  "what time zone are the alerts in": "timezone", "Can I talk to a human?": "human", "who do I call for support": "human",
  "do I have to give a card for the trial": "nocard", "do I need a credit card for the trial": "nocard", "Do you have a chain discount?": "quote",
  "which freezer was coldest this week": "unitweek", "what was the warmest any fridge got this week": "unitweek",
  "what was the highest temperature in the walk-in this week": "unitweek", "what was the coldest the ice cream freezer got this week": "unitweek",
  "how cold did the ice cream freezer get this week": "unitweek", "highest temperature the bakery fridge hit this week": "unitweek",
  "highest temp the bakery fridge hit this week": "unitweek", "Warmest the Harbourside walk-in got this week?": "unitweek",
  "Warmest the Harbourside walk-in freezer got this week": "unitweek",
};
function scoreScoped(table, at) {
  const wrong = [];
  const pairs = new Set();
  const confident = new Set();
  let asked = 0;
  let missed = 0;
  const bad = (who, words, topic, why) => { wrong.push(`${who}: ${words} -> ${why}`); pairs.add(`${who}: ${words}`); if (topic) confident.add(`${who}: ${words}`); };
  return (async () => {
    for (const [words, want] of table) {
      const named = Object.keys(PLACE_WORDS).filter((p) => PLACE_WORDS[p].test(words));
      for (const who of Object.keys(at)) {
        const ok = String(typeof want === "string" ? want : (want[who] || want.all)).split("|")
          .map((x) => ((who === "v" && SIGNED_IN_ONLY.has(x)) || (who !== "v" && SIGNED_OUT_ONLY.has(x)) ? "miss" : x))
          .concat(NOW_BETTER[words] && !(who === "v" && NOW_BETTER[words] === "unitweek") ? [NOW_BETTER[words]] : []);
        const chat = at[who]();
        const got = chat.send(words);
        const topic = got.label ? (chat.given.answeredTopic() || (/^LINK /.test(got.text || "") ? ({ "See it live": "demo", "Log for the inspector": "log" })[got.label] || null : null)) : null;
        const text = got.text || got.note || "";
        asked += 1;
        if (!topic) missed += 1;
        if (!ok.includes(topic || "miss")) bad(who, words, topic, `${topic || "miss"} (want ${ok.join("|")})`);
        else if (topic && named.length === 1) {
          const others = Object.keys(PLACE_WORDS).filter((p) => p !== named[0]);
          const leak = others.find((p) => PLACE_WORDS[p].test(text));
          if (leak && !/I can't find/.test(text)) bad(who, words, topic, `${topic}, but answered with ${leak}'s units`);
        }
        if (topic === "reading" && /\b\d{1,2}(?::\d{2})?\s?(?:am|pm)\b|o'?clock/i.test(words)) {
          const m = /^\*\*(-?[\d.]+)°/.exec(text);
          if (m && new RegExp(`\\b${m[1]}\\s?(?:am|pm|o'?clock)`, "i").test(words)) bad(who, words, topic, `read the time ${m[1]} as a temperature`);
        }
        if (!topic) assert.match(text, /built-in answer|built in either|outside what I can help with/, `${who}: ${words}`);
        else assert.doesNotMatch(text, /undefined|NaN|\[object Object|Morgan Hale|\+1 555/, `${who}: ${words}`);
        await chat.tick();
      }
    }
    return { wrong, asked, missed, right: asked - pairs.size, confident: confident.size };
  })();
}

// Round 21's table: written before anything was changed, and scored as it
// stood (CHANGELOG 3.44.0). Where an answer from the data would be a
// guess, the honest note ("miss") is the right one.
const ROUND21 = [
  // A time of day: never a temperature, never a guess at the data then.
  ["if the freezer packs in at 3am will you ring me", "ifwarm|calls|miss"], ["what was the freezer at 3am", "miss|history"],
  ["was the walk-in ok at 2am", "miss|history"], ["freezer read 5 at 4am is that bad", "reading|miss"],
  ["will you text me at 2am if the freezer goes", "ifwarm|calls|quiet|miss"], ["who's on call at 3am tonight", "oncall|miss"],
  ["the fridge alarm went off at 2:30, why", "miss|week"], ["I got a text at 4am about the walk-in", "miss|week"],
  ["can you stop texting me at 3 in the morning", "quiet"], ["no texts between 11pm and 6am please", "quiet"],
  ["set quiet hours from 10pm to 7am", "quiet"], ["can I get alerts only after 6pm", "quiet|miss"],
  ["what happens at 3am if the freezer fails", "ifwarm|calls"], ["at 2 o'clock the walk-in was beeping", "miss|week"],
  ["who handles alerts at 3am on sundays", "oncall|quiet|ifwarm|miss"], ["freezer at 10 o'clock is it ok", "miss"],
  ["is 3am too early to get texts", "quiet|miss"], ["the walk-in hit 45 at 2am", "reading|miss"],
  ["did the freezer go off at 1am last night", "week|miss"], ["freezer was 8 at midnight", "reading|miss"],
  ["fridge said 3 at 3am", "miss"], ["at 6 the cooler was warm", "miss|week"],
  ["what's the walk-in at, at 7pm", "miss"], ["I'll be asleep from 11 till 7, who gets the alert", "quiet|team|oncall|miss"],
  ["texts at 5am woke the baby", "quiet"], ["can the 2am alerts go to Priya instead", "quiet|oncall|miss"],
  ["we close at 10pm, will alerts still come after", "ifwarm|quiet|calls|miss"], ["the freezer fails around 4am sometimes", "ifwarm|forecast|miss"],
  ["Saturday 3am the walk-in alarmed", "week|miss"], ["why did my phone go at 2am", "week|miss"],
  ["set the handover to 8am", "oncall|miss"], ["rotation hands over at 8, can I change it", "oncall"],
  ["is anyone on call at 6am", "oncall|miss"], ["who's covering tonight", "oncall"],
  ["who is on call sunday night", "oncall|miss"], ["a sunday night alert, who would get it", "oncall|team|ifwarm|miss"],
  ["will I get woken at 3am for a door left open", "door|quiet|calls"], ["how quickly will I know at 3am", "speed|ifwarm|calls|miss"],
  ["fridge at 2.5 degrees at 2am ok?", "reading|miss"], ["the freezer was at 3 at 3am", "miss"],
  ["walk-in at 4 at 4pm", "miss"], ["did anything alarm at 2.30am", "miss|week"],
  ["fridge reading at 9 this morning", "miss|history|week"], ["at 2 the freezer was at -5", "reading|miss"],
  // What if: how alerts work, or the honest note, never today's data.
  ["if the freezer dies on a sunday night who finds out", "ifwarm|oncall|team"], ["what if the walk-in fails on a saturday night", "ifwarm"],
  ["what happens if the walk-in fails on a saturday night", "ifwarm"], ["what if nobody answers at 3am", "calls"],
  ["if the power goes out will I know", "power"], ["what if the sensor battery dies", "battery"],
  ["suppose the bar fridge breaks while we're closed", "ifwarm|miss"], ["if the cooler gets warm while I'm on holiday who gets told", "ifwarm|team|oncall|miss"],
  ["would you call me if the freezer was at 20", "calls|ifwarm|miss"], ["if the freezer reads 15 what happens", "reading|ifwarm"],
  ["what if my phone is off", "calls|team|miss"], ["what if the fridge door is left open overnight", "door|ifwarm"],
  ["would the bakery fridge alert if it hit 42", "miss|reading|limits"], ["if Morgan doesn't answer who's next", "calls|oncall|team"],
  ["what if two fridges fail at once", "ifwarm|miss"], ["what happens when a fridge fails on christmas day", "ifwarm|miss"],
  ["if we lose power on a sunday would the alerts still work", "power"], ["imagine the walk-in freezer stops overnight, what then", "ifwarm|miss"],
  ["would anyone know if the ice-cream freezer died at 2am", "ifwarm|calls"], ["when the walk-in fails who gets the text", "team|ifwarm|oncall"],
  ["what if the freezer goes on a bank holiday", "ifwarm|miss"], ["if the alarm goes off and I'm asleep", "ifwarm|calls|quiet"],
  ["what happens if I ignore the text", "calls"], ["if the bakery fridge goes warm is the food ok", "miss|ifwarm"],
  ["what if someone closes the alert without fixing it", "fixed|miss"], ["what if a sensor stops sending", "noreadings|power"],
  ["if the freezer warms up slowly will you catch it", "forecast|ifwarm|miss"], ["should the walk-in fail tonight, who's on call", "oncall|ifwarm|miss"],
  ["what if the Old Mill walk-in freezer dies", "ifwarm|miss"], ["if Harbourside loses power what happens", "power"],
  ["what if I need more than 5 sensors on the trial", "trial|miss"], ["what if I don't like it", "cancel|trialafter|miss"],
  ["what if I forget to cancel the trial", "trialafter|cancel"], ["if the alert is closed by mistake can I reopen it", "miss"],
  ["what happens if the freezer is at 12 for an hour", "reading|ifwarm"], ["what would happen if the walk-in hit 50", "reading|ifwarm"],
  ["would you phone at 3am", "calls"], ["would the night porter get the alert", "team|oncall|miss"],
  ["what if the sensor falls off the shelf", "miss"], ["a sunday night failure, who deals with it", "ifwarm|oncall|team|miss"],
  ["when the power fails at night does it still text", "power"], ["if the bar fridge alarm goes off while we're open, what do I do", "ifwarm|warm|miss"],
  ["what if the walk-in is warm on a Sunday", "ifwarm|miss"], ["if the freezer is 15 degrees is the food ok", "reading|food|miss"],
  // Places that share a word: that place, exactly, or said so.
  ["Harbourside walk-in cooler right now", { v: "status|miss", all: "status" }], ["Harbourside walk-in cooler last night", { v: "miss", all: "week" }],
  ["Warmest the Harbourside walk-in freezer got this week", { v: "miss", all: "week" }], ["is the Juniper walk-in ok", "status|miss"],
  ["how's Juniper Old Mill doing", { v: "status|miss", all: "status" }], ["Juniper Harbourside bar fridge temperature", { v: "status|miss", all: "status" }],
  ["anything wrong at Old Mill", { v: "status|miss", all: "status" }], ["any alerts at Commissary this week", { v: "miss", all: "week" }],
  ["which Harbourside fridge is warmest", { v: "miss", all: "warmest" }], ["the Old Mill dessert display last night", { v: "miss", all: "week" }],
  ["Commissary bakery fridge now", { v: "status|miss", all: "status" }], ["what's the Old Mill walk-in freezer at", { v: "status|miss", all: "status" }],
  ["Harbourside ice cream freezer ok?", { v: "status|miss", all: "status" }], ["did the Harbourside walk-in freezer alarm this week", { v: "miss", all: "week" }],
  ["was the Old Mill freezer alert closed properly", { v: "miss", all: "week" }], ["how many units at Juniper Harbourside", { v: "miss", all: "sites" }],
  ["how many fridges does Old Mill have", "sites|status|miss"], ["is everything ok at Juniper", "status|miss"],
  ["Riverside walk-in ok?", "status|miss"], ["is the Downtown freezer working", "status|miss"],
  ["Eastbank fridges ok", "status|miss"], ["Harbourside or Old Mill, which is warmer", "warmest|miss"],
  ["compare Harbourside and Old Mill alerts this week", "week|miss"], ["the walk-in freezer at harbourside", { v: "status|miss", all: "status" }],
  ["harbourside walkin", "status|miss"], ["old mill bar fridge yesterday", { v: "miss", all: "week" }],
  ["bar fridge at the mill", "status|miss"], ["Juniper Old Mill vs Juniper Harbourside warmest fridge", "warmest|miss"],
  ["is the Harbourside walk-in cooler colder than Old Mill's", "status|miss"], ["what's happening at the commissary", { v: "status|miss", all: "status" }],
  ["is the bakery fridge still warm", { v: "status|alarm|miss", all: "status|alert|alarm" }], ["bakery fridge alarm what do I do", { v: "alarm|miss|warm", all: "alarm" }],
  ["is the food in the bakery fridge still safe", "food"], ["was the bakery fridge alert closed properly", { v: "miss", all: "week|history" }],
  ["who's on call at Harbourside", "oncall"], ["Old Mill quiet hours", "quiet"],
  ["pause Harbourside for the holidays", "pause|miss"], ["can my Harbourside manager see only her site", "sitescope"],
  ["can the Old Mill chef get only Old Mill alerts", "sitescope|team|oncall"], ["give the Harbourside manager access to just Harbourside", "sitescope|addlogin"],
  ["Harbourside's walk-in freezer temperature this morning", "week|history|miss"], ["the Commissary walk-in freezer 2", "status|miss"],
  ["is walk-in freezer 2 ok", "status|miss"], ["walk in freezer at old mill", "status|miss"],
  ["dessert display at Harbourside", "status|miss"], ["Old Mill pastry fridge", "status|miss"],
  ["harbourside freezers ok?", { v: "status|miss", all: "status" }], ["Juniper freezers ok?", "status|miss"],
  ["how is the old mill walk in doing", { v: "status|miss", all: "status" }], ["temperature of the Harbourside bar fridge", { v: "status|miss", all: "status|miss" }],
  ["is the Commissary dairy cooler cold enough", { v: "status|miss", all: "status" }], ["any problems at Harbourside today", { v: "status|miss", all: "status|week" }],
  // How to change it, not the status.
  ["I keep getting woken at 2am, can someone else cover nights", "quiet|oncall"], ["can I change who's on call", "oncall"],
  ["how do I change the walk-in limit", "limit"], ["can someone else take the alerts this weekend", "oncall|quiet"],
  ["how do I change the rotation", "oncall"], ["change the handover time", "oncall|miss"],
  ["can I swap shifts with Priya", "oncall"], ["how do I make the freezer alert later", "wait|limit"],
  ["can I change the bakery fridge so it's not alarming", "limit|unitpause|wait|miss"], ["how do I stop the bakery fridge alert", "fixed|unitpause|miss"],
  ["can I mute myself", "quiet"], ["how do I turn the walk-in alarm off, it's fine now", "fixed|unitpause|miss"],
  ["can I see the status of all fridges", "status"], ["how do I add the new freezer", "addunit|connect"],
  ["how do I hook up my sensor", "connect"], ["how do I send a test alert", "testalert"],
  ["send me a test text", "testalert"], ["how do I test the alerts", "testalert"],
  ["can I check my alerts work", "testalert|miss"], ["how do I see yesterday's temperatures", "history|log"],
  ["show me yesterday's temperatures", "history|log"], ["where can I see last week's readings", "history|log"],
  ["how do I print a temperature log", "log"], ["can I change my number", "number"],
  ["can someone else get the alerts while I'm on holiday", "quiet|oncall|team"], ["can my sous chef get the alerts too", "team"],
  ["can my manager get texts as well", "team"], ["can I change the alarm on the walk-in freezer status", "limit"],
  ["how do I check the freezer status", "status|miss"], ["is the freezer limit right and how do I change it", "limit"],
  ["change who gets the bakery alerts", "team|oncall|miss"], ["can I set different limits at Harbourside", "limit"],
  ["how do I close the alert", "fixed"], ["how do I say the food was thrown away", "foodrecord"],
  ["can I stop the alarms at night but keep weekends", "quiet"], ["can the alerts go to Priya on weekends", "oncall|quiet"],
  ["how do I add my manager to the rota", "oncall|team"], ["make Ade on call tonight", "oncall|miss"],
  ["how do I change quiet hours", "quiet"], ["can I rename a fridge", "rename"],
  ["how do I move a sensor to another site", "miss"], ["how do I change the alert wait to 30 minutes", "wait"],
  ["status of the rota", "oncall"], ["can I change it so only Morgan is texted at night", "quiet|oncall"],
  ["who's on call and how do I change it", "oncall"], ["can someone else cover the bakery alert right now", "alert|oncall|miss"],
  ["how can I get the walk-in to stop going off every morning", "door|wait|limit|unitpause|miss"], ["can Priya take over my alerts", "oncall|quiet|team|miss"],
  // A visitor's and a new business's basics.
  ["can I have a look without signing up", "demo|try"], ["can I see it before I sign up", "try|demo"],
  ["is there a demo", "demo"], ["can I try it for free", "trial|try"],
  ["how many fridges can I put on the trial", "trial"], ["how many sensors on the free trial", "trial"],
  ["what happens once the 14 days are up", "trialafter"], ["do I need a card for the trial", "trial"],
  ["can i get my money back", "cancel"], ["refund?", "cancel"],
  ["do you give refunds if it doesn't work", "cancel"], ["do I need special thermometers", "sensors"],
  ["what kind of sensors do I need", "sensors"], ["will my existing thermometer work", "sensors|versus|miss"],
  ["can I use my own sensors", "sensors|miss"], ["how long is the trial", "trialend|trial"],
  ["is the trial really free", "trial"], ["will you charge me after the trial", "trialafter"],
  ["how much is it for one fridge", "quote|price"], ["is there a contract", "cancel"],
  ["can I cancel any time", "cancel"], ["how do I cancel", "cancel"],
  ["do I need wifi", "power"], ["does it work without internet", "power"],
  ["is it hard to install", "easy"], ["how long does setup take", "setuptime"],
  ["what is Kryozyn", "what"], ["do I need an app", "app"],
  ["can I use it on my phone", "mobile"], ["sign me up", "signup"],
  ["do you phone at night", "calls"], ["is my data safe", "privacy"],
  ["does it work for a bakery", "cafe|sector"], ["price for 3 locations", "quote"],
  ["can I pay yearly", "yearly"], ["any setup fees", "fees"],
  ["how many people can get alerts", "team"], ["what's the cheapest plan", plus("price", "cheapest", true)],
  ["how do I add a login for my manager", "addlogin"], ["what do the sensors cost", "sensors"],
  ["can I look around first", "demo|try|miss"], ["show me how it works", "demo|what|try"],
  ["can I play with it before buying", "try|demo"], ["what happens after the free trial", "trialafter"],
  ["how many units does the trial cover", "trial"], ["does the trial include phone calls", "trial|callsleft"],
  // The reviewer's own words.
  ["Earlier this week", { v: "miss", all: "week" }], ["earlier this week?", { v: "miss", all: "week" }],
  ["this week", { v: "miss", all: "week" }], ["anything happen earlier this week", { v: "miss", all: "week" }],
  ["what happened earlier this week", { v: "miss", all: "week" }], ["alerts earlier this week", { v: "miss", all: "week" }],
  // More of each: a time, a what-if, a place, a change, the trial.
  ["the walk-in freezer at 11pm last night", "week|miss"], ["texts at 6am are fine but not at 2am", "quiet"],
  ["can the 3am texts go to the night manager", "quiet|oncall|miss"], ["what if the ice-cream freezer packs up on a Sunday", "ifwarm|miss"],
  ["if the walk-in cooler goes over 41 will you text me", "ifwarm|reading|miss"], ["what if the alarm goes off when no one's in", "ifwarm|calls|miss"],
  ["suppose the bakery fridge fails overnight", "ifwarm|miss"], ["Old Mill walk-in cooler now", { v: "status|miss", all: "status" }],
  ["Commissary walk-in freezer 1 temperature", { v: "status|miss", all: "status|miss" }], ["Harbourside bar fridge this week", { v: "miss", all: "week" }],
  ["is anything warm at Juniper Commissary", { v: "status|miss", all: "status" }], ["the mill's freezer", "status|miss"],
  ["how can I change the alert limit and is the walk-in ok", "limit|miss"], ["can someone else get woken instead of me", "quiet|oncall"],
  ["how do I change who gets texted at night", "quiet|oncall"], ["can I put the freezer on a different limit", "limit"],
  ["can I trial it with 3 fridges", "trial|quote|miss"], ["do I have to pay to see it", "demo|try|trial|price|miss"],
  ["is the demo free", "demo|try|miss"], ["how do I see the demo", "demo"],
  ["any texts sent earlier this week", { v: "miss", all: "week" }], ["were we alerted this week", { v: "miss", all: "week" }],
];

test("3.44.0: round 21's table: times, what-ifs, places sharing a word, how-to over status and the basics, never a confident wrong answer", async () => {
  assert.ok(ROUND21.length >= 250, String(ROUND21.length));
  const { wrong, asked, missed, right, confident } = await scoreScoped(ROUND21, ROUND21_AT);
  if (process.env.PILOT_SCORE) console.log(`ROUND21 ${right}/${asked} right, ${confident} confident wrong, ${missed} honest notes\n${wrong.join("\n")}`);
  assert.deepEqual(wrong, []);
});

// Round 21's unseen batch: written after the table above passed, scored
// once as it stood (CHANGELOG 3.44.0), then put right where it missed.
const ROUND21_UNSEEN = [
  // Times of day.
  ["the bar fridge beeped at half 3, should I worry", "miss|alarm"], ["what did the walk-in read at 6 this morning", "miss|history"],
  ["was the ice cream freezer ok around 1am", "miss|history|week"], ["freezer showed 4 at 5am, fine?", "miss|reading"],
  ["who gets the text if it goes off at 4 in the morning", "team|oncall|quiet|ifwarm|miss"], ["my alarm went at 11pm last night, what was it", "week|miss"],
  ["at 9pm the walk-in cooler was 44", "miss|reading"], ["don't text me before 7am", "quiet"],
  ["can Priya get the 1am texts instead of me", "quiet|oncall"], ["is someone on call at 2am on Saturday", "oncall|miss"],
  // What-ifs.
  ["what if the fridge stops working while we're shut", "ifwarm|miss"], ["if our freezer conks out overnight do you tell anyone", "ifwarm"],
  ["say the walk-in dies on Christmas Eve, then what", "ifwarm|miss"], ["what if the compressor fails at the weekend", "ifwarm|miss"],
  ["if the walk-in hits 50 do you phone", "calls|ifwarm|miss"], ["if the bakery fridge alarms again who gets told", "ifwarm|team|oncall|miss"],
  ["would I know if the Old Mill freezer failed", "ifwarm|miss"], ["what if nobody's on call", "calls|oncall|miss"],
  ["if I'm on holiday and the freezer goes, what happens", "ifwarm|miss"], ["what happens if the alert goes off and everyone's asleep", "calls|ifwarm|quiet"],
  ["in case the fridge breaks at night, who's first to know", "ifwarm|oncall|team|miss"], ["what if the sensor gets knocked off the shelf", "miss|noreadings"],
  // Places and units.
  ["how's the Harbourside blast chiller", { v: "status|miss", all: "status" }], ["Old Mill prep fridges ok?", { v: "status|miss", all: "status" }],
  ["any alarms at Juniper Old Mill this week", { v: "miss", all: "week" }], ["is the Commissary dairy cooler alright", { v: "status|miss", all: "status" }],
  ["Harbourside pastry fridge temp", { v: "status|miss", all: "status|miss" }], ["the walk-in at Old Mill, how cold", "status|miss"],
  ["which unit at Commissary is warmest right now", { v: "miss", all: "warmest" }], ["is anything wrong at Juniper", "status|miss"],
  ["the Juniper bar fridge", "status|miss"], ["is the Westside walk-in ok", "status|miss"],
  ["Harbourside salads fridge", "status|miss"], ["Old Mill's freezer this week", { v: "miss", all: "week|miss" }],
  ["did the Commissary bakery fridge alarm yesterday", { v: "miss", all: "week" }], ["is the freezer at the harbour ok", "status|miss"],
  // How to change versus status.
  ["I'm away next week, can someone else take my alerts", "oncall|quiet|team"], ["can I make Priya first to be called", "team|oncall|miss"],
  ["how do I stop getting texts on my day off", "quiet"], ["how can I make the walk-in alert at 38", "limit"],
  ["how do I give the walk-in more time before it alerts", "wait"], ["can I change the rota so Ade does weekends", "oncall"],
  ["the alert on the bakery fridge, how do I close it", "fixed|miss"], ["how do I tell it the food was kept", "foodrecord"],
  ["who's on call this week and can I change it", "oncall"], ["can my head chef cover Sundays", "oncall|quiet|miss"],
  ["stop the bakery fridge alarm, it's sorted", "fixed|unitpause|miss"], ["can I change the freezer limit and the wait", "limit|wait|miss"],
  // Trial and visitor basics.
  ["can I poke around before I buy", "demo|try"], ["is there a free version", plus("trial|price|miss", "cheapest", true)],
  ["how many freezers does the free trial allow", "trial"], ["what do I pay after 14 days", "trialafter"],
  ["will I lose my data when the trial ends", "retention|trialafter|miss"], ["do I get a refund if I cancel mid month", "cancel"],
  ["what thermometer do I buy", "sensors"], ["can I use the probes I already have", "sensors|miss"],
  ["how do I connect my first sensor", "connect"], ["how do I check the texts reach my phone", "testalert"],
  ["can I see a demo first", "demo|try"], ["is a card needed to start", "trial|signup"],
  ["how do I get started", "connect|next|signup|steps|miss"], ["does it cost extra for texts", "fees"],
  ["can my manager have her own login", "addlogin"], ["can the Harbourside manager only see Harbourside", "sitescope"],
  ["can I limit a staff member to one location", "sitescope|miss"], ["do you work with any sensor", "sensors"],
  // History and the past.
  ["yesterday's readings for the walk-in", "history|miss"], ["temperatures for last Tuesday", "history|miss"],
  ["what happened earlier this week at Harbourside", { v: "miss", all: "week" }], ["any alerts earlier in the week", { v: "miss", all: "week" }],
  ["was the bakery fridge alert handled right", { v: "miss", all: "week" }], ["who closed the bakery alert", { v: "miss", all: "week|alert" }],
  ["did anything go wrong over the weekend", { v: "miss", all: "week" }], ["graph of the freezer this week", "history|miss|log"],
  // Several at once.
  ["is the walk-in ok and who's on call", "miss|status|oncall"], ["what's the freezer at? also how do I add someone", "miss"],
  ["price for 2 sites and do you phone at night", "miss|quote|calls"], ["is the food ok and should I call someone", "miss|food"],
  ["Harbourside and Old Mill freezers ok?", "status|miss"], ["test alert and quiet hours, how?", "miss|testalert|quiet"],
];

test("3.44.0: round 21's unseen batch, scored once before it was put right, gets its answers too", async () => {
  assert.ok(ROUND21_UNSEEN.length >= 80, String(ROUND21_UNSEEN.length));
  const { wrong, asked, missed, right, confident } = await scoreScoped(ROUND21_UNSEEN, ROUND21_AT);
  if (process.env.PILOT_SCORE) console.log(`UNSEEN21 ${right}/${asked} right, ${confident} confident wrong, ${missed} honest notes\n${wrong.join("\n")}`);
  assert.deepEqual(wrong, []);
});

test("3.44.0: the reviewer's confident wrong answers are put right, on the real demo account", async () => {
  const ask = async (chat, words) => { const got = chat.send(words); const topic = got.label ? chat.given.answeredTopic() : null; await chat.tick(); return { topic, text: got.text || got.note || "" }; };
  const demo = () => chatAt("/console", { overview: realDemo(), rotations: realRota() });
  // A time of day is never a temperature; a what-if is how alerts work then.
  const ring = await ask(demo(), "if the freezer packs in at 3am will you ring me");
  assert.doesNotMatch(ring.text, /3°F|under a freezer's/);
  assert.equal(ring.topic, "ifwarm");
  assert.match(ring.text, /^It works the same at 3 AM, on a Sunday or on a holiday/);
  assert.match(ring.text, /whoever is on call is texted within 60 seconds/);
  assert.match(ring.text, /\*\*quiet hours\*\*/);
  const sunday = await ask(demo(), "if the freezer dies on a sunday night who finds out");
  assert.equal(sunday.topic, "ifwarm");
  assert.doesNotMatch(sunday.text, /No alert on Sunday|No alert/);
  const saturday = await ask(chatAt("/pricing", { signedIn: false }), "what happens if the walk-in fails on a saturday night");
  assert.equal(saturday.topic, "ifwarm");
  assert.match(saturday.text, /\[See it live\]\(\/demo\)/);
  // "Earlier this week" is the 7-day list, not today alone.
  const earlier = await ask(demo(), "Earlier this week");
  assert.match(earlier.text, /^\*\*2 alerts in the last 7 days\*\*, 1 still open:/);
  assert.match(earlier.text, /Old Mill \/ Walk-in freezer/);
  // A place named is that place, with its own distinctive words.
  // 3.50.0: from the unit's own week of readings now (the overview's week).
  const warmest = await ask(demo(), "Warmest the Harbourside walk-in freezer got this week");
  assert.equal(warmest.topic, "unitweek");
  assert.match(warmest.text, /^\*\*Harbourside \/ Walk-in freezer\*\*'s warmest (?:in the last 7 days|since its first reading on [^*]+) was \*\*/);
  assert.doesNotMatch(warmest.text, /Old Mill \/|Commissary \//);
  const now = await ask(demo(), "Harbourside walk-in cooler right now");
  assert.match(now.text, /^At \*\*Juniper Harbourside\*\*:\n\n\*\*Harbourside \/ Walk-in cooler\*\* 3\d\.\d°F, fine\./);
  assert.doesNotMatch(now.text, /Old Mill|Commissary/);
  const night = await ask(demo(), "Harbourside walk-in cooler last night");
  assert.match(night.text, /^No alert on \*\*Harbourside \/ Walk-in cooler\*\* at Juniper Harbourside last night\./);
  assert.doesNotMatch(night.text, /Old Mill \/|Commissary \//);
  // A word every site shares is asked which one, never all of them.
  const juniper = await ask(demo(), "is the Juniper walk-in ok");
  assert.match(juniper.text, /^Which location\? More than one of yours has that in its name: \*\*Juniper Commissary\*\*, \*\*Juniper Harbourside\*\* and \*\*Juniper Old Mill\*\*\./);
  assert.doesNotMatch(juniper.text, /°F/);
  // How to change it, not the status.
  const cover = await ask(demo(), "I keep getting woken at 2am, can someone else cover nights");
  assert.equal(cover.topic, "quiet");
  assert.match(cover.text, /\*\*Quiet hours\*\*[\s\S]*\*\*A rotation\*\*/);
  const rota = await ask(demo(), "how do I change the rotation");
  assert.match(rota.text, /^On call now: \*\*Morgan\*\* until Sat [A-Z][a-z]{2} \d{1,2}, 8:00 AM Central, then \*\*Priya\*\*\./);
  assert.match(rota.text, /To change it: on the \*\*Team\*\* tab, under \*\*On call now\*\*, press \*\*Change\*\*/);
  // A look without signing up is the demo, for a visitor and a business on the trial.
  for (const chat of [chatAt("/pricing", { signedIn: false }), chatAt("/console", { overview: realDemo({ trial: true }) })]) {
    const look = await ask(chat, "can I have a look without signing up");
    assert.equal(look.topic, "demo");
    assert.doesNotMatch(look.text, /You are already signed in|Start a free trial/);
  }
});

test("3.44.0: the misses reach their answers, true to the console", async () => {
  const ask = async (chat, words) => { const got = chat.send(words); const topic = got.label ? chat.given.answeredTopic() : null; await chat.tick(); return { topic, text: got.text || got.note || "" }; };
  const v = () => chatAt("/pricing", { signedIn: false });
  const demo = (o) => chatAt("/console", { overview: realDemo(o), rotations: realRota() });
  assert.equal((await ask(v(), "how do I hook up my sensor")).topic, "connect");
  for (const words of ["send me a test text", "how do I send a test alert"]) {
    const got = await ask(demo(), words);
    assert.equal(got.topic, "testalert", words);
    assert.match(got.text, /^Press \*\*Send a test alert\*\* on the \*\*Team\*\* tab, under \*\*Who gets alerts\*\*\. Everyone on the list gets a text that starts \*\*TEST\*\*/);
  }
  assert.match((await ask(v(), "how many fridges can I put on the trial")).text, /for up to 5 sensors/);
  assert.equal((await ask(v(), "what happens once the 14 days are up")).topic, "trialafter");
  assert.equal((await ask(v(), "can my sous chef get the alerts too")).topic, "team");
  assert.equal((await ask(v(), "do I need special thermometers")).topic, "sensors");
  const refund = await ask(v(), "can i get my money back");
  assert.equal(refund.topic, "cancel");
  assert.match(refund.text, /^\*\*No refunds for time already paid\*\*, in part or in full: canceling stops the next bill/);
  assert.doesNotMatch(refund.text, /cancelling/);
  const saturday = await ask(demo(), "what happens if the walk-in fails on a saturday night");
  assert.equal(saturday.topic, "ifwarm");
  assert.match(saturday.text, /texted within 60 seconds[\s\S]*\*\*rotation\*\*[\s\S]*\*\*quiet hours\*\*/);
  // Site-scoped: alerts can be, sign-ins can't (contacts.site_id; users.role).
  const scope = await ask(demo(), "can my Harbourside manager see only her site");
  assert.equal(scope.topic, "sitescope");
  assert.match(scope.text, /^\*\*Not for signing in\.\*\* Everyone who can sign in sees every location/);
  assert.match(scope.text, /\*\*For the alerts, yes\.\*\* Someone on \*\*Who gets alerts\*\* can be tied to one location/);
  // The food in the bakery fridge: today's excursion, measured.
  const food = await ask(demo(), "is the food in the bakery fridge still safe");
  assert.equal(food.topic, "food");
  assert.match(food.text, /^\*\*Commissary \/ Prep fridge, bakery\*\* went out of range at .+, at worst 46\.5°F \(limit 41°F\), and it is not closed yet\./);
  // Over its limit with no alert yet: said so, never "stayed in range".
  const warming = realDemo();
  warming.incidents = warming.incidents.filter((i) => i.sensor_id !== "COM-PREP-2");
  const early = await ask(chatAt("/console", { overview: warming }), "is the food in the bakery fridge still safe");
  assert.match(early.text, /^\*\*Commissary \/ Prep fridge, bakery\*\* is at 46\.5°F now, over its 41°F limit; no alert has opened yet/);
  // Closed by hand while still out of range: said so.
  const closed = await ask(demo({ closedByHand: true }), "was the bakery fridge alert closed properly");
  assert.equal(closed.topic, "week");
  assert.match(closed.text, /closed by hand while still out of range at 46\.5°F, food thrown away/);
  // Yesterday's temperatures: the log and a unit's History.
  const history = await ask(demo(), "show me yesterday's temperatures");
  assert.equal(history.topic, "history");
  assert.match(history.text, /\*\*Log for an inspector\*\*[\s\S]*\*\*History\*\* button on its card/);
  // A fridge below freezing is never "fine".
  const cold = await ask(v(), "my fridge is at 2.5 degrees");
  assert.match(cold.text, /^\*\*2\.5°F is below freezing for a fridge\.\*\*/);
});

// ---------------------------------------------------------------- 3.45.0: the day, the month, the sensor's scale, who was told
//
// Round 22's table: written before anything was changed, and scored in the
// four contexts as it stood (CHANGELOG 3.45.0). A visitor, an owner on
// /today and the demo's console on the real demo account, and a business
// on the trial. Where an answer from the data would be a guess, the honest
// note ("miss") is the right one.
const ROUND22 = [
  // The past, today: never what is open now.
  ["did anyone answer the alert from this afternoon", { v: "miss", all: "week" }], ["was the alert this morning handled", { v: "miss", all: "week" }],
  ["who dealt with this evening's alert", { v: "miss", all: "week" }], ["any alerts earlier today", { v: "miss", all: "week" }],
  ["did the walk-in alarm this afternoon", { v: "miss", all: "week" }], ["today's alerts", { v: "miss", all: "week" }],
  ["what happened with the bakery fridge this afternoon", { v: "miss", all: "week" }], ["was anything out of range this morning", { v: "miss", all: "week" }],
  ["did someone pick up the alert from earlier today", { v: "miss", all: "week" }], ["how was today's alert closed", { v: "miss", all: "week" }],
  ["was the freezer alert this evening sorted", { v: "miss", all: "week" }], ["did the bar fridge go off this morning", { v: "miss", all: "week" }],
  ["any problems this afternoon", { v: "miss", all: "week" }], ["who answered today's alarm", { v: "miss", all: "week|alert" }],
  ["how many alerts today", { v: "miss", all: "week" }], ["what alarmed earlier today", { v: "miss", all: "week" }],
  ["was the walk-in warm this morning", { v: "miss", all: "week|history|miss" }], ["this afternoon's alert, did anyone respond", { v: "miss", all: "week" }],
  ["tuesday's alert on the walk-in, who answered", { v: "miss", all: "week" }], ["the alert from this morning, was the food ok", { v: "food|miss", all: "food|week|miss" }],
  // A past day's readings: the log and the unit's History, never the alerts.
  ["can I see last tuesday's temperatures for the salad fridge", "history"], ["monday's readings for the walk-in", "history"],
  ["show me friday's temps", "history"], ["what were the dessert display temperatures last wednesday", "history|miss"],
  ["sunday's temperature log", "history|log"], ["readings from last thursday", "history"],
  ["the bar fridge temperatures on saturday", "history"], ["I need last monday's fridge temps for the inspector", "log|history"],
  ["where can I see tuesday's readings", "history"], ["temperature chart for last friday", "history|miss"],
  ["last saturday's readings please", "history"], ["can I get wednesday's freezer temperatures", "history"],
  ["how do I see temperatures from last week", "history|log"], ["show the walk-in readings for last sunday", "history"],
  ["show me this morning's readings", "history|miss"], ["today's temperatures for the bar fridge", "history|status|miss"],
  ["what were the readings earlier today", "history|miss"],
  // The sensor's scale, and the screen's.
  ["my sensor reports in celsius, is that a problem", "celsius"], ["my sensor sends celsius", "celsius"],
  ["does it matter if the probe reads in C", "celsius"], ["my thermometer is in fahrenheit, is that ok", "celsius"],
  ["can the sensor send readings in celsius", "celsius"], ["what if my device doesn't say the unit", "celsius|miss"],
  ["will celsius readings be converted", "celsius"], ["my sensor reads 4, is that celsius or fahrenheit", "celsius|miss"],
  ["do you support celsius sensors", "celsius"], ["can I see readings in celsius", "celsius|canada"],
  ["does it work in canada", "canada"], ["we're in Toronto, canadian numbers ok?", "canada"],
  ["can i switch to celsius", "celsius|canada"], ["show temperatures in °C", "celsius|canada|miss"],
  ["is everything in fahrenheit", "celsius|canada|miss"], ["do I have to tell it celsius every time", "celsius|miss"],
  ["celsius or fahrenheit for the inspector log", "celsius|log|miss"],
  // A month: the month, never the 7 days.
  ["how many alerts this month", { v: "miss", all: "week" }], ["alerts this month", { v: "miss", all: "week" }],
  ["how many times has the walk-in alarmed this month", { v: "miss", all: "week" }], ["any alerts in the last 30 days", { v: "miss", all: "week" }],
  ["this month's alerts", { v: "miss", all: "week" }], ["how did we do this month", { v: "miss|did", all: "week|did|miss" }],
  ["how many alarms in november", { v: "miss", all: "week|miss" }], ["were there any alerts last month", { v: "miss", all: "week|proof|miss" }],
  ["how many alerts did we have this month at Harbourside", { v: "miss", all: "week" }], ["monthly alert count", { v: "miss", all: "week|miss" }],
  // A door opened.
  ["will the alarm go off every time a cook opens the door", "door"], ["does it alert when someone opens the fridge", "door"],
  ["what happens when staff keep opening the walk-in", "door"], ["the door opens all day during service, will it keep texting", "door"],
  ["will I get a text every time the freezer door opens", "door"], ["does opening the door set it off", "door"],
  ["busy kitchen, door opens constantly, false alarms?", "door"], ["if a chef opens the door for a minute does it alarm", "door"],
  ["does a delivery with the door propped open alert", "door|unitpause"], ["door left ajar for 5 minutes, does it text", "door"],
  ["will it ping us whenever the door is opened", "door"], ["does it go off when we open the fridge to restock", "door|unitpause"],
  // One unit's reading now: that unit, by its own name; none named, no guess.
  ["what temp is the dessert display at", { v: "status|miss", all: "status" }], ["what's the temperature of the dessert display", { v: "status|miss", all: "status" }],
  ["dessert display temp", { v: "status|miss", all: "status" }], ["how cold is the ice-cream freezer", { v: "status|miss", all: "status" }],
  ["what is the blast chiller reading", { v: "status|miss", all: "status" }], ["what's the dairy cooler at right now", { v: "status|miss", all: "status" }],
  ["temperature in the pastry fridge", { v: "status|miss", all: "status" }], ["current reading for the grill prep fridge", { v: "status|miss", all: "status" }],
  ["what's the sushi fridge at", { v: "status|miss", all: "status|miss" }], ["how cold is the bar fridge", { v: "status|miss", all: "status" }],
  ["what temp is the salads fridge", { v: "status|miss", all: "status" }], ["what's the reading on the walk-in freezer 2", { v: "status|miss", all: "status" }],
  ["tell me the dairy cooler temperature", { v: "status|miss", all: "status" }], ["what temperature is the hot line fridge", { v: "status|miss", all: "status" }],
  ["how warm is the bakery fridge", { v: "status|miss", all: "status|alarm" }], ["what's the Old Mill dessert display at", { v: "status|miss", all: "status" }],
  ["reading on the commissary walk-in cooler", { v: "status|miss", all: "status|miss" }], ["what temp is it", "miss|status"],
  ["what's the temperature of the fridge by the door", { v: "status|miss", all: "status|miss" }], ["how cold is the walk-in", { v: "status|miss", all: "status" }],
  ["blast chiller 2 temperature", { v: "status|miss", all: "status|miss" }], ["what's the ice cream freezer reading now", { v: "status|miss", all: "status" }],
  ["whats the temp in the sauces fridge", { v: "status|miss", all: "status" }], ["what is the walk-in freezer 1 at", { v: "status|miss", all: "status" }],
  ["is the dessert display ok", { v: "status|miss", all: "status" }],
  // The key is in and nothing shows.
  ["I put the key in but nothing is showing", "noreadings"], ["entered the sensor key and still no readings", "noreadings"],
  ["added the key, the card still says waiting", "noreadings"], ["I pasted the key into the sensor app but nothing appears", "noreadings"],
  ["set up the sensor but no temperature showing", "noreadings"], ["the sensor is connected but nothing shows up", "noreadings"],
  ["key's in, still waiting for its first reading", "noreadings"], ["why is my new sensor blank", "noreadings|miss"],
  ["I typed the key in and nothing happened", "noreadings"], ["did everything the wizard said but no data", "noreadings"],
  ["the key doesn't work", "noreadings|sensorkey|miss"], ["where do I put the sensor key", "sensorkey|connect"], ["lost the key", "sensorkey|miss"],
  // What a unit should be set to: the limits it starts on.
  ["what should the walk-in be set to", "limits"], ["what temperature should I set my freezer to", "limits"],
  ["what should my fridge thermostat be on", "limits"], ["recommended temperature for a walk-in cooler", "limits"],
  ["what's the right setting for a freezer", "limits"], ["what should the dessert display be set at", "limits"],
  ["what temp do you recommend for fridges", "limits"], ["ideal freezer temperature", "limits"],
  ["what should a reach-in fridge run at", "limits"], ["what do you set fridges to by default", "limits"],
  ["what limit does a new freezer start with", "limits|limit"], ["what should I set the alarm limit to for a fridge", "limits|limit"],
  ["what should a walk-in freezer be", "limits"], ["how cold should the dessert display be", "limits"],
  // Security: what the code does.
  ["can someone hack my fridge", "security"], ["is it secure", "security|privacy"],
  ["could a hacker turn off my freezer through this", "security"], ["can kryozyn change my fridge settings", "security"],
  ["what if someone steals my sensor key", "security|sensorkey"], ["is the sensor a security risk on my wifi", "security"],
  ["can anyone fake the readings", "security"], ["could someone tamper with the temperature records", "security"],
  ["how do you stop hackers", "security"], ["is my account safe from hackers", "security|privacy"],
  ["can your system control my freezer", "security"], ["what about cyber attacks on fridges", "security"],
  ["can someone hack the inspector's log", "security"], ["is my data encrypted", "security|privacy"],
  // Who the open alert reached.
  ["who has been told about this", { v: "whotold|miss", all: "whotold" }], ["who got the alert", { v: "whotold|team|miss", all: "whotold" }],
  ["has anyone been texted about the bakery fridge", { v: "whotold|miss", all: "whotold" }], ["who was notified", { v: "whotold|miss", all: "whotold" }],
  ["did the text reach anyone", { v: "whotold|delivery|miss", all: "whotold|delivery" }], ["who knows about the alert", { v: "whotold|miss", all: "whotold" }],
  ["who has this alert gone to", { v: "whotold|miss", all: "whotold" }], ["was morgan told", { v: "whotold|miss", all: "whotold|miss" }],
  ["who has been alerted so far", { v: "whotold|miss", all: "whotold" }], ["has the team been told", { v: "whotold|miss", all: "whotold" }],
  // Closed by hand.
  ["what does closed by hand mean", "closedhand"], ["it says closed by hand, what's that", "closedhand"],
  ["closed by hand while still out of range?", "closedhand"], ["what is close anyway", "closedhand"],
  ["why does the alert say closed by hand", "closedhand"], ["difference between closed by hand and back in range by itself", "closedhand"],
  ["what happens after I press close anyway", "closedhand"], ["who closed it by hand", { v: "miss|closedhand", all: "week|closedhand" }],
  ["can staff close an alert by hand", "closedhand|fixed"],
  // Texts are off: the banner.
  ["texts are off", "textsoff"], ["why are texts off", "textsoff"],
  ["it says texts and calls are not switched on", "textsoff"], ["the banner says texts are off, what do I do", "textsoff"],
  ["texts are not switched on for this server", "textsoff|texts"], ["why isn't texting turned on", "textsoff|texts"],
  ["is texting off because of my plan", "textsoff"], ["how do I switch texts on", "texts|textsoff"],
  ["what does texts off mean", "textsoff"], ["nobody gets texted because texts are off?", "textsoff"],
  // Somebody else on the alerts.
  ["can my sous chef get these alerts too", "team"], ["can my manager get the texts as well", "team"],
  ["add my head chef to the alerts", "team"], ["how do I get my partner on the alert list", "team"],
  ["I want my business partner to get alerts", "team"], ["can two people get the alerts", "team"],
  ["my kitchen manager should also get texts", "team"], ["how do I add another person for alerts", "team"],
  ["put my sous chef on the texts", "team"], ["can the night porter get these texts", "team"],
  ["can my wife get the alerts too", "team"], ["how do I add someone to get the alarm texts", "team"],
  ["can my sous chef see the console", "addlogin"], ["how do I remove my sous chef from the alerts", "removeperson"],
  ["can my sous chef get the alerts but not me", "team|quiet|miss"],
  // A look around, for a visitor.
  ["can I poke around without an account", "demo"], ["can I poke around first", "demo|try"],
  ["is there somewhere I can click around", "demo|miss"], ["let me see it before signing up", "demo|try"],
  ["can I try the dashboard without registering", "demo|try"], ["show me what it looks like", "demo|miss"],
  ["can I explore it without giving my email", "demo|try"], ["just want to have a look around", "demo"],
  ["any way to see the console without an account", "demo"], ["can I test drive it", "demo|try|trial"],
  // Which fridge is the problem: the problem first, or one line.
  ["which fridge is the problem", { v: "status|miss", all: "status" }], ["which one is playing up", { v: "status|miss", all: "status|miss" }],
  ["which unit has the issue", { v: "status|miss", all: "status" }], ["which freezer is the problem", { v: "status|miss", all: "status" }],
  ["what's wrong with my fridges", { v: "status|miss", all: "status" }], ["is there a problem fridge", { v: "status|miss", all: "status" }],
  ["which fridge is acting up", { v: "status|miss", all: "status|miss" }], ["which cooler is bad", { v: "status|miss", all: "status|miss" }],
  // Close to these, and not ours: the honest note or the closer answer.
  ["can I see the temperature in fahrenheit on my phone", "celsius|mobile|miss"], ["what's the temperature outside", "miss"],
  ["what temp should chicken be cooked to", "miss"], ["what temperature does milk go off", "miss"],
  ["who has been told the wifi password", "miss"], ["is it closed on sundays", "miss"],
  ["what does the blue badge mean", "miss"], ["the fridge door won't close", "miss|door"],
  ["how do I open the walk-in door", "miss"], ["what should I do with the food from tuesday", "miss|food"],
  ["texts are working now?", "testalert|textsoff|miss"], ["what temperature is the walk-in set to", { v: "limits|status|miss", all: "limits|limit|status|miss" }],
  ["what's the limit on the dessert display", { v: "limit|limits|miss", all: "limit|limits|status" }], ["who has been told about the price change", "miss"],
  ["I'm free this afternoon, can you set it up for me", "miss|easy|connect"], ["how many fridges this month", "miss|sites"],
  ["what's the price this month", "price|miss"], ["can my sensor send humidity too", "miss"],
  ["what time zone are the alerts in", "miss"], ["can I see a graph of the dessert display", "history|miss"],
  ["this morning's delivery: is the food ok", { v: "food|miss", all: "food|miss" }],
];

const ROUND22_AT = ROUND21_AT;

test("3.45.0: round 22's table: today and the month, the sensor's scale, one unit's reading, who was told and the banners, never a confident wrong answer", async () => {
  assert.ok(ROUND22.length >= 200, String(ROUND22.length));
  const { wrong, asked, missed, right, confident } = await scoreScoped(ROUND22, ROUND22_AT);
  if (process.env.PILOT_SCORE) console.log(`ROUND22 ${right}/${asked} right, ${confident} confident wrong, ${missed} honest notes\n${wrong.join("\n")}`);
  assert.deepEqual(wrong, []);
});

// Round 22's unseen batch: written after the table above passed, scored
// once as it stood (CHANGELOG 3.45.0), then put right where it missed.
const ROUND22_UNSEEN = [
  // Earlier today and other days.
  ["was the alarm earlier today dealt with", { v: "miss", all: "week" }], ["this evening's freezer alert, who took it", { v: "miss", all: "week" }],
  ["did anything happen this afternoon", { v: "miss", all: "week" }], ["anything go off this morning?", { v: "miss", all: "week" }],
  ["thursday's temps for the pastry fridge please", "history"], ["where do I find last friday's readings", "history"],
  ["can you show sunday's fridge temperatures", "history"], ["temperatures from the weekend for the walk-in", "history|miss"],
  // The month.
  ["how many alarms this month", { v: "miss", all: "week" }], ["alerts in the past 30 days", { v: "miss", all: "week" }],
  ["what alerts did we get last month", { v: "miss", all: "week|miss" }], ["give me a monthly summary of alerts", { v: "miss|did", all: "week|did|proof|miss" }],
  // Celsius and Canada.
  ["our probes are celsius, will that work", "celsius"], ["the sensor sends numbers without saying C or F", "celsius|miss"],
  ["how do I change the display to celsius", "celsius|canada"], ["we're a canadian bakery, does it work here", "canada|cafe"],
  ["is 4 in celsius ok for a fridge", "reading|celsius"], ["do my readings have to be fahrenheit", "celsius"],
  // The door.
  ["does it text me when the door opens", "door"], ["staff open the freezer all the time, will it keep alarming", "door"],
  ["what if the door is opened for 10 minutes during a delivery", "door"], ["will the walk-in door opening wake me up", "door|quiet"],
  // One unit's reading.
  ["what's the pastry fridge reading", { v: "status|miss", all: "status" }], ["how cold is the dairy cooler right now", { v: "status|miss", all: "status" }],
  ["what temperature is the ice cream freezer at", { v: "status|miss", all: "status" }], ["give me the bar fridge temperature", { v: "status|miss", all: "status" }],
  ["what's the wine fridge at", { v: "status|miss", all: "status|miss" }], ["sauces fridge reading", { v: "status|miss", all: "status|miss" }],
  ["what is the grill fridge temperature now", { v: "status|miss", all: "status" }], ["how warm is the blast chiller", { v: "status|miss", all: "status" }],
  // The key, nothing showing.
  ["I entered the key and it still says waiting for its first reading", "noreadings"], ["sensor key is in but the card is empty", "noreadings"],
  ["I've connected the sensor but no data is coming in", "noreadings"], ["new sensor not showing anything", "noreadings"],
  // What to set.
  ["what should I set the walk-in freezer to", "limits"], ["what's the recommended fridge temperature", "limits"],
  ["what temperature do new fridges start at", "limits"], ["what setting should a display fridge have", "limits"],
  // Security.
  ["could my fridges get hacked", "security"], ["is it safe to put the sensor on our wifi", "security|miss"],
  ["can anyone switch my freezer off through your app", "security"], ["could someone change the readings afterwards", "security|miss"],
  ["how secure is the sensor", "security"], ["what stops someone faking a temperature", "security|miss"],
  // Who was told.
  ["who did the alert go to", { v: "whotold|miss", all: "whotold" }], ["has anyone been notified about the bakery fridge", { v: "whotold|miss", all: "whotold" }],
  ["who's been texted so far", { v: "whotold|miss", all: "whotold" }], ["did the alert reach Priya", { v: "whotold|miss", all: "whotold|miss" }],
  ["who has the bakery alert been sent to", { v: "whotold|miss", all: "whotold" }], ["was anyone told", { v: "whotold|miss", all: "whotold" }],
  // Closed by hand.
  ["what's closed by hand", "closedhand"], ["why would someone close an alert anyway", "closedhand"],
  ["what does close anyway do", "closedhand"], ["the log says closed by hand while still out of range", "closedhand"],
  // Texts off.
  ["why are my texts off", "textsoff"], ["texts off banner, what now", "textsoff"],
  ["the page says texts are not switched on, help", "textsoff|texts"], ["are texts off because I'm on the trial", "textsoff"],
  // Adding a person.
  ["can my business partner get alerts as well", "team"], ["I'd like my sous chef to get the texts", "team"],
  ["how can the manager also receive alerts", "team|miss"], ["get my chef on the text list", "team"],
  ["can both me and my husband get the alerts", "team|miss"], ["add another number for alerts", "team"],
  // A look around.
  ["can I see it without signing up", "demo|try"], ["can I click around a demo", "demo"],
  ["somewhere to explore before I sign up?", "demo|try"], ["is there a live demo", "demo"],
  // Which one is the problem.
  ["which freezer has a problem", { v: "status|miss", all: "status" }], ["which fridge is having issues", { v: "status|miss", all: "status" }],
  ["is any unit playing up", { v: "status|miss", all: "status|miss" }], ["what's wrong with the freezers", { v: "status|miss", all: "status" }],
  // Near misses: the honest note or the closer answer.
  ["what temperature should soup be held at", "miss"], ["is the office closed at the weekend", "miss"],
  ["how do I fix the walk-in door seal", "miss"], ["who has been told about the new plan", "miss"],
  ["can I set the fridge temperature from here", "security|miss|limit"], ["what temp is it in the kitchen", "miss|status"],
  ["what's the humidity in the walk-in", "miss|status"], ["is the thermometer accurate", "miss"],
  ["I put the probe in the walk-in, now what", "connect|noreadings|next|miss"], ["can my sous chef close alerts", "addlogin|closedhand|fixed|miss"],
];

test("3.45.0: round 22's unseen batch, scored once before it was put right, gets its answers too", async () => {
  assert.ok(ROUND22_UNSEEN.length >= 80, String(ROUND22_UNSEEN.length));
  const { wrong, asked, missed, right, confident } = await scoreScoped(ROUND22_UNSEEN, ROUND22_AT);
  if (process.env.PILOT_SCORE) console.log(`UNSEEN22 ${right}/${asked} right, ${confident} confident wrong, ${missed} honest notes\n${wrong.join("\n")}`);
  assert.deepEqual(wrong, []);
});

test("3.45.0: the reviewer's confident wrong answers and misses are put right, on the real demo account", async () => {
  // 3.49.0: on a pinned clock, in both the test and Pilot, so the day
  // boundary is the same whenever it runs (it failed between 00:00 and
  // 01:00 UTC, when "today" in UTC had only just begun).
  const unpin = pinClock(PINNED_NOW);
  try {
    const ask = async (chat, words) => { const got = chat.send(words); const topic = got.label ? chat.given.answeredTopic() : null; const text = got.text || got.note || ""; await chat.tick(); return { topic, text }; };
    const v = () => chatAt("/pricing", { signedIn: false });
    const demo = (o) => chatAt("/console", { overview: o || realDemo(), rotations: realRota() });
    // Nothing open now: the past is the past, never "No alert is open".
    const calm = realDemo();
    calm.incidents = calm.incidents.filter((i) => i.state === "resolved");
    calm.sensors.forEach((u) => { u.condition = { state: "ok" }; if (u.last_temperature_display > 41) u.last_temperature_display = 38.1; });
    const afternoon = await ask(demo(calm), "did anyone answer the alert from this afternoon");
    assert.equal(afternoon.topic, "week");
    assert.match(afternoon.text, /^No alert today\./);
    assert.doesNotMatch(afternoon.text, /No alert is open/);
    const today = await ask(demo(), "did anyone answer the alert from this afternoon");
    // 3.46.0: on the business's clock, this afternoon's alone, or the one
    // today said with when it was (the test runs at any hour).
    assert.match(today.text, /^(?:\*\*1 alert\*\* this afternoon:\n|Nothing this afternoon(?: yet)?; one this (?:morning|evening) at [^:]+:\d\d [AP]M[^:]*:\n)- \*\*Commissary \/ Prep fridge, bakery\*\*.*: open, nobody has answered yet/);
    // A weekday's readings: the log and that unit's History.
    const tuesday = await ask(demo(), "can I see last tuesday's temperatures for the salad fridge");
    assert.equal(tuesday.topic, "history");
    assert.match(tuesday.text, /^Tuesday's readings, or any day's: open \*\*Log for an inspector\*\*/);
    assert.match(tuesday.text, /For \*\*Old Mill \/ Prep fridge, salads\*\*, its \*\*History\*\* button on its card/);
    assert.doesNotMatch(tuesday.text, /No alert on/);
    // A sensor in Celsius is the sensor's scale; Canada is Canada.
    const celsius = await ask(demo(), "my sensor reports in celsius, is that a problem");
    assert.equal(celsius.topic, "celsius");
    assert.match(celsius.text, /^\*\*Celsius is fine, as long as the reading says so\.\*\*/);
    assert.match(celsius.text, /doesn't say C or F is held, never guessed/);
    assert.doesNotMatch(celsius.text, /Canad|US dollars/);
    assert.equal((await ask(v(), "does it work in canada")).topic, "canada");
    // The month is the month, with the proof report for a whole one.
    const month = await ask(demo(), "how many alerts this month");
    assert.equal(month.topic, "week");
    assert.match(month.text, /^\*\*\d+ alerts?\*\* this month:/);
    assert.doesNotMatch(month.text, /last 7 days/);
    assert.match(month.text, /\*\*proof of monitoring\*\* report/);
    // A door opened by a cook.
    const door = await ask(v(), "will the alarm go off every time a cook opens the door");
    assert.equal(door.topic, "door");
    assert.match(door.text, /^No\. A door opened for a minute doesn't alert anybody/);
    // One unit's reading, by its own name; a name nobody has, said so.
    const dessert = await ask(demo(), "what temp is the dessert display at");
    assert.equal(dessert.topic, "status");
    assert.match(dessert.text, /^\*\*Old Mill \/ Dessert display\*\* is at 37\.6°F now, under its 41°F limit\./);
    const sushi = await ask(demo(), "what's the sushi fridge at");
    assert.match(sushi.text, /^I can't find a unit or a location called “sushi fridge”/);
    assert.equal((await ask(v(), "what temp is the dessert display at")).text.startsWith("Sign in to see your fridges"), true);
    // The key in, nothing showing.
    const key = await ask(demo(), "I put the key in but nothing is showing");
    assert.equal(key.topic, "noreadings");
    assert.match(key.text, /The key on its own doesn't make a reading appear/);
    assert.match(key.text, /Waiting for its first reading/);
    // What to set: the limits it starts on, from the server's figures.
    const set = await ask(v(), "what should the walk-in be set to");
    assert.equal(set.topic, "limits");
    assert.match(set.text, /^Kryozyn doesn't set the unit's own thermostat: it watches each reading against a limit, and alerts on that\. \*\*A fridge: under 41°F\. A freezer: under 10°F\.\*\*/);
    // Security, as the code does it.
    const hack = await ask(v(), "can someone hack my fridge");
    assert.equal(hack.topic, "security");
    assert.match(hack.text, /^\*\*Nobody can change your fridge through Kryozyn: it only reads\.\*\*/);
    assert.match(hack.text, /its own key, which can only send readings for that one unit/);
    // Who the open alert reached, by first name, from its own rows.
    const told = await ask(demo(), "who has been told about this");
    assert.equal(told.topic, "whotold");
    assert.match(told.text, /^The alert on \*\*Commissary \/ Prep fridge, bakery\*\* \(.+\) was texted to \*\*Morgan\*\* \(a pretend text/);
    assert.doesNotMatch(told.text, /Hale|\+1 555/);
    // Closed by hand, texts off, someone else on the alerts, a look around.
    const hand = await ask(demo(), "what does closed by hand mean");
    assert.equal(hand.topic, "closedhand");
    assert.match(hand.text, /^\*\*Closed by hand\*\* means a person closed the alert/);
    assert.match(hand.text, /\*\*Close anyway\*\* closes it while it is still out of range/);
    const off = await ask(demo(), "texts are off");
    assert.equal(off.topic, "textsoff");
    assert.match(off.text, /^\*\*Texts are off on this server\*\*: its text service hasn't been set up by whoever runs it\. It isn't your plan/);
    assert.equal((await ask(demo(), "can my sous chef get these alerts too")).topic, "team");
    assert.equal((await ask(v(), "can my sous chef get these alerts too")).topic, "team");
    assert.equal((await ask(v(), "can I poke around without an account")).topic, "demo");
    // A visitor's miss offers what a visitor can use, never their fridges.
    const chat = v();
    chat.send("how do I make a sandwich");
    const offered = J(chat.given.chips(chat.given.screen()).map((c) => c.label));
    assert.ok(!offered.includes("Which fridges need me?"), offered.join(" / "));
    assert.ok(offered.length === 2, offered.join(" / "));
    await chat.tick();
    for (const words of ["is my walk-in temp ok", "what colour is the sensor"]) {
      const c = v();
      c.send(words);
      assert.ok(!c.given.chips(c.given.screen()).some((x) => x.label === "Which fridges need me?"), words);
      await c.tick();
    }
    // Which fridge is the problem, with none: one line, not fifteen.
    const none = await ask(demo(calm), "which fridge is the problem");
    assert.equal(none.text, "Nothing needs you right now: all 15 fridges are within their limits, and the other 5 too.");
    const one = await ask(demo(), "which fridge is the problem");
    assert.match(one.text, /^This one needs you:\n- \*\*Commissary \/ Prep fridge, bakery\*\* \(46\.5°F\)/);
    assert.match(one.text, /The other 19 are within their limits\./);
    assert.doesNotMatch(one.text, /, fine/);
  } finally {
    unpin();
  }
});

// ---------------------------------------------------------------- round 23 (3.46.0)
//
// Written before anything was changed, and scored as it stood (CHANGELOG
// 3.46.0): an alert that is over answered from that alert, never "No
// alert is open"; who an alert reached, by name and by day; an owner's
// own bakery, café or bar, never the pitch for that trade; this morning,
// this afternoon and this evening on the business's clock; why a text
// didn't come; and the misses (WhatsApp, the company, the sensors used,
// the site with the most alerts, a unit "set to" a figure, a food named).
// The demo's console here has the bakery alert closed by hand five
// minutes ago and the food thrown away, as the reviewer saw it.
const PAST = { v: "miss", all: "pastalert|week" };
const TOLD = { v: "whotold|miss", all: "whotold" };
const TODAY = { v: "miss", all: "week" };
const ROUND23 = [
  // An alert that is over, on a unit named: that alert, never the status.
  ["how long did it take us to respond to the bakery alert", PAST], ["was the old mill freezer alert our fault", PAST],
  ["how fast did we answer the walk-in freezer alert", PAST], ["how quickly did someone react to the bakery fridge alarm", PAST],
  ["how long did it take to answer the old mill alert", PAST], ["who caused the freezer alert at old mill", PAST],
  ["why did the bakery fridge alert go off", PAST], ["what caused the walk-in freezer to warm up", { v: "miss", all: "pastalert|week|miss" }],
  ["was it our fault the bakery fridge got warm", PAST], ["did we take too long to respond to the bakery alert", PAST],
  ["how long did the bakery fridge take to get answered", PAST], ["what happened with the old mill freezer alert", PAST],
  ["how did the bakery alert get closed", PAST], ["who closed the bakery fridge alert", PAST],
  ["why did the freezer at old mill go off on wednesday", PAST], ["what went wrong with the bakery fridge earlier", PAST],
  ["how long did the walk-in freezer stay warm", { v: "miss", all: "pastalert|week|alert" }], ["did someone deal with the old mill freezer quickly", PAST],
  ["how long before anyone responded to the bakery alert", PAST], ["who was at fault for the bakery fridge", PAST],
  ["what was the reason for the old mill freezer alert", PAST], ["was the door left open on the old mill freezer", { v: "miss", all: "pastalert|week|miss" }],
  ["how long did it take us to respond to the last alert", PAST], ["how fast did we react to the last alarm", PAST],
  ["what was our response time on the last alert", PAST], ["what's our average response time", { v: "miss", all: "pastalert|week|did|miss" }],
  ["how long did it take to respond to the alert on wednesday", PAST], ["why did the bakery alert happen", PAST],
  ["what caused the alert", { v: "miss", all: "pastalert|week|alert|miss" }], ["did we do something wrong with the bakery fridge", PAST],
  ["was the old mill freezer alert handled properly", PAST], ["the bakery alert, how long until someone answered", PAST],
  ["time to respond on the bakery fridge alert?", PAST], ["whose fault was the freezer alert", PAST],
  ["how did we respond to the old mill freezer problem", PAST], ["was the bakery fridge alert dealt with", PAST],
  ["has the old mill freezer alert been closed", { v: "miss", all: "pastalert|week|alarm" }], ["did the bakery fridge come back in range", { v: "miss", all: "pastalert|week|status" }],
  ["when did the bakery alert start", { v: "miss", all: "pastalert|week|alarm|alert" }], ["when was the last alert", PAST],
  ["when did the old mill freezer last alarm", PAST], ["how long ago was the last alert", PAST],
  ["what time did the bakery alert go off", { v: "miss", all: "pastalert|week|alarm|alert" }], ["what note was left on the old mill alert", { v: "miss", all: "pastalert|week|miss" }],
  ["what did priya write about the freezer alert", { v: "miss", all: "pastalert|week|miss" }], ["was the food kept after the old mill alert", { v: "food|miss", all: "food|pastalert|week" }],
  ["how long was the old mill freezer out of range", { v: "miss", all: "pastalert|week|alert" }], ["did anyone answer the old mill freezer alert in time", PAST],
  ["were we slow on the bakery alert", PAST], ["who answered the old mill freezer alert", { v: "miss|alert", all: "pastalert|week" }],
  ["how long did the bakery fridge alert stay open", PAST], ["why did the walk-in freezer alarm on wednesday", PAST],
  ["did the old mill freezer alert get sorted", PAST], ["how was the old mill alert closed", PAST],
  // The same units, now: what they are now.
  ["is the bakery alert still open", { v: "status|miss|alarm|warm", all: "alarm|alert|status|pastalert" }], ["is the old mill freezer alarming right now", { v: "status|miss|alarm|warm", all: "alarm|status" }],
  ["is the bakery fridge warm now", { v: "status|miss|alarm|warm", all: "status|alarm|alert" }], ["is there an alert on the bakery fridge right now", { v: "status|miss|alarm|warm", all: "alarm|alert|status" }],
  ["is the old mill freezer ok now", { v: "status|miss", all: "status" }], ["what's the bakery fridge at right now", { v: "status|miss", all: "status" }],
  // Who an alert reached.
  ["which of my staff got notified about the bakery problem", TOLD], ["which of my people were told about the bakery fridge", TOLD],
  ["what staff got texted about the old mill freezer", TOLD], ["which of my team got the alert", TOLD],
  ["which staff were alerted", TOLD], ["did Priya get the text", TOLD],
  ["did priya get the alert", TOLD], ["did Morgan get the text about the bakery fridge", TOLD],
  ["did Ade get alerted about the freezer", TOLD], ["was anyone notified today", TOLD],
  ["was anybody texted today", TOLD], ["has anyone been notified today", TOLD],
  ["who got notified this afternoon", { v: "whotold|miss", all: "whotold|week" }], ["who was told about the alert this morning", { v: "whotold|miss", all: "whotold|week" }],
  ["did my manager get the text", { v: "whotold|miss", all: "whotold|miss" }], ["did everyone get the alert", TOLD],
  ["who received the bakery alert", TOLD], ["which people got the text about the freezer at old mill", TOLD],
  ["did the whole team get the bakery alert", TOLD], ["were my staff told about the bakery fridge", TOLD],
  ["did the alert go to Priya", TOLD], ["did anyone else get told", TOLD],
  ["priya says she never got a text about the alert", { v: "delivery|whotold|miss", all: "delivery|whotold" }], ["which numbers got the alert", TOLD],
  ["how many people were texted about the bakery fridge", TOLD], ["was I notified about the bakery alert", TOLD],
  ["did I get texted about the freezer", TOLD], ["what members of staff got the bakery alert", TOLD],
  ["did the bakery alert reach anyone", TOLD], ["who was notified on wednesday", { v: "whotold|miss", all: "whotold|week" }],
  ["which of my employees got the alarm text", TOLD], ["were any of my team notified", TOLD],
  ["has priya been told", TOLD], ["was the team alerted about the old mill freezer", TOLD],
  // An owner's own bakery, café or bar: never the pitch for the trade.
  ["is the bakery fridge ok", { v: "status|miss", all: "status" }], ["is the bar fridge cold enough", { v: "status|miss", all: "status" }],
  ["bakery fridge temp", { v: "status|miss", all: "status" }], ["our bakery fridge keeps alarming", { v: "alarm|warm|miss", all: "alarm|week|pastalert" }],
  ["what's wrong with the bakery fridge", { v: "status|miss", all: "status|alarm" }], ["how is the bakery fridge", { v: "status|miss", all: "status" }],
  ["check the bakery fridge for me", { v: "status|miss", all: "status|miss" }], ["our bar freezer alarm went off", { v: "alarm|warm|miss", all: "alarm|week|pastalert|miss" }],
  ["the bar fridge at harbourside, is it ok", { v: "status|miss", all: "status" }], ["is anything wrong at my bakery", { v: "miss|cafe", all: "status|miss" }],
  ["do my bakery staff get the alerts", { v: "team|miss", all: "team|whotold|miss" }], ["which of my bakery staff got the text", TOLD],
  ["did the bakery get an alert today", { v: "miss", all: "week|whotold" }], ["bakery problem today?", { v: "miss", all: "week|status|miss" }],
  ["any alerts for my bakery this week", { v: "miss", all: "week" }], ["who on my team handles the bakery fridge", { v: "team|miss", all: "team|oncall|miss" }],
  ["my café's fridge was warm earlier", { v: "miss", all: "week|miss" }], ["the café fridge alert, who got it", { v: "whotold|miss", all: "whotold|miss" }],
  ["is my bar's freezer alright", { v: "status|miss", all: "status|miss" }], ["the bakery fridge had a problem, who knew", { v: "whotold|miss", all: "whotold|pastalert|week" }],
  ["was my bakery's fridge alert our fault", PAST], ["what happened to the bakery problem", PAST],
  ["bakery alert", { v: "miss|cafe|alarm|warm", all: "alarm|alert|pastalert|week" }], ["the bakery is too warm", { v: "miss|status|alarm|warm", all: "status|alarm|alert" }],
  // Visitors asking about a trade still get it.
  ["do you do anything for bakeries", "cafe"], ["would this suit a café", "cafe|plan"],
  ["I run a bakery, is it for me", "cafe"], ["do you work with bakeries", "cafe"],
  // This morning, this afternoon, this evening: the day's alerts on the business's clock.
  ["did anything happen this morning", TODAY], ["did the alert this morning get sorted out", TODAY],
  ["anything this morning?", TODAY], ["were there any alerts this morning", TODAY],
  ["any alarms this afternoon", TODAY], ["what happened this evening", TODAY],
  ["was there an alert this evening", TODAY], ["did any fridge go off this morning", TODAY],
  ["anything go wrong this afternoon", TODAY], ["how many alerts this afternoon", TODAY],
  ["did the walk-in alarm this evening", TODAY], ["did anyone respond to this morning's alert", TODAY],
  ["this morning's alarms", TODAY], ["what alerts came in this afternoon", TODAY],
  ["tell me about this afternoon's alert", TODAY], ["did the freezer alert this evening get answered", TODAY],
  ["anything I missed this morning", { v: "miss", all: "week|miss" }], ["morning alerts?", { v: "miss", all: "week|miss" }],
  ["any problems this evening", TODAY], ["what went off this morning", TODAY],
  ["were any fridges warm this afternoon", TODAY], ["alerts from this morning", TODAY],
  // Why a text didn't come.
  ["why didn't i get a text when i pressed send a test", { v: "testfail|miss", all: "testfail" }], ["i pressed send a test alert but nothing came", { v: "testfail|miss", all: "testfail" }],
  ["the test text never arrived", { v: "testfail|miss", all: "testfail" }], ["why did my test alert not come through", { v: "testfail|miss", all: "testfail" }],
  ["no text after sending a test", { v: "testfail|miss", all: "testfail" }], ["sent a test and got nothing", { v: "testfail|miss", all: "testfail" }],
  ["my phone didn't get the test", { v: "testfail|miss", all: "testfail" }], ["test alert didn't work", { v: "testfail|miss", all: "testfail" }],
  ["test message not received", { v: "testfail|miss", all: "testfail" }], ["why no test text", { v: "testfail|miss", all: "testfail" }],
  ["why didn't I get the alert text", { v: "delivery|miss", all: "delivery" }], ["why did I not get a text about the bakery fridge", { v: "delivery|miss", all: "delivery|whotold" }],
  ["why didn't Priya get a text", { v: "delivery|whotold|miss", all: "delivery|whotold" }], ["why no text for the bakery alert", { v: "delivery|miss", all: "delivery|whotold" }],
  ["why didn't anyone get texted", { v: "delivery|miss", all: "delivery" }], ["why didn't it call me", "whycall"],
  ["why didn't my staff get the alert", { v: "delivery|whotold|miss", all: "delivery|whotold" }], ["why didn't the alert come straight away", "wait|speed|miss"],
  ["why didn't the freezer alarm go off", { v: "miss|warm", all: "miss|alarm|pastalert|week|wait" }], ["how come I never got a text", { v: "delivery|miss", all: "delivery" }],
  // The misses, answered from what the code does.
  ["can i get the alerts on whatsapp", "channels"], ["do you support whatsapp", "channels"],
  ["can alerts go to telegram", "channels"], ["whatsapp instead of sms?", "channels"],
  ["can it send to signal or whatsapp", "channels"], ["can you message me on facebook messenger", "channels"],
  ["is there a whatsapp option", "channels"], ["alerts by whatsapp", "channels"],
  ["is this a real company, who's behind it", "company"], ["who's behind kryozyn", "company"],
  ["who makes this", "company"], ["who owns kryozyn", "company"],
  ["is kryozyn legit", "company"], ["what company is this", "company"],
  ["are you a real business", "company"], ["who made this app", "company"],
  ["how many sensors am I using", { v: "miss", all: "usage" }], ["how many sensors am i using out of my plan", { v: "miss", all: "usage" }],
  ["how many units have I got left on my plan", { v: "miss|trial|plan", all: "usage" }], ["how many more sensors can I add", { v: "miss|trial|addunit", all: "usage|trial" }],
  ["am I near my sensor limit", { v: "miss", all: "usage" }], ["how many sensors have I used", { v: "miss", all: "usage" }],
  ["how many sensors do I have", { v: "miss", all: "usage|sites" }], ["sensors used so far", { v: "miss", all: "usage" }],
  ["which site has the most problems", { v: "miss", all: "worstsite" }], ["which location has had the most alerts", { v: "miss", all: "worstsite" }],
  ["what's our worst site", { v: "miss", all: "worstsite" }], ["which restaurant has the most alarms", { v: "miss", all: "worstsite" }],
  ["where do most of our alerts happen", { v: "miss", all: "worstsite" }], ["which kitchen has the most issues", { v: "miss", all: "worstsite" }],
  ["which site alarms the most", { v: "miss", all: "worstsite" }], ["most alerts by location", { v: "miss", all: "worstsite" }],
  ["set the walk-in to 38", "limit"], ["set the bakery fridge to 39", "limit"],
  ["change the walk-in to 36 degrees", "limit"], ["put the dessert display at 40", "limit"],
  ["set the freezer to 5", "limit"], ["can you set the walk-in cooler to 38", "limit"],
  ["is the custard safe", "food"], ["is it safe to use the custard from the bakery fridge", "food"],
  ["can we still serve the cream cakes from the bakery fridge", "food"], ["is the milk in the walk-in ok", "food"],
  ["are the sandwiches safe after the alert", "food"], ["is the chicken in the walk-in still good", "food"],
  ["should I bin the custard", "food"], ["can I use the dairy from the bakery fridge", "food"],
  ["is the ice cream ok after the freezer alert", "food"], ["is the cheesecake still ok to sell", "food"],
];

["pastalert", "usage", "worstsite"].forEach((id) => SIGNED_IN_ONLY.add(id));
const ROUND23_AT = {
  v: () => chatAt("/pricing", { signedIn: false }),
  o: () => chatAt("/today", { overview: realDemo() }),
  t: () => chatAt("/console", { overview: bigOverview({ trial: true }) }),
  d: () => chatAt("/console", { overview: realDemo({ closedByHand: true }), rotations: realRota() }),
};

test("3.46.0: round 23's table: an alert that is over, who was told, an owner's own bakery, the time of day and why no text, never a confident wrong answer", async () => {
  assert.ok(ROUND23.length >= 200, String(ROUND23.length));
  const { wrong, asked, missed, right, confident } = await scoreScoped(ROUND23, ROUND23_AT);
  if (process.env.PILOT_SCORE) console.log(`ROUND23 ${right}/${asked} right, ${confident} confident wrong, ${missed} honest notes\n${wrong.join("\n")}`);
  assert.deepEqual(wrong, []);
});

// Round 23's unseen batch: written after the table above passed, scored
// once as it stood (CHANGELOG 3.46.0), then put right where it missed.
const ROUND23_UNSEEN = [
  // An alert that is over.
  ["how quick were we on the old mill freezer alert", PAST], ["who dealt with the walk-in freezer alert at old mill", PAST],
  ["was the bakery alert closed by the right person", { v: "miss|closedhand", all: "pastalert|week|closedhand" }], ["how long did we leave the bakery fridge alert", PAST],
  ["what was the cause of the bakery fridge warming", PAST], ["is it our fault the freezer warmed up", { v: "miss", all: "pastalert|week|miss" }],
  ["how did the old mill freezer alert end", PAST], ["did Priya sort out the freezer alert", PAST],
  ["what time was the old mill freezer alert closed", PAST], ["how long was the bakery alert open for", PAST],
  ["who should we blame for the bakery fridge", { v: "miss", all: "pastalert|week|miss" }], ["the last alert, what happened", PAST],
  // Now, not the past.
  ["is the bakery fridge back to normal", { v: "status|miss", all: "status|alarm|pastalert" }], ["is the old mill freezer fine at the moment", { v: "status|miss", all: "status" }],
  ["bakery fridge status", { v: "status|miss", all: "status" }], ["is anything alarming right now", { v: "status|miss", all: "status|alarm|alert" }],
  // Who an alert reached.
  ["which members of my team got texted", TOLD], ["did ade get a text", TOLD],
  ["did morgan receive the alert", TOLD], ["were any staff told about the old mill freezer", TOLD],
  ["has the team been notified about the bakery fridge", TOLD], ["who did the bakery fridge alert text", TOLD],
  ["did anybody get notified this morning", { v: "whotold|miss", all: "whotold|week" }], ["was anyone alerted today", TOLD],
  ["which of my chefs got the alert", TOLD], ["how many staff got the freezer text", TOLD],
  ["did the text reach Priya", TOLD], ["who got the alert about the bakery", TOLD],
  // An owner's own bakery, café or bar.
  ["any issues with the bakery fridge", { v: "status|miss", all: "status|alarm|miss" }], ["is the bakery fridge too warm", { v: "status|miss|alarm|warm", all: "status|alarm|alert" }],
  ["my bakery fridge alert", { v: "miss|alarm|warm", all: "alarm|alert|pastalert|week" }], ["is my bar fridge cold", { v: "status|miss", all: "status" }],
  ["did my bakery fridge alert today", { v: "miss", all: "week|pastalert" }], ["what's up with my bakery fridge", { v: "status|miss", all: "status|alarm" }],
  ["do you cover bars", "cafe|sector|miss"], ["is it good for a pub", "cafe|miss"],
  // The time of day.
  ["did anything go off this afternoon", TODAY], ["anything happen this evening?", TODAY],
  ["were there problems this morning", TODAY], ["was the bakery fridge alarm this afternoon dealt with", TODAY],
  ["any texts this morning", { v: "miss", all: "week|whotold" }], ["what alerts this evening", TODAY],
  ["did we have an alert this morning", TODAY], ["was anything out of range this evening", TODAY],
  // Why a text didn't come.
  ["I sent a test but my phone got nothing", { v: "testfail|miss", all: "testfail" }], ["the test alert hasn't arrived", { v: "testfail|miss", all: "testfail" }],
  ["why isn't the test text coming", { v: "testfail|miss", all: "testfail" }], ["test sms not arriving", { v: "testfail|miss", all: "testfail" }],
  ["why didn't my phone get the alert", { v: "delivery|miss", all: "delivery" }], ["why wasn't I texted about the bakery fridge", { v: "delivery|miss", all: "delivery|whotold" }],
  ["why didn't Morgan get a text", { v: "delivery|whotold|miss", all: "delivery|whotold" }], ["how come nobody got texted", { v: "delivery|miss", all: "delivery" }],
  // WhatsApp and the like.
  ["can I have whatsapp notifications", "channels"], ["do alerts work with telegram", "channels"],
  ["send alerts to whatsapp group", "channels"], ["can the alerts come through messenger", "channels"],
  // The company.
  ["is kryozyn a real company", "company"], ["who is the company behind this", "company"],
  ["is this legit", "company"], ["who built kryozyn", "company"],
  // The sensors used.
  ["how many sensors are we using", { v: "miss", all: "usage" }], ["how many units am I using", { v: "miss", all: "usage" }],
  ["how close am I to my sensor limit", { v: "miss", all: "usage" }], ["how many sensors left on my plan", { v: "miss|trial", all: "usage" }],
  // The location with the most alerts.
  ["which location has the most problems", { v: "miss", all: "worstsite" }], ["which of my sites has the most alerts", { v: "miss", all: "worstsite" }],
  ["where are most of the alarms", { v: "miss", all: "worstsite|miss" }], ["which branch has the worst record", { v: "miss", all: "worstsite" }],
  // A unit set to a figure.
  ["set the dairy cooler to 37", "limit"], ["put the walk-in on 36", "limit"],
  ["change the bar fridge to 39 degrees", "limit"], ["set the ice cream freezer to -5", "limit"],
  // A food named.
  ["is the cream still ok", "food"], ["can I still use the yoghurt", "food"],
  ["should I throw out the chicken from the walk-in", "food"], ["are the cakes in the bakery fridge safe", "food"],
  ["is the cheese in the dairy cooler ok to serve", "food"], ["is the fish safe after the alert", "food"],
  // Close to these, and not ours: the honest note or the closer answer.
  ["what temperature should custard be kept at", "limits|miss"], ["how long does cream last in the fridge", "miss"],
  ["who is the owner of this account", "miss|addlogin|company"], ["can I get alerts on my smartwatch", "miss|app|mobile|channels"],
];

test("3.46.0: round 23's unseen batch, scored once before it was put right, gets its answers too", async () => {
  assert.ok(ROUND23_UNSEEN.length >= 80, String(ROUND23_UNSEEN.length));
  const { wrong, asked, missed, right, confident } = await scoreScoped(ROUND23_UNSEEN, ROUND23_AT);
  if (process.env.PILOT_SCORE) console.log(`UNSEEN23 ${right}/${asked} right, ${confident} confident wrong, ${missed} honest notes\n${wrong.join("\n")}`);
  assert.deepEqual(wrong, []);
});

// A moment today at this hour and minute on a zone's own clock, as an ISO
// time (the test runs on any day, in any season).
function todayAt(zone, hour, minute) {
  const parts = (d) => Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric",
    hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(d).map((x) => [x.type, Number(x.value)]));
  const p = parts(new Date());
  let t = Date.UTC(p.year, p.month - 1, p.day, hour, minute);
  for (let k = 0; k < 3; k += 1) {
    const q = parts(new Date(t));
    t += ((hour - (q.hour % 24)) * 60 + (minute - q.minute)) * 60000 + (Date.UTC(p.year, p.month - 1, p.day) - Date.UTC(q.year, q.month - 1, q.day));
  }
  return new Date(t).toISOString();
}

test("3.46.0: the reviewer's confident wrong answers and misses are put right, on the real demo account", async () => {
  // 3.49.0: on a pinned clock, in both the test and Pilot, so the day
  // boundary is the same whenever it runs (it failed between 00:00 and
  // 01:00 UTC, when "today" in UTC had only just begun).
  const unpin = pinClock(PINNED_NOW);
  try {
    const ask = async (chat, words) => { const got = chat.send(words); const topic = got.label ? chat.given.answeredTopic() : null; const text = got.text || got.note || ""; await chat.tick(); return { topic, text }; };
    const v = () => chatAt("/pricing", { signedIn: false });
    const demo = (o, more) => chatAt("/console", { overview: o || realDemo({ closedByHand: true }), rotations: realRota(), ...(more || {}) });
    // An alert that is over: its own story, never "No alert is open... check the door".
    const respond = await ask(demo(), "how long did it take us to respond to the bakery alert");
    assert.ok(["week", "pastalert"].includes(respond.topic), respond.topic);
    assert.match(respond.text, /^\*\*Commissary \/ Prep fridge, bakery\*\*, [^(]+\(worst 46\.5°F\): closed by hand while still out of range at 46\.5°F, food thrown away\./);
    assert.match(respond.text, /\*\*Morgan\*\* closed it at [^,]+, 55 minutes after it opened, with the reason “Called for a repair”/);
    assert.doesNotMatch(respond.text, /No alert is open|Check the door/);
    const fault = await ask(demo(), "was the old mill freezer alert our fault");
    assert.match(fault.text, /^\*\*Old Mill \/ Walk-in freezer\*\*, .*: closed by hand once back in range, answered in 7 minutes, food kept\./);
    assert.match(fault.text, /It was answered by \*\*Priya\*\*\./);
    assert.match(fault.text, /What was written on it \(\*\*Priya\*\*\): “Door left ajar after the morning delivery/);
    assert.match(fault.text, /Pilot can't say why it happened or whose fault it was/);
    assert.doesNotMatch(fault.text, /No alert is open|(?:not |was )(?:your|our) fault|Lund|Hale/);
    const open = await ask(chatAt("/today", { overview: realDemo() }), "how long did it take us to respond to the bakery alert");
    assert.match(open.text, /: open, nobody has answered yet\./);
    assert.match(open.text, /Press \*\*I'm on it\*\*/);
    // "Is the old mill freezer alarming right now" is now: never the story.
    assert.match((await ask(demo(), "is the old mill freezer alarming right now")).text, /^No alert is open on \*\*Old Mill \/ Walk-in freezer\*\*/);
    // A signed-in owner's own bakery: who was told, never the pitch.
    const staff = await ask(demo(), "which of my staff got notified about the bakery problem");
    assert.equal(staff.topic, "whotold");
    assert.match(staff.text, /was texted to \*\*Morgan\*\* \(a pretend text/);
    assert.doesNotMatch(staff.text, /watched the same way|restaurant plan|See prices/);
    assert.equal((await ask(demo(), "do you do anything for bakeries")).topic, "cafe");
    assert.equal((await ask(v(), "do you do anything for bakeries")).topic, "cafe");
    // A person by first name, from the alerts' own rows.
    const priya = await ask(demo(), "did priya get the text");
    assert.equal(priya.topic, "whotold");
    assert.match(priya.text, /^\*\*No: Priya wasn't texted\*\* about \*\*Commissary \/ Prep fridge, bakery\*\* \([^)]+\)\. It went to Morgan \(a pretend text/);
    assert.match(priya.text, /With your rotation, an alert is texted to whoever is on call then/);
    assert.match(priya.text, /Priya was texted for \*\*Old Mill \/ Walk-in freezer\*\*/);
    assert.doesNotMatch(priya.text, /Lund|\+1 555/);
    assert.match((await ask(demo(), "did morgan get the text")).text, /^\*\*Yes: Morgan was texted\*\* about \*\*Commissary \/ Prep fridge, bakery\*\*/);
    // Who was told today, and with nothing today, said so.
    const today = await ask(demo(), "was anyone notified today");
    assert.equal(today.topic, "whotold");
    assert.match(today.text, /^The alert today, on \*\*Commissary \/ Prep fridge, bakery\*\*/);
    const calm = realDemo({ closedByHand: true });
    calm.incidents = calm.incidents.filter((i) => i.sensor_id !== "COM-PREP-2");
    assert.match((await ask(demo(calm), "was anyone notified today")).text, /^No alert today, so nobody has been told about one\./);
    // This morning, on the business's clock: a 1:11 PM alert is the afternoon's.
    Words.setZone("America/Chicago");
    try {
      const noon = realDemo({ closedByHand: true });
      noon.incidents.find((i) => i.sensor_id === "COM-PREP-2").opened_at = todayAt("America/Chicago", 13, 11);
      const morning = await ask(demo(noon), "did anything happen this morning");
      assert.equal(morning.topic, "week");
      assert.match(morning.text, /^Nothing this morning; one this afternoon at 1:11 PM C[SD]T:\n- \*\*Commissary \/ Prep fridge, bakery\*\*, 1:11 PM C[SD]T/);
      assert.match((await ask(demo(noon), "any alarms this afternoon")).text, /^\*\*1 alert\*\* this afternoon:\n- \*\*Commissary \/ Prep fridge, bakery\*\*, 1:11 PM C[SD]T/);
      assert.match((await ask(demo(noon), "was there an alert this evening")).text, /^Nothing this evening(?: yet)?; one this afternoon at 1:11 PM C[SD]T/);
      assert.match((await ask(demo(noon), "who was told about the alert this morning")).text, /^No alert this morning, so nobody has been told about one\./);
  } finally {
    Words.setZone(null);
  }
  // Why no text after Send a test: texts off is why; with them on, what to check.
  const off = await ask(demo(undefined, { textsOff: true }), "why didn't i get a text when i pressed send a test");
  assert.equal(off.topic, "testfail");
  assert.match(off.text, /^\*\*Because texts are off on this server\*\*: a test is recorded, but nobody's phone gets it/);
  const on = await ask(demo(undefined, { textsOff: false }), "why didn't i get a text when i pressed send a test");
  assert.match(on.text, /^Texts are on for this server, so the test went to the phone network\. What to check:\n- \*\*The result under the button\.\*\*/);
  assert.match(on.text, /\*\*That you are on the list\.\*\*/);
  assert.doesNotMatch(on.text, /^Press \*\*Send a test alert\*\*/);
  assert.match((await ask(demo(undefined, { textsOff: true }), "why didn't I get the alert text")).text, /^\*\*Because texts are off on this server\*\*/);
  // The misses, answered from what the code does.
  const whatsapp = await ask(v(), "can i get the alerts on whatsapp");
  assert.equal(whatsapp.topic, "channels");
  assert.match(whatsapp.text, /^\*\*No WhatsApp, Telegram, Signal or Messenger\.\*\* Alerts go out as ordinary text messages/);
  assert.match(whatsapp.text, /\*\*Slack\*\*, \*\*Microsoft Teams\*\*, \*\*PagerDuty\*\*/);
  const company = await ask(v(), "is this a real company, who's behind it");
  assert.equal(company.topic, "company");
  assert.match(company.text, /^\*\*Kryozyn is a product of MTRX Horizyn\*\*, which also makes OmniArmor, a food-safety checklist app\./);
  assert.match(company.text, /\(\/legal\)[\s\S]*\(\/verify\)/);
  const used = await ask(demo(), "how many sensors am i using out of my plan");
  assert.equal(used.topic, "usage");
  assert.match(used.text, /^\*\*20 sensors in use, of 50 your account allows\.\*\*/);
  assert.match(used.text, /Juniper Commissary 7, Juniper Harbourside 7, Juniper Old Mill 6, all within the 10\./);
  assert.match((await ask(chatAt("/console", { overview: bigOverview({ trial: true }) }), "how many sensors am i using")).text, /The free trial takes up to 5/);
  const worst = await ask(demo(), "which site has the most problems");
  assert.equal(worst.topic, "worstsite");
  assert.match(worst.text, /^\*\*A tie\*\*: Juniper Commissary and Juniper Old Mill, with 1 alert each in the last 30 days\.\n- Juniper Commissary: 1\n- Juniper Old Mill: 1\n- Juniper Harbourside: 0/);
  const set = await ask(demo(), "set the walk-in to 38");
  assert.equal(set.topic, "limit");
  assert.match(set.text, /^Kryozyn can't change a unit's own temperature: it only reads, and the thermostat is set on the unit itself\. To be alerted above 38° instead, change its limit\./);
  assert.match(set.text, /type 38 under \*\*Text us if it goes over\*\*/);
  const custard = await ask(chatAt("/today", { overview: realDemo() }), "is it safe to use the custard from the bakery fridge");
  assert.equal(custard.topic, "food");
  assert.match(custard.text, /^Kryozyn can't tell you whether the custard is safe: it reads the air in the fridge, not the food\. Your own food safety rules decide/);
  assert.match(custard.text, /\*\*Commissary \/ Prep fridge, bakery\*\* went out of range at .* for 1 hour/);
  assert.match(custard.text, /not a ruling/);
  assert.match((await ask(demo(), "is the custard safe")).text, /^Kryozyn can't tell you whether the custard is safe/);
  assert.equal((await ask(demo(), "is the pastry fridge ok")).topic, "status");
  // The food kept: an estimate, with what it is made of.
  const kept = realDemo({ closedByHand: true });
  kept.roi.detail.forEach((r) => { if (r.caught_failure) r.stock_kind = "walk-in freezer"; });
  const saved = await ask(demo(kept), "how much food have we saved");
  assert.match(saved.text, /^\*\*An estimate: about \$4,000 of food kept in the last 30 days\.\*\* It is 1 alert × \$4,000, what a typical walk-in freezer holds, counted for each alert closed with the food recorded as kept\. It is not a count of your own stock/);
  assert.doesNotMatch(saved.text, /× the subscription|8\.9/);
  } finally {
    unpin();
  }
});

//
// Round 24. Every review found about four new confident wrong answers of
// one kind: an answer fired on a loose word match although the question
// asked something else ("which of our three sites has the most trouble"
// got "Yes... press Add site"; "which fridge was the warmest overnight"
// got the warmest now). So since 3.47.0 every answer has a fit: the cue a
// question must carry for that answer to make sense (FITS in
// static/pilot-kryozyn.js), checked last, after the pick. A pick that
// doesn't fit gives way to the next candidate that does, or to the honest
// note. Written before anything was changed, and scored as it stood
// (CHANGELOG 3.47.0).
const WORST = { v: "miss", all: "worstsite" };
const HIST = { v: "miss|history", all: "history" };
const LIM = { v: "limitnow|limits|miss", all: "limitnow" };
const ROLE = { v: "miss", all: "canrole" };
const NOWS = { v: "status|miss", all: "status" };
const DEMO_PEOPLE = [{ name: "Morgan", role: "owner" }, { name: "Priya", role: "operator" }, { name: "Theo", role: "viewer" }];
const ROUND24 = [
  // The site with the most alerts, however it's put.
  ["which of our three sites has the most trouble", WORST], ["which of our 3 sites has the most trouble", WORST],
  ["out of our three locations which one has the most problems", WORST], ["which of the three restaurants alarms the most", WORST],
  ["which site gives us the most grief", WORST], ["which location is the most trouble", WORST],
  ["so which of our sites is the worst for alerts", WORST], ["which branch has had the most alarms lately", WORST],
  ["of all our kitchens which one alerts the most", WORST], ["which site is causing the most trouble please", WORST],
  ["which of our sites has had the most alerts this month", WORST], ["what site has the most trouble with fridges", WORST],
  ["which one of our locations keeps having problems", WORST], ["which of my restaurants has the worst record", WORST],
  ["where do we get the most alerts, which site", WORST], ["our three sites, which is worst", WORST],
  // Our three sites, asked something else: never "press Add site".
  ["do our three sites share one bill", { v: "miss|price|bill", all: "bill|miss" }], ["can all three of our sites have different limits", "limit|miss"],
  ["how many fridges at each of our three sites", { v: "miss", all: "sites" }], ["are all our sites ok right now", { v: "status|miss", all: "status|miss" }],
  ["what do our three sites cost a month", { v: "miss|price|quote", all: "bill|quote|miss" }], ["who gets the alerts at each of our sites", "team|miss|sitescope"],
  ["can a manager see only one of our sites", "sitescope"], ["we have three sites, do we need three plans", "price|plan|miss|addsite"],
  // The past: never the current status.
  ["which fridge was the warmest overnight", plus(HIST, "overnight")], ["which unit was warmest last night", plus(HIST, "overnight")],
  ["what was the warmest fridge yesterday", HIST], ["how warm did the walk-in get overnight", plus({ v: "miss|history", all: "history|week" }, "overnight")],
  ["how cold did the freezer get last night", HIST], ["what was the bakery fridge at yesterday", HIST],
  ["what temp was the walk-in at 3am", HIST], ["what was the walk-in freezer at harbourside at 6am", HIST],
  ["was the dessert display warm overnight", plus({ v: "miss|history", all: "history|week" }, "overnight")], ["what were the readings overnight", plus(HIST, "overnight")],
  ["how did the freezers do last night", { v: "miss|history", all: "history|week" }], ["show me last night's temperatures", plus(HIST, "overnight")],
  ["what was the highest temperature in the walk-in this week", { v: "miss|history", all: "history|week" }], ["which freezer was the coldest yesterday", HIST],
  ["hottest fridge overnight?", plus(HIST, "overnight")], ["what did the bakery fridge read at midnight", HIST],
  ["how high did the bakery fridge go yesterday afternoon", HIST], ["what was the temperature in the dairy cooler at 7 this morning", HIST],
  ["could you tell me what the walk-in was at last night please", HIST], ["what was the warmest any fridge got this week", { v: "miss|history", all: "history|week" }],
  // Now: the status, with its cue.
  ["is the walk-in ok now", NOWS], ["how warm is the walk-in right now", NOWS], ["what's the dessert display at", NOWS],
  ["which fridge is warmest right now", { v: "miss", all: "warmest" }], ["what's the warmest fridge at the moment", { v: "miss", all: "warmest" }],
  ["is everything ok at the moment", NOWS], ["is the bakery fridge back to normal now", NOWS],
  ["hey, is the dessert display ok please", NOWS], ["sorry to bother you but is the walk-in cooler alright", NOWS],
  // The limit and the wait: never the reading now.
  ["how warm can the walk-in get before you text me", LIM], ["how warm can the bakery fridge get before it alerts", LIM],
  ["how cold can the freezer get before you warn us", LIM], ["at what temperature will you text me about the walk-in", LIM],
  ["what's the limit on the walk-in cooler", { v: "limitnow|limits|limit|miss", all: "limit|limitnow" }], ["what temperature does the dessert display alarm at", LIM],
  ["how warm is too warm for the walk-in before you text", LIM], ["when will you text me about the bakery fridge, at what temp", LIM],
  ["how hot can the walk-in get before an alert", LIM], ["what's the most the walk-in can read before you message me", LIM],
  ["how warm can a fridge get before you text me", { v: "limitnow|limits", all: "limitnow|limits" }], ["how high can the freezer go before it alarms", LIM],
  ["before you text me, how warm does the walk-in have to get", LIM], ["what reading sets off an alert on the walk-in", LIM],
  ["how long can the walk-in be warm before you text me", { v: "limitnow|limits|wait|door|miss", all: "limitnow|wait|door" }], ["what's the alarm temperature for the dairy cooler", LIM],
  // How long the records are kept.
  ["how long do you hang on to the temperature records", "retention"], ["how long do you keep the readings", "retention"],
  ["how long are the temperature logs stored", "retention"], ["do you keep my records forever", "retention"],
  ["how long will you save our temperature history", "retention"], ["how many years do you keep the data", "retention"],
  ["how long do you retain the alerts", "retention"], ["how long is the temperature data kept for", "retention"],
  ["how far back do the records go", "retention"], ["how long do you hold on to the inspector logs", "retention"],
  ["how long do you store everything for", "retention"], ["how long are readings saved", "retention"],
  ["if I cancel, how long do you keep my records", "retention"], ["do you delete the readings after a while", "retention"],
  // The inspector's log: print, show, download.
  ["how do I print the log for the inspector", "log"], ["I need to show the inspector our temperature records", "log"],
  ["can I download the temperature log", "log"], ["where's the log for the health inspector", "log"],
  ["will a health inspector accept your logs", "log|haccp"], ["the inspector wants to see a week of temps", "log|history"],
  // Who an alert reached: "who did you notify".
  ["who did you notify about the bakery fridge", TOLD], ["who did you text about the bakery fridge", TOLD],
  ["who did you alert about the walk-in", { v: "whotold|miss", all: "whotold" }], ["who did you tell about the bakery alert", TOLD],
  ["who did you message about the old mill freezer", TOLD], ["who did you ping about the bakery problem", TOLD],
  ["who did you contact about the bakery fridge", TOLD], ["who did kryozyn text about the bakery fridge", TOLD],
  ["who have you notified about it", TOLD], ["who did you guys text", TOLD],
  ["so who did you notify", TOLD], ["who did you alert this afternoon", { v: "whotold|miss", all: "whotold|week" }],
  // An alert that is over: who closed it, why, the food, what was lost.
  ["who closed the bakery alert and why", PAST], ["who closed the bakery alert", PAST],
  ["why was the bakery alert closed", PAST], ["who shut the bakery fridge alert", PAST],
  ["what did we end up doing with the food from the bakery fridge", { v: "miss", all: "pastalert|week|lossnote" }],
  ["what happened to the food in the bakery fridge", { v: "miss", all: "pastalert|week|lossnote" }],
  ["what did we lose in the bakery incident", { v: "miss", all: "pastalert|week|lossnote" }],
  ["how much did we lose in the bakery fridge incident", { v: "miss", all: "pastalert|week|lossnote" }],
  ["what was thrown out after the bakery alert", { v: "miss", all: "lossnote|pastalert|week" }],
  ["did we keep or bin the food from the bakery fridge", { v: "miss", all: "pastalert|week|lossnote" }],
  ["who closed the old mill freezer alert and when", PAST], ["what did morgan do with the bakery food", { v: "miss", all: "pastalert|week|lossnote" }],
  ["what was the reason the bakery alert got closed", PAST], ["why did morgan close the bakery alert", PAST],
  ["what did we do with the custard after the bakery alert", { v: "miss|food", all: "pastalert|week|lossnote|food" }],
  ["what happened in the bakery incident", PAST],
  // Who can do what, by role.
  ["can theo answer alerts", ROLE], ["can Theo press I'm on it", ROLE],
  ["is theo allowed to answer an alert", ROLE], ["can priya answer alerts", ROLE],
  ["what can theo do in the console", ROLE], ["can theo change the limits", ROLE],
  ["what role does theo have", plus(ROLE, "person")], ["can morgan close alerts", ROLE],
  ["why can't theo press I'm on it", ROLE], ["can a viewer answer alerts", plus({ v: "canrole|addlogin|miss", all: "canrole|addlogin" }, "roles", true)],
  ["is priya able to change limits", ROLE], ["can theo acknowledge the alert", ROLE],
  // A unit set to a figure, politely.
  ["turn the walk-in down to 36 please", "limit"], ["set the bakery fridge to 39 thanks", "limit"],
  ["can you put the freezer at -5 please", "limit"], ["please set the walk-in to 38", "limit"],
  ["turn the dairy cooler down to 37 thank you", "limit"], ["set the dessert display to 38 please, thanks", "limit"],
  ["could you turn the walk-in up to 40 please", "limit"], ["make the bar fridge 36 thanks", "limit"],
  // Someone onto the call list.
  ["can I add my sous chef to the call list", "team"], ["add my kitchen porter to the alert list please", "team"],
  ["put my manager on the call list", "team"], ["can my head chef go on the text list too", "team"],
  ["how do I add my sous chef to the alerts", "team"], ["can I put my partner on the call list", "team"],
  ["I want my assistant manager on the alert list", "team"], ["get my night manager on the texts", "team"],
  // A food truck or a cart.
  ["I have a food truck with one fridge, will it work", { v: "cafe", all: "cafe|miss" }], ["we run a coffee cart with a small fridge, would this work", { v: "cafe", all: "cafe|miss" }],
  ["does it work in a food van", { v: "cafe", all: "cafe|miss" }], ["will this work on a food truck with no wifi", { v: "cafe|power", all: "cafe|power|miss" }],
  ["I've got a food trailer with a fridge and a freezer, can I use it", { v: "cafe", all: "cafe|miss" }], ["would it work for a mobile food truck", { v: "cafe", all: "cafe|miss" }],
  // What the alert text says.
  ["what does the text message actually say", "alerttext"], ["what will the alert text look like", "alerttext"],
  ["show me an example alert text", "alerttext"], ["what's written in the alert sms", "alerttext"],
  ["what does an alert text say", "alerttext"], ["what does the alert message say exactly", "alerttext"],
  ["can I see what the text says", "alerttext"], ["what's in the text you send", "alerttext"],
  // How many texts.
  ["is there a limit to how many texts you send", "textcap"], ["do you cap the number of text messages", "textcap"],
  ["how many texts can you send a day", "textcap"], ["is there a maximum number of alert texts", "textcap"],
  ["will you keep texting me every minute", "textcap|door"], ["how many texts will I get for one alert", "textcap"],
  ["is there a daily limit on texts", "textcap"], ["do you limit the number of sms", "textcap"],
  // Whether the company is real.
  ["is kryozyn an actual registered company or some side project", "company"], ["is this a proper registered business", "company"],
  ["is kryozyn just a side project", "company"], ["are you guys a real registered company or a hobby", "company"],
  ["is this a real company or a one man band", "company"], ["is kryozyn a registered company", "company"],
  // A how-to: no "Yes." in front.
  ["how do I add a second location", { v: "addsite", all: "addsite" }], ["what if nobody answers the phone at 3am", "calls|ifwarm"],
  ["how do I open another site", "addsite"], ["where do I add a new location", "addsite"],
  ["what happens with yearly billing", "yearly"], ["what do I need to do to show celsius", "celsius"],
  // Adding a location, said plainly.
  ["can I add another site", "addsite"], ["we're opening a second restaurant, can it go on the same account", "addsite"],
  ["how do I add our new location", "addsite"], ["add a site", "addsite"],
  // Polite tails and filler on the basics.
  ["um so what am I paying a month again", { v: "miss|price", all: "bill" }], ["could you tell me who's on call tonight thanks", { v: "oncall|miss", all: "oncall" }],
  ["quick question, how many alerts did we have this week", { v: "miss", all: "week" }], ["hi there, what does it cost please", "price"],
  ["just wondering, do you phone at night", "calls"], ["ok so how do I connect a sensor then", "connect"],
  ["thanks! and what sensors do I need", "sensors"], ["sorry, what's in the free trial", "trial"],
  ["hey, can you tell me if the food is still ok", "food"], ["please could you tell me which fridges need me", { v: "status|miss", all: "status" }],
  // The trade's pitch: a visitor, or "will it work for".
  ["do you do anything for bakeries", { v: "cafe", all: "cafe|miss" }], ["will it work for my bakery", { v: "cafe", all: "cafe" }],
  ["is it good for a pub", "cafe|miss"], ["would this work for a florist", { v: "sector", all: "sector" }],
  ["our bakery fridge is beeping", { v: "alarm|miss|warm", all: "alarm|miss" }], ["how is my bakery doing", { v: "miss|status", all: "status|miss" }],
  ["what does my bakery pay", { v: "miss|price", all: "bill|miss" }], ["the bakery fridge, is it ok", NOWS],
  // More of the same, with filler and polite tails.
  ["hey so which of our three sites has had the most alerts", WORST], ["across our three places which has the most issues", WORST],
  ["which restaurant of ours is the problem child", { v: "miss", all: "worstsite|miss" }], ["which of the sites do I need to worry about most", WORST],
  ["what was the walk-in cooler at around 2am", HIST], ["did any fridge get warm last night", plus({ v: "miss", all: "week|history" }, "overnight")],
  ["what were the freezer temps yesterday morning", HIST], ["which fridge ran warmest over the weekend", HIST],
  ["what was the coldest the ice-cream freezer got last night", plus(HIST, "overnight")], ["how warm was the bakery fridge at 4pm yesterday", HIST],
  ["was anything out of range overnight", { v: "miss", all: "week|history" }], ["show me yesterday's readings for the walk-in please", HIST],
  ["how warm can the dessert display get before anyone is texted", LIM], ["what's the cut-off temperature for the walk-in", LIM],
  ["what temperature counts as too warm for the bakery fridge", LIM], ["how cold can the ice-cream freezer get before you alert", LIM],
  ["at what point do you text me about the dairy cooler", LIM], ["what's the threshold on the walk-in freezer", { v: "limitnow|limits|limit|miss", all: "limitnow|limit" }],
  ["how long do you guys keep the records for", "retention"], ["how long is my data kept after I leave", "retention"],
  ["do you keep the temperature records for the inspector, and for how long", "retention|miss"], ["for how long do you store readings", "retention"],
  ["who did you notify, and when", { v: "whotold|miss", all: "whotold|miss" }], ["who did you send the bakery alert to", TOLD],
  ["who got texted when the bakery fridge went warm", TOLD], ["who exactly did you notify about the freezer at old mill", TOLD],
  ["who closed it and why", { v: "miss", all: "pastalert|week|miss" }], ["the bakery alert, who closed it", PAST],
  ["what did we throw away from the bakery fridge", { v: "miss", all: "lossnote|pastalert|week" }], ["what food did we lose", { v: "miss", all: "lossnote|pastalert|week|miss" }],
  ["is theo able to answer alerts from his phone", ROLE], ["what is priya allowed to do", ROLE],
  ["can theo close alerts", ROLE], ["can the viewer press it's fixed", { v: "canrole|addlogin|miss", all: "canrole|addlogin" }],
  ["set the walk-in freezer to -10 please", "limit"], ["turn the bakery fridge down to 38, thanks so much", "limit"],
  ["could I add my sous chef to the text list", "team"], ["can my business partner get the alerts too please", "team"],
  ["will this work in a food truck that parks overnight", { v: "cafe|power", all: "cafe|power|miss" }], ["I sell ice cream from a van, would this work", { v: "cafe|sector", all: "cafe|sector|miss" }],
  ["what exactly does the alert text say", "alerttext"], ["what do the alert texts look like on my phone", "alerttext"],
  ["how many alert texts can go out in a day", "textcap"], ["will you send too many texts", "textcap|door"],
  ["are you a registered company", "company"], ["is kryozyn a real business or a side hustle", "company"],
  ["is anything warm right now", NOWS], ["what's the walk-in reading now", NOWS],
  ["is the freezer at harbourside ok at the moment please", NOWS], ["right now, is the walk-in fine", NOWS],
  ["how long until you text me if the walk-in warms up", "speed|wait|limitnow|door"], ["how quickly do you text when it gets too warm", "speed"],
  ["thanks, that's all", "miss"], ["what's your favourite fridge", "miss"],
  // Close to these, and not ours: the honest note.
  ["do you integrate with toast or square", "miss"], ["can I change what the text says", "miss"],
  ["which fridge will fail next year", "forecast|miss"], ["can you predict the weather", "miss|forecast"],
  ["what was our best week", { v: "miss", all: "miss|week" }], ["which chef answers fastest", "miss"],
  ["who is the most reliable person on our team", "miss"], ["how many texts did we send last month", { v: "miss", all: "miss|week|textcap" }],
];

["canrole"].forEach((id) => SIGNED_IN_ONLY.add(id));
const ROUND24_AT = {
  v: () => chatAt("/pricing", { signedIn: false }),
  o: () => chatAt("/today", { overview: realDemo() }),
  t: () => chatAt("/console", { overview: bigOverview({ trial: true }) }),
  d: () => chatAt("/console", { overview: realDemo({ closedByHand: true }), rotations: realRota(), people: DEMO_PEOPLE }),
};

// An answer's leading "Yes." or "No." only for a yes-or-no question.
const AUX_START = /^\s*(?:(?:ok(?:ay)?|so|hi|hey|um|well|and|also|please|sorry|thanks!?|quick question|just wondering)[,!.]?\s+)*(?:can|does|is|will|do|are|should|could|would|has|have|did|was|were|am|may|might|must|isn'?t|doesn'?t|don'?t|won'?t|can'?t|aren'?t)\b/i;
const YES_NO_INSIDE = /(?:,|\band\b|\bso\b|\bbut\b)\s*(?:can|does|is|will|do|are|should|could|would|has|have|did|was|were)\s+(?:i|we|you|it|they|this|that|there|my|our|the|kryozyn|he|she)\b/i;
async function scoreFit(table, at) {
  const got = await scoreScoped(table, at);
  for (const [words] of table) {
    if (AUX_START.test(words) || YES_NO_INSIDE.test(words)) continue;
    for (const who of Object.keys(at)) {
      const chat = at[who]();
      const r = chat.send(words);
      const already = got.wrong.some((w) => w.startsWith(`${who}: ${words} ->`));
      if (r.label && /^(?:\*\*)?(?:Yes|No)(?:[.,:!]|\*\*)/.test(r.text || "")) {
        got.wrong.push(`${who}: ${words} -> starts with Yes or No`);
        if (!already) { got.confident += 1; got.right -= 1; }
      }
      await chat.tick();
    }
  }
  return got;
}

test("3.47.0: round 24's table: the worst site, the past, the limit, how long records are kept, who was told, roles and the alert text, never a confident wrong answer", async () => {
  assert.ok(ROUND24.length >= 250, String(ROUND24.length));
  const { wrong, asked, missed, right, confident } = await scoreFit(ROUND24, ROUND24_AT);
  if (process.env.PILOT_SCORE) console.log(`ROUND24 ${right}/${asked} right, ${confident} confident wrong, ${missed} honest notes\n${wrong.join("\n")}`);
  assert.deepEqual(wrong, []);
});

// Round 24's unseen batch: written after the table above passed, scored
// once as it stood (CHANGELOG 3.47.0), then put right where it missed.
const ROUND24_UNSEEN = [
  // The worst site, other words.
  ["which of our places has the worst fridges", WORST], ["across all three sites, where are the alarms coming from", { v: "miss", all: "worstsite|miss" }],
  ["what's our most problematic location", { v: "miss", all: "worstsite|miss" }], ["between harbourside, old mill and the commissary which alerts most", { v: "miss", all: "worstsite|miss" }],
  ["rank our sites by alerts", { v: "miss", all: "worstsite|miss" }], ["which kitchen of ours needs the most attention", { v: "miss", all: "worstsite|miss|status" }],
  // The past, other words.
  ["what was the dairy cooler reading at 5 this morning", HIST], ["did the walk-in freezer stay cold last night", { v: "miss|history", all: "history|week|miss" }],
  ["any fridge go above 41 last night", { v: "miss", all: "week|history|miss" }], ["how cold was the ice-cream freezer yesterday evening", HIST],
  ["what temperature was the bar fridge on saturday", HIST], ["show me the walk-in's temps from the weekend", HIST],
  ["which freezer ran the warmest yesterday", HIST], ["what was the warmest reading overnight", plus(HIST, "overnight")],
  ["how did the walk-in cooler hold up overnight", { v: "miss|history", all: "history|week|miss" }], ["readings for the dessert display yesterday please", HIST],
  // Now, other words.
  ["right this minute, is the bakery fridge ok", NOWS], ["current temp of the walk-in?", NOWS],
  ["is the blast chiller cold enough now", NOWS], ["anything too warm at the moment", NOWS],
  ["what's the coldest fridge right now", { v: "miss", all: "warmest|status|miss" }], ["how's the dairy cooler looking", NOWS],
  // The limit, other words.
  ["what's the highest the dairy cooler can go before you warn me", LIM], ["when does the walk-in freezer trigger an alert, what temp", LIM],
  ["how warm is the dessert display allowed to get", { v: "limitnow|limits|miss", all: "limitnow|limits|miss" }], ["at what temperature do you alert for the bar fridge", LIM],
  ["how cold can the blast chiller get before you text", LIM], ["what temp sets off the ice-cream freezer alarm", LIM],
  // How long records are kept, other words.
  ["do you hold onto old readings", "retention|miss"], ["how long are alerts kept", "retention"],
  ["are my temperature logs ever deleted", "retention"], ["how long will the readings be available", "retention|miss"],
  ["how many months of temperature history do you keep", "retention"], ["what happens to our records if we stop paying", "retention|cancel"],
  // Who was told, other words.
  ["who did you send the alert to", TOLD], ["who did the app notify about the walk-in freezer", { v: "whotold|miss", all: "whotold|miss" }],
  ["did you tell anyone about the bakery fridge", TOLD], ["who got the bakery alert text", TOLD],
  ["which people did you contact", { v: "whotold|miss", all: "whotold|miss" }], ["who have you warned about the bakery problem", TOLD],
  // An alert that is over, other words.
  ["who dealt with the bakery fridge and what did they do", { v: "miss", all: "pastalert|week|miss" }], ["what was done with the bakery stock", { v: "miss", all: "pastalert|week|lossnote|miss" }],
  ["why did the bakery alert get closed while it was still warm", PAST], ["what did we write down about the bakery fridge", { v: "miss", all: "pastalert|week|miss" }],
  ["was anything thrown out from the bakery fridge", { v: "miss", all: "pastalert|week|lossnote" }], ["what got binned after the bakery alert", { v: "miss", all: "lossnote|pastalert|week" }],
  // Roles, other words.
  ["can priya press it's fixed", ROLE], ["does theo have permission to answer alerts", ROLE],
  ["what is theo allowed to change", ROLE], ["can morgan add sensors", ROLE],
  ["why can't theo close the alert", ROLE], ["is theo an operator", { v: "miss", all: "canrole|miss" }],
  // A unit set to a figure, other words.
  ["could you set the ice-cream freezer to -8 please", "limit"], ["bring the walk-in down to 37, thank you", "limit"],
  ["keep the dairy cooler at 36 please", "limit"], ["set the blast chiller to 33 cheers", "limit"],
  // Someone onto the list, other words.
  ["please put my pastry chef on the alert list", "team"], ["can my deputy manager be on the call list", "team"],
  ["add our new sous chef to the texts", "team"], ["how do I get the night porter onto the call list", "team"],
  // A truck or a cart, other words.
  ["I run a taco truck, is this for me", { v: "cafe", all: "cafe|miss" }], ["does it work in a catering van", { v: "cafe", all: "cafe|miss" }],
  ["we have a coffee van with a milk fridge, will it work", { v: "cafe", all: "cafe|miss" }], ["can a mobile food trailer use kryozyn", { v: "cafe", all: "cafe|miss" }],
  // The alert text and how many texts, other words.
  ["what words are in the alert text", "alerttext|miss"], ["give me an example of an alert message", "alerttext"],
  ["how long is the alert text", "alerttext|miss"], ["will I get flooded with texts", "textcap|door|miss"],
  ["how many messages a day can you send us", "textcap"], ["is there a cap on alerts per day", "textcap"],
  // The company, other words.
  ["is this a legit registered business", "company"], ["who is actually behind this, a company or one person", "company"],
  ["is mtrx horizyn a real company", "company|miss"], ["are you a startup", "company|miss"],
  // How-tos: no "Yes." in front.
  ["where do I change a unit's limit", "limit"], ["what do I press to add another location", "addsite"],
  ["how would I pay yearly", "yearly"], ["what happens if nobody picks up at night", "calls|ifwarm"],
  // Polite and filler.
  ["sorry, quick one, who's on call this weekend", { v: "oncall|miss", all: "oncall" }], ["hey pilot, how much is it a month", "price"],
  ["um, is the food in the bakery fridge still ok", "food"], ["thanks! what's the warmest fridge right now", { v: "miss", all: "warmest" }],
  ["ok and how many alerts this week then", { v: "miss", all: "week" }], ["please tell me if the walk-in is ok", NOWS],
  // Our three sites, mixed.
  ["do all three of our sites get the same alerts", "team|miss|sitescope"], ["can our three sites have different people on call", "oncall|sitescope|miss"],
  ["our three sites each need a log for the inspector", "log|miss"], ["what's the bill for our three sites", { v: "miss|price|quote", all: "bill|quote|miss" }],
  // The trade's pitch to an owner.
  ["would it suit a bakery like mine", "cafe"], ["my bakery fridge, is it fine", NOWS],
  ["is my bakery's walk-in ok", NOWS], ["do you do anything for pubs", { v: "cafe|sector", all: "cafe|sector|miss" }],
  // Not ours.
  ["can you order me a new fridge", "miss"], ["what's the best fridge brand", "miss|sensors"],
  ["how do I defrost a freezer properly", "miss|unitpause"], ["who won the game last night", "miss"],
  ["can you remind me to clean the walk-in", "miss"], ["what's the weather tomorrow", "miss"],
  ["tell me a joke", "miss"], ["how many fridges should a restaurant have", "miss"],
];

test("3.47.0: round 24's unseen batch, scored once before it was put right, gets its answers too", async () => {
  assert.ok(ROUND24_UNSEEN.length >= 100, String(ROUND24_UNSEEN.length));
  const { wrong, asked, missed, right, confident } = await scoreFit(ROUND24_UNSEEN, ROUND24_AT);
  if (process.env.PILOT_SCORE) console.log(`UNSEEN24 ${right}/${asked} right, ${confident} confident wrong, ${missed} honest notes\n${wrong.join("\n")}`);
  assert.deepEqual(wrong, []);
});

test("3.47.0: every answer has a fit, and every phrase leads to an answer that has one", () => {
  const chat = chatAt("/console", { overview: realDemo(), rotations: realRota(), people: DEMO_PEOPLE });
  const fits = chat.given.answerFits();
  assert.ok(fits.length >= 99, String(fits.length));
  const missing = fits.filter((f) => !f.fit).map((f) => f.id);
  assert.equal(missing.join(", "), "", "every answer has a fit");
  // Every id a phrase names is an answer of its own (or the honest note).
  const ids = new Set(fits.map((f) => f.id));
  const source = fsx.readFileSync(app("pilot-kryozyn.js"), "utf8");
  const phrases = source.slice(source.indexOf("  const PHRASES = ["), source.indexOf("  // A question with \"should\""));
  const phrased = new Set(Array.from(phrases.matchAll(/(?:\/[a-z]*|\}|\b[A-Z_]{3,}), "([a-z]+)"\]/g), (m) => m[1]));
  assert.ok(phrased.size >= 60, String(phrased.size));
  for (const id of phrased) assert.ok(id === "miss" || ids.has(id), `a phrase leads to "${id}", which is no answer`);
});

test("3.47.0: a leading Yes or No only answers a yes-or-no question", async () => {
  const at = { v: () => chatAt("/pricing", { signedIn: false }), d: () => chatAt("/console", { overview: realDemo({ closedByHand: true }), rotations: realRota() }) };
  for (const who of Object.keys(at)) {
    for (const words of ["how do I add a second location", "what if nobody answers the phone at 3am", "where do I add a new location",
      "what happens with yearly billing", "what do I need to do to show celsius", "add a site"]) {
      const chat = at[who]();
      const got = chat.send(words);
      assert.ok(got.label, `${who}: ${words}`);
      assert.doesNotMatch(got.text, /^(?:\*\*)?(?:Yes|No)\b[.:,!]/, `${who}: ${words}`);
      assert.match(got.text, /^(?:\*\*)?[A-Z]/, `${who}: ${words}: starts with a capital`);
      await chat.tick();
    }
    for (const [words, start] of [["can I add another site", /^Yes\. /], ["is there a discount if I pay yearly", /^\*\*Yes: pay yearly/],
      ["will a door left open wake us", /^No\. A door opened/], ["I have a food truck with one fridge, will it work", /^Yes, while its fridges have internet/]]) {
      const chat = at[who]();
      assert.match(chat.send(words).text, start, `${who}: ${words}`);
      await chat.tick();
    }
  }
  const chat = at.v();
  assert.match(chat.send("how do I add a second location").text, /^Once you've signed up, on the console's \*\*Setup\*\* tab/);
  await chat.tick();
  assert.match(chat.send("what happens with yearly billing").text, /^\*\*Pay yearly and you get 12 months for the price of 10/);
});

test("3.47.0: the reviewer's confident wrong answers and misses are put right, true to the code", async () => {
  const ask = async (chat, words) => { const got = chat.send(words); const topic = got.label ? chat.given.answeredTopic() : null; const text = got.text || got.note || ""; await chat.tick(); return { topic, text, chat }; };
  const v = () => chatAt("/pricing", { signedIn: false });
  const today = () => chatAt("/today", { overview: realDemo() });
  const demo = (o) => chatAt("/console", { overview: o || realDemo({ closedByHand: true }), rotations: realRota(), people: DEMO_PEOPLE });
  // The worst of our three sites: the count by location, never "press Add site".
  const worst = await ask(demo(), "which of our three sites has the most trouble");
  assert.equal(worst.topic, "worstsite");
  assert.match(worst.text, /^\*\*A tie\*\*: Juniper Commissary and Juniper Old Mill, with 1 alert each in the last 30 days\./);
  assert.doesNotMatch(worst.text, /Add site|^Yes/);
  // Overnight is last night's readings, never the warmest now (3.49.0:
  // from the overview's own overnight figures, not only History).
  const night = await ask(today(), "which fridge was the warmest overnight");
  assert.equal(night.topic, "overnight");
  assert.match(night.text, /^(?:Last night|Tonight so far) \(10 PM to (?:6 AM|now)/);
  assert.match(night.text, /\*\*Log for an inspector\*\*/);
  assert.doesNotMatch(night.text, /is the warmest for its limit|45\.9/);
  const sixam = await ask(demo(), "what was the temperature of the walk-in freezer at harbourside at 6am");
  assert.equal(sixam.topic, "history");
  assert.match(sixam.text, /For \*\*Harbourside \/ Walk-in freezer\*\*, its \*\*History\*\* button/);
  // How warm before a text: the unit's limit and wait, in the console's
  // own words when a unit is added (#add-kind-hint), never its reading now.
  const limit = await ask(demo(), "how cold can the ice-cream freezer get before you alert");
  assert.equal(limit.topic, "limitnow");
  assert.match(limit.text, /^\*\*Harbourside \/ Ice-cream freezer\*\*: we alert if it stays over 10°F for 30 minutes, or at once if it reaches 25°F, so a door opened for a minute wakes nobody\./);
  assert.match(limit.text, /\*\*Change limit\*\* or \*\*Alert wait\*\* on its card/);
  const hint = fsx.readFileSync(app("console.js"), "utf8");
  assert.ok(hint.includes("`We alert if it stays ${unitKindLabel(kind)}, so a door opened for a minute `") && hint.includes("return `over ${deg(k.danger_above)}${wait}${far}`;"));
  const walkin = await ask(chatAt("/console", { overview: bigOverview({ trial: true }) }), "how warm can the walk-in get before you text me");
  assert.equal(walkin.topic, "limitnow");
  assert.match(walkin.text, /\*\*Kitchen walk-in\*\*[^:]*: over 41°F for 20 minutes/);
  assert.doesNotMatch(walkin.text, /Nothing needs you|37\.5°F, fine/);
  const general = await ask(v(), "how warm can a fridge get before you text me");
  assert.match(general.text, /^\*\*A fridge: we alert if it stays over 41°F for 20 minutes\. A freezer: over 10°F for 30 minutes\.\*\*/);
  // How long records are kept: the retention, never how to print the log.
  const keep = await ask(v(), "how long do you hang on to the temperature records");
  assert.equal(keep.topic, "retention");
  assert.match(keep.text, /^\*\*Readings: 13 months\.\*\*/);
  // Who was notified.
  const told = await ask(demo(), "who did you notify about the bakery fridge");
  assert.equal(told.topic, "whotold");
  assert.match(told.text, /was texted to \*\*Morgan\*\*/);
  // An alert that is over: who closed it and why, the food, what was lost.
  for (const words of ["who closed the bakery alert and why", "what did we end up doing with the food from the bakery fridge", "what did we lose in the bakery incident"]) {
    const past = await ask(demo(), words);
    assert.equal(past.topic, "week", words);
    assert.match(past.text, /^\*\*Commissary \/ Prep fridge, bakery\*\*, [^(]+\(worst 46\.5°F\): closed by hand while still out of range at 46\.5°F, food thrown away\./, words);
    assert.match(past.text, /\*\*Morgan\*\* closed it at [^,]+, 55 minutes after it opened, with the reason “Called for a repair”/, words);
  }
  // Who can answer, by role, from the people who can sign in.
  const theo = await ask(demo(), "can theo answer alerts");
  assert.equal(theo.topic, "canrole");
  assert.match(theo.text, /^\*\*Theo is a viewer\.\*\* A \*\*viewer\*\* sees everything but changes nothing: no \*\*I'm on it\*\*, no \*\*It's fixed\*\*, no limits\. To let Theo answer alerts in the console, an owner picks \*\*operator\*\* in the \*\*Role\*\* box beside Theo under \*\*People who can sign in\*\*/);
  assert.match(theo.text, /can still reply \*\*1\*\* to an alert text, or press 1 on the call/);
  assert.match((await ask(demo(), "can priya answer alerts")).text, /^\*\*Priya is an operator\.\*\* An \*\*operator\*\* answers alerts/);
  const theoToday = await ask(today(), "can theo answer alerts");
  assert.match(theoToday.text, /^Whether Theo can depends on Theo's role\. Roles are under \*\*People who can sign in\*\* on the console's \*\*Team\*\* tab\./);
  assert.equal((await ask(v(), "can theo answer alerts")).topic, null);
  // A figure with a please.
  const please = await ask(demo(), "turn the walk-in down to 36 please");
  assert.equal(please.topic, "limit");
  assert.match(please.text, /^Kryozyn can't change a unit's own temperature: it only reads/);
  assert.match(please.text, /type 36 under \*\*Text us if it goes over\*\*/);
  // Someone onto the call list.
  const sous = await ask(demo(), "can I add my sous chef to the call list");
  assert.equal(sous.topic, "team");
  assert.match(sous.text, /use \*\*Who gets alerts\*\* in the console \(the \*\*Team\*\* tab\): their name and mobile number/);
  // A food truck: yes, with Wi-Fi or a hotspot.
  const truck = await ask(v(), "I have a food truck with one fridge, will it work");
  assert.equal(truck.topic, "cafe");
  assert.match(truck.text, /^Yes, while its fridges have internet: a food truck is watched the same way as a restaurant/);
  assert.match(truck.text, /needs a hotspot or a gateway that stays on/);
  // The alert text, as wording.alert_sms writes it.
  const sms = await ask(v(), "what does the text message actually say");
  assert.equal(sms.topic, "alerttext");
  assert.match(sms.text, /“Kryozyn: Walk-in fridge at Rose Street Café: 46F, 5F above the 41F limit\. Check the door and food now\. Reply 1 if you are on it\.”/);
  assert.match(sms.text, /one text message \(160 characters\)/);
  const mine = await ask(demo(), "what does the text message actually say");
  assert.match(mine.text, /with one of your units:\n\n“Kryozyn: [^“”]+ at Juniper [A-Za-z]+: 46F, 5F above the 41F limit\. Check the door and food now\. Reply 1 if you are on it\.”/);
  // How many texts: the daily ceilings, from the server's figures.
  const cap = await ask(chatAt("/pricing", { signedIn: false, data: { smsPerDay: "100", trialSmsPerDay: "15", callsPerDay: "30", trialCallsPerDay: "3", smsRetry: "1, 5 and 15" } }), "is there a limit to how many texts you send");
  assert.equal(cap.topic, "textcap");
  assert.match(cap.text, /^\*\*There is a ceiling for each business each day: 100 texts \(15 on the free trial\)\*\*, and 30 phone calls \(3 a day on the trial, 5 in all\)\./);
  assert.match(cap.text, /\*\*Each alert is texted once to each person on call\*\*.*Only if every text for it fails is it sent again, 1, 5 and 15 minutes after the alert opened\./s);
  const odd = await ask(chatAt("/pricing", { signedIn: false, data: { smsPerDay: "250", trialSmsPerDay: "20" } }), "do you cap the number of text messages");
  assert.match(odd.text, /250 texts \(20 on the free trial\)/);
  // A registered company or a side project.
  const company = await ask(v(), "is kryozyn an actual registered company or some side project");
  assert.equal(company.topic, "company");
  assert.match(company.text, /^\*\*Kryozyn is a product of MTRX Horizyn\*\*/);
  // A miss on the owner's console never offers the café pitch.
  for (const chat of [demo(), today(), chatAt("/console", { overview: bigOverview({ trial: true }) })]) {
    for (const words of ["do you integrate with toast or square", "which bakery staff are the best", "write me a poem about the cafe"]) {
      const got = chat.send(words);
      assert.equal(got.label, null, words);
      await chat.tick();
      const near = PANEL.cleanChips(chat.given.chips(chat.given.screen()), BASE + "/console").map((c) => c.label);
      assert.ok(near.length === 2 && !near.some((l) => /caf[eé]|trade|sign up|trial/i.test(l)), `${words}: ${near.join(" / ")}`);
    }
  }
  // A visitor's miss can still offer it.
  const visitor = v();
  visitor.send("my cafe has two rooms");
  await visitor.tick();
  assert.ok(PANEL.cleanChips(visitor.given.chips(visitor.given.screen()), BASE + "/pricing").some((c) => /café/.test(c.label)));
});

//
// Round 25. The review scored 89.2%: two confident wrong answers ("is my
// data sold to anyone" got "Yes. ... Nothing is sold"; "how do I give the
// insurance company proof we monitor 24/7" got the food-loss insurance
// pack) and a handful of partial answers and misses. Written before
// anything was changed, and scored as it stood (CHANGELOG 3.48.0). A row's
// third element is the lead the answer must start with: "Yes" or "No", or
// "!Yes" / "!No" for a lead it must not have, or "-" for neither; per
// context as an object. A wrong lead counts as a confident wrong answer.
const PROOFM = "proof";
const ABOUT = { v: "about", all: "about|what" };
const RENAME = "rename";
const PLANCHG = { v: "planchange|plan|price", all: "planchange" };
const ANYPHONE = "anyphone";
const COUNTRY = "country";
const PAID = { v: "miss|price|usage", all: "usage" };
const ROUND25 = [
  // Sold, shared or used for training: "No."; safe or secure: "Yes."
  ["is my data sold to anyone", "privacy", "No"], ["do you sell our data", "privacy", "No"],
  ["do you sell my temperature readings to anyone", "privacy", "No"], ["will you share my data with third parties", "privacy", "No"],
  ["is our data shared with other companies", "privacy", "No"], ["do you use my data for advertising", "privacy", "No"],
  ["is my data used to train AI", "privacy", "No"], ["do advertisers get my information", "privacy", "No"],
  ["does kryozyn sell customer data", "privacy", "No"], ["are my readings passed on to anyone else", "privacy", "No"],
  ["is my data safe", "privacy", "Yes"], ["is my data secure with you", "privacy", "Yes"],
  ["is our information kept private", "privacy", "Yes"], ["is my data protected", "privacy", "Yes"],
  ["are our readings safe with kryozyn", "privacy", "Yes"], ["how do you protect my data", "privacy", "-"],
  ["what do you do with my data", "privacy", "-"], ["who can see my temperature readings", "privacy", "-"],
  ["what data do you keep about us", "privacy|retention", "-"], ["tell me about privacy", "privacy", "-"],
  // Proof of monitoring for an insurer: never the food-loss pack.
  ["how do I give the insurance company proof we monitor 24/7", PROOFM], ["can I prove to my insurer that our fridges are watched around the clock", PROOFM],
  ["my insurer wants proof of monitoring", PROOFM], ["how do I show the insurance company we monitor all the time", PROOFM],
  ["proof that our freezers are monitored 24/7 for the insurer", PROOFM], ["the insurance broker wants evidence we monitor 24/7", PROOFM],
  ["how do I prove we have 24/7 monitoring", PROOFM], ["insurer asked for proof the fridges are watched all the time", PROOFM],
  ["can I get a monthly proof of monitoring report", PROOFM], ["how can I prove to insurance that we're monitored around the clock", PROOFM],
  ["is there a report that proves we monitor the fridges", PROOFM], ["proof we monitor around the clock", PROOFM],
  // The insurance pack after a loss is still the pack.
  ["how do I make an insurance claim for the food we lost", "pack"], ["I need the insurance pack for the bakery fridge", "pack"],
  ["what do I send my insurer after a loss", "pack"], ["how do I claim on insurance for spoiled stock", "pack"],
  // Who closed an alert and why.
  ["who closed it and why", { v: "miss", all: "pastalert|week" }], ["who shut the bakery alert and what reason did they give", PAST],
  ["who closed the last alert", PAST], ["why was the last alert closed", PAST],
  ["who resolved the bakery fridge alert", PAST], ["what reason was given for closing the bakery alert", PAST],
  ["who closed the alert", { v: "miss", all: "pastalert|week" }], ["who ended the bakery alarm and why", PAST],
  ["what did morgan say when closing the bakery alert", PAST], ["who marked the bakery alert done", PAST],
  ["why did someone close the bakery fridge alert", PAST], ["who dealt with the last alert and why did they close it", PAST],
  // A unit and its last problem.
  ["when did the Old Mill freezer last have a problem", PAST], ["when did the old mill walk-in freezer last alert", PAST],
  ["when was the last issue with the bakery fridge", PAST], ["last time the old mill freezer had a problem", PAST],
  ["when did the walk-in freezer at old mill last go off", PAST], ["has the bakery fridge had problems before", { v: "miss", all: "pastalert|week" }],
  ["when was the bakery fridge's last alert", PAST], ["what was the last problem with the old mill freezer", PAST],
  // Who can answer, by role.
  ["is Theo allowed to acknowledge alerts", ROLE, { d: "-" }], ["can theo say he's on it", ROLE],
  ["what can theo do", ROLE], ["is theo a viewer", ROLE],
  ["can priya change limits", ROLE], ["does theo have access to answer alerts", ROLE],
  ["can theo close the bakery alert", ROLE], ["what is theo allowed to do in the console", ROLE],
  // Texts, capped.
  ["are there limits on texts", "textcap"], ["is there a limit on text messages", "textcap"],
  ["what's the max number of texts", "textcap"], ["is there a cap on sms", "textcap"],
  ["how many texts max per day", "textcap"], ["is there a message limit", "textcap"],
  ["any limit on how many sms you send", "textcap"], ["do texts have a cap", "textcap"],
  ["is there a text limit on the trial", "textcap"], ["max messages per day?", "textcap"],
  // The company, truthfully.
  ["are you a real registered company", "company"], ["is kryozyn a registered business", "company"],
  ["what's your company registration number", "company"], ["where is kryozyn registered", "company"],
  ["who is the legal company behind kryozyn", "company"], ["is mtrx horizyn incorporated", "company|miss"],
  // The phone call on a trial.
  ["can I try the phone call", { v: "calls|trial", all: "calls|callsleft|testalert" }], ["can I hear what an alert call sounds like", { v: "calls|trial", all: "calls|callsleft|testalert" }],
  ["does the trial include phone calls", { v: "calls|trial", all: "calls|trial|callsleft" }], ["do I get calls on the free trial", { v: "calls|trial", all: "calls|trial|callsleft" }],
  ["can the trial phone me", { v: "calls|trial", all: "calls|callsleft|testalert" }], ["will you call me during the trial", { v: "calls|trial", all: "calls|callsleft" }],
  ["does starter include phone calls", "calls|plan", "!Yes"], ["is it texts only on starter", "calls|plan", "!No"],
  // What it does, for a visitor.
  ["what does this thing actually do", ABOUT], ["what does it do", { v: "about|miss", all: "about|what|miss" }],
  ["what does kryozyn actually do", ABOUT], ["so what exactly do you do", ABOUT],
  ["how does this work", "about|what"], ["explain what this does", ABOUT],
  ["what's the point of this", ABOUT], ["what is this thing for", ABOUT],
  ["in plain english what does this do", ABOUT], ["what does the service do exactly", ABOUT],
  // What I pay for, in sensors.
  ["how many sensors am I paying for", PAID], ["how many units am I being charged for", PAID],
  ["how many sensors are on my bill", PAID], ["what am I paying per sensor", { v: "price|miss", all: "usage|bill" }],
  ["how many fridges am I billed for", PAID], ["how many sensors do I pay for", PAID],
  // Renaming a unit.
  ["can I rename the walk-in", RENAME], ["how do I rename a fridge", RENAME],
  ["can I change the name of the kitchen walk-in", RENAME], ["I spelled the freezer name wrong, can I fix it", RENAME],
  ["rename the bakery fridge to pastry fridge", RENAME], ["how do I change a unit's name", RENAME],
  ["can I rename a location", RENAME], ["can I edit the name of a sensor", RENAME],
  // A cheaper plan.
  ["change my plan to the cheaper one", PLANCHG], ["can I downgrade to starter", PLANCHG],
  ["move me to a cheaper plan", PLANCHG], ["how do I switch to starter", PLANCHG],
  ["I want to go down a plan", PLANCHG], ["how do I change plans", PLANCHG],
  ["can I upgrade to growth", PLANCHG], ["switch my plan", PLANCHG],
  // No smartphone.
  ["my chef has no smartphone", ANYPHONE], ["my chef doesn't have a smartphone, can he still get alerts", ANYPHONE],
  ["does it work on an old flip phone", ANYPHONE], ["will alerts work on a basic mobile", ANYPHONE],
  ["my manager only has a cheap nokia, is that ok", ANYPHONE], ["do you need a smartphone for the alerts", ANYPHONE, "No"],
  ["can someone without an iphone get the texts", ANYPHONE], ["does the text need an app", ANYPHONE, "No"],
  // Countries.
  ["do you work in the UK", COUNTRY], ["can I use this in England", COUNTRY],
  ["do you support UK phone numbers", COUNTRY], ["is it available in Australia", COUNTRY],
  ["does it work outside the US", COUNTRY], ["can my staff in Ireland get the texts", COUNTRY],
  ["which countries do you work in", COUNTRY], ["do you work in europe", COUNTRY],
  ["does it work in Canada", "canada"], ["can I use it in Mexico", COUNTRY],
  // The warmest or coldest in the past: History, honestly.
  ["what got warmest overnight", plus(HIST, "overnight")], ["what was the coldest the ice cream freezer got this week", { v: "miss|history", all: "history|week" }],
  ["which fridge was warmest overnight", plus(HIST, "overnight")], ["coldest the walk-in freezer got last night", plus(HIST, "overnight")],
  ["what was the hottest fridge yesterday", HIST], ["which unit got warmest over the weekend", HIST],
  ["how cold did the ice cream freezer get this week", { v: "miss|history", all: "history|week" }], ["what was the lowest reading last night", plus(HIST, "overnight")],
  // The audit of every leading Yes or No.
  ["do I need a sensor to try it", "try", "No"], ["do my staff need training", "training", "!Yes"],
  ["do I have to pay yearly", "yearly", "!Yes"], ["is it fahrenheit only", "celsius|canada", "!Yes"],
  ["is there a delay before it alerts", "door|wait|speed", "!No"], ["is it only for restaurants", "cafe|sector|what|about", "!Yes"],
  ["do I need a separate account for each site", "addsite", "!Yes"], ["do I need a computer to use it", "mobile", "!Yes"],
  ["is the alert wait fixed", "wait", "!Yes"], ["is it texts only", "calls|channels", "!Yes"],
  ["will a door left open set it off", "door", "No"], ["does opening the door trigger an alert", "door", "No"],
  ["do you phone at night", "calls", "Yes"], ["does it work with Dickson", "sensors", "Yes"],
  ["can I see it on my phone", "mobile", "Yes"], ["can I add another site", "addsite", "Yes"],
  ["can I change the alert wait", "wait", "Yes"], ["can I try it without a sensor", "try", "Yes"],
  ["can my staff use it without training", "training", "Yes"], ["is there a discount for paying yearly", "yearly", "Yes"],
  ["can I show readings in celsius", "celsius|canada", "Yes"], ["does it only work in fahrenheit", "celsius|canada", "!Yes"],
  ["is the trial only 14 days", "trial|trialend", "!No"], ["is starter the cheapest", plus("price|plan", "cheapest", true), "!No"],
  // The basics, in other words.
  ["what does it cost a month", "price"], ["how much is kryozyn for a small cafe", { v: "price|cafe|plan|quote", all: "price|plan|quote|cafe|bill" }],
  ["is anything too warm right now", NOWS], ["which fridges need me", NOWS],
  ["who gets the alert texts", "team"], ["how do I add my sous chef to the texts", "team"],
  ["who's on call tonight", { v: "oncall|miss", all: "oncall" }], ["what's my bill", { v: "miss|price", all: "bill" }],
  ["how do I cancel", "cancel"], ["can I pause for january", "pause"],
  ["how long do you keep readings", "retention"], ["print the inspector log for last month", "log"],
  ["how do I connect a sensorpush", "connect|sensors"], ["what sensors work with this", "sensors"],
  ["what happens if the wifi goes down", "power"], ["what if nobody answers the text", "calls|ifwarm"],
  ["will a door left open wake us", "door", "No"], ["how fast will I get a text", "speed"],
  ["can I get alerts by email", "email"], ["can I get alerts on whatsapp", "channels"],
  ["is there an app", "app"], ["what's in the free trial", "trial"],
  ["what happens after the trial", "trialafter"], ["how do I add a second location", "addsite", "-"],
  ["how do I change the limit on the walk-in", "limit"], ["what temperature should a freezer be", "limits"],
  ["is the food still ok", "food"], ["how do I record that we threw the food away", "foodrecord"],
  ["how do I send a test alert", "testalert"], ["why didn't my test text come", "testfail"],
  ["the sensor isn't sending readings", "noreadings"], ["the battery on the sensor is low", "battery"],
  ["how do I add a user who can log in", "addlogin"], ["how do I remove a fridge", "removeunit"],
  ["how do I take Priya off the alerts", "removeperson"], ["how do I change Morgan's number", "number"],
  ["can a manager see only one site", "sitescope"], ["can someone hack my fridge", "security"],
  ["what does closed by hand mean", "closedhand"], ["why are texts off", "textsoff"],
  ["what's a sensor key", "sensorkey"], ["is there a setup fee", "fees", "!Yes"],
  ["does it help with haccp", "haccp"], ["how long does setup take", "setuptime"],
  ["is it hard to set up", "easy"], ["how is it different from a thermometer alarm", "versus"],
  ["which location has the most alerts", WORST], ["how warm can the walk-in get before you text me", LIM],
  ["what does the alert text say", "alerttext"], ["who did you text about the bakery fridge", TOLD],
  ["what did we lose in the bakery incident", { v: "miss", all: "pastalert|week|lossnote" }], ["how many alerts this week", { v: "miss", all: "week" }],
  // More of the same themes, other words.
  ["do you pass my data to marketers", "privacy", "No"], ["is any of my info sold on", "privacy", "No"],
  ["can I trust you with our data", "privacy", "Yes"], ["is our temperature data private", "privacy", "Yes"],
  ["do you share readings with the health department", "privacy|log", "!Yes"], ["is my data shared with google", "privacy", "!Yes"],
  ["how do I show my insurer we're watched 24/7", PROOFM], ["insurance wants to see that we monitor the freezers constantly", PROOFM],
  ["who closed the old mill freezer alert", PAST], ["what was the close note on the bakery alert", PAST],
  ["who closed the alert on the bakery fridge and what did they write", PAST], ["when did harbourside last have a problem", { v: "miss", all: "pastalert|week|worstsite" }],
  ["can theo acknowledge alerts", ROLE], ["is priya allowed to close alerts", ROLE],
  ["is there a daily text limit", "textcap"], ["how many sms can go out in a day", "textcap"],
  ["is kryozyn a limited company", "company|miss"], ["who owns kryozyn", "company"],
  ["can I test a phone call on the trial", { v: "calls|trial|testalert", all: "calls|callsleft|testalert" }], ["do trial accounts get phone calls", { v: "calls|trial", all: "calls|trial|callsleft" }],
  ["what is the point of kryozyn", ABOUT], ["what do you guys actually do", ABOUT],
  ["how many sensors are we paying for right now", PAID], ["how many of my sensors are billable", PAID],
  ["can I give the walk-in a new name", RENAME], ["the fridge name is wrong, how do I change it", RENAME],
  ["can I move to the cheaper plan", PLANCHG], ["downgrade please", PLANCHG],
  ["my porter only has a basic phone", ANYPHONE], ["do alerts work on non smart phones", ANYPHONE],
  ["do you work in the united kingdom", COUNTRY], ["can I use kryozyn in new zealand", COUNTRY],
  ["what was the warmest fridge last night", plus(HIST, "overnight")], ["which freezer was coldest this week", { v: "miss|history", all: "history|week" }],
  ["do I need wifi for it to work", "power", "!No"], ["do I need an electrician", "easy", "!Yes"],
  ["does each fridge need its own sensor", "sensors", "!No"], ["do you sell the sensors", "sensors", "!Yes"],
  ["can I cancel any time", "cancel", "!No"], ["is there a contract", "cancel", "!Yes"],
  // Not ours: the honest note.
  ["can you order sensors for me", "miss|sensors"], ["what's the best fridge to buy", "miss|sensors"],
  ["write me a limerick about freezers", "miss"], ["what's the capital of france", "miss"],
  ["can you fix my fridge compressor", "miss"], ["do you integrate with quickbooks", "miss"],
];

function leadOk(lead, text) {
  const t = String(text || "").replace(/^\*\*/, "");
  const yes = /^Yes\b[.,:!*]/.test(t);
  const no = /^No\b[.,:!*]/.test(t);
  if (lead === "Yes") return yes;
  if (lead === "No") return no;
  if (lead === "!Yes") return !yes;
  if (lead === "!No") return !no;
  if (lead === "-") return !yes && !no;
  return true;
}
// scoreFit, and the lead each row asks for (a wrong one is confident wrong).
async function scoreLeads(table, at) {
  const got = await scoreFit(table, at);
  for (const [words, , lead] of table) {
    if (!lead) continue;
    for (const who of Object.keys(at)) {
      const want = typeof lead === "string" ? lead : lead[who];
      if (!want) continue;
      const chat = at[who]();
      const r = chat.send(words);
      if (r.label && !leadOk(want, r.text)) {
        const already = got.wrong.some((w) => w.startsWith(`${who}: ${words} ->`));
        got.wrong.push(`${who}: ${words} -> lead "${String(r.text).slice(0, 24)}" (want ${want})`);
        if (!already) { got.confident += 1; got.right -= 1; }
      }
      await chat.tick();
    }
  }
  return got;
}
const ROUND25_AT = ROUND24_AT;

test("3.48.0: round 25's table: every leading Yes or No fits the question, proof of monitoring, who closed it and why, roles, text caps and the misses", async () => {
  assert.ok(ROUND25.length >= 250, String(ROUND25.length));
  const { wrong, asked, missed, right, confident } = await scoreLeads(ROUND25, ROUND25_AT);
  if (process.env.PILOT_SCORE) console.log(`ROUND25 ${right}/${asked} right, ${confident} confident wrong, ${missed} honest notes\n${wrong.join("\n")}`);
  assert.deepEqual(wrong, []);
});

// Round 25's unseen batch: written after the table above passed, scored
// once as it stood (CHANGELOG 3.48.0), then put right where it missed.
const ROUND25_UNSEEN = [
  // Data, sold or safe.
  ["would you ever sell our temperature data", "privacy", "No"], ["does anybody buy the data you collect", "privacy", "No"],
  ["is the data encrypted and secure", "privacy|security", "-"], ["do you hand our numbers to anyone", "privacy", "No"],
  ["can I be sure my info stays private", "privacy", "Yes"], ["are you sharing what my sensors report", "privacy", "No"],
  ["is my customer data at risk", "privacy|security", "-"], ["who gets a copy of our readings", "privacy", "-"],
  // Proof for an insurer.
  ["my insurance renewal asks for evidence of 24 hour monitoring", PROOFM], ["can I send my broker something that shows we're monitored", PROOFM],
  ["what report proves to an insurer that the fridges were watched", PROOFM], ["do you do a monitoring certificate for insurance", PROOFM],
  ["how do I demonstrate continuous monitoring to the insurer", PROOFM], ["the underwriter wants proof of round the clock monitoring", PROOFM],
  // Who closed it, and the last problem.
  ["who was it that closed the bakery alert", PAST], ["which person shut down the last alarm", PAST],
  ["why did priya close the old mill alert", PAST], ["who signed off the bakery alert", PAST],
  ["what reason did they put when they closed it", { v: "miss", all: "pastalert|week" }], ["when was the last time the dairy cooler alarmed", PAST],
  ["has the old mill freezer had trouble before", PAST], ["what happened last time the bakery fridge went off", PAST],
  // Roles.
  ["can theo hit I'm on it", ROLE], ["is priya able to acknowledge", ROLE],
  ["is morgan an owner", ROLE], ["what permissions does theo have", ROLE],
  ["can theo fix limits", ROLE], ["can a viewer like theo close alerts", ROLE],
  // Text caps.
  ["how many texts can we get in a day", "textcap"], ["is there an sms cap", "textcap"],
  ["will texts ever be limited", "textcap"], ["what's the most messages you'll send", "textcap"],
  // The company.
  ["what's the company's legal name", "company"], ["is kryozyn an llc", "company|miss"],
  ["who runs kryozyn", "company"], ["are you guys a registered business in the us", "company|country"],
  // Calls and the trial.
  ["does the free trial come with calls", { v: "calls|trial", all: "calls|trial|callsleft" }], ["could I test the call feature before paying", { v: "calls|trial|try", all: "calls|callsleft|testalert|try" }],
  ["is starter texts only", "calls|plan", "!No"], ["does starter phone people", "calls|plan", "!Yes"],
  ["will it ring my phone on the trial", { v: "calls|trial", all: "calls|callsleft" }], ["can I get calls without growth", "calls|plan"],
  // What it does.
  ["what does your service actually do", ABOUT], ["so what's this for exactly", ABOUT],
  ["can you explain what kryozyn does", ABOUT], ["what exactly does the app do for a restaurant", { v: "about|cafe", all: "about|what|cafe" }],
  // Paying for sensors.
  ["how many units are we billed for", PAID], ["how many sensors count towards my bill", PAID],
  ["what am I paying for exactly", { v: "miss|price", all: "bill|usage" }], ["how many sensors does my plan cover", { v: "miss|price|usage", all: "usage" }],
  // Renaming.
  ["can I change what the walk-in is called", RENAME], ["how do I relabel a freezer", RENAME],
  ["the dessert display needs a new name", RENAME], ["can the sensor names be edited", RENAME],
  // Changing plan.
  ["I'd like to drop down to starter", PLANCHG], ["can I go back to a smaller plan", PLANCHG],
  ["how do I move up to growth", PLANCHG], ["I want to switch to the cheaper plan", PLANCHG],
  // Basic phones.
  ["my dishwasher has an old phone with no apps, will he get alerts", ANYPHONE], ["do I need an iphone for this", { v: "anyphone|mobile", all: "anyphone|mobile" }, "!Yes"],
  ["can a nokia get the texts", ANYPHONE], ["does it work with a non smartphone", ANYPHONE],
  // Countries.
  ["do you work in scotland", COUNTRY], ["can I use it in australia", COUNTRY],
  ["do you support international numbers", COUNTRY], ["is it available outside america", COUNTRY],
  // The past, warmest or coldest.
  ["which freezer got coldest last night", plus(HIST, "overnight")], ["what was the warmest reading on the walk-in yesterday", HIST],
  ["highest temp the bakery fridge hit this week", { v: "miss|history", all: "history|week" }], ["what fridge ran hottest overnight", plus(HIST, "overnight")],
  // Leads on how-tos and yes-no questions.
  ["do I need a gateway to try it", "try|sensors", "!Yes"], ["does my team need to download anything", "app|training|anyphone", "!Yes"],
  ["do we need a laptop to set it up", "mobile|connect|easy", "!Yes"], ["is the wait the same for every fridge", "wait", "!Yes"],
  ["is it only for food businesses", "cafe|sector|about", "!Yes"], ["can I add a fourth location", "addsite", "Yes"],
  ["do I need a separate login for my second restaurant", "addsite|addlogin", "!Yes"], ["will an open door trigger a text", "door", "No"],
  ["is it celsius only", "celsius|canada", "!Yes"], ["can my staff get alerts on whatsapp", "channels", "!Yes"],
  ["do you offer a guarantee", "guarantee", "-"], ["what's your uptime", "guarantee"],
  // Mixed basics.
  ["what does the walk-in read now", NOWS], ["anything I should know about right now", NOWS],
  ["who gets texted if the freezer fails", "team|ifwarm"], ["add Luis to the alert list, number 555 0199", "team"],
  ["how much is it per month for 2 locations", { v: "quote|price", all: "quote|price|bill" }], ["how do I stop alerts while we defrost", "unitpause"],
  ["mute morgan until tomorrow", "quiet"], ["how quick are the texts", "speed"],
  ["where's my invoice", { v: "miss|price", all: "bill" }], ["what's in the inspector log", { v: "log", all: "log|miss" }],
  ["does it work with elitech", "sensors", "Yes"], ["how do I connect an elitech logger", "connect|sensors"],
  ["what if the sensor battery runs out", "battery"], ["can I see the alerts from last week", { v: "miss", all: "week" }],
  ["how long is the trial", "trialend|trial"], ["do you keep records for 2 years", "retention"],
  // Not ours.
  ["can you book a fridge engineer", "miss"], ["what's the weather in london", "miss"],
  ["recommend a good walk-in fridge brand", "miss|sensors"], ["can you text my customers", "miss|team"],
];

test("3.48.0: round 25's unseen batch, scored once before it was put right, gets its answers too", async () => {
  assert.ok(ROUND25_UNSEEN.length >= 100, String(ROUND25_UNSEEN.length));
  const { wrong, asked, missed, right, confident } = await scoreLeads(ROUND25_UNSEEN, ROUND25_AT);
  if (process.env.PILOT_SCORE) console.log(`UNSEEN25 ${right}/${asked} right, ${confident} confident wrong, ${missed} honest notes\n${wrong.join("\n")}`);
  assert.deepEqual(wrong, []);
});

test("3.48.0: the reviewer's confident wrong answers, partial answers and misses are put right, true to the code", async () => {
  const ask = async (chat, words) => { const got = chat.send(words); const topic = got.label ? chat.given.answeredTopic() : null; const text = got.promise ? await got.promise : (got.text || got.note || ""); await chat.tick(); return { topic, text }; };
  const v = () => chatAt("/pricing", { signedIn: false });
  const today = () => chatAt("/today", { overview: realDemo() });
  const trial = () => chatAt("/console", { overview: bigOverview({ trial: true }) });
  const demo = (o) => chatAt("/console", { overview: o || realDemo({ closedByHand: true }), rotations: realRota(), people: DEMO_PEOPLE });
  // Sold or shared: "No."; safe: "Yes."; who sees it: no lead.
  const sold = await ask(v(), "is my data sold to anyone");
  assert.equal(sold.topic, "privacy");
  assert.match(sold.text, /^No\. What we keep:/);
  assert.match(sold.text, /Nothing is sold or used to train anything\./);
  assert.match((await ask(v(), "is my data safe with you")).text, /^Yes\. What we keep:/);
  assert.match((await ask(v(), "do you share my data with third parties")).text, /^No\. /);
  assert.match((await ask(v(), "who can see my temperature readings")).text, /^The people who can sign in to your account see your readings/);
  // Every hard-coded lead follows the question.
  assert.match((await ask(v(), "do I need a sensor to try it")).text, /^No, you can try it with no sensor at all:/);
  assert.match((await ask(v(), "do my staff need training")).text, /^No\. Nobody has to learn the console/);
  assert.match((await ask(v(), "is it fahrenheit only")).text, /^No: press \*\*°F\*\*/);
  assert.match((await ask(v(), "do I have to pay yearly")).text, /^\*\*No: monthly is fine\./);
  assert.match((await ask(v(), "is the alert wait fixed")).text, /^No: each unit has its own, and you can change it\./);
  assert.match((await ask(v(), "do I need a separate account for each site")).text, /^No: one account takes every location\./);
  assert.match((await ask(v(), "do I need a computer to use it")).text, /^No\. The console/);
  assert.match((await ask(v(), "is it only for restaurants")).text, /^No: Kryozyn is made for cafés and small restaurants first/);
  // Proof of monitoring for an insurer, never the food-loss pack.
  for (const chat of [v(), demo()]) {
    const proof = await ask(chat, "how do I give the insurance company proof we monitor 24/7");
    assert.equal(proof.topic, "proof");
    assert.match(proof.text, /\*\*Proof\*\* tab, under \*\*Proof of monitoring\*\*: pick the location \(or every location\) and the month, press \*\*Make the report\*\*, then share its link and code/);
    assert.doesNotMatch(proof.text, /^For the food thrown away/);
  }
  // Who closed it and why: the latest closed alert's story, by first name, with its reason.
  const closed = await ask(demo(), "who closed it and why");
  assert.equal(closed.topic, "week");
  assert.match(closed.text, /\*\*Morgan\*\* closed it at [^,]+, 55 minutes after it opened, with the reason “Called for a repair”/);
  assert.doesNotMatch(closed.text, /Pilot can't say why it happened/);
  const shut = await ask(demo(), "who shut the bakery alert and what reason did they give");
  assert.equal(shut.topic, "week");
  assert.match(shut.text, /with the reason “Called for a repair”/);
  const priya = await ask(today(), "who closed it and why");
  assert.match(priya.text, /^\*\*Old Mill \/ Walk-in freezer\*\*[\s\S]*\*\*Priya\*\* closed it at [\s\S]*What was written on it \(\*\*Priya\*\*\): “Door left ajar/);
  // The week's list names who closed each alert and the reason given.
  assert.match((await ask(demo(), "how many alerts this week")).text, /closed by hand while still out of range at 46\.5°F, by Morgan \(“Called for a repair”\)/);
  assert.match((await ask(today(), "how many alerts this week")).text, /closed by hand once back in range, by Priya, answered in 7 minutes, food kept/);
  // A unit and its last problem.
  const mill = await ask(demo(), "when did the Old Mill freezer last have a problem");
  assert.equal(mill.topic, "week");
  assert.match(mill.text, /^\*\*Old Mill \/ Walk-in freezer\*\*, .+\(worst 21\.0°F\)/);
  // Theo's role, from the people who can sign in, fetched when asked first.
  // Not loaded yet (the Team card hasn't drawn): fetched once, then Theo's own role.
  let fetched = 0;
  let loaded;
  const lazy = chatAt("/console", { overview: realDemo(), get people() { return loaded; },
    loadPeople: () => { fetched += 1; loaded = DEMO_PEOPLE; return Promise.resolve(DEMO_PEOPLE); } });
  const theo = await ask(lazy, "is Theo allowed to acknowledge alerts");
  assert.equal(theo.topic, "canrole");
  assert.equal(fetched, 1);
  assert.match(theo.text, /^\*\*Theo is a viewer\.\*\* A \*\*viewer\*\* sees everything but changes nothing/);
  assert.match((await ask(lazy, "can priya answer alerts")).text, /^\*\*Priya is an operator\.\*\*/);
  assert.equal(fetched, 1);
  assert.match((await ask(demo(), "is Theo allowed to acknowledge alerts")).text, /^\*\*Theo is a viewer\.\*\*/);
  assert.match((await ask(demo(), "is priya an owner")).text, /^\*\*No: Priya is an operator\.\*\*/);
  assert.match((await ask(demo(), "can Bob answer alerts")).text, /^\*\*Bob isn't one of the people who can sign in\*\*/);
  const consoleJs = fsx.readFileSync(app("console.js"), "utf8");
  assert.ok(consoleJs.includes('return api("/api/accounts/users").then((team) => { state.team = team; return teamFirstNames(team); }, () => null);'));
  assert.ok(consoleJs.includes("people: () => (state.token && state.team ? teamFirstNames(state.team) : null),"));
  // Text limits for an owner: the text cap, never a unit's temperature limit.
  const cap = await ask(demo(), "are there limits on texts");
  assert.equal(cap.topic, "textcap");
  assert.match(cap.text, /\*\*There is a ceiling for each business each day/);
  // A registered company: who makes it, and no registration detail made up.
  const company = await ask(v(), "are you a real registered company");
  assert.equal(company.topic, "company");
  assert.match(company.text, /^\*\*Kryozyn is a product of MTRX Horizyn\*\*/);
  assert.match(company.text, /Pilot has no registration details to give you: no company number or place of registration is published/);
  assert.match(company.text, /\[the agreements page\]\(\/legal\)/);
  assert.doesNotMatch(company.text, /registered in|company number is|Ltd\b|LLC\b/);
  // The phone call on the trial: one consistent answer.
  const call = await ask(trial(), "can I try the phone call");
  assert.equal(call.topic, "calls");
  assert.match(call.text, /^\*\*Yes: the free trial includes 5 alert calls\*\*, so you can hear one\./);
  // 3.49.0: in plain words ("with **and ring the first person** ticked" read as garbled).
  assert.match(call.text, /on the \*\*Team\*\* tab, tick the box “and ring the first person” next to \*\*Send a test alert\*\*, then press \*\*Send a test alert\*\*/);
  assert.doesNotMatch(call.text, /Trial and Starter send texts/);
  for (const chat of [v(), trial(), demo()]) assert.doesNotMatch((await ask(chat, "will you call me at 3am")).text, /Trial and Starter send texts/);
  assert.match((await ask(v(), "does starter include phone calls")).text, /^\*\*No: Starter sends texts, not phone calls\.\*\*/);
  // What it does: the home page's four steps.
  const about = await ask(v(), "what does this thing actually do");
  assert.equal(about.topic, "about");
  for (const step of [/1\. \*\*Every reading is scored, not just recorded\.\*\*/, /2\. \*\*When it stays out, everyone on call is texted\*\*/, /3\. \*\*If nobody answers, the phone rings\*\*/, /4\. \*\*Everything is written down as it happens:\*\*/]) assert.match(about.text, step);
  // The sensors paid for, from the bill.
  const paid = await ask(demo(), "how many sensors am I paying for");
  assert.equal(paid.topic, "usage");
  assert.match(paid.text, /^\*\*Your bill: Growth, 3 locations \(20 sensors\), \$447 a month\.\*\* 20 sensors in use/);
  assert.match((await ask(trial(), "how many sensors am I paying for")).text, /^\*\*Nothing yet: the free trial isn't billed\.\*\*/);
  // Renaming (3.49.0: there is a Rename button now; it was "there's no
  // rename in the console" with the way round it).
  const rename = await ask(demo(), "can I rename the walk-in");
  assert.equal(rename.topic, "rename");
  assert.match(rename.text, /^Yes\. Press \*\*Rename\*\* on the unit's card/);
  // A cheaper plan: the Money tab, truthfully.
  const cheaper = await ask(demo(), "change my plan to the cheaper one");
  assert.equal(cheaper.topic, "planchange");
  // 3.49.0: asked for at renewal on the Money tab, shown as pending.
  assert.match(cheaper.text, /^\*\*Moving down happens at renewal, and you ask for it on the Money tab:\*\*/);
  assert.match(cheaper.text, /so it wouldn't hold your 20 units at 3 locations as things stand/);
  assert.match((await ask(trial(), "change my plan to the cheaper one")).text, /^On the \*\*Money\*\* tab, under \*\*What you pay\*\*, choose \*\*Starter\*\*, \*\*Growth\*\* or \*\*Enterprise\*\*\./);
  // No smartphone: any phone that gets texts.
  const nokia = await ask(v(), "my chef doesn't have a smartphone, can he still get alerts");
  assert.equal(nokia.topic, "anyphone");
  assert.match(nokia.text, /^Yes\. \*\*Any mobile that gets texts works\.\*\*/);
  // The UK: nothing tied to the US, true to the code.
  const uk = await ask(v(), "do you work in the UK");
  assert.equal(uk.topic, "country");
  // 3.49.0: the country picker, and the number as it will be texted.
  assert.match(uk.text, /\*\*07700 900123\*\* in the UK is saved as \*\*\+44 7700 900123\*\*, as it will be texted/);
  assert.match(uk.text, /Prices are in US dollars/);
  // The past, warmest or coldest: History, honestly; and a unit with no alert said so.
  assert.equal((await ask(today(), "what got warmest overnight")).topic, "overnight");
  const cold = await ask(demo(), "what was the coldest the ice cream freezer got this week");
  // 3.50.0: the unit's own coldest of the week, from the overview's week.
  assert.equal(cold.topic, "unitweek");
  assert.match(cold.text, /^\*\*Harbourside \/ Ice-cream freezer\*\*'s coldest (?:in the last 7 days|since its first reading on [^*]+) was \*\*0\.8°F\*\*/);
  // The rest of the transcripts.
  assert.match((await ask(demo(), "what did that alert cost us")).text, /^What an alert cost is what your team wrote down/);
  assert.match((await ask(demo(), "what's our average response time to alerts")).text, /^\*\*On average, 7 minutes from an alert opening to someone pressing I'm on it\*\*/);
  assert.match((await ask(demo(), "mute Priya for tonight")).text, /^Pilot doesn't mute anyone itself\. To stop texts to Priya tonight: press \*\*Mute\*\* beside Priya/);
  assert.match((await ask(v(), "what's the cheapest plan with phone calls")).text, /^\*\*Growth is the cheapest plan with phone calls: \$149 a month a location for a restaurant\.\*\*/);
  const promise = await ask(v(), "can you guarantee you'll catch every failure");
  assert.equal(promise.topic, "guarantee");
  assert.match(promise.text, /^\*\*No: nothing can promise to catch every failure, and Kryozyn doesn't\.\*\*/);
  // The AI key note, in a business tool's words.
  assert.equal(today().given.keyNoteShort, "The account holder adds the AI helper key.");
});

// ---------------------------------------------------------------- 3.49.0: round 26

// Round 26's table: written before anything was changed, and scored as it
// stood (CHANGELOG 3.49.0), in four places: a visitor (/pricing), the
// demo's paying owner on the console (bills, people and rotations), a
// business on the trial, and somebody signed in on a page with none of
// their data (/help). An id that needs the business's own data is the
// honest note where Pilot can't see it.
const OWN_DATA26 = new Set(["lossnote", "bill", "week", "warmest", "sites", "pastalert", "usage", "worstsite", "canrole", "person", "overnight"]);
const COMM = "commission";
const WHERE = "datawhere";
// The business's own name: said from the account, or (with none to see)
// that Pilot can't see one here, never the maker's name.
const BIZ = "bizname";
const PERSON = { v: "miss", s: "miss", t: "person|miss", all: "person" };
const WHYFOOD = { v: "miss|food", s: "miss|food", t: "pastalert|week|miss", all: "pastalert" };
const CHEAP = "cheapest";
const NEXTUP = "calls|oncall";
const AFTER = { o: "trialafter|trialend|bill", all: "trialafter|trialend" };
const WHOLIM = { v: "roles", s: "roles", all: "roles|canrole" };
const OVERN = { v: "miss|history", s: "miss|history", all: "overnight" };
const EXPORT = "export";
const PW = { v: "pwchange|password", all: "pwchange" };
const LAPSE = "lapse";
const FIRST = { v: "next|steps", all: "next" };
const ROLES = "roles";
const PHARM = "pharmacy|sector";
const MOVEDOWN = { v: "planchange|plan", all: "planchange" };
const NUMBER = "number";
const R26_NOW = { v: "status|miss", s: "status|miss", all: "status" };
const ROUND26 = [
  // 1. A share of what it saves: "No", a flat price.
  ["do you take a percentage of the food you save me", COMM, "No"], ["do you take a cut of what you save us", COMM, "No"],
  ["is there a commission on savings", COMM, "No"], ["do you charge a % of the stock you protect", COMM, "No"],
  ["r u gonna take a slice of the money i save", COMM], ["is your fee based on how much food you save", COMM, "No"],
  ["do I pay you more if you save more food", COMM, "No"], ["is the price a share of the savings", COMM, "No"],
  ["how do you make money, a cut of savings?", COMM], ["do you charge commission", COMM, "No"],
  ["any fee on savings", COMM], ["do you get paid per alert or a percentage of stock saved", COMM, "No"],
  ["whats your cut", COMM], ["is it a flat fee or a percentage", COMM],
  // Where the data is kept: what the privacy statement says, never how long.
  ["is my data kept in europe", WHERE, "-"], ["where is my data stored", WHERE, "-"],
  ["what country are your servers in", WHERE, "-"], ["is our data held in the US", WHERE, "-"],
  ["where do you host the readings", WHERE, "-"], ["are the servers in the uk", WHERE, "-"],
  ["do you store data inside the EU", WHERE, "-"], ["wheres the data kept", WHERE, "-"],
  ["which data centre is my data in", WHERE, "-"], ["can my data stay in canada", WHERE, "-"],
  ["is the data hosted on aws", WHERE, "-"], ["where physically do my temps live", WHERE, "-"],
  // The business's own name on the account.
  ["whats the registered company name on our account", BIZ, "-"], ["what's my business name on here", BIZ, "-"],
  ["what name is on our account", BIZ, "-"], ["which business am I signed in as", BIZ, "-"],
  ["how do i change our business name", BIZ], ["what company is this account for", BIZ, "-"],
  ["is our account under juniper and vine", BIZ], ["rename our company on the account", BIZ],
  ["what is the name of my business in kryozyn", BIZ, "-"], ["our trading name is wrong, how do i fix it", BIZ],
  // Why X kept or threw the food: the closed alert of that person.
  ["y did priya keep the food", WHYFOOD], ["why did priya keep the food", WHYFOOD],
  ["why did morgan bin the bakery stuff", { v: "miss|food", s: "miss|food", t: "pastalert|week|miss", all: "pastalert|lossnote" }], ["why did morgan throw the food away", { v: "miss|food", s: "miss|food", t: "pastalert|week|miss", all: "pastalert|lossnote" }],
  ["what made priya decide the food was fine", WHYFOOD], ["priya kept the freezer stock, why", WHYFOOD],
  ["why'd morgan chuck the food", { v: "miss|food", s: "miss|food", t: "pastalert|week|miss", all: "pastalert|lossnote" }], ["what reason did priya give for keeping it", WHYFOOD],
  // 2. Anything cheaper.
  ["anything cheaper than starter", CHEAP, "-"], ["is there a plan cheaper than starter", CHEAP, "No"],
  ["whats the cheapest plan", CHEAP, "-"], ["cheapest option you have?", CHEAP],
  ["do you have a cheaper plan for one fridge", CHEAP], ["lowest price plan", CHEAP],
  ["is $59 the lowest", CHEAP], ["anything under 59 a month", CHEAP],
  // Sensor brands: no Yes or No to a which or what.
  ["which sensor brands work", "sensors", "-"], ["what sensor brands work with it", "sensors", "-"],
  ["what brands of sensors do you support", "sensors", "-"], ["which thermometers are compatible", "sensors", "-"],
  ["what sensors can i use", "sensors", "-"], ["which probes work with kryozyn", "sensors", "-"],
  ["what make of sensor should i get", "sensors", "-"], ["does it work with sensorpush", "sensors", "!No"],
  // Who next, when nobody answers.
  ["who gets texted if nobody answers", NEXTUP, "-"], ["who's next if i dont answer", NEXTUP, "-"],
  ["if morgan doesnt pick up who do you call", NEXTUP], ["who do you ring after me", NEXTUP, "-"],
  ["who is second in line for alerts", NEXTUP, "-"], ["what's the escalation order", NEXTUP, "-"],
  ["if nobody answers who gets called next", NEXTUP], ["who gets the call when the first person ignores it", NEXTUP, "-"],
  // The price once the trial ends.
  ["how much once the trial ends", AFTER, "-"], ["what will i pay after the trial", AFTER, "-"],
  ["what does it cost when the free trial is over", AFTER, "-"], ["price after trial?", AFTER],
  ["after 14 days how much is it", AFTER, "-"], ["what happens to the price after the trial", AFTER, "-"],
  // Who may change a limit.
  ["who's allowed to change fridge limits", WHOLIM, "-"], ["who can change the temperature limits", WHOLIM, "-"],
  ["can a viewer change a limit", ROLES, "No"], ["which role can edit the alert limits", WHOLIM, "-"],
  ["who can edit limits on our account", WHOLIM, "-"], ["can operators change limits", ROLES, "Yes"],
  // Monthly to yearly later.
  ["switch monthly to yearly later", "yearly", "-"], ["can i go yearly later on", "yearly", "Yes"],
  ["how do i change from monthly to annual", "yearly", "-"], ["move us to yearly billing next year", "yearly"],
  ["can i switch to annual at renewal", "yearly", "Yes"], ["start monthly and switch to yearly", "yearly"],
  // 3. A named person on the account.
  ["what does theo do here", PERSON, "-"], ["who is theo marsh", PERSON, "-"],
  ["who's priya", PERSON, "-"], ["what's morgan's role", PERSON, "-"],
  ["who is ade", PERSON, "-"], ["tell me about theo", PERSON, "-"],
  ["what is priya lund's job on the account", PERSON, "-"], ["is theo on the alert list", { v: "miss", s: "miss", t: "person|miss", all: "person|canrole" }],
  // Warmest overnight.
  ["which fridge was warmest overnight", OVERN, "-"], ["what was the hottest unit last night", OVERN, "-"],
  ["warmest fridge overnight?", OVERN], ["which freezer got warmest last night", OVERN, "-"],
  ["how warm did the walk-in get overnight", OVERN, "-"], ["what was the highest temp last night", OVERN, "-"],
  ["did anything get warm overnight", { v: "miss|history", s: "miss|history", all: "overnight|week" }], ["max temperature overnight for the bar fridge", OVERN],
  // Download everything.
  ["can I download all my data", EXPORT, "Yes"], ["how do i export everything", EXPORT, "-"],
  ["get a copy of all our records", EXPORT], ["download all my temperature data", EXPORT],
  ["can i take my data with me if i leave", EXPORT, "!No"], ["export all readings to a file", EXPORT],
  ["where's the download everything button", EXPORT, "-"], ["i want a backup of all my data", EXPORT],
  // Changing a password.
  ["hw do i chnge my pasword", PW, "-"], ["how do i change my password", PW, "-"],
  ["change password", PW], ["i want a new password", PW],
  ["where do i update my pasword", PW, "-"], ["reset my password please", { v: "password|pwchange", all: "pwchange" }],
  ["can i change my password", PW, "Yes"], ["how to change login password", PW, "-"],
  // Closed for a while: the pause.
  ["we're closed for 2 months", "pause"], ["we close for the winter, what do we do", "pause", "-"],
  ["closed for january can i stop paying", "pause"], ["shutting for 6 weeks for a refit", "pause"],
  ["seasonal business, closed 3 months a year", "pause"], ["can i pause for the off season", "pause", "Yes"],
  ["how do i pause the account", "pause", "-"], ["going on a long holiday, pause it", "pause"],
  // Is the food OK: guidance with the real time above the limit.
  ["is the bakery food OK to use", { v: "food", s: "food", t: "food", all: "food|lossnote" }], ["can we still use the stuff in the bakery fridge", { v: "food", s: "food", t: "food", all: "food|lossnote" }],
  ["is the food in the bakery fridge safe", { v: "food", s: "food", t: "food", all: "food|lossnote" }], ["should we throw out the bakery fridge food", { v: "food", s: "food", t: "food", all: "food|lossnote" }],
  ["is the food safe", "food"], ["r the cakes ok after that alert", { v: "food|miss", s: "food|miss", all: "food|lossnote" }],
  // What if I stop paying.
  ["what happens if I stop paying", LAPSE, "-"], ["if i dont pay do the alerts stop", LAPSE],
  ["what if my card fails", LAPSE], ["do you switch off alerts if a bill is late", LAPSE, "No"],
  ["what happens when the trial runs out and i havent paid", { all: "lapse|trialafter" }], ["will monitoring stop if we miss a payment", LAPSE, "No"],
  ["if we're late paying do you stop watching the fridges", LAPSE, "!Yes"], ["what if an invoice goes unpaid", LAPSE],
  // No smartphones.
  ["my cooks dont have smartphones", "anyphone"], ["staff only have old nokias", "anyphone"],
  ["does it work on a flip phone", "anyphone", "!No"], ["my chef has a basic phone with no apps", "anyphone"],
  ["do they need an iphone", "anyphone", "!Yes"], ["can alerts go to a dumb phone", "anyphone", "!No"],
  // What should I do first.
  ["what should I do first", FIRST, "-"], ["where do i start", FIRST, "-"],
  ["first steps?", FIRST], ["just signed up, now what", FIRST, "-"],
  ["what do i set up first", FIRST, "-"], ["whats step one", FIRST, "-"],
  // No sensor yet.
  ["I don't have a sensor yet", "try"], ["i havent bought sensors yet can i try", "try"],
  ["no sensors yet", "try"], ["can i test it before buying a sensor", "try", "!No"],
  ["we're waiting on our sensors to arrive", "try"], ["dont own any hardware yet", "try"],
  // Outside the US.
  ["I'm in london, can I use this", "country"], ["we're a cafe in manchester", "country|cafe"],
  ["do you work in ireland", "country", "!No"], ["does it work in australia", "country", "!No"],
  ["can a uk business sign up", "country", "!No"], ["i'm based in england", "country"],
  ["do you support uk phone numbers", "country|number", "!No"], ["is it only for america", "country", "!Yes"],
  // Viewer, operator and owner.
  ["viewer vs operator", ROLES, "-"], ["what's the difference between a viewer and an operator", ROLES, "-"],
  ["what can an operator do", ROLES, "-"], ["what roles are there", ROLES, "-"],
  ["what does an owner do that an operator can't", ROLES, "-"], ["what can a viewer see", ROLES, "-"],
  ["should my chef be an operator or viewer", ROLES], ["explain the roles", ROLES],
  // Pharmacies.
  ["do you work with pharmacies", PHARM, "!No"], ["is this for pharmacies too", PHARM, "!No"],
  ["we're a pharmacy, any good?", PHARM], ["vaccine fridge in a chemist", PHARM],
  ["pharmacy pricing?", PHARM], ["do you do drugstores", PHARM, "!No"],
  // 5. Renaming a unit, and moving down at renewal.
  ["can I rename the walk-in", "rename", "Yes"], ["how do i rename a fridge", "rename", "-"],
  ["change the name of the bar fridge", "rename"], ["the walk in is labelled wrong", "rename"],
  ["rename unit", "rename"], ["call the prep fridge 'pastry' instead", "rename"],
  ["can i move down to starter", MOVEDOWN], ["downgrade at renewal", MOVEDOWN],
  ["switch to a cheaper plan when it renews", MOVEDOWN], ["how do i downgrade", MOVEDOWN, "-"],
  ["drop to starter next term", MOVEDOWN], ["we only need one site now, go smaller plan", MOVEDOWN],
  // 4. Phone numbers.
  ["how do i add a uk mobile", "number|country"], ["do i need the +44", "number|country"],
  ["what format should the phone number be", NUMBER, "-"], ["i typed 07700 900123 is that ok", NUMBER],
  ["do i put the country code on the number", "number|country"], ["change priya's number", NUMBER],
  // The test alert's call, in plain words.
  ["how do i test the phone call", "testalert|calls", "-"], ["can i hear what the call sounds like", "calls|testalert", "!No"],
  ["send a test alert", "testalert"], ["test text please", "testalert"],
  // The broad sweep: what a café or shop owner asks.
  ["how much is it for a small cafe", "price|plan|cafe|quote"], ["what does it cost a month", "price"],
  ["is there a free trial", "trial", "!No"], ["do i need a credit card for the trial", "trial", "!Yes"],
  ["what sensors do i need", "sensors"], ["do you sell the sensors", "sensors", "!Yes"],
  ["how do i connect a sensor", "connect"], ["how long does setup take", "setuptime|easy"],
  ["do i need an electrician", "easy", "!Yes"], ["who gets the texts", "team|oncall"],
  ["can i add my manager to the alerts", "team"], ["how do i stop texts at night", "quiet"],
  ["will opening the door set it off", "door", "!Yes"], ["what if the power goes out", "power"],
  ["will you phone me at 3am", "calls"], ["how do i print a log for the inspector", "log"],
  ["does it help with haccp", "haccp", "!No"], ["is anything warm right now", R26_NOW],
  ["how many alerts this week", { v: "miss", s: "miss", all: "week" }], ["what am i paying", { v: "miss|price", s: "miss|price", all: "bill|usage" }],
  ["how do i cancel", "cancel"], ["is there a contract", "cancel", "!Yes"],
  ["is my data sold", "privacy", "!Yes"], ["is there an app", "app"],
  ["can i see it on my phone", "mobile", "!No"], ["can i get alerts by email", "email"],
  ["does it do whatsapp", "channels"], ["how fast will i get a text", "speed"],
  ["can i change how long it waits before texting", "wait", "!No"], ["change the walk-in limit to 38", "limit"],
  ["what temp should a fridge be", "limits"], ["add another fridge", "addunit"],
  ["add a second location", "addsite"], ["remove a fridge", "removeunit"],
  ["take someone off the alerts", "removeperson"], ["sensor battery is low", "battery"],
  ["my sensor stopped sending readings", "noreadings"], ["my sensor reads celsius", "celsius"],
  ["how is this better than a thermometer alarm", "versus"], ["do my staff need training", "training", "!Yes"],
  ["is there a setup fee", "fees", "!Yes"], ["is it cheaper if i pay yearly", "yearly", "!No"],
  ["how long do you keep my readings", "retention"], ["how do i prove to my insurer we monitor", "proof"],
  ["how do i make an insurance claim pack", "pack"], ["can someone hack my fridges", "security"],
  ["who makes kryozyn", "company"], ["can you promise you'll never miss a failure", "guarantee", "!Yes"],
  ["what does kryozyn actually do", "about|what"], ["show me a demo", "demo"],
  ["how do i sign up", { v: "signup", all: "signup" }], ["where do i put my address for the pack", "address"],
  ["stop alerts while we defrost the freezer", "unitpause"], ["is anything about to fail", { v: "forecast|miss", all: "forecast" }],
  ["how much food has it saved us", { v: "saved", all: "saved" }], ["how many texts a day max", "textcap"],
  ["what does the alert text say", "alerttext"], ["can a manager only see one site", "sitescope", "!Yes"],
  ["who was told about the bakery alert", { v: "whotold|miss", s: "whotold|miss", all: "whotold" }], ["my test text never came", "testfail"],
  ["why didn't anyone call me", "whycall|delivery"], ["which site has the most alerts", { v: "miss", s: "miss", all: "worstsite" }],
  ["what's the warmest fridge right now", { v: "miss", s: "miss", all: "warmest" }], ["who is on call this weekend", { v: "oncall|miss", s: "oncall|miss", all: "oncall" }],
  // Not ours: the honest note.
  ["do you integrate with square", "miss"], ["can you order more milk", "miss"],
  ["what's the best ice machine", "miss"], ["how do i get a food hygiene rating of 5", "miss|haccp"],
  ["can you do my rota for staff shifts", "miss|oncall"], ["recommend a fridge repair company near me", "miss"],
  ["write my food safety plan", "miss|haccp"], ["what's the weather this weekend", "miss"],
];

const ROUND26_AT = {
  v: () => chatAt("/pricing", { signedIn: false }),
  o: () => chatAt("/console", { overview: realDemo({ closedByHand: true }), rotations: realRota(), people: DEMO_PEOPLE, bills: DEMO_BILLS,
    escalation: DEMO_FIXTURE.escalation, alertList: DEMO_FIXTURE.alert_list }),
  t: () => chatAt("/console", { overview: bigOverview({ trial: true }) }),
  s: () => chatAt("/help", { signedIn: true }),
};
// Each row's want, said for each of the four places: an answer from the
// business's own data is the honest note where Pilot can't see any.
function perPlace26(table) {
  return table.map(([words, want, lead]) => {
    const per = {};
    for (const who of Object.keys(ROUND26_AT)) {
      const raw = String(typeof want === "string" ? want : (want[who] || want.all));
      per[who] = raw.split("|").map((x) => ((who === "v" || who === "s") && OWN_DATA26.has(x) ? "miss" : x)).join("|");
    }
    return lead ? [words, per, lead] : [words, per];
  });
}

test("3.49.0: round 26's table: a share of savings, where data lives, the business's name, people, overnight, roles, numbers, renaming and moving down, never a confident wrong answer", async () => {
  assert.ok(ROUND26.length >= 250, String(ROUND26.length));
  const { wrong, asked, missed, right, confident } = await scoreLeads(perPlace26(ROUND26), ROUND26_AT);
  if (process.env.PILOT_SCORE) console.log(`ROUND26 ${right}/${asked} right, ${confident} confident wrong, ${missed} honest notes\n${wrong.join("\n")}`);
  assert.deepEqual(wrong, []);
});

// Round 26's unseen batch: written after the table above passed, scored
// once as it stood (CHANGELOG 3.49.0), then put right where it missed.
const ROUND26_UNSEEN = [
  // A share of savings.
  ["will you bill me based on what you save", COMM, "No"], ["is your price tied to the stock you rescue", COMM, "No"],
  ["do you earn a commission on the food", COMM, "No"], ["percentage of savings or fixed price?", COMM],
  ["you dont take a cut of my savings do you", COMM],
  // Where the data lives.
  ["are you hosted in europe", WHERE, "-"], ["where are your servers", WHERE, "-"],
  ["does my data leave the uk", WHERE, "-"], ["which cloud do you use for storage", { all: "datawhere|miss" }],
  ["is the data stored in america", WHERE, "-"],
  // The business's name.
  ["what's our business called on the account", BIZ, "-"], ["can I change the restaurant name on the account", BIZ],
  ["the company name on our bills is spelt wrong", BIZ], ["whose account is this", { all: "bizname|miss" }],
  // Why someone kept or threw food.
  ["why did priya decide to keep the freezer stock", WHYFOOD], ["what made morgan throw the bakery stuff out", { v: "miss|food", s: "miss|food", t: "pastalert|week|miss", all: "pastalert|lossnote" }],
  ["why'd priya keep it", { v: "miss|food", s: "miss|food", t: "pastalert|week|miss", all: "pastalert|week" }],
  // Cheaper.
  ["got anything less than 59 dollars", CHEAP], ["what's your lowest price plan", CHEAP],
  ["is there a free plan", { all: "cheapest|trial|price" }], ["cheapest way to use kryozyn", CHEAP],
  // Brands.
  ["which brands of probe do you support", "sensors", "-"], ["what sensor makers work", "sensors", "-"],
  ["what thermometers can we use", "sensors", "-"],
  // Who next.
  ["who's called after the first person", NEXTUP, "-"], ["what order do you call people in", NEXTUP, "-"],
  ["if i miss the text who gets it next", NEXTUP],
  // After the trial.
  ["what's the cost after my free trial", AFTER, "-"], ["how much will i be charged when the trial finishes", AFTER, "-"],
  // Who may change limits.
  ["who has permission to change the alarm temperature", WHOLIM, "-"], ["can a viewer edit the limits", ROLES, "No"],
  ["which users can change fridge limits", WHOLIM, "-"],
  // Yearly later.
  ["can i change to annual billing later", "yearly", "Yes"], ["going from monthly to yearly, how", "yearly"],
  // A named person.
  ["who is morgan", PERSON, "-"], ["what's theo's job", PERSON, "-"], ["tell me about priya", PERSON, "-"],
  // Overnight.
  ["which walk-in was warmest overnight", OVERN, "-"], ["what was the hottest fridge during the night", OVERN, "-"],
  ["highest temperature last night?", OVERN], ["was anything warm last night", { v: "miss|history", s: "miss|history", all: "overnight|week" }],
  ["coldest freezer overnight", OVERN],
  // Downloads.
  ["how do i download all our records", EXPORT, "-"], ["export everything to a file please", EXPORT],
  ["can i get all my data out", { all: "export|miss" }], ["backup all readings", EXPORT],
  // Passwords.
  ["how can i change my pasword", PW, "-"], ["update my password", PW], ["new pasword please", PW],
  ["where's the change password button", PW, "-"],
  // Closed a while.
  ["we're shutting for the winter", "pause"], ["closed for three weeks over summer", "pause"],
  ["can we pause while we renovate", "pause", "Yes"], ["the cafe closes for 2 months each year", "pause"],
  // Food.
  ["is the stuff in the bakery fridge safe to sell", { v: "food", s: "food", t: "food", all: "food|lossnote" }], ["can we serve the food from the bakery fridge", { v: "food", s: "food", t: "food", all: "food|lossnote" }],
  // Not paying.
  ["what if we can't pay a bill", LAPSE], ["do alerts stop when an invoice is overdue", LAPSE, "No"],
  ["if my card bounces what happens", LAPSE],
  // No smartphones.
  ["half my staff have no smartphone", "anyphone"], ["will it text a basic mobile", "anyphone", "!No"],
  // First steps.
  ["what do i do first after signing up", FIRST, "-"], ["where should we begin", FIRST, "-"],
  // No sensor.
  ["we haven't got any sensors yet", "try"], ["dont have hardware, can i still try it", "try", "!No"],
  // Abroad.
  ["we're in dublin", "country"], ["do you serve customers in the uk", "country", "!No"],
  ["can I use it in scotland", "country", "!No"],
  // Roles.
  ["operator or owner, which should my manager be", ROLES], ["what's a viewer allowed to do", ROLES, "-"],
  ["can owners change the plan", ROLES, "Yes"], ["difference between owner and operator", ROLES, "-"],
  // Pharmacies.
  ["do you support pharmacies", PHARM, "!No"], ["pharmacy here, does it suit us", PHARM],
  // Renaming and moving down.
  ["rename the bar fridge", "rename"], ["how can i change a fridge's name", "rename", "-"],
  ["can i move to starter when we renew", MOVEDOWN], ["downgrade please", MOVEDOWN],
  ["switch us to a smaller plan at renewal", MOVEDOWN],
  // Numbers.
  ["can i put a uk number on the alerts", "number|country"], ["what country code do i use", "number|country"],
  ["is 07911 123456 ok as a number", NUMBER],
  // The sweep.
  ["how much for one fridge", "price|quote|plan"], ["is there a contract to sign", "cancel", "!Yes"],
  ["how do i add my sous chef to the alerts", "team"], ["will a door left open set off an alert", "door", "!Yes"],
  ["what happens if the wifi goes down", "power"], ["can i get a log for the health inspector", "log"],
  ["is my information secure", "privacy", "!No"], ["how do i send a test text", "testalert"],
  ["can i stop alerts at night", "quiet"], ["is there an iphone app", "app"],
  ["how long do you keep readings for", "retention"], ["do you phone if no one replies", "calls"],
  ["is there a setup charge", "fees", "!Yes"], ["can i see temps on my phone", "mobile", "!No"],
  ["what do the sensors cost", "sensors|price"], ["which plan for a small bakery", "plan|cafe|cheapest"],
  // Not ours.
  ["can you book a fridge engineer", "miss"], ["do you sell fridges", "miss|sensors"],
  ["what's a good temperature for red wine", "miss|limits"], ["can you integrate with xero", "miss"],
];

test("3.49.0: round 26's unseen batch, scored once before it was put right, gets its answers too", async () => {
  assert.ok(ROUND26_UNSEEN.length >= 100, String(ROUND26_UNSEEN.length));
  const { wrong, asked, missed, right, confident } = await scoreLeads(perPlace26(ROUND26_UNSEEN), ROUND26_AT);
  if (process.env.PILOT_SCORE) console.log(`UNSEEN26 ${right}/${asked} right, ${confident} confident wrong, ${missed} honest notes\n${wrong.join("\n")}`);
  assert.deepEqual(wrong, []);
});

test("3.49.0: the reviewer's confident wrong answers, partial answers and misses are put right, true to the code", async () => {
  const ask = async (chat, words) => { const got = chat.send(words); const topic = got.label ? chat.given.answeredTopic() : null; const text = got.promise ? await got.promise : (got.text || got.note || ""); await chat.tick(); return { topic, text }; };
  const v = ROUND26_AT.v;
  const owner = ROUND26_AT.o;
  const trial = ROUND26_AT.t;
  const other = ROUND26_AT.s;
  // A share of what it saves: "No", a flat price, as the home page promises.
  const cut = await ask(v(), "do you take a percentage of the food you save me");
  assert.equal(cut.topic, "commission");
  assert.match(cut.text, /^\*\*No: a flat price, never a share of what the monitoring saved\.\*\* Starter is \$59 a month/);
  assert.match(cut.text, /nothing is ever charged on it/);
  // Where the data is kept: what the privacy statement says, and no retention periods.
  const where = await ask(v(), "is my data kept in europe");
  assert.equal(where.topic, "datawhere");
  assert.match(where.text, /^\*\*The privacy statement doesn't name a country\.\*\* It says your data is stored \*\*on our servers and our sub-processors' servers\*\*/);
  assert.match(where.text, /\[the privacy statement\]\(\/legal#privacy\)/);
  assert.doesNotMatch(where.text, /13 months|30 days|Readings:/);
  // The business's own name, never the maker's; and how to change it.
  const name = await ask(owner(), "whats the registered company name on our account");
  assert.equal(name.topic, "bizname");
  assert.match(name.text, /^\*\*Your account is for Juniper & Vine Kitchens\*\*/);
  assert.doesNotMatch(name.text, /MTRX|product of/);
  assert.match((await ask(owner(), "how do i change our business name")).text, /There's no box to change it in the console: (?:write to \S+|get in touch through \[the help page\]\(\/help\)) with the new name/);
  // Nobody signed in, on any page, is pitched the trial.
  for (const chat of [owner, trial, other]) {
    for (const words of ["how much is it", "is there a free trial", "how do I add my chef", "do you work with pharmacies", "who is on call"]) {
      assert.doesNotMatch((await ask(chat(), words)).text, /Start a free trial|Start with the free|try it free/, words);
    }
  }
  // Why Priya kept the food: her closed alert, never the open one.
  const priya = await ask(owner(), "y did priya keep the food");
  assert.equal(priya.topic, "pastalert");
  assert.match(priya.text, /^\*\*Old Mill \/ Walk-in freezer\*\*/);
  assert.match(priya.text, /What was written on it \(\*\*Priya\*\*\): “Door left ajar/);
  assert.match(priya.text, /That is Priya's own account of why the food was kept/);
  assert.doesNotMatch(priya.text, /Prep fridge, bakery/);
  assert.match((await ask(owner(), "why did morgan throw the food away")).text, /^\*\*Commissary \/ Prep fridge, bakery\*\*/);
  // Partials.
  assert.match((await ask(v(), "anything cheaper than starter")).text, /^\*\*Starter is the cheapest plan, at \$59 a month\*\*/);
  const brands = await ask(v(), "which sensor brands work");
  assert.doesNotMatch(brands.text, /^(?:Most likely, )?(?:Yes|No)\b/);
  assert.match(brands.text, /Elitech, Dickson/);
  const next = await ask(owner(), "who gets texted if nobody answers");
  assert.equal(next.topic, "calls");
  assert.match(next.text, /^Right now an alert text goes to \*\*Morgan\*\* \(on call in your rotation\)/);
  assert.match(next.text, /we phone, in this order: \*\*Morgan\*\*/);
  assert.match(next.text, /\*\*Priya\*\* takes over at the hand-over/);
  const after = await ask(v(), "how much once the trial ends");
  assert.equal(after.topic, "trialafter");
  assert.match(after.text, /Starter, \$59 a month, for one café or shop with up to 3 fridges or freezers; or Growth, \$149 a month a location/);
  const limits = await ask(owner(), "who's allowed to change fridge limits");
  assert.equal(limits.topic, "roles");
  assert.match(limits.text, /^\*\*An operator or an owner\*\* can change a unit's limit/);
  assert.match((await ask(v(), "switch monthly to yearly later")).text, /\*\*Switch to yearly at renewal\*\* under \*\*Your agreement\*\* on the \*\*Money\*\* tab/);
  const ring = await ask(trial(), "can I try the phone call");
  assert.match(ring.text, /tick the box “and ring the first person” next to \*\*Send a test alert\*\*, then press \*\*Send a test alert\*\*/);
  assert.doesNotMatch(ring.text, /with \*\*and ring the first person\*\* ticked|once you've signed up/);
  // A named person on the account.
  const theo = await ask(owner(), "what does theo do here");
  assert.equal(theo.topic, "person");
  assert.match(theo.text, /^\*\*Theo is a viewer\*\* on your account: Theo sees everything but changes nothing/);
  assert.match(theo.text, /Theo isn't on \*\*Who gets alerts\*\*/);
  assert.doesNotMatch(theo.text, /Marsh/);
  const ade = await ask(owner(), "who is ade");
  assert.match(ade.text, /^\*\*Ade doesn't sign in\*\* to the console[\s\S]*Ade is on \*\*Who gets alerts\*\*[\s\S]*Ade takes turns in the on-call rotation/);
  // Last night's warmest, from the overview's own readings.
  const night = await ask(owner(), "which fridge was warmest overnight");
  assert.equal(night.topic, "overnight");
  const warmest = DEMO_FIXTURE.overview.sensors.filter((u) => u.overnight).sort((a, b) => b.overnight.max_display - a.overnight.max_display)[0];
  assert.match(night.text, new RegExp(`^Last night \\(10 PM to 6 AM Central\\), the warmest units:\\n- \\*\\*${warmest.location_name.replace(/[/.*+?^$()]/g, "\\$&")}\\*\\*: ${warmest.overnight.max_display.toFixed(1)}°F`));
  assert.match((await ask(owner(), "how warm did the walk-in freezer at harbourside get overnight")).text, /^Last night \(10 PM to 6 AM Central\), \*\*Harbourside \/ Walk-in freezer\*\* read between \*\*/);
  // The basics, from the code.
  assert.match((await ask(v(), "can I download all my data")).text, /^Yes\. An owner presses \*\*Download everything\*\* on the console's \*\*Setup\*\* tab/);
  const pw = await ask(owner(), "hw do i chnge my pasword");
  assert.equal(pw.topic, "pwchange");
  assert.match(pw.text, /^On the \*\*Team\*\* tab, under \*\*People who can sign in\*\*, type your current password and a new one \(at least 10 characters\), and press \*\*Change password\*\*/);
  assert.match((await ask(owner(), "we're closed for 2 months")).text, /^\*\*The account pause, for 1, 2 or 3 months\.\*\*[\s\S]*Pick \*\*2 months\*\*/);
  assert.match((await ask(v(), "can i pause for the off season")).text, /^\*\*Yes: the account pause, for 1, 2 or 3 months\.\*\*/);
  const food = await ask(owner(), "is the bakery food OK to use");
  assert.match(food.text, /^\*\*Commissary \/ Prep fridge, bakery\*\* went out of range at [^,]+ for 55 minutes, at worst 46\.5°F \(limit 41°F\)/);
  const stop = await ask(v(), "what happens if I stop paying");
  assert.equal(stop.topic, "lapse");
  assert.match(stop.text, /^\*\*A late bill never switches alerts off while your agreement runs\.\*\* We send reminders, and once a bill is more than 45 days late the reports, certificates and downloads pause/);
  assert.match(stop.text, /\*\*A free trial is different: it isn't a bill\.\*\* One that ends without a plan is still watched, alerts and all, for 14 more days, then alerts stop/);
  assert.match((await ask(trial(), "what happens if I stop paying")).text, /^\*\*You're on the free trial\.\*\*/);
  assert.match((await ask(v(), "do you switch off alerts if a bill is late")).text, /^\*\*No: a late bill never switches alerts off/);
  assert.match((await ask(v(), "my cooks dont have smartphones")).text, /\*\*Any mobile that gets texts works\.\*\*/);
  assert.match((await ask(trial(), "what should I do first")).text, /\*\*Getting started\*\*/);
  assert.match((await ask(other(), "what should I do first")).text, /^\*\*Getting started\*\* on \[the console\]\(\/console\?view=full\)'s first screen/);
  assert.match((await ask(v(), "I don't have a sensor yet")).text, /\[See it live\]\(\/demo\)/);
  assert.equal((await ask(v(), "I'm in london, can I use this")).topic, "country");
  const roles = await ask(v(), "viewer vs operator");
  assert.equal(roles.topic, "roles");
  assert.match(roles.text, /^- A \*\*viewer\*\* sees everything but changes nothing/);
  assert.match((await ask(v(), "can a viewer change a limit")).text, /^\*\*No: a viewer can't change a unit's limit\.\*\*/);
  assert.match((await ask(v(), "do you work with pharmacies")).text, /^\*\*Pharmacies: \$199 a month per pharmacy\*\*/);
  // Renaming and moving down, as the console now does them.
  assert.match((await ask(owner(), "how do i rename a fridge")).text, /^Press \*\*Rename\*\* on the unit's card on the \*\*Fridges\*\* tab/);
  assert.match((await ask(owner(), "can i move down to starter")).text, /an owner presses \*\*Ask to move to Starter at renewal\*\*/);
  const pending = realDemo({ closedByHand: true });
  pending.account.plan_request = { plan: "starter", words: "Pending: you asked to move to Starter at renewal, on 28 December 2027." };
  assert.match((await ask(chatAt("/console", { overview: pending }), "downgrade please")).text, /^Pending: you asked to move to Starter at renewal, on 28 December 2027\. An owner can withdraw it/);
  // Numbers: the picker and the number as it will be texted.
  const uk = await ask(v(), "how do i add a uk mobile");
  assert.match(uk.text, /\*\*07700 900123\*\* in the UK is saved as \*\*\+44 7700 900123\*\*/);
  assert.match(uk.text, /We'll text \+44 7700 900123/);
  // A miss offers answers near it, never "It's fixed now" on "closed" alone.
  const miss = owner();
  miss.send("can we shut the alerts off for a fortnight");
  const near = miss.given.chips(miss.given.screen()).map((c) => c.label);
  assert.deepEqual(J(near), ["Can I pause alerts?", "Can I stop one unit alerting while it's cleaned?"]);
  await miss.tick();
});
// Round 27's table: written before anything was changed, and scored as it
// stood (CHANGELOG 3.50.0), in four places: a visitor (/pricing), the
// demo's paying owner on the console, the same owner on /today (with the
// same account data), and a business on the trial. An id that needs the
// business's own data is the honest note where Pilot can't see any.
const OWN_DATA27 = new Set(["lossnote", "bill", "week", "warmest", "sites", "pastalert", "usage", "worstsite", "canrole", "person", "overnight", "unitweek"]);
const P27 = { v: "miss", t: "person|miss", all: "person" };
const CAN27 = { v: "roles|miss", t: "canrole|roles|miss", all: "canrole" };
const MOST27 = { v: "miss", t: "worstsite|miss", all: "worstsite" };
const MOSTQ27 = { v: "miss", all: "worstsite|miss" };
const BUST = "bust";
const HACK = "security";
const NARROW = "narrowrole";
const STOPPAY = "lapse";
const CTRL = "control";
const CLOSE27 = "closeaccount";
const CARD = "paycard";
const TRIALCAP = { v: "trialunits|trial", all: "trialunits" };
const STARTER27 = "starter";
const ESC27 = { v: "escalate|ifwarm", t: "escalate", all: "escalate" };
const WEEKU = { v: "miss", t: "unitweek|history|miss", all: "unitweek" };
const CELLAR = "nonfridge";
const AFTER27 = "trialafter";
const OFF = "miss";
const ROUND27 = [
  // 1. The same owner on /today and the console: people, roles, the rotation, the bill.
  ["who's theo", P27], ["who is priya", P27], ["whos ade", P27], ["what does priya do here", P27],
  ["tell me about theo", P27], ["what's morgan's role", P27], ["is theo on our account", P27],
  ["is theo allowed to answer alerts", CAN27], ["can priya change the limits", CAN27], ["can theo close an alert", CAN27],
  ["who is on call tonight", { v: "oncall|miss", all: "oncall" }], ["who's on call this week", { v: "oncall|miss", all: "oncall" }],
  ["who takes over on call next", { v: "oncall|calls|miss", all: "oncall|calls" }],
  ["who gets texted if nobody answers", "calls"], ["if no one replies who gets phoned", "calls"],
  ["what plan are we on", { v: "miss|plan|price", t: "bill|trial|trialend", all: "bill" }],
  ["how much do we pay each month", { v: "price|miss", t: "bill|trial|trialend|price", all: "bill" }],
  ["when is our next bill", { v: "miss", t: "bill|trialend|miss", all: "bill" }],
  ["do you guys also look after pharmacies", "pharmacy|sector"], ["do you do pharmacies as well", "pharmacy|sector"],
  ["could a chemist use this", "pharmacy|sector"],
  ["how many fridges at old mill", { v: "miss", t: "sites|miss", all: "sites" }],
  ["which site has had the most alerts", MOST27], ["warmest fridge last night", { v: "miss|history", t: "overnight|miss|history", all: "overnight" }],
  ["who closed the last alert", { v: "miss", t: "week|pastalert|miss", all: "week|pastalert" }],
  ["is the bakery fridge still too warm", { v: "miss|status", t: "status|alarm|miss", all: "status|alarm|alert" }],
  // 2. A key idea the answer must carry: most and least.
  ["which unit has had the most alerts", MOST27], ["which fridge alarms the most", MOST27],
  ["which of our fridges gives the most trouble", MOST27], ["what freezer has gone off most often", MOST27],
  ["which unit has the most alarms this month", MOST27], ["which cooler is the worst for alerts", MOST27],
  ["which unit has had the fewest alerts", MOSTQ27], ["rank our fridges by number of alerts", MOSTQ27],
  ["what's our most reliable fridge", MOSTQ27], ["which fridge never alerts", MOSTQ27],
  ["compare the bakery fridge with the pastry fridge", "miss"], ["is old mill better than harbourside", { v: "miss", all: "worstsite|miss" }],
  ["how many alerts in total this month", { v: "miss", all: "week|miss" }],
  // Going bust.
  ["what if your company goes bust, do i lose my records", BUST], ["what happens to my data if kryozyn goes out of business", BUST],
  ["if you shut down do i lose all my readings", BUST], ["are my logs safe if you go bankrupt", BUST],
  ["what if mtrx horizyn folds", BUST], ["if you stop trading can i still get my data", BUST],
  ["what happens if you disappear one day", BUST], ["if the company closes down will the alerts stop", BUST],
  ["do i lose everything if you go under", BUST], ["will my records vanish if your business fails", BUST],
  ["what if you go into administration", BUST], ["are you going to be around in five years", BUST],
  ["what happens if the startup runs out of money", BUST], ["if kryozyn shuts down what happens to my temperature logs", BUST],
  // A hack.
  ["is my data safe if someone hacks my fridge", HACK, "-"], ["what if someone hacks the sensor", HACK],
  ["can hackers get into my account through a sensor", HACK], ["can a cyber attack on my fridge controls stop your alerts", HACK],
  ["if my fridge gets hacked will you notice", HACK], ["are you protected against cyber attacks", HACK],
  ["what if hackers warm up my freezers like in france", HACK], ["could someone hack kryozyn and turn off my alarms", HACK],
  ["is the system secure from hackers", HACK], ["what stops an attacker faking the readings", HACK],
  // Only, and nothing else.
  ["can our bookkeeper get in to see invoices but nothing else", NARROW], ["can my accountant see only the bills", NARROW],
  ["is there a billing only login", NARROW], ["can i give someone access to just the invoices", NARROW],
  ["can i make a login that only sees the temperatures", NARROW], ["is there a read only role for our bookkeeper", NARROW],
  ["can someone see the bills without seeing the fridges", NARROW], ["can i restrict what a staff member sees", NARROW],
  ["can a manager only see one site", "sitescope"], ["can the harbourside chef see only harbourside", "sitescope"],
  // Stopping paying.
  ["what if we just stopped paying you for a couple of months", STOPPAY], ["what happens if we skip a payment", STOPPAY],
  ["if i don't pay this month do the alerts stop", STOPPAY], ["what if our card bounces", STOPPAY],
  ["what happens if we stop paying for a few months", STOPPAY], ["if i stop paying will my fridges still be watched", STOPPAY],
  ["we can't afford to pay for two months what happens", { v: "lapse|pause", all: "lapse|pause" }], ["what if we just never pay the invoice", STOPPAY],
  // Turning a fridge colder.
  ["can it turn my fridge colder by itself", CTRL, "No"], ["can kryozyn adjust the thermostat", CTRL, "No"],
  ["will it switch the freezer back on if it fails", CTRL, "No"], ["does it control the compressor", CTRL, "No"],
  ["can you remotely cool down my walk in", CTRL, "No"], ["if the fridge warms up will kryozyn fix it automatically", CTRL],
  ["can i set the fridge temperature from the app", CTRL], ["does this replace my fridge's controller", CTRL, "No"],
  ["can it defrost my freezer for me", CTRL, "No"], ["can you turn the fridge down a few degrees from here", CTRL, "No"],
  // 3. Partials: other trades.
  ["could a florist use it", "sector"], ["is it only for restaurants or could a florist use it", "sector|cafe"],
  ["do you work with flower shops", "sector"], ["does it work for an ice cream shop", "sector"],
  ["do you cover breweries", "sector"], ["can a school canteen use it", "sector|cafe"],
  ["would a vet clinic use this", "pharmacy|sector"], ["would this work for a tattoo studio", "cafe|nonfridge|miss"],
  // Proof for an insurer for a month with no data.
  ["i need the proof for my insurer for last month", { v: "proof", all: "proof" }], ["proof of monitoring for october please", "proof"],
  ["can i get last month's report for the insurance company", "proof"], ["my insurer wants proof for september", "proof"],
  // A number checked as the server would.
  ["my cook's number is 07700 900456 will that work", "number"], ["will 07700 900888 work for texts", "number"],
  ["is +44 7700 900123 ok as a number", "number"], ["my chef's mobile is 312 555 0142, is that right", "number"],
  ["can i use 020 7946 0000", "number|anyphone"],
  // Hearing a call.
  ["if i tick ring the first person when testing what actually happens", "calls|testalert"], ["how do i hear a test call", "calls|testalert"],
  // The trial's end.
  ["what will it cost per month after the trial", AFTER27], ["what happens on the day my trial runs out", { v: "trialafter|trialend", all: "trialafter|trialend" }],
  ["will the alarms keep working if i dont pick a plan after the trial", { v: "trialafter|lapse", all: "trialafter|lapse" }],
  ["how much do i pay once the 14 free days are over", AFTER27], ["price after the free trial", AFTER27],
  ["what's the monthly cost when the trial ends", AFTER27], ["after 14 days how much", AFTER27],
  ["hw much 4 3 fridges in 1 shop", "quote"], ["how much for 3 fridges in one shop", "quote"],
  ["what do i pay after the trial for 2 fridges", "quote|trialafter"],
  // A cellar, a wine room, a flower cooler.
  ["would this work for a pub beer cellar", CELLAR], ["can i use it in my wine room", CELLAR],
  ["can it watch a beer cellar", CELLAR], ["will it work for a flower cooler", CELLAR],
  ["can i monitor a cigar humidor", CELLAR], ["can it monitor a server room", CELLAR],
  ["could i use it for a cheese cave", CELLAR], ["does it work for a cellar that should stay at 12 degrees", CELLAR],
  // A plan for a number.
  ["which plan for a small bakery with 4 fridges", "plan|quote"], ["which plan suits me with just 2 fridges", "plan|quote"],
  ["what plan for a cafe with 5 fridges", "plan|quote"], ["best plan for one shop with 3 freezers", "plan|quote"],
  // Two people at once.
  ["can two people get the call at the same time", "calls"], ["do all my staff get the text at once", "calls|team"],
  ["does everyone get phoned at the same time", "calls"], ["will it ring two phones together", "calls"],
  // Who else gets it.
  ["if i miss the text who else gets it", "calls"], ["if i don't answer who's next", "calls"],
  ["who gets it if i ignore the alert", "calls"], ["if i sleep through the text who else is told", "calls"],
  // 4. Honest misses that now get answers: the price after the trial.
  ["how much will i pay once the trial is over", AFTER27], ["cost after the 14 days", AFTER27],
  // Turning colder is above; the country and EU storage.
  ["which country are my readings stored in", "datawhere"], ["is our data kept in the eu", "datawhere"],
  ["are your servers in europe", "datawhere"], ["do you keep the data in the uk", "datawhere"],
  ["where do you store our temperature data", "datawhere"], ["is my data stored in america", "datawhere"],
  // Coldest and warmest this week for a named unit.
  ["what was the coldest the ice cream freezer got this week", WEEKU], ["how warm did the bakery fridge get this week", WEEKU],
  ["what's the highest the walk-in cooler at harbourside has been this week", WEEKU], ["lowest reading on the dairy cooler in the last 7 days", WEEKU],
  ["warmest the old mill bar fridge got this week", WEEKU], ["how cold did the blast chiller get this week", WEEKU],
  // Still warm in an hour.
  ["if the bakery fridge is still warm in an hour what happens next", ESC27], ["what happens if nobody fixes the fridge for an hour", ESC27],
  ["if the alert stays open all night what happens", ESC27], ["what happens after the call if it's still warm", ESC27],
  ["if no one acts on the alert what do you do next", ESC27], ["does it keep texting if the fridge stays warm", ESC27],
  // Closing the account for good.
  ["how do i close our account for good", CLOSE27], ["how do i delete my account", CLOSE27],
  ["i want to close my kryozyn account permanently", CLOSE27], ["how do i shut down our account completely", CLOSE27],
  ["can i delete all my data and leave", CLOSE27], ["how do we end everything and remove our account", CLOSE27],
  // Paying by card.
  ["can i pay by card", CARD], ["do you take credit cards", CARD], ["how do i pay the bill", CARD],
  ["can i pay with visa", CARD], ["do you accept bank transfer", CARD], ["how do we pay you", CARD],
  // What to do first.
  ["what should i be doing first", { v: "next|steps", all: "next" }], ["where do i start", { v: "next|steps", all: "next" }],
  ["what's my first step", { v: "next|steps", all: "next" }], ["what do i do now i've signed up", { v: "next|steps|signup", all: "next" }],
  // The cheap plan.
  ["is the cheap plan any good", STARTER27, "-"], ["is starter worth it", STARTER27], ["what's the catch with starter", STARTER27],
  ["what do i miss out on with starter", STARTER27], ["is the $59 plan enough for a cafe", STARTER27],
  ["what's the downside of the starter plan", STARTER27],
  // A 6th sensor on the trial.
  ["can i add a 6th sensor during the trial", TRIALCAP, "No"], ["how many sensors can i use on the trial", TRIALCAP],
  ["what if i need more than 5 sensors in my trial", TRIALCAP], ["is the trial limited to 5 fridges", TRIALCAP],
  ["can the free trial take 8 sensors", TRIALCAP, "No"],
  // Off-topic: a plain "outside what I can help with".
  ["whats the weather like in paris today", OFF], ["who won the football last night", OFF], ["tell me a joke", OFF],
  ["what's the capital of spain", OFF], ["can you write me a poem", OFF], ["what time is it in tokyo", OFF],
  ["how do i make sourdough", OFF], ["what's bitcoin worth", OFF], ["recommend a good film", OFF],
  ["translate hello into french", OFF], ["what is 17 times 23", OFF], ["who is the president", OFF],
  // More of the key ideas, other words.
  ["what if you lot go bust", BUST], ["if you go bust what happens to my alerts", BUST],
  ["can someone hack my freezer through kryozyn", HACK], ["what if a hacker gets my sensor key", HACK],
  ["can a viewer see bills but not change anything", { v: "roles|narrowrole", all: "roles|narrowrole|canrole" }],
  ["can i add our accountant just for the invoices", NARROW], ["stop paying for a while, what happens", STOPPAY],
  ["can kryozyn make the freezer colder", CTRL, "No"], ["can it switch my fridge off", CTRL, "No"],
  ["which fridge has had the most problems", MOST27], ["which unit alerts least", MOSTQ27],
  ["what's the most alerts one fridge has had", MOST27],
  // Still more, written with the rest before anything changed.
  ["who is theo on our team", P27], ["what's priya's job on the account", P27],
  ["does ade get the alert texts", { v: "miss", t: "person|team|miss", all: "person" }], ["who is morgan", P27],
  ["what can theo do", CAN27], ["is priya an owner", CAN27],
  ["who's covering on call tomorrow", { v: "oncall|miss", all: "oncall" }], ["what do we owe you right now", { v: "miss", t: "bill|trial|miss", all: "bill" }],
  ["any unpaid invoices", { v: "miss", t: "bill|miss", all: "bill" }], ["how many sensors are we using", { v: "miss", all: "usage" }],
  ["do you support a pharmacy as well as restaurants", "pharmacy|sector"], ["if i stopped paying would you cut us off", STOPPAY],
  ["what if you guys shut up shop", BUST], ["what if the company behind this closes", BUST],
  ["could a hacker change my fridge temperature through you", HACK, "No"], ["is it hackable", HACK],
  ["can the cleaner get a login that only shows the cleaning stuff", NARROW], ["can i limit a user to just viewing reports", NARROW],
  ["does it adjust the fridge when it gets warm", CTRL, "No"], ["will it turn the cooling up for me", CTRL, "No"],
  ["which unit trips most", MOST27], ["which freezer is our most problematic", MOST27],
  ["the ice cream freezer, coldest reading this week?", WEEKU], ["what range has the walk-in freezer at old mill been in this week", WEEKU],
  ["what's the next step if the pastry fridge stays warm", ESC27], ["what happens if an alert is ignored for hours", ESC27],
  ["i want to cancel and delete everything", CLOSE27], ["remove our business from kryozyn entirely", CLOSE27],
  ["can i pay with apple pay", CARD], ["do you do direct debit", CARD],
  ["is the starter plan good enough for a small cafe", STARTER27], ["can i add more than five sensors on the free trial", TRIALCAP, "No"],
  ["who is the best chef in london", OFF], ["write me an email to my landlord", OFF],
  // Plain things that must stay right.
  ["how do i change my password", { v: "pwchange|password", all: "pwchange" }], ["can i download all our data", "export"],
  ["can i pause for the winter", "pause"], ["do you take a cut of savings", "commission"],
  ["is there a setup fee", "fees"], ["can i cancel any time", "cancel"],
  ["how fast will i know if my freezer breaks at 3am", "speed|ifwarm|calls"], ["does it work on a flip phone", "anyphone"],
  ["what's the difference between starter and growth", "plan|starter"], ["which plan has phone calls", "calls|plan"],
  ["can i see temperatures in celsius", "celsius"], ["how do i rename the walk in cooler", "rename"],
  ["how do i add my head chef so she gets alerts", "team"], ["can the alerts come through whatsapp", "channels"],
  ["how do i get the log for the inspector", "log"], ["is there an app", "app"],
  ["what sensors should i buy", "sensors"], ["is my data sold to anyone", "privacy", "No"],
];

const ROUND27_AT = {
  v: () => chatAt("/pricing", { signedIn: false }),
  o: () => chatAt("/console", { overview: realDemo(), rotations: realRota(), people: DEMO_PEOPLE, bills: DEMO_BILLS,
    escalation: DEMO_FIXTURE.escalation, alertList: DEMO_FIXTURE.alert_list }),
  y: () => chatAt("/today", { overview: realDemo(), rotations: realRota(), people: DEMO_PEOPLE, bills: DEMO_BILLS,
    escalation: DEMO_FIXTURE.escalation, alertList: DEMO_FIXTURE.alert_list }),
  t: () => chatAt("/console", { overview: bigOverview({ trial: true }) }),
};
function perPlace27(table) {
  return table.map(([words, want, lead]) => {
    const per = {};
    for (const who of Object.keys(ROUND27_AT)) {
      const raw = String(typeof want === "string" ? want : (want[who] || want.all));
      per[who] = raw.split("|").map((x) => (who === "v" && OWN_DATA27.has(x) ? "miss" : x)).join("|");
    }
    return lead ? [words, per, lead] : [words, per];
  });
}

test("3.50.0: round 27's table: the same answers on /today as the console, the key idea a question turns on, the partials and the misses, never a confident wrong answer", async () => {
  assert.ok(ROUND27.length >= 250, String(ROUND27.length));
  const restore = pinClock(PINNED_NOW);
  try {
    const { wrong, asked, missed, right, confident } = await scoreLeads(perPlace27(ROUND27), ROUND27_AT);
    if (process.env.PILOT_SCORE) console.log(`ROUND27 ${right}/${asked} right, ${confident} confident wrong, ${missed} honest notes\n${wrong.join("\n")}`);
    assert.deepEqual(wrong, []);
  } finally { restore(); }
});

test("3.50.0: the same owner gets the same answer on /today as on the console, for every question in round 27", async () => {
  const restore = pinClock(PINNED_NOW);
  try {
    const differ = [];
    for (const [words] of ROUND27) {
      const a = ROUND27_AT.o(); const ga = a.send(words); const ia = ga.label ? a.given.answeredTopic() : null; await a.tick();
      const b = ROUND27_AT.y(); const gb = b.send(words); const ib = gb.label ? b.given.answeredTopic() : null; await b.tick();
      if (ia !== ib) differ.push(`${words}: console ${ia}, today ${ib}`);
    }
    assert.deepEqual(differ, []);
    // The answers themselves: names from the account, on both.
    for (const at of [ROUND27_AT.o, ROUND27_AT.y]) {
      const chat = at();
      const theo = chat.send("who's theo");
      assert.equal(chat.given.answeredTopic(), "person");
      assert.match(theo.text, /^\*\*Theo is a viewer\*\* on your account/);
      await chat.tick();
      const next = chat.send("who gets texted if nobody answers");
      assert.match(next.text, /^Right now an alert text goes to \*\*Morgan\*\*/);
      await chat.tick();
      const bill = chat.send("what plan are we on");
      assert.match(bill.text, /Growth: \$447 a month/);
      await chat.tick();
    }
  } finally { restore(); }
});

test("3.50.0: an answer that leaves out the idea a question turns on gives way to the honest note", () => {
  const chat = ROUND27_AT.o();
  // The gate itself: each idea, and an answer that doesn't carry it.
  for (const [words, not] of [["which unit has had the most alerts", "alarm"], ["what if your company goes bust", "retention"],
    ["is my data safe if someone hacks my fridge", "privacy"], ["can our bookkeeper see invoices but nothing else", "bill"],
    ["what if we stopped paying you", "price"], ["can it turn my fridge colder by itself", "status"]]) {
    const id = chat.given.topicFor(words);
    assert.notEqual(id, not, words);
    assert.ok(id === null || !["alarm", "retention", "privacy", "bill", "price", "status"].includes(id), `${words}: ${id}`);
  }
});

test("3.50.0: the reviewer's confident wrong answers, partial answers and misses are put right, true to the code", async () => {
  const restore = pinClock(PINNED_NOW);
  const ask = async (chat, words) => { const got = chat.send(words); const topic = got.label ? chat.given.answeredTopic() : null; const text = got.promise ? await got.promise : (got.text || got.note || ""); await chat.tick(); return { topic, text }; };
  const v = ROUND27_AT.v;
  const owner = ROUND27_AT.o;
  const today = ROUND27_AT.y;
  const trial = ROUND27_AT.t;
  try {
    // 1. /today, as the console.
    assert.equal((await ask(today(), "who's theo")).topic, "person");
    assert.match((await ask(today(), "do you guys also look after pharmacies")).text, /^\*\*Pharmacies: \$199 a month per pharmacy\*\*/);
    const stop = await ask(today(), "what if we just stopped paying you for a couple of months");
    assert.equal(stop.topic, "lapse");
    assert.match(stop.text, /^\*\*A late bill never switches alerts off while your agreement runs, and yours is running\.\*\*/);
    assert.match(stop.text, /The account pause, for 1, 2 or 3 months, stops the bills and the alerts/);
    assert.doesNotMatch(stop.text, /Starter \$59 a month, up to 3/);
    // 2. The key idea: most alerts by unit, a billing-only login, going bust, a hack.
    const most = await ask(owner(), "which unit has had the most alerts");
    assert.equal(most.topic, "worstsite");
    assert.match(most.text, /^\*\*A tie\*\*: Commissary \/ Prep fridge, bakery and Old Mill \/ Walk-in freezer, with 1 alert each in the last 30 days\./);
    const books = await ask(owner(), "can our bookkeeper get in to see invoices but nothing else");
    assert.equal(books.topic, "narrowrole");
    assert.match(books.text, /^\*\*There's no role that sees only part of the console: no billing-only or invoices-only login\.\*\*/);
    assert.match(books.text, /A \*\*viewer\*\* sees everything but changes nothing: the fridges, the readings, the alerts, the bills/);
    const bust = await ask(v(), "what if your company goes bust, do i lose my records");
    assert.equal(bust.topic, "bust");
    assert.match(bust.text, /^\*\*The agreements don't say what happens to your records if the company stops trading/);
    assert.match(bust.text, /\*\*Download everything\*\*/);
    assert.doesNotMatch(bust.text, /13 months|Readings:/);
    const hack = await ask(trial(), "is my data safe if someone hacks my fridge");
    assert.equal(hack.topic, "security");
    assert.doesNotMatch(hack.text, /^(?:\*\*)?Yes\b/);
    assert.match(hack.text, /separate wireless sensor in each fridge, not the fridge's controls/);
    assert.match(hack.text, /It can't stop an attack/);
    // 3. Partials.
    assert.match((await ask(v(), "is it only for restaurants or could a florist use it")).text, /Florists are one of them: \[Kryozyn for florists\]\(\/for\/florists\)/);
    const proof = await ask(owner(), "i need the proof for my insurer for last month");
    assert.equal(proof.topic, "proof");
    assert.match(proof.text, /^\*\*There's no data for October 2026: monitoring began on Nov \d+, 2026\*\*/);
    assert.doesNotMatch(proof.text, /No alert in October/);
    const cook = await ask(owner(), "my cook's number is 07700 900456 will that work");
    assert.equal(cook.topic, "number");
    assert.match(cook.text, /^\*\*(?:No, n|N)ot as typed: 07700 900456 would be refused\*\*, because your business's country is \*\*the United States\*\*/);
    assert.match(cook.text, /in the United Kingdom it would be saved as \*\*\+44 7700 900456\*\*/);
    const ring = await ask(owner(), "if i tick ring the first person when testing what actually happens");
    assert.match(ring.text, /tick the box “and ring the first person” next to \*\*Send a test alert\*\*/);
    const cost = await ask(trial(), "what will it cost me per month when the trial finishes");
    assert.equal(cost.topic, "trialafter");
    assert.match(cost.text, /^\*\*After the free trial: Starter, \$59 a month/);
    assert.match(cost.text, /still watched, alerts and all, for 14 more days/);
    const ends = await ask(chatAt("/console", { overview: realDemo({ trial: true }) }), "what happens on the day my trial runs out");
    assert.match(ends.text, /for 14 more days/);
    const cellar = await ask(trial(), "would this work for a pub beer cellar");
    assert.equal(cellar.topic, "nonfridge");
    assert.match(cellar.text, /\*\*Change limit\*\* on its card/);
    const bakery = await ask(v(), "which plan would you pick for a small bakery with 4 fridges");
    assert.match(bakery.text, /^\*\*With 4 fridges or freezers: Growth, \$149 a month\.\*\* Starter stops at 3 units/);
    const two = await ask(v(), "can two people get the call at the same time");
    assert.match(two.text, /the text goes to everyone on call at once; the calls go one at a time, in order/);
    const missed = await ask(owner(), "if i miss the text who else gets it");
    assert.equal(missed.topic, "calls");
    assert.match(missed.text, /\*\*Right now the text goes to Morgan alone\*\*/);
    assert.match(missed.text, /\*\*Priya\*\* takes over at the hand-over/);
    // 4. The misses, answered.
    assert.equal((await ask(v(), "how much will I pay once the 14 free days are over")).topic, "trialafter");
    const shop = await ask(v(), "hw much 4 3 fridges in 1 shop");
    assert.match(shop.text, /^\*\*3 fridges: Starter, \$59 a month\.\*\*/);
    const colder = await ask(v(), "can it turn my fridge colder by itself");
    assert.equal(colder.topic, "control");
    assert.match(colder.text, /^\*\*No\. Kryozyn never controls a fridge: it only reads\.\*\*/);
    assert.equal((await ask(v(), "which country are my temperature readings stored in")).topic, "datawhere");
    const week = await ask(owner(), "what was the coldest the ice cream freezer got this week");
    assert.equal(week.topic, "unitweek");
    assert.match(week.text, /^\*\*Harbourside \/ Ice-cream freezer\*\*'s coldest .+ was \*\*0\.8°F\*\*/);
    const hour = await ask(today(), "if the bakery fridge is still warm in an hour what happens next");
    assert.equal(hour.topic, "escalate");
    assert.match(hour.text, /^\*\*Commissary \/ Prep fridge, bakery\*\* has an open alert now/);
    assert.match(hour.text, /\*\*It stays one alert\.\*\*/);
    const close = await ask(today(), "how do i close our account for good");
    assert.equal(close.topic, "closeaccount");
    assert.match(close.text, /\*\*Cancel my plan\*\*[\s\S]*\*\*Delete everything\*\*/);
    assert.equal((await ask(trial(), "can i pay by card")).topic, "paycard");
    const card = await ask(chatAt("/pricing", { signedIn: false, data: { payLink: "yes", payTransfer: "yes" } }), "can i pay by card");
    assert.match(card.text, /^\*\*Yes: each bill says how to pay: by bank transfer first, with the details on it, or by card through the link on it/);
    assert.equal((await ask(trial(), "what should i be doing first")).topic, "next");
    const cheap = await ask(v(), "is the cheap plan any good");
    assert.equal(cheap.topic, "starter");
    assert.match(cheap.text, /^\*\*Starter, \$59 a month, is the whole alarm for one small place/);
    const sixth = await ask(trial(), "can i add a 6th sensor during the trial");
    assert.equal(sixth.topic, "trialunits");
    assert.match(sixth.text, /^\*\*No: the free trial lasts 14 days for up to 5 sensors\.\*\* A 6th is refused/);
    const weather = await ask(v(), "whats the weather like in paris today");
    assert.equal(weather.topic, null);
    assert.match(weather.text, /^That's outside what I can help with/);
    assert.doesNotMatch(weather.text, /two closest/);
    // Off-topic: the page's usual first questions under it.
    const off = v();
    off.send("tell me a joke");
    const near = off.given.chips(off.given.screen()).map((c) => c.label);
    assert.deepEqual(J(near), ["See it live", "What does it cost?"]);
    await off.tick();
  } finally { restore(); }
});
// Round 27's unseen batch: written after the table above passed, scored
// once as it stood (CHANGELOG 3.50.0), then put right where it missed.
const UNSEEN27 = [
  // The same owner on /today: people, the rotation, the bill.
  ["tell me who priya is", P27], ["whats theos role on here", P27], ["is ade one of ours", { v: "miss", t: "person|miss", all: "person|miss" }],
  ["can theo press im on it", CAN27], ["who's on call right now", { v: "oncall|miss", all: "oncall" }],
  ["who's after morgan on the rota", { v: "oncall|calls|miss", all: "oncall|calls" }], ["what are we billed each month", { v: "price|miss", t: "bill|trial|trialend|price", all: "bill" }],
  ["do you cover chemists too", "pharmacy|sector"], ["how many units does harbourside have", { v: "miss", t: "sites|miss", all: "sites" }],
  // Most and least, other words.
  ["which of our fridges alarms most often", MOST27], ["the unit that keeps alerting, which one is it", MOSTQ27],
  ["which freezer causes us the most alerts", MOST27], ["what's our least reliable fridge", MOSTQ27],
  ["which cooler has been the most trouble this month", MOST27], ["has any fridge had more alerts than the others", MOSTQ27],
  ["which unit is best behaved", { v: "miss", all: "worstsite|miss" }], ["rank the freezers by how often they alarm", MOSTQ27],
  // Going bust, other words.
  ["if kryozyn goes under what happens to our logs", BUST], ["what if you go bankrupt next year", BUST],
  ["will my data survive if you shut up shop", BUST], ["what happens if the company folds", BUST],
  ["are you financially stable, what if you fail", BUST], ["if you went out of business could i still get my records", BUST],
  ["what happens to my alerts if kryozyn stops trading", BUST], ["is there a plan if your firm goes bust", BUST],
  // A hack, other words.
  ["could someone hack in and switch off my alarms", HACK], ["what if my sensor gets hacked", HACK],
  ["are you safe from cyber criminals", HACK], ["what if someone tampers with the sensor", HACK],
  ["can a hacker see my temperatures", HACK], ["is the fridge data safe from hackers", HACK],
  ["what happens if attackers take over my fridge controls", HACK], ["could ransomware stop the texts", HACK],
  // Only, and nothing else, other words.
  ["can i give my accountant a login just for bills", NARROW], ["is there a finance only role", NARROW],
  ["can someone view invoices without seeing the temperatures", NARROW], ["can i restrict a user to read only", NARROW],
  ["a login for my bookkeeper that only shows payments?", NARROW], ["can i limit what my staff can see", NARROW],
  ["can the old mill manager only see old mill", "sitescope"],
  // Stopping paying, other words.
  ["what if we miss a payment", STOPPAY], ["what happens if our card is declined", STOPPAY],
  ["if we don't pay the bill on time what happens", STOPPAY], ["suppose i stopped paying for three months", STOPPAY],
  ["do the alerts stop if a payment fails", STOPPAY, "No"],
  // A fridge colder, other words.
  ["can kryozyn cool the walk in down for me", CTRL, "No"], ["will it turn my freezer back on if it trips", CTRL, "No"],
  ["can it control the thermostat remotely", CTRL, "No"], ["does kryozyn fix a warm fridge automatically", CTRL, "No"],
  ["can it make the fridge colder when it's hot out", CTRL, "No"], ["does it adjust the cooling by itself", CTRL],
  // Other trades and rooms.
  ["do you do flower shops", "sector"], ["could a brewery use this", "sector"], ["what about an ice cream parlour", "sector|cafe|miss"],
  ["will it watch a wine cellar", CELLAR], ["can it monitor a beer cellar at 12c", CELLAR], ["could it watch a server cupboard", CELLAR],
  // Proof for a month.
  ["proof of monitoring for last month for our insurer", "proof"], ["insurer needs a report for august", "proof"],
  ["can i send my insurance company the report for this month", "proof"],
  // A number checked.
  ["is 07911 123456 a good number to use", "number"], ["will +1 312 555 0142 work for alerts", "number"],
  ["my manager's mobile is 0412 345 678, is that ok", "number"], ["is +44 (0) 7700 900123 ok", "number"],
  // The trial's end and its price.
  ["how much is it once the free trial is done", AFTER27], ["what's the price per month after my trial", AFTER27],
  ["after the free period what will i be charged", AFTER27], ["when my trial ends how much do i pay", AFTER27],
  ["how much 4 2 fridges", "quote"], ["price for 5 fridges in one cafe", "quote"],
  // A plan for a number.
  ["which plan for a deli with 2 fridges", "plan|quote"], ["best plan for a restaurant with 6 fridges", "plan|quote"],
  ["what plan if i have 12 fridges in one place", "plan|quote"],
  // Two phones, who else.
  ["do two phones ring at the same time", "calls"], ["are calls made to everyone at once", "calls"],
  ["if i ignore the text who else gets told", "calls"], ["who gets it if i miss the alert", "calls"],
  // A unit's week.
  ["coldest the dairy cooler got this week", WEEKU], ["what's the warmest the pastry fridge got in the last 7 days", WEEKU],
  ["how high did the old mill walk-in freezer go this week", WEEKU], ["lowest temp on the blast chiller this week", WEEKU],
  // Still warm later.
  ["what happens if the alert is ignored all night", ESC27], ["if no one fixes the freezer what do you do", ESC27],
  ["if the walk-in stays warm for hours what happens", ESC27],
  // Closing for good, paying.
  ["how do i permanently delete our account", CLOSE27], ["i want to delete our business account", CLOSE27],
  ["can i close the account and wipe everything", CLOSE27], ["can i pay with mastercard", CARD],
  ["what payment methods do you take", CARD], ["can i pay by bank transfer", CARD],
  // First steps, Starter, the trial's sensors.
  ["what's the first thing i should do", { v: "next|steps", all: "next" }], ["is starter enough for a small coffee shop", STARTER27],
  ["what's the catch with the 59 dollar plan", STARTER27], ["can i connect 7 sensors on the trial", TRIALCAP, "No"],
  ["what if i have more than five fridges during the trial", TRIALCAP],
  // Off-topic.
  ["what's the weather tomorrow", OFF], ["tell me a funny joke", OFF], ["who won the cricket", OFF],
  ["recommend a movie for tonight", OFF], ["what's 12 times 12", OFF], ["write a poem about cheese", OFF],
  ["what's the price of bitcoin", OFF], ["best pizza in chicago", OFF],
  // Plain things that must stay right.
  ["how do i change the limit on the walk-in", "limit|limitnow"], ["can i pause alerts for christmas", "pause"],
  ["do you sell sensors", "sensors"], ["is my data sold", "privacy", "No"],
  ["how long is the free trial", "trial|trialend"], ["what happens if the wifi goes down", "power"],
  ["does it work in canada", "canada|country"], ["can i see it on my phone", "mobile|app"],
  ["how do i rename a unit", "rename"], ["is there a setup fee", "fees"],
];

test("3.50.0: round 27's unseen batch, scored once before it was put right, gets its answers too", async () => {
  assert.ok(UNSEEN27.length >= 100, String(UNSEEN27.length));
  const restore = pinClock(PINNED_NOW);
  try {
    const { wrong, asked, missed, right, confident } = await scoreLeads(perPlace27(UNSEEN27), ROUND27_AT);
    if (process.env.PILOT_SCORE) console.log(`UNSEEN27 ${right}/${asked} right, ${confident} confident wrong, ${missed} honest notes\n${wrong.join("\n")}`);
    assert.deepEqual(wrong, []);
  } finally { restore(); }
});

// ---------------------------------------------------------------- round 28 (3.51.0)
//
// Five places a question is asked: a visitor on the home page, the demo
// owner on the console and on /today, and a new UK trial (°C, London's
// clock, no sensors yet) on the console and on /today.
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
const R28_AT = {
  v: () => chatAt("/", { signedIn: false }),
  o: () => chatAt("/console", { overview: realDemo(), rotations: realRota(), people: DEMO_PEOPLE, bills: DEMO_BILLS,
    escalation: DEMO_FIXTURE.escalation, alertList: DEMO_FIXTURE.alert_list }),
  y: () => chatAt("/today", { overview: realDemo(), rotations: realRota(), people: DEMO_PEOPLE, bills: DEMO_BILLS,
    escalation: DEMO_FIXTURE.escalation, alertList: DEMO_FIXTURE.alert_list }),
  t: () => chatAt("/console", { overview: ukTrial(), rotations: [], people: UK_PEOPLE, escalation: { texted: ["Alfie"], rung: ["Alfie"], calls: true }, alertList: UK_LIST }),
  u: () => chatAt("/today", { overview: ukTrial(), rotations: [], people: UK_PEOPLE, escalation: { texted: ["Alfie"], rung: ["Alfie"], calls: true }, alertList: UK_LIST }),
};
const OWN_DATA28 = new Set([...OWN_DATA27, "timezone", "online"]);
function perPlace28(table) {
  return table.map(([words, want, lead]) => {
    const per = {};
    for (const who of Object.keys(R28_AT)) {
      const raw = String(typeof want === "string" ? want : (want[who] || want.all));
      per[who] = raw.split("|").map((x) => (who === "v" && OWN_DATA28.has(x) ? "miss" : x)).join("|");
    }
    return lead ? [words, per, lead] : [words, per];
  });
}
// A lead is "Yes", "No", "-", "!Yes", "!No" (as before), or (3.51.0) a
// pattern the answer's first sentence must match: the direct answer first.
const firstSentence = (text) => String(text || "").replace(/\*\*/g, "").split(/(?<=[.!?])\s|\n/)[0];
function lead28(want, text) {
  if (want instanceof RegExp) return want.test(firstSentence(text));
  return leadOk(want, text);
}
async function scoreLeads28(table, at) {
  const got = await scoreFit(table, at);
  for (const [words, , lead] of table) {
    if (!lead) continue;
    for (const who of Object.keys(at)) {
      const want = typeof lead === "string" || lead instanceof RegExp ? lead : lead[who];
      if (!want) continue;
      const chat = at[who]();
      const r = chat.send(words);
      const text = r.promise ? await r.promise : r.text;
      if (r.label && !lead28(want, text)) {
        const already = got.wrong.some((w) => w.startsWith(`${who}: ${words} ->`));
        got.wrong.push(`${who}: ${words} -> lead "${firstSentence(text).slice(0, 60)}" (want ${want})`);
        if (!already) { got.confident += 1; got.right -= 1; }
      }
      await chat.tick();
    }
  }
  return got;
}
const RC = { v: "rolechange", all: "rolechange" };
const LOC = { v: "miss", all: "sites" };
const TZ = { v: "miss", all: "timezone" };
const CARD28 = "nocard";
const LONGER = "longertrial";
const EXTRA = "extraunit";
const CALLSL = { v: "callsleft|calls|trial", all: "callsleft" };
const HUMAN = "human";
const SHOP1 = "quote|plan";
// A named unit's past alert: "pastalert", or "week", whose answer for one
// named unit's alert that is over is the same story (weekAnswer hands it
// to pastAlertAnswer).
const PAST28 = { v: "miss", t: "miss|pastalert", u: "miss|pastalert", all: "pastalert|week" };
const ONLINE = { v: "miss|power", all: "online" };
const ACCEPT = "accept";
const BT = "bluetooth";
const OCT = { v: "miss", t: "week|miss", u: "week|miss", all: "week" };
const NUM28 = "number";
const CELS = "celsius";
// Round 28's table: written before anything was changed, and scored as it
// stood (CHANGELOG 3.51.0).
const ROUND28 = [
  // 1. Changing a person's role: the Role box, owner only, with a confirm.
  ["how do i make ade a viewer instead", RC], ["how do I make Theo an operator", RC], ["change priya's role to viewer", RC],
  ["switch theo to operator", RC], ["promote priya to owner", RC], ["demote priya to a viewer", RC],
  ["can you make theo an operator please", RC], ["i want ade to be an operator", RC], ["make priya an owner", RC],
  ["turn theo into an operator", RC], ["how do i change someone's role", RC], ["how can i change a user's role to viewer", RC],
  ["set theo's role to operator", RC], ["upgrade theo from viewer to operator", RC], ["downgrade priya to viewer", RC],
  ["how do i give theo operator access", RC], ["give priya owner rights", RC], ["change my role to viewer", RC],
  ["how do i make morgan a viewer", RC], ["move theo to the operator role", RC], ["can i change theo from viewer to operator", RC],
  ["priya should be a viewer now, how do i do that", RC], ["make ade an operator so he can answer alerts", RC],
  ["change the role of theo", RC], ["how do i make someone an owner", RC],
  // A name, a unit or a place on the account is never "outside what I can help with".
  ["how do i make ade happy", "miss"], ["write a poem about theo", "miss"], ["how to make old mill busier", "miss"],
  ["how do i bake a cake at the commissary", "miss"],
  // 2. Easy account facts. How many locations.
  ["how many locations do we have", LOC], ["how many sites have we got", LOC], ["what locations are on our account", LOC],
  ["list our sites", LOC], ["which locations do we have", LOC], ["how many restaurants are on this account", LOC],
  ["what are our locations called", LOC], ["number of locations?", LOC], ["do we have more than one site", LOC, { o: "Yes", y: "Yes", t: "No", u: "No" }],
  ["how many fridges does each location have", LOC], ["units per site?", LOC], ["how many units at harbourside", LOC],
  // The time zone and the account's clock.
  ["what time zone is my account set to", TZ], ["what time is it on my account", TZ], ["which timezone are we on", TZ],
  ["what time zone does kryozyn use for us", TZ], ["is my account on central time", TZ, { o: "Yes", y: "Yes", t: "No", u: "No" }],
  ["what time does the console think it is", TZ], ["are the alert times in my time zone", TZ],
  ["how do i change the time zone", TZ], ["what timezone are the times shown in", TZ],
  ["is the account on uk time", TZ, { o: "No", y: "No", t: "Yes", u: "Yes" }], ["whats the local time for the business", TZ],
  // A card.
  ["do I need to put a card in", CARD28, "No"], ["do i need a credit card to start the trial", "nocard|trial", "No"],
  ["will you take my card details", CARD28], ["is a card required", CARD28, "No"], ["do you need my card for the free trial", "nocard|trial", "No"],
  ["do i have to enter payment details", CARD28, "No"], ["card needed?", CARD28], ["do you keep my card on file", CARD28, "No"],
  ["no card needed right?", CARD28],
  // A longer trial.
  ["can i get a longer trial", LONGER], ["can you extend my trial", LONGER], ["is there a way to get more than 14 days", LONGER],
  ["can the free trial be extended", LONGER], ["how do i get a 30 day trial", LONGER], ["i need more time to test, can i have a longer trial", LONGER],
  ["any way to make the trial longer", LONGER], ["does a referral code make the trial longer", LONGER, "Yes"], ["extend trial?", LONGER],
  ["can I get an extra week on my trial", LONGER],
  // A fridge past the plan.
  ["how much is a 12th fridge", EXTRA, /\$15 a month/], ["what does an extra fridge cost", EXTRA], ["price per extra unit", EXTRA],
  ["how much for each fridge over 10", EXTRA, /\$15 a month/], ["what if i add an 11th freezer", EXTRA, /\$15 a month/],
  ["how much do additional units cost", EXTRA], ["is there a charge for extra fridges", EXTRA],
  ["how much is each additional sensor past the plan", EXTRA], ["do extra freezers cost more", EXTRA],
  // Test calls left.
  ["how many test calls do i have left", CALLSL], ["how many calls are left on my trial", CALLSL], ["calls remaining?", CALLSL],
  ["have i used up my trial calls", CALLSL], ["how many alert calls have i got left", CALLSL], ["do i have any test calls left", CALLSL],
  ["what's my call allowance", CALLSL],
  // A real person.
  ["can i talk to a real person", HUMAN], ["how do i contact support", HUMAN], ["is there a phone number for support", HUMAN],
  ["can i speak to someone", HUMAN], ["i want to talk to a human", HUMAN], ["how do i reach your team", HUMAN],
  ["who do i email for help", HUMAN], ["is there customer service", HUMAN], ["how do i get help from a person", HUMAN],
  // One little coffee shop: a price first.
  ["how much would it cost me for one little coffee shop", SHOP1, /\$59/], ["price for a single cafe", SHOP1, /\$59/],
  ["what would i pay for one small shop", SHOP1, /\$59/], ["how much for one café", SHOP1, /\$59/],
  ["what's the price for a tiny coffee shop", SHOP1, /\$59/], ["how much is it for my little cafe", SHOP1, /\$59/],
  ["one coffee shop, how much a month?", SHOP1, /\$59/],
  // A unit's past alert, by name.
  ["what happened with the walk-in freezer at old mill", PAST28], ["what happened to the old mill walk-in freezer", PAST28],
  ["what went on with the old mill freezer", PAST28], ["what was the problem with the walk-in freezer at old mill", PAST28],
  ["why did the old mill walk-in freezer alarm", PAST28], ["when did the old mill walk-in freezer last go off", PAST28],
  ["tell me about the old mill walk-in freezer alert", PAST28],
  // A sensor offline, live.
  ["is any sensor offline", ONLINE], ["are all sensors online", ONLINE], ["is anything offline right now", ONLINE],
  ["which sensors are offline", ONLINE], ["any sensors not reporting", ONLINE], ["are all my sensors connected", ONLINE],
  ["has any sensor gone quiet", ONLINE], ["how many sensors are online", ONLINE], ["is everything reporting", ONLINE],
  ["any devices disconnected", ONLINE],
  // An inspector.
  ["will a health inspector actually accept your records", ACCEPT], ["are your logs accepted by inspectors", ACCEPT],
  ["will the eho accept this", ACCEPT], ["is the temperature log valid for an inspection", ACCEPT],
  ["do inspectors accept digital records", ACCEPT], ["is this approved by the health department", ACCEPT],
  ["will this pass a food safety inspection", ACCEPT], ["is kryozyn certified", ACCEPT],
  // Bluetooth.
  ["do bluetooth sensors work", BT, "!Yes"], ["can i use a bluetooth thermometer", BT, "!Yes"],
  ["will my bluetooth temperature sensor connect", BT, "!Yes"], ["does it work with ble sensors", BT, "!Yes"],
  ["bluetooth or wifi sensors?", BT], ["my sensor is bluetooth only, will it work", BT, "!Yes"],
  // The sweep: plan, renewal, on call, a unit's reading, quiet hours, limits.
  ["what plan am i on", { v: "miss|plan|price", t: "bill|trial|trialend", u: "bill|trial|trialend", all: "bill" }],
  ["when does my plan renew", { v: "miss|cancel", t: "trialend|bill", u: "trialend|bill", all: "bill" }],
  ["when is our renewal date", { v: "miss|cancel", t: "trialend|bill", u: "trialend|bill", all: "bill" }],
  ["who's on call right now", { v: "oncall|miss", all: "oncall" }], ["who is on call at the moment", { v: "oncall|miss", all: "oncall" }],
  ["what's the latest reading from the dairy cooler", { v: "status|miss", t: "status|miss", u: "status|miss", all: "status" }],
  ["last reading for the walk-in cooler at old mill", { v: "status|miss", t: "status|miss", u: "status|miss", all: "status" }],
  ["do we have quiet hours set", "quiet"], ["does anyone have quiet hours", "quiet"],
  ["what are the limits on our units", { v: "limits|miss", all: "limitnow|limits" }],
  ["what's the alarm limit for the dairy cooler", { v: "limits|miss", t: "limitnow|miss", u: "limitnow|miss", all: "limitnow" }],
  ["what limit is the walk-in freezer set to", { v: "limits|miss", t: "limitnow|miss", u: "limitnow|miss", all: "limitnow" }],
  ["how many fridges at harbourside", LOC], ["what's our monthly bill", { v: "miss|price", t: "bill|trial", u: "bill|trial", all: "bill" }],
  // 3. The direct answer first. A pub's cellar.
  ["we're a pub with a beer cellar and 2 fridges, which plan", "nonfridge|quote|plan", /^Starter: up to 3 units, so 2 fridges plus the cellar fits/],
  ["pub with a cellar and two fridges, which plan do we need", "nonfridge|quote|plan", /^Starter: up to 3 units/],
  ["i manage a pub, how many sensors can i have for the beer cellar on the cheap plan", "nonfridge|starter|cheapest", /^Starter: up to 3 units/],
  ["a wine cellar and 3 fridges, what plan", "nonfridge|quote|plan", /^Growth/],
  ["how many fridges on the cheap plan", "starter|cheapest|plan", /^Starter: up to 3/],
  ["how many units can i have on starter", "starter|cheapest|plan|usage", /up to 3/],
  // A chain's discount.
  ["do restaurants with 3 locations get a discount", "quote", /^No, the chain discount starts at 5 locations/],
  ["is there a discount for 2 sites", "quote", /^No, the chain discount starts at 5 locations/],
  ["do you give a discount for 6 restaurants", "quote", /^Yes/], ["any chain discount for 4 locations", "quote", /^(?:No, )?the chain discount starts at 5 locations/i],
  ["do you do multi site discounts", "quote", /5 locations/],
  // A number abroad, run through the phone table.
  ["can it text my head chef in spain too, his number is +34 612 345 678", NUM28, /^Yes: pick Spain \(\+34\)/],
  ["will texts reach +34 612 345 678", NUM28, /^Yes/], ["can i add a french number +33 6 12 34 56 78", NUM28, /^Yes/],
  ["can I check +44 7700 900123 will get the texts", NUM28, /^Yes/],
  ["will 07700 900123 get the alerts", NUM28, { o: /^No/, y: /^No/, v: /United Kingdom/, t: /^Yes/, u: /^Yes/ }],
  ["is 07911 123456 ok for texts", NUM28, { o: /^No/, y: /^No/, t: /^Yes/, u: /^Yes/ }],
  ["can my manager's number 0412 345 678 get alerts", NUM28, { o: /^No/, y: /^No/, t: /^Yes: read in the United Kingdom/, u: /^Yes: read in the United Kingdom/ }],
  ["will +1 312 555 0142 get the texts", NUM28, /^Yes/],
  // A month before monitoring began.
  ["No alert in October?", OCT, { o: /^There were no readings in October/, y: /^There were no readings in October/ }],
  ["were there any alerts in october", OCT, { o: /^No.*no readings in October/, y: /^No.*no readings in October/ }],
  ["how many alerts did we have in september", OCT, { o: /no readings in September/, y: /no readings in September/ }],
  ["any alarms last month", OCT, { o: /no readings in October/, y: /no readings in October/ }],
  // Yes, no and how many, each first.
  ["do you have a free trial", "trial", "Yes"], ["can i pay yearly", "yearly", "Yes"], ["is there a setup fee", "fees", /^No setup fee/],
  ["how long is the free trial", "trial|trialend", /14 days/],
  // 4. The account's own scale.
  ["switch everything to celsius", CELS], ["can I see temperatures in celsius", CELS, "Yes"], ["how do i change to fahrenheit", CELS],
  ["show readings in °C", CELS], ["can it display centigrade", CELS, "Yes"], ["is it fahrenheit only", CELS, "No"],
  // More of each, in other words.
  ["can priya be made a viewer", RC], ["i need theo to have operator permissions", RC], ["how do i promote someone to operator", RC],
  ["make theo an admin", RC], ["take priya down to viewer", RC], ["swap theo's role to operator", RC],
  ["how do we change ade's access level", RC], ["can an owner change another person's role", RC],
  ["how many places are we monitoring", LOC], ["what sites are set up", LOC], ["how many branches on our account", LOC],
  ["what time zone are we in", TZ], ["what's the time zone on here", TZ], ["which clock do the alert times use", TZ],
  ["is a credit card needed to sign up", CARD28, "No"], ["do you ask for card details at signup", CARD28, "No"],
  ["can you give me a longer free trial", LONGER], ["is 14 days the longest trial", LONGER], ["can i get 30 days free", LONGER],
  ["how much would a 15th fridge be", EXTRA, /\$15 a month/], ["what's the cost of an extra freezer", EXTRA],
  ["extra unit price?", EXTRA], ["how much is one more unit over the limit", EXTRA],
  ["how many trial calls left", CALLSL], ["how many test rings do i have", CALLSL],
  ["can i call you", HUMAN], ["is there someone i can chat to", HUMAN], ["how do i get hold of support", HUMAN],
  ["what's it cost for one cafe", SHOP1, /\$59/], ["how much for a single small bakery", SHOP1, /\$59/],
  ["cost for one tiny shop with a fridge", SHOP1, /\$59/],
  ["what happened at old mill with the walk-in freezer", PAST28], ["any problem with the old mill walk-in freezer lately", PAST28],
  ["are any sensors offline", ONLINE], ["is every sensor online", ONLINE], ["which units have stopped reporting", ONLINE],
  ["is anything disconnected", ONLINE], ["are any of my sensors down", ONLINE],
  ["will an inspector take these records", ACCEPT], ["are digital temperature logs legal for inspections", ACCEPT],
  ["is your log good enough for the council", ACCEPT], ["will environmental health accept kryozyn records", ACCEPT],
  ["do bluetooth probes work with kryozyn", BT, "!Yes"], ["is bluetooth supported", BT, "!Yes"],
  ["what's our renewal date", { v: "miss|cancel", t: "trialend|bill", u: "trialend|bill", all: "bill" }],
  ["which plan are we on", { v: "miss|plan|price", t: "bill|trial|trialend", u: "bill|trial|trialend", all: "bill" }],
  ["who's on call now", { v: "oncall|miss", all: "oncall" }],
  ["what's the reading on the blast chiller now", { v: "status|miss", t: "status|miss", u: "status|miss", all: "status" }],
  ["has anyone got quiet hours", "quiet"], ["who has quiet hours", "quiet"],
  ["what's the limit on the ice cream freezer", { v: "limits|miss", t: "limitnow|miss", u: "limitnow|miss", all: "limitnow" }],
  ["a beer cellar and one fridge, which plan", "nonfridge|quote|plan", /^Starter: up to 3 units/],
  ["is there a discount for 3 restaurants", "quote", /^No, the chain discount starts at 5 locations/],
  ["do chains get a discount", "quote", /5 locations/], ["discount for 10 locations?", "quote", /^(?:Yes: )?10 locations get the chain discount/],
  ["will +34 612 345 678 work for my chef in madrid", NUM28, /^Yes/], ["can it text a german number +49 1512 3456789", NUM28, /^Yes/],
  ["will +44 7911 123456 get the texts", NUM28, /^Yes/],
  ["did we have any alerts in october", OCT, { o: /no readings in October/, y: /no readings in October/ }],
  ["alerts in august?", OCT, { o: /no readings in August/, y: /no readings in August/ }],
  ["can i see it in celsius", CELS, "Yes"], ["change the units to celsius", CELS], ["can i switch to fahrenheit", CELS, "Yes"],
  ["how many fridges can the trial take", "trialunits", /5/], ["how many locations can growth have", "addsite|plan|price|extraunit"],
  // Things that must stay right.
  ["who's theo", { v: "miss", t: "person|miss", u: "person|miss", all: "person" }], ["can theo answer alerts", { v: "roles|miss", t: "canrole|roles|miss", u: "canrole|roles|miss", all: "canrole" }],
  ["what does a viewer do", "roles|addlogin"], ["how do i add someone to the alert list", "team"],
  ["can i cancel any time", "cancel"], ["do you sell sensors", "sensors"], ["is my data sold", "privacy", "No"],
  ["how do i rename a unit", "rename"], ["what happens if the wifi goes down", "power"], ["does it work in canada", "canada|country"],
  ["can i download all our data", "export"], ["how do i change my password", { v: "pwchange|password", all: "pwchange" }],
  ["is there an app", "app"], ["what sensors should i buy", "sensors"], ["can i pause for the winter", "pause"],
  ["what's the weather tomorrow", "miss"], ["tell me a joke", "miss"],
];

test("3.51.0: round 28's table: roles changed, the account's own facts, the direct answer first, the account's own scale, never a confident wrong answer", async () => {
  assert.ok(ROUND28.length >= 250, String(ROUND28.length));
  const restore = pinClock(PINNED_NOW);
  try {
    const { wrong, asked, missed, right, confident } = await scoreLeads28(perPlace28(ROUND28), R28_AT);
    if (process.env.PILOT_SCORE) console.log(`ROUND28 ${ROUND28.length} phrasings, ${right}/${asked} right, ${confident} confident wrong, ${missed} honest notes\n${wrong.join("\n")}`);
    assert.deepEqual(wrong, []);
  } finally { restore(); }
});

// 3.51.0: the honest note, never "outside what I can help with", for a
// question naming a person, a unit or a place on the account.
test("3.51.0: a question naming a person, a unit or a place on the account is never called off-topic", async () => {
  const restore = pinClock(PINNED_NOW);
  try {
    for (const at of [R28_AT.o, R28_AT.y]) {
      for (const words of ["how do i make ade happy", "write a poem about theo", "how to make old mill busier", "how do i bake a cake at the commissary",
        "tell me a joke about priya", "what's the weather like at harbourside", "recommend a movie for morgan", "write me a letter about the dairy cooler"]) {
        const chat = at();
        const got = chat.send(words);
        const text = got.promise ? await got.promise : (got.text || got.note || "");
        assert.doesNotMatch(text, /outside what I can help with/, words);
        await chat.tick();
      }
      // Nobody named: still plainly off-topic.
      const chat = at();
      assert.match(chat.send("tell me a joke").note, /^That's outside what I can help with/);
      await chat.tick();
    }
    // A visitor's account has nobody in it: Ade is just a word.
    assert.match(R28_AT.v().send("tell me a joke about ade").note, /^That's outside what I can help with/);
  } finally { restore(); }
});

// The general rule: a question that asks how many, which plan, yes or no,
// or is there, is answered in the first sentence.
const DIRECT = [
  ["how many locations do we have", /\b3 locations\b|^No locations are set up yet/], ["how many fridges at harbourside", /\b7 fridges\b|^I can't find/],
  ["how many test calls do i have left", /^(?:5 of your free trial's 5|Your plan includes phone calls)/],
  ["how many fridges on the cheap plan", /^Starter: up to 3 units/], ["how many locations can growth have", /^Growth has no limit on locations/],
  ["which plan has phone calls", /^Growth and Enterprise include phone calls/], ["what plan am i on", /^(?:You're on Growth|You're on the free trial)/],
  ["we're a pub with a beer cellar and 2 fridges, which plan", /^Starter: up to 3 units, so 2 fridges plus the cellar fits/],
  ["do restaurants with 3 locations get a discount", /^No, the chain discount starts at 5 locations/],
  ["do I need to put a card in", /^No\b/], ["is there a setup fee", /^No setup fee/], ["do you have a free trial", /^Yes\b/],
  ["can I see temperatures in celsius", /^Yes\b/], ["is it fahrenheit only", /^No\b/], ["can i cancel any time", /^Yes\b/],
  ["is any sensor offline", /^(?:All 20 are online|You have no sensors yet)/], ["were there any alerts in october", /^No, there were no readings in October/],
  ["do bluetooth sensors work", /^Only through a gateway or hub/], ["can i talk to a real person", /^Yes: write to/],
  ["is the account on uk time", /^(?:Yes|No): your account is on/], ["do we have more than one site", /^(?:Yes: 3 locations|No: no locations)/],
];
test("3.51.0: a how-many, which-plan, yes-or-no or is-there question is answered in its first sentence", async () => {
  const restore = pinClock(PINNED_NOW);
  try {
    const wrong = [];
    for (const [words, want] of DIRECT) {
      for (const who of ["o", "t"]) {
        const chat = R28_AT[who]();
        const got = chat.send(words);
        const text = got.promise ? await got.promise : (got.text || got.note || "");
        if (!want.test(firstSentence(text))) wrong.push(`${who}: ${words} -> ${firstSentence(text).slice(0, 80)}`);
        await chat.tick();
      }
    }
    assert.deepEqual(wrong, []);
  } finally { restore(); }
});

test("3.51.0: the reviewer's misses and wrong answers are put right, true to the code and the account", async () => {
  const restore = pinClock(PINNED_NOW);
  const ask = async (chat, words) => { const got = chat.send(words); const topic = got.label ? chat.given.answeredTopic() : null; const text = got.promise ? await got.promise : (got.text || got.note || ""); await chat.tick(); return { topic, text }; };
  const { v, o, y, t, u } = R28_AT;
  try {
    // 1. A role changed: the Role box, owner only, asked first, with the role now.
    for (const at of [o, y]) {
      const theo = await ask(at(), "how do I make Theo an operator");
      assert.equal(theo.topic, "rolechange");
      assert.match(theo.text, /^\*\*To make Theo an operator, an owner picks operator in the Role box beside Theo\*\* under \*\*People who can sign in\*\*/);
      assert.match(theo.text, /presses \*\*OK\*\* when it asks to confirm\. Theo is a viewer now\./);
      const priya = await ask(at(), "change priya's role to viewer");
      assert.match(priya.text, /Priya is an operator now/);
      const ade = await ask(at(), "how do I make Ade a viewer instead");
      assert.equal(ade.topic, "rolechange");
      assert.match(ade.text, /^\*\*Ade doesn't sign in to the console, so there's no role to change\.\*\*/);
      assert.match(ade.text, /\*\*Add someone\*\*/);
    }
    assert.match((await ask(o(), "change my role to viewer")).text, /^\*\*You can't change your own role/);
    // 2. The account's own facts.
    const sites = await ask(o(), "how many locations do we have");
    assert.match(sites.text, /^\*\*3 locations: Juniper Commissary, Juniper Harbourside and Juniper Old Mill\.\*\*/);
    const zone = await ask(o(), "what time zone is my account set to");
    assert.equal(zone.topic, "timezone");
    assert.match(zone.text, /^\*\*Your account is on Central time \(America\/Chicago\): it's \d{1,2}:\d{2} [AP]M there now\.\*\*/);
    assert.match((await ask(u(), "what time is it on my account")).text, /^\*\*Your account is on .+ \(Europe\/London\): it's \d{1,2}:\d{2} [AP]M there now\.\*\*/);
    assert.equal((await ask(v(), "what time zone is my account set to")).topic, null);
    for (const at of [t, u, v]) assert.match((await ask(at(), "do I need to put a card in")).text, /^\*\*No: the free trial takes no card\.\*\*/);
    const longer = await ask(t(), "can i get a longer trial");
    assert.equal(longer.topic, "longertrial");
    assert.match(longer.text, /code is taken at sign-up only[\s\S]*makes it 30/);
    assert.match((await ask(v(), "can i get a longer trial")).text, /^\*\*A referral code makes the free trial 30 days instead of 14\.\*\*/);
    const twelfth = await ask(v(), "how much is a 12th fridge");
    assert.match(twelfth.text, /^\*\*\$15 a month: Growth's \$149 covers 10 fridges and freezers at a location, and the 12th is past them\.\*\* So 12 at one location is \$179 a month/);
    const calls = await ask(t(), "how many test calls do i have left");
    assert.equal(calls.topic, "callsleft");
    assert.match(calls.text, /^\*\*5 of your free trial's 5 phone calls are left\*\*/);
    const person = await ask(v(), "can i talk to a real person");
    assert.equal(person.topic, "human");
    assert.match(person.text, /\[How do I get help\?\]\(\/help#help\)/);
    assert.match((await ask(chatAt("/", { signedIn: false, data: { supportEmail: "help@kryozyn.example" } }), "can i talk to a real person")).text, /^\*\*Yes: write to help@kryozyn\.example\.\*\*/);
    assert.match((await ask(v(), "how much would it cost me for one little coffee shop")).text, /^\*\*One café or shop: Starter, \$59 a month\*\*/);
    const mill = await ask(o(), "what happened with the walk-in freezer at Old Mill");
    const last = await ask(o(), "when did the Old Mill walk-in freezer last go off");
    assert.equal(mill.topic, "pastalert");
    assert.equal(mill.text, last.text);
    assert.match(mill.text, /^\*\*Old Mill \/ Walk-in freezer\*\*/);
    assert.match((await ask(o(), "is any sensor offline")).text, /^\*\*All 20 are online\*\*: each has reported in the last 30 minutes\./);
    const quiet = realDemo();
    quiet.sensors[3].online = false;
    quiet.sensors[3].last_seen = new Date(Date.now() - 50 * 60000).toISOString();
    assert.match((await ask(chatAt("/console", { overview: quiet }), "is any sensor offline")).text, new RegExp(`^\\*\\*1 of 20 is offline\\*\\*: ${quiet.sensors[3].location_name.replace(/[/]/g, "\\/")}, last heard`));
    const inspector = await ask(v(), "will a health inspector actually accept your records");
    assert.match(inspector.text, /^\*\*It's a record, not a certificate: whether an inspector accepts it is up to the inspector/);
    assert.match(inspector.text, /\*\*Log for an inspector\*\*/);
    const bt = await ask(v(), "do bluetooth sensors work");
    assert.doesNotMatch(bt.text, /Most likely|^\*\*Yes/);
    assert.match(bt.text, /gateway/);
    // The sweep: renewal, quiet hours, every unit's limit.
    assert.match((await ask(o(), "when does my plan renew")).text, /^\*\*Your plan renews with your next bill, on Dec 20, 2026\*\*/);
    assert.match((await ask(o(), "do we have quiet hours set")).text, /^\*\*Nobody on Who gets alerts has quiet hours\*\*/);
    const withQuiet = DEMO_FIXTURE.alert_list.map((c) => (c.name === "Priya" ? { ...c, quiet: "22:00 to 07:00 America/Chicago" } : c));
    assert.match((await ask(chatAt("/console", { overview: realDemo(), alertList: withQuiet }), "does anyone have quiet hours")).text, /^\*\*Priya \(22:00 to 07:00 America\/Chicago\) has quiet hours\.\*\*/);
    assert.match((await ask(o(), "what are the limits on our units")).text, /^\*\*Your 20 units are on \d limits\*\*/);
    // 3. Direct answers first.
    assert.match((await ask(t(), "we're a pub with a beer cellar and 2 fridges, which plan")).text, /^\*\*Starter: up to 3 units, so 2 fridges plus the cellar fits\.\*\*/);
    assert.match((await ask(v(), "a wine cellar and 3 fridges, what plan")).text, /^\*\*Growth: Starter stops at 3 units, and 3 fridges plus the cellar is 4\.\*\*/);
    assert.match((await ask(v(), "do restaurants with 3 locations get a discount")).text, /^\*\*No, the chain discount starts at 5 locations\.\*\* 3 locations on Growth are \$447 a month/);
    assert.match((await ask(v(), "do you give a discount for 6 restaurants")).text, /^\*\*Yes: 6 locations get the chain discount, 10% off each location's price\.\*\*/);
    const spain = await ask(t(), "can it text my head chef in Spain too, his number is +34 612 345 678");
    assert.equal(spain.topic, "number");
    assert.match(spain.text, /^\*\*Yes: pick Spain \(\+34\) beside the number on the Team tab, or keep the \+34 as typed: it is saved as \+34 612 345 678\*\*/);
    assert.match(spain.text, /\+34 612 345 678/);
    // A UK number on a US account, and others, run through the phone table.
    const numbers = [
      [o, "can I check +44 7700 900123 will get the texts", /^\*\*Yes: pick the United Kingdom \(\+44\)[\s\S]*saved as \+44 7700 900123/],
      [o, "will 07700 900123 get the alerts", /^\*\*No, not as typed: 07700 900123 would be refused\*\*, because your business's country is \*\*the United States\*\*[\s\S]*in the United Kingdom it would be saved as \*\*\+44 7700 900123\*\*/],
      [t, "will 07700 900123 get the alerts", /^\*\*Yes: read in the United Kingdom[\s\S]*saved as \+44 7700 900123/],
      [o, "will (312) 555-0142 get the texts", /^\*\*Yes: read in the United States[\s\S]*saved as \+1 312 555 0142/],
      [o, "will +1 312 555 0142 get the texts", /^\*\*Yes: it has its country code \(\+1\), so it is saved as \+1 312 555 0142/],
      [t, "can it text a german number +49 1512 3456789", /^\*\*Yes: pick Germany \(\+49\)/],
      [o, "can my manager's number 0412 345 678 get alerts", /^\*\*No, not as typed[\s\S]*the United States/],
      [o, "will +44 12 get the texts", null],
    ];
    for (const [at, words, want] of numbers) {
      const got = await ask(at(), words);
      if (want) { assert.equal(got.topic, "number", words); assert.match(got.text, want, words); } else assert.notEqual(got.topic, "number", words);
    }
    const october = await ask(o(), "No alert in October?");
    assert.equal(october.topic, "week");
    assert.match(october.text, /^\*\*There were no readings in October: monitoring began on Nov 21, 2026\*\*/);
    // 4. The account's own scale.
    for (const at of [t, u]) {
      for (const words of ["can I see temperatures in celsius", "switch everything to celsius", "show readings in °C"]) {
        const got = await ask(at(), words);
        assert.doesNotMatch(got.text, /press \*\*°F\*\*/, words);
        assert.match(got.text, /already shows every reading in °C/, words);
      }
      assert.match((await ask(at(), "how do i change to fahrenheit")).text, /[Pp]ress \*\*°C\*\* at the top of the console to show every reading in °F/);
      assert.doesNotMatch((await ask(at(), "do you work in the uk")).text, /one press of \*\*°F\*\*/);
    }
    assert.match((await ask(o(), "switch everything to celsius")).text, /^Press \*\*°F\*\* at the top of the console to show every reading in °C/);
  } finally { restore(); }
});

test("3.51.0: a miss says the two closest only when they are close, and offers suggestions about what was asked", async () => {
  const restore = pinClock(PINNED_NOW);
  try {
    const far = R28_AT.v();
    assert.match(far.send("can i get a sticker").note, /Here are some things I can help with\. With an AI key/);
    await far.tick();
    // A clock or a time zone missed: never "Can someone see only the bills?".
    for (const words of ["what time zone do you use", "which time zone is the demo in"]) {
      const chat = R28_AT.v();
      chat.send(words);
      await chat.tick();
      const near = chat.given.chips(chat.given.screen()).map((c) => c.label);
      assert.ok(!near.includes("Can someone see only the bills?"), `${words}: ${near}`);
    }
    // A miss about reaching someone offers the answer for it.
    const reach = R28_AT.v();
    reach.send("support please, my email bounced");
    await reach.tick();
    assert.ok(reach.given.chips(reach.given.screen()).map((c) => c.label).includes("How do I reach a person?"));
  } finally { restore(); }
});

test("3.51.0: Pilot's monitoring began on the business's clock, the day the proof report names", async () => {
  // Watching began at 2:30 AM UTC on Nov 22: Nov 21, 8:30 PM in Chicago.
  const o = realDemo();
  o.watched_since = "2026-11-22T02:30:00Z";
  o.time_zone = "America/Chicago";
  const restore = pinClock(PINNED_NOW);
  try {
    const chat = chatAt("/console", { overview: o });
    const got = chat.send("I need proof for the insurer for October");
    assert.match(got.text, /monitoring began on Nov 21, 2026/);
    assert.doesNotMatch(got.text, /Nov 22/);
    await chat.tick();
    const month = chatAt("/console", { overview: o }).send("No alert in October?");
    assert.match(month.text, /monitoring began on Nov 21, 2026/);
  } finally { restore(); }
});

// Round 28's unseen batch: written after the table above passed, scored
// once as it stood (CHANGELOG 3.51.0), then put right where it missed.
const UNSEEN28 = [
  // Roles, other words.
  ["could you switch priya over to viewer", RC], ["i'd like theo promoted to operator", RC], ["how can morgan make priya an owner", RC],
  ["make ade a viewer please", RC], ["turn priya into a viewer", RC], ["is it possible to change theo's role", RC],
  ["how do we downgrade an owner to operator", RC], ["set priya as viewer", RC], ["upgrade ade to operator", RC],
  ["can theo become an operator", RC], ["change a user to owner", RC],
  // Names and places are never off-topic.
  ["write a song about priya", "miss"], ["what's the capital of old mill", "miss"], ["how do i cook pasta at harbourside", "miss"],
  // Locations.
  ["how many sites do we run", LOC], ["what are our sites", LOC], ["how many venues are on the account", LOC],
  ["name our locations", LOC], ["how many kitchens have we got", LOC], ["which sites do we have on here", LOC],
  // The clock.
  ["what's the time zone on my account", TZ], ["what time is it for the business right now", TZ], ["are we on central time", TZ, { o: "Yes", y: "Yes", t: "No", u: "No" }],
  ["which time zone do alert times use", TZ], ["can i change the account time zone", TZ], ["what timezone is set", TZ],
  // A card.
  ["does the trial need a credit card", "nocard|trial", "No"], ["do i have to put card details in to try it", CARD28, "No"],
  ["will you ask for my card", CARD28], ["is it free without a card", "nocard|trial"], ["card required for signup?", CARD28],
  // A longer trial.
  ["could my trial be extended", LONGER], ["can i have more time on the trial", LONGER], ["how do people get the 30 day free trial", LONGER],
  ["is there a longer trial with a referral", LONGER], ["can you give me another two weeks free", LONGER],
  // A fridge past the plan.
  ["how much is an 11th unit", EXTRA, /\$15 a month/], ["what do additional sensors cost", EXTRA], ["price of each extra freezer", EXTRA],
  ["what would a 14th fridge cost us", EXTRA, /\$15 a month/], ["is there a fee for more fridges", EXTRA],
  // Calls left.
  ["how many free calls do i have left", CALLSL], ["how many calls remain on the trial", CALLSL], ["any trial calls remaining", CALLSL],
  ["have we used our test calls", CALLSL], ["how many phone calls have i got left", CALLSL],
  // A person.
  ["can i speak to a human please", HUMAN], ["how can i contact your team", HUMAN], ["is there someone to talk to", HUMAN],
  ["what's the support email", HUMAN], ["can i get help from a real person", HUMAN], ["do you have customer support", HUMAN],
  // One shop.
  ["how much for a single coffee shop", SHOP1, /\$59/], ["what's the cost for one small cafe", SHOP1, /\$59/],
  ["price for my little deli", SHOP1, /\$59/], ["how much a month for one tiny bakery", SHOP1, /\$59/],
  // A unit's past alert.
  ["what happened to the walk-in freezer at old mill", PAST28], ["what went wrong with the old mill walk-in freezer", PAST28],
  ["tell me about the alert on the old mill walk-in freezer", PAST28], ["what was the issue with the old mill freezer", PAST28],
  // Online.
  ["are any sensors offline right now", ONLINE], ["is every sensor reporting", ONLINE], ["which devices are offline", ONLINE],
  ["are all the sensors connected", ONLINE], ["has anything gone offline", ONLINE], ["how many sensors are offline", ONLINE],
  // An inspector.
  ["would an inspector accept these logs", ACCEPT], ["are the records accepted by health inspectors", ACCEPT],
  ["is this log valid for the eho", ACCEPT], ["is kryozyn approved by the fda", ACCEPT], ["will the council accept digital logs", ACCEPT],
  // Bluetooth.
  ["will a bluetooth sensor work", BT, "!Yes"], ["can i connect bluetooth probes", BT, "!Yes"], ["is bluetooth ok", BT, "!Yes"],
  // The sweep.
  ["which plan is our account on", { v: "miss|plan|price", t: "bill|trial|trialend", u: "bill|trial|trialend", all: "bill" }],
  ["when does our subscription renew", { v: "miss|cancel", t: "trialend|bill", u: "trialend|bill", all: "bill" }],
  ["who is on call now", { v: "oncall|miss", all: "oncall" }],
  ["what's the dairy cooler reading now", { v: "status|miss", t: "status|miss", u: "status|miss", all: "status" }],
  ["is anyone on quiet hours", "quiet"],
  ["what limit is the dairy cooler on", { v: "limits|miss", t: "limitnow|miss", u: "limitnow|miss", all: "limitnow" }],
  ["how many fridges at old mill", LOC],
  // Direct answers first.
  ["a pub with a beer cellar and 1 fridge, which plan do we need", "nonfridge|quote|plan", /^Starter: up to 3 units/],
  ["wine cellar plus 4 fridges, what plan", "nonfridge|quote|plan", /^Growth/],
  ["do 4 restaurants get a discount", "quote", /^No, the chain discount starts at 5 locations/],
  ["is there a discount for 8 sites", "quote", /^Yes/], ["do groups of restaurants get a discount", "quote", /5 locations/],
  ["how many units can i have on the cheapest plan", "starter|cheapest|plan", /up to 3/], ["how many sites can starter have", "plan|starter", /^Starter: up to 3 units, at one location/],
  ["will texts reach my sous chef on +33 6 12 34 56 78", NUM28, /^Yes/], ["can +44 7911 123456 get alerts", NUM28, /^Yes/],
  ["will 07911 123456 work for texts", NUM28, { o: /^No/, y: /^No/, t: /^Yes/, u: /^Yes/ }],
  ["can i add +61 412 345 678 for alerts", NUM28, /^Yes/],
  ["any alerts in september?", OCT, { o: /no readings in September/, y: /no readings in September/ }],
  ["did anything go off in october", OCT, { o: /no readings in October/, y: /no readings in October/ }],
  ["is there a free trial", "trial", "Yes"], ["can i pay annually", "yearly", "Yes"],
  // The account's own scale.
  ["can i switch the display to celsius", CELS], ["can the temperatures be in centigrade", CELS, "Yes"], ["change to fahrenheit please", CELS],
  // Plain things that must stay right.
  ["what can an operator do", "roles|addlogin"], ["how do i add my chef to get texts", "team"], ["is my data shared with anyone", "privacy", "No"],
  ["how do i remove a fridge", "removeunit"], ["what if the power goes off", "power"], ["can i export all my data", "export"],
  ["is there a setup cost", "fees"], ["can i pause during the holidays", "pause"], ["tell me a story", "miss"], ["what's the football score", "miss"],
];

test("3.51.0: round 28's unseen batch, scored once before it was put right, gets its answers too", async () => {
  assert.ok(UNSEEN28.length >= 100, String(UNSEEN28.length));
  const restore = pinClock(PINNED_NOW);
  try {
    const { wrong, asked, missed, right, confident } = await scoreLeads28(perPlace28(UNSEEN28), R28_AT);
    if (process.env.PILOT_SCORE) console.log(`UNSEEN28 ${UNSEEN28.length} phrasings, ${right}/${asked} right, ${confident} confident wrong, ${missed} honest notes\n${wrong.join("\n")}`);
    assert.deepEqual(wrong, []);
  } finally { restore(); }
});
