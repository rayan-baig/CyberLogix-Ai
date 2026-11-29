// Pilot on Kryozyn: the small per-app config (docs/PILOT.md).
// The shared core is in static/pilot/ (the same files as on the MTRX
// Horizyn site); this file only says who we are, where the person is, which
// suggestions fit each page, and where the knowledge pack and the console
// tools are (static/pilot-kryozyn-pack.js, fetched only when Pilot is
// first opened). pilot.js loads this file once the page has loaded. The
// figures in data-* on Pilot's script tag come from the code that charges
// and alarms (main.pilot_facts), so Pilot never quotes one the product
// does not use.
(function () {
  "use strict";
  if (!window.Pilot) return;
  const me = document.getElementById("pilot-core");
  const d = (me && me.dataset) || {};
  const path = window.location.pathname.replace(/\/+$/, "") || "/";
  const onConsole = path === "/console";
  const onToday = path === "/today";
  // The person's own pages: their fridges, once signed in.
  const ownPage = onConsole || onToday;

  function signedIn() {
    if (onConsole) return Boolean(window.KryozynConsole && window.KryozynConsole.signedIn());
    // 3.49.0: signed in on any other page too (the same session the
    // console keeps), so a paying owner reading /pricing or /help is never
    // pitched the free trial. Pilot still sees no fridges there.
    try { return Boolean(window.localStorage.getItem("cyberlogix.session")); } catch (_) { return false; }
  }

  const PAGES = {
    "/": "Home page",
    "/pricing": "Pricing",
    "/help": "Help",
    "/help/sensors": "Setting up sensors (step-by-step guides)",
    "/for": "Industries",
    "/demo": "See it live (a demo with pretend data)",
    "/today": "Simple view (Today)",
    "/sample-insurance-pack": "A sample insurance pack, made with pretend data",
  };

  // Only the page's name and which tab is open: never a unit, a reading or
  // anybody's name. Those reach the AI only through a tool the person's own
  // request runs.
  // A public page (or the console's sign-in) shows Pilot none of the
  // person's fridges, so the welcome's "Which fridges need me?" and the like
  // get an answer that says where to look instead of a guess.
  const SIGNED_OUT = "Not signed in: Pilot can't see their fridges or alerts here. For those, they sign in to the console or the Simple view (Today).";

  function screen() {
    if (onConsole) {
      if (!signedIn()) return { name: "Console sign-in", facts: SIGNED_OUT };
      const tab = window.KryozynConsole.tab();
      return { name: `Console (Advanced view)${tab ? `, ${tab} tab` : ""}`, facts: "The person is signed in." };
    }
    if (onToday) return { name: PAGES["/today"], facts: signedIn() ? "The person is signed in." : SIGNED_OUT };
    if (path === "/demo") return { name: PAGES["/demo"], facts: "Not signed in: this is the demo, with pretend fridges and alerts, not the person's own." };
    if (path.startsWith("/for/")) return { name: `Industry page: ${document.title}`, facts: SIGNED_OUT };
    return { name: PAGES[path] || document.title, facts: SIGNED_OUT };
  }

  // ---------------------------------------------------------------- answers with no AI key (core 1.4.0)
  //
  // Pilot shows these at once, as its own message: no key, and nothing is
  // sent anywhere. On the console and /today they are built from what the
  // page already loaded for the person (the same overview the cards and
  // "Needs you now" are drawn from, handed over by the page's own bridge:
  // KryozynConsole.overview(), KryozynToday.overview()); elsewhere from
  // the figures on Pilot's script tag. Kept short, and never a person's
  // name, number or email: who answered an alert is "someone on your team".

  const F = {
    fromPrice: d.fromPrice || "", starterUnits: d.starterUnits || "", restaurantPrice: d.restaurantPrice || "",
    pharmacyPrice: d.pharmacyPrice || "", unitsPerLocation: d.unitsPerLocation || "", extraUnit: d.extraUnit || "",
    trialDays: d.trialDays || "", trialUnits: d.trialUnits || "", trialCalls: d.trialCalls || "",
    fridgeLimit: d.fridgeLimit || "", freezerLimit: d.freezerLimit || "", offlineMinutes: d.offlineMinutes || "",
    callAfterMinutes: d.callAfterMinutes || "", textWithinSeconds: d.textWithinSeconds || "",
    alertAfterFridge: d.alertAfterFridge || "", alertAfterFreezer: d.alertAfterFreezer || "",
    alertAfterVaccine: d.alertAfterVaccine || "", alertAtOnceDegrees: d.alertAtOnceDegrees || "",
    cancelRule: d.cancelRule || "",
    // The chain discount's first step (3.37.0), for a typed "how much for
    // 6 restaurants?": from this many locations, this much off.
    chainFrom: d.chainFrom || "", chainPercent: d.chainPercent || "",
    // How long a finished trial is still watched (3.41.0).
    graceDays: d.graceDays || "",
    // 3.42.0: the setup fee (0 is none), the yearly offer (pay for this
    // many months, get that many) and how long readings are kept.
    setupFee: d.setupFee || "", yearlyCharged: d.yearlyCharged || "", yearlyCovered: d.yearlyCovered || "",
    keepReadingsMonths: d.keepReadingsMonths || "", keepDetailDays: d.keepDetailDays || "",
    // 3.43.0: "no" when this server places no phone calls (no phone
    // service switched on), for "Why wasn't I called?".
    callsLive: d.callsLive || "",
    // The names, from brand.py through Pilot's script tag (main.pilot_facts).
    appName: d.appName || "", appShort: d.appShort || "", companyName: d.companyName || "",
    // 3.46.0: the company's food-safety checklist app (brand.py), for "is
    // this a real company?".
    checklistApp: d.checklistApp || "",
    // 3.47.0: the kinds of business with a page at /for, the daily
    // ceilings on texts and calls, and when a failed text is tried again.
    sectorCount: d.sectorCount || "", smsPerDay: d.smsPerDay || "", trialSmsPerDay: d.trialSmsPerDay || "",
    callsPerDay: d.callsPerDay || "", trialCallsPerDay: d.trialCallsPerDay || "", smsRetry: d.smsRetry || "",
    // 3.48.0: where customers write for help (helpdesk.support_address),
    // and the uptime the Service Level Commitment promises (legal.py).
    supportEmail: d.supportEmail || "", uptimeTarget: d.uptimeTarget || "",
    // 3.49.0: how many days late a bill is before reports pause (contracts.
    // DELINQUENT_AFTER_DAYS), for "what happens if I stop paying?".
    delinquentDays: d.delinquentDays || "",
    // 3.50.0: the phone table (phones.COUNTRIES) for "will 07700 900456
    // work?", and how this server's bills say to pay (mail.payment_instructions).
    phoneCountries: d.phoneCountries || "", payLink: d.payLink || "", payTransfer: d.payTransfer || "",
    // 3.51.0: how long a referral code makes the trial (pricing.
    // REFERRAL_TRIAL_DAYS), for "can I get a longer trial?", and how many
    // sensors Growth takes in all (domain.PLAN_TIERS).
    referralDays: d.referralDays || "", growthUnits: d.growthUnits || "", enterpriseUnits: d.enterpriseUnits || "",
    // 3.52.0, for the what-if bill: every chain discount step
    // ("5:10;20:20", pricing.CHAIN_DISCOUNT_TIERS), Starter's own price and
    // how many locations it takes (pricing.STARTER_MONTHLY_USD,
    // domain.PLAN_TIERS), so Pilot prices a change the way the invoice does.
    chainTiers: d.chainTiers || "", starterPrice: d.starterPrice || "", starterLocations: d.starterLocations || "",
    // The range the wine and art storage trade starts a cellar on, for
    // "what temperature for a wine cellar" (domain.INDUSTRY_PROFILES).
    wineLow: d.wineLow || "", wineHigh: d.wineHigh || "",
    // 3.53.0: the longest a freezer's own defrost is ever held for
    // (patterns.DEFROST_MAX_MINUTES), for "will the defrost wake me".
    defrostMax: d.defrostMax || "",
  };
  // A question that asks whether something is needed, or is the only way
  // (3.48.0): "do I need a sensor to try it?", "is it Fahrenheit only?".
  // An answer that starts "Yes." to "can I..." starts "No." to these.
  const NEED_ASK = /\b(?:need|needs|needed|have to|has to|must|required?|requires|necessary|obliged)\b/i;
  const ONLY_ASK = /\b(?:only|just|exclusively)\b/i;
  // The summary's name, a label and a key in the word lists below.
  const DID_LABEL = `What ${F.appShort} did for you`;
  const fig = (v, fallback) => v || fallback;

  // A unit's name as typed by the business, kept as plain words in Pilot's
  // markdown (no links or bold of its own).
  const words = (t) => String(t == null ? "" : t).replace(/[*_`[\]#<>|\\]/g, "").replace(/\s+/g, " ").trim();
  const W = () => window.CLXWords || null;

  // The page's own bridge to what it loaded for the person (3.50.0): the
  // console's KryozynConsole, or /today's KryozynToday, which hands over
  // the same account data (the people, the rotation, the bills, who an
  // alert reaches now and the list), so a signed-in owner gets the same
  // answers on both. null on a public page, or signed out.
  function bridge() {
    try {
      if (onConsole && window.KryozynConsole && window.KryozynConsole.signedIn()) return window.KryozynConsole;
      if (onToday && window.KryozynToday && signedIn()) return window.KryozynToday;
    } catch (_) { /* no bridge: the general answers */ }
    return null;
  }
  // What this page loaded for the person, or null (signed out, a public
  // page, or not loaded yet). Read only: nothing is fetched.
  function overview() {
    try {
      if (onConsole && window.KryozynConsole && window.KryozynConsole.signedIn()
          && typeof window.KryozynConsole.overview === "function") return window.KryozynConsole.overview() || null;
      if (onToday && window.KryozynToday && typeof window.KryozynToday.overview === "function") {
        return window.KryozynToday.overview() || null;
      }
    } catch (_) { /* the answer says where to look instead */ }
    return null;
  }

  // Signed out (3.33.0): "Sign in to see your fridges", with the link, on
  // every page, the public ones included.
  const NOT_LOADED = onConsole || onToday
    ? (signedIn() ? "Your fridges are still loading. Try again in a moment."
      : "Sign in to see your fridges: [sign in](/console). Pilot reads them from the page once you are signed in.")
    : "Sign in to see your fridges: [sign in](/console). No account yet? [See the demo](/demo) with pretend fridges.";

  // "1 reading", "6 readings" (3.33.0), here too, where words.js may not be.
  const count = (n, one, many) => {
    const v = Number(n) || 0;
    return `${v.toLocaleString("en-US")} ${v === 1 ? one : (many || `${one}s`)}`;
  };

  const unitName = (u) => words((u && u.location_name) || "") || words(u && u.sensor_id) || "A unit";
  // A reading, always with its tenth (3.39.0): "35°F" beside "36.4°F"
  // read as two kinds of thermometer, as on /today's list.
  function degrees(value, unit, dd) {
    if (value === null || value === undefined || value === "") return "";
    const n = Number(value);
    const shown = Number.isFinite(n) ? (Math.round(n * 10) / 10).toFixed(1).replace(/^-0\.0$/, "0.0") : value;
    return `${shown}°${(unit && unit.temperature_unit) || (dd && dd.temperature_unit) || "F"}`;
  }
  // A limit as it was set: "41°F".
  function limitDegrees(value, unit, dd) {
    if (value === null || value === undefined || value === "") return "";
    return `${value}°${(unit && unit.temperature_unit) || (dd && dd.temperature_unit) || "F"}`;
  }

  // 3.45.0: "Which fridge is the problem?" asks the same (it listed all
  // fifteen fine fridges first, the one out of range among them).
  const PROBLEM_ASK = /\bwhich\b[^?]*\b(?:problems?|issues?|wrong|playing up|acting up|misbehaving|broken|faulty|bad|too warm|out of range)\b|\bproblem (?:fridge|freezer|unit|cooler)s?\b|\bwhat(?:'|’)?s wrong\b|\bany (?:problems?|issues?)\b/i;
  const NEEDS_ME = new RegExp(`\\bwhich\\b[^?]*\\bneeds?\\b|\\bneeds? (?:me|us|my attention|our attention|attention|looking at)\\b|\\b(?:anything|something) (?:that )?needs?\\b|${PROBLEM_ASK.source}`, "i");
  // The unit's state in the same words as its card and /today (CLXWords).
  // A unit closed by hand says only "Closed by hand", never by whom.
  const URGENCY = { alert: 0, paused: 1, watching: 2, offline: 3, waiting_first: 4 };
  function stateOf(u) {
    const w = W();
    if (w && typeof w.condition === "function") {
      const c = w.condition(u);
      return { state: c.state, word: c.word, line: c.held ? c.short : c.line };
    }
    const s = (u && u.condition && u.condition.state) || "ok";
    const word = { alert: "Too warm", paused: "Too warm", watching: "Watching", offline: "No signal", waiting_first: "Waiting for its first reading" }[s] || "Fine";
    return { state: s, word, line: "" };
  }
  const outFor = (from, to) => { const w = W(); return w && from ? w.outFor(from, to) : ""; };
  const clock = (iso) => { const w = W(); return w && iso ? w.clock(iso) : ""; };
  // "37 minutes", "1 hour 6 minutes" (3.48.0), for an average.
  const minsWords = (m) => { const v = Math.max(0, Math.round(Number(m) || 0)); const h = Math.floor(v / 60); return h ? `${count(h, "hour")}${v % 60 ? ` ${count(v % 60, "minute")}` : ""}` : count(v, "minute"); };

  function liveAlerts(dd) {
    const live = (dd.incidents || []).filter((i) => i && i.state !== "resolved" && !i.site_wide);
    const wide = (dd.site_wide_alerts || []).filter((i) => i && i.state !== "resolved");
    return wide.concat(live).sort((a, b) => (a.state === "open" ? 0 : 1) - (b.state === "open" ? 0 : 1)
      || String(a.opened_at).localeCompare(String(b.opened_at)));
  }

  const CONNECT = onConsole || onToday ? "/console#connect" : "/help/sensors";
  // /today's alert card has no "Needs you now" heading under the alert's
  // own headline since 3.38.0: the buttons are at the top of the page.
  const ON_IT = onToday ? "**I'm on it** on the alert at the top of the page" : "**I'm on it** at the top of the page";

  // The words in a question that count, for this file's own matching
  // (3.32.0): lower case, a plural "s" off, and the little words left out
  // before and after, as core 1.4.3 does.
  const SMALL = new Set(("a an and any are am at be can could did do does for from get give got has have help how i if in "
    + "into is it its just know let like me my need of on or our please show should so some tell than that the their them "
    + "then there these they this those to up us want was we what whats when where which who why will with would you your").split(" "));
  // Kept once worked out (3.52.0): the same few hundred words are stemmed
  // again and again while every question is routed.
  const STEMMED = new Map();
  function stemWord(w) {
    const given = String(w || "");
    const seen = STEMMED.get(given);
    if (seen !== undefined) return seen;
    let x = given.toLowerCase().replace(/['’]s$/, "").replace(/[^a-z0-9]/g, "");
    if (x.length > 4 && x.endsWith("ies")) x = `${x.slice(0, -3)}y`;
    else if (x.length > 3 && x.endsWith("s") && !x.endsWith("ss")) x = x.slice(0, -1);
    if (STEMMED.size < 20000) STEMMED.set(given, x);
    return x;
  }
  // A label made plain, as core 1.4.3 compares a typed label with a pill's
  // (case, spaces, punctuation and accents aside): "which fridges need
  // me" is the pill "Which fridges need me?" pressed, and gets its own
  // answer.
  const sameLabel = (a, b) => {
    const key = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
    return Boolean(key(a)) && key(a) === key(b);
  };
  const wordsIn = (text) => [...new Set(String(text || "").split(/[^A-Za-z0-9'’]+/)
    .filter((w) => !SMALL.has(w.toLowerCase())).map(stemWord).filter((w) => w.length > 1 && !SMALL.has(w)))];

  // Fridge or freezer, as the add form saved it (or its name says).
  function kindOf(u) {
    if (u && (u.unit_kind === "fridge" || u.unit_kind === "freezer")) return u.unit_kind;
    const name = `${(u && u.location_name) || ""} ${(u && u.sensor_id) || ""}`.toLowerCase();
    if (/freez/.test(name)) return "freezer";
    const limit = Number(u && u.danger_above_display);
    if (Number.isFinite(limit) && (u.temperature_unit || "F") === "F" && limit <= 20) return "freezer";
    return "fridge";
  }
  const GENERIC = new Set(["fridge", "freezer", "unit", "cooler", "refrigerator", "the", "my", "in"]);

  // One unit in a line: "**Walk-in fridge** 37.9°F, fine" (3.32.0), or
  // one that needs you as before: "**Walk-in fridge** (47°F): Too warm
  // for 12 minutes".
  function unitLine(u, dd) {
    const s = stateOf(u);
    const now = s.state === "offline" || s.state === "waiting_first" ? "" : degrees(u.last_temperature_display, u, dd);
    if (s.state in URGENCY) return `**${unitName(u)}**${now ? ` (${now})` : ""}: ${words(s.line) || s.word}`;
    return `**${unitName(u)}**${now ? ` ${now}` : ""}, fine`;
  }

  // A unit's reading now, said as a reading (3.45.0): "**Old Mill /
  // Dessert display** is at 37.6°F now, under its 41°F limit". One that
  // needs you says so in its card's own words, as before.
  const READING_ASK = /\btemp(?:erature)?s?\b|\breadings?\b|\bdegrees\b|\bhow (?:cold|warm|hot)\b|\bwhat(?:'|’)?s\b|\bwhats\b|\bwhat is\b/i;
  function readingLine(u, dd) {
    const s = stateOf(u);
    const now = degrees(u.last_temperature_display, u, dd);
    if (s.state in URGENCY || !now) return unitLine(u, dd);
    const limit = limitDegrees(u.danger_above_display, u, dd);
    return `**${unitName(u)}** is at ${now} now${limit ? `, under its ${limit} limit` : ""}`;
  }

  // "Which fridges need me?": every unit out of range, alerting, quiet or
  // still waiting for its sensor, worst first, from the page's own list,
  // each with its temperature, and the rest with theirs (3.32.0). Typed
  // ("Is my walk-in fridge OK?", "How is the freezer?"), the unit asked
  // about comes first, and a kind the business hasn't added says so:
  // "You haven't added a freezer".
  function needsAnswer(ctx) {
    const dd = overview();
    if (!dd) return NOT_LOADED;
    // 3.54.0: "no. of fridges w alerts open": how many, first.
    if (ctx && typeof ctx.label === "string" && openCount31(ctx.label)) {
      const live = liveAlerts(dd).filter((i) => !i.site_wide);
      const units = Array.isArray(dd.sensors) ? dd.sensors : [];
      const names = live.map((i) => `**${unitName(units.find((u) => u.sensor_id === i.sensor_id) || { sensor_id: i.sensor_id })}**`);
      return live.length ? `**${count(live.length, "unit")} with an open alert**: ${listed(names)}.${live.some((i) => i.state === "open") ? " Press **I'm on it** to say you have it." : ""}` : "**No unit has an open alert right now.**";
    }
    const typed = ctx && typeof ctx.label === "string" && !sameLabel(ctx.label, "Which fridges need me?") ? wordsIn(ctx.label) : [];
    // 3.43.0: the place asked about, and a name nobody here has, said so
    // ("Is the Harbourside walk-in ok?" listed the Old Mill walk-in too).
    const scope = typed.length ? scopeOf(ctx.label, dd) : null;
    if (scope && (scope.unknown || scope.ambiguous.length)) return notHere(scope, dd);
    const units = scope && scope.places.length ? scope.here : (Array.isArray(dd.sensors) ? dd.sensors : []);
    const atWhere0 = scope && scope.places.length ? `At **${placeWord(scope)}**:\n\n` : "";
    // "Which fridges need me right now?" (3.41.0) is the pill's question:
    // it listed fifteen fine fridges first, then "Nothing needs you".
    const needsMe = Boolean(ctx && typeof ctx.label === "string" && NEEDS_ME.test(ctx.label));
    const wantKind = typed.includes("freezer") ? "freezer" : (typed.includes("fridge") || typed.includes("refrigerator") || typed.includes("cooler")) ? "fridge" : "";
    if (!units.length) {
      return `You have no fridges or freezers added yet. [Connect your first sensor](${CONNECT}): say where it is, and the wizard shows the few steps for your brand.`;
    }
    const lines = [];
    if (wantKind && !units.some((u) => kindOf(u) === wantKind)) {
      lines.push(`You haven't added a ${wantKind}. [Connect one](${CONNECT}): say where it is, and the wizard shows the few steps for your brand.`);
    }
    // The unit named in the question ("walk-in", "prep", "bar"), first.
    const named = scope ? scope.units : [];
    const asked = named.length ? named : (wantKind && !needsMe ? units.filter((u) => kindOf(u) === wantKind) : []);
    const first = asked.length && asked.length < units.length ? asked : [];
    // 3.53.0: one unit asked about whose name carries its place ("Old Mill /
    // Bar fridge"): its reading first, with no "At Juniper Old Mill:" above it.
    const ownPlace = first.length === 1 && scope && scope.places.length === 1 && /\s\/\s/.test(unitName(first[0]))
      && words(scope.places[0]).toLowerCase().includes(unitName(first[0]).split(/\s\/\s/)[0].toLowerCase().trim());
    const atWhere = ownPlace ? "" : atWhere0;
    // One full stop (3.32.1): a unit that needs you already ends its line
    // with one ("since 1:32 AM."), and got two.
    // Two or more asked about (3.39.0: "the bar fridge" at each site) as a
    // list: on lines of their own they ran together into one.
    // One unit's reading asked for by its name (3.45.0: "what temp is the
    // dessert display at"): its reading and its limit, in a line.
    const reading = Boolean(named.length) && READING_ASK.test(String((ctx && ctx.label) || ""));
    const line = (u) => (reading ? readingLine(u, dd) : unitLine(u, dd)).replace(/([^.!?])$/, "$1.");
    if (first.length) {
      lines.push(first.length === 1 ? line(first[0]) : first.map((u) => `- ${line(u)}`).join("\n"));
    }
    const rows = units.map((u) => ({ u, s: stateOf(u) })).filter((r) => r.s.state in URGENCY)
      .sort((a, b) => URGENCY[a.s.state] - URGENCY[b.s.state]);
    const live = liveAlerts(dd).filter((i) => i.site_wide || !atWhere || units.some((u) => u.sensor_id === i.sensor_id));
    const wide = live.filter((i) => i.site_wide);
    if (wide.length) lines.push("**Several fridges are warming at once.** That can mean a power cut, a door left open, or someone at the controls: check the site now.");
    const urgent = rows.filter((r) => r.s.state !== "waiting_first");
    // The food on a closed alert nobody has answered (3.30.0): never
    // "Nothing needs you right now" beside it.
    const food = (dd.incidents || []).filter((i) => i && i.state === "resolved" && !i.site_wide
      && i.food_question && i.food_question.ask_on_today && (!atWhere || units.some((u) => u.sensor_id === i.sensor_id)));
    // The unit asked about is said once, above.
    const fine = units.filter((u) => !(stateOf(u).state in URGENCY) && !first.includes(u));
    // A unit named in the question, on a bigger list (3.39.0): the ones
    // asked about, and the rest in one line. "Is the bar fridge ok?" got
    // all twenty.
    const others = units.length - first.length;
    if (named.length && first.length && others > 3) {
      const elsewhere = rows.filter((r) => r.s.state !== "waiting_first" && !first.includes(r.u));
      lines.push(elsewhere.length
        ? `${elsewhere.length === 1 ? "1 other needs you" : `${elsewhere.length} others need you`}: ${elsewhere.map((r) => unitName(r.u)).join(", ")}. Ask **Which fridges need me?** for the list.`
        : `The other ${others} are within their limits.`);
      if (live.some((i) => i.state === "open")) lines.push(`Nobody has answered an alert yet: press ${ON_IT} to say you have it.`);
      return atWhere + lines.join("\n\n");
    }
    if (!urgent.length && !wide.length && !food.length) {
      const total = units.length;
      // One line when nothing needs you (3.41.0), never the whole list.
      if (first.length) {
        lines.push(fine.length ? `Nothing needs you right now: the other ${fine.length === 1 ? "one is" : `${fine.length} are`} within ${fine.length === 1 ? "its" : "their"} limits too.` : "Nothing needs you right now.");
      } else {
        const kinds = wantKind ? units.filter((u) => kindOf(u) === wantKind).length : 0;
        lines.push(total === 1 ? `Nothing needs you right now: ${unitLine(units[0], dd).replace(/([^.!?])$/, "$1.")}`
          : kinds ? `Nothing needs you right now: all ${kinds} ${kinds === 1 ? wantKind : `${wantKind}s`} are within their limits${kinds < total ? `, and the other ${total - kinds} too` : ""}.`
            : `Nothing needs you right now: all ${total} are within their limits.`);
      }
    } else if (urgent.length) {
      const list = urgent.map(({ u }) => `- ${unitLine(u, dd)}`);
      // 3.53.0: one that needs you in the same line as the words saying so.
      lines.push(urgent.length === 1 ? `This one needs you: ${unitLine(urgent[0].u, dd).replace(/([^.!?])$/, "$1.")}` : `These ${urgent.length} need you, worst first:\n${list.join("\n")}`);
      // Asked which needs you (3.45.0), the rest in one line once there
      // are more than a few: never fifteen fine fridges under the one.
      if (fine.length && PROBLEM_ASK.test(String((ctx && ctx.label) || "")) && fine.length > 3) lines.push(`The other ${fine.length} are within their limits.`);
      else if (fine.length) lines.push(`The rest are fine: ${fine.map((u) => `${unitName(u)} ${degrees(u.last_temperature_display, u, dd)}`.trim()).join(", ")}.`);
    } else if (fine.length) {
      lines.push(`${first.length ? "The others are" : "Every unit is"} within ${first.length ? "their" : "its"} limits: ${fine.map((u) => `${unitName(u)} ${degrees(u.last_temperature_display, u, dd)}`.trim()).join(", ")}.`);
    }
    food.forEach((i) => {
      const u = units.find((x) => x.sensor_id === i.sensor_id) || { sensor_id: i.sensor_id };
      const back = W() ? W().foodBack(i.food_question) : i.food_question.words;
      lines.push(`Check the ${i.food_question.word} in **${unitName(u)}**: ${words(back)}. Nobody has said yet whether it was kept. Press **${i.food_question.word === "stock" ? "Stock kept" : "Food kept"}** or **Thrown away**${onToday ? " at the top of the page" : " on the alert"}, for the record.`);
    });
    const waiting = rows.filter((r) => r.s.state === "waiting_first");
    if (waiting.length) {
      lines.push(`${waiting.length === 1 ? `**${unitName(waiting[0].u)}** is` : `${waiting.length} units are`} waiting for a first reading. [Connect a sensor](${CONNECT}).`);
    }
    if (live.some((i) => i.state === "open")) lines.push(`Nobody has answered an alert yet: press ${ON_IT} to say you have it.`);
    return atWhere + lines.join("\n\n");
  }

  // Why it alerted: it stayed out past its wait, or it went far enough past
  // its limit to alert at once (the alert opened before the wait was up).
  function waitWords(i, wait, u) {
    if (!wait) return "";
    const out = Date.parse(i.out_since || ""), opened = Date.parse(i.opened_at || "");
    if (Number.isFinite(out) && Number.isFinite(opened) && opened - out < wait * 60000 - 30000) {
      // Only when it really was that far past (3.41.0): 43.5°F over a
      // 41°F limit was said to have "alerted at once".
      const first = Number(i.first_out_display ?? i.temperature_display);
      const limit = Number(u && u.danger_above_display);
      const once = Number(fig(F.alertAtOnceDegrees, "15")) * ((u && u.temperature_unit) === "C" ? 5 / 9 : 1);
      if (!(Number.isFinite(first) && Number.isFinite(limit) && u && u.danger_above_display !== null && first - limit >= once - 0.05)) return "";
      return `It went far enough past its limit to alert at once, without its ${wait}-minute wait.`;
    }
    return `It stayed out longer than its ${wait}-minute wait, so we alerted.`;
  }

  // "What does this alert mean?": the alert at the top of "Needs you now",
  // from its own record: when it went out, how warm, its limit, who has it.
  function alertAnswer() {
    const dd = overview();
    if (!dd) return NOT_LOADED;
    const live = liveAlerts(dd);
    const units = Array.isArray(dd.sensors) ? dd.sensors : [];
    if (!live.length) {
      const closed = (dd.incidents || []).filter((i) => i && i.state === "resolved" && !i.site_wide)
        .sort((a, b) => String(b.opened_at).localeCompare(String(a.opened_at)))[0];
      let last = "";
      if (closed) {
        const u = units.find((x) => x.sensor_id === closed.sensor_id) || { sensor_id: closed.sensor_id };
        const long = outFor(closed.out_since || closed.opened_at, closed.out_until || closed.resolved_at);
        last = ` The last one: **${unitName(u)}** was out of range${long ? ` for ${long}` : ""}${
          closed.back_to_normal_on_its_own ? " and came back on its own" : ""}. It is closed.`;
      }
      return `No alert is open right now.${last}\n\nWhen one opens, it shows at the top of the page with **I'm on it** and **It's fixed**, and everyone on call is texted.`;
    }
    return explainAlert(live[0], dd, live.length - 1);
  }
  // One live alert in words (3.41.0: also for "the bakery fridge alarm,
  // what should I do?", the alert on the unit named), and how many more.
  function explainAlert(i, dd, more) {
    const units = Array.isArray(dd.sensors) ? dd.sensors : [];
    const tail = more ? `\n\n${more === 1 ? "There is 1 more alert" : `There are ${more} more alerts`}: ask **Which fridges need me?**` : "";
    if (i.site_wide) {
      return `**Several fridges are warming at once.** ${words(i.breach_details)}\n\nOne alert went to everyone on call for the site. It can mean a power cut, a door left open, or someone at the controls: check the site now, then answer it with **I'm on it**.${tail}`;
    }
    const u = units.find((x) => x.sensor_id === i.sensor_id) || { sensor_id: i.sensor_id };
    const cold = Boolean(u.condition && u.condition.too === "cold");
    const now = degrees(u.last_temperature_display != null ? u.last_temperature_display : i.temperature_display, u, dd);
    const limit = cold ? limitDegrees(u.danger_below_display, u, dd) : limitDegrees(u.danger_above_display, u, dd);
    const peak = degrees(i.peak_display, u, dd);
    const since = i.out_since || i.opened_at;
    const long = outFor(since);
    const at = clock(since);
    const wait = Number(u.alert_after_minutes) || 0;
    if (u.condition && u.condition.back_in_range) {
      return `**${unitName(u)}** is back in range${now ? ` at ${now}` : ""}, but its alert is still open. Press **It's fixed** to close it, then say what happened to the food.${tail}`;
    }
    // 3.53.0: "how long has it been warm": the time first.
    const howLong = Boolean(asking && liveHowLongAsked(asking.text)) && long;
    const parts = howLong ? [
      `**${unitName(u)}** has been too ${cold ? "cold" : "warm"} for ${long}${at ? `, since ${at}` : ""}${now ? `: ${now} now` : ""}${limit ? `, ${cold ? "below" : "above"} its ${limit} limit` : ""}${peak && peak !== now ? `; worst so far ${peak}` : ""}.`,
      waitWords(i, wait, u),
    ].filter(Boolean) : [
      `**${unitName(u)}** is too ${cold ? "cold" : "warm"}${now ? `: ${now}` : ""}${limit ? `, ${cold ? "below" : "above"} its ${limit} limit` : ""}.`,
      `It went out of range${at ? ` at ${at}` : ""}${long ? ` and has been out for ${long}` : ""}${peak && peak !== now ? `; worst so far ${peak}` : ""}.`,
      waitWords(i, wait, u),
    ].filter(Boolean);
    let who;
    if (i.state === "acknowledged") {
      who = i.fix_reported_at ? "Someone on your team said it is fixed. It closes by itself once it is back in range."
        : "Someone on your team is on it. Once it is sorted, press **It's fixed**: it closes when it is back in range.";
    } else {
      // "and we have phoned" only when a call really went out (3.28.0).
      const calls = !i.voice_escalated_at ? "" : i.phoned ? ", and we have phoned"
        : i.calls_off ? ". We would have phoned the list now, but calls are off on this server"
          : ", and the call did not go through";
      who = `Nobody has answered yet${calls}. Press ${ON_IT} to say you have it.`;
    }
    const check = cold ? "Check its thermostat setting and that nothing is blocking the vent."
      : "Check the door is shut and sealing, and that the unit is running.";
    const food = onConsole ? " For the food, the alert's **Is the food still good?** button works it out from the readings." : " For the food, ask **Is the food still OK?**";
    return `${parts.join(" ")}\n\n${who}\n\n${check}${food}${tail}`;
  }

  // "Is the food still OK?": what was measured, and the rule of thumb with
  // its note. Never a ruling: the business's own plan and local code decide.
  const RULE = "The widely taught rule of thumb: under 2 hours above the limit, cool it back down; 2 to 4 hours, use it straight away and don't put it back; over 4 hours, or at room temperature or warmer, it is commonly thrown away.";
  const NOT_A_RULING = "That is guidance, not a ruling: the sensor reads the air, not the middle of the food, and your written food safety plan and local code decide.";
  // "Was the food in the walk-in freezer ok on Wednesday?" (3.40.0): the
  // alert on the unit named, on the day named, from the page's own record.
  const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
  function askedAbout(ctx, dd) {
    const typed = ctx && typeof ctx.label === "string" ? ctx.label : "";
    const units = Array.isArray(dd.sensors) ? dd.sensors : [];
    const asked = wordsIn(typed);
    const named = units.filter((u) => wordsIn(u.location_name || "").some((w) => !GENERIC.has(w) && w !== "food" && asked.includes(w)));
    const kind = asked.includes("freezer") ? "freezer" : asked.includes("fridge") ? "fridge" : "";
    const fits = kind ? named.filter((u) => kindOf(u) === kind) : named;
    const lower = typed.toLowerCase();
    const day = DAYS.findIndex((d) => new RegExp(`\\b${d}\\b`).test(lower));
    const dayWord = day >= 0 ? DAYS[day][0].toUpperCase() + DAYS[day].slice(1)
      : /\byesterday\b/.test(lower) ? "yesterday" : /\btoday\b|\bthis morning\b|\btonight\b/.test(lower) ? "today" : "";
    const onDay = (iso) => {
      const t = Date.parse(iso || "");
      if (!Number.isFinite(t) || !dayWord) return true;
      const d = new Date(t);
      if (day >= 0) return d.getDay() === day && Date.now() - t < 7 * 24 * 3600 * 1000;
      const today = new Date();
      const back = dayWord === "yesterday" ? 1 : 0;
      const want = new Date(today.getFullYear(), today.getMonth(), today.getDate() - back);
      return d.getFullYear() === want.getFullYear() && d.getMonth() === want.getMonth() && d.getDate() === want.getDate();
    };
    return { units: fits.length ? fits : named, dayWord, onDay, any: Boolean(named.length || dayWord) };
  }
  // A food named (3.46.0: "is the custard safe"): Kryozyn can't judge food,
  // so that first, then how long the unit was over its limit.
  // 3.53.0: "how many hours can food sit above 5C": the rule itself.
  const FOOD_TIME_ASK = /\bhow (?:long|many (?:hours|hrs|minutes))\b[^?]*\b(?:food|stock|meat|dairy|milk|fish|chicken)\b[^?]*\b(?:sit|stay|be|last|keep|left|out|above|over|warm|unsafe|safe|before)\b|\bhow long\b[^?]*\b(?:before|until|till) (?:the )?(?:food|stock)\b[^?]*\b(?:unsafe|spoils?|goes? (?:bad|off)|is bad)\b/i;
  function foodAnswer(ctx) {
    if (FOOD_TIME_ASK.test(said(ctx)) && !(own() && liveUnitNamed(said(ctx)))) {
      return [RULE, `That is guidance, not a ruling: the sensor reads the air, not the middle of the food, and your written food safety plan and local code decide.${ownPage && signedIn() ? " After an alert, its **Is the food still good?** button gives the hours from that unit's own readings." : ""}`].join("\n\n");
    }
    const named = foodNamed(said(ctx));
    const lead = named ? `${F.appShort} can't tell you whether the ${words(named).toLowerCase()} is safe: it reads the air in the fridge, not the food. Your own food safety rules decide, with someone looking at and probing it. What ${F.appShort} can tell you is how long the unit was over its limit.\n\n` : "";
    return lead + foodMeasured(ctx);
  }
  function foodMeasured(ctx) {
    const dd = overview();
    if (!dd) return `${RULE}\n\n${NOT_A_RULING}\n\n${NOT_LOADED}`;
    const units = Array.isArray(dd.sensors) ? dd.sensors : [];
    const unit = (i) => units.find((x) => x.sensor_id === i.sensor_id) || { sensor_id: i.sensor_id };
    const about = askedAbout(ctx, dd);
    if (about.any) {
      const ids = new Set(about.units.map((u) => u.sensor_id));
      const hit = (dd.incidents || []).filter((i) => i && !i.site_wide && (!ids.size || ids.has(i.sensor_id))
        && (about.onDay(i.out_since || i.opened_at) || about.onDay(i.resolved_at)))
        .sort((a, b) => String(b.opened_at).localeCompare(String(a.opened_at)))[0];
      const shown = about.units.slice(0, 3).map((u) => `**${unitName(u)}**`);
      const which = !shown.length ? "any fridge or freezer"
        : about.units.length > 3 ? `${shown.join(", ")} and ${about.units.length - 3} more` : listed(shown);
      const when = about.dayWord ? (about.dayWord === "today" || about.dayWord === "yesterday" ? ` ${about.dayWord}` : ` on ${about.dayWord}`) : "";
      if (!hit) {
        // Over its limit now with no alert open yet (3.44.0): never "it
        // stayed in range" beside a reading over the limit.
        const over = about.units.filter((u) => {
          const now = Number(u.last_temperature_display);
          const top = Number(u.danger_above_display);
          return u.last_temperature_display != null && u.danger_above_display != null && Number.isFinite(now) && Number.isFinite(top) && now > top;
        });
        if (over.length && (!about.dayWord || about.dayWord === "today")) {
          const u = over[0];
          return `**${unitName(u)}** is at ${degrees(u.last_temperature_display, u, dd)} now, over its ${limitDegrees(u.danger_above_display, u, dd)} limit; no alert has opened yet, because it waits to see if it comes back.\n\n${RULE}\n\n${NOT_A_RULING}`;
        }
        return `No alert on ${which}${when}: ${about.units.length === 1 ? "it" : "they"} stayed in range, so there is nothing to weigh up.`;
      }
      const u = unit(hit);
      const peak = degrees(hit.peak_display != null ? hit.peak_display : hit.temperature_display, u, dd);
      const limit = limitDegrees(u.danger_above_display, u, dd);
      const long = outFor(hit.out_since || hit.opened_at, hit.out_until || hit.resolved_at);
      const at = clock(hit.out_since || hit.opened_at);
      const lead = `**${unitName(u)}** went out of range${at ? ` at ${at}` : ""}${long ? ` for ${long}` : ""}${peak ? `, at worst ${peak}` : ""}${limit ? ` (limit ${limit})` : ""}${hit.state === "resolved" ? ", and it is closed" : ", and it is not closed yet"}.`;
      if (hit.product_disposition === "discarded") return `${lead} It was recorded as thrown away.\n\n${PACK_LINE(hit)}`;
      if (hit.product_disposition && !hit.food_auto) return `${lead} It was recorded as **kept**${hit.food_answered_at ? ` at ${clock(hit.food_answered_at)}` : ""}.\n\n${NOT_A_RULING}`;
      return `${lead}\n\n${RULE}\n\n${NOT_A_RULING}`;
    }
    const live = liveAlerts(dd).filter((i) => !i.site_wide);
    let measured;
    if (live.length) {
      const i = live[0];
      const u = unit(i);
      const peak = degrees(i.peak_display != null ? i.peak_display : i.temperature_display, u, dd);
      const long = outFor(i.out_since || i.opened_at);
      measured = `**${unitName(u)}** has been out of range${long ? ` for ${long}` : ""}${peak ? `, at worst ${peak}` : ""}, and it is not back yet.`;
    } else {
      const closed = (dd.incidents || []).filter((i) => i && i.state === "resolved" && !i.site_wide)
        .sort((a, b) => String(b.opened_at).localeCompare(String(a.opened_at)))[0];
      if (!closed) {
        measured = units.length ? "None of your fridges or freezers has been out of range, so there is nothing to weigh up."
          : "You have no fridges or freezers added yet.";
        return measured;
      }
      const u = unit(closed);
      const peak = degrees(closed.peak_display != null ? closed.peak_display : closed.temperature_display, u, dd);
      const long = outFor(closed.out_since || closed.opened_at, closed.out_until || closed.resolved_at);
      measured = `Nothing is out of range now. The last time, **${unitName(u)}** was out${long ? ` for ${long}` : ""}${peak ? `, at worst ${peak}` : ""}.`;
      // What the business already recorded (3.35.0): never the rule of
      // thumb again over food somebody said went in the bin.
      const at = clock(closed.food_answered_at);
      if (closed.product_disposition === "discarded") {
        return `${measured} You recorded it as thrown away${at ? ` at ${at}` : ""}, so there is nothing left to decide about that food.\n\n${PACK_LINE(closed)}`;
      }
      if (closed.product_disposition && !closed.food_auto) {
        measured += ` You recorded the food as kept${at ? ` at ${at}` : ""}.`;
      }
    }
    const button = onConsole ? "\n\nThe alert's **Is the food still good?** button gives the exact hours from the readings." : "";
    return `${measured}\n\n${RULE}\n\n${NOT_A_RULING}${button}`;
  }

  // Signed in (3.39.0): never "Start with the free 14-day trial" to a
  // business already on it, or past it. On the trial: that it is on it.
  function onTrialNow() {
    const dd = ownPage && signedIn() ? overview() : null;
    return Boolean(dd && ((dd.account && dd.account.on_trial) || (dd.subscription && dd.subscription.plan === "trial")));
  }
  function trialWords() {
    if (signedOther()) return "";
    if (!(ownPage && signedIn())) return `Start with the free ${fig(F.trialDays, "14")}-day trial, no card.`;
    return onTrialNow() ? "You're on the free trial now: nothing is billed until you choose a plan on the console's **Money** tab." : "";
  }
  const withTrial = (lead, link) => [lead, trialWords(), link].filter(Boolean).join(" ");

  // A butcher, a bakery or a deli (3.39.0): watched as a restaurant is.
  // And (3.40.0) a food truck or a caterer: "Does it work for a food
  // truck?" got the food-safety rule.
  const FOOD_SHOP = /\bbutchers?\b|\bbutcher(?:'|’)s\b|\bbaker(?:y|ies|s)?\b|\bdeli(?:s|catessens?)?\b|\b(?:food|coffee|ice[\s-]?cream|taco|burger|pizza|street food) (?:trucks?|vans?|trailers?|carts?)\b|\bcater(?:ers?|ing)\b/i;
  function shopLead(ctx) {
    const said = ctx && typeof ctx.label === "string" ? ctx.label : "";
    const m = FOOD_SHOP.exec(said);
    if (!m) return "";
    const word = m[0].toLowerCase();
    if (/(?:trucks?|vans?|trailers?|carts?)$/.test(word)) {
      return `Yes, while its fridges have internet: ${/^[aeiou]/.test(word) ? "an" : "a"} ${word.replace(/s$/, "")} is watched the same way as a restaurant, on the restaurant plan with its food limits. Each sensor sends its readings over Wi-Fi or its maker's gateway, so the truck needs a hotspot or a gateway that stays on. Parked with everything switched off, a sensor goes quiet, and after ${fig(F.offlineMinutes, "30")} minutes everyone on call is texted that it has.`;
    }
    const shop = /^butcher/.test(word) ? "butcher's" : /^baker/.test(word) ? "bakery" : /^cater/.test(word) ? "caterer" : "deli";
    const page = shop === "butcher's" ? " [For butchers](/for/butchers)" : "";
    return `Yes: a ${shop} is watched the same way as a restaurant, on the restaurant plan with its food limits.${page}`;
  }

  // Every sector with a page at /for/<slug> (3.41.0), from Pilot's script
  // tag (main._sector_pages): "Do you do florists?" got "I don't have a
  // built-in answer". Each is named by its address's words ("florists",
  // "ice cream shops", "vaccine clinics") and the short parts of its name
  // ("Data centers", "Blood Banks"), a trailing "shop" or "store" left
  // optional, and by any one of those words no other sector has and no
  // other question would use alone ("cryostorage", "brewery").
  // Restaurants and pharmacies have answers of their own.
  const SECTOR_OWN = new Set(["restaurant", "pharmacy"]);
  const SECTOR_FILLER = new Set(["and", "high", "end", "stake", "fine", "luxury", "licensed", "retail", "private"]);
  const SECTOR_TAIL = new Set(["shop", "store", "clinic", "storage", "infrastructure", "transport", "cultivation", "hangar", "bay"]);
  const SECTOR_COMMON = new Set(["data", "center", "cold", "chain", "school", "medical", "blood", "bank", "hospital", "country",
    "club", "ice", "cream", "art", "engine", "wine", "solar", "vaccine"]);
  const SECTOR_ALIAS = { florists: ["flower shop", "flower store", "flower stall", "flowers", "florist"], breweries: ["brewer", "brewpub"],
    "school-cafeterias": ["school canteen", "canteen", "cafeteria"] };
  const stemsOf = (text) => String(text || "").split(/[^A-Za-z0-9]+/).map(stemWord).filter(Boolean);
  const SECTORS = (() => {
    const rows = String(d.sectors || "").split(";").map((row) => {
      const [slug, name, price, per] = row.split("|");
      return { slug: slug || "", name: words(name), price: price || "", per: per || "" };
    }).filter((x) => x.slug && x.name && !SECTOR_OWN.has(x.slug));
    rows.forEach((x) => {
      const parts = [x.slug.replace(/[-_]+/g, " ")].concat(x.name.split(/&|,|\band\b/i));
      const phrases = [];
      parts.forEach((part) => {
        let seq = stemsOf(part).filter((w) => !SECTOR_FILLER.has(w));
        if (!seq.length || (seq.length === 1 && SECTOR_TAIL.has(seq[0]))) return;
        phrases.push(seq);
        while (seq.length > 1 && SECTOR_TAIL.has(seq[seq.length - 1])) { seq = seq.slice(0, -1); phrases.push(seq); }
      });
      x.phrases = phrases;
    });
    // Other words for a trade (3.42.0): "I own a flower shop".
    rows.forEach((x) => (SECTOR_ALIAS[x.slug] || []).forEach((a) => x.phrases.push(stemsOf(a))));
    const owners = {};
    rows.forEach((x) => new Set([].concat(...x.phrases)).forEach((w) => { owners[w] = (owners[w] || 0) + 1; }));
    rows.forEach((x) => {
      new Set([].concat(...x.phrases)).forEach((w) => {
        if (owners[w] === 1 && w.length > 2 && !SECTOR_COMMON.has(w) && !SECTOR_TAIL.has(w) && !SMALL.has(w)) x.phrases.push([w]);
      });
    });
    return rows;
  })();
  function sectorIn(text) {
    const said = stemsOf(text);
    const has = (seq) => said.some((_, k) => seq.every((w, j) => said[k + j] === w));
    return SECTORS.find((x) => x.phrases.some(has)) || null;
  }
  function sectorAnswer(ctx) {
    const said = ctx && typeof ctx.label === "string" ? ctx.label : "";
    // 3.55.0: a trade by its sign-up kind and the pricing page's rule.
    if (trade32(said) && (tradeCovered32(said) || tradeRange32(said) || tradeSignup32(said))) { const tr = tradeAnswer32(ctx); if (tr) return tr; }
    const x = sectorIn(said);
    if (!x) return cafeAnswer(ctx);
    const who = x.name.toLowerCase();
    const price = x.price
      ? `$${x.price} a month per ${x.per}${x.per === "location" || x.per === "pharmacy" ? `, for up to ${fig(F.unitsPerLocation, "10")} fridges and freezers there` : ""}`
      : "priced for what you run: ask for a quote on its page";
    // 3.55.0: a price asked: the price first, as the pricing page says it.
    if (PRICE_WORD32.test(said)) {
      const r = priceRules();
      const lead = !x.price ? `**${x.name} are priced by quote**: the pricing page prices restaurants and pharmacies per location and every other trade by quote. ${TALK} for one.`
        : x.per === "pharmacy" ? `**${x.name} are priced as a pharmacy: $${x.price} a month a location**, for up to ${r.allowance} fridges and freezers there.`
          : `**${x.name} are priced as a restaurant: Starter, $${r.starter} a month for one location with up to ${r.starterUnits} fridges or freezers, or Growth, $${x.price} a month a location** (up to ${r.allowance} there, with phone calls).`;
      return [lead, `Sensors are bought separately.`, `[${F.appShort} for ${who}](/for/${x.slug})${ownPage && signedIn() ? "" : " · [Start a free trial](/signup)"}`].join("\n\n");
    }
    return [
      `Yes: ${F.appShort} is set up for ${who}, with limits of their own. A wireless sensor in each one sends its readings; when one stays out of range past its wait, everyone on call is texted within ${fig(F.textWithinSeconds, "60")} seconds, and on plans with calls, phoned if nobody answers.`,
      `The price: ${price}. Sensors are bought separately.`,
      `[${F.appShort} for ${who}](/for/${x.slug})${ownPage && signedIn() ? "" : " · [Start a free trial](/signup)"}`,
    ].join("\n\n");
  }

  // The visitor's "Will it work for my café?": short, from the real figures.
  function cafeAnswer(ctx) {
    const lead = shopLead(ctx);
    // 3.48.0: "is it only for restaurants?" is a "No".
    const only = /\b(?:only|just|exclusively) (?:for|meant for|made for|designed for|built for)\b/i.test(said(ctx));
    const named = only ? sectorIn(said(ctx)) : null;
    return [
      only ? `No: ${F.appShort} is made for cafés and small restaurants first, and it watches ${F.sectorCount ? `${F.sectorCount} kinds of business` : "other kinds of business"} too, from pharmacies to labs, each with limits of its own: [see them all](/for).${named ? ` ${named.name} are one of them: [${F.appShort} for ${named.name.toLowerCase()}](/for/${named.slug}).` : ""}`
        : lead || `Yes: ${F.appShort} is made for cafés and small restaurants first.`,
      `- A wireless sensor goes in each fridge and freezer (we don't sell them: [which sensors work](/help/sensors)).`,
      `- A fridge alarms over ${fig(F.fridgeLimit, "41")}°F and a freezer over ${fig(F.freezerLimit, "10")}°F, only if it stays out (${fig(F.alertAfterFridge, "20")} minutes for a fridge, ${fig(F.alertAfterFreezer, "30")} for a freezer), so a door opened for a minute wakes nobody.`,
      `- Then everyone on call is texted within ${fig(F.textWithinSeconds, "60")} seconds, and on plans with calls, phoned if nobody answers in ${fig(F.callAfterMinutes, "10")} minutes.`,
      `- Starter is $${fig(F.fromPrice, "59")} a month for one café with up to ${fig(F.starterUnits, "3")} fridges or freezers. [See prices](/pricing)`,
      ownPage && signedIn() ? "[See it live](/demo) with pretend fridges." : `[See it live](/demo) with pretend fridges, or [start a free trial](/signup): ${fig(F.trialDays, "14")} days, no card.`,
    ].join("\n");
  }

  // "How long is the wait?" (3.40.0) is not a yes-or-no question.
  const DOOR = (ctx) => `${ctx && typeof ctx.label === "string" && !/\bdoors?\b/i.test(ctx.label) && /\bwait\b|\bhow long\b/i.test(ctx.label) ? "" : "No. "}A door opened for a minute doesn't alert anybody: a fridge has to **stay** out of range for its wait first (${fig(F.alertAfterFridge, "20")} minutes for a food fridge, ${fig(F.alertAfterFreezer, "30")} for a freezer). You can change the wait per unit with **Alert wait** on its card. A reading ${fig(F.alertAtOnceDegrees, "15")}°F or more past the limit alerts at once.`;
  const POWER = () => `Sensors send their readings over your internet. If the power or the Wi-Fi goes off, readings stop, and after ${fig(F.offlineMinutes, "30")} minutes with nothing from a sensor everyone on call is texted that it has gone quiet, so you hear about the outage too. Alerts go out from our servers, not from your building.\n\nUntil the sensor reports again, check that fridge with a thermometer and write it down. [What to check](/help#sensor-offline)`;
  // "What happens if nobody answers?" (3.38.0) gets the answer to that,
  // not a "Yes" to a question nobody asked.
  const NOBODY_ANSWERS = /\b(?:nobody|no one|no-one)\b.*\b(?:answers?|answered|picks? up|responds?|replies)\b|\b(?:doesn'?t|does not|don'?t|do not|didn'?t|did not)\s+(?:answer|pick up|respond|reply)\b|\bunanswered\b/i;
  // 3.48.0: one consistent answer. "Trial and Starter send texts... the
  // free trial includes 5 alert calls" said two things at once. Calls come
  // with Growth and Enterprise; Starter sends texts only; the free trial
  // has a few real alert calls (costs.TRIAL_CALLS_TOTAL), and Send a test
  // alert with "and ring the first person" rings one now
  // (firstday.send_test_alert). Signed in, from the account's own
  // entitlements.calls.
  const CALL_ONLY = /\b(?:texts?|sms) only\b(?! (?:for|about|from|on) (?:the|a|my|our|one)\b)|\bonly (?:get |send |sends |do |does )?(?:texts?|sms)\b(?! (?:for|about|from|on) (?:the|a|my|our|one)\b)|\bjust (?:texts?|sms)\b(?! (?:for|about|from|on) (?:the|a|my|our|one)\b)|\bwithout (?:phone )?calls\b/i;
  function CALLS(ctx) {
    const typed = ctx && typeof ctx.label === "string" ? ctx.label : "";
    // 3.50.0: two phones at once, and who else gets it.
    if (sameTimeAsked(typed)) return sameTimeAnswer(ctx);
    if (whoElseAsked(typed) && escalationNow()) return whoElseAnswer(ctx);
    const dd = own();
    const calls = dd && dd.entitlements && dd.entitlements.calls ? dd.entitlements.calls : null;
    // 3.54.0: when the calls start, in any words: the minutes first.
    if (callWhen31(typed)) return callWhenAnswer(dd, calls);
    // 3.53.0: "does it phone me or just text": which, never Yes or No.
    if (eitherOr(typed)) return callsWhich(typed, dd, calls);
    const plan = (dd && ((dd.subscription && dd.subscription.plan) || (dd.account && dd.account.plan))) || "";
    const total = fig(F.trialCalls, "5");
    const after = `If nobody answers the alert text within ${fig(F.callAfterMinutes, "10")} minutes, ${F.appShort} phones the people on call in the order you set, until one answers and presses 1.`;
    const plans = `Calls come with the Growth and Enterprise plans; Starter sends texts only, and the free trial includes ${total} alert calls so you can hear one.`;
    const off = F.callsLive === "no" ? ` Calls are off on this server, so no phone rings until whoever runs ${F.appShort} for you switches its phone service on.` : "";
    // 3.49.0: "with **and ring the first person** ticked" read as garbled.
    const ring = `To hear one now: on the ${onConsole ? "" : "console's "}**Team** tab, tick the box \u201cand ring the first person\u201d next to **Send a test alert**, then press **Send a test alert**`;
    // Who is next when nobody answers (3.49.0), by first name, from the
    // live preview under Who gets alerts.
    const esc = escalationNow();
    if (esc && (NOBODY_ANSWERS.test(typed) || /\bwho(?:'|’)?s next\b|\bnext in line\b|\bsecond in line\b|\bescalation\b|\bafter me\b|\bwho (?:do|will) you (?:ring|call|phone)\b|\bwho gets (?:the )?(?:call|texted)\b|\bpick up\b/i.test(typed))) {
      const texted = (esc.texted || []).map(words).filter(Boolean);
      const rung = (esc.rung || []).map(words).filter(Boolean);
      const rota = (rotationsNow() || []).find((r) => r && r.on_shift_now && r.schedule && r.schedule[1]);
      const nextTurn = rota ? `**${firstName(rota.schedule[1].full_name)}** takes over at the hand-over, ${shiftWords(rota.schedule[1].starts_local)}${rota.timezone ? ` ${zoneWord(rota.timezone)}` : ""}.` : "";
      const lines = [texted.length ? `Right now an alert text goes to **${listed(texted)}**${rotationTexts() ? " (on call in your rotation)" : ""}, all at once.` : "Right now nobody would be texted: add someone under **Who gets alerts**."];
      if (esc.calls && rung.length) {
        lines.push(`If nobody presses **I'm on it** or replies **1** within ${fig(F.callAfterMinutes, "10")} minutes, we phone, in this order: **${rung.join("**, then **")}**, stopping at the first person who answers.${rung.length === 1 ? ` ${rung[0]} is the only one on call now, so nobody else is rung.` : ""}`);
      } else {
        lines.push("Your plan sends texts, not calls, so nobody is phoned: everyone on call gets the text.");
      }
      if (nextTurn) lines.push(nextTurn);
      lines.push(`The order is under **Who gets alerts** on the ${onConsole ? "" : "console's "}**Team** tab.${off}`);
      return lines.join("\n\n");
    }
    const link = ownPage && signedIn() ? "" : " [Compare plans](/pricing)";
    if (/\bwithout (?:growth|upgrading|paying|a paid plan)\b/i.test(typed)) {
      return `**Only on Enterprise, or with the free trial's ${total} alert calls:** Starter sends texts only. ${after}${link}`;
    }
    if (/\bstarter\b/i.test(typed)) {
      return `**${CALL_ONLY.test(typed) ? "Yes" : "No"}: Starter sends texts, not phone calls.** Calls come with Growth ($${fig(F.restaurantPrice, "149")} a month a location) and Enterprise: ${after.replace(/^If/, "if")} The free trial includes ${total} alert calls so you can hear one.${link}`;
    }
    const tryAsked = /\btry\b|\bhear\b|\btest\w*|\bsounds? like\b|\bexample\b/i.test(typed);
    const trialAsked = /\btrial\b/i.test(typed) || onTrialNow() || (tryAsked && !(ownPage && signedIn()));
    if (trialAsked || (calls && calls.mode === "trial")) {
      if (onTrialNow() && calls && calls.mode === "none") {
        return `**No: your free trial's ${total} alert calls have been used**, so alerts are texts only until you move to a plan with calls (Growth or Enterprise) on the **Money** tab. ${after.replace(/^If nobody/, "On those, if nobody")}${off}`;
      }
      const left = calls && calls.mode === "trial" && calls.left != null ? `; ${calls.left} left` : "";
      return [
        `**${CALL_ONLY.test(typed) ? "No" : "Yes"}: the free trial includes ${total} alert calls${left}**, so you can hear one. ${after}`,
        `${ring}${calls ? " (it uses one of them)" : signedIn() ? "" : ", once you've signed up"}.${off}`,
        `After the trial, calls come with Growth and Enterprise; Starter sends texts only.${link}`,
      ].join("\n\n");
    }
    if (calls && calls.mode === "none" && plan === "starter") {
      return `**No: your Starter plan sends texts, not phone calls.** Everyone on call is texted; Growth adds a phone call when nobody answers within ${fig(F.callAfterMinutes, "10")} minutes. Moving is on the **Money** tab.`;
    }
    if (CALL_ONLY.test(typed)) return `No. Texts go first, and on a plan with calls a phone call follows: ${after.replace(/^If/, "if")} ${plans}${off}${link}`;
    const quiet = NOBODY_ANSWERS.test(typed) && !/\bnight\b|\b\d{1,2}\s?am\b/i.test(typed);
    if (calls && calls.mode === "plan") return `${quiet ? "" : "Yes: your plan includes phone calls. "}${after}${tryAsked ? `\n\n${ring}.` : ""}${off}`;
    return `${quiet ? "" : "Yes, on plans with calls. "}${after} ${plans}${off}${link}`;
  }
  // When the calls start (3.54.0): after the wait with no answer, from
  // the code (VOICE_ESCALATION_GRACE_MINUTES), with what the account's own
  // plan does about calls.
  function callWhenAnswer(dd, calls) {
    const wait = fig(F.callAfterMinutes, "10"), total = fig(F.trialCalls, "5");
    const plan = (dd && ((dd.subscription && dd.subscription.plan) || (dd.account && dd.account.plan))) || "";
    const off = F.callsLive === "no" ? ` Calls are off on this server, so no phone rings until whoever runs ${F.appShort} for you switches its phone service on.` : "";
    const how = `The alert is texted to everyone on call first, within ${fig(F.textWithinSeconds, "60")} seconds of it opening; if nobody presses **I'm on it** or replies **1** within ${wait} minutes, ${F.appShort} phones the people on call one at a time, in the order you set, until one answers.`;
    let yours;
    if (dd && onTrialNow()) yours = calls && calls.mode === "none" ? `Your free trial's ${total} alert calls have been used, so for now it's texts only.` : `Your free trial includes ${total} alert calls${calls && calls.left != null ? ` (${calls.left} left)` : ""}.`;
    else if (dd && plan === "starter") yours = "Your Starter plan sends texts only: calls come with Growth.";
    else if (dd && calls && calls.mode === "plan") yours = "Your plan includes calls.";
    else yours = `Calls come with Growth and Enterprise; Starter sends texts only, and the free trial includes ${total} to try.`;
    const esc = escalationNow();
    const rung = esc && esc.calls ? (esc.rung || []).map(words).filter(Boolean) : [];
    const first = rung.length ? ` Right now the first call would go to **${rung[0]}**.` : "";
    return `**After ${wait} minutes with no answer.** ${how}\n\n${yours}${first}${off}${ownPage && signedIn() ? "" : " [Compare plans](/pricing)"}`;
  }
  // Calls or texts, named (3.53.0), from the account's own plan where it has one.
  function callsWhich(typed, dd, calls) {
    const wait = fig(F.callAfterMinutes, "10");
    const total = fig(F.trialCalls, "5");
    const plan = (dd && ((dd.subscription && dd.subscription.plan) || (dd.account && dd.account.plan))) || "";
    const off = F.callsLive === "no" ? ` Calls are off on this server, so no phone rings until whoever runs ${F.appShort} for you switches its phone service on.` : "";
    const order = `Everyone on call is texted at once; if nobody answers within ${wait} minutes, ${F.appShort} phones them one at a time, in the order you set, until one presses 1.`;
    if (/\b(?:owner|whole team|everyone|everybody|all of us|the team|just me|only me|one person)\b/i.test(typed)) {
      return `**The people on call: the text goes to all of them at once, and the calls go one at a time.** ${order} Who is on call is under **On call now** on the ${onConsole ? "" : "console's "}**Team** tab; anyone in no rotation always is.${off}`;
    }
    if (dd && plan === "starter") return `**Texts only on your Starter plan.** Everyone on call is texted; Growth adds a phone call when nobody answers within ${wait} minutes. Moving is on the **Money** tab.`;
    if (dd && onTrialNow()) {
      const left = calls && calls.mode === "trial" && calls.left != null ? Number(calls.left) : null;
      if (calls && calls.mode === "none") return `**Texts now: your free trial's ${total} alert calls have been used.** Alerts are texts until you move to a plan with calls (Growth or Enterprise).${off}`;
      return `**Both on the free trial, while its ${total} alert calls last${left !== null ? ` (${left} left)` : ""}: a text first, then a phone call.** ${order} After the trial, calls come with Growth and Enterprise; Starter sends texts only.${off}`;
    }
    if (dd && calls && calls.mode === "plan") return `**Both: a text first, then a phone call.** ${order}${off}`;
    return `**A text first, then a phone call on plans with calls.** ${order} Calls come with Growth and Enterprise; Starter sends texts only, and the free trial has ${total} calls to try.${off}${ownPage && signedIn() ? "" : " [Compare plans](/pricing)"}`;
  }
  const TRIAL = (ctx) => {
    const typed = said(ctx);
    let what = `The free trial lasts ${fig(F.trialDays, "14")} days for up to ${fig(F.trialUnits, "5")} sensors, needs no card, and includes ${fig(F.trialCalls, "5")} alert calls.`;
    // 3.53.0: "does the trial include calls": the calls first.
    if (/\b(?:calls?|phone calls?|phoning|ring)\b/i.test(typed) && !/\bleft\b|\bremain\w*\b|\bused\b/i.test(typed)) {
      const yn = yesNoAsked(typed) && !/\bonly\b|\bjust\b/i.test(typed) ? "Yes: t" : "T";
      return `**${yn}he free trial includes ${fig(F.trialCalls, "5")} alert calls**, so you can hear one: if nobody answers the alert text within ${fig(F.callAfterMinutes, "10")} minutes, ${F.appShort} phones the people on call. It lasts ${fig(F.trialDays, "14")} days for up to ${fig(F.trialUnits, "5")} sensors and needs no card. After it, calls come with Growth and Enterprise; Starter sends texts only.`;
    }
    // 3.51.0: "how long is it?" and "do you have one?" answered first.
    if (/\bhow long\b|\bhow many (?:days|hours|weeks)\b|\blength\b|\b\d+ days?\b|\bweeks?\b|\bdays? or\b/i.test(typed) || (yesNoAsked(typed) && /\b(?:have|offer|is there|do|does)\b[^?]*\btrial\b/i.test(typed))) {
      const lead = `**${yesNoAsked(typed) && !/\bhow\b/i.test(typed) ? "Yes: the" : "The"} free trial lasts ${fig(F.trialDays, "14")} days.**`;
      what = `${lead} It takes up to ${fig(F.trialUnits, "5")} sensors, needs no card, and includes ${fig(F.trialCalls, "5")} alert calls.`;
      if (ownPage && signedIn()) return onTrialNow() ? `${what} You're on it now: nothing moves you to a paid plan by itself.` : `${what} You're past it: your plan is on the console's **Money** tab.`;
      return `${what} Nothing moves you to a paid plan by itself: you choose one when you are ready. [Start a free trial](/signup)`;
    }
    if (ownPage && signedIn()) {
      return onTrialNow() ? `You're on it now. ${what} Nothing moves you to a paid plan by itself: choose one on the console's **Money** tab when you are ready.`
        : `You're past the free trial: your plan is on the console's **Money** tab. ${what}`;
    }
    return `${what} Nothing moves you to a paid plan by itself: you choose one when you are ready. [Start a free trial](/signup)`;
  };
  // Signed in on /today, the console is a link to open, never "Sign in"
  // (3.28.0): that was offered to somebody already signed in.
  const LOG = (ctx) => (ctx && siteLog31(said(ctx)) ? LOG_SITE(ctx) : LOG_ALL(ctx));
  // 3.54.0: the log is the whole business's (inspector.build_log takes
  // dates, not a location), its units grouped by location.
  function LOG_SITE(ctx) {
    const dd = own();
    const place = dd ? placesIn(said(ctx), dd)[0] : null;
    const name = place ? shortPlace(place) : "";
    return [`**The log has no filter for one location: it covers every unit on the account for the dates you pick, with each unit's location beside its name.**${name ? ` ${name}'s units are listed together in it, so print or hand over just those pages.` : " Each location's units are listed together, so you can print or hand over just one location's pages."}`,
      `Open **Log for an inspector** on the console's **Proof** tab (on a small account, under **More**), pick the dates, and print it or save it as a PDF.${(onConsole || onToday) && signedIn() ? ` [Open the log for the last 7 days](${LOG_HERE})` : " [Sign in](/console)"}`].join("\n\n");
  }
  const LOG_ALL = (ctx) => `${/\bwho\b[^?]*\b(?:fix\w*|clos\w*|answer\w*|dealt|deal|handled|did)\b|\b(?:show|say|include|list|record)s?\b[^?]*\b(?:who|food|what was done|action)\b/i.test(said(ctx))
    ? "**Yes: for every time a unit went out of range, the log names who answered it, who closed it and the note they wrote, the corrective action and who took it, and what was done with the food and who said so.** "
    : /\bwhere\b/i.test(said(ctx)) ? "**It's on the console's Proof tab: Log for an inspector.** " : ""}In the console, open **Log for an inspector** on the **Proof** tab (on a small account, under **More**). Pick the dates, and print it or save it as a PDF. For each unit it has every hour's lowest and highest reading and whether any was out of range, then each time it went out of range in full: how warm, who answered and how fast, who closed it and why, and what happened to the food.${
    (onConsole || onToday) && signedIn() ? ` [Open the log for the last 7 days](${LOG_HERE})` : " [Sign in](/console)"}`;

  // "It's fixed now" (3.28.0): Pilot does not close an alert for anybody.
  // It points at the real **It's fixed** button on the alert, which checks
  // the fridge is back in range and asks what happened to the food.
  function fixedAnswer(ctx) {
    const dd = overview();
    // 3.54.0: "what do i press once i've sorted it", anywhere: the button.
    const how = `**Press It's fixed on the alert**, at the top of the console or of the Simple view (Today). If the unit is back in range the alert closes, and you are asked one thing: was the food kept or thrown away. If it is still out of range it stays open, and closes by itself once it is cold.`;
    if (!dd) return ctx && fixedButton31(said(ctx)) ? how : NOT_LOADED;
    const live = liveAlerts(dd);
    if (!live.length) return ctx && fixedButton31(said(ctx)) ? `${how}\n\nNo alert is open right now, so there is nothing to mark fixed.` : "No alert is open right now, so there is nothing to mark fixed.";
    const units = Array.isArray(dd.sensors) ? dd.sensors : [];
    const i = live[0];
    const u = units.find((x) => x.sensor_id === i.sensor_id) || { sensor_id: i.sensor_id };
    const name = i.site_wide ? "the site-wide alert" : `**${unitName(u)}**`;
    const where = onToday ? "on the alert at the top of the page" : "at the top of the page, or on the alert under **Alerts**";
    const more = live.length > 1 ? ` There ${live.length === 2 ? "is 1 more alert" : `are ${live.length - 1} more alerts`}, each with its own button.` : "";
    return `Press **It's fixed** on ${name}, ${where}.${more}\n\nIf it is back in range it closes, and you are asked one thing: was the food kept or thrown away. If it is still out of range, it stays open and closes by itself once it is cold, so nobody is woken for a fridge that is fine.`;
  }
  // The units a question names by their own words ("bakery", "walk-in",
  // "bar"), never by "fridge" or "freezer" alone.
  const unitsNamed = (text, units) => {
    const asked = wordsIn(text);
    return asked.length ? units.filter((u) => wordsIn(u.location_name || "").some((w) => !GENERIC.has(w) && w !== "food" && asked.includes(w))) : [];
  };
  // "The bakery fridge alarm, what should I do?", "the walk-in is beeping"
  // (3.41.0): the alert on the unit named, if one is open; else what that
  // unit reads and what to do. "Bakery" was the sales pitch for bakeries.
  // Kryozyn texts; a beep in the kitchen is the unit's own alarm.
  const ALARM_RE = /\balarm(?:s|ing|ed)?\b|\balert(?:s|ing|ed)?\b|\bbeep(?:s|ing|ed)?\b|\bbuzz(?:es|ing|ed)?\b|\bgo(?:ing|es)? off\b|\bwent off\b|\bsiren\b|\bsounding\b/i;
  const WARM_WORDS = /\bwarm(?:ing|er)?\b|\bhot\b|\bheating up\b/i;
  const BEEP_RE = /\bbeep|\bbuzz|\bgo(?:ing|es)? off\b|\bwent off\b|\bsiren\b|\bsounding\b/i;
  function alarmAnswer(ctx) {
    if (!(ownPage && signedIn())) return ownPage ? NOT_LOADED : WARM();
    const dd = overview();
    if (!dd) return NOT_LOADED;
    const typed = ctx && typeof ctx.label === "string" ? ctx.label : "";
    const units = Array.isArray(dd.sensors) ? dd.sensors : [];
    // 3.43.0: within the place named, and a name nobody has, said so.
    const scope = scopeOf(typed, dd);
    if (scope.unknown || scope.ambiguous.length) return notHere(scope, dd);
    const named = scope.units;
    const live = liveAlerts(dd);
    const near = named.length ? named : scope.places.length ? scope.here : null;
    const mine = live.filter((i) => !i.site_wide && near && near.some((u) => u.sensor_id === i.sensor_id));
    if (mine.length) return explainAlert(mine[0], dd, live.length - 1);
    if (!near && live.length) return explainAlert(live[0], dd, live.length - 1);
    // An alert that is over (3.46.0): "how long did it take us to respond
    // to the bakery alert" got "No alert is open... check the door". With
    // no word for now in the question ("now", "still", "currently", "is
    // it"), the unit's alert of the last 7 days answers it.
    if (near && !PRESENT_CUE.test(typed) && recentAlerts(dd, near).length) { lastTopic = "pastalert"; return pastAlertAnswer(ctx); }
    const lines = [];
    if (named.length === 1) {
      const u = named[0];
      const s = stateOf(u);
      const now = degrees(u.last_temperature_display, u, dd);
      const limit = limitDegrees(u.danger_above_display, u, dd);
      lines.push(s.state in URGENCY
        ? `No alert is open on **${unitName(u)}** yet. ${words(s.line) || s.word}`
        : `No alert is open on **${unitName(u)}**: it reads ${now}${limit ? `, under its ${limit} limit` : ""}.`);
    } else if (named.length) {
      const out = named.filter((u) => stateOf(u).state in URGENCY);
      lines.push(`No alert is open on any of the ${named.length} that fit: ${out.length
        ? `${out.map((u) => unitLine(u, dd)).join("; ")}.` : "all are within their limits."}`);
    } else if (scope.places.length) {
      const out = scope.here.filter((u) => stateOf(u).state in URGENCY);
      lines.push(`No alert is open at **${placeWord(scope)}**${out.length ? `: ${out.map((u) => unitLine(u, dd)).join("; ")}.` : ", and every unit there is within its limits."}`);
    } else {
      lines.push("No alert is open right now, and every unit is within its limits.");
    }
    if (BEEP_RE.test(typed)) lines.push(`A beep in the kitchen is the unit's own alarm, not ${F.appShort}'s: ${F.appShort} texts and phones, it doesn't beep.`);
    const wait = named.length === 1 && Number(named[0].alert_after_minutes) ? `${named[0].alert_after_minutes} minutes` : "its wait";
    lines.push(`Check the door is shut and sealing and the unit is running, and check it with a thermometer. If it stays over its limit past ${wait}, everyone on call is texted and the alert shows at the top of the page with **I'm on it**.`);
    const other = live.filter((i) => !i.site_wide)[0];
    if (other) {
      const u = units.find((x) => x.sensor_id === other.sensor_id) || { sensor_id: other.sensor_id };
      // Within a place named, never another place's unit by name (3.46.0).
      lines.push(scope.places.length ? "Another alert is open, elsewhere: ask **What does this alert mean?**" : `The alert open now is on **${unitName(u)}**: ask **What does this alert mean?**`);
    }
    return lines.join("\n\n");
  }
  const WARM = () => `When a fridge stays out of range past its wait, everyone on call is texted within ${fig(F.textWithinSeconds, "60")} seconds with which unit, the reading and what to check first. Reply 1, or press **I'm on it**, to say you have it; on plans with calls, nobody answering means a phone call after ${fig(F.callAfterMinutes, "10")} minutes.\n\nCheck the door is shut and the unit is running, and move the food if it stays warm. Once it's sorted, press **It's fixed**: it closes when it is back in range.`;
  const STEPS = () => [
    "1. Buy one sensor for each fridge or freezer that can send to a web address, or whose maker's cloud has an API.",
    "2. Put it inside, away from the door, and connect it to your Wi-Fi as its maker says.",
    "3. In the console, **Add a fridge or freezer**: say where it is, and copy the sensor key it shows once.",
    "4. **Connect your sensor** shows your brand's few steps with that key filled in, and ticks when the first reading lands.",
    "5. Add the people who get alerts, and send a test alert.",
    "",
    "The guide for each brand is on this page, or [start a free trial](/signup) to get a key.",
  ].join("\n");
  // The pricing page's "Which plan for a café?" (3.28.0), from the figures.
  // 3.51.0: "which plan has phone calls?" (domain.PLAN_TIERS: voice
  // escalation on Growth and Enterprise only).
  const planCalls = (ctx) => (/\b(?:which|what) plans?\b[^?]*\b(?:calls?|phon\w*|rings?)\b|\b(?:calls?|phon\w*)\b[^?]*\bwhich plans?\b/i.test(said(ctx))
    ? `**Growth and Enterprise include phone calls; Starter sends texts only.** On Growth, $${fig(F.restaurantPrice, "149")} a month a location, an alert nobody answers within ${fig(F.callAfterMinutes, "10")} minutes is a phone call to the people on call, one at a time, until one presses 1. The free trial includes ${fig(F.trialCalls, "5")} calls so you can hear one.${signedIn() ? "" : " [Compare plans](/pricing)"}` : "");
  const PLAN = (ctx) => planPairAnswer32(ctx) || planExtra32(ctx) || (ownStarter32(said(ctx)) ? ownStarterAnswer32(ctx) : "") || planCalls(ctx) || planCap(ctx) || planFor(ctx) || [
    `**One café or shop with up to ${fig(F.starterUnits, "3")} fridges or freezers: Starter, $${fig(F.fromPrice, "59")} a month.** Text alerts to everyone on call, the inspector's log and insurance packs.`,
    `More fridges than that, phone calls when a text goes unanswered, or the forecast: Growth, $${fig(F.restaurantPrice, "149")} a month a location for a restaurant, up to ${fig(F.unitsPerLocation, "10")} units there.`,
    ownPage && signedIn() ? withTrial("", "[Work out your price](/pricing#calc-title)")
      : `Either way, start with the free ${fig(F.trialDays, "14")}-day trial, no card. [Work out your price](/pricing#calc-title)`,
  ].join("\n\n");
  // "Which plan for a small bakery with 4 fridges?" (3.50.0): Starter up
  // to its few units in one place, else Growth (pricing.quote_monthly).
  function planFor(ctx) {
    const c = countsIn(said(ctx));
    if (!c || c.units === null || c.pharmacy) return "";
    const places = Math.max(1, c.places || 1);
    const cap = Number(fig(F.starterUnits, "3"));
    const units = c.units;
    const what = `${units} ${units === 1 ? "fridge or freezer" : "fridges or freezers"}${places > 1 ? ` across ${places} locations` : ""}`;
    if (places === 1 && units <= cap) {
      return [`**With ${what}: Starter, $${fig(F.fromPrice, "59")} a month.** It covers one café or shop with up to ${cap}: text alerts to everyone on call, the inspector's log and insurance packs.`,
        `Growth ($${fig(F.restaurantPrice, "149")} a month a location) adds a phone call when a text goes unanswered, and room for more.`,
        withTrial("", "[Work out your price](/pricing#calc-title)")].join("\n\n");
    }
    const each = places > 1 ? Math.ceil(units / places) : units;
    const allowance = Number(fig(F.unitsPerLocation, "10"));
    const over = Math.max(0, each - allowance);
    const total = Number(fig(F.restaurantPrice, "149")) * places + over * Number(fig(F.extraUnit, "15")) * places;
    const sCap = capFor(units);
    if (sCap.plan === "beyond") return beyondAnswer(`With ${what}`, sCap);
    if (sCap.plan === "enterprise") {
      return [`**With ${what}: Enterprise, $${total.toLocaleString("en-US")} a month at the rate card.** ${capLine(sCap)}`,
        withTrial("Sensors are bought separately.", "[Work out your price](/pricing#calc-title)")].join("\n\n");
    }
    return [`**With ${what}: Growth, $${total.toLocaleString("en-US")} a month${places > 1 ? ` ($${fig(F.restaurantPrice, "149")} a location)` : ""}.** ${places > 1 ? "Starter covers one location only" : `Starter stops at ${cap} units`}, so ${places > 1 ? "more than one" : units} ${places > 1 ? "is" : "is past it"}. Growth covers up to ${allowance} fridges and freezers a location${over ? `; the ${over} past that are $${fig(F.extraUnit, "15")} a month each` : ""}, with a phone call when a text goes unanswered.`,
      withTrial("Sensors are bought separately.", "[Work out your price](/pricing#calc-title)")].join("\n\n");
  }
  const DEMO_WHAT = "A pretend kitchen with four sensors. In about a minute the walk-in starts to warm up, and you see exactly what would happen: the wait, the text, the phone call if nobody answers, and the record once it's fixed. No texts or calls are sent, and nothing is saved.";
  const SIGN_IN = "Use the email and password you signed up with, on [the console](/console). On a phone you can add it to your home screen. No account yet? [Start a free trial](/signup).";

  // "How do I make the insurance pack?" (3.35.0): straight to the pack for
  // the food thrown away in the last day, where there is one; else where
  // the button is, and a sample with pretend data for a visitor.
  const PACK_HREF = (id) => `${onConsole ? window.location.pathname + (window.location.search || "") : "/console?view=full"}#packet=${encodeURIComponent(id)}`;
  const PACK_LINE = (i) => `[Make the insurance pack](${PACK_HREF(i.incident_id)}): the readings, who was told and when, and what happened to the food, ready to print or save as a PDF for your insurer.`;
  function lossNow() {
    const dd = overview();
    return dd && dd.recent_loss && dd.recent_loss.incident_id ? dd.recent_loss : null;
  }
  function packAnswer() {
    const loss = (onConsole || onToday) && signedIn() ? lossNow() : null;
    if (loss) {
      return `For the food thrown away from **${words(loss.unit)}**: ${PACK_LINE(loss)}${loss.note ? "" : "\n\nAdd a line saying what went in the bin first, if you can: it makes the pack complete."}`;
    }
    const where = "In the console, open **Insurance packs** on the **Proof** tab (on a small account, under **More**), and press **Insurance pack** beside the alert. Or press **Make the insurance pack** on the alert itself after you say the food was thrown away.";
    const what = "It holds the readings around the alert, who was texted and when, who answered, and what happened to the food, and it prints or saves as a PDF.";
    if ((onConsole || onToday) && signedIn()) return `${where} ${what}\n\n[What a pack looks like](/sample-insurance-pack)`;
    // "What does my insurer get?" (3.36.0): the sample first.
    return `Your insurer gets an **insurance pack**: the readings around the alert, who was texted and when, who answered, and what happened to the food, ready to print or save as a PDF. [See a sample pack](/sample-insurance-pack), made with pretend data.\n\nEvery plan has it: after a loss it is one button in the console. [Start a free trial](/signup)`;
  }
  // "How do I sign up?" (3.35.0).
  const SIGNUP = (ctx) => (tradeSignup32(said(ctx)) ? tradeAnswer32(ctx) : signedIn() ? "You are already signed in. To add someone who can sign in too, use **People who can sign in** on the console's **Team** tab."
    : `Press [Start a free trial](/signup): your business name, your name, your email, the mobile number alerts should reach, and a password. It takes about a minute, needs no card, and the trial lasts ${fig(F.trialDays, "14")} days for up to ${fig(F.trialUnits, "5")} sensors. Then add your first fridge or freezer.`);

  // ---------------------------------------------------------------- 3.36.0
  //
  // "Is it hard to set up?", for anybody.
  const EASY = () => [
    "Not hard, and no coding. No electrician either: the sensors are wireless, most run on batteries, and nothing is wired into the fridge. For each fridge or freezer:",
    "1. Buy a wireless sensor that sends its readings to a web address, or one whose maker's cloud we read (Monnit, SensorPush).",
    "2. Put it inside, away from the door, and connect it to your Wi-Fi as its maker says.",
    `3. ${ownPage && signedIn() ? "" : "In the console, "}**Add a fridge or freezer**: the wizard shows your brand's few steps with your key filled in, and ticks when the first reading lands.`,
    "",
    ownPage && signedIn() ? `[Connect your sensor](${CONNECT})` : "[Step-by-step guides](/help/sensors) · [Start a free trial](/signup)",
  ].join("\n");
  // "Does it work in Canada?": only what the product does. Readings in
  // Celsius (the console's °F/°C button, everything follows), a limit of
  // the business's own, texts to a number with its country code (in plain
  // words since 3.37.0: no text provider's name for a visitor), prices in
  // US dollars (docs/FEATURES.md, pricing).
  const CANADA = () => {
    const limit = Number(fig(F.fridgeLimit, "41"));
    const celsius = Math.round(((limit - 32) * 5) / 9);
    return [
      `Yes. ${F.appShort} can show every reading in Celsius: ${scaleScreen("celsius").line}`,
      `A fridge alarms over ${limit}°F (${celsius}°C) unless you set your own with **Change limit** on its card, for example 4°C.`,
      "Alert texts and calls reach any mobile number written with its country code: a Canadian number (+1) works the same as a US one.",
      `Prices are in US dollars, and sensors are bought separately. [See prices](/pricing)${ownPage && signedIn() ? "" : " · [Start a free trial](/signup)"}`,
    ].join("\n\n");
  };
  // When it was said: "4:44 AM" today, else the day too.
  // Since 3.37.0 the clock itself adds the day whenever it is not today.
  const saidAt = (iso) => clock(iso);
  // Signed in, "What was thrown away?": the business's own note, quoted,
  // from the loss in the last day or else the newest food thrown away.
  // 3.48.0: "what did that alert cost us" is the same note: the record has
  // what your team wrote down, and no price of its own for your stock.
  const COST_OF_ALERT = /\b(?:what|how much) (?:did|has|have) (?:that|the|this|our|last|yesterday(?:'|’)?s|the last) (?:[\w-]+ ){0,3}?(?:alert|alarm|incident|problem|loss|breakdown|failure)s? (?:cost|set us back)\b|\bcost (?:of|from) (?:that|the|this|our) (?:[\w-]+ ){0,3}?(?:alert|alarm|incident|loss|failure)\b|\b(?:alert|alarm|incident|failure) cost (?:us|me)\b/i;
  function thrownAnswer(ctx) {
    const dd = overview();
    if (!dd) return NOT_LOADED;
    const cost = COST_OF_ALERT.test(said(ctx));
    const costLead = cost ? `What an alert cost is what your team wrote down when the food was thrown away; ${F.appShort} doesn't price your stock itself.\n\n` : "";
    const units = Array.isArray(dd.sensors) ? dd.sensors : [];
    const loss = lossNow();
    let found = loss ? { id: loss.incident_id, unit: words(loss.unit), note: loss.note, at: loss.at } : null;
    if (!found) {
      const i = (dd.incidents || []).filter((x) => x && !x.site_wide && x.product_disposition === "discarded")
        .sort((a, b) => String(b.food_answered_at || b.opened_at).localeCompare(String(a.food_answered_at || a.opened_at)))[0];
      if (i) {
        found = { id: i.incident_id, unit: unitName(units.find((u) => u.sensor_id === i.sensor_id) || { sensor_id: i.sensor_id }),
          note: i.corrective_action, at: i.food_answered_at };
      }
    }
    if (!found) {
      return `${cost ? "No food has been recorded as thrown away, so the record shows nothing lost. " : "Nothing has been recorded as thrown away. "}When an alert closes you are asked **Food kept** or **Thrown away**, and after Thrown away a line saying what went goes in the record, for the insurance pack.`;
    }
    const when = saidAt(found.at);
    const pack = PACK_LINE({ incident_id: found.id });
    if (found.note) return `${costLead}Recorded for **${found.unit}**${when ? ` at ${when}` : ""}: \u201c${words(found.note)}\u201d\n\n${pack}`;
    return `${costLead}**${found.unit}**: thrown away${when ? ` at ${when}` : ""}, but nobody has written down what went yet. Add a line on the alert with **Add what was thrown away**: it makes the insurance pack complete.\n\n${pack}`;
  }
  // Signed in, "Why did nobody get a text?": what the alert's own delivery
  // record says (texts off, failed, or how many went), never a list of
  // people.
  function deliveryAnswer(ctx) {
    const dd = overview();
    if (!dd) {
      return ownPage && signedIn() ? NOT_LOADED
        : "Sign in to see what happened to an alert's texts: [sign in](/console). Each alert keeps a record of every text: who it went to, and whether it went through.";
    }
    // A person named ("why didn't Priya get a text"): whether that alert
    // was texted to them, from its own rows (3.46.0).
    const typed = ctx && typeof ctx.label === "string" ? ctx.label : "";
    const rowsOf = (x) => (Array.isArray(x.sms_fanout) ? x.sms_fanout.filter(Boolean) : []);
    const named = typed && (dd.incidents || []).some((x) => rowsOf(x).some((r) => wordsIn(typed).includes(stemWord(String(firstName(r.contact_name)).toLowerCase()))));
    if (named && !textsOffNow()) return whoToldAnswer(ctx);
    // Texts off on this server (3.46.0): that is why, whatever the alert.
    if (textsOffNow()) return TEXTS_OFF(ctx).replace(/^\*\*Texts are off on this server\*\*/, "**Because texts are off on this server**");
    const units = Array.isArray(dd.sensors) ? dd.sensors : [];
    const mine = (dd.incidents || []).filter((i) => i && !i.site_wide);
    const live = liveAlerts(dd).filter((i) => !i.site_wide);
    const i = live[0] || mine.slice().sort((a, b) => String(b.opened_at).localeCompare(String(a.opened_at)))[0];
    const check =`Check each number under **Who gets alerts**, then press **Send a test alert** to see one arrive. [Open Who gets alerts](${TEAM_LINK})`;
    if (!i) return `No alert has gone out yet, so nobody has been texted.\n\n${check}`;
    const name = unitName(units.find((u) => u.sensor_id === i.sensor_id) || { sensor_id: i.sensor_id });
    const at = clock(i.opened_at);
    const sent = Array.isArray(i.sms_fanout) && i.sms_fanout.length ? i.sms_fanout : (i.sms_delivery ? [i.sms_delivery] : []);
    const n = sent.length;
    const through = sent.filter((r) => r && r.delivered).length;
    const people = count(n, "person", "people");
    let said;
    if (i.texts_off) {
      said = `The alert for **${name}**${at ? ` at ${at}` : ""} was written but not delivered: texts are off on this server, so nobody was texted. It showed here all the same.`;
    } else if (!n) {
      said = `Nobody was on the list to text when **${name}** alerted${at ? ` at ${at}` : ""}.`;
    } else if (sent.every((r) => r && r.demo)) {
      // The demo's made-up receipts (3.39.0).
      said = `The alert for **${name}**${at ? ` at ${at}` : ""} was a pretend text to ${people} (demo): nothing is really sent from the demo.`;
    } else if (i.alert_texts_failed) {
      const again = i.next_sms_retry_at ? ` It is sent again at ${clock(i.next_sms_retry_at)}.` : "";
      said = `The alert text for **${name}**${at ? ` at ${at}` : ""} went to ${people} and failed: none went through.${again}`;
    } else if (through === n) {
      said = `The alert for **${name}**${at ? ` at ${at}` : ""} was texted to ${people}, and the phone network took ${n === 1 ? "it" : n === 2 ? "both" : "all of them"}. If a phone still shows nothing, its number may be wrong.`;
    } else {
      said = `The alert for **${name}**${at ? ` at ${at}` : ""} was texted to ${people}: ${through} went through and ${n - through} failed.`;
    }
    return `${said}\n\n${check}`;
  }
  // "How do I add my address to the pack?": the box in Insurance packs.
  const ADDRESS_LINK = `${onConsole ? window.location.pathname + (window.location.search || "") : "/console?view=full"}#site-address`;
  const ADDRESS = () => (ownPage && signedIn()
    ? `Open **Insurance packs** in the console (the **Proof** tab; on a small account, under **More**), type it in **Site address** and press **Save**. Every pack shows it from then on. On a pack that has none, **Site: not recorded** has **Add the site address**, which does the same.\n\n[Add the address](${ADDRESS_LINK})`
    : `Once you've signed up, **Insurance packs** in the console has a **Site address** box: saved once, every pack shows it. [See a sample pack](/sample-insurance-pack) · [Start a free trial](/signup)`);

  // ---------------------------------------------------------------- 3.38.0
  //
  // Who is on call, what the account pays, pausing for a closure and
  // changing a limit: from what the page already loaded for the person
  // (the console's On call now card, the overview), first names only.
  const firstName = (full) => words(String(full || "").split(/\s+/)[0]);
  const listed = (names) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`);
  function rotationsNow() {
    try {
      const b = bridge();
      if (b && typeof b.rotations === "function") {
        const r = b.rotations();
        return Array.isArray(r) ? r : null;
      }
    } catch (_) { /* the overview's names instead */ }
    return null;
  }
  // When a shift ends (3.39.0): "Fri Dec 4, 8:00 AM", in the rotation's
  // own time, from the card's "Fri 04 Dec 08:00 CST".
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  function shiftWords(local) {
    const m = /^([A-Z][a-z]{2}) (\d{1,2}) ([A-Z][a-z]{2}) (\d{1,2}):(\d{2})/.exec(String(local || "").trim());
    if (!m || !MONTHS.includes(m[3])) return words(local);
    const h = Number(m[4]);
    return `${m[1]} ${m[3]} ${Number(m[2])}, ${h % 12 || 12}:${m[5]} ${h < 12 ? "AM" : "PM"}`;
  }
  // Labelled with the rotation's own zone where it has one (3.44.0), as
  // the Team tab now says it: "Sat Dec 5, 8:00 AM Central".
  function zoneWord(zone) {
    if (!zone) return "";
    try {
      const part = new Intl.DateTimeFormat("en-US", { timeZone: zone, timeZoneName: "longGeneric" }).formatToParts(new Date())
        .find((x) => x.type === "timeZoneName");
      const place = part ? part.value.replace(/ Time$/, "") : "";
      return place && !/^GMT|^UTC/.test(place) ? place : String(zone).split("/").pop().replace(/_/g, " ");
    } catch (_) { return ""; }
  }
  const shiftEnd = (r) => {
    const end = shiftWords((r.schedule && r.schedule[0] && r.schedule[0].ends_local) || "");
    return end && r.timezone ? `${end} ${zoneWord(r.timezone)}`.trim() : end;
  };
  // "How do I change the rotation?", "can someone else cover nights":
  // where it is changed (the Team tab's On call now card: Change, the
  // order, the turn length, the hand-over time; quiet hours).
  const ROTA_HOW = () => `To change it: on the ${onConsole ? "" : "console's "}**Team** tab, under **On call now**, press **Change** on the rotation (or make one): who takes turns and in what order, the days per turn and the hand-over time, then **Save rotation**. There's no swap for one shift: change the order. **Quiet hours** there keep someone from being texted at night while somebody else would be.`;
  const ROTA_CHANGE = /\b(?:change|changing|swap|switch|edit|move|reorder|set|setting|cover\w*|take over|someone else|somebody else|instead|how (?:do|can) (?:i|we))\b/i;
  function oncallAnswer(ctx) {
    if (!(ownPage && signedIn())) {
      return `Once you've signed up, everyone under **Who gets alerts** is on call, or set a rotation on the **Team** tab (**On call now**): people take turns by the day or the week, handing over at a time you choose, and the card shows who is on now and who is next. [Start a free trial](/signup)`;
    }
    const change = ROTA_CHANGE.test(said(ctx));
    const dd = overview();
    if (!dd) return NOT_LOADED;
    const rotations = rotationsNow();
    const lines = [];
    if (rotations && rotations.length) {
      const sites = Array.isArray(dd.sites) ? dd.sites : [];
      rotations.forEach((r) => {
        const place = !r.scope || r.scope === "estate" ? ""
          : ` at ${words((sites.find((x) => x.site_id === r.scope) || {}).name || "one location")}`;
        const now = r.on_shift_now ? firstName(r.on_shift_now.full_name) : "";
        const next = r.schedule && r.schedule[1] ? firstName(r.schedule[1].full_name) : "";
        const until = shiftEnd(r);
        lines.push(now ? `On call${place} now: **${now}**${until ? ` until ${until}` : ""}${next ? `, then **${next}**` : ""}.`
          : `Nobody in the rotation${place} is on call right now.`);
      });
    }
    const names = Array.isArray(dd.texted_first_names) ? dd.texted_first_names.map(words).filter(Boolean) : [];
    if (names.length) lines.push(`An alert text goes to **${listed(names)}** right now.`);
    if (!lines.length) return `Nobody is on the list yet, so nobody would be texted. Add people under **Who gets alerts** on the **Team** tab. [Add someone](${TEAM_LINK})`;
    if (!rotations && !change) lines.push("The week's turns are on the **Team** tab, under **On call now**.");
    if (change) lines.push(ROTA_HOW());
    return `${lines.join("\n\n")}\n\n[Open On call now](${TEAM_LINK})`;
  }
  // "How much am I paying?": the plan and the month from the overview.
  const usd = (v) => `$${Number(v || 0).toLocaleString("en-US", { minimumFractionDigits: Number(v) % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
  // "What did I pay last month?", "show me my last invoice", "When is my
  // next bill?" (3.41.0): from the bills the console already loaded
  // (KryozynConsole.bills: the Bills card's invoices and the contract's
  // next bill), never the price list. /today loads no bills: it says where
  // they are, with the plan's monthly price.
  const BILLS_HERE = `${onConsole ? window.location.pathname + (window.location.search || "") : "/console?view=full"}#bills`;
  const INVOICE_HERE = (id) => `${onConsole ? window.location.pathname + (window.location.search || "") : "/console?view=full"}#invoice=${encodeURIComponent(id)}`;
  function billsNow() {
    try {
      const b = bridge();
      if (b && typeof b.bills === "function") return b.bills() || null;
    } catch (_) { /* where the bills are, instead */ }
    return null;
  }
  const PAST_BILL = /\bwhat did (?:i|we) pay\b|\b(?:last|latest|previous|recent|most recent|newest) (?:bill|invoice|payment|charge|receipt)s?\b|\binvoices?\b|\breceipts?\b|\bpaid\b|\blast month\b/i;
  const NEXT_BILL = /\bnext (?:bill|invoice|payment|charge)\b|\bwhen (?:is|will|do|does|am|are)\b[^?]*\b(?:bill|invoice|billed|charged|pay|payment)\b|\bbilling date\b/i;
  const dayWords = (iso) => (W() && typeof W().date === "function" ? W().date(iso) : String(iso || "").slice(0, 10));
  function billAnswer(ctx) {
    const dd = overview();
    if (!dd) return NOT_LOADED;
    const typed = ctx && typeof ctx.label === "string" ? ctx.label : "";
    const sub = dd.subscription || {};
    const acct = dd.account || {};
    const money = onConsole ? "the **Money** tab" : "the console's **Money** tab";
    if (acct.paused) return `${words(acct.paused.words) || "Your account is paused."} Pausing or coming back early is on ${money}, under **Pause or cancel**.`;
    // 3.54.0: "what's my bill per year": a year paid monthly, and paid up front.
    if (/\b(?:per|a|each|every) year\b|\byearly\b|\bannual\w*|\bper annum\b/i.test(typed) && !acct.on_trial && sub.plan !== "trial" && Number(sub.monthly_total_usd) > 0) {
      const year = Number(sub.annual_total_usd) || round2(Number(sub.monthly_total_usd) * 12);
      const upfront = Number(sub.yearly_total_usd) || round2(Number(sub.monthly_total_usd) * Number(fig(F.yearlyCharged, "10")));
      return `**${usd(year)} a year paid monthly (${usd(sub.monthly_total_usd)} a month), or ${usd(upfront)} paid up front for the year**: ${fig(F.yearlyCovered, "12")} months for the price of ${fig(F.yearlyCharged, "10")}, ${usd(round2(year - upfront))} less. Switching to yearly is at renewal, on ${money}.`;
    }
    if (acct.on_trial || sub.plan === "trial") {
      const after = sub.after_trial;
      return `You're on the free trial: nothing is billed${PAST_BILL.test(typed) ? ", so there are no bills yet" : ""}.${after ? (Number(sub.units_total) > 0 ? ` Your ${count(sub.units_total, "unit")} would be **${words(after.plan_name)}, ${usd(after.monthly_total_usd)} a month** after it.` : ` With no units yet, the plan after it would start at **${words(after.plan_name)}, ${usd(after.monthly_total_usd)} a month**.`)
        : sub.monthly_total_usd ? ` Carrying on with what you have would be **${usd(sub.monthly_total_usd)} a month**.` : ""} Nothing moves you to a paid plan by itself. Plans are on ${money}.`;
    }
    const what = (Array.isArray(sub.line_items) ? sub.line_items : []).map((l) => words(l.description)).filter(Boolean).join("; ");
    const plan = `You're on **${words(sub.plan_name) || "your plan"}: ${usd(sub.monthly_total_usd)} a month**${what ? `, for ${what}` : ""}.`;
    const bills = billsNow();
    // 3.51.0: "when does my plan renew": it carries on until cancelled,
    // and the next bill's date (contracts.next_billing_at) says when.
    if (/\brenew\w*|\brenewal\b/i.test(typed)) {
      const next = bills && bills.contract && bills.contract.next_billing_at;
      return `**${next ? `Your plan renews with your next bill, on ${dayWords(next)}` : "Your plan carries on until it is cancelled; the next bill's date is on " + money + ", under **Bills**"}**${next ? `: about ${usd(sub.monthly_total_usd)}${what ? `, for ${what}` : ""}, at the units you have today. It carries on until it is cancelled` : ""}. Your agreement's dates are under **Your agreement** on ${money}. [Open your bills](${BILLS_HERE})`;
    }
    if (NEXT_BILL.test(typed)) {
      const next = bills && bills.contract && bills.contract.next_billing_at;
      if (next) return `**Your next bill is on ${dayWords(next)}**: about ${usd(sub.monthly_total_usd)}${what ? `, for ${what}` : ""}, at the units you have today. [Open your bills](${BILLS_HERE})`;
      return `${plan} The date of the next bill is on ${money}, under **Bills**. [Open your bills](${BILLS_HERE})`;
    }
    if (PAST_BILL.test(typed)) {
      if (!bills || !bills.ledger) return `Your bills are on ${money}, under **Bills**: each one, what it covers and whether it is paid. ${plan} [Open your bills](${BILLS_HERE})`;
      const all = (Array.isArray(bills.ledger.invoices) ? bills.ledger.invoices : []).filter((inv) => inv && inv.state !== "void")
        .sort((a, b) => String(b.issued_at).localeCompare(String(a.issued_at)));
      if (!all.length) return `No bills yet. ${plan} [Open your bills](${BILLS_HERE})`;
      const lines = [];
      if (/\blast month\b/i.test(typed)) {
        const now = new Date();
        const want = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const inMonth = all.filter((inv) => { const t = new Date(Date.parse(inv.issued_at)); return t.getFullYear() === want.getFullYear() && t.getMonth() === want.getMonth(); });
        const month = want.toLocaleDateString("en-US", { month: "long" });
        lines.push(inMonth.length ? `In ${month} you were billed ${usd(inMonth.reduce((n, inv) => n + Number(inv.total_usd || 0), 0))}.`
          : `Nothing was billed in ${month}.`);
      }
      const inv = all[0];
      const state = inv.state === "paid" ? `paid ${dayWords(inv.paid_at)}`
        : inv.overdue ? `${count(inv.days_overdue, "day")} overdue` : `due ${dayWords(inv.due_at)}`;
      const covers = (Array.isArray(inv.lines) ? inv.lines : []).map((l) => words(l.description)).filter(Boolean).join("; ");
      lines.push(`Your last bill: **${usd(inv.total_usd)} on ${dayWords(inv.issued_at)}**, ${state}${covers ? `, for ${covers}` : ""}.${all.length === 1 ? " It's your first bill." : ""}`);
      return `${lines.join(" ")} [Open the bill](${INVOICE_HERE(inv.invoice_id)})`;
    }
    const late = acct.collections && Number(acct.collections.overdue_usd) > 0 ? ` ${usd(acct.collections.overdue_usd)} is overdue.` : " Nothing is overdue.";
    return `${plan}${late} Invoices, the plan and **Pause or cancel** are on ${money}.`;
  }
  // "Closed for Christmas: can I pause alerts?": the real pause, honestly.
  function pauseAnswer(ctx) {
    const dd = ownPage && signedIn() ? overview() : null;
    const paused = dd && dd.account && dd.account.paused;
    if (paused) return `${words(paused.words) || "Alerts are paused."} An owner can come back early on the **Money** tab, under **Pause or cancel**.`;
    // 3.49.0: closed for weeks or months is what the pause is for: "can I
    // pause for the off season" got "There's no pause for a few days".
    const typed = said(ctx);
    const weeks = (/\b(\d+|two|three|four|five|six|seven|eight)\s+weeks?\b/i.exec(typed) || [])[1];
    const longClose = /\bmonths?\b|\bseason\w*|\bwinter\b|\bsummer\b|\bjanuary\b|\bfebruary\b|\brefit\b|\brenovat\w*|\blong holiday\b|\bpause (?:the|my|our) account\b|\bhow do i pause\b/i.test(typed) || Boolean(weeks);
    if (longClose) {
      const months = (/\b(1|2|3|one|two|three)\s+months?\b/i.exec(typed) || [])[1];
      const pick = months ? ` Pick **${months} month${/^(?:1|one)$/i.test(months) ? "" : "s"}**.` : weeks ? " Pick the length that covers it; an owner can come back early." : "";
      return [
        `**Yes: the account pause, for 1, 2 or 3 months.** No bill and no alerts until the date you pick, readings still kept, and everything starts again on its own on that date.${pick} An owner sets it on the ${onConsole ? "" : "console's "}**Money** tab, under **Pause or cancel**, and can come back early there.`,
        "If any fridge still holds stock while you're closed, leave alerts on for it: a pause stops every alert on the account.",
      ].join("\n\n");
    }
    return [
      "There's no pause for a few days. The shortest is the account pause, 1, 2 or 3 months: no bill and no alerts until the date you pick, readings still kept, and everything starts again on its own on that date. An owner sets it on the console's **Money** tab, under **Pause or cancel**.",
      "Closed for a few days? Leave alerts on: stock left in a fridge still needs watching. One person away can be muted with **Mute** beside their name under **Who gets alerts**, and unmuted when they're back.",
    ].join("\n\n");
  }
  // "Change the bar fridge limit to 38": the real Change limit button.
  function limitAnswer(ctx) {
    const typed = ctx && typeof ctx.label === "string" ? ctx.label : "";
    const to = (/\b(?:to|at)\s+(-?\d{1,3}(?:\.\d)?)\b/i.exec(typed) || [])[1];
    const dd = ownPage && signedIn() ? overview() : null;
    const units = dd && Array.isArray(dd.sensors) ? dd.sensors : [];
    // 3.43.0: the units named, within the place named; a name nobody here
    // has is said so, never another unit's limit.
    const scope = dd ? scopeOf(typed, dd) : null;
    if (scope && (scope.unknown || scope.ambiguous.length)) {
      return `${notHere(scope, dd).replace(/ Ask \*\*Which fridges need me\?\*\* for all of them\.$/, "")} Press **Change limit** on the unit's card${onConsole ? "" : " in the console"} (the **Fridges** tab) to change its limit.`;
    }
    const named = scope ? (scope.units.length ? scope.units : scope.places.length ? scope.here : []) : [];
    const multi = new Set(units.map((u) => u.site_name).filter(Boolean)).size > 1;
    // Every unit that fits, each with its limit as it is set (3.41.0):
    // "(now over 10°F)" read as if the freezers were warm, and the fifth
    // walk-in was left out.
    const which = named.map((u) => {
      const limit = limitDegrees(u.danger_above_display, u, dd);
      return `**${unitName(u).split("/").pop().trim()}**${multi && u.site_name ? ` at ${words(u.site_name)}` : ""}${limit ? ` (limit ${limit})` : ""}`;
    });
    const how = `Press **Change limit** on its card${onConsole ? "" : " in the console"} (the **Fridges** tab), type ${to || "the new limit"} under **Text us if it goes over**, and press **Save**.`;
    // "Set the walk-in to 38" (3.46.0): the thermostat is the unit's own.
    const thermostat = /\b(?:set|put|turn|bring|keep)\b/i.test(typed) && !/\blimits?\b|\bthresholds?\b|\balarm\w*|\balert\w*|\bgo(?:es)? off\b|\btrigger\w*/i.test(typed)
      ? `${F.appShort} can't change a unit's own temperature: it only reads, and the thermostat is set on the unit itself. To be alerted ${to ? `above ${to}°` : "at a different temperature"} instead, change its limit.\n\n` : "";
    if (which.length) {
      const who = "An owner or operator can change it; Pilot doesn't change limits for you.";
      return thermostat + (which.length === 1 ? `For ${which[0]}: ${how} ${who}`
        : `${how} ${who}\n\nThe ${which.length} that fit:\n${which.map((w) => `- ${w}`).join("\n")}`);
    }
    return `${thermostat}Every fridge and freezer has its own limit. ${how} A fridge starts at ${fig(F.fridgeLimit, "41")}°F and a freezer at ${fig(F.freezerLimit, "10")}°F.${ownPage && signedIn() ? "" : " [Start a free trial](/signup)"}`;
  }

  // "Sum up my fridges" (core 1.4.2's screenChip, on the console and
  // /today): the page in a few lines, from what it already loaded, in
  // place of the core's "Summarise this", which would send the screen to
  // the AI. How many units and how they are, the alerts, and the food
  // nobody has answered for. Never a name, number or email.
  function summaryAnswer() {
    const dd = overview();
    if (!dd) return NOT_LOADED;
    const units = Array.isArray(dd.sensors) ? dd.sensors : [];
    if (!units.length) return `No fridges or freezers added yet. [Connect your first sensor](${CONNECT}).`;
    const count = { fine: 0, need: 0, waiting: 0 };
    units.forEach((u) => {
      const s = stateOf(u).state;
      if (s === "waiting_first") count.waiting += 1;
      else if (s in URGENCY) count.need += 1;
      else count.fine += 1;
    });
    const total = units.length;
    const parts = [`${count.fine} fine`];
    if (count.need) parts.push(`${count.need} ${count.need === 1 ? "needs" : "need"} you`);
    if (count.waiting) parts.push(`${count.waiting} waiting for a first reading`);
    const lines = [`**${total === 1 ? "1 fridge or freezer" : `${total} fridges and freezers`}:** ${parts.join(", ")}.`];
    const live = liveAlerts(dd);
    const open = live.filter((i) => i.state === "open").length;
    lines.push(!live.length ? "No alert is open."
      : `${live.length === 1 ? "1 alert is open" : `${live.length} alerts are open`}${open ? `, ${open === live.length ? (open === 1 ? "and nobody has answered it" : "and nobody has answered them") : `${open} not answered yet`}` : ", and someone is on it"}.`);
    const food = (dd.incidents || []).filter((i) => i && i.state === "resolved" && !i.site_wide
      && i.food_question && i.food_question.ask_on_today).length;
    if (food) lines.push(`${food === 1 ? "1 closed alert is" : `${food} closed alerts are`} waiting for an answer about the food.`);
    lines.push(count.need || live.length || food ? "Ask **Which fridges need me?** for each one." : "Nothing needs you right now.");
    return lines.join("\n\n");
  }

  // ---------------------------------------------------------------- built-in answers on every page (3.32.0)
  //
  // The price from the real plan figures, what sensors to buy, and which
  // plan suits a café, with no key, whatever page Pilot is on.
  // 3.48.0: "what's the cheapest plan with phone calls?" names it first.
  const PRICE = (ctx) => [
    ...(/\b(?:cheapest|least expensive|lowest|cheaper|budget)\b/i.test(said(ctx)) && /\b(?:calls?|phone\w*|ring\w*|voice)\b/i.test(said(ctx))
      ? [`**Growth is the cheapest plan with phone calls: $${fig(F.restaurantPrice, "149")} a month a location for a restaurant.** Starter sends texts only.`] : []),
    `**Starter $${fig(F.fromPrice, "59")} a month, up to ${fig(F.starterUnits, "3")} fridges or freezers**: one café or shop, text alerts to everyone on call, the inspector's log and insurance packs.`,
    `**Growth $${fig(F.restaurantPrice, "149")} a month a location** for a restaurant, up to ${fig(F.unitsPerLocation, "10")} units there, with a phone call when a text goes unanswered.`,
    withTrial("Sensors are bought separately.", "[See all prices](/pricing)"),
  ].join("\n\n");
  // The knowledge pack's own words on sensors (pilot-kryozyn-pack.js),
  // short.
  // "Does it work with Monnit?" or "Does this work with my sensor?"
  // (3.33.0): the brand's own yes and its guide first, then the list.
  const BRANDS = {
    monnit: ["Monnit", `iMonnit, Monnit's cloud, sends each reading on to ${F.appShort}`, "monnit"],
    sensorpush: ["SensorPush", `${F.appShort} reads SensorPush's cloud every few minutes, through its G1 gateway`, "sensorpush"],
    elitech: ["Elitech", `its cloud forwards each reading to ${F.appShort}`, "webhook"],
    dickson: ["Dickson", `its cloud forwards each reading to ${F.appShort}`, "webhook"],
  };
  // A walk-in's metal box and the signal through it (3.37.0): "Will a
  // sensor work in a metal walk-in?" got the list of brands and nothing
  // about the walls.
  const THROUGH_METAL = /\bmetal\b|\bsteel\b|\bsignal\b|\bwalk[\s-]*in\b.*\b(?:reach|range|through|wall|walls|wifi|wi-fi)\b/i;
  // "Which sensor should I get for a walk-in freezer?" (3.42.0) names the
  // sensor once: it got the alert procedure.
  const RECOMMEND = /\b(?:recommend(?:ed|ation)?s?|suggest(?:ion)?s?|best|which (?:sensors?|probes?|brand|model)s?\b[^?]*\b(?:buy|get|use|choose|pick))\b[^?]*\b(?:sensors?|probes?|devices?|brands?|models?|thermometers?)\b|\b(?:sensors?|probes?|devices?|brands?|models?|thermometers?)\b[^?]*\b(?:recommend(?:ed)?|suggest(?:ed)?|best)\b|\bwhat (?:sensors?|probes?) should (?:i|we)\b|\bwhich (?:sensors?|probes?|thermometers?|brand of sensor|sensor brand)\b[^?]*\b(?:buy|get|use|choose|pick|need|for)\b|\b(?:best|good|right) (?:sensors?|probes?|thermometers?)\b|\bsensors? (?:do|would|will|should) (?:i|we|you) (?:need|buy|get|use)\b/i;
  const METAL_LEAD = "A walk-in's metal walls and door can block a wireless signal. The usual answer is a sensor with a probe on a thin cable: the probe goes inside, the sensor (or its gateway) sits outside the door where the Wi-Fi reaches. A sensor that talks to a gateway near the door (Monnit, SensorPush) works too. Ask the seller about range before you buy; once it is in, **Connect your sensor** ticks when its first reading arrives.";
  function sensorsLead(ctx) {
    const said = ctx && typeof ctx.label === "string" ? ctx.label : "";
    if (said && THROUGH_METAL.test(said) && !/\bno signal\b/i.test(said)) return `${METAL_LEAD}\n\nThe sensors that work:`;
    // "What sensor do you recommend for a walk-in freezer?" (3.41.0).
    if (said && RECOMMEND.test(said)) {
      const cold = /\bwalk[\s-]*in|\bfreezer|\bcold room/i.test(said);
      return `We don't sell sensors. We don't back one brand either: any sensor that sends its readings to a web address, or whose maker's cloud we read, works.${cold
        ? " For a walk-in or a freezer, pick one made for freezer temperatures with a probe on a thin cable: the probe goes inside, the sensor sits outside the door where the Wi-Fi reaches (metal walls can block the signal)." : ""}\n\nThe sensors that work:`;
    }
    const typed = said && !sameLabel(said, "What sensors do I need?") ? wordsIn(said) : [];
    const brand = Object.keys(BRANDS).find((b) => typed.includes(b));
    if (brand) {
      const [name, how, guide] = BRANDS[brand];
      return `Yes, **${name}** works: ${how}. [The ${name} guide](/help/sensors#${guide})${onConsole || onToday ? ` · [Connect it](${CONNECT})` : ""}\n\nThe sensors that work:`;
    }
    if (typed.includes("work") || typed.includes("compatible")) {
      return `Most likely, yes. ${F.appShort} works with any wireless sensor that can send its readings to a web address, or whose maker's cloud we can read. The sensors that work:`;
    }
    return "";
  }
  const SENSORS = (ctx) => {
    const lead = sensorsLead(ctx);
    const list = SENSOR_LIST();
    return lead ? `${lead}\n${list.slice(1).join("\n")}` : list.join("\n");
  };
  const SENSOR_LIST = () => [
    `We don't sell sensors. You buy a wireless temperature sensor for each fridge or freezer from a sensor maker, and point it at ${F.appShort}.`,
    "- One that sends each reading to a web address (Elitech, Dickson and most devices set up with a URL), or",
    "- One whose maker's cloud we read every few minutes (Monnit through iMonnit, SensorPush).",
    `A basic Wi-Fi sensor is about $30 to $100; a commercial one with a probe for a walk-in about $100 to $250. ${F.appShort}'s price doesn't include them.`,
    "[Which sensors work, brand by brand](/help/sensors)",
  ];
  // "How do I connect a sensor?" (3.32.0: an answer with the link, so a
  // typed sensor question on the console gets the right answer too).
  const CONNECT_HOW = () => (onConsole || onToday
    ? `**Connect your sensor** walks you through it: say where it is, copy the key it shows once, and it shows your brand's few steps with the key filled in. It ticks when the first reading lands.\n\n[Open Connect your sensor](${CONNECT})`
    : `Start a free trial, then **Add a fridge or freezer** in the console: it gives you a sensor key and shows your brand's few steps with it filled in. [Step-by-step guides](/help/sensors) · [Start a free trial](/signup)`);
  const DEMO_LINK = () => `${DEMO_WHAT}\n\n[See it live](/demo)`;
  const PASSWORD = () => "On [the sign-in page](/console) press **Forgot your password?**, or [reset it here](/reset): we email you a link.";
  const DID = () => (onConsole || onToday
    ? `**What ${F.appShort} did for you** shows this week or this month on one screen: readings checked, alerts and how fast someone answered, what happened to the food, and the printable log for the same days. [Open it](/today#did)`
    : `Once your fridges are watched, **What ${F.appShort} did for you** shows each week on one screen: readings checked, alerts and how fast someone answered, and the printable log. [See it live](/demo)`);
  // Pressed or typed, signed in (3.33.0): the week's own summary line,
  // quoted ("This week: 1,240 readings checked, 2 alerts."), with its few
  // lines and the link. From what /today already loaded, or on the console
  // the same summary through its own session. Never sent to an AI.
  async function didAnswer() {
    if (!(onConsole || onToday) || !signedIn()) return DID();
    let got = null;
    try {
      if (onToday && window.KryozynToday && typeof window.KryozynToday.did === "function") got = window.KryozynToday.did();
      if (!got && onConsole && window.KryozynConsole && typeof window.KryozynConsole.api === "function") {
        got = await window.KryozynConsole.api("/api/console/did-for-you?period=week");
      }
    } catch (_) { got = null; }
    if (!got || !got.figures) return DID();
    const f = got.figures;
    const line = `${words(got.label) || "This week"}: ${count(f.readings, "reading")} checked, ${f.alerts ? count(f.alerts, "alert") : "no alerts"}.`;
    const rest = (Array.isArray(got.lines) ? got.lines : []).slice(1).map((l) => `- ${words(l)}`);
    return `**${line}**${rest.length ? `\n\n${rest.join("\n")}` : ""}\n\n[Open ${DID_LABEL}](${DID_HERE})`;
  }
  // "How do I add my chef to get texts?" (3.33.0).
  const TEAM_LINK = onConsole ? `${window.location.pathname + (window.location.search || "")}#team` : "/console?view=full#team";
  // Signed in (3.35.0): who gets them now, by first name, from the page's
  // own overview (never a surname, a number or an email).
  function textedNow() {
    const dd = overview();
    const names = dd && Array.isArray(dd.texted_first_names) ? dd.texted_first_names.map(words).filter(Boolean) : [];
    if (!names.length) return "";
    const list = names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
    return `Right now an alert text goes to **${list}**.\n\n`;
  }
  // With a rotation (3.43.0), whoever is on call in it is texted, as the
  // Team tab and the proof report say: "Everyone on the list is texted"
  // sat under "Right now an alert text goes to Morgan".
  function rotationTexts() {
    const dd = overview();
    if (dd && dd.texted_by_rotation) return true;
    const r = rotationsNow();
    return Boolean(r && r.some((x) => x && x.on_shift_now));
  }
  const TEAM = () => ((onConsole || onToday) && signedIn()
    ? `${teamListLine() ? `${teamListLine()} ` : ""}${textedNow()}To add someone, use **Who gets alerts** in the console (the **Team** tab): their name and mobile number. ${rotationTexts()
      ? "With your rotation, whoever is on call in it is texted when a fridge stays too warm (anyone in no rotation always is)"
      : "Everyone on the list is texted when a fridge stays too warm"}, and on plans with calls, phoned in the order you set. Then press **Send a test alert** so they know what one looks like.\n\n[Add someone](${TEAM_LINK})`
    : `Once you've signed up, add each person under **Who gets alerts** in the console (the **Team** tab): a name and a mobile number, as many people as you like. Everyone on the list is texted when a fridge stays too warm, and on plans with calls, phoned in the order you set. **Send a test alert** shows them what one looks like. [Start a free trial](/signup)`);
  // "How much for a pharmacy?" (3.33.0), from the plan figures.
  const PHARMACY = (ctx) => [
    `${/\b(?:per year|a year|yearly|annual\w*|for the year)\b/i.test(said(ctx)) ? `**A pharmacy paid yearly is $${(Number(fig(F.pharmacyPrice, "199")) * Number(fig(F.yearlyCharged, "10"))).toLocaleString("en-US")} a year** (${fig(F.yearlyCovered, "12")} months for the price of ${fig(F.yearlyCharged, "10")}). ` : ""}${/\bvets?\b|\bveterinar\w*|\bclinics?\b|\bdoctor|\bgp\b|\bdentist|\bdental\b|\banimal (?:hospital|clinic)s?\b/i.test(said(ctx)) ? "**Yes: a vet's, a doctor's or a dentist's practice signs up as Clinic or vet, which is priced and set up as a pharmacy** (vaccine and medicine fridge limits). " : ""}**Pharmacies: $${fig(F.pharmacyPrice, "199")} a month per pharmacy**, for up to ${fig(F.unitsPerLocation, "10")} fridges and freezers there; each one past that is $${fig(F.extraUnit, "15")} a month.`,
    `A vaccine fridge gets its own range (36°F to 46°F) and alerts after ${fig(F.alertAfterVaccine, "10")} minutes out, and everyone on call is texted within ${fig(F.textWithinSeconds, "60")} seconds. No setup fee; sensors are bought separately.`,
    withTrial("", "[See all prices](/pricing)"),
  ].join("\n\n");
  // "How do I cancel my subscription?" (3.33.0): where, and the rule as
  // checkout shows it.
  // "Is there a contract?" (3.38.0): the answer to that first.
  const LOCK_IN = /\bcontract\b|\bcommitment\b|\block(?:ed)?[\s-]*in\b|\btied in\b|\bleave\b|\bany ?time\b/i;
  const CANCEL = (ctx) => [
    // 3.44.0: "can I get my money back?" first, as checkout says it.
    ...(ctx && typeof ctx.label === "string" && /\brefund\w*|\bmoney back\b|\breimburs\w*/i.test(ctx.label)
      ? ["**No refunds for time already paid**, in part or in full: canceling stops the next bill, and the service runs to the end of what you paid for. The free trial costs nothing, so there's nothing to refund there."] : []),
    ...(ctx && typeof ctx.label === "string" && LOCK_IN.test(ctx.label)
      ? [`${yesNoAsked(ctx.label) && /^\s*(?:can|could|may)\b/i.test(ctx.label) && !/\block\w* in\b|\btied\b|\bstuck\b/i.test(ctx.label) ? "**Yes: no lock-in.** You" : "No lock-in: you"} pay by the month, or by the year if you choose, and can leave any time. A signed term sets your price and renews by itself, but canceling still stops the bills, with no fee for leaving early.`] : []),
    "In the console: **Money** tab, **Pause or cancel**, then **Cancel my plan**. One press, never hidden behind another screen. You can pause for 1 to 3 months instead.",
    fig(F.cancelRule, "Cancel any time. Nothing more is billed after you cancel, and the service carries on to the end of the month or year you have already paid for. What you have already paid is not refunded, in part or in full."),
    "A free trial has nothing to cancel: it ends by itself, and nothing moves you to a paid plan unless you choose one.",
  ].join("\n\n");
  // "Is my data safe?" (3.33.0): the privacy statement in a few lines.
  // "Who can see my temperature readings?" (3.41.0): who, first. It got
  // "Sign in to see your fridges" on the home page.
  const WHO_SEES = /\bwho\b[^?]*\b(?:see|sees|view|access|read|look at|has access)\b|\bwho has (?:my|our) data\b|\b(?:can|could|do|does) (?:you|anyone|anybody|someone|somebody|other people|others|your staff|staff)\b[^?]*\b(?:see|view|access|read)\b[^?]*\b(?:my|our)\b/i;
  // 3.48.0: the lead follows what is asked. "Is my data sold to anyone"
  // got "Yes. ... Nothing is sold". Sold, shared, a third party, adverts
  // or training: "No."; safe, secure, private or protected: "Yes."; a
  // question that names a service that gets a part of it (Twilio, Google,
  // the mail host), or asks anything else: no lead, the facts say it.
  const PRIVACY_NO = /\bsold\b|\bsell\w*|\bbuy\w*|\bbought\b|\bhand (?:\w+ )*(?:to|over|on)\b|\bshar\w*|\bthird[\s-]part\w*|\badverti\w*|\bmarket(?:ers?|ing)\b|\btrain\w*|\bpass(?:ed|es)? on\b|\bpass (?:my|our|the|any) \w+ (?:on|to)\b|\bgive (?:away|out)\b|\bhand(?:ed)? (?:over|on)\b|\bmonetis\w*|\bmonetiz\w*/i;
  const PRIVACY_YES = /\bsafe\b|\bsecur\w*|\bprivate\b|\bprotected\b|\btrust\b|\bconfidential\b/i;
  function privacyLead(typed) {
    const t = String(typed || "");
    if (WHO_SEES.test(t) || /\btwilio\b|\bgoogle\b|\bmail host\b|\bhealth (?:department|dept)\b|\binspectors?\b|^\s*(?:how|what|who|which|where|why)\b|\bencrypt\w*|\bat risk\b/i.test(t)) return "";
    if (PRIVACY_NO.test(t)) return "No. ";
    if (PRIVACY_YES.test(t)) return "Yes. ";
    return "";
  }
  const PRIVACY = (ctx) => [
    ...(ctx && typeof ctx.label === "string" && WHO_SEES.test(ctx.label)
      ? [`The people who can sign in to your account see your readings: owners, operators and viewers, listed under **People who can sign in** on the console's **Team** tab. Nobody else gets your readings in bulk. An alert text goes to the people on call, and an insurance pack or a log you print goes to whoever you give it to.\n`] : []),
    `${privacyLead(ctx && ctx.label)}What we keep: your readings (about machines, not people), the names and mobile numbers of the people on call, and who signs in, with passwords scrambled.`,
    "- Nothing is sold or used to train anything.",
    "- Only Twilio (to send the texts and calls), Google (to word an alert) and our mail host get the bit each needs.",
    "- Every reading is sealed, so a change made later would show.",
    "- An owner can download everything, or delete everything, from the Setup tab.",
    "[Read the privacy statement](/legal#privacy)",
  ].join("\n");

  // ---------------------------------------------------------------- a price for a number (3.37.0)
  //
  // "How much for 2 fridges?", "What would 14 units cost?", "price for 3
  // restaurants with 8 fridges each": the plan worked out from the real
  // plan figures on Pilot's script tag (main.pilot_facts), the same rules
  // the invoice uses (pricing.quote_monthly): Starter for one place with
  // up to its few units, else Growth a location with its allowance and
  // each unit past it extra. A pharmacy is priced as a pharmacy.
  const NUMBER_WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
    eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, a: 1, an: 1 };
  const UNIT_NOUN = /^(?:fridges?|freezers?|coolers?|units?|sensors?|refrigerators?|chillers?|walk-?ins?|appliances?)$/i;
  const PLACE_NOUN = /^(?:locations?|sites?|restaurants?|stores?|shops?|cafes?|cafés?|kitchens?|branches?|bars?|pharmac(?:y|ies)|bakeries|bakery|outlets?|places?|pizzerias?|venues?|diners?|pubs?)$/i;
  const PRICE_WORDS = /\bho?w much\b|\bcosts?\b|\bprices?\b|\bpricing\b|\bquote\b|\bpay\b|\bcharge\b|\bwhat would\b.*\bbe\b|\ba month\b|\bmonthly\b|\$/i;
  // {units, places, pharmacy, noun} from a question, or null when it gives
  // no number of fridges or places.
  function countsIn(text) {
    // "4 3 fridges" is "for 3 fridges" (3.50.0).
    const tokens = String(text || "").toLowerCase().replace(/(^|\s)4(?=\s+\d)/g, "$1for").replace(/[?!.,;:()]/g, " ").split(/\s+/).filter(Boolean);
    let units = null, places = null, noun = "", unitAt = -1;
    tokens.forEach((t, n) => {
      const value = /^\d{1,4}$/.test(t) ? Number(t) : (NUMBER_WORDS[t] && t.length > 2 ? NUMBER_WORDS[t] : null);
      if (value === null) return;
      // The noun it counts: the next word, or the one after a describing
      // word ("2 small fridges", "3 walk-in freezers").
      const next = [tokens[n + 1], tokens[n + 2]].find((w) => w && (UNIT_NOUN.test(w) || PLACE_NOUN.test(w)));
      if (!next) {
        if (units === null && n === tokens.length - 1) units = value;   // "how much for 2"
        return;
      }
      if (UNIT_NOUN.test(next)) { if (units === null) { units = value; noun = next; unitAt = n; } } else if (places === null) places = value;
    });
    // 3.53.0: every unit word summed ("3 fridges and a freezer" is 4).
    const summed = unitTotal(tokens.join(" "));
    if (summed) { units = summed.total; noun = summed.noun; if (unitAt < 0) unitAt = tokens.findIndex((w) => UNIT_WORD.test(w)); }
    if (units === null && places === null) return null;
    if (summed && places !== null && /\b(?:each|apiece|in each|at each|each of|per (?:location|site|restaurant|caf[eé]|shop|store|branch|pharmacy|kitchen))\b/i.test(tokens.join(" "))) {
      return { units: units * places, places, pharmacy: /pharmac/i.test(text), noun };
    }
    // "3 restaurants with about 8 fridges each" (3.38.0): 8 at each of the
    // 3, so 24 in all, not 8. Also "8 fridges per restaurant", "8 fridges
    // in each", "each with 8 fridges".
    if (units !== null && places !== null && unitAt >= 0) {
      const after = tokens.slice(unitAt + 1, unitAt + 5);
      const each = after.includes("each") || after.includes("apiece")
        || after.some((t, k) => t === "per" && PLACE_NOUN.test(after[k + 1] || ""))
        || tokens.slice(Math.max(0, unitAt - 3), unitAt).includes("each");
      if (each) units *= places;
    }
    const pharmacy = /pharmac/i.test(text);
    return { units, places, pharmacy, noun: noun.replace(/s$/, "") };
  }
  // "15 at one, 4 at the other", "12 fridges in the first, 6 in the
  // second and 3 in the third" (3.39.0): a count for each location, or
  // null. Number words count too ("fifteen at one").
  const PER_PLACE = /\b(\d{1,4})\s+(?:(?:small |big |large )?(?:fridges?|freezers?|units?|sensors?|coolers?|refrigerators?)\s+)?(?:at|in)\s+(?:the\s+)?(?:one|other|another|first|second|third|fourth|fifth|last|main)\b/gi;
  // 3.54.0: "one with 2 fridges, the other with 5", "the first has 3 the
  // second has 2", "one has 11, the other has 4", "one cafe with 2 and
  // another with 8", "3 cafes with 1, 2 and 3 fridges": the units summed
  // over unequal sites ("I run 2 cafes, one with 2 fridges, the other
  // with 5" was 2 units). The number of sites is never a count of units.
  const SITE_ANCHOR = "(?:one|the other|another|the first|the second|the third|the fourth|the fifth|the last|a second|a third|first|second|third|other)";
  const SITE_FIRST = new RegExp(`\\b${SITE_ANCHOR}(?: (?!with\\b|has\\b|having\\b|got\\b)[a-z'-]+)?(?: one)?,?\\s+(?:with|has|having|that has|has got|got|holds?|runs?|contains?)\\s+(?:about |around |roughly )?(\\d{1,4})\\b`, "gi");
  let placeFirstRe = null;
  const placeFirst = () => placeFirstRe || (placeFirstRe = new RegExp(`\\b(?:a|an|one|another|the)\\s+(?:small |little |big |busy )?(?:${CALC_PLACE.slice(3, -1)}|bakery|deli|delis|butcher'?s?|pizzeria|diner|truck|van|kitchen|canteen|cafeteria)\\s+(?:with|has|having|that has|has got|got)\\s+(?:about |around )?(\\d{1,4})\\b`, "gi"));
  const COUNT_FIRST = new RegExp(`\\b(\\d{1,4})\\s+(?:(?:small |big |large |more )?(?:fridges?|freezers?|units?|sensors?|coolers?|refrigerators?)\\s+)?(?:at|in)\\s+${SITE_ANCHOR}\\b`, "gi");
  function perPlace(text) {
    const plain = String(text || "").toLowerCase().replace(/[’']/g, "'").replace(/\b[a-z]+\b/g, (w) => (NUMBER_WORDS[w] && w.length > 2 && w !== "one" ? String(NUMBER_WORDS[w]) : w));
    const listedAll = /\bwith ((?:\d{1,4}\s*,\s*)+\d{1,4},?\s+(?:and|&)\s+\d{1,4}|\d{1,4}\s+(?:and|&)\s+\d{1,4})\s+(?:\w+\s+)?(?:fridges?|freezers?|units?|sensors?|coolers?)\b/.exec(plain);
    if (listedAll) {
      const nums = listedAll[1].match(/\d{1,4}/g).map(Number);
      const places = new RegExp(`\\b(\\d{1,3})\\s+(?:\\w+\\s+)?${CALC_PLACE}\\b`).exec(plain);
      if (nums.length >= 2 && (!places || Number(places[1]) === nums.length)) return nums;
    }
    const found = [];
    for (const m of plain.matchAll(SITE_FIRST)) found.push([m.index, Number(m[1])]);
    for (const m of plain.matchAll(COUNT_FIRST)) if (!found.some(([at]) => Math.abs(at - m.index) < 3)) found.push([m.index, Number(m[1])]);
    if (found.length < 2) {
      const places = Array.from(plain.matchAll(placeFirst()), (m) => [m.index, Number(m[1])]);
      if (places.length >= 2) return places.sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    }
    found.sort((a, b) => a[0] - b[0]);
    const counts = found.map((x) => x[1]);
    return counts.length >= 2 ? counts : null;
  }
  // "What if I have 12 fridges in one restaurant?" (3.41.0) is a price
  // too: it got the café's Starter pitch.
  const HAVE_COUNT = /\bwhat if (?:i|we) (?:have|had|got|run|own)\b|\b(?:i|we) (?:have|run|own|operate|got) (?:about |around |over |nearly )?\d+\b|\bwith (?:about |around |over |nearly )?\d+ (?:fridges?|freezers?|units?|sensors?|coolers?|locations?|sites?|restaurants?)\b/i;
  // Each plan's sensor cap (3.54.0, domain.PLAN_TIERS): Growth takes up to
  // its sensors in all, Enterprise past that up to its own, at the same
  // rate card, as the pricing page's plan table says; past Enterprise, a
  // quote. "8 restaurants with 8 fridges each" got Growth for 64.
  function capFor(units) {
    const growthMax = Number(fig(F.growthUnits, "50")), entMax = Number(fig(F.enterpriseUnits, "1000"));
    const n = Number(units);
    const plan = units === null || units === undefined || !Number.isFinite(n) ? "growth" : n > entMax ? "beyond" : n > growthMax ? "enterprise" : "growth";
    return { plan, growthMax, entMax, units: n };
  }
  const TALK = "[Talk to us](/help#contact)";
  const capLine = (cap) => `Growth takes up to ${cap.growthMax} sensors in all, so ${cap.units} means Enterprise: up to ${cap.entMax.toLocaleString("en-US")} sensors at the same rate card, with a contract and invoices for a chain or an estate. ${TALK} to set it up.`;
  const beyondAnswer = (what, cap) => [`**${what}: more than Enterprise's ${cap.entMax.toLocaleString("en-US")} sensors, so talk to us for a quote.**`,
    `The pricing page's largest plan, Enterprise, takes up to ${cap.entMax.toLocaleString("en-US")} sensors at the rate card; Growth takes up to ${cap.growthMax}. ${TALK}`].join("\n\n");
  const isQuote = (text) => ((PRICE_WORDS.test(String(text || "")) || HAVE_COUNT.test(String(text || ""))) && Boolean(countsIn(text) || perPlace(text)))
    || (Boolean(perPlace(text)) && new RegExp(`\\b(?:\\d+|two|three|four|five|six|seven|eight|nine|ten) (?:\\w+ )?${CALC_PLACE}\\b`, "i").test(String(text || "")));
  function QUOTE(ctx) {
    const typed = ctx && typeof ctx.label === "string" ? ctx.label : "";
    const c = countsIn(typed);
    // 3.53.0: two trades together, each at its own rate.
    const mix = mixedTrades(typed);
    if (mix) return mixedAnswer(mix, typed);
    // 3.51.0: the chain discount asked about, answered first.
    if (discountAsked(typed) && !calcWanted(typed)) return chainAnswer(typed, c);
    // 3.52.0: a change to the account's own bill, a year's price, a chain
    // big enough for its discount, a cellar or a freezer besides, or the
    // cheapest way: worked out by priceFor, the invoice's own rules.
    // 3.55.0: an estate described whole, first (est32).
    const whole = est32(typed);
    if (whole && !whole.add && !whole.rel && whole.counts.every((n) => n !== null) && !forcedQuote(typed)) return splitQuote(whole.counts, /pharmac/i.test(typed), typed);
    if (whole) { const worked = calcAnswer(ctx); if (worked) return worked; }
    if (calcWanted(typed)) { const worked = calcAnswer(ctx); if (worked) return worked; }
    const split = perPlace(typed);
    if (split) return splitQuote(split, /pharmac/i.test(typed));
    // 3.51.0: "how much for one little coffee shop": Starter, first.
    if (shopOneAsked(typed) && (!c || c.units === null) && (!c || (c.places || 1) === 1)) {
      return [`**One café or shop: Starter, $${fig(F.fromPrice, "59")} a month**, for up to ${fig(F.starterUnits, "3")} fridges or freezers. Text alerts to everyone on call, the inspector's log and insurance packs.`,
        `More than ${fig(F.starterUnits, "3")}, or a phone call when a text goes unanswered: Growth, $${fig(F.restaurantPrice, "149")} a month for the location, up to ${fig(F.unitsPerLocation, "10")} there.`,
        withTrial("Sensors are bought separately.", "[Work out your price](/pricing#calc-title)")].join("\n\n");
    }
    // "What's the monthly cost for one location?" (3.42.0): no count of
    // fridges, so both plans, not Growth alone.
    if (!c || (c.units === null && (c.places || 1) === 1 && !c.pharmacy)) return PRICE();
    const money = (v) => `$${Number(v).toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
    const starter = Number(fig(F.fromPrice, "59")), starterUnits = Number(fig(F.starterUnits, "3"));
    const growth = Number(fig(F.restaurantPrice, "149")), pharmacy = Number(fig(F.pharmacyPrice, "199"));
    const allowance = Number(fig(F.unitsPerLocation, "10")), extra = Number(fig(F.extraUnit, "15"));
    const places = Math.max(1, c.places || 1);
    // Each location's share (3.38.0): 24 fridges over 3 restaurants is 8
    // at each, not 24 at each.
    const each = c.units === null ? null : (places > 1 ? Math.ceil(c.units / places) : c.units);
    const kind = c.noun === "fridge" || c.noun === "freezer" ? c.noun : "fridge or freezer";
    const many = (n) => (kind === "fridge or freezer" ? (n === 1 ? "fridge or freezer" : "fridges or freezers") : n === 1 ? kind : `${kind}s`);
    const what = c.units === null ? (c.pharmacy ? count(places, "pharmacy", "pharmacies") : count(places, "location")) : `${c.units} ${many(c.units)}${places > 1 ? ` across ${places} locations` : ""}`;
    const tail = withTrial("Sensors are bought separately.", "[Work out your price](/pricing#calc-title)");
    const chain = F.chainFrom && F.chainPercent && places >= Number(F.chainFrom)
      ? ` From ${F.chainFrom} locations, ${F.chainPercent}% comes off the location prices: the calculator shows the total.` : "";
    const cap = capFor(c.units);
    if (cap.plan === "beyond") return beyondAnswer(what, cap);
    const entLead = cap.plan === "enterprise" ? `${yesNoAsked(typed) && /\bgrowth\b/i.test(typed) ? "No: " : ""}` : "";
    if (c.pharmacy) {
      const over = each === null ? 0 : Math.max(0, each - allowance);
      const total = pharmacy * places + over * extra * places;
      return [`**${entLead}${what}: ${cap.plan === "enterprise" ? "Enterprise, " : ""}${money(total)} a month**${places > 1 ? `, ${money(pharmacy)} a pharmacy` : " for the pharmacy"}.`,
        `Each pharmacy covers up to ${allowance} fridges and freezers${over ? `; the ${over} past that ${over === 1 ? "is" : "are"} ${money(extra)} a month each` : ""}.${chain}${cap.plan === "enterprise" ? ` ${capLine(cap)}` : ""}`,
        tail].join("\n\n");
    }
    if (places === 1 && c.units !== null && c.units <= starterUnits) {
      return [`**${what}: Starter, ${money(starter)} a month.** It covers one café or shop with up to ${starterUnits} fridges or freezers: text alerts to everyone on call, the inspector's log and insurance packs.`,
        `Phone calls when a text goes unanswered come with Growth, ${money(growth)} a month for the location.`, tail].join("\n\n");
    }
    const over = each === null ? 0 : Math.max(0, each - allowance);
    const total = growth * places + over * extra * places;
    const why = c.units !== null && places === 1 && c.units > starterUnits && cap.plan === "growth" ? ` (Starter covers up to ${starterUnits})` : "";
    return [`**${entLead}${what}: ${cap.plan === "enterprise" ? "Enterprise" : "Growth"}, ${money(total)} a month**${why}.${cap.plan === "enterprise" ? ` ${capLine(cap)}` : ""}`,
      `${money(growth)} a month a location covers up to ${allowance} fridges and freezers there${over
        ? `, and each one past that is ${money(extra)} a month: ${over} more ${places > 1 ? "at each" : ""} is ${money(over * extra * places)}`.replace(/ {2}/g, " ")
        : ""}, with a phone call when a text goes unanswered.${chain}`, tail].join("\n\n");
  }

  // "Do restaurants with 3 locations get a discount?" (3.51.0): No, below
  // the chain discount's first step (pricing.CHAIN_DISCOUNT_TIERS), then
  // the price; Yes from it.
  function chainAnswer(typed, c) {
    const from = Number(fig(F.chainFrom, "5")), pct = fig(F.chainPercent, "10"), growth = Number(fig(F.restaurantPrice, "149"));
    const places = c && c.places ? c.places : null;
    const rule = `From ${from} locations, ${pct}% comes off each location's price; the calculator shows the total.`;
    const link = withTrial("", "[Work out your price](/pricing#calc-title)");
    if (places && places < from) {
      return [`**No, the chain discount starts at ${from} locations.** ${count(places, "location")} on Growth ${places === 1 ? "is" : "are"} $${(growth * places).toLocaleString("en-US")} a month ($${growth} each, up to ${fig(F.unitsPerLocation, "10")} fridges and freezers at each).`,
        `${rule} Paying yearly is another way to pay less: 12 months for the price of ${fig(F.yearlyCharged, "10")}.`, link].filter(Boolean).join("\n\n");
    }
    if (places) {
      // 3.53.0: the total worked out (priceFor, the invoice's own rules).
      const priced = priceFor({ counts: Array(places).fill(null), pharmacy: Boolean(c && c.pharmacy) });
      const yn = yesNoAsked(typed) ? "Yes: " : "";
      return [`**${yn}${places} ${priced.rate === growth ? "locations" : "pharmacies"} get the chain discount, ${priced.percent}% off each location's price: ${usd(priced.monthly)} a month.** That is ${usd(priced.before)} before it, ${usd(priced.off)} off${priced.cappedAt ? `, held to the ${priced.cappedAt}-location price so a smaller chain never pays more than a bigger one` : ""}. Each covers up to ${fig(F.unitsPerLocation, "10")} fridges and freezers; paid yearly it is ${usd(priced.year)} a year.`,
        link].filter(Boolean).join("\n\n");
    }
    const yn = yesNoAsked(typed) ? `Yes, from ${from} locations: ` : "";
    return [`**${yn ? `${yn}${pct}% comes off each location's price.` : `The chain discount starts at ${from} locations: ${pct}% off each location's price.`}** Below ${from} there's none; the calculator shows the total.`, link].filter(Boolean).join("\n\n");
  }
  // A count at each location (3.39.0), priced as the /pricing calculator
  // prices a row for each (pricing.js quote): each location's price, and
  // each unit past its allowance at that location extra.
  function splitQuote(counts, pharmacy, typed) {
    const money = (v) => `$${Number(v).toLocaleString("en-US", { minimumFractionDigits: Number(v) % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
    const rate = Number(pharmacy ? fig(F.pharmacyPrice, "199") : fig(F.restaurantPrice, "149"));
    const allowance = Number(fig(F.unitsPerLocation, "10")), extra = Number(fig(F.extraUnit, "15"));
    const places = counts.length;
    const over = counts.map((n) => Math.max(0, n - allowance));
    const past = over.reduce((a, b) => a + b, 0);
    // 3.55.0: the invoice's own sum (priceFor): the chain discount from 5 locations.
    const priced = priceFor({ counts, pharmacy });
    const yearly = /\b(?:yearly|annual(?:ly)?|a year|per year|per annum)\b/i.test(String(typed || ""));
    const total = priced.monthly;
    const sum = counts.reduce((a, b) => a + b, 0);
    const listed = counts.length === 2 ? `${counts[0]} and ${counts[1]}` : `${counts.slice(0, -1).join(", ")} and ${counts[counts.length - 1]}`;
    const cap = capFor(sum);
    if (cap.plan === "beyond") return beyondAnswer(`${sum} fridges or freezers across ${places} locations`, cap);
    const head = (pharmacy
      ? `**${sum} fridges or freezers across ${places} pharmacies (${listed}): ${cap.plan === "enterprise" ? "Enterprise, " : ""}${money(total)} a month**, ${money(rate)} a pharmacy.`
      : `**${sum} fridges or freezers across ${places} locations (${listed}): ${cap.plan === "enterprise" ? "Enterprise" : "Growth"}, ${money(total)} a month.**`) + (cap.plan === "enterprise" ? ` ${capLine(cap)}` : "");
    const extras = counts.map((n, k) => (over[k] ? `${over[k]} past it at the one with ${n}` : "")).filter(Boolean);
    const chain = priced.percent ? ` From ${F.chainFrom || 5} locations, ${priced.percent}% comes off each location's price (the chain discount): ${money(priced.before)} before it, ${money(priced.off)} off.` : "";
    const how = `${money(rate)} a month a ${pharmacy ? "pharmacy" : "location"} covers up to ${allowance} fridges and freezers there${extras.length
      ? `; each one past that is ${money(extra)} a month: ${extras.join(", ")}, ${money(past * extra)} in all` : ""}.${chain}`;
    const year = yearly ? ` Paid yearly: **${money(priced.year)} a year** (12 months for the price of ${priced.rules.yearlyMonths}).` : "";
    return [head + year, how, withTrial("Sensors are bought separately.", "[Work out your price](/pricing#calc-title)")].join("\n\n");
  }

  // ---------------------------------------------------------------- the price of a change (3.52.0)
  //
  // One pricing function, the server's own rules (pricing.quote_monthly
  // and build_subscription) from the figures on Pilot's script tag
  // (main.pilot_facts): Starter's flat price for one location with up to
  // its few units; otherwise each location's price, the chain discount
  // off the location prices together (worked in cents, halves up, held
  // so a smaller chain never pays less than a bigger one), and each unit
  // past a location's allowance extra, not discounted. A year paid up
  // front is that many months' price. tests/test_pilot_calculator.py holds
  // it to pricing.quote_monthly for a grid of estates.
  function priceRules() {
    const tiers = String(F.chainTiers || "").split(";").map((x) => x.split(":").map(Number)).filter((x) => x.length === 2 && x.every(Number.isFinite));
    return {
      starter: Number(fig(F.starterPrice, fig(F.fromPrice, "59"))), starterUnits: Number(fig(F.starterUnits, "3")),
      starterLocations: Number(fig(F.starterLocations, "1")), growth: Number(fig(F.restaurantPrice, "149")),
      pharmacy: Number(fig(F.pharmacyPrice, "199")), allowance: Number(fig(F.unitsPerLocation, "10")), extra: Number(fig(F.extraUnit, "15")),
      tiers: tiers.length ? tiers : [[Number(fig(F.chainFrom, "5")), Number(fig(F.chainPercent, "10"))]],
      yearlyMonths: Number(fig(F.yearlyCharged, "10")),
    };
  }
  const halfUp = (v) => Math.floor(v + 0.5 + 1e-9);
  // pricing.chain_discount: {percent, after (dollars), cappedAt}.
  function chainOff(locationTotal, locations, tiers) {
    const totalCents = halfUp(locationTotal * 100);
    let percent = 0;
    tiers.forEach(([start, off]) => { if (locations >= start) percent = off; });
    let after = totalCents - halfUp((totalCents * percent) / 100);
    let cappedAt = null;
    if (locations) {
      tiers.forEach(([start, off]) => {
        if (start <= locations) return;
        const ceiling = halfUp((totalCents * start * (100 - off)) / (locations * 100));
        if (ceiling < after) { after = ceiling; cappedAt = start; }
      });
    }
    return { percent, after: after / 100, off: (totalCents - after) / 100, cappedAt };
  }
  const round2 = (v) => Math.round(v * 100) / 100;
  // counts: the units at each location ([7, 7, 6]; null for "within its
  // allowance"). plan: "starter", "growth" or null for the one that fits.
  function priceFor({ counts, pharmacy = false, plan = null, yearly = false }) {
    const r = priceRules();
    const at = (counts || []).map((n) => (n === null || n === undefined ? null : Math.max(0, Math.floor(Number(n)) || 0)));
    const locations = at.length;
    const units = at.reduce((a, n) => a + (n || 0), 0);
    const unknown = at.some((n) => n === null);
    const fitsStarter = !pharmacy && locations <= r.starterLocations && locations >= 1 && !unknown && units <= r.starterUnits;
    const name = plan === "starter" || (plan === null && fitsStarter) ? "starter" : "growth";
    let monthly = 0;
    let percent = 0;
    let off = 0;
    let extraUnits = 0;
    let cappedAt = null;
    const rate = pharmacy ? r.pharmacy : r.growth;
    if (name === "starter") monthly = r.starter;
    else {
      const chain = chainOff(rate * locations, locations, r.tiers);
      percent = chain.percent; off = chain.off; cappedAt = chain.cappedAt;
      extraUnits = at.reduce((a, n) => a + Math.max(0, (n || 0) - r.allowance), 0);
      monthly = round2(rate * locations - off + extraUnits * r.extra);
    }
    monthly = round2(monthly);
    return { plan: name, monthly, year: round2(monthly * r.yearlyMonths), yearly, locations, units, unknown, percent, off: round2(off),
      cappedAt, extraUnits, extraUsd: round2(extraUnits * r.extra), rate, before: round2(rate * locations), fitsStarter, rules: r };
  }

  // What a question changes, from the account's own units where it has
  // them: a location more or fewer, one closed by name, units added at a
  // location, a count at each, or an estate from scratch.
  const CALC_PLACE = "(?:locations?|sites?|restaurants?|stores?|shops?|caf[eé]s?|kitchens?|branch(?:es)?|outlets?|venues?|pubs?|bars?|diners?|bakeries|pharmac(?:y|ies)|places?)";
  const CALC_UNIT = "(?:fridges?|freezers?|coolers?|units?|sensors?|refrigerators?|chillers?|walk-?ins?|appliances?|cellars?|cabinets?|displays?)";
  const ORDINALS = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10, eleventh: 11, twelfth: 12 };
  const CALC_NUMS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
    thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, twenty: 20, thirty: 30, forty: 40, fifty: 50 };
  function calcPlain(text) {
    return ` ${String(text || "").toLowerCase().replace(/[’']/g, "'").replace(/[?!.,;:()]/g, " ")} `
      .replace(/\b(\d+)(?:st|nd|rd|th)\b/g, "#$1")
      .replace(/\b(first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth)\b/g, (m) => `#${ORDINALS[m]}`)
      .replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|twenty|thirty|forty|fifty)\b/g, (m) => String(CALC_NUMS[m]))
      .replace(/\s+/g, " ");
  }
  // The account's units at each location now: [{name, count}], or null.
  function baseEstate() {
    const dd = own();
    if (!dd) return null;
    const units = Array.isArray(dd.sensors) ? dd.sensors : [];
    const sites = Array.isArray(dd.sites) ? dd.sites : [];
    if (sites.length) {
      return sites.map((x) => ({ name: words(x.name), short: words(x.name).replace(/^\S+\s+(?=\S)/, (m) => (sites.every((y) => words(y.name).startsWith(m)) ? "" : m)),
        count: units.filter((u) => u.site_id === x.site_id).length || Number(x.sensor_count) || 0 }));
    }
    return units.length ? [{ name: "", short: "", count: units.length }] : [];
  }
  function onTrialNow() { const dd = own(); return Boolean(dd && dd.account && dd.account.on_trial); }
  const CALC_REL = /\b(?:add(?:ed|ing)?|another|more|extra|new|open(?:ed|ing)?|clos(?:e|ed|es|ing)|drop(?:ped)?|shut|lose|sell|remove|without|become|instead|increase|go(?:ing)? (?:up|down|to|from))\b/;
  function calcPlan(text) {
    const t = calcPlain(text);
    const base = baseEstate();
    const dd = own();
    // 3.53.0: a follow-up ("and 5 more at Old Mill", "what about yearly")
    // starts from the last what-if, not from the account or from nothing.
    let follow = asking && asking.follow && asking.follow.calc && asking.forced === "quote" ? asking.follow.calc : null;
    // 3.55.0: an estate described whole (est32) is read as said, even as a follow-up.
    let whole = est32(text);
    if (whole && follow && !whole.header && !whole.listed) whole = null;
    if (whole) follow = null;
    const pharmacy = /\bpharmac/.test(t) || Boolean(follow && follow.pharmacy && !/\b(?:restaurants?|caf[eé]s?|shops?)\b/.test(t));
    const monthlySaid = /\b(?:monthly|a month|per month|by the month)\b/.test(t);
    const yearly = /\b(?:yearly|annual(?:ly)?|a year|per year|per annum|the year|year'?s|12 months)\b/.test(t) || Boolean(follow && follow.yearly && !monthlySaid);
    if (whole) {
      const blank = { addL: 0, targetL: null, removed: [], unitsAt: [], each: null, units: null, closeOne: false, listed: whole.counts };
      return { counts: whole.counts.slice(), base: whole.rel ? whole.base.slice() : null, names: whole.rel && base ? base.map((x) => x.short || x.name) : [],
        pharmacy, yearly, change: blank, rel: whole.rel, follow: false, whole, listedSaid: whole.listed,
        starterAsked: /\bstarter\b|\bcheap(?:er|est)? plan\b/.test(t), cheapest: /\bcheap(?:er|est)\b|\bleast\b|\blowest\b/.test(t),
        trial: onTrialNow(), afterTrial: /\b(?:after|once|when) (?:the |my |our )?(?:free )?trial\b|\btrial ends\b/.test(t) || onTrialNow() };
    }
    const named = dd && base && base.length > 1 ? placesIn(String(text || ""), dd) : [];
    const findSite = (nm) => base.findIndex((x) => words(x.name).toLowerCase() === words(nm).toLowerCase());
    const described = new RegExp(`\\b(?:a|an|1|one|the) (?:small |little |busy |new )?(?:\\w+ )?${CALC_PLACE}(?: kitchen)? (?:with|that has|having)\\b|^ (?:a |an )?(?:\\w+ )?${CALC_PLACE},? \\d+|\\b\\d+ (?:\\w+ )?${CALC_UNIT} (?:in|at) (?:a|an|1|one) (?:\\w+ )?${CALC_PLACE}\\b`).test(t)
      && !/#\d+|\b(?:another|extra)\b|\b\d+ more\b|\bmore (?:\w+ )?(?:fridges?|freezers?|units?|sensors?|sites?|locations?|shops?|caf[eé]s?|restaurants?)\b/.test(t);
    let rel = Boolean(base && base.length) && !described && (CALC_REL.test(t) || named.length > 0 || /\b(?:my|our|we|us)\b/.test(t) || /#\d+/.test(t)
      || /\b(?:every|each|all) (?:\w+ )?(?:sites?|locations?|restaurants?|branch(?:es)?)\b/.test(t));
    let counts = rel ? base.map((x) => x.count) : null;
    if (follow) { rel = true; counts = follow.counts.slice(); }
    const change = { addL: 0, targetL: null, removed: [], unitsAt: [], each: null, units: null, closeOne: false };
    let m;
    // Locations: "a 4th location", "15th site".
    if ((m = new RegExp(`#(\\d+) (?:\\w+ )?${CALC_PLACE}\\b`).exec(t))) change.targetL = Number(m[1]);
    // "2 more locations", "add 2 sites", "another 3 restaurants".
    else if ((m = new RegExp(`\\b(?:add(?:ing)?|open(?:ing)?|another) (\\d+) (?:more |new |extra )?${CALC_PLACE}\\b|\\b(\\d+) (?:more|extra|new|additional) ${CALC_PLACE}\\b`).exec(t))) change.addL = Number(m[1] || m[2]);
    // "one more site", "another location", "a new restaurant", "add a site".
    else if (new RegExp(`\\b(?:1 more|another|a new|an extra|an additional|add(?:ing)? (?:a|an|1)|open(?:ing)? (?:a|an|1)|a further) (?:\\w+ )?${CALC_PLACE}\\b`).test(t)) change.addL = 1;
    // "drop to 2 sites", "from 3 to 6 locations", "go to 25 locations".
    if ((m = new RegExp(`\\b(?:to|down to|up to) (\\d+) ${CALC_PLACE}\\b`).exec(t)) && !/\bup to \d+ (?:fridges|units)/.test(t)) { change.targetL = Number(m[1]); change.addL = 0; }
    // "close old mill", "if harbourside closes", "without the commissary".
    if (named.length && /\b(?:clos(?:e|ed|es|ing)|shut(?:s|ting)?|drop(?:ped|ping)?|lose|losing|sell|sold|without|get rid of|remove)\b/.test(t)) {
      named.forEach((nm) => { const k = findSite(nm); if (k >= 0) change.removed.push(k); });
    } else if (new RegExp(`\\b(?:clos(?:e|ed|ing)|shut|drop|lose|sell)(?:d)? (?:1|a|an|one of (?:our|my|the)) ${CALC_PLACE}\\b`).test(t)) change.closeOne = true;
    // Units: "4 fridges at harbourside", "5 more freezers in the commissary",
    // "harbourside had 12 units", "every site had 12", "12 fridges each".
    // 3.53.0: every unit word summed (unitTotal): "6 fridges and a cellar",
    // "two fridges, one freezer and a display case".
    const summed = unitTotal(text);
    const unitNums = summed ? summed.parts.map((x) => ({ n: x.n, more: x.more })) : [];
    const plusOne = 0;
    const eachWord = new RegExp(`\\b(\\d+) (?:\\w+ )?${CALC_UNIT} (?:each|apiece|in each|at each|per ${CALC_PLACE})\\b|\\b(?:each|every) (?:\\w+ )?(?:${CALC_PLACE} )?(?:had|has|with|having) (\\d+)\\b|\\beach with (\\d+)\\b`).exec(t)
      || (follow ? /\b(\d+) (?:each|apiece|at each|in each)\b/.exec(t) : null);
    if (eachWord) change.each = Number(eachWord[1] || eachWord[2] || eachWord[3]);
    // 3.55.0: a follow-up that changes one location's count ("and if that
    // 4th site had 14 instead", "what if the second had 13", "and a third
    // cafe with 3", "add a fourth with 11", "if one of them had 15").
    change.setAt = [];
    // 3.55.0: "add a 4th site with 12 fridges": 12 at that location.
    const ordPlace = new RegExp(`#(\\d+) (?:\\w+ )?${CALC_PLACE} (?:with|having|that has|that had|of) (?:about |around )?(\\d+)\\b(?! more)`).exec(t);
    if (ordPlace && !follow) change.setAt.push({ k: Number(ordPlace[1]) - 1, n: Number(ordPlace[2]) });
    if (follow) {
      const ord = new RegExp(`#(\\d+)(?: (?:\\w+ )?(?:${CALC_PLACE}|one|1))?(?: one| 1)? (?:had|has|have|with|gets?|got|was|is|having|needs?|at|to|into) (?:about |around |only |just )?(\\d+)\\b(?! more)`).exec(t)
        || new RegExp(`\\bmake (?:the |that )?#(\\d+)(?: (?:\\w+ )?(?:${CALC_PLACE}|one|1))?(?: one| 1)? (?:into |to |have |)(\\d+)\\b(?! more)`).exec(t)
        || (() => { const m = /\b(?:it|that 1|that site|that location|the new 1|that place|the new site|the new location)(?:'s| had| has| have| with| gets?| got| was| is| at| to)+ (?:about |around |only |just )?(\d+)\b(?! more)/.exec(t); return m ? [m[0], String((follow.focus !== undefined && follow.focus !== null ? follow.focus : follow.counts.length - 1) + 1), m[1]] : null; })()
        || /\b(?:1 of them|1 of the (?:\w+ )?(?:sites|locations|shops|cafes|restaurants)) (?:had|has|have|with|gets?|got|was|is) (\d+)\b(?! more)/.exec(t);
      if (ord) {
        const k = ord.length > 2 && ord[2] !== undefined ? Number(ord[1]) - 1 : 0;
        const n = Number(ord.length > 2 && ord[2] !== undefined ? ord[2] : ord[1]);
        if (k >= 0 && k < 50) change.setAt.push({ k, n });
      }
      const them = /\b(\d+) of them\b/.exec(t);
      if (them && !change.setAt.length && change.targetL === null) change.targetL = Number(them[1]);
    }
    else if (summed && /\b(?:each|apiece|in each|at each|each of|per (?:location|site|restaurant|caf[eé]|shop|store|branch|pharmacy|kitchen))\b/.test(t)
      && new RegExp(`\\b(?:[2-9]|\\d{2,}) (?:\\w+ )?${CALC_PLACE}\\b`).test(t)) change.each = summed.total;
    // 3.54.0: in a follow-up, "and a freezer", "with a freezer too" add.
    const addUnits = /\b(?:add(?:ed|ing)?|put|more|extra|another|new|install|plus)\b/.test(t) || Boolean(follow && /^\s*(?:and|plus|with)\b|\b(?:too|as well|also|on top)\b/.test(t) && !/\b(?:instead|only|in all|in total|altogether)\b/.test(t));
    // "5 more at the second one": that location of the last what-if.
    const atOrdinal = follow ? /\b(?:at|in|to|for) (?:the )?(#\d+|other|last)(?: one| site| location| cafe| café| shop| restaurant| store| branch| pub| bakery)?\b/.exec(t) : null;
    if (atOrdinal && !named.length && (unitNums.length || /\b\d+ more\b/.test(t)) && counts && counts.length > 1) {
      const k = atOrdinal[1] === "other" ? counts.length - 1 : atOrdinal[1] === "last" ? counts.length - 1 : Number(atOrdinal[1].slice(1)) - 1;
      const n = unitNums.length ? unitNums.reduce((a, x) => a + x.n, 0) : Number((/\b(\d+) more\b/.exec(t) || [])[1] || 0);
      if (k >= 0 && k < counts.length && n) change.unitsAt.push({ k, n, add: true });
    } else if (named.length && !change.removed.length && unitNums.length) {
      const k = findSite(named[0]);
      const n = unitNums.reduce((a, x) => a + x.n, 0) + plusOne;
      if (k >= 0) change.unitsAt.push({ k, n, add: addUnits || unitNums.some((x) => x.more) });
    } else if (named.length && !change.removed.length && (m = /\b(?:had|has|with|gets?|got) (\d+)\b|\b(\d+) (?:more|extra|new|additional)\b/.exec(t))) {
      // 3.53.0: "5 more at Harbourside" with no unit word is 5 more units there.
      const k = findSite(named[0]);
      if (k >= 0) change.unitsAt.push({ k, n: Number(m[1] || m[2]), add: /\b(?:more|extra|another|new|additional)\b/.test(t) });
    } else if (!change.each && (unitNums.length || plusOne)) {
      change.units = unitNums.reduce((a, x) => a + x.n, 0) + plusOne;
      change.unitsMore = addUnits || unitNums.some((x) => x.more);
    }
    // Locations said plainly: "4 locations", "3 restaurants".
    if (change.targetL === null && !change.addL && (m = new RegExp(`\\b(\\d+) (?:\\w+ )?${CALC_PLACE}\\b`).exec(t)) && !/\b(?:more|extra|new|additional)\b/.test(m[0])) {
      change.targetL = Number(m[1]);
    }
    // "2 sites, one with 3 fridges and one with 12": a count at each.
    const perAt = perPlace(String(text || ""));
    const listed = perAt || null;
    if (listed) { change.listed = listed; rel = false; counts = null; }
    // Nothing to work out: no number of places or units.
    const said = change.targetL !== null || change.addL || change.removed.length || change.closeOne || change.unitsAt.length
      || change.each !== null || change.units !== null || Boolean(listed) || change.setAt.length > 0;
    if (!said && !(follow && (yearly !== follow.yearly || /\b(?:yearly|annual\w*|a year|per year|monthly|a month|per month)\b/.test(t)))) return null;
    // From the account's own units, or from scratch.
    if (rel && counts) {
      change.removed.sort((a, b) => b - a).forEach((k) => counts.splice(k, 1));
      if (change.closeOne && counts.length) counts.splice(counts.indexOf(Math.min(...counts)), 1);
      change.unitsAt.forEach(({ k, n, add }) => { if (k < counts.length) counts[k] = add ? counts[k] + n : n; });
      // 3.55.0: a follow-up to the same count at each location adds more of the same.
      const same = follow && follow.rel === false && counts.length && counts.every((x) => x !== null && x === counts[0]) ? counts[0] : null;
      for (let i = 0; i < change.addL; i += 1) counts.push(same);
      if (change.targetL !== null) {
        while (counts.length < change.targetL) counts.push(same);
        if (counts.length > change.targetL) counts = counts.slice().sort((a, b) => (b || 0) - (a || 0)).slice(0, change.targetL);
      }
      if (change.each !== null) counts = counts.map(() => change.each);
      if (change.setAt.length) {
        change.units = null;
        change.setAt.forEach(({ k, n }) => { while (counts.length <= k) counts.push(null); counts[k] = n; });
      }
      if (change.units !== null) {
        if (counts.length === 1) counts[0] = change.unitsMore ? (counts[0] || 0) + change.units : change.units;
        else if (!change.unitsMore && change.units) {
          const L = counts.length;
          counts = counts.map((_, k) => Math.floor(change.units / L) + (k < change.units % L ? 1 : 0));
        } else if (change.unitsMore) {
          // Added where there is most room: the location with the fewest.
          let left = change.units;
          while (left > 0) { const k = counts.indexOf(Math.min(...counts.map((x) => x || 0))); counts[k] = (counts[k] || 0) + 1; left -= 1; }
        }
      }
    } else {
      rel = false;
      if (listed) counts = listed.slice();
      else {
        const L = Math.max(1, change.targetL || change.addL || 1);
        if (change.each !== null) counts = Array(L).fill(change.each);
        else if (change.units !== null) counts = Array.from({ length: L }, (_, k) => Math.floor(change.units / L) + (k < change.units % L ? 1 : 0));
        else counts = Array(L).fill(null);
      }
    }
    // 3.54.0: a follow-up to a what-if from scratch is from scratch too.
    const ownBase = rel && base && base.length && !(follow && follow.rel === false);
    return { counts, base: ownBase ? base.map((x) => x.count) : null, names: base && !(follow && follow.rel === false) ? base.map((x) => x.short || x.name) : [], pharmacy, yearly, change, rel, follow: Boolean(follow),
      starterAsked: /\bstarter\b|\bcheap(?:er|est)? plan\b/.test(t), cheapest: /\bcheap(?:er|est)\b|\bleast\b|\blowest\b/.test(t),
      trial: onTrialNow(), afterTrial: /\b(?:after|once|when) (?:the |my |our )?(?:free )?trial\b|\btrial ends\b/.test(t) || onTrialNow() };
  }
  // The answer: the one number first, then why.
  function calcAnswer(ctx) {
    const typed = said(ctx);
    const plan = calcPlan(typed);
    if (!plan) return null;
    const r = priceRules();
    const now = plan.base && plan.base.length ? priceFor({ counts: plan.base, pharmacy: plan.pharmacy }) : null;
    const next = priceFor({ counts: plan.counts, pharmacy: plan.pharmacy });
    const L = next.locations;
    const unitsWord = (n) => count(n, "fridge or freezer", "fridges or freezers");
    const placeChanged = plan.rel && plan.base && plan.base.length !== L;
    const eachOnly = !plan.rel && plan.change.each !== null && plan.change.targetL === null && !plan.change.addL && L === 1;
    const siteChanged = plan.rel && !placeChanged && plan.change.unitsAt.length === 1 ? plan.change.unitsAt[0].k : -1;
    const what = eachOnly ? `Each location with ${count(plan.change.each, "fridge or freezer", "fridges or freezers")}`
      : siteChanged >= 0 && plan.names[siteChanged]
      ? `${plan.names[siteChanged]} with ${count(plan.counts[siteChanged], "unit")}`
      : plan.counts.some((n) => n === null) || placeChanged
      ? (plan.pharmacy ? count(L, "pharmacy", "pharmacies") : count(L, "location"))
      : L === 1 ? unitsWord(next.units) + (plan.rel ? "" : " at one location")
        : `${unitsWord(next.units)} across ${count(L, plan.pharmacy ? "pharmacy" : "location", plan.pharmacy ? "pharmacies" : "locations")}${plan.whole && !plan.rel && L <= 8 && new Set(plan.counts).size > 1 ? ` (${listed(plan.counts.map(String))})` : ""}`;
    const trialNow = plan.trial && now;
    if (!plan.rel && plan.change.addL > 0 && plan.change.targetL === null && !plan.change.units && plan.change.each === null) {
      const add = plan.change.addL;
      const rate = plan.pharmacy ? r.pharmacy : r.growth;
      return [`**${add === 1 ? "Each more location" : `${add} more locations`}: +${usd(rate * add)} a month** on ${plan.pharmacy ? "the pharmacy rate" : "Growth"} (${usd(rate)} a ${plan.pharmacy ? "pharmacy" : "location"}, up to ${r.allowance} fridges and freezers at each).`,
        `From ${r.tiers[0][0]} locations, ${r.tiers[0][1]}% comes off each location's price. Signed in, Pilot works it out from your own locations.`,
        withTrial("Sensors are bought separately.", "[Work out your price](/pricing#calc-title)")].join("\n\n");
    }
    const delta = now && !trialNow ? round2(next.monthly - now.monthly) : null;
    const diff = delta === null ? "" : delta > 0 ? ` (+${usd(delta)})` : delta < 0 ? ` (−${usd(-delta)})` : " (no change)";
    const per = plan.yearly ? `${usd(next.year)} a year` : `${usd(next.monthly)} a month`;
    // 3.54.0: Growth's sensor cap; Enterprise past it, a quote past that.
    const cap = capFor(next.unknown ? null : next.units);
    if (cap.plan === "beyond") return beyondAnswer(what, cap);
    const planName = next.plan === "starter" ? "Starter" : cap.plan === "enterprise" ? "Enterprise" : plan.pharmacy ? "the pharmacy rate" : "Growth";
    const no = (cap.plan === "enterprise" && /\bgrowth\b/i.test(typed) && yesNoAsked(typed)) ? "No: "
      : (plan.starterAsked && next.plan !== "starter" && yesNoAsked(typed)) ? "No: "
      : (plan.starterAsked && next.plan === "starter" && yesNoAsked(typed)) ? "Yes: "
      : yesNoAsked(typed) && delta !== null && /\b(?:go(?:es)? up|change|rise|increase|more|extra|cost (?:us )?more)\b/i.test(typed) ? (delta > 0 ? `Yes, by ${usd(delta)}: ` : delta === 0 ? "No: " : "")
        : "";
    const after = trialNow || (plan.afterTrial && !now) ? " after the trial" : "";
    const lead = `**${no}${what}: ${planName}, ${per}${after}${plan.yearly ? "" : diff}.**`;
    const why = [];
    if (next.plan === "starter") {
      why.push(`Starter is ${usd(r.starter)} a month for one location with up to ${r.starterUnits} fridges or freezers: text alerts to everyone on call, the inspector's log and insurance packs. Phone calls come with Growth.`);
    } else {
      const rate = usd(next.rate);
      why.push(`${rate} a month a ${plan.pharmacy ? "pharmacy" : "location"} covers up to ${r.allowance} fridges and freezers there${next.extraUnits
        ? `; the ${next.extraUnits} past that ${next.extraUnits === 1 ? "is" : "are"} ${usd(r.extra)} a month each (${usd(next.extraUsd)})` : ""}.`);
      if (cap.plan === "enterprise") why.push(capLine(cap));
      else if (L === 1 && !plan.pharmacy && !next.unknown && next.units > r.starterUnits) why.push(`Starter holds ${r.starterUnits} at one location, so ${next.units} means Growth.`);
      if (L > r.starterLocations && !plan.pharmacy && plan.starterAsked) why.push(`Starter takes one location only.`);
      // 3.53.0: one restaurant with no count of units may fit Starter.
      if (L === 1 && next.unknown && !plan.pharmacy) why.push(`With up to ${r.starterUnits} fridges or freezers there it fits Starter instead: ${plan.yearly ? `${usd(round2(r.starter * r.yearlyMonths))} a year` : `${usd(r.starter)} a month`}.`);
      const first = r.tiers[0];
      if (next.percent) why.push(`From ${next.percent === first[1] ? first[0] : (r.tiers.find((x) => x[1] === next.percent) || first)[0]} locations, ${next.percent}% comes off each location's price (the chain discount): ${usd(next.before)} before it, ${usd(next.off)} off${next.cappedAt ? `, held to the ${next.cappedAt}-location price so a smaller chain never pays more than a bigger one` : ""}.`);
      else if (L >= 2 && first) why.push(`At ${first[0]} locations, the chain discount starts (${first[1]}% off each location's price).`);
    }
    if (now && !trialNow && plan.rel) {
      const nowWords = `${count(now.locations, "location")}${now.locations > 1 || plan.names.filter(Boolean).length ? ` (${plan.base.map((n, k) => `${plan.names[k] || "one"} ${n}`).join(", ")})` : ""}`;
      why.push(`Now: ${usd(now.monthly)} a month for ${nowWords}.`);
    }
    if (trialNow) why.push(`Your ${count(now.units, "unit")} now would be ${now.plan === "starter" ? "Starter" : "Growth"}, ${usd(now.monthly)} a month, once the trial ends; nothing is billed until you choose a plan.`);
    if (plan.cheapest && next.plan !== "starter") why.push(`That is the cheapest way: there is no smaller plan for ${L > 1 ? "more than one location" : `more than ${r.starterUnits} units`}. Paying yearly makes it ${usd(next.year)} a year (12 months for the price of ${r.yearlyMonths}).`);
    else if (plan.yearly) why.push(`That is ${r.yearlyMonths} months' price for 12: ${usd(next.monthly)} a month paid by the month.`);
    const tail = withTrial("Sensors are bought separately.", "[Work out your price](/pricing#calc-title)");
    return [lead, why.join(" "), plan.rel && plan.base ? (onConsole ? "The plan and bills are on the **Money** tab." : "") : tail].filter(Boolean).join("\n\n");
  }
  // Whether a price question needs the what-if calculator rather than the
  // plain price for a count: a change to the account's own estate, a
  // year's price, a chain past its discount, or one more unit besides.
  function calcWanted(text) {
    const plan = calcPlan(text);
    if (!plan) return false;
    const r = priceRules();
    if ((discountAsked(text) || cheapAsked(text)) && !plan.rel && !plan.change.addL) return false;
    if (!plan.rel && plan.counts.length === 1 && plan.counts[0] === null && !plan.yearly) return false;
    if (!plan.rel && perPlace(text)) return false;
    return plan.rel || plan.yearly || plan.cheapest || plan.starterAsked || plan.counts.length >= r.tiers[0][0] || !countsIn(text)
      || plan.change.addL > 0 || plan.change.targetL !== null && /#\d+/.test(calcPlain(text))
      || /\b(?:and|plus|with|\+) (?:a|an|one) (?:beer |wine |walk-in |chest |small |big )?(?:fridge|freezer|cellar|cooler|chiller|unit)\b/i.test(String(text || ""))
      || /\bone with \d+\b/i.test(String(text || ""));
  }
  // A what-if about the bill: a number of places or units with a price or
  // a change to the account's own ("if I add a 4th location what does my
  // bill become", "cheapest way to add a site", "café with 4 fridges after
  // the trial", "pub with 6 fridges and a cellar").
  const CALC_MONEY = /\bho?w much\b|\bcosts?\b|\bprices?\b|\bpric(?:ing|ed)\b|\bpay\b|\bpaying\b|\bcharged?\b|\bbills?\b|\btotal\b|\ba month\b|\bmonthly\b|\bper month\b|\ba year\b|\byearly\b|\bannual(?:ly)?\b|\bper year\b|\bextra\b|\bsave\b|\bcheap(?:er|est)?\b|\bexpensive\b|\$|\bquote\b|\bbecome\b|\bdoes (?:the |my |our )?(?:bill|price)\b|\bstill (?:on )?starter\b|\bon starter\b|\bstarter possible\b/i;
  const CALC_BARE = new RegExp(`^\\s*(?:a|an|one|\\d+|two|three|four|five|six|seven|eight|nine|ten)\\s+(?:small |little |busy )?(?:\\w+ )?${CALC_PLACE},?\\s+(?:with\\s+)?(?:\\d+|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\\s+(?:\\w+ )?${CALC_UNIT}(?:\\s+(?:each|in each|at each|and (?:a|an|one) (?:\\w+ )?${CALC_UNIT}))?\\s*[?.!]*\\s*$`, "i");
  const CALC_WHATIF = /^\s*(?:what if|if) (?:i|we|every|each|all|harbourside|the|old|our|my)\b|\bwhat if\b/i;
  // "can Starter cover 2 locations": No, and the price that does.
  const starterCapAsked = (t) => /\b(?:can|does|will|would) (?:the )?starter(?: plan)?\b[^?]*\b(?:\d+|two|three|four|five|several|multiple|more than one|a second) (?:locations?|sites?|restaurants?|shops?|caf[eé]s?)\b/i.test(String(t || ""));
  function calcAsked(text) {
    const t = String(text || "");
    if (starterCapAsked(t)) return true;
    if (/\b\d+(?:st|nd|rd|th) (?:fridge|freezer|unit|sensor|cooler)\b|\b(?:eleventh|twelfth|thirteenth|fourteenth|fifteenth) (?:fridge|freezer|unit)\b|\b(?:over|past|beyond) the (?:limit|allowance|10)\b/i.test(t)
      || (/\btrial\b/i.test(t) && /\bmore than\b|\btake\b|\ballow\b|\bcover\b|\bhold\b|\bneed\b/i.test(t))) return false;
    if (CALC_BARE.test(t)) return true;
    if (!CALC_MONEY.test(t)) {
      if (!CALC_WHATIF.test(t)) return false;
      const p0 = calcPlain(t);
      const dd0 = own();
      const named0 = dd0 ? placesIn(t, dd0).length > 0 : false;
      if (!(new RegExp(`\\b\\d+ (?:\\w+ )?${CALC_PLACE}\\b|#\\d+ (?:\\w+ )?${CALC_PLACE}\\b`).test(p0) || (named0 && /\b(?:clos(?:e|ed|es|ing)|shut(?:s|ting)?|sell|sold|lose|drop(?:ped)?|get rid of)\b/.test(p0)) || ((named0 || /\b(?:every|each|all) (?:site|location|restaurant)s?\b/.test(p0)) && new RegExp(`\\b\\d+\\b`).test(p0))
        || (dd0 && /\b(?:add|another|more|extra)\b/.test(p0) && new RegExp(`\\b\\d+ (?:\\w+ )?${CALC_UNIT}\\b`).test(p0)))) return false;
      if (/\btrial\b[^?]*\b(?:more than|take|allow|cover|hold)\b|\bhow many\b/i.test(t)) return false;
      return true;
    }
    if (/\bhow many\b|\btrial\b[^?]*\b(?:more than|take|allow|cover|hold)\b|\bper (?:fridge|sensor|unit)\b|\bin (?:pounds|euros?|dollars|gbp|eur|usd)\b|\bvat\b|\bsetup\b|\b\d+(?:st|nd|rd|th) (?:fridge|freezer|unit|sensor|cooler)\b|\b(?:eleventh|twelfth|thirteenth|fourteenth|fifteenth) (?:fridge|freezer|unit)\b|\b(?:over|past|beyond) the (?:limit|allowance|10)\b|\bshare\b|\b(?:one|same|single|separate) (?:bill|invoice)\b/i.test(t)) return false;
    // The chain discount asked about, and a cheaper plan, have answers of their own.
    if ((discountAsked(t) || cheapAsked(t)) && !/#\d+|\b(?:fourth|fifth|another|add|open|clos\w*|my|our|we)\b/i.test(calcPlain(t))) return false;
    const p = calcPlain(t);
    const place = new RegExp(`(?:\\b\\d+ |#\\d+ |\\b(?:another|a new|an extra|1 more|more) )(?:\\w+ )?${CALC_PLACE}\\b|\\b(?:add|open|clos\\w*|drop|shut|lose)\\b[^?]*\\b${CALC_PLACE}\\b`).test(p);
    const unit = new RegExp(`\\b\\d+ (?:\\w+ )?${CALC_UNIT}\\b|\\b(?:had|has|with) \\d+\\b`).test(p);
    const named = (() => { const dd = own(); return dd ? placesIn(t, dd).length > 0 : false; })();
    return place || unit || (named && /\b(?:clos\w*|shut|drop|without|had|add)\b|\b\d+ (?:more|extra|new|additional)\b/i.test(calcPlain(t)));
  }
  // ---------------------------------------------------------------- 3.39.0: more answers with no key
  //
  // Adding another fridge, trying it with no sensor, an app, this week's
  // alerts, and the warmest unit.
  const ADD_LINK = `${onConsole ? window.location.pathname + (window.location.search || "") : "/console?view=full"}#add-unit`;
  function addUnitAnswer() {
    if (!(ownPage && signedIn())) {
      return `Once you've signed up, **Add a fridge or freezer** in the console adds each one: say where it is, and it gives that unit's sensor its own key and shows your brand's few steps. Each fridge or freezer has its own sensor. [Step-by-step guides](/help/sensors) · [Start a free trial](/signup)`;
    }
    const dd = overview();
    const t = (dd && dd.tenant) || {};
    const room = Number.isFinite(Number(t.seats_total)) && Number.isFinite(Number(t.seats_used)) && t.seats_total
      ? ` Your plan has room for ${t.seats_total}; you have ${count(t.seats_used, "unit")}.` : "";
    return `Press **Add a fridge or freezer** in the console (the **Setup** tab): say where it is, and it gives that unit's sensor its own key, shows your brand's few steps with the key filled in, and ticks when the first reading lands.${room}\n\n[Add a fridge or freezer](${ADD_LINK})`;
  }
  // 3.48.0: "do I need a sensor to try it?" is a "No".
  function tryAnswer(ctx) {
    const no = NEED_ASK.test(said(ctx));
    if (signedIn()) {
      return `${no ? "No." : "Yes."} On the console's **Fridges** tab an owner can press **Simulate** (or **No hardware yet? Try a simulated one** while the list is empty): pretend units that warm up, so you see the wait, the alert and **It's fixed**. Nothing they do is recorded and nobody is texted.\n\n[See it live](/demo) shows the whole story in a pretend kitchen too.`;
    }
    return [
      no ? "No, you can try it with no sensor at all:" : "Yes, with no sensor at all:",
      "- [See it live](/demo): a pretend kitchen where the walk-in warms up, and you see the wait, the text, the phone call and the record once it's fixed. No account, nothing sent.",
      `- Or start the free trial and press **Simulate** on the console's **Fridges** tab: simulated units in your own console, never recorded and never texted. [Start a free trial](/signup)`,
    ].join("\n");
  }
  // The manifest (display: standalone) and the console's service worker
  // make it installable from the browser; there is no app-store app.
  const APP = () => `There's no app to download from an app store: ${F.appShort} installs from the browser. Open [the console](/console) on your phone and add it to your home screen (on an iPhone: **Share**, then **Add to Home Screen**; on Android: the browser's menu, then **Install app**). It opens full screen, like an app.\n\nAlerts come by text${F.callAfterMinutes ? ", and on plans with calls by phone," : ""} whether it is open or not.`;
  // One alert in a line (3.44.0), as the week's list and the story of one
  // alert say it: "**Commissary / Prep fridge, bakery**, 1:11 PM (worst
  // 46.5°F): closed by hand while still out of range at 46.0°F, answered
  // in 1 hour 6 minutes, food thrown away".
  // 3.48.0: who closed it, by first name, and the reason they gave
  // ("closed by hand once back in range, by Priya"); the story of one
  // alert says those on lines of their own (story).
  function alertLine(i, dd, story) {
    const units = Array.isArray(dd.sensors) ? dd.sensors : [];
    const u = units.find((x) => x.sensor_id === i.sensor_id) || { sensor_id: i.sensor_id };
    const name = i.site_wide ? "Several fridges at once" : unitName(u);
    const at = clock(i.opened_at);
    const answered = i.acknowledged_at ? outFor(i.opened_at, i.acknowledged_at) : "";
    const worst = !i.site_wide && i.peak_display != null ? degrees(i.peak_display, u, dd) : "";
    // How it closed, as the pack says it (3.44.0): "closed by hand
    // while still out of range at 46.5°F" when that is what happened.
    const shut = i.closed_out_of_range ? `closed by hand while still out of range${i.close_display != null ? ` at ${degrees(i.close_display, u, dd)}` : ""}`
      : i.closed_how === "itself" ? "back in range by itself" : i.closed_how === "fixed_then_itself" ? "said fixed, then back in range by itself"
        : i.closed_how === "person" ? "closed by hand once back in range" : "closed";
    const closer = !story && !i.site_wide && i.state === "resolved" && i.resolved_by_name && i.closed_how !== "itself" ? `, by ${firstName(i.resolved_by_name)}` : "";
    const reason = !story && i.state === "resolved" && (i.close_note || i.resolved_note) ? ` (“${words(i.close_note || i.resolved_note)}”)` : "";
    const how = i.state === "resolved" ? `${shut}${closer}${reason}${answered ? `, answered in ${answered}` : ""}`
      : i.state === "acknowledged" ? "open, someone is on it" : "open, nobody has answered yet";
    const food = i.product_disposition === "discarded" ? ", food thrown away" : i.product_disposition === "unaffected" ? ", food kept" : "";
    return `- **${name}**${at ? `, ${at}` : ""}${worst ? ` (worst ${worst})` : ""}: ${how}${food}`;
  }
  // 3.43.0: a unit, a place or a day asked about ("Was the Old Mill
  // freezer alert on Wednesday handled?", "Who answered the Wednesday
  // alert?"): those alerts only, from the page's own record. They got
  // "No alert is open" and today's alert.
  function weekAnswer(ctx) {
    const dd = overview();
    if (!dd) return NOT_LOADED;
    const typed = said(ctx);
    // One alert that is over, by its unit or as "the last alert" (3.46.0):
    // its own story, from when it opened to the food.
    // 3.47.0: what was done with the food, or lost, in that alert.
    if (typed && (pastOneAsked(typed) || closerAsked(typed) || lastProblemAsked(typed) || ((FOOD_FATE.test(typed) || KEEPS_GOING.test(typed)) && namedNow(typed)))) return pastAlertAnswer(ctx);
    const units = Array.isArray(dd.sensors) ? dd.sensors : [];
    // The last 7 days, or the month asked about (3.45.0).
    const day = typed ? dayIn(typed) : null;
    const month = day && day.month ? day : null;
    const since = month ? month.since : Date.now() - 7 * 24 * 3600 * 1000;
    const until = month ? month.until : Infinity;
    const span = month ? month.word : "in the last 7 days";
    // 3.51.0: a month wholly before monitoring began has no readings at
    // all, so "No alert in October" said less than the truth.
    const began = month ? watchedSince(dd) : null;
    if (month && month.name && (began === null ? !(Array.isArray(dd.sensors) && dd.sensors.length) : began >= month.until)) {
      const yes = yesNoAsked(typed) ? "No, t" : "T";
      const since = began === null ? "no sensor has sent one yet" : `monitoring began on ${dayOn(new Date(began).toISOString(), zoneNow(dd))}`;
      return `**${yes}here were no readings in ${month.name}: ${since}**, so there were no alerts then either. ${began === null ? "Alerts are counted from a sensor's first reading." : `Ask about ${new Date(began).toLocaleDateString("en-US", { month: "long" })} or this week for the alerts since.`}`;
    }
    const all = (dd.incidents || []).filter((i) => i && !i.site_wide).concat((dd.site_wide_alerts || []).filter(Boolean))
      .filter((i) => { const t = Date.parse(i.opened_at || ""); return t >= since && t < until; })
      .sort((a, b) => String(b.opened_at).localeCompare(String(a.opened_at)));
    // For a month on one page, the proof report; this list is what the
    // page has.
    const monthNote = month ? `\n\nFor a whole month on one page, an owner makes the **proof of monitoring** report on the ${onConsole ? "" : "console's "}**Proof** tab: every alert, how fast it was answered, and how much of the month each sensor was watched.` : "";
    const line = (i) => alertLine(i, dd);
    // 3.48.0: "what's our average response time to alerts" is a figure,
    // worked out from the alerts on this page that someone answered, and
    // the month's typical time the console shows (this_month).
    if (typed && /\b(?:average|avg|typical(?:ly)?|mean|usual(?:ly)?|median|normally)\b/i.test(typed) && /\brespon\w*|\banswer\w*|\breact\w*|\backnowledg\w*|\bpick(?:ed)? up\b|\bget to\b/i.test(typed)) {
      const answered = all.filter((i) => !i.site_wide && i.opened_at && i.acknowledged_at);
      const mins = answered.map((i) => Math.max(0, (Date.parse(i.acknowledged_at) - Date.parse(i.opened_at)) / 60000)).filter((m) => Number.isFinite(m));
      const month = dd.this_month && Number.isFinite(Number(dd.this_month.typical_answer_minutes)) && dd.this_month.typical_answer_minutes !== null
        ? ` This month's typical time to answer (the middle one) is ${minsWords(Number(dd.this_month.typical_answer_minutes))}.` : "";
      if (!mins.length) return `**No alert ${span} was answered with I'm on it**, so there is no time to average.${month}`;
      const avg = mins.reduce((a, b) => a + b, 0) / mins.length;
      const unanswered = all.filter((i) => !i.site_wide && !i.acknowledged_at).length;
      return `**On average, ${minsWords(avg)} from an alert opening to someone pressing I'm on it** ${span}, over ${count(mins.length, "answered alert")}${unanswered ? ` (${unanswered} not answered with I'm on it)` : ""}:\n${answered.slice(0, 6).map(line).join("\n")}\n\n${month.trim()}`.trim();
    }
    const scope = typed ? scopeOf(typed, dd) : null;
    if (scope && (scope.unknown || scope.ambiguous.length)) return notHere(scope, dd);
    const narrowed = Boolean(scope && (scope.units.length || scope.places.length));
    if (narrowed || day) {
      const ids = narrowed ? new Set((scope.units.length ? scope.units : scope.here).map((u) => u.sensor_id)) : null;
      const shown = all.filter((i) => (!ids || ids.has(i.sensor_id)) && (!day || day.test(i.opened_at)));
      const which = !narrowed ? "" : scope.units.length && scope.units.length <= 2
        ? ` on ${scope.units.map((u) => `**${unitName(u)}**`).join(" or ")}${scope.places.length && !scope.units.every((u) => stemsOf(u.location_name).join(" ").startsWith(stemsOf(scope.places[0]).join(" "))) ? ` at ${words(placeWord(scope))}` : ""}`
        : scope.units.length ? ` on the ${scope.units.length} ${scope.byKind ? `${scope.byKind}s` : "units that fit"}${scope.places.length ? ` at **${placeWord(scope)}**` : ""}` : ` at **${placeWord(scope)}**`;
      const when = day ? (day.on ? ` on ${day.word}` : ` ${day.word}`) : ` ${span}`;
      const who = /\bwho\b/i.test(typed) ? "\n\nPilot doesn't name people: who answered and who closed it are on the alert itself, under **Alerts**." : "";
      const between = /\b(?:warmest|hottest|highest|peak|how (?:warm|cold|hot)|coldest|lowest|max(?:imum)?|top)\b/i.test(typed)
        ? `\n\nEach alert keeps its worst reading. For every reading in between, open the **Log for an inspector** on the ${onConsole ? "" : "console's "}**Proof** tab.` : "";
      // This morning, this afternoon or this evening (3.46.0), on the
      // business's clock: "this morning" listed a 1:11 PM alert. The rest
      // of today's are said too, by when.
      const part = day && day.word === "today" && shown.length ? partIn(typed) : null;
      if (part) {
        const inPart = shown.filter((i) => { const b = bizAt(i.opened_at); return b && partOfHour(b.hour) === part; });
        const rest = shown.filter((i) => !inPart.includes(i));
        const NUM = ["no", "one", "two", "three", "four", "five", "six"];
        const restWords = ["morning", "afternoon", "evening"].filter((p) => p !== part).map((p) => {
          const got = rest.filter((i) => { const b = bizAt(i.opened_at); return b && partOfHour(b.hour) === p; });
          return got.length ? `${NUM[got.length] || got.length} this ${p} at ${got.map((i) => clock(i.opened_at)).filter(Boolean).join(" and ")}` : "";
        }).filter(Boolean);
        const later = { morning: 0, afternoon: 12, evening: 17 }[part] > (bizAt(Date.now()) || { hour: 0 }).hour ? " yet" : "";
        if (!inPart.length) {
          return `Nothing${which} this ${part}${later}${restWords.length ? `; ${restWords.join(", and ")}` : ", and no other alert today"}${rest.length ? `:\n${rest.slice(0, 6).map(line).join("\n")}` : "."}${who}${between}`;
        }
        return `**${count(inPart.length, "alert")}**${which} this ${part}:\n${inPart.slice(0, 6).map(line).join("\n")}${restWords.length ? `\n\nAnd ${restWords.join(", and ")}.` : ""}${who}${between}`;
      }
      if (!shown.length) {
        // 3.48.0: "the coldest the ice-cream freezer got this week" with no
        // alert on it: it stayed within its limits, said first; the readings
        // in between are its History and the log, not this page.
        if (between && narrowed && scope.units.length === 1) {
          return `No alert${which}${when}. So it never stayed out of range long enough to alert. Its lowest and highest readings aren't on this page: its **History** button (the **Fridges** tab) shows its latest readings, and the **Log for an inspector** on the ${onConsole ? "" : "console's "}**Proof** tab every one for the dates you pick.`;
        }
        const rest =all.length && !(month && !narrowed) ? ` ${all.length === 1 ? "There was 1 alert" : `There were ${all.length} alerts`} on other units${month ? "" : " or days"} ${span}: ask **${month ? "How many alerts this month?" : "How many alerts this week?"}**`
          : month ? "" : " Every fridge and freezer stayed in range, or came back before anybody needed to be texted.";
        return `No alert${which}${when}.${rest}${between}${monthNote}`;
      }
      return `**${count(shown.length, "alert")}**${which}${when}:\n${shown.slice(0, 6).map(line).join("\n")}${shown.length > 6 ? `\n- and ${shown.length - 6} more` : ""}${who}${between}${monthNote}`;
    }
    if (!all.length) return "**No alerts in the last 7 days.** Every fridge and freezer stayed in range, or came back before anybody needed to be texted.";
    const open = all.filter((i) => i.state !== "resolved").length;
    return `**${count(all.length, "alert")} in the last 7 days**${open ? `, ${open} still open` : ""}:\n${all.slice(0, 6).map(line).join("\n")}${all.length > 6 ? `\n- and ${all.length - 6} more` : ""}`;
  }
  // "Which is warmest?": one line, the unit warmest for its limit.
  // 3.43.0: within the unit or the place asked about ("the warmest fridge
  // at Harbourside"), never another's.
  function warmestAnswer(ctx) {
    const dd = overview();
    if (!dd) return NOT_LOADED;
    const typed = said(ctx);
    const scope = typed ? scopeOf(typed, dd) : null;
    if (scope && (scope.unknown || scope.ambiguous.length)) return notHere(scope, dd);
    const pool0 = scope && scope.units.length ? scope.units : scope && scope.places.length ? scope.here : (Array.isArray(dd.sensors) ? dd.sensors : []);
    // 3.54.0: "warmest freezer", "coldest fridge": that kind only.
    const kindAsked = /\bfreezers?\b/i.test(typed) && !/\bfridges?\b/i.test(typed) ? "freezer" : /\bfridges?\b/i.test(typed) && !/\bfreezers?\b/i.test(typed) ? "fridge" : null;
    const pool = kindAsked && !(scope && scope.units.length) ? pool0.filter((u) => kindOf(u) === kindAsked) : pool0;
    const units = pool.filter((u) => Number.isFinite(Number(u.last_temperature_display))
      && u.last_temperature_display !== null && stateOf(u).state !== "offline");
    if (!units.length) return kindAsked ? `None of your ${kindAsked}s${scope && scope.places.length ? ` at ${words(placeWord(scope))}` : ""} has sent a reading yet.` : "None of your fridges or freezers has sent a reading yet.";
    const cold = /\b(?:coldest|chilliest|lowest (?:temp\w*|reading))\b/i.test(typed);
    const warmToo = /\b(?:warmest|hottest)\b/i.test(typed);
    const kindWord = kindAsked || "unit";
    const amongC = scope && scope.places.length ? ` at ${words(placeWord(scope))}` : "";
    const coldLine = () => {
      const low = units.slice().sort((a, b) => Number(a.last_temperature_display) - Number(b.last_temperature_display))[0];
      const lim = limitDegrees(low.danger_above_display, low, dd);
      const under = lim ? `, ${Math.abs(Math.round((Number(low.danger_above_display) - Number(low.last_temperature_display)) * 10) / 10).toFixed(1)}° under its ${lim} limit` : "";
      const tooCold = units.filter((u) => u.danger_below_display !== null && u.danger_below_display !== undefined && Number(u.last_temperature_display) < Number(u.danger_below_display));
      return `**${unitName(low)}** is the coldest ${kindWord}${amongC} right now: ${degrees(low.last_temperature_display, low, dd)}${under}.${tooCold.length ? ` Below its lowest limit: ${listed(tooCold.map((u) => `**${unitName(u)}**`))}.` : ` None is below a lowest limit it has.`}`;
    };
    if (cold && !warmToo) return coldLine();
    const margin = (u) => Number(u.last_temperature_display) - (Number.isFinite(Number(u.danger_above_display)) && u.danger_above_display !== null
      ? Number(u.danger_above_display) : 1e6);
    const top = units.slice().sort((a, b) => margin(b) - margin(a))[0];
    const now = degrees(top.last_temperature_display, top, dd);
    const limit = limitDegrees(top.danger_above_display, top, dd);
    const gap = Math.round(Math.abs(margin(top)) * 10) / 10;
    const where = !limit ? "" : margin(top) > 0 ? `, ${gap.toFixed(1)}° over its ${limit} limit` : `, ${gap.toFixed(1)}° under its ${limit} limit`;
    const among = scope && scope.places.length ? ` at ${words(placeWord(scope))}` : scope && scope.units.length > 1 ? ` of the ${scope.units.length} you asked about` : "";
    const warmLine = `**${unitName(top)}** is the warmest${kindAsked && !among ? ` ${kindAsked}` : ""}${among} for its limit: ${now}${where}.`;
    return cold ? `${warmLine}\n\n${coldLine()}` : warmLine;
  }

  // ---------------------------------------------------------------- 3.40.0
  //
  // Hello, what Kryozyn is, the limits, a reading typed in, the phone, the
  // texts, calls left, a cheap alarm, how long it takes, the next step,
  // the trial's end, the food kept, the forecast, each location's count
  // and the sensor key. Each from the page's own data where it has it,
  // else from the figures on Pilot's script tag; nothing is fetched.
  const own = () => (ownPage && signedIn() ? overview() : null);
  function helloAnswer() {
    // 3.53.0: "hola", "bonjour", "hallo": hello, in English, and the menu.
    if (asking && foreignHello(asking.raw)) return `Hi. Pilot answers in English (no other language yet).\n\n${HELP_MENU()}`;
    if (ownPage && signedIn()) {
      return `Hi. Ask me about your fridges and freezers: **Which fridges need me?**, **Is the food still OK?**, who is on call, or what you pay. I answer from this page, with no AI key.`;
    }
    return `Hi. I'm Pilot. I can tell you what ${F.appShort} costs, which sensors work, and what happens when a fridge gets warm, with no AI key. [See it live](/demo) with pretend fridges.`;
  }
  // "What does this thing actually do?" (3.48.0): the home page's four
  // steps (How it works, step by step), in its own order and words.
  const ABOUT_ASK = new RegExp(`\\bwhat(?:'|’)?s (?:this|it|${F.appShort.replace(/[^A-Za-z0-9]/g, "") || "kryozyn"})(?: thing| app| service)? (?:for|used for)\\b|\\bwhat (?:exactly |actually |even |really )?(?:does|do|would|will) (?:${F.appShort.replace(/[^A-Za-z0-9]/g, "") || "kryozyn"}|this|it|you|you guys|your (?:app|service|product|system)|the (?:app|service|product|system|thing)|this (?:app|service|product|thing|system|site))\\b[^?]*\\bdo\\b(?![^?]*\\b(?:for (?:me|us)|if|when|with (?:my|our)|about)\\b)|\\bwhat(?:'|’)?s (?:the point|the purpose|it for)\\b|\\bwhat is (?:the point|the purpose)\\b|\\bwhat is (?:this|it|${F.appShort.replace(/[^A-Za-z0-9]/g, "") || "kryozyn"})(?: thing| app| service)? (?:for|used for)\\b|\\bexplain what (?:this|it|${F.appShort.replace(/[^A-Za-z0-9]/g, "") || "kryozyn"}|you) (?:does|do|is)\\b|\\bhow does (?:this|it|${F.appShort.replace(/[^A-Za-z0-9]/g, "") || "kryozyn"}|the (?:app|service|system)|this (?:thing|app|service|system)) (?:actually |even )?work\\b(?![^?]*\\b(?:with|in|if|when|for)\\b)|\\bin (?:plain|simple) (?:english|words|terms)\\b[^?]*\\b(?:what|how)\\b|\\bwhat (?:exactly )?(?:is|does) (?:the )?service\\b[^?]*\\bdo\\b`, "i");
  // A bare "what does Kryozyn do?" or "how does it work?" is the short
  // answer (WHAT); "what does this thing actually do?", "what's the point",
  // "explain what this does" get the steps.
  const aboutAsked = (t) => ABOUT_ASK.test(String(t || "")) && (!/^\s*(?:so\s+)?(?:what (?:does|do) \w+ do|how does (?:it|this|\w+) work)\s*[?.!]*\s*$/i.test(String(t || ""))
    || /\b(?:actually|exactly|really|even|thing|guys)\b/i.test(String(t || "")));
  const ABOUT = () => [
    `**${F.appShort} watches each fridge and freezer and makes sure a person knows when one is in trouble.** How it works, step by step:`,
    `1. **Every reading is scored, not just recorded.** A wireless sensor in each unit sends its readings, and each one is judged against that unit's limit. A door opened for a minute is not an alarm: a unit has to stay out of range (${fig(F.alertAfterFridge, "20")} minutes for a food fridge, and you can change it) or go far past its limit first.`,
    `2. **When it stays out, everyone on call is texted** within ${fig(F.textWithinSeconds, "60")} seconds, with the unit, the reading and the place in the first line.`,
    `3. **If nobody answers, the phone rings** (on plans with calls): a call reads out what is failing and asks the person to press 1.`,
    `4. **Everything is written down as it happens:** every reading, every alert and who answered it, in a record that can't be quietly changed later. That is the log for an inspector and the insurance pack.`,
    ownPage && signedIn() ? "Ask **Which fridges need me?** for yours now." : `From $${fig(F.fromPrice, "59")} a month; sensors are bought separately. [See it live](/demo) · [Start a free trial](/signup)`,
  ].join("\n\n");
  const WHAT = () => [
    `${F.appShort} watches the temperature of your fridges and freezers, day and night. A wireless sensor in each one sends its readings to us; when one stays too warm past its wait, everyone on call is texted within ${fig(F.textWithinSeconds, "60")} seconds, and on plans with calls, phoned if nobody answers.`,
    "It also tells you when a sensor goes quiet, and keeps the record an inspector or an insurer asks for: the log for an inspector and the insurance pack.",
    ownPage && signedIn() ? "Ask **Which fridges need me?** for yours now." : `From $${fig(F.fromPrice, "59")} a month. [See it live](/demo) · [Start a free trial](/signup)`,
  ].join("\n\n");
  // The limits a food fridge and freezer start on (domain._FOOD_KINDS).
  // "What should the walk-in be set to?" (3.45.0): the unit's own
  // thermostat is set on the unit; the limit is what Kryozyn watches.
  const LIMITS = (ctx) => `${/\bset\b|\bthermostat\b|\bsetting\b/i.test(said(ctx)) && !defaultLimitAsked(said(ctx)) ? `${F.appShort} doesn't set the unit's own thermostat: it watches each reading against a limit, and alerts on that. ` : ""}**${(() => {
    // 3.52.0: in the scale asked for, or the account's own: "5°C (41°F)".
    const c = /\bin c\b|\bcelsius\b|°c|\bcentigrade\b/i.test(said(ctx)) || (scaleNow() === "C" && !/\bfahrenheit\b|°f|\bin f\b/i.test(said(ctx)));
    const fr = fig(F.fridgeLimit, "41"), fz = fig(F.freezerLimit, "10");
    // 3.54.0: a freezer asked about alone is said first.
    const fzFirst = /\bfreezers?\b/i.test(said(ctx)) && !/\bfridges?\b/i.test(said(ctx));
    if (fzFirst) return c ? `A freezer: under ${toC(fz)}°C (${fz}°F). A fridge: under ${toC(fr)}°C (${fr}°F).` : `A freezer: under ${fz}°F. A fridge: under ${fr}°F.`;
    return c ? `A fridge: under ${toC(fr)}°C (${fr}°F). A freezer: under ${toC(fz)}°C (${fz}°F).` : `A fridge: under ${fr}°F. A freezer: under ${fz}°F.`;
  })()}** Those are the limits ${F.appShort} starts a food fridge and freezer on, and it alerts when one stays over its limit past its wait (${fig(F.alertAfterFridge, "20")} minutes for a fridge, ${fig(F.alertAfterFreezer, "30")} for a freezer).\n\nYour food safety plan or local code may ask for a tighter one: set it per unit with **Change limit** on its card${onConsole ? "" : " in the console"}.`;
  // "My freezer is at 15 degrees": that kind's limit, and what to do.
  // 3.44.0: never a time ("if the freezer packs in at 3am" got "3°F is
  // under a freezer's 10°F limit"): a number before am, pm, o'clock or a
  // colon is a time of day.
  const READING_RE = /\b(fridges?|freezers?|coolers?|walk-?ins?|refrigerators?|chillers?)\b[^?\d-]*?\b(?:is|was|at|reads?|reading|says|shows?|showing|sitting at|sits at|hit|hits|reached|reaches|got to|gets to|goes (?:up )?to|went (?:up )?to|climbed to|climbs to|dropped to|drops to)\s+(?:at\s+|about\s+|around\s+)?(-?\d{1,3}(?:\.\d+)?)(?![\d.:]|\s*(?:[:.]\d|am\b|pm\b|a\.m|p\.m|o['’]?\s?clock|in the (?:morning|evening|afternoon|night)))(?!\s*(?:locations?|sites?|restaurants?|stores?|places?|pharmac|branch|kitchens?|shops?|cafes?|bars?|of\b))\s*(°\s*[cf]?|degrees?(?:\s*[cf]\b|\s*(?:celsius|fahrenheit))?|deg\b|[cf]\b)?/i;
  // "Is 38 ok for a fridge?", "is 5 degrees too warm for a freezer?"
  // (3.42.0): the number first, then the kind.
  const READING_FOR = /\b(?:is|are|isn'?t)\s+(?:(?:a |the )?(?:reading|temp(?:erature)?) of\s+)?(-?\d{1,3}(?:\.\d+)?)(?![\d.:]|\s*(?:am\b|pm\b|o['’]?\s?clock))\s*(°\s*[cf]?|degrees?(?:\s*[cf]\b|\s*(?:celsius|fahrenheit))?|deg\b|[cf]\b)?\s*(?:ok|okay|fine|safe|alright|too (?:warm|hot|cold|high|low)|warm|cold|bad|good|normal|high|low)\b[^?]*?\b(?:for|in) (?:a |an |the |my |our )?(fridges?|freezers?|coolers?|walk-?ins?|refrigerators?|chillers?)\b/i;
  function readingAnswer(ctx) {
    const typed = ctx && typeof ctx.label === "string" ? ctx.label : "";
    const f = READING_FOR.exec(typed);
    const m = READING_RE.exec(typed) || (f ? [f[0], f[3], f[1], f[2]] : null);
    if (!m) return LIMITS();
    const freezer = /freez/i.test(m[1]);
    const dd = own();
    const celsius = /c|celsius/i.test(m[3] || "") || (!/f|fahrenheit/i.test(m[3] || "") && dd && dd.temperature_unit === "C");
    const limitF = Number(freezer ? fig(F.freezerLimit, "10") : fig(F.fridgeLimit, "41"));
    const limit = celsius ? Math.round(((limitF - 32) * 5) / 9) : limitF;
    const u = celsius ? "C" : "F";
    const at = Number(m[2]);
    const what = freezer ? "a freezer" : "a fridge";
    // A fridge below freezing (3.44.0) is not "fine": "fridge at 2.5
    // degrees" got "under a fridge's 41°F limit, so that's fine".
    const freezing = celsius ? 0 : 32;
    if (!freezer && at < freezing) {
      return `**${m[2]}°${u} is below freezing for a fridge.** It's under the ${limit}°${u} top limit, so ${F.appShort} doesn't alert on its own, but food in a fridge that cold freezes. Check the thermostat, and that the sensor is in the fridge you think it is. To be alerted when a fridge gets too cold, give it a bottom limit with **Change limit** on its card${onConsole ? "" : " in the console"}.`;
    }
    if (at <= limit) {
      return `**${m[2]}°${u} is ${at === limit ? "at" : "under"} ${what}'s ${limit}°${u} limit**, so that's fine: ${F.appShort} alerts only when one stays over its limit. If yours has a limit of its own, it is on its card.`;
    }
    const over = Math.round((at - limit) * 10) / 10;
    const wait = freezer ? fig(F.alertAfterFreezer, "30") : fig(F.alertAfterFridge, "20");
    const once = Number(fig(F.alertAtOnceDegrees, "15")) * (celsius ? 5 / 9 : 1);
    return [
      `**${m[2]}°${u} is ${over}° over ${what}'s ${limit}°${u} limit.** Check the door is shut and sealing and the unit is running, with nothing warm just put in and nothing blocking the vent.`,
      `If it stays over for ${wait} minutes, everyone on call is texted${over >= once ? "; this far over, it alerts at once" : ""}. If it doesn't come back down, move the food somewhere cold and write down what you did: that note is what an inspector or an insurer asks for.`,
      "Ask **Is the food still OK?** for the rule of thumb on the food.",
    ].join("\n\n");
  }
  // "Can I see it on my phone?": the console works in a phone's browser.
  // 3.48.0: "do I need a computer?" is a "No".
  const MOBILE = (ctx) => `${NEED_ASK.test(said(ctx)) || ONLY_ASK.test(said(ctx)) ? "No." : "Yes."} The console and the Simple view (Today) work in your phone's browser: [sign in](/console) there. It installs to your home screen too (on an iPhone: **Share**, then **Add to Home Screen**; on Android: the browser's menu, then **Install app**) and opens full screen, like an app.\n\nAlerts come by text${F.callAfterMinutes ? ", and on plans with calls by phone," : ""} whether it is open or not.`;
  // "Turn texts on": who gets them is the business's; the text service is
  // the server's (the console's banner says so for whoever runs it).
  const TEXTS_ON = () => [
    `Alert texts go to everyone under **Who gets alerts** on the console's **Team** tab who isn't muted: add a name and mobile number, or press **Unmute** beside someone. Then **Send a test alert** to check they arrive.${(onConsole || onToday) && signedIn() ? ` [Open Who gets alerts](${TEAM_LINK})` : ""}`,
    "If the page says **Texts are not switched on for this server**, that switch isn't in the console: the server's text service hasn't been set up by whoever runs it. Until it is, alerts show on screen but nobody is texted.",
  ].join("\n\n");
  // "How many phone calls do I have left?": the plan's own words.
  function callsLeftAnswer() {
    const dd = own();
    const calls = dd && dd.entitlements && dd.entitlements.calls;
    if (calls && calls.mode === "plan") {
      return "Your plan includes phone calls, so there's no number of calls to use up: if nobody answers the alert text, we phone the people on call until somebody does. There is a daily cap on calls, so a faulty sensor can't run up a bill: nothing for you to set.";
    }
    // 3.51.0: the number the Team tab shows, first (costs.calls_offer).
    if (calls && calls.mode === "trial" && Number.isFinite(Number(calls.left)) && calls.total) {
      return `**${calls.left} of your free trial's ${calls.total} phone calls ${Number(calls.left) === 1 ? "is" : "are"} left**, as **Who gets alerts** on the ${onConsole ? "" : "console's "}**Team** tab says. A test call (tick “and ring the first person” beside **Send a test alert**) uses one, as a real alert's call does. After that, alerts are texts only until you move to a plan with calls (Growth).`;
    }
    if (calls && calls.words) return `**${words(calls.words).replace(/^([^.]*\.)\s*/, "$1** ")}`.replace(/\*\*$/, "");
    if (ownPage && signedIn() && !dd) return NOT_LOADED;
    return `Signed in, I can tell you from your plan. The free trial includes ${fig(F.trialCalls, "5")} alert calls; Growth and Enterprise include phone calls; Starter sends texts only. [Compare plans](/pricing)`;
  }
  // "How is this different from a cheap thermometer alarm?"
  const VERSUS = () => [
    "A thermometer alarm beeps in the kitchen, so it only helps if somebody is there to hear it. With " + F.appShort + ":",
    `- Everyone on call is texted within ${fig(F.textWithinSeconds, "60")} seconds, wherever they are, and on plans with calls phoned until somebody answers.`,
    `- A door opened for a minute wakes nobody: a unit has to stay out of range for its wait (${fig(F.alertAfterFridge, "20")} minutes for a fridge, ${fig(F.alertAfterFreezer, "30")} for a freezer).`,
    `- A sensor that goes quiet (power, Wi-Fi, a flat battery) is a text too, after ${fig(F.offlineMinutes, "30")} minutes.`,
    "- Every reading is kept: the log for an inspector and the insurance pack are a button, not a clipboard.",
  ].join("\n");
  // "How long does setup take?": the sign-up page's five minutes.
  const SETUP_TIME = () => [
    `About five minutes for the first fridge, once the sensor is in your hands: ${ownPage && signedIn() ? "" : "signing up takes about a minute with no card, then "}**Add a fridge or freezer** in the console, and follow your brand's few steps with the key filled in. **Connect your sensor** ticks when its first reading lands.`,
    "Each one after that is the same few steps. No electrician and no coding: the sensors are wireless.",
    ownPage && signedIn() ? `[Connect your sensor](${CONNECT})` : "[Step-by-step guides](/help/sensors) · [Start a free trial](/signup)",
  ].join("\n\n");
  // "What do I do next?": Getting started's next step, from the overview.
  function nextAnswer() {
    // 3.49.0: signed in on another page, the console's own checklist.
    if (signedOther()) return "**Getting started** on [the console](/console?view=full)'s first screen lists each step, with a tick once it's done: add your first sensor, add who gets alerts, its first reading, and a test alert.";
    if (!(ownPage && signedIn())) {
      return `[Start a free trial](/signup) (about a minute, no card), then **Add a fridge or freezer** in the console and connect its sensor. Getting started in the console lists the rest: who gets alerts, the first reading and a test alert.`;
    }
    const dd = overview();
    if (!dd) return NOT_LOADED;
    const fd = dd.first_day || {};
    const steps = Array.isArray(fd.steps) ? fd.steps : [];
    const next = steps.find((st) => st && !st.done);
    if (!steps.length) return `**Getting started** is on the console's first screen, with each step and a tick once it's done.${onConsole ? "" : " [Open the console](/console?view=full)"}`;
    if (next) {
      return `Next under **Getting started** (${count(fd.done || 0, "step")} of ${fd.total || steps.length} done): **${words(next.label)}**. ${words(next.detail)}${onConsole ? "" : " It's on the console's first screen. [Open the console](/console?view=full)"}`;
    }
    const live = liveAlerts(dd);
    if (live.some((i) => i.state === "open")) return `Getting started is done. Right now an alert needs somebody: press ${ON_IT}.`;
    return "Getting started is done: every step is ticked. Nothing else needs setting up; alerts go out on their own. Worth a look now and then: **Which fridges need me?** and the log for an inspector.";
  }
  // "When does my trial end?": the licence's own date.
  function trialEndAnswer(ctx) {
    // 3.53.0: how you are told it is ending (conversion.py): emails.
    if (/\b(?:emails?|e-mails?|remind\w*|warn\w*|notif\w*|heads up|let (?:me|us) know|tell (?:me|us)|texts?)\b/i.test(said(ctx)) && /\b(?:end|ends|ending|over|expire\w*|run(?:s)? out|finish\w*)\b/i.test(said(ctx))) {
      return [`**By email, not a text:** a week before the free trial ends, three days before and on its last day, then the day it ends and the day monitoring stops, to the email the account was opened with (they can be unsubscribed from). The reminders say what the trial has caught and the monthly price for the units you have.`,
        `When it ends, your fridges are still watched, alerts and all, for ${fig(F.graceDays, "14")} more days; then alerts stop until you choose a plan. Fridge alerts themselves are always texts.`].join("\n\n");
    }
    const dd = own();
    if (!dd) return TRIAL();
    const acct = dd.account || {};
    if (!(acct.on_trial || (dd.subscription && dd.subscription.plan === "trial"))) {
      // 3.51.0: "how long is the free trial" is the trial's length first.
      if (/\bhow long\b|\bhow many days\b|\blength\b/i.test(said(ctx)) && !/\b(?:my|our)\b/i.test(said(ctx))) return TRIAL(ctx);
      return `You're not on the free trial: you're on ${words((dd.subscription || {}).plan_name) || "a paid plan"}. Your plan is on the console's **Money** tab.`;
    }
    const day = W() && typeof W().date === "function" ? W().date(acct.expires_at) : String(acct.expires_at || "").slice(0, 10);
    const left = Number(acct.days_to_expiry);
    const lead = Number.isFinite(left) && left >= 0
      ? `**Your free trial ends${day ? ` on ${day}` : ""}: ${count(left, "day")} left.**` : `**Your free trial ends${day ? ` on ${day}` : " soon"}.**`;
    return `${lead} Nothing is billed during it, and nothing moves you to a paid plan by itself. When it ends your fridges are still watched, alerts and all, for ${fig(F.graceDays, "14")} more days while you decide; after that alerts stop until you choose a plan on the console's **Money** tab. Nothing is deleted.`;
  }
  // "How much has this saved me?": the food kept figure, as the Money tab
  // and /today show it.
  function savedAnswer() {
    const dd = own();
    if (!dd) {
      return ownPage && signedIn() ? NOT_LOADED
        : `Once you're signed in, the console's **Money** tab and the Simple view count the food kept: each closed alert with the food recorded as kept, at an estimate of what a typical fridge or freezer of each kind holds. [See it live](/demo)`;
    }
    const roi = dd.roi || {};
    const month = dd.this_month || {};
    const usd0 = (v) => `$${Math.round(Number(v)).toLocaleString("en-US")}`;
    if (roi.loss_avoided_usd) {
      // What it is made of (3.46.0): "about $4,000, 8.9× the subscription"
      // beside one kept alert read as inflated. Each alert where the food
      // was kept, at what a typical unit of its kind holds; an estimate,
      // never a count of this business's stock.
      const kept = (Array.isArray(roi.detail) ? roi.detail : []).filter((r) => r && r.caught_failure && r.loss_avoided_usd);
      const parts = kept.length ? Object.values(kept.reduce((acc, r) => {
        const k = `${r.loss_avoided_usd}|${r.stock_kind || ""}`;
        acc[k] = acc[k] || { n: 0, usd: r.loss_avoided_usd, kind: r.stock_kind };
        acc[k].n += 1;
        return acc;
      }, {})).map((x) => `${count(x.n, "alert")} × ${usd0(x.usd)}${x.kind ? `, what a typical ${words(x.kind)} holds` : ""}`) : [];
      const basis = parts.length ? parts.join("; ") : `${count(roi.quantified_saves, "closed alert")} with the food recorded as kept, at what a typical fridge or freezer of that kind holds`;
      return `**An estimate: about ${usd0(roi.loss_avoided_usd)} of food kept in the last ${roi.period_days || 30} days.** It is ${basis}, counted for each alert closed with the food recorded as kept. It is not a count of your own stock, and alerts where the food was thrown away or nobody said count nothing.`;
    }
    if (month.food_usd) return `**An estimate: about ${usd0(month.food_usd)} of food kept this month**, at what a typical fridge or freezer of each kind holds, for each alert closed with the food recorded as kept. It is not a count of your own stock.`;
    return "Nothing counted yet: the figure is the food recorded as **kept** on closed alerts, and there hasn't been one in the last 30 days. No alert is a good month.";
  }
  // "Is anything about to go wrong?": the forecast's own figure on each
  // unit (hours_until_breach), as /today's "Heading the wrong way".
  const SOON_HOURS = 6;
  function forecastAnswer() {
    const dd = own();
    const what = `On plans with the forecast, ${F.appShort} fits a trend line to each unit's recent readings and warns when one is drifting toward its limit, before it gets there.`;
    if (!dd) return ownPage && signedIn() ? NOT_LOADED : `${what} It comes with Growth. [Compare plans](/pricing)`;
    if (dd.entitlements && dd.entitlements.predictive_forecasting === false) return `${what} Your plan doesn't include it; Growth does. Alerts still go out the moment a unit stays out of range.`;
    const units = Array.isArray(dd.sensors) ? dd.sensors : [];
    const out = units.filter((u) => stateOf(u).state in URGENCY && stateOf(u).state !== "offline" && stateOf(u).state !== "waiting_first");
    const soon = units.filter((u) => !out.includes(u) && !["offline", "waiting_first"].includes(stateOf(u).state) && u.hours_until_breach != null && Number(u.hours_until_breach) <= SOON_HOURS)
      .sort((a, b) => Number(a.hours_until_breach) - Number(b.hours_until_breach));
    const hours = (h) => (h < 1 ? "within the hour" : `in about ${count(Math.round(h), "hour")}`);
    const lines = [soon.length
      ? `**Heading the wrong way:**\n${soon.slice(0, 5).map((u) => `- **${unitName(u)}** ${degrees(u.last_temperature_display, u, dd)}: at this rate it passes its limit ${hours(Number(u.hours_until_breach))}`).join("\n")}`
      : `**Nothing is heading for trouble:** no unit is drifting toward its limit fast enough to pass it in the next ${SOON_HOURS} hours.`];
    if (out.length) lines.push(`${out.length === 1 ? `**${unitName(out[0])}** is` : `${out.length} units are`} already out of range: that's an alert, not a forecast. Ask **Which fridges need me?**`);
    return lines.join("\n\n");
  }
  // "How many fridges at Old Mill?" / "at each location": the page's own
  // count. A site is named by the words its name doesn't share with the
  // others ("Old Mill" in "Juniper Old Mill").
  function sitesAnswer(ctx) {
    const dd = overview();
    if (!dd) return NOT_LOADED;
    // 3.55.0: "which site has the most fridges", "which units are freezers".
    if (siteRank32(said(ctx))) return siteRankAnswer32(ctx);
    if (kindList32(said(ctx))) return kindListAnswer32(ctx);
    const units = Array.isArray(dd.sensors) ? dd.sensors : [];
    const typed = ctx && typeof ctx.label === "string" ? ctx.label : "";
    const asked = wordsIn(typed);
    const names = [...new Set(units.map((u) => u.site_name).filter(Boolean))];
    (Array.isArray(dd.sites) ? dd.sites : []).forEach((x) => { if (x && x.name && !names.includes(x.name)) names.push(x.name); });
    const counts = names.map((name) => ({ name, n: units.filter((u) => u.site_name === name).length }));
    const shared = (w) => names.length > 1 && names.every((nm) => wordsIn(nm).includes(w));
    const named = counts.filter((c) => wordsIn(c.name).some((w) => !shared(w) && asked.includes(w)));
    const noun = (n) => (n === 1 ? "fridge or freezer" : "fridges and freezers");
    if (named.length) return named.map((c) => `**${words(c.name)}**: ${c.n} ${noun(c.n)}.`).join("\n");
    // 3.51.0: a place this account hasn't got is said so, never "0".
    const scope = scopeOf(typed, dd);
    if (scope.unknown || scope.ambiguous.length) return notHere(scope, dd);
    if (!units.length && !counts.length && !locationsAsked(typed)) return `**You have no fridges or freezers yet**, and no locations. **Add a fridge or freezer** on the ${onConsole ? "" : "console's "}**Fridges** tab adds the first.`;
    // 3.51.0: "how many locations do we have": the count and the names.
    if (locationsAsked(typed) || /\b(?:locations?|sites?|branch(?:es)?|restaurants?|kitchens?|places)\b/i.test(typed) && !/\b(?:fridges?|freezers?|units?|sensors?)\b/i.test(typed)) {
      const more = /\b(?:more than one|several|multiple)\b/i.test(typed) && yesNoAsked(typed);
      if (!counts.length) return `**${more ? "No: n" : "N"}o locations are set up yet**${units.length ? `: your ${count(units.length, "unit")} ${units.length === 1 ? "isn't" : "aren't"} at one` : ""}. An owner adds one on the ${onConsole ? "" : "console's "}**Setup** tab, under **Your locations**.`;
      const yes = more ? (counts.length > 1 ? "Yes: " : "No: ") : "";
      return `**${yes}${count(counts.length, "location")}${counts.length > 1 ? `: ${listed(counts.map((c) => words(c.name)))}` : `: ${words(counts[0].name)}`}.**\n${counts.map((c) => `- ${words(c.name)}: ${c.n} ${noun(c.n)}`).join("\n")}`;
    }
    if (!counts.length) return `**${units.length} ${noun(units.length)}**, all at one location.`;
    const loose = units.filter((u) => !u.site_name).length;
    return `**${units.length} ${noun(units.length)} across ${count(counts.length, "location")}:**\n${counts.map((c) => `- ${words(c.name)}: ${c.n}`).join("\n")}${loose ? `\n- Not at a location yet: ${loose}` : ""}`;
  }
  // "What is a sensor key?"
  const SENSOR_KEY = () => `A sensor key is the password one sensor uses to send its readings to ${F.appShort}. Each fridge or freezer gets its own when you add it, shown once: **Connect your sensor** fills it in for your brand, and it can only send readings for that one unit. Lost it? Press **New key** on the unit's card: a new one is made and the old one stops working. It is not the key for other software (under Advanced), which speaks for the whole account.`;

  // ---------------------------------------------------------------- 3.41.0
  //
  // After the trial, a second location, the alert wait, taking someone
  // off the account, and a new phone number: each from what the console
  // really has, with no key.
  // "What happens after the trial?": the licence's grace (auth.LICENCE_GRACE_DAYS).
  function trialAfterAnswer(ctx) {
    const dd = own();
    const acct = (dd && dd.account) || {};
    const onIt = Boolean(dd && (acct.on_trial || (dd.subscription && dd.subscription.plan === "trial")));
    if (dd && !onIt) {
      const month = dd.subscription && Number(dd.subscription.monthly_total_usd) > 0 ? `, ${usd(dd.subscription.monthly_total_usd)} a month` : "";
      return `You're past the free trial: you're on ${words((dd.subscription || {}).plan_name) || "a paid plan"}${month}. Your plan and bills are on the console's **Money** tab.`;
    }
    const day = onIt && acct.expires_at ? dayWords(acct.expires_at) : "";
    const grace = fig(F.graceDays, "14");
    // 3.54.0: "will I be charged automatically after 14 days": No, first.
    if (autoCharge31(said(ctx))) {
      return [`**No: nothing is charged by itself when the free trial ends.** The trial takes no card, and nothing moves you onto a paid plan unless you choose one${dd ? ` on the ${onConsole ? "" : "console's "}**Money** tab` : ""}; even then each bill says how to pay, and is paid when you pay it.`,
        `After the trial your fridges are still watched, alerts and all, for ${grace} more days while you decide; then alerts stop until you choose a plan.${dd ? "" : " [Start a free trial](/signup)"}`].join("\n\n");
    }
    // 3.52.0: "what if I never pick a plan", "day 15 of the trial".
    if (noPlanAsked(said(ctx))) {
      const day15 = /\bday (?:15|fifteen)\b/i.test(said(ctx));
      return [
        `**${day15 ? `Day ${Number(fig(F.trialDays, "14")) + 1} is the first day after the free trial: n` : "N"}othing is billed, and your fridges are still watched, alerts and all, for ${grace} more days; then alerts stop until you choose a plan.**`,
        `Nothing moves you onto a plan by itself, and nothing is deleted: the readings, the alerts and the record stay.${day ? ` Your trial ends on **${day}**.` : ""}`,
        `To carry on, choose a plan on the ${onConsole ? "" : "console's "}**Money** tab: Starter, $${fig(F.fromPrice, "59")} a month, for one café or shop with up to ${fig(F.starterUnits, "3")} fridges or freezers; or Growth, $${fig(F.restaurantPrice, "149")} a month a location, with phone calls.${ownPage && signedIn() ? "" : " [Start a free trial](/signup)"}`,
      ].join("\n\n");
    }
    // 3.50.0: "what will it cost per month after the trial" leads with
    // the prices, then what happens at the end.
    if (/\bhow much\b|\bho?w much\b|\bcosts?\b|\bprices?\b|\bpay\b|\bcharge\w*|\bper month\b|\ba month\b|\bmonthly\b/i.test(said(ctx))) {
      return [
        `**After the free trial: Starter, $${fig(F.fromPrice, "59")} a month, for one café or shop with up to ${fig(F.starterUnits, "3")} fridges or freezers; or Growth, $${fig(F.restaurantPrice, "149")} a month a location, up to ${fig(F.unitsPerLocation, "10")} units there and $${fig(F.extraUnit, "15")} a month for each past that, with phone calls.** Sensors are bought separately.`,
        `${day ? `Your trial ends on **${day}**. ` : ""}Nothing is billed until you choose a plan on the ${onConsole ? "" : "console's "}**Money** tab; nothing moves you onto one by itself. If you don't choose, your fridges are still watched, alerts and all, for ${grace} more days, then alerts stop until you do.${ownPage && signedIn() ? "" : " [See all prices](/pricing)"}`,
      ].join("\n\n");
    }
    return [
      `${day ? `Your trial ends on **${day}**: then` : "When it ends,"} nothing is billed, and your fridges are still watched, alerts and all, for ${grace} more days while you decide. After that, alerts stop until you choose a plan. Nothing is deleted: the readings, the alerts and the record stay.`,
      `Nothing moves you to a paid plan by itself.`,
      `To carry on, choose a plan on the console's **Money** tab: Starter, $${fig(F.fromPrice, "59")} a month, for one café or shop with up to ${fig(F.starterUnits, "3")} fridges or freezers; or Growth, $${fig(F.restaurantPrice, "149")} a month a location, with phone calls.${ownPage && signedIn() ? "" : " [Start a free trial](/signup)"}`,
    ].join("\n\n");
  }
  // "Can I add a second location?": Your locations (Setup), and what it
  // costs on each plan (sites.py: Starter covers one, and asks first).
  // 3.48.0: "do I need a separate account for each site?" is a "No".
  function addSiteAnswer(ctx) {
    const dd = own();
    const plan = dd && dd.subscription ? dd.subscription.plan : "";
    const separate = /\b(?:separate|another|second|new|different|own|extra)\s+(?:accounts?|log ?ins?|sign[\s-]?ups?|subscriptions?|consoles?)\b|\bonly (?:one|a single) (?:location|site)\b|\bone (?:location|site) only\b/i.test(said(ctx));
    const how = `${separate ? "No: one account takes every location." : "Yes."} On the console's **Setup** tab, open **Your locations**, type the new one's name and press **Add site**.`;
    const price = `On Growth a restaurant pays $${fig(F.restaurantPrice, "149")} a month a location, for up to ${fig(F.unitsPerLocation, "10")} fridges and freezers there; each one past that is $${fig(F.extraUnit, "15")} a month.`;
    if (plan === "starter") return `${how} Starter covers one location: a second asks you to move to Growth first, and nothing is charged for typing a name. ${price}`;
    if (plan === "trial") return `${how} The free trial takes as many locations as you like, with up to ${fig(F.trialUnits, "5")} sensors in all. After it: ${price}`;
    if (dd) return `${how} ${price}${dd.sites && dd.sites.length ? ` You have ${count(dd.sites.length, "location")} now.` : ""}`;
    return `${how.replace(/^(No: one account takes every location\.|Yes\.) On the console's/, "$1 Once you've signed up, on the console's")} ${price} Starter, $${fig(F.fromPrice, "59")} a month, covers one location. [Work out your price](/pricing#calc-title)`;
  }
  // "Can I change the alert wait to 30 minutes?": the unit card's Alert wait.
  function waitAnswer(ctx) {
    const typed = ctx && typeof ctx.label === "string" ? ctx.label : "";
    // 3.55.0: "does it alert at once if the fridge is really hot": yes, past the at-once step.
    if (atOnce32(typed)) {
      const c = scaleNow() === "C";
      const step = c ? `${toCDiff(fig(F.alertAtOnceDegrees, "15"))}°C (${fig(F.alertAtOnceDegrees, "15")}°F)` : `${fig(F.alertAtOnceDegrees, "15")}°F`;
      return `**Yes: a reading ${step} or more past its limit alerts at once, with no wait.** Below that, a fridge must stay out of range for ${fig(F.alertAfterFridge, "20")} minutes and a freezer for ${fig(F.alertAfterFreezer, "30")} before anyone is texted, so a door opened for a minute wakes nobody. Each unit's wait is changed with **Alert wait** on its card.`;
    }
    // 3.48.0: "is the alert wait fixed?" is a "No".
    const fixedAsked = /\bfixed\b|\bset in stone\b|\bthe same for (?:all|every)\b|\bcan(?:'|’)?t (?:be )?chang\w*|\bpermanent\b/i.test(typed);
    const mins = (/\b(\d{1,4})\s*(?:min(?:ute)?s?|m)\b/i.exec(typed) || [])[1];
    const pick = mins ? `pick **${mins} min**${[0, 5, 10, 20, 30, 60].includes(Number(mins)) ? "" : " (or type it)"}` : "pick a time or type any number of minutes";
    // 3.53.0: "what's the alert wait on freezers": the figures first.
    if ((/\bwhat(?:'s| is)\b|\bhow long\b|\bwhat wait\b/i.test(typed) || alertWait31(typed)) && !/\bchang\w*|\bset\b|\bmake\b|\bto \d+\b|\bcan i\b/i.test(typed) && !fixedAsked) {
      const fz = /\bfreezers?\b/i.test(typed) && !/\bfridges?\b/i.test(typed);
      const lead = fz ? `**A freezer waits ${fig(F.alertAfterFreezer, "30")} minutes out of range before anybody is texted** (a food fridge ${fig(F.alertAfterFridge, "20")}).`
        : `**A food fridge waits ${fig(F.alertAfterFridge, "20")} minutes out of range before anybody is texted, and a freezer ${fig(F.alertAfterFreezer, "30")}.**`;
      return [`${lead} A reading ${fig(F.alertAtOnceDegrees, "15")}°F or more past the limit is sent at once, so a door opened for a minute wakes nobody.`,
        `Each unit has its own: **Alert wait** on its card${onConsole ? "" : " in the console"} (the **Fridges** tab) changes it; an owner or operator can.`].join("\n\n");
    }
    return [
      `${fixedAsked ? "No: each unit has its own, and you can change it." : "Yes."} Press **Alert wait** on the unit's card${onConsole ? "" : " in the console"} (the **Fridges** tab), ${pick}, and press **Save**. Each unit has its own wait: a food fridge starts at ${fig(F.alertAfterFridge, "20")} minutes and a freezer at ${fig(F.alertAfterFreezer, "30")}, and **Use the usual** puts it back.`,
      `However long the wait, a reading ${fig(F.alertAtOnceDegrees, "15")}°F or more past the limit is sent at once. An owner or operator can change it; Pilot doesn't change it for you.`,
    ].join("\n\n");
  }
  // "Remove Theo from the account": both places, on the Team tab.
  const PEOPLE_HERE = `${onConsole ? window.location.pathname + (window.location.search || "") : "/console?view=full"}#people`;
  function personNamed(text) {
    const m = /\b(?:remove|delete|kick out|get rid of|take|disable|revoke|block|stop)\s+([A-Z][a-z]+)\b|\b([A-Z][a-z]+)(?:'s|’s)\s+(?:phone|mobile|cell|number)\b/.exec(String(text || ""));
    const name = m ? (m[1] || m[2]) : "";
    return /^(?:The|A|An|My|Our|This|That|It|Him|Her|Them|Someone|Somebody|Pilot)$/.test(name) || name === F.appShort ? "" : words(name);
  }
  function removeAnswer(ctx) {
    const typed = said(ctx);
    const people = knownPeople();
    const known = (typed.match(/\b[a-z][a-z'’]+\b/gi) || []).map((w) => people.get(w.replace(/(?:'|’)s$/i, "").toLowerCase())).find(Boolean);
    const who = personNamed(ctx && ctx.label) || known || "them";
    const owner = ownPage && signedIn();
    // 3.52.0: "take Ade off the alert list" is that step alone.
    if (ALERT_LIST_OFF.test(typed) && !SIGN_IN_OFF.test(typed)) {
      return [
        `**To take ${who} off the alert list: press Remove beside ${who === "them" ? "the name" : who} under Who gets alerts** on the ${owner && onConsole ? "" : "console's "}**Team** tab (an owner or operator can). ${who === "them" ? "They stop" : `${who} stops`} getting alert texts and calls at once.`,
        `Only for a while? **Mute** beside the name stops texts and calls until **Unmute**. Pilot doesn't remove people for you.${owner ? ` [Open Who gets alerts](${TEAM_LINK})` : ""}`,
      ].join("\n\n");
    }
    return [
      `Two places, both on the ${owner ? "" : "console's "}**Team** tab:`,
      `- To stop alert texts and calls to ${who}: press **Remove** beside the name under **Who gets alerts**.`,
      `- To stop ${who} signing in: press **Remove** beside the name under **People who can sign in** (an owner can). The sign-in stops at once; what they did stays in the record.`,
      "",
      `Pilot doesn't remove people for you.${owner ? ` [Open People who can sign in](${PEOPLE_HERE})` : ""}`,
    ].join("\n");
  }
  // "How do I change Priya's phone number?": Change number, on Who gets alerts.
  // phones.COUNTRIES from Pilot's script tag (main.pilot_facts):
  // "code|name|dial|trunk|shortest|longest" rows joined by ";".
  const PHONE_TABLE = (() => {
    const out = {};
    String(F.phoneCountries || "").split(";").forEach((row) => {
      const [code, name, dial, trunk, lo, hi] = row.split("|");
      if (code && dial) out[code] = { name, dial, trunk: trunk || "", lo: Number(lo), hi: Number(hi) };
    });
    return out;
  })();
  // The same steps as phones.normalize (3.50.0): a number with + (or 00)
  // drops a written trunk "(0)" and is kept as +digits; one without is
  // read in the country, its trunk prefix dropped. {ok, number} or
  // {ok: false, why}.
  function phoneNormal(raw, code) {
    const text = String(raw || "").trim();
    const c = PHONE_TABLE[code];
    let plus = text.startsWith("+");
    let digits = text.replace(/\(0\)/g, "").replace(/\D/g, "");
    if (!plus && digits.startsWith("00")) { plus = true; digits = digits.slice(2); }
    if (plus) {
      const dial = Object.values(PHONE_TABLE).map((x) => x.dial).sort((a, b) => b.length - a.length).find((dd) => digits.startsWith(dd));
      const home = dial && Object.values(PHONE_TABLE).find((x) => x.dial === dial && x.trunk === "0");
      if (home && digits.slice(dial.length).startsWith("0")) digits = dial + digits.slice(dial.length + 1);
      if (digits.length < 7 || digits.length > 15 || digits.startsWith("0")) return { ok: false, why: "it isn't a whole number after the + (the country code, then 7 to 15 digits in all)" };
      return { ok: true, number: `+${digits}` };
    }
    if (!c) return { ok: false, why: "" };
    let national = digits;
    if (c.trunk && national.startsWith(c.trunk) && national.length - c.trunk.length >= c.lo) national = national.slice(c.trunk.length);
    else if (national.startsWith(c.dial) && national.length - c.dial.length >= c.lo && national.length - c.dial.length <= c.hi) national = national.slice(c.dial.length);
    if (national.length < c.lo || national.length > c.hi || national.startsWith("0")) return { ok: false, why: `it isn't a whole number in ${theName(c.name)}` };
    return { ok: true, number: `+${c.dial}${national}` };
  }
  // phones.display: "+44 7700 900123", "+1 312 555 0142".
  function phoneShown(number) {
    const digits = String(number || "").replace(/\D/g, "");
    const dial = Object.values(PHONE_TABLE).map((x) => x.dial).sort((a, b) => b.length - a.length).find((dd) => digits.startsWith(dd)) || digits.slice(0, 2);
    const rest = digits.slice(dial.length);
    if (dial === "1" && rest.length === 10) return `+1 ${rest.slice(0, 3)} ${rest.slice(3, 6)} ${rest.slice(6)}`;
    if (dial === "44" && rest.length === 10) return `+44 ${rest.slice(0, 4)} ${rest.slice(4)}`;
    // 3.55.0: +971 50 123 4567 (a mobile), +971 4 123 4567 (a landline), as phones.display.
    if (dial === "971" && rest.length === 9) return `+971 ${rest.slice(0, 2)} ${rest.slice(2, 5)} ${rest.slice(5)}`;
    if (dial === "971" && rest.length === 8) return `+971 ${rest.slice(0, 1)} ${rest.slice(1, 4)} ${rest.slice(4)}`;
    const sizes = { 7: [3, 4], 8: [4, 4], 9: [3, 3, 3], 10: [3, 3, 4], 11: [3, 4, 4], 12: [4, 4, 4] }[rest.length];
    const groups = [];
    if (sizes) { let at = 0; sizes.forEach((n) => { groups.push(rest.slice(at, at + n)); at += n; }); } else for (let i = 0; i < rest.length; i += 4) groups.push(rest.slice(i, i + 4));
    return [`+${dial}`].concat(groups.filter(Boolean)).join(" ");
  }
  const theName = (name) => (/^(?:United |Netherlands|Philippines|Czech Republic)/.test(name) ? `the ${name}` : name);
  const PHONE_IN_TEXT = /(?:\+|\b00)?\(?\d[\d\s().-]{5,}\d/;
  // The business's own country for numbers (phones.default_country): the
  // one saved at sign-up, else its sign-up number's, else the US.
  function accountCountry(dd) {
    const t = (dd && dd.tenant) || {};
    if (t.country && PHONE_TABLE[t.country]) return t.country;
    const phone = String(t.contact_phone || "").replace(/[^\d+]/g, "");
    if (phone.startsWith("+1")) return "US";
    if (phone.startsWith("+")) {
      const hit = Object.entries(PHONE_TABLE).filter(([, x]) => phone.slice(1).startsWith(x.dial));
      if (hit.length === 1) return hit[0][0];
    }
    return PHONE_TABLE.US ? "US" : "";
  }
  function numberCheck(typed) {
    const m = PHONE_IN_TEXT.exec(String(typed || ""));
    if (!m || !Object.keys(PHONE_TABLE).length) return "";
    const raw = m[0].trim();
    const dd = own();
    const home = dd ? accountCountry(dd) : "";
    const said = `**${raw.replace(/[*_`]/g, "")}**`;
    // 3.51.0: Yes or No first, then what it is saved as, or why it is
    // refused and which country to pick.
    const team = `on the ${onConsole ? "" : "console's "}**Team** tab`;
    // 3.55.0: a country named with it ("050 123 4567 for dubai"): read there.
    const named = countryNamed32(typed);
    if (named && PHONE_TABLE[named] && !/^(?:\+|00)/.test(raw)) {
      const r = phoneNormal(raw, named);
      const land = theName(PHONE_TABLE[named].name);
      if (r.ok) return `**Yes: pick ${land} (+${PHONE_TABLE[named].dial}) beside the number box, and ${said.replace(/\*\*/g, "")} is saved as ${phoneShown(r.number)}**, as it will be texted. The line under the box says "We'll text ${phoneShown(r.number)}" before anything is saved.`;
      return `**No: ${said.replace(/\*\*/g, "")} isn't a whole number in ${land}**: ${r.why || "check the digits"}. Check the digits, or type it with + and its country code.`;
    }
    if (/^(?:\+|00)/.test(raw)) {
      const r = phoneNormal(raw, home || "US");
      if (!r.ok) return `**No: ${said.replace(/\*\*/g, "")} would be refused**: ${r.why}. Type it with + and its country code, for example +44 7700 900123.`;
      const digits = r.number.slice(1);
      const dial = Object.values(PHONE_TABLE).map((x) => x.dial).sort((a, b) => b.length - a.length).find((dd) => digits.startsWith(dd));
      const lands = Object.entries(PHONE_TABLE).filter(([, x]) => x.dial === dial);
      const shown = phoneShown(r.number);
      if (lands.length === 1) {
        const land = theName(lands[0][1].name);
        return `**Yes: pick ${land} (+${dial}) beside the number on the ${onConsole ? "" : "console's "}Team tab, or keep the +${dial} as typed: it is saved as ${shown}**, as it will be texted. The line under the box says "We'll text ${shown}" before anything is saved.`;
      }
      return `**Yes: it has its country code (+${dial}), so it is saved as ${shown}**, as it will be texted, whatever country is picked. The line under the box says "We'll text ${shown}" before anything is saved.`;
    }
    if (home) {
      const r = phoneNormal(raw, home);
      const name = theName(PHONE_TABLE[home].name);
      if (r.ok) return `**Yes: read in ${name} (your business's country, which the box starts on), ${said.replace(/\*\*/g, "")} is saved as ${phoneShown(r.number)}**, as it will be texted. The line under the box says "We'll text ${phoneShown(r.number)}" before anything is saved; if it's a number from another country, pick that one beside the box first.`;
      const elsewhere = Object.keys(PHONE_TABLE).filter((code) => code !== home && phoneNormal(raw, code).ok);
      const gb = elsewhere.includes("GB") ? "GB" : elsewhere[0];
      return `**No, not as typed: ${said.replace(/\*\*/g, "")} would be refused**, because your business's country is **${name}**, and ${phoneNormal(raw, home).why || "it isn't a number there"}. Pick its own country beside the number box ${team}${gb ? ` (in ${theName(PHONE_TABLE[gb].name)} it would be saved as **${phoneShown(phoneNormal(raw, gb).number)}**)` : ""}, or type it with + and its country code.`;
    }
    const fits = Object.keys(PHONE_TABLE).filter((code) => phoneNormal(raw, code).ok);
    const pick = fits.includes("GB") ? "GB" : fits.includes("US") ? "US" : fits[0];
    if (!pick) return `${said} isn't a whole mobile number in any country the box offers: check the digits, or type it with + and its country code.`;
    return `It depends on the country picked beside the number box: in **${theName(PHONE_TABLE[pick].name)}**, ${said} is saved as **${phoneShown(phoneNormal(raw, pick).number)}**${fits.length === 1 ? ", and in no other country the box offers is it a whole number" : ""}. The box starts on your time zone's country, and the line under it says the number as it will be texted before anything is saved.`;
  }
  function numberAnswer(ctx) {
    const checked = numberCheck(said(ctx));
    if (checked) {
      return `${checked}\n\nNumbers are added under **Who gets alerts** on the ${onConsole ? "" : "console's "}**Team** tab, with the country beside the box; **Change number** beside a name changes one. Then press **Send a test alert** to check it arrives.${ownPage && signedIn() ? ` [Open Who gets alerts](${TEAM_LINK})` : ""}`;
    }
    const who = personNamed(ctx && ctx.label);
    const add = who ? "" : `To add someone: under **Who gets alerts**, pick the country beside the number box (it starts on your business's own), then type the mobile as you'd dial it at home: **07700 900123** in the UK is saved as **+44 7700 900123**. Under the box it says the number as it will be texted ("We'll text +44 7700 900123"), and a number that can't be made whole is refused with why. A number typed with + and its country code is saved with its digits run together, +447700900123, and shown spaced.\n\n`;
    return `${add}Under **Who gets alerts** on the ${onConsole ? "" : "console's "}**Team** tab, press **Change number** beside ${who || "the name"} and type the new mobile (with + and its country code, or as dialled in the country picked under **Add who gets alerts**). ${who || "They"} keep${who ? "s" : ""} the same place in the call order. Then press **Send a test alert** to check it arrives.${ownPage && signedIn() ? ` [Open Who gets alerts](${TEAM_LINK})` : ""}`;
  }

  // ---------------------------------------------------------------- 3.42.0
  //
  // Quiet hours, recording the food, fees, how long data is kept, how
  // fast a text comes, paying yearly, HACCP, a sensor with no readings,
  // another sign-in, removing a unit and a flat battery: each from what
  // the console and the plan figures really have, with no key.
  const said = (ctx) => (ctx && typeof ctx.label === "string" ? ctx.label : "");
  // "How do I stop getting texts at 3am?": what exists (oncall.py, the
  // Team tab), never "Yes, on plans with calls".
  // 3.48.0: "mute Priya for tonight" names the person and the button
  // first; Pilot doesn't mute anyone itself.
  const QUIET = (ctx) => (quietSetAsked(said(ctx)) ? quietSetAnswer(ctx) : quietWho31(said(ctx)) && quietOfAnswer(said(ctx)) ? quietOfAnswer(said(ctx)) : quietNowAsked(said(ctx)) && quietNowAnswer() ? quietNowAnswer() : [
    ...((() => {
      const m = /\b(?:mute|silence|unmute)\s+([A-Z][a-z'’]+|[a-z][a-z'’]+)\b/i.exec(said(ctx));
      const name = m && !NOT_A_PERSON.has(m[1].toLowerCase()) && !/^(?:texts?|alerts?|calls?|notifications?|everyone|everybody|all|them|him|her|the|my|our|alarms?)$/i.test(m[1])
        ? `${m[1][0].toUpperCase()}${m[1].slice(1).toLowerCase()}` : "";
      return name ? [`Pilot doesn't mute anyone itself. To stop texts to ${name} tonight: press **Mute** beside ${name} under **Who gets alerts** on the ${onConsole ? "" : "console's "}**Team** tab, and **Unmute** in the morning. Or give ${name} **quiet hours**, so ${name} is texted only if nobody else would be.\n`] : [];
    })()),
    ...((() => {
      // 3.51.0: "does anyone have quiet hours?", from Who gets alerts.
      if (!/\b(?:do we have|does anyone|has anyone|anyone (?:got|have|has)|who has|who(?:'|’)s got|is there|are there|any|have we got|are any|set)\b[^?]*\bquiet hours?\b|\bquiet hours?\b[^?]*\b(?:set|on|anyone|who)\b/i.test(said(ctx))) return [];
      const list = ownPage && signedIn() ? alertListNow() : null;
      if (!list || !list.some((c) => "quiet" in c)) return [];
      const q = list.filter((c) => c.quiet);
      return [q.length ? `**${listed(q.map((c) => `${words(c.name)} (${words(c.quiet)})`))} ${q.length === 1 ? "has" : "have"} quiet hours.** Everyone else on **Who gets alerts** is texted at any hour.\n`
        : `**Nobody on Who gets alerts has quiet hours**, so whoever is on call is texted at any hour.\n`];
    })()),
    `Three ways, all on the ${onConsole ? "" : "console's "}**Team** tab:`,
    "- **Quiet hours** (under **On call now**): a person and the hours they are quiet, for example 11 PM to 6 AM. In them they are texted only if nobody else would be, and phoned last. An alert always reaches someone.",
    "- **A rotation** (also under **On call now**): people take turns by the day or the week, so only whoever is on call is texted. Anyone in no rotation is always on call.",
    "- **Mute** beside a name under **Who gets alerts**: no texts or calls to that person until you press **Unmute**.",
    "",
    `A door opened for a minute texts nobody: a fridge has to stay out of range for its wait first.${(onConsole || onToday) && signedIn() ? ` [Open On call now](${TEAM_LINK})` : ""}`,
  ].join("\n"));
  // "I threw the food away, how do I record that?": the alert's own
  // buttons (console.js foodAsk), and the closed alert waiting for them.
  function foodRecordAnswer() {
    const dd = ownPage && signedIn() ? overview() : null;
    const units = dd && Array.isArray(dd.sensors) ? dd.sensors : [];
    const waiting = dd ? (dd.incidents || []).filter((i) => i && i.state === "resolved" && !i.site_wide && i.food_question && i.food_question.ask_on_today) : [];
    const where = onToday ? "on the alert at the top of the page" : "on the alert (the **Alerts** tab, or at the top of the page)";
    const lines = [`When an alert closes, it asks one thing ${where}: **Food kept** or **Thrown away**. Press **Thrown away**, then **Add what was thrown away** for a line saying what went in the bin: it goes in the record and in the insurance pack.`];
    if (waiting.length) {
      const u = units.find((x) => x.sensor_id === waiting[0].sensor_id) || { sensor_id: waiting[0].sensor_id };
      lines.push(`**${unitName(u)}** is waiting for that answer now.`);
    } else if (dd && liveAlerts(dd).length) {
      lines.push("An alert is still open: press **It's fixed** once the unit is back in range, and the question comes up when it closes.");
    }
    lines.push(`Pressed the wrong one? Change it on the same alert.${ownPage && signedIn() ? "" : " [See a sample pack](/sample-insurance-pack)"}`);
    return lines.join("\n\n");
  }
  // "Is there a setup fee?", "any hidden fees?" (pricing.SETUP_FEE_PER_SITE_USD).
  const FEES = (ctx) => {
    if (ctx && alertCostAsked(said(ctx))) return ALERT_COST(ctx);
    const fee = Number(fig(F.setupFee, "0"));
    const yn = yesNoAsked(said(ctx));
    const which = eitherOr(said(ctx)) && !fee;
    return [
      `**${fee ? `${yn ? "Yes: a" : "A"} one-off setup fee of $${fee} a location, and no hidden fees.` : which ? "The monthly price only: there's no setup fee and no hidden fees." : "No setup fee, and no hidden fees."}** You pay the plan's monthly price: Starter $${fig(F.fromPrice, "59")} a month for one café or shop with up to ${fig(F.starterUnits, "3")} fridges or freezers, or Growth $${fig(F.restaurantPrice, "149")} a month a location, up to ${fig(F.unitsPerLocation, "10")} there and $${fig(F.extraUnit, "15")} a month for each one past that.`,
      "Alert texts are included, and so are the phone calls on plans with calls. The extras on the pricing page cost only if you switch them on, and a signed term's price rises 5% a year after its first year. Sensors are bought separately, from their makers.",
      withTrial("", "[See all prices](/pricing)"),
    ].filter(Boolean).join("\n\n");
  };
  // "How long do you keep my data?", "What happens to my data if I
  // cancel?": the privacy statement's "How long we keep things".
  const LEAVING = /\bcancel|\bleav(?:e|ing)\b|\bstop (?:paying|using)\b|\bquit\b|\bclose (?:my|our|the) account\b|\bdelete (?:my|our|the) account\b|\bafter (?:i|we)\b/i;
  const RETENTION = (ctx) => {
    const months = fig(F.keepReadingsMonths, "13"), days = fig(F.keepDetailDays, "30");
    const leave = `**If you cancel**, nothing is deleted: the service runs to the end of what you have paid for, and the record stays. An owner can press **Download everything** for one file with every record, or **Delete everything**, on the console's **Setup** tab. Bills already sent are kept, as the law asks.`;
    const lines = [
      `**Readings: ${months} months.** Every reading is kept in full for ${days} days, then each sensor's lowest, highest and average for each hour until it is ${months} months old. The readings around an alert are kept with the alert, in full.`,
      "**Alerts, what was done about them, bills and who did what** are kept while your account is open, for an inspector or an insurer.",
      leave,
      "[How long we keep things](/legal#privacy)",
    ];
    if (LEAVING.test(said(ctx))) lines.unshift(lines.splice(2, 1)[0]);
    return lines.join("\n\n");
  };
  // "How quickly will I get a text?" (domain.DISPATCH_SLA_SECONDS).
  const SPEED = () => `**Within ${fig(F.textWithinSeconds, "60")} seconds of the alert opening**, everyone on call is texted. The alert opens once a unit has stayed out of range for its wait (${fig(F.alertAfterFridge, "20")} minutes for a fridge, ${fig(F.alertAfterFreezer, "30")} for a freezer), so a door opened for a minute wakes nobody; a reading ${fig(F.alertAtOnceDegrees, "15")}°F or more past the limit alerts at once.\n\nOn plans with calls, if nobody answers within ${fig(F.callAfterMinutes, "10")} minutes, we phone. A sensor that goes quiet is a text after ${fig(F.offlineMinutes, "30")} minutes.`;
  // "Is there a yearly discount?" (pricing.yearly_terms).
  const YEARLY = (ctx) => {
    const paid = Number(fig(F.yearlyCharged, "10")), covered = Number(fig(F.yearlyCovered, "12"));
    const year = (v) => `$${(Number(v) * paid).toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
    const typed = said(ctx);
    // 3.53.0: the account's own saving, from its own bill.
    const dd = own();
    const sub = dd && dd.subscription;
    const planYear = /\b(?:starter|growth|pharmac\w*)\b/i.test(typed);
    if (!planYear && sub && !onTrialNow() && Number(sub.annual_total_usd) > 0 && /\b(?:we|i|our|my|us)\b/i.test(typed) && /\b(?:pay|paying|paid|spend|cost|bill\w*)\b/i.test(typed) && /\bhow much\b|\bwhat (?:do|does|is|are|will)\b|\btotal\b/i.test(typed) && !/\bsav\w*|\bcheaper\b/i.test(typed)) {
      const saved = Number(sub.yearly_total_usd) > 0 ? round2(Number(sub.annual_total_usd) - Number(sub.yearly_total_usd)) : 0;
      return [`**You pay ${usd(sub.monthly_total_usd)} a month, ${usd(sub.annual_total_usd)} over a year by the month.**${saved > 0 ? ` Paid yearly it would be ${usd(sub.yearly_total_usd)}, ${usd(saved)} less (${covered} months for the price of ${paid}).` : ""}`,
        `Bills and the plan are on the ${onConsole ? "" : "console's "}**Money** tab; **Switch to yearly at renewal** is under **Your agreement**.`].join("\n\n");
    }
    if (!planYear && sub && !onTrialNow() && Number(sub.annual_total_usd) > 0 && Number(sub.yearly_total_usd) > 0 && /\b(?:save|saving|savings|cheaper|less|difference|worth it)\b/i.test(typed)) {
      const saved = round2(Number(sub.annual_total_usd) - Number(sub.yearly_total_usd));
      return [`**Paying yearly would save you ${usd(saved)} a year**: your ${usd(sub.monthly_total_usd)} a month is ${usd(sub.annual_total_usd)} over 12 months, and paid yearly it is ${usd(sub.yearly_total_usd)} (${covered} months for the price of ${paid}).`,
        `An owner presses **Switch to yearly at renewal** under **Your agreement** on the ${onConsole ? "" : "console's "}**Money** tab: the switch starts when what you have paid for runs out, and the next bill is the year's.`].join("\n\n");
    }
    // A plan's price for a year asked: that figure first.
    const which = /\bstarter\b/i.test(typed) ? ["Starter", year(fig(F.fromPrice, "59")), ""] : /\bgrowth\b/i.test(typed) ? ["Growth", year(fig(F.restaurantPrice, "149")), " a location"]
      : /\bpharmac/i.test(typed) ? ["A pharmacy", year(fig(F.pharmacyPrice, "199")), ""] : null;
    if (which && /\b(?:per year|a year|yearly|annual\w*|for the year|each year|every year)\b/i.test(typed)) {
      return [`**${which[0]} paid yearly is ${which[1]} a year${which[2]}**: ${covered} months for the price of ${paid} (${count(covered - paid, "month")} free).${which[0] === "Growth" ? " A chain's discount comes off first." : ""}`,
        `Tick **Pay yearly** when you choose your plan on the console's **Money** tab. Paying by the month has no lock-in either.${signedIn() ? "" : " [See all prices](/pricing)"}`].join("\n\n");
    }
    return [
      `**${NEED_ASK.test(said(ctx)) || ONLY_ASK.test(said(ctx)) ? "No: monthly is fine. If you choose to pay yearly, you get" : "Yes: pay yearly and you get"} ${covered} months for the price of ${paid} (${count(covered - paid, "month")} free).** Starter is then ${year(fig(F.fromPrice, "59"))} a year, and Growth ${year(fig(F.restaurantPrice, "149"))} a year a location; a chain's discount comes off first.`,
      `Tick **Pay yearly** when you choose your plan on the console's **Money** tab. Paying by the month has no lock-in either.${signedIn() ? "" : " [See all prices](/pricing)"}`,
      // 3.49.0: already paying monthly, the agreement's own button.
      `Already paying monthly? An owner presses **Switch to yearly at renewal** under **Your agreement** on the **Money** tab: the switch starts when what you have paid for runs out, and the next bill is the year's.`,
    ].join("\n\n");
  };
  // "Is it HACCP compliant?": what it records, never a certificate.
  const HACCP = () => [
    `${F.appShort} keeps the temperature side of a HACCP plan: every reading, each time a unit went out of range and for how long, who was texted and who answered, what was done with the food (**Food kept** or **Thrown away**, with a note) and who reviewed it.`,
    `The **Log for an inspector** (the console's **Proof** tab) prints it for the dates you pick. It is a record, not a certificate, and it doesn't write your plan: your HACCP plan sets the limits, and **Change limit** on each unit's card matches them.${ownPage && signedIn() ? ` [Open the log for the last 7 days](${LOG_HERE})` : " [Start a free trial](/signup)"}`,
  ].join("\n\n");
  // "My sensor isn't showing readings": waiting for its first, or quiet.
  function noReadingsAnswer(ctx) {
    // 3.54.0: when a sensor counts as offline, the same for a visitor as
    // for an owner: the help page's 30 minutes, first.
    if (offlineWhen31(said(ctx))) {
      const d0 = own();
      const all = d0 && Array.isArray(d0.sensors) ? d0.sensors : [];
      const gone = all.filter((u) => stateOf(u).state === "offline");
      const now = d0 ? (gone.length ? ` Offline now: ${listed(gone.slice(0, 4).map((u) => `**${unitName(u)}**`))}.` : all.length ? " Every sensor here is reporting right now." : "") : "";
      return [`**After ${fig(F.offlineMinutes, "30")} minutes with no reading, a sensor counts as offline**: its card says so, and everyone on call is texted once that it has gone quiet, so a flat battery or a Wi-Fi drop never passes unnoticed.${now}`,
        `Until it reports again, check that fridge with a thermometer and write the reading down. [What to check](/help#sensor-offline)`].join("\n\n");
    }
    // 3.53.0: one that has gone offline: the help page's steps, in order.
    if (offlineStepsAsked(said(ctx)) && !/\bnew\b|\bfirst reading\b|\bwaiting\b|\bjust (?:added|connected|installed)\b|\bkeys?\b/i.test(said(ctx))) return OFFLINE_STEPS();
    const dd = ownPage && signedIn() ? overview() : null;
    const units = dd && Array.isArray(dd.sensors) ? dd.sensors : [];
    const waiting = units.filter((u) => stateOf(u).state === "waiting_first");
    const quiet = units.filter((u) => stateOf(u).state === "offline");
    const lines = [];
    if (waiting.length) lines.push(`Waiting for a first reading: ${listed(waiting.slice(0, 4).map((u) => `**${unitName(u)}**`))}.`);
    if (quiet.length) lines.push(`No signal now: ${listed(quiet.slice(0, 4).map((u) => `**${unitName(u)}**`))}.`);
    if (dd && !waiting.length && !quiet.length && units.length) lines.push("Every sensor here is sending readings right now.");
    // "I put the key in but nothing is showing" (3.45.0): the key is only
    // the first half; the card changes when a reading sent with it lands.
    if (/\bkeys?\b/i.test(said(ctx))) lines.push("The key on its own doesn't make a reading appear: the card changes when the sensor sends one with that key to the address **Connect your sensor** showed.");
    lines.push([
      "A new sensor shows **Waiting for its first reading** until one arrives. Check, in order:",
      "1. It is switched on and on your Wi-Fi (or its gateway is), as its maker says.",
      "2. It sends to the address and sensor key **Connect your sensor** showed for that unit. Each unit has its own key; **New key** on its card makes another.",
      "3. Give it a few minutes: some sensors send only every 5 or 10 minutes.",
    ].join("\n"));
    lines.push(`A sensor that sent before and stopped shows **No signal**: [what to check](/help#sensor-offline).${onConsole || onToday ? ` [Connect your sensor](${CONNECT})` : " [Step-by-step guides](/help/sensors)"}`);
    return lines.join("\n\n");
  }
  // "Can my manager have their own login?": People who can sign in
  // (accounts.invite_user), and a join code for an existing sign-in.
  const ADD_LOGIN = () => [
    `An owner adds them under **People who can sign in** on the ${onConsole ? "" : "console's "}**Team** tab: **Add someone**, with their name, email, a first password you give them, and a role.`,
    "- **Viewer**: sees everything, changes nothing.",
    "- **Operator**: also answers alerts, adds units and changes limits.",
    "- **Owner**: also the plan, the bills and who can sign in.",
    "",
    `They choose their own password when they first sign in. Someone who already has a ${F.appShort} sign-in joins with a join code instead: press the business name at the top of the console, then **Make a join code**. Alert texts are separate: that is **Who gets alerts**.${ownPage && signedIn() ? ` [Open People who can sign in](${PEOPLE_HERE})` : ""}`,
  ].join("\n");
  // "How do I remove a fridge?": the unit card's Remove.
  const REMOVE_UNIT = () => `Press **Remove** on the unit's card on the console's **Fridges** tab (an owner or operator can). It asks first, then its readings are deleted and its place on your plan is freed; an alert still open on it is closed. Pilot doesn't remove units for you.`;
  // "Make a proof report" (3.42.0): the proof of monitoring report
  // (proofreports.py), not the insurance pack after a loss.
  const PROOF_HERE = `${onConsole ? window.location.pathname + (window.location.search || "") : "/console?view=full"}#proof-report`;
  // When this business's monitoring began (3.50.0): its first unit's
  // first day, from the overview; null when the page can't say.
  // 3.51.0: the overview's watched_since (proofreports.watching_began,
  // the same rule as the report's "Watched since"), said on the
  // business's clock: Pilot said Nov 22 beside the report's Nov 21.
  function watchedSince(dd) {
    const own = dd && dd.watched_since ? Date.parse(dd.watched_since) : NaN;
    if (Number.isFinite(own)) return own;
    const times = (dd && Array.isArray(dd.sensors) ? dd.sensors : []).map((u) => Date.parse(u && u.registered_at || "")).filter(Number.isFinite);
    return times.length ? Math.min(...times) : null;
  }
  // "Proof for my insurer for last month" with nothing watched then: says
  // so, and when monitoring began, never "No alert in October".
  function proofMonth(ctx) {
    const dd = own();
    const m = monthIn(said(ctx).toLowerCase(), new Date());
    if (!dd || !m || !m.name) return "";
    const began = watchedSince(dd);
    if (began === null) return "";
    const zone = zoneNow(dd);
    const day = dayOn(new Date(began).toISOString(), zone);
    const monthName = `${m.name} ${new Date(m.since).getFullYear()}`;
    if (began >= m.until) {
      return `**There's no data for ${monthName}: monitoring began on ${day}**, so a report for ${m.name} would have nothing in it to show an insurer. The first month with readings is ${(() => { try { return new Date(began).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: zone || "UTC" }); } catch (_) { return new Date(began).toLocaleDateString("en-US", { month: "long", year: "numeric" }); } })()}: an owner can make its report on the **Proof** tab now (it says "so far" until the month ends) and send that.`;
    }
    if (began > m.since) {
      return `**Monitoring began on ${day}, part way through ${monthName}**, so its report covers ${day} onwards and says "Watched since" that day at the top, with the time online worked out over the days watched.`;
    }
    return "";
  }
  const PROOF = (ctx) => [
    ...(PROOF_SEE_ASK.test(said(ctx)) ? [`**${/\b(?:public|can anyone|can anybody|is it visible)\b/i.test(said(ctx)) && yesNoAsked(said(ctx)) ? "No: nobody" : "Nobody"} until you share its link.** Inside your business only an owner can make, open or list proof reports; an operator or viewer can't. Whoever you give the link and code to sees the report's check page: its headline figures and the business name, no readings and no names. Switch the link off on the ${onConsole ? "" : "console's "}**Proof** tab any time, and from then on it says so.`] : []),
    ...(PROOF_TRIAL_ASK.test(said(ctx)) && !PROOF_SEE_ASK.test(said(ctx)) ? [`**Yes: proof of monitoring works on the free trial too**, once a sensor has sent readings; a report covers the month so far.`] : []),
    ...(proofMonth(ctx) ? [proofMonth(ctx)] : []),
    `**The proof of monitoring report.** An owner makes it on the ${onConsole ? "" : "console's "}**Proof** tab, under **Proof of monitoring**: pick the location (or every location) and the month, press **Make the report**, then share its link and code with your insurer, or **Open** it to print or save as a PDF.`,
    "It shows your insurer how much of the month each sensor was watched and online, every temperature alert and how fast it was answered (by role, never a name), the longest gap in data, and who gets alerted. It carries a code and a link the insurer can check at /verify; nobody sees it until you share the link, and you can switch the link off.",
    `After a loss, the **insurance pack** is the one for a claim.${ownPage && signedIn() ? ` [Open Proof of monitoring](${PROOF_HERE})` : " [Start a free trial](/signup)"}`,
  ].join("\n\n");
  // "The sensor battery is dying" (records.Sensor.battery_low: 20% or less).
  function batteryAnswer(ctx) {
    const dd = ownPage && signedIn() ? overview() : null;
    const typed = said(ctx);
    // 3.55.0: "which fridge has the highest battery".
    if (dd && batteryTop32(typed)) {
      const kind = /\bfreezers?\b/i.test(typed) ? "freezer" : /\bfridges?\b/i.test(typed) && !/\bunits?\b|\bsensors?\b/i.test(typed) ? "fridge" : "";
      const pool = (dd.sensors || []).filter((u) => u && u.battery_percent != null && (!kind || kindOf(u) === kind));
      if (pool.length) {
        const best = Math.max(...pool.map((u) => Math.round(Number(u.battery_percent))));
        const top = pool.filter((u) => Math.round(Number(u.battery_percent)) === best);
        return `**The highest battery${kind ? ` of the ${kind}s` : ""} is ${best}%: ${listed(top.map((u) => unitName(u)))}.** A battery counts as low at 20% or less; ask **lowest battery?** for the one to change first.`;
      }
    }
    const every = dd && Array.isArray(dd.sensors) ? dd.sensors : [];
    // 3.54.0: a unit or a place named, the lowest, or how many: from the
    // page's own readings ("nr of sensors with low batt" got "20").
    const scope = dd && typed ? scopeOf(typed, dd) : null;
    if (scope && (scope.unknown || scope.ambiguous.length)) return notHere(scope, dd);
    const pool = scope && scope.units.length ? scope.units : scope && scope.places.length ? scope.here : every;
    const pct = (u) => (u && u.battery_percent != null && Number.isFinite(Number(u.battery_percent)) ? Math.round(Number(u.battery_percent)) : null);
    const lowIn = pool.filter((u) => u && u.battery_low);
    const where = scope && scope.places.length ? ` at ${words(placeWord(scope))}` : "";
    const rule = "A battery counts as low at 20% or less, on a sensor that reports it; a flat one goes quiet, and after " + fig(F.offlineMinutes, "30") + " minutes everyone on call is texted.";
    if (dd && scope && scope.units.length === 1 && !/\bhow many\b|\bnumber\b/i.test(typed)) {
      const u = scope.units[0];
      return pct(u) === null ? `**${unitName(u)}** hasn't reported a battery level: not every sensor sends one. ${rule}`
        : `**${unitName(u)}: battery ${pct(u)}%**${u.battery_low ? ", low: change it in the next week or so" : ", not low"}. ${rule}`;
    }
    const known = pool.filter((u) => pct(u) !== null);
    if (dd && /\blowest\b|\bweakest\b|\bleast\b|\bworst\b/i.test(typed) && known.length) {
      const u = known.slice().sort((a, b) => pct(a) - pct(b))[0];
      return `**The lowest battery${where} is ${unitName(u)}, at ${pct(u)}%**; ${lowIn.length ? `${count(lowIn.length, "sensor")} ${lowIn.length === 1 ? "is" : "are"} low` : "none is low"}. ${rule}`;
    }
    if (dd && pool.length && /\bhow many\b|\bnumber\b|\bcount\b|\bqty\b|\bany\b|\bwhich\b|\bneed\w* (?:replac|chang)\w*/i.test(typed)) {
      const lead = lowIn.length ? `**${count(lowIn.length, "sensor")} of ${pool.length}${where} ${lowIn.length === 1 ? "has" : "have"} a low battery**: ${listed(lowIn.slice(0, 4).map((u) => `${words(unitName(u))}${pct(u) !== null ? ` ${pct(u)}%` : ""}`))}.`
        : `**No low batteries: 0 of ${pool.length} sensors${where}.**${known.length ? ` The lowest is ${words(unitName(known.slice().sort((a, b) => pct(a) - pct(b))[0]))} at ${pct(known.slice().sort((a, b) => pct(a) - pct(b))[0])}%.` : ""}`;
      return `${lead} ${rule}`;
    }
    const low = dd ? every.filter((u) => u && u.battery_low) : [];
    const lines = [];
    if (low.length) lines.push(`Low now: ${listed(low.slice(0, 4).map((u) => `**${unitName(u)}**${u.battery_percent != null ? ` (${Math.round(Number(u.battery_percent))}%)` : ""}`))}. Change ${low.length === 1 ? "its battery" : "their batteries"} in the next week or so.`);
    else if (dd) lines.push("No sensor here is reporting a low battery right now.");
    lines.push(`Most wireless sensors run on batteries; how long one lasts depends on the model and how often it sends, so check its maker's figure. A sensor that reports its battery shows **battery %** on its card, and at 20% or less the console counts it under **Flat batteries** and the Simple view says to change it.`);
    lines.push(`If a battery dies anyway, the sensor goes quiet, and after ${fig(F.offlineMinutes, "30")} minutes everyone on call is texted that it has, so a flat battery never passes unnoticed.`);
    return lines.join("\n\n");
  }

  // ---------------------------------------------------------------- 3.43.0
  //
  // A unit or a place named is that one, never another's numbers ("Warmest
  // the Harbourside walk-in got" gave the bakery fridge); the past is the
  // 7-day history, never what is open now; a unit being defrosted or
  // cleaned; why no call came; staff with no training; alerts by email.
  //
  // The places a question names, from the business's own list (its sites
  // and each unit's site): "Old Mill", "Harbourside".
  // 3.44.0: by the words that tell each apart. The demo's sites are
  // "Juniper Harbourside", "Juniper Old Mill" and "Juniper Commissary":
  // "the Harbourside walk-in" named none of them, so it was answered with
  // every walk-in, the Old Mill one included. A site is named by all its
  // own words, by the words no other site has ("Harbourside", "Old Mill"),
  // by the longest of those alone ("the mill"), or by the place a unit's
  // name starts with ("Harbourside / Walk-in cooler"). A word several
  // sites share ("Juniper") names none of them: placeAmbiguity says so.
  const PLACE_COMMON = new Set(["the", "and", "of", "at", "in", "on", "a", "an", "st", "street", "road", "lane", "new", "old", "north",
    "south", "east", "west", "main", "high", "upper", "lower", "kitchen", "restaurant", "cafe", "site", "location", "store", "shop",
    "branch", "bar", "unit", "fridge", "freezer", "walk", "cooler", "prep", "line", "hot", "display"]);
  function sitesOf(dd) {
    const names = [];
    (Array.isArray(dd.sites) ? dd.sites : []).forEach((x) => { if (x && x.name) names.push(String(x.name)); });
    (Array.isArray(dd.sensors) ? dd.sensors : []).forEach((u) => { if (u && u.site_name) names.push(String(u.site_name)); });
    const all = [...new Set(names)];
    const counts = {};
    all.forEach((n) => [...new Set(stemsOf(n))].forEach((w) => { counts[w] = (counts[w] || 0) + 1; }));
    return all.map((name) => {
      const stems = stemsOf(name);
      const own = stems.filter((w) => counts[w] === 1 && !SMALL.has(w));
      // The place a unit's name starts with: "Harbourside / Walk-in cooler".
      const prefixes = [...new Set((Array.isArray(dd.sensors) ? dd.sensors : [])
        .filter((u) => u && sameLabel(u.site_name, name) && /\s\/\s/.test(String(u.location_name || "")))
        .map((u) => stemsOf(String(u.location_name).split(/\s\/\s/)[0]).join(" ")).filter(Boolean))];
      const longest = own.filter((w) => w.length >= 4 && !PLACE_COMMON.has(w)).sort((a, b) => b.length - a.length)[0] || "";
      return { name, stems, own, prefixes, longest, shared: stems.filter((w) => counts[w] > 1 && !SMALL.has(w) && !PLACE_COMMON.has(w)) };
    });
  }
  function placesIn(text, dd) {
    const asked = stemsOf(text);
    const has = (seq) => seq.length > 0 && asked.some((_, k) => seq.every((w, j) => asked[k + j] === w));
    return sitesOf(dd).filter((x) => has(x.stems) || (x.own.length && has(x.own)) || x.prefixes.some((p) => has(p.split(" ")))
      || (x.longest && asked.includes(x.longest))).map((x) => x.name);
  }
  // A word some sites share, and none of their own words: "the Juniper
  // walk-in" with three Junipers. The names it could be, or [] (3.44.0).
  // A word every site shares is the business's own name ("is everything
  // ok at Juniper"), only when the question is about everything.
  function placeAmbiguity(text, dd) {
    if (placesIn(text, dd).length) return [];
    const asked = new Set(stemsOf(text));
    const sites = sitesOf(dd);
    const hit = sites.filter((x) => x.shared.some((w) => asked.has(w)));
    if (hit.length < 2) return [];
    if (hit.length === sites.length && /\b(?:everything|every|all|anything|any)\b/i.test(String(text || ""))) return [];
    return hit.map((x) => x.name);
  }
  const atPlace = (u, place) => sameLabel(u.site_name, place)
    || stemsOf(u.location_name).join(" ").startsWith(`${stemsOf(place).join(" ")} `);
  // Words before "fridge" that say which one without naming it.
  const NOT_A_NAME = new Set(["all", "any", "every", "each", "other", "new", "main", "big", "small", "large", "both", "two", "three",
    "which", "what", "whose", "this", "that", "these", "those", "your", "their", "his", "her", "its", "food", "first", "second",
    "third", "last", "one", "ones", "different", "same", "warmest", "coldest", "hottest", "warm", "cold", "hot", "broken", "faulty",
    "spare", "extra", "another", "only", "whole", "entire", "commercial", "kitchen", "restaurant", "own", "single", "my", "our",
    "the", "is", "are", "of", "in", "at", "for", "a", "an", "to", "and", "or", "with", "so", "too", "very", "still", "ok", "okay",
    "fine", "good", "bad", "it", "go", "gone", "get", "got", "how", "how's", "hows", "s"]);
  const UNIT_NOUNS = "fridges?|freezers?|coolers?|walk-?ins?|chillers?|refrigerators?|displays?|cabinets?";
  // A unit or a place asked for by a name nobody here has ("the sushi
  // fridge", "the Downtown site"): said so, never another unit's numbers.
  function unknownIn(text, dd, placeWords) {
    const units = Array.isArray(dd.sensors) ? dd.sensors : [];
    const known = new Set([].concat(...units.map((u) => wordsIn(`${u.location_name || ""} ${u.site_name || ""}`)), [...placeWords]));
    (Array.isArray(dd.sites) ? dd.sites : []).forEach((x) => wordsIn(x && x.name).forEach((w) => known.add(w)));
    const t = String(text || "");
    const unit = new RegExp(`\\b(?:the|my|our|is|are|at|in)\\s+((?:[A-Za-z][\\w'’-]*\\s+){1,3}?)(${UNIT_NOUNS})\\b`, "i").exec(t);
    if (unit) {
      const said = unit[1].trim().split(/\s+/);
      const telling = said.filter((w) => !NOT_A_NAME.has(w.toLowerCase().replace(/['’]s$/, "")) && !placeWords.has(stemWord(w)));
      const parts = [].concat(...telling.map((w) => wordsIn(w)));
      if (parts.length && !parts.some((w) => known.has(w) || GENERIC.has(w))) return `${telling.join(" ")} ${unit[2].replace(/s$/i, "")}`;
    }
    // 3.44.0: "what's happening at the commissary" with no Commissary.
    const at = /\b(?:at|in) (?:the )?((?:[A-Za-z][\w'’-]+\s+)?[A-Za-z][\w'’-]{3,})\s*[?.!]*\s*$/i.exec(t);
    if (at && at[1].split(/\s+/).every((w) => !NOT_A_NAME.has(w.toLowerCase()) && !known.has(stemWord(w)) && !placeWords.has(stemWord(w))
      && !UNIT_NOUN.test(w) && !/^(?:night|tonight|moment|minute|weekend|weekends|work|home|once|least|first|last|morning|evening|afternoon|midnight|noon|time|times|range|limit|limits|total|general|future|past|week|month|year|today|yesterday|tomorrow|january|february|march|april|may|june|july|august|september|october|november|december|place|places|location|locations|site|sites|kitchen|restaurant|business|shop|store|fridges?|freezers?|units?|coolers?|walk-?ins?|chillers?|alerts?|alarms?|console|dashboard|app|phone|bar|front|back|corner|middle|cellar|basement|office|plan|trial)$/i.test(w))) {
      return `${at[1]} location`;
    }
    const place = /\b([A-Za-z][\w'’-]*)\s+(?:site|location|branch|store|restaurant)\b/i.exec(t);
    if (place && !NOT_A_NAME.has(place[1].toLowerCase()) && !known.has(stemWord(place[1]))
      && !/^(?:each|every|per|other|new|second|third|another|main|first|one|which|what|this|that|my|our|the|a|an)$/i.test(place[1])) {
      return `${place[1]} ${/\bsite\b/i.test(place[0]) ? "site" : "location"}`;
    }
    return "";
  }
  // {places, here (the units at them, or all), units (the ones named,
  // within those places, the closest fit), unknown} for a question.
  function scopeOf(text, dd) {
    const units = Array.isArray(dd.sensors) ? dd.sensors : [];
    const places = placesIn(text, dd);
    const placeWords = new Set([].concat(...places.map(stemsOf)));
    const here = places.length ? units.filter((u) => places.some((p) => atPlace(u, p))) : units;
    const asked = wordsIn(text).filter((w) => !placeWords.has(w));
    const own = (u) => wordsIn(u.location_name || "").filter((w) => !placeWords.has(w) && !GENERIC.has(w) && w !== "food"
      && !stemsOf(u.site_name).includes(w));
    const fit = (u) => own(u).filter((w) => asked.includes(w)).length;
    const most = Math.max(0, ...here.map(fit));
    let named = most ? here.filter((u) => fit(u) === most) : [];
    const kind = asked.includes("freezer") ? "freezer" : (asked.includes("fridge") || asked.includes("refrigerator")) ? "fridge" : "";
    // "the Old Mill freezer": the freezers there.
    let byKind = "";
    if (!named.length && places.length && kind) {
      named = here.filter((u) => kindOf(u) === kind || wordsIn(u.location_name || "").includes(kind));
      byKind = named.length ? kind : "";
    }
    // "the walk-in freezer" is the walk-ins called freezer, where some are;
    // "the walk-in cooler" (3.44.0) the ones called cooler.
    if (kind && named.some((u) => wordsIn(u.location_name || "").includes(kind))) named = named.filter((u) => wordsIn(u.location_name || "").includes(kind));
    ["cooler", "chiller"].forEach((w) => {
      if (asked.includes(w) && named.some((u) => wordsIn(u.location_name || "").includes(w))) named = named.filter((u) => wordsIn(u.location_name || "").includes(w));
    });
    // 3.53.0: "walk-in freezer 2" is the one with 2 in its name; one
    // nobody has ("freezer 3") is said so, never another's numbers.
    let numbered = "";
    const kindNamed = named.length ? named : (kind ? here.filter((u) => kindOf(u) === kind || wordsIn(u.location_name || "").includes(kind)) : []);
    const num = byNumber(text, kindNamed);
    if (num && num.units) named = num.units;
    else if (num && num.unknown) { named = []; numbered = `${kind || "unit"} ${num.n}`; }
    const unknown = numbered || (named.length ? "" : unknownIn(text, dd, placeWords));
    const ambiguous = placeAmbiguity(text, dd);
    return { places, here, units: named, unknown, byKind, ambiguous };
  }
  const placeWord = (scope) => scope.places.map(words).join(" or ");
  // "I can't find a unit called “sushi fridge”" with the ones there are.
  // 3.44.0: a word several sites share ("Juniper") is asked which one,
  // never answered with all of them.
  function notHere(scope, dd) {
    if (scope.ambiguous && scope.ambiguous.length) {
      return `Which location? More than one of yours has that in its name: ${listed(scope.ambiguous.map((n) => `**${words(n)}**`))}. Ask again with the one you mean, for example “${words(scope.ambiguous[0])} walk-in”, so I don't answer with another one's numbers.`;
    }
    const units = (scope.places.length ? scope.here : (Array.isArray(dd.sensors) ? dd.sensors : []));
    const names = units.slice(0, 8).map((u) => unitName(u));
    const where = scope.places.length ? ` at **${placeWord(scope)}**` : "";
    return `I can't find a unit or a location called “${words(scope.unknown)}”${where}, so I won't guess with another one's numbers.${
      names.length ? ` ${scope.places.length ? "There" : "Yours"}: ${names.join(", ")}${units.length > names.length ? `, and ${units.length - names.length} more` : ""}.` : ""} Ask **Which fridges need me?** for all of them.`;
  }
  // The day ("2026-11-28") and the hour (0 to 23) a moment falls on, on
  // the business's clock where the page knows it (words.js, 3.45.0), else
  // the reader's (3.46.0): "this morning" listed a 1:11 PM alert.
  function bizAt(iso) {
    const t = typeof iso === "number" ? iso : Date.parse(iso || "");
    if (!Number.isFinite(t)) return null;
    const d = new Date(t);
    const w = W();
    const z = w && typeof w.zone === "function" ? w.zone() : null;
    if (z) {
      try {
        const p = {};
        new Intl.DateTimeFormat("en-US", { timeZone: z, year: "numeric", month: "2-digit", day: "2-digit", hour: "numeric", hourCycle: "h23" })
          .formatToParts(d).forEach((x) => { p[x.type] = x.value; });
        return { day: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) % 24 };
      } catch (_) { /* an unknown zone: the reader's clock */ }
    }
    const pad = (n) => String(n).padStart(2, "0");
    return { day: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, hour: d.getHours() };
  }
  // Morning is before noon, afternoon noon to 5 PM, evening after, on the
  // business's clock.
  const partOfHour = (h) => (h < 12 ? "morning" : h < 17 ? "afternoon" : "evening");
  const PART_ASK = /\bthis (morning|afternoon|evening)\b|\b(morning|afternoon|evening)(?:'|’)?s?\s+(?:alerts?|alarms?|texts?|problems?)\b|^\s*(?:any(?:thing)?|alerts?)\b[^?]*\b(?:in the|this) (morning|afternoon|evening)\b/i;
  const partIn = (text) => { const m = PART_ASK.exec(String(text || "")); return m ? (m[1] || m[2] || m[3]).toLowerCase() : null; };
  const isToday = (iso) => { const a = bizAt(iso); const b = bizAt(Date.now()); return Boolean(a && b && a.day === b.day); };
  // A day asked about: {word, on, test(iso)}, or null.
  function dayIn(text) {
    const lower = String(text || "").toLowerCase();
    const day = DAYS.findIndex((d) => new RegExp(`\\b${d}\\b`).test(lower));
    const ms = (iso) => Date.parse(iso || "");
    const today = new Date();
    const midnight = (back) => new Date(today.getFullYear(), today.getMonth(), today.getDate() - back).getTime();
    // A month (3.45.0): "how many alerts this month" was answered with the
    // last 7 days. This calendar month, the one before, a month named, or
    // the last 30 days, from the page's own alerts (the overview has them
    // all), with `since` and `until` for the list.
    const month = monthIn(lower, today);
    if (month) return month;
    // "Earlier this week" (3.44.0) is the week, never today alone.
    if (/\b(?:this|past|last) week\b|\blast (?:7|seven) days\b|\bpast (?:7|seven) days\b/.test(lower) && day < 0) return null;
    if (day >= 0) {
      return { word: DAYS[day][0].toUpperCase() + DAYS[day].slice(1), on: true,
        test: (iso) => { const t = ms(iso); return Number.isFinite(t) && new Date(t).getDay() === day && Date.now() - t < 7 * 24 * 3600 * 1000; } };
    }
    if (/\blast night\b|\bovernight\b/.test(lower)) {
      return { word: "last night", on: false, test: (iso) => { const t = ms(iso); return t >= midnight(1) + 17 * 3600000 && t < midnight(0) + 9 * 3600000; } };
    }
    if (/\byesterday\b/.test(lower)) return { word: "yesterday", on: false, test: (iso) => { const t = ms(iso); return t >= midnight(1) && t < midnight(0); } };
    if (/\btoday\b|\bthis (?:morning|afternoon|evening)\b|\bearlier\b|\b(?:morning|afternoon|evening)(?:'|’)?s? (?:alerts?|alarms?)\b/.test(lower)) return { word: "today", on: false, test: (iso) => isToday(iso) };
    if (/\b(?:over )?(?:the |this |last )?weekend\b/.test(lower)) {
      return { word: "at the weekend", on: false, test: (iso) => { const t = ms(iso); const d = new Date(t).getDay(); return Number.isFinite(t) && (d === 0 || d === 6) && Date.now() - t < 7 * 24 * 3600 * 1000; } };
    }
    return null;
  }
  const MONTH_NAMES = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
  function monthIn(lower, today) {
    const named = new RegExp(`\\b(?:in|during|for|of|since|from) (${MONTH_NAMES.join("|")})\\b|\\b(${MONTH_NAMES.filter((m) => m !== "may").join("|")})(?:'|’)s\\b`).exec(lower);
    let first = null;
    let word = "";
    if (/\b(?:this|the current) month\b|\bthis month(?:'|’)s\b|\bso far this month\b|\bmonth to date\b/.test(lower)) {
      first = new Date(today.getFullYear(), today.getMonth(), 1);
      word = "this month";
    } else if (/\b(?:last|previous|past) month\b|\blast month(?:'|’)s\b/.test(lower)) {
      first = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    } else if (named) {
      const m = MONTH_NAMES.indexOf(named[1] || named[2]);
      first = new Date(today.getFullYear() - (m > today.getMonth() ? 1 : 0), m, 1);
      if (m === today.getMonth()) word = "this month";
    } else if (/\b(?:last|past) (?:30|thirty) days\b/.test(lower)) {
      const since = today.getTime() - 30 * 24 * 3600 * 1000;
      return { word: "in the last 30 days", on: false, month: true, since, until: Infinity, test: () => true };
    }
    if (!first) return null;
    const since = first.getTime();
    const until = new Date(first.getFullYear(), first.getMonth() + 1, 1).getTime();
    const name = first.toLocaleDateString("en-US", { month: "long" });
    return { word: word || `in ${name}`, on: false, month: true, since, until, name, test: () => true };
  }
  // "We're defrosting the ice-cream freezer, stop it alarming": there is
  // no pause for one unit (licenses.py has the wait, the limit and
  // Remove; retention.py pauses the whole account), so what to do.
  // 3.53.0: "will the defrost wake me": what a routine one does, first.
  const UNIT_PAUSE = (ctx) => (ctx && defrostAsked(said(ctx)) && /\b(?:wake|alert\w*|alarm\w*|text\w*|call\w*|ring\w*|trigger\w*|set off|go(?:es)? off|phone|notif\w*|page|cycles?|every (?:night|day|morning)|nightly|daily|during a defrost|what happens)\b/i.test(said(ctx))
    && !/\bstop\b|\bbeing defrosted\b|\bwe defrost\b|\bi defrost\b|\bmute\b|\bpause\b/i.test(said(ctx)) ? DEFROST(ctx) : UNIT_PAUSE_ALL());
  const UNIT_PAUSE_ALL = () => [
    "There's no switch that pauses one unit's alerts, so a unit being worked on is never forgotten. What to do instead:",
    `- **A freezer's own defrost cycle**: nothing. ${F.appShort} learns each freezer's defrost rhythm from its readings and doesn't text for one; a defrost much longer than its usual ones, or over ${fig(F.defrostMax, "45")} minutes, still alerts.`,
    `- **A short clean or a delivery**: give it a longer **Alert wait** on its card${onConsole ? "" : " in the console"} (up to 4 hours), then press **Use the usual** when you're done. A reading ${fig(F.alertAtOnceDegrees, "15")}°F or more past its limit still alerts at once.`,
    "- **Switched off or defrosted by hand**: it will go well past its limit, so tell whoever is on call first. When the alert text comes, reply 1 or press **I'm on it**, so nobody is phoned. Once it's cold again, **It's fixed** closes it, and the record shows who had it.",
    "",
    "Closed for weeks? An owner can pause the whole account for 1 to 3 months on the **Money** tab, under **Pause or cancel**.",
  ].join("\n");
  // "Why wasn't I called?": calls are on plans with calls, after the text
  // goes unanswered, and never from a server with calls switched off.
  function whyCallAnswer() {
    const dd = own();
    const calls = dd && dd.entitlements && dd.entitlements.calls;
    const off = F.callsLive === "no" || Boolean(dd && (dd.incidents || []).some((i) => i && i.calls_off));
    const lines = [];
    if (calls && calls.mode === "none") lines.push(`**Your plan sends texts, not phone calls.** ${words(calls.words)}`);
    lines.push(`A phone call comes only on a plan with calls (Growth and Enterprise; the free trial has ${fig(F.trialCalls, "5")} to try), and only when nobody has answered the alert text within ${fig(F.callAfterMinutes, "10")} minutes. Someone replying 1 or pressing **I'm on it** stops the call, and a unit back in range before then closes its alert with nobody phoned.`);
    if (calls && calls.mode === "trial") lines.push(words(calls.words));
    if (off) lines.push("**Calls are off on this server**: it has no phone service switched on, so no call is placed even when one is due, and the alert says “Would have phoned the list”.");
    lines.push(`Who is called, and in what order, is under **Who gets alerts** on the ${onConsole ? "" : "console's "}**Team** tab; someone muted or in quiet hours is called last or not at all.`);
    return lines.join("\n\n");
  }
  // "Can my staff use it without training?"
  // 3.48.0: "do my staff need training?" is a "No".
  const TRAINING = (ctx) => [
    `${NEED_ASK.test(said(ctx)) ? "No." : "Yes."} Nobody has to learn the console to answer an alert: the text says which fridge, how warm it is and what to check first, and they reply 1 (or press **I'm on it**) to say they have it. Once it's sorted, **It's fixed** closes it and asks one thing: was the food kept or thrown away.`,
    `The **Simple view** (Today) shows what needs someone now in plain words, and works on a phone. **Send a test alert** on the **Team** tab shows everyone what a real one looks like.${ownPage && signedIn() ? "" : " [See it live](/demo) with pretend fridges."}`,
  ].join("\n\n");
  // "Email alerts instead of text?" (telemetry.send_alert_email: a copy
  // to the business's own address; the roster takes mobile numbers).
  const EMAIL = () => [
    `Alerts go by text to the people on call${F.callAfterMinutes ? ", and on plans with calls by phone" : ""}, because a text wakes someone at 3 AM and an inbox usually doesn't. There's no email-only choice for a person: **Who gets alerts** takes mobile numbers.`,
    "Each alert is also emailed once, as a copy, to the business's own email address (the one on the account), and a weekly summary comes by email too.",
  ].join("\n\n");

  // ---------------------------------------------------------------- 3.44.0
  //
  // A unit failing at night, on a Sunday or a holiday (how the alerts
  // work then, never this week's list), a test alert, a past day's
  // readings, and a manager kept to one location.
  const signedOwn = () => (onConsole || onToday) && signedIn();
  const IF_WARM = () => [
    `It works the same at 3 AM, on a Sunday or on a holiday: the alerts go out from our servers, not from somebody watching a screen.`,
    `- Once a unit stays out of range past its wait (${fig(F.alertAfterFridge, "20")} minutes for a fridge, ${fig(F.alertAfterFreezer, "30")} for a freezer; ${fig(F.alertAtOnceDegrees, "15")}°F or more over its limit alerts at once), whoever is on call is texted within ${fig(F.textWithinSeconds, "60")} seconds with which unit and how warm it is.`,
    "- With a **rotation**, that is whoever's turn it is; anyone in no rotation is always on call. Someone in their **quiet hours** is texted only if nobody else would be, so an alert always reaches someone.",
    `- On plans with calls, if nobody answers the text within ${fig(F.callAfterMinutes, "10")} minutes, ${F.appShort} phones the people on call in the order you set until one presses 1.`,
    `- If the power or the Wi-Fi goes off, the sensor goes quiet, and after ${fig(F.offlineMinutes, "30")} minutes the people on call are texted about that too.`,
    "",
    signedOwn() ? `Who is on call, the rotation and quiet hours are on the **Team** tab, under **On call now**. [Open On call now](${TEAM_LINK})`
      : "[See it live](/demo) with pretend fridges, or [start a free trial](/signup).",
  ].join("\n");
  const TEST_ALERT = () => [
    `Press **Send a test alert** on the ${onConsole ? "" : "console's "}**Team** tab, under **Who gets alerts**. Everyone on the list gets a text that starts **TEST** and says nothing is wrong; no alert is opened and nobody is chased.${F.callAfterMinutes ? " On a plan with calls, or on the free trial, tick the box \u201cand ring the first person\u201d next to the button first to hear a call too." : ""}`,
    `Pilot doesn't send texts itself.${signedOwn() ? ` [Open Who gets alerts](${TEAM_LINK})` : " Once you've signed up, it's one press. [Start a free trial](/signup)"}`,
  ].join("\n\n");
  // The day asked about (3.45.0): "Tuesday's readings", and the unit, by
  // its own name where the question names one.
  const HISTORY = (ctx) => {
    const typed = said(ctx).toLowerCase();
    const day = DAYS.find((x) => new RegExp(`\\b${x}\\b`).test(typed));
    const whose = day ? `${day[0].toUpperCase()}${day.slice(1)}'s readings` : /\bthis (?:morning|afternoon|evening)\b|\btoday\b|\bearlier\b/.test(typed) ? "Today's earlier readings"
      : /\blast week\b|\bthis week\b/.test(typed) ? "The week's readings" : "Yesterday's readings";
    const dd = signedOwn() ? overview() : null;
    const scope = dd && typed ? scopeOf(typed, dd) : null;
    const one = scope && !scope.unknown && !scope.ambiguous.length && scope.units.length === 1 ? scope.units[0] : null;
    return [
      `${whose}, or any day's: open **Log for an inspector** on the ${onConsole ? "" : "console's "}**Proof** tab (on a small account, under **More**) and pick the dates. It lists every unit's temperatures, each time one went out of range and who answered it, ready to print or save as a PDF.`,
      `${one ? `For **${unitName(one)}**, its` : "A unit's"} **History** button on its card (the **Fridges** tab) shows its latest readings. Pilot reads only what is on this page now, so it doesn't list past readings itself; **How many alerts this week?** lists the week's alerts.${signedOwn() ? ` [Open the log for the last 7 days](${LOG_HERE})` : " [Sign in](/console)"}`,
    ].join("\n\n");
  };
  // users.role is the whole business's (accounts.py): no sign-in sees one
  // location only. A person on the alert list can be tied to one
  // location (contacts.site_id: store._roster_for_site), through the API.
  const SITE_SCOPE = () => [
    "**Not for signing in.** Everyone who can sign in sees every location of the business: a role (owner, operator or viewer) sets what someone can change, not which location they see.",
    "**For the alerts, yes.** Someone on **Who gets alerts** can be tied to one location, and is then texted only for that location's units; a location with nobody of its own falls back to the people who cover them all. The console's form adds people for every location, so tying someone to one is done with the API (`site_id` when adding a contact): see [the API reference](/developers).",
  ].join("\n\n");

  // ---------------------------------------------------------------- 3.45.0
  //
  // A sensor that reads in Celsius, who an alert reached, "Closed by hand",
  // the texts-off banner and whether a fridge can be hacked: each from what
  // the code does (byod.detect, the alert's own delivery rows, words.js,
  // the console's banner, sitewide.py), with no key.
  //
  // "My sensor reports in Celsius" got the answer about Canada. A reading
  // that says its scale is converted (telemetry: temperature_celsius;
  // byod: a unit beside it, "°C", or "temp_c"); one that doesn't is held,
  // never guessed (byod.detect, the unit card's "Say the unit").
  const SENSOR_SIDE = /\bsensors?\b|\bprobes?\b|\bdevices?\b|\bthermometers?\b|\bpayloads?\b|\bhardware\b|\bsends?\b|\breports?\b|\breads?\b|\bconvert\w*|\bsay the unit\b|\bunit\b/i;
  const CELSIUS = (ctx) => {
    // 3.53.0: "what's 41F in celsius": the figure converted first.
    const conv = CONVERT32.exec(said(ctx));
    if (conv && conv[2][0].toLowerCase() !== conv[3][0].toLowerCase()) {
      const v = Number(conv[1]);
      const fromF = conv[2][0].toLowerCase() === "f";
      const out = String(fromF ? Math.round(((v - 32) * 5 / 9) * 10) / 10 : Math.round((v * 9 / 5 + 32) * 10) / 10).replace(/^-0$/, "0");
      // 3.55.0: said as asked ("5°C is 41°F"); on a °C account a °F figure
      // goes in brackets after its words, as every other answer there.
      const cAcct = scaleNow() === "C";
      const fr = fig(F.fridgeLimit, "41"), fz = fig(F.freezerLimit, "10");
      const lead = fromF ? (cAcct ? `**${v} degrees Fahrenheit (${v}°F) is ${out}°C.**` : `**${v}°F is ${out}°C.**`)
        : (cAcct ? `**${v}°C is ${out} degrees Fahrenheit (${out}°F).**` : `**${v}°C is ${out}°F.**`);
      const limits = cAcct ? `a ${toC(fr)}°C (${fr}°F) limit and a freezer at ${toC(fz)}°C (${fz}°F)` : `a ${fr}°F (${toC(fr)}°C) limit and a freezer at ${fz}°F (${toC(fz)}°C)`;
      return `${lead} ${F.appShort} starts a food fridge at ${limits}. Press **°F** or **°C** at the top of the console to see every reading in the other scale.`;
    }
    const sensor = [
      "**Celsius is fine, as long as the reading says so.** A sensor can send `temperature_celsius` in place of `temperature_fahrenheit`, or a unit beside its reading (`\"unit\": \"C\"`, a `°C`, or a field called something like `temp_c`). " + `${F.appShort} converts it and checks it against the unit's limit, so a Celsius sensor and a Fahrenheit one sit side by side.`,
      "A reading that doesn't say C or F is held, never guessed: 4 is a cold fridge in Celsius and a frozen one in Fahrenheit. It shows on the unit's card as held, with **Say the unit in your sensor's settings**, until a reading with its unit arrives.",
    ];
    // 3.51.0: in the account's own scale ("press °F" was said to a °C account).
    // "Is it Fahrenheit only?": the other scale, whatever was named.
    const shown = ONLY_ASK.test(said(ctx)) ? scaleScreen(/\bfahrenheit\b|°\s?f\b/i.test(said(ctx)) ? "celsius" : "fahrenheit") : scaleScreen(said(ctx));
    const screen = `What you see is a separate choice: ${shown.line}`;
    // 3.48.0: "is it Fahrenheit only?" is a "No".
    const lead = ONLY_ASK.test(said(ctx)) ? "No: " : yesNoAsked(said(ctx)) ? "Yes: " : "";
    const first = `${lead}${lead ? shown.line : capital(shown.line)}`;
    const lines = SENSOR_SIDE.test(said(ctx)) ? sensor.concat(screen) : [first].concat(sensor);
    return lines.join("\n\n");
  };
  // "Can someone hack my fridge?": what the code does. Kryozyn only reads
  // (sitewide.py: "it only reads: it has no way to change a fridge"); a
  // sensor key sends one unit's readings (SENSOR_KEY); readings are
  // chained (vault.py); passwords are scrambled (accounts.py); several
  // units warming at once is one urgent alert (sitewide.py).
  const SECURITY = (ctx) => [
    ...(/\bdata\b|\binfo\w*|\baccount\b|\brecords?\b/i.test(said(ctx)) && /\bfridges?\b|\bfreezers?\b|\bsensors?\b|\bcontrols?\b/i.test(said(ctx))
      ? [`**Your account and its records aren't in the fridge: hacking a fridge's own controls doesn't reach them.** ${F.appShort} reads a separate wireless sensor in each fridge, not the fridge's controls, and your readings are kept on our servers, sealed, so a change made later would show. If the controls are taken over, the sensor still notices the warming, and several units warming at once is one site-wide alert to everyone on call. It can't stop an attack: it finds out and tells your team, so someone can act while the food is still cold.\n`] : []),
    `**${(YES_NO_ASK.test(said(ctx)) || YES_NO_INSIDE.test(said(ctx))) && /\b(?:change|turn|switch|control|adjust|warm|stop|off)\b/i.test(said(ctx)) ? "No: n" : "N"}obody can change your fridge through ${F.appShort}: it only reads.** A sensor sends its readings one way, and ${F.appShort} has no way to switch a fridge off, change its thermostat or put it in defrost.`,
    "- Each sensor has its own key, which can only send readings for that one unit. If one leaks, **New key** on the unit's card makes another and the old one stops working.",
    "- Every reading is sealed in a chain, so a reading changed later would show when the record is checked.",
    "- Passwords are kept scrambled, never as typed, and only the people under **People who can sign in** can open the console.",
    ...(/\bdata\b|\binfo\w*|\baccount\b|\brecords?\b/i.test(said(ctx)) && /\bfridges?\b|\bfreezers?\b|\bsensors?\b|\bcontrols?\b/i.test(said(ctx)) ? []
      : [`- ${F.appShort} reads a separate sensor in each fridge, not the fridge's own controls, so if someone took over those controls the sensor still sees the warming, and several units warming at once is one site-wide alert to everyone on call. It can't stop an attack: it finds out in minutes and tells your team.`]),
    "",
    "The sensor itself, its Wi-Fi and its maker's app are the maker's: keep its firmware and your Wi-Fi password up to date. [Read the privacy statement](/legal#privacy)",
  ].join("\n");
  // "Who has been told about this?": the open alert's own delivery rows
  // (sms_fanout, the call), by first name only, as "Who gets the texts?"
  // says them; never a surname or a number. The alert on a unit named,
  // else the open one, else the newest of the last 7 days.
  function whoToldAnswer(ctx) {
    if (!(ownPage && signedIn())) {
      return ownPage ? NOT_LOADED
        : "Signed in, I can tell you who an alert reached, from its own record: who was texted, whether each text went through, and whether anyone was phoned. [Sign in](/console)";
    }
    const dd = overview();
    if (!dd) return NOT_LOADED;
    const typed = said(ctx);
    const units = Array.isArray(dd.sensors) ? dd.sensors : [];
    const scope = scopeOf(typed, dd);
    if (scope.unknown || scope.ambiguous.length) return notHere(scope, dd);
    const ids = scope.units.length ? new Set(scope.units.map((u) => u.sensor_id)) : null;
    const mine = (dd.incidents || []).filter((i) => i && !i.site_wide && (!ids || ids.has(i.sensor_id)));
    // A day asked about (3.46.0: "was anyone notified today"): that day's
    // alerts only, this morning on the business's clock.
    const day = dayIn(typed);
    const part = day && day.word === "today" ? partIn(typed) : null;
    const onDay = (x) => !day || ((day.month ? Date.parse(x.opened_at || "") >= day.since && Date.parse(x.opened_at || "") < day.until : day.test(x.opened_at))
      && (!part || partOfHour((bizAt(x.opened_at) || { hour: 0 }).hour) === part));
    const live = liveAlerts(dd).filter((i) => (ids ? !i.site_wide && ids.has(i.sensor_id) : true)).filter(onDay);
    const week = Date.now() - 7 * 24 * 3600 * 1000;
    const recent = mine.filter((x) => (day ? onDay(x) : Date.parse(x.opened_at || "") >= week))
      .sort((a, b) => String(b.opened_at).localeCompare(String(a.opened_at)));
    const i = live[0] || recent[0];
    const named = scope.units.length === 1 ? ` on **${unitName(scope.units[0])}**` : "";
    const when = day ? (part ? ` this ${part}` : day.on ? ` on ${day.word}` : ` ${day.word}`) : " in the last 7 days";
    if (!i) return `No alert${named}${when}, so nobody has been told about one.${day ? "" : " Who would be texted now: ask **Who gets the texts?**"}`;
    // A person asked about by first name ("did Priya get the text"): from
    // the alerts' own rows, never anyone's number.
    const rowsOf = (x) => (Array.isArray(x.sms_fanout) ? x.sms_fanout.filter(Boolean) : (x.sms_delivery ? [x.sms_delivery] : []));
    const known = [...new Set((dd.incidents || []).flatMap((x) => rowsOf(x).map((r) => firstName(r.contact_name))).filter(Boolean))];
    const asked = wordsIn(typed);
    const person = known.find((n) => asked.includes(stemWord(String(n).toLowerCase())));
    if (person) {
      const nameOf = (x) => (x.site_wide ? "several fridges at once" : unitName(units.find((u) => u.sensor_id === x.sensor_id) || { sensor_id: x.sensor_id }));
      const got = rowsOf(i).filter((r) => firstName(r.contact_name) === person);
      const others = [...new Set(rowsOf(i).map((r) => firstName(r.contact_name)).filter((n) => n && n !== person))];
      const at = clock(i.opened_at);
      const fake = rowsOf(i).length && rowsOf(i).every((r) => r.demo) ? " (a pretend text: nothing is really sent from the demo)" : "";
      if (got.length) {
        const through = got.some((r) => r.delivered);
        return `**Yes: ${person} was texted** about **${nameOf(i)}**${at ? ` (${at})` : ""}${fake}${fake ? "" : through ? ", and the phone network took it" : ", but it didn't go through"}.${others.length ? ` So were ${listed(others)}.` : ""}${fake || through ? " If it still isn't on the phone, check the number under **Who gets alerts**." : ""}`;
      }
      const lines = [`**No: ${person} wasn't texted** about **${nameOf(i)}**${at ? ` (${at})` : ""}.${others.length ? ` It went to ${listed(others)}${fake}.` : ""}`];
      if (dd.texted_by_rotation) lines.push(`With your rotation, an alert is texted to whoever is on call then (and anyone in no rotation), not to everyone on the list.`);
      const before = recent.concat(mine).find((x) => x !== i && rowsOf(x).some((r) => firstName(r.contact_name) === person));
      if (before) lines.push(`${person} was texted for **${nameOf(before)}**${clock(before.opened_at) ? ` (${clock(before.opened_at)})` : ""}.`);
      return lines.join("\n\n");
    }
    const name = i.site_wide ? "several fridges at once" : unitName(units.find((u) => u.sensor_id === i.sensor_id) || { sensor_id: i.sensor_id });
    const at = clock(i.opened_at);
    const head = day && !live[0] ? `The alert${when}, on **${name}**${at ? ` (${at})` : ""}`
      : `${live[0] ? "" : `No alert${named} is open right now. The last one, on`}${live[0] ? `The alert on **${name}**` : ` **${name}**`}${at ? ` (${at})` : ""}`;
    const closed = i.state === "resolved";
    const rows = Array.isArray(i.sms_fanout) ? i.sms_fanout.filter(Boolean) : (i.sms_delivery ? [i.sms_delivery] : []);
    const lines = [];
    if (i.texts_off) {
      lines.push(`${head}${closed ? ", now closed," : ""} was written but nobody was texted: texts are off on this server. It showed on this page all the same.`);
    } else if (!rows.length) {
      lines.push(`${head}${closed ? ", now closed" : ""}: this page doesn't have its list of texts. The alert's insurance pack lists who was told and when, under **Who was told**.${i.incident_id ? ` ${PACK_LINE(i).split(":")[0]}.` : ""}`);
    } else {
      const people = [...new Set(rows.map((r) => firstName(r.contact_name)).filter(Boolean))];
      const who = people.length ? `**${listed(people)}**` : count(rows.length, "person", "people");
      const through = rows.filter((r) => r.delivered).length;
      const fate = rows.every((r) => r.demo) ? " (a pretend text: nothing is really sent from the demo)"
        : through === rows.length ? `, and the phone network took ${rows.length === 1 ? "it" : rows.length === 2 ? "both" : "all of them"}`
          : through ? `: ${through} went through and ${rows.length - through} failed` : ": none went through";
      lines.push(`${head}${closed ? ", now closed," : ""} was texted to ${who}${fate}.`);
    }
    if (i.voice_escalated_at) {
      lines.push(i.phoned ? "Nobody answered the text in time, so the people on call were phoned too."
        : i.calls_off ? "Nobody answered the text in time; a call was due, but calls are off on this server."
          : "Nobody answered the text in time; a call was tried and did not go through.");
    }
    lines.push(i.acknowledged_at || i.state === "acknowledged" ? "Someone on your team said they were on it."
      : i.state === "resolved" ? "" : `Nobody has said they're on it yet: press ${ON_IT}.`);
    return lines.filter(Boolean).join("\n\n");
  }
  // "What does Closed by hand mean?" (words.js condition, claims.closed_how,
  // the Close anyway button).
  const CLOSED_HAND = () => [
    "**Closed by hand** means a person closed the alert, rather than the reading coming back in range and closing it by itself.",
    "- Pressing **It's fixed** once the unit is back in range closes it straight away: \u201cclosed by hand once back in range\u201d.",
    "- **Close anyway** closes it while it is still out of range, with a reason (\u201cCalled for a repair\u201d). The unit is still watched: its card says **Closed by hand** with how warm it still is and when we alert again, and if it stays out past its wait, a new alert goes out.",
    "",
    "The record keeps who closed it and when, the reason given, and \u201cwhile still out of range\u201d where that is what happened: the log for an inspector, the insurance pack and the proof report all say so. After either one, say what happened to the food with **Food kept** or **Thrown away**.",
  ].join("\n");
  // The console's banner and /today's note: "Texts and calls are not
  // switched on for this server yet" (health.message_delivery).
  const TEXTS_OFF = (ctx) => [
    `**Texts are off on this server**: its text service hasn't been set up by whoever runs it. ${/\bplan\b|\bpay\w*|\bupgrade\b|\btrial\b/i.test(said(ctx)) ? "It isn't your plan: every plan sends texts (Starter sends no phone calls, that's all)." : "It isn't your plan (every plan sends texts) and it isn't a switch in the console."}`,
    "Until it is set up, alerts still open and show at the top of the page, but nobody is texted or phoned, so keep an eye on the page and check the fridges with a thermometer.",
    `What to do: tell whoever runs ${F.appShort} for you (the banner's own note, on hover, says what they set). Once texts are on, the banner goes, and **Send a test alert** on the **Team** tab checks they arrive.`,
  ].join("\n\n");

  // ---------------------------------------------------------------- 3.46.0
  //
  // An alert that is over, asked about ("how long did it take us to
  // respond to the bakery alert", "was the old mill freezer alert our
  // fault"): when it opened, how quickly it was answered, how it closed
  // and the food, from its own record. Never "No alert is open... check
  // the door", and never a verdict on whose fault it was.
  const PRESENT_CUE = /\b(?:now|right now|currently|at the moment|still|ongoing|is|are|isn'?t|aren'?t|keeps?|keeping)\b|\b(?:what|how)(?:'|’)s\b/i;
  const FAULT_ASK = /\bfault\b|\bblame\b|\bcaus(?:e|ed|ing)\b|\bwhy\b|\breason\b|\bwent wrong\b|\b(?:something|anything) wrong\b|\bmistake\b|\bresponsible\b|\bslow\b|\btoo long\b|\bproperly\b/i;
  // A unit's alerts of the last 7 days, newest first.
  function recentAlerts(dd, near, since) {
    const ids = near ? new Set(near.map((u) => u.sensor_id)) : null;
    const from = since !== undefined ? since : Date.now() - 7 * 24 * 3600 * 1000;
    return (dd.incidents || []).filter((i) => i && !i.site_wide && (!ids || ids.has(i.sensor_id)) && Date.parse(i.opened_at || "") >= from)
      .sort((a, b) => String(b.opened_at).localeCompare(String(a.opened_at)));
  }
  function pastAlertAnswer(ctx) {
    if (!(ownPage && signedIn())) {
      return ownPage ? NOT_LOADED
        : "Signed in, I can tell you about an alert that is over, from its own record: when it opened, how quickly it was answered, how it closed and what happened to the food. [Sign in](/console)";
    }
    const dd = overview();
    if (!dd) return NOT_LOADED;
    const typed = said(ctx);
    const units = Array.isArray(dd.sensors) ? dd.sensors : [];
    const scope = scopeOf(typed, dd);
    if (scope.unknown || scope.ambiguous.length) return notHere(scope, dd);
    const near = scope.units.length ? scope.units : scope.places.length ? scope.here : null;
    const day = dayIn(typed);
    // 3.48.0: "when did it last have a problem" looks as far back as the
    // page goes; "who closed it and why" takes the latest closed alert.
    const closer = closerAsked(typed);
    const last = !day && lastProblemAsked(typed);
    const which = scope.units.length === 1 ? ` on **${unitName(scope.units[0])}**`
      : scope.units.length ? ` on the ${scope.units.length} units that fit` : scope.places.length ? ` at **${placeWord(scope)}**` : "";
    let pool = recentAlerts(dd, near, day && day.month ? day.since : last ? 0 : undefined)
      .filter((i) => !day || day.month || day.test(i.opened_at));
    // 3.49.0: "why did Priya keep the food" is Priya's closed alert, never
    // the open one: the one she closed, answered the food on or wrote on.
    const asker = foodPersonAsked(typed);
    // 3.53.0: "what did Priya do": the alert she answered or closed.
    const didM = /\b(?:what did ([a-z][a-z'’-]+) do|how did ([a-z][a-z'’-]+) (?:handle|deal with|sort|manage|respond to|fix|close|answer))\b/i.exec(typed);
    const doer = didM ? knownPeople().get(String(didM[1] || didM[2]).toLowerCase()) : "";
    if (doer && !asker) {
      const theirs = recentAlerts(dd, near, 0).filter((i) => byPerson(i, doer) || firstName(i.acknowledged_by_name || "").toLowerCase() === doer.toLowerCase());
      if (!theirs.length) return `No alert on this page was answered, closed or written on by **${doer}**. Ask **How many alerts this week?** for the rest.`;
      pool = theirs;
    }
    if (asker) {
      const theirs = recentAlerts(dd, near, 0).filter((i) => i.state === "resolved" && byPerson(i, asker));
      if (!theirs.length) return `No closed alert on this page was closed, answered or written on by **${asker}**, so there's nothing of ${asker}'s to look back on. Ask **How many alerts this week?** for the rest.`;
      pool = theirs;
    }
    if (closer && !day) {
      const done = recentAlerts(dd, near, 0).filter((i) => i.state === "resolved");
      if (done.length) pool = done;
      else if (pool.length) return `No alert${which} has been closed yet: ${pool.length === 1 ? "the one there is" : "they are"} still open. Press ${ON_IT} to say someone has it.`;
    }
    const when = day ? (day.on ? ` on ${day.word}` : ` ${day.word}`) : last ? " on this page" : closer ? "" : " in the last 7 days";
    if (!pool.length) {
      const other = recentAlerts(dd, null)[0];
      const elsewhere = other && near && !last ? ` The last alert was on **${unitName(units.find((u) => u.sensor_id === other.sensor_id) || { sensor_id: other.sensor_id })}**${clock(other.opened_at) ? ` (${clock(other.opened_at)})` : ""}: ask **How many alerts this week?**` : "";
      return `No alert${which}${when}, so there is nothing to look back on.${elsewhere}`;
    }
    const i = pool[0];
    const u = units.find((x) => x.sensor_id === i.sensor_id) || { sensor_id: i.sensor_id };
    const who = (full) => (full ? `**${firstName(full)}**` : "");
    // The alert in a line, as the week's list says it, then the rest.
    const limit = limitDegrees(u.danger_above_display, u, dd);
    // 3.53.0: asked who closed it (not why), the line says by whom.
    const lines = [`${alertLine(i, dd, !(closer && !/\bwhy\b/i.test(typed))).replace(/^- /, "")}.${limit ? ` Its limit is ${limit}.` : ""}`];
    // 3.53.0: "what did Priya do", "who closed it": the person first.
    const did = (name) => {
      const n = String(name || "").toLowerCase();
      const acts = [];
      if (i.acknowledged_by_name && firstName(i.acknowledged_by_name).toLowerCase() === n) acts.push("answered");
      if (i.resolved_by_name && firstName(i.resolved_by_name).toLowerCase() === n) acts.push("closed");
      if (i.food_answered_by_name && firstName(i.food_answered_by_name).toLowerCase() === n) acts.push("recorded the food for");
      return acts;
    };
    const firstWho = doer;
    if (firstWho && did(firstWho).length) lines.unshift(`**${firstWho} ${listed(did(firstWho))} the alert on ${unitName(u)}**${clock(i.opened_at) ? ` (opened ${clock(i.opened_at)})` : ""}.`);
    const answeredLine = [];
    // How quickly it was answered.
    if (i.acknowledged_at && i.acknowledged_by_name) answeredLine.push(`It was answered by ${who(i.acknowledged_by_name)}.`);
    else if (!i.acknowledged_at && i.state === "resolved") answeredLine.push("Nobody pressed **I'm on it** before it closed.");
    else if (!i.acknowledged_at && i.state !== "acknowledged") answeredLine.push(`Press ${ON_IT} to say someone has it.`);
    // Asked who closed it and why, that comes first.
    if (!closer) lines.push(...answeredLine);
    // How it closed, and who closed it.
    if (i.state === "resolved") {
      const by = who(i.resolved_by_name);
      const at = clock(i.resolved_at);
      const out = outFor(i.out_since || i.opened_at, i.out_until || i.resolved_at);
      if (i.closed_out_of_range) {
        const after = outFor(i.opened_at, i.resolved_at);
        lines.push(`${by || "Someone"} closed it${at ? ` at ${at}` : ""}${after ? `, ${after} after it opened` : ""}${i.close_note ? `, with the reason “${words(i.close_note)}”` : ""}; the unit was still watched after that.`);
      } else if (i.closed_how === "itself" || i.closed_how === "fixed_then_itself" || (!i.closed_how && i.back_to_normal_on_its_own)) {
        lines.push(`It came back in range${at ? ` at ${at}` : ""}${out ? `, after ${out} out of range` : ""}.`);
      } else {
        lines.push(`${by || "Someone"} closed it${at ? ` at ${at}` : ""}, once it was back in range${out ? ` (out of range for ${out})` : ""}${i.close_note && closer ? `, with the reason “${words(i.close_note)}”` : ""}.`);
      }
    }
    if (closer) lines.push(...answeredLine);
    // The food: thrown away or kept is in the line; who said so, or that
    // nobody has.
    const fate = i.product_disposition;
    if (i.food_auto) lines.push("The food was recorded as safe by itself: it was out for only a short time.");
    else if (fate && fate !== "discarded" && i.food_answered_by_name) lines.push(`${who(i.food_answered_by_name)} recorded the food as kept.`);
    else if (!fate && i.state === "resolved") lines.push("Nobody has said yet what happened to the food.");
    const note = i.corrective_action && i.corrective_action !== i.close_note ? words(i.corrective_action) : "";
    if (note) lines.push(`What was written on it${i.corrective_action_by_name ? ` (${who(i.corrective_action_by_name)})` : ""}: “${note}”`);
    if (closer && i.state === "resolved" && !i.close_note && !note && i.closed_how !== "itself") lines.push("No reason was written when it was closed: a line on the alert puts one in the record.");
    if (asker) {
      const kept = pool[0].product_disposition && pool[0].product_disposition !== "discarded";
      lines.push(note || pool[0].close_note
        ? `That is ${asker}'s own account of why the food was ${kept ? "kept" : "thrown away"}: Pilot has nothing more than what was written.`
        : `Nothing was written on it about why the food was ${kept ? "kept" : "thrown away"}, so Pilot can't say why: a line on the alert puts one in the record.`);
    } else if (FAULT_ASK.test(typed) && !closer) {
      lines.push(`Pilot can't say why it happened or whose fault it was: the record shows what the sensor read and who did what, not the cause.${note || i.close_note
        ? " What was written on it is your team's own account."
        : " Nobody has written down what was found: a line on the alert puts it in the record, for an inspector or an insurer."}`);
    }
    if (pool.length > 1) lines.push(`There ${pool.length === 2 ? "was 1 more alert" : `were ${pool.length - 1} more alerts`}${which}${when}: ask **How many alerts this week?**`);
    return lines.join("\n\n");
  }

  // Texts off on this server, as the page knows it (health's
  // message_delivery): true, false, or null when the page doesn't say.
  function textsOffNow() {
    try {
      const b = bridge();
      if (b && typeof b.textsOff === "function") {
        const v = b.textsOff();
        if (v === true || v === false) return v;
      }
    } catch (_) { /* the page doesn't say */ }
    return null;
  }
  // "Why didn't I get a text when I pressed Send a test?" got how to press
  // it. With texts off, that is why; with them on, what to check
  // (contacts.test_alert: each person's result shows under the button).
  function testFailAnswer() {
    const off = signedOwn() ? textsOffNow() : null;
    if (off) {
      return [
        "**Because texts are off on this server**: a test is recorded, but nobody's phone gets it. The result under **Send a test alert** says “recorded, not texted” for each person.",
        `It isn't your plan (every plan sends texts) and it isn't a switch in the console: whoever runs ${F.appShort} for you sets up its text service. Until then, alerts still open and show at the top of the page, but nobody is texted or phoned.`,
      ].join("\n\n");
    }
    return [
      `${off === false ? "Texts are on for this server, so the test went to the phone network. " : ""}What to check:`,
      "- **The result under the button.** Each person shows “handed to the network” or why not (a failed number, or “recorded, not texted” when texts are off on this server).",
      "- **That you are on the list.** The test goes to the people under **Who gets alerts**, not to the person who pressed it.",
      "- **The number.** With its country code (+1 for the US and Canada), and a mobile, not a landline: press **Edit** beside it to fix it.",
      "- **The phone.** Signal, and that it isn't filtering texts from unknown senders as spam.",
      "- **How often.** One test every ten minutes and five a day; a press past that says so instead of sending.",
      "",
      `Still nothing with “handed to the network” beside your name? Tell whoever runs ${F.appShort} for you: the text service's own log says what the phone network did with it.${signedOwn() ? ` [Open Who gets alerts](${TEAM_LINK})` : " [Sign in](/console)"}`,
    ].join("\n");
  }
  // WhatsApp, Telegram, Signal, Messenger: none. Texts to mobiles (and calls
  // on plans with them); an owner can add Slack, Teams, PagerDuty or any
  // web address under How we reach you (webhooks.py); email copies.
  const CHANNELS = (ctx) => [
    // 3.53.0: "WhatsApp or SMS?" is answered by naming which.
    `**${ctx && eitherOr(said(ctx)) ? "Text messages (SMS): not WhatsApp, Telegram, Signal or Messenger." : "No WhatsApp, Telegram, Signal or Messenger."}** Alerts go out as ordinary text messages to each mobile under **Who gets alerts**${F.callAfterMinutes ? `, and on plans with calls, as a phone call when nobody answers within ${fig(F.callAfterMinutes, "10")} minutes` : ""}. A text needs no app and arrives on any phone.`,
    `An owner can also send every alert to **Slack**, **Microsoft Teams**, **PagerDuty** or any web address, under **How we reach you** on the console's **Alerts** tab; each alert is also emailed once, as a copy, to the business's own email address.`,
  ].join("\n\n");
  // "Is this a real company?": what the pages say (brand.py: "A product of
  // MTRX Horizyn"; the agreements at /legal; sealed reports at /verify).
  // 3.48.0: a registration asked about ("are you a real registered
  // company?", "what's your company number?"): the app has no
  // registration detail to give, so it says so, says who makes it, and
  // points to the agreements and where to write. Nothing is made up.
  const REGISTRATION_ASK = /\bregist(?:ered|ration)\b|\bincorporat\w*|\bcompany (?:number|no\.?|id)\b|\blegal (?:entity|company|name|business)\b|\blimited company\b|\b(?:llc|ltd|inc)\b|\bwhere (?:is|are) (?:you|kryozyn|the company) (?:based|registered|located)\b|\bvat number\b|\btax id\b/i;
  const COMPANY = (ctx) => [
    `**${F.appName || F.appShort} is a product of ${F.companyName || "its company"}**${F.checklistApp ? `, which also makes ${F.checklistApp}, a food-safety checklist app` : ""}.`,
    ...(REGISTRATION_ASK.test(said(ctx)) ? [`Pilot has no registration details to give you: no company number or place of registration is published in ${F.appShort} for it to read, so it won't guess one. For the company's legal details, read [the agreements page](/legal)${F.supportEmail || (own() && own().support_email) ? ` or write to ${words(F.supportEmail || own().support_email)}` : ""}.`] : []),
    `The agreements you accept at sign-up (the terms, the privacy statement and what is promised) are on [the agreements page](/legal). Every reading is sealed, and anyone can check that a report from ${F.appShort} is genuine at [/verify](/verify).`,
    `To judge it for yourself: [see it live](/demo) with pretend fridges, or try it free for ${fig(F.trialDays, "14")} days with no card. [Start a free trial](/signup)`,
  ].join("\n\n");
  // ---------------------------------------------------------------- 3.48.0
  //
  // Renaming a unit, a cheaper plan, a chef with no smartphone, and a
  // business outside the US: each as the code has it.
  //
  // "Can I rename the walk-in?": the console has no rename for a unit
  // (licenses.py takes a name when a unit is added and has no route that
  // changes it) or for a location (sites.py changes a name through the API
  // only). Removing a unit deletes its readings (REMOVE_UNIT).
  const RENAME_ASK = /\brenam\w*|\bre-name\w*|\brelabel\w*|\bre-label\w*|\b(?:change|edit|alter)\b[^?]*\bwhat (?:[\w'’-]+ ){0,4}(?:is|are) called\b|\bnames? (?:be |get )?(?:edited|changed|altered)\b|\b(?:change|edit|fix|correct|update|alter)\b[^?]*\bnames?\b|\bnames?\b[^?]*\b(?:wrong|spelt|spelled|misspel\w*|typo|change|different|new)\b|\b(?:new|different|another) name\b|\bcall (?:it|the \w+) (?:something else|by another name)\b/i;
  const RENAME = (ctx) => {
    const place = /\b(?:locations?|sites?|branch(?:es)?|restaurants?|stores?|shops?|kitchens? name|business name|company name)\b/i.test(said(ctx)) && !UNIT_WORDS.test(said(ctx));
    return [
      place
        ? `**There's no rename for a location in the console.** A location's name is set on the **Setup** tab when it is added; changing it afterwards is done through the API ([the API reference](/developers)), not from a button.`
        : `${yesNoAsked(said(ctx)) ? "Yes. " : ""}Press **Rename** on the unit's card on the ${onConsole ? "" : "console's "}**Fridges** tab, type the new name and press **Save**. Only the name changes: its readings, alerts, limits and sensor stay as they are, and the change is written in **Who did what**. An owner or an operator can do it; Pilot doesn't rename it for you.`,
    ].join("\n\n");
  };
  // "Change my plan to the cheaper one": the Money tab's What you pay card
  // moves a trial onto any plan and Starter up to Growth (console.js
  // upgradeBlock); a move down is refused from self-service
  // (licenses._refuse_self_service_downgrade) and is a conversation.
  const PLAN_CHANGE_ASK = /\b(?:change|switch|move|swap|downgrade|upgrade|drop|go)\b[^?]*\b(?:plans?|tiers?|starter|growth|enterprise|cheaper|down a (?:plan|tier|level))\b|\bdowngrad\w*|\bupgrad\w*\b[^?]*\b(?:to|my|plan|growth|enterprise)\b|\bgo down a (?:plan|tier|level)\b/i;
  function planChangeAnswer(ctx) {
    const typed = said(ctx);
    const dd = own();
    const write = F.supportEmail || (dd && dd.support_email) || "";
    const ask = write ? `write to ${words(write)}` : "get in touch through the help page";
    const starter = `Starter ($${fig(F.fromPrice, "59")} a month) is one location with up to ${fig(F.starterUnits, "3")} fridges or freezers, texts only`;
    if (!dd) {
      if (ownPage && signedIn()) return NOT_LOADED;
      return `Signed in, an owner changes the plan on the console's **Money** tab, under **What you pay**: a trial picks Starter, Growth or Enterprise, and Starter moves up to Growth. Each change shows its terms first, and nothing is charged there. Moving down is asked for there too (**Ask to move to Starter at renewal**): it is shown as pending and made when the plan renews. ${starter}.${signedIn() ? "" : " [See all prices](/pricing)"}`;
    }
    const plan = (dd.subscription && dd.subscription.plan) || (dd.account && dd.account.plan) || "";
    const down = /\bdown\w*|\bcheap\w*|\bsmaller\b|\blower\b|\bless\b|\bstarter\b/i.test(typed);
    const owner = "An owner can do it";
    if (plan === "trial" || onTrialNow()) {
      return `On the ${onConsole ? "" : "console's "}**Money** tab, under **What you pay**, choose **Starter**, **Growth** or **Enterprise**. ${starter}; Growth adds phone calls and more units. It shows the plan, the price and the terms before anything changes, and nothing is charged there: you're invoiced afterwards. ${owner}.`;
    }
    if (plan === "starter") {
      return down ? `**Starter is already the cheapest plan.** To move up: **Move to Growth** under **What you pay** on the **Money** tab. ${owner}.`
        : `Press **Move to Growth** under **What you pay** on the ${onConsole ? "" : "console's "}**Money** tab: it shows the price and the terms before anything changes, and bills Growth from your next invoice for the days after the move only. ${owner}.`;
    }
    const units = Array.isArray(dd.sensors) ? dd.sensors.length : 0;
    const sites = Array.isArray(dd.sites) ? dd.sites.length : 0;
    const fits = units <= Number(fig(F.starterUnits, "3")) && sites <= 1;
    const pending = dd.account && dd.account.plan_request;
    if (pending && pending.words) return `${words(pending.words)} An owner can withdraw it under **What you pay** on the ${onConsole ? "" : "console's "}**Money** tab.`;
    // 3.52.0: the Money tab offers Starter only to an account it fits.
    if (down && !fits && plan !== "enterprise") {
      return `**Starter doesn't fit this account as it is**: ${starter}, and you have ${count(units, "unit")}${sites > 1 ? ` at ${sites} locations` : ""}, so the **Money** tab doesn't offer it. To move down, some would have to come off first; then **Ask to move to Starter at renewal** shows under **What you pay**, and support makes the move when the plan renews.`;
    }
    if (down) {
      return `**Moving down happens at renewal, and you ask for it on the Money tab:** under **What you pay**, an owner presses **Ask to move to ${fits ? "Starter" : "Growth"} at renewal**${plan === "enterprise" && fits ? " (or Growth)" : ""}. It is recorded and shown there as pending, and support makes the move when the plan renews; nothing changes before then, and the price stays as it is. ${starter}${fits ? "." : `, so it wouldn't hold your ${count(units, "unit")}${sites > 1 ? ` at ${sites} locations` : ""} as things stand: some would have to come off before then.`}`;
    }
    return `You're on ${(dd.subscription && dd.subscription.plan_name) || "Growth"}. The plan and what it costs are under **What you pay** on the **Money** tab. A move down is asked for there (**Ask to move to Starter at renewal**) and made at renewal; for Enterprise, ${ask}.`;
  }
  // "My chef doesn't have a smartphone": the alerts are plain text
  // messages (notifications.send_sms), so any mobile that gets texts works.
  const ANYPHONE_ASK = /\b(?:need|have to have|require\w*)\b (?:a |an )?(?:smart ?phones?|iphones?|android phones?)\b|\b(?:no|not a|doesn'?t have a|don'?t have a|without an?|non[\s-]?|old|basic|cheap|dumb|simple|brick|flip|button|older|ancient)\s*(?:smart ?phones?|iphones?|android|smart)\b|\b(?:flip|dumb|basic|brick|button|old|older|nokia|burner|cheap) (?:phones?|mobiles?|cell\w*)\b|\bnokia\b|\bneed (?:a |an )?(?:smart ?phone|iphone|android|app)\b[^?]*\b(?:alerts?|texts?)\b|\b(?:alerts?|texts?)\b[^?]*\bneed (?:a |an )?(?:smart ?phone|iphone|android|app)\b|\b(?:text|alert|sms)s? need an? app\b|\bnon[\s-]smart\b|\bwithout an? (?:iphone|smart ?phone|app)\b/i;
  const ANYPHONE = (ctx) => {
    const typed = said(ctx);
    const lead = /\bneed\w*|\brequire\w*|\bhave to\b|\bmust\b/i.test(typed) ? "No. " : /\b(?:can|could|will|would|does|do|is|are)\b[^?]*\b(?:still|work|get|ok|okay|fine|receive)\b|\b(?:ok|okay|fine)\b/i.test(typed) ? "Yes. " : "";
    return [
      `${lead}**Any mobile that gets texts works.** The alerts are ordinary text messages, so a basic or flip phone gets them, with no app and no internet on the phone. Add their mobile number under **Who gets alerts** on the ${onConsole ? "" : "console's "}**Team** tab; replying **1** says they have it.`,
      `On plans with calls, the call rings that phone too, and pressing 1 on the keypad says they have it. Only a landline won't do for the texts.`,
    ].join("\n\n");
  };
  // "Do you work in the UK?": nothing in the code is tied to one country
  // (contacts.py takes any number with its country code; the console shows
  // °C; the limits are set per unit), prices are in US dollars, and the
  // privacy statement asks to be told first where data must stay in one
  // country (legal.py).
  const COUNTRY_ASK = /\b(?:uk|u\.k\.?|united kingdom|great britain|britain|british|england|english|scotland|scottish|wales|welsh|ireland|irish|australia\w*|new zealand|europe\w*|the eu|germany|france|spain|italy|netherlands|mexico|india|south africa|singapore|dubai|uae|international\w*|abroad|overseas|worldwide|other countries|which countries|what countries|any country|outside (?:the )?(?:us|usa|u\.s\.?|united states|america|states))\b/i;
  const COUNTRY = (ctx) => (ctx && abroadPhoneAsked(said(ctx)) ? ABROAD_PHONE(ctx) : ctx && abroadTextAsked(said(ctx)) ? abroadTextAnswer(ctx) : [
    `**Nothing in ${F.appShort} is tied to the US.** Texts and calls go to any mobile number: pick its country beside the number box (it starts on your time zone), and **07700 900123** in the UK is saved as **+44 7700 900123**, as it will be texted. ${scaleNow() === "C" ? "Your console already shows every reading in °C (**°C** at the top switches to °F)." : "Every reading shows in °C with one press of **°F** at the top of the console."}`,
    `- A fridge starts at a ${fig(F.fridgeLimit, "41")}°F (${Math.round(((Number(fig(F.fridgeLimit, "41")) - 32) * 5) / 9)}°C) limit and a freezer at ${fig(F.freezerLimit, "10")}°F; set your own with **Change limit** to match your local rules.`,
    `- Prices are in US dollars, and sensors are bought separately: one sold where you are works if it sends its readings to a web address, or its maker's cloud is one we read.`,
    `- Need your data kept in one country? The privacy statement asks you to say so before you sign up. [Read the privacy statement](/legal#privacy)`,
  ].join("\n"));
  // "Can you guarantee you'll catch every failure?": no, and what the
  // agreements do promise (legal.py: What we promise, the Service Level
  // Commitment and what it does not promise).
  const GUARANTEE_ASK = /\bguarantee\w*|\bwarrant(?:y|ies|ee)\b|\bnever miss\w*|\b(?:catch|detect|spot|notice|pick up|see) (?:every|all|each|any) (?:single )?(?:failure|fault|problem|breakdown|issue|alarm|one)s?\b|\b(?:100 ?%|foolproof|fail[\s-]?safe)\b|\buptime\b|\bsla\b|\bservice level\b|\bpromise\w*\b[^?]*\b(?:catch|alert|work|every|always)\b|\bwhat (?:if|happens if) (?:you|kryozyn|your (?:system|servers?|service)) (?:go(?:es)? down|fail\w*|crash\w*|(?:is|are) down)\b|\bare you (?:ever )?down\b|\byour servers? (?:go(?:es)? down|fail\w*|crash\w*)\b/i;
  const GUARANTEE = (ctx) => {
    const uptime = /\buptime\b|\bsla\b|\bservice level\b|\bdown\b|\bservers?\b|\bcrash\w*/i.test(said(ctx));
    const every = /\bevery\b|\ball\b|\beach\b|\bnever miss\w*|\b100 ?%|\bfoolproof\b|\bfail[\s-]?safe\b|\balways\b/i.test(said(ctx));
    return [
      uptime ? `**Yes: receiving readings and sending alerts are promised to work at least ${fig(F.uptimeTarget, "99.5")}% of every month** (the Service Level Commitment); a month below that takes a credit off the next bill. Maintenance announced 48 hours ahead, and an outage at a phone or internet company, don't count.`
        : `**${every ? "No: nothing" : "Nothing"} can promise to catch every failure, and ${F.appShort} doesn't.** What the agreement does promise:`,
      `- A unit that stays out of its limits past its wait is alerted on, and a reading ${fig(F.alertAtOnceDegrees, "15")}°F or more past it at once; the alert is sent within ${fig(F.textWithinSeconds, "60")} seconds.`,
      `- On plans with calls, an alert nobody answers is a phone call after ${fig(F.callAfterMinutes, "10")} minutes; a sensor quiet for ${fig(F.offlineMinutes, "30")} minutes is a text of its own.`,
      uptime ? "" : `- Receiving readings and sending alerts work at least ${fig(F.uptimeTarget, "99.5")}% of every month, or a credit comes off the bill.`,
      `What it can't do: see anything its sensor doesn't measure, or make a person read a text. Phone companies drop texts and people silence phones, which is why an alert nobody answers becomes a phone call. [What we promise](/legal#terms) · [Service Level Commitment](/legal#sla)`,
    ].filter(Boolean).join("\n");
  };
  // "How many sensors am I using out of my plan?": the account's own
  // count (licenses: seats_used of seats_total) and what the plan covers.
  function usageAnswer(ctx) {
    if (ownPage && signedIn() && roomAsked(said(ctx))) return ROOM(ctx);
    const dd = own();
    if (!dd) {
      return ownPage && signedIn() ? NOT_LOADED
        : `Signed in, the console shows how many sensors you use: the top of the page says “12/50 units”. The free trial takes up to ${fig(F.trialUnits, "5")}, Starter up to ${fig(F.starterUnits, "3")}, and Growth ${fig(F.unitsPerLocation, "10")} a location before each extra one is $${fig(F.extraUnit, "15")} a month. [Sign in](/console)`;
    }
    const units = Array.isArray(dd.sensors) ? dd.sensors : [];
    const t = dd.tenant || {};
    const used = Number.isFinite(Number(t.seats_used)) && t.seats_used != null ? Number(t.seats_used) : units.length;
    const total = Number(t.seats_total) || null;
    const plan = (dd.subscription && dd.subscription.plan) || (dd.account && dd.account.plan) || t.plan || "";
    const paidAsked = PAID_FOR.test(said(ctx));
    // What the bill counts (subscription.line_items, from the sensors
    // registered now): the sensors paid for and the price.
    const sub = dd.subscription || {};
    const items = Array.isArray(sub.line_items) ? sub.line_items.filter((x) => x && x.description) : [];
    const monthly = Number(sub.monthly_total_usd);
    const trialNow = plan === "trial" || onTrialNow();
    const paidLine = trialNow ? "**Nothing yet: the free trial isn't billed.**"
      : items.length && Number.isFinite(monthly) && monthly > 0
        ? `**Your bill: ${sub.plan_name || "your plan"}, ${listed(items.map((x) => words(x.description)))}${items.some((x) => /sensor|unit/i.test(x.description)) ? "" : ` for ${count(Number(sub.units_total) || used, "sensor")}`}, $${monthly.toLocaleString("en-US", { maximumFractionDigits: 2 })} a month.**` : "";
    const inUse = `${count(used, "sensor")} in use${total ? `, of ${total} your account allows` : ""}.`;
    const lines = [paidAsked && paidLine ? `${paidLine} ${inUse}` : `**${inUse}**`];
    if (plan === "trial" || onTrialNow()) {
      const cap = Number(fig(F.trialUnits, "5"));
      const left = Math.max(0, cap - used);
      lines.push(`The free trial takes up to ${cap}: ${left ? `${left} more can be added` : "that is all of them"}. A paid plan takes more.`);
    } else if (plan === "starter") {
      lines.push(`Starter takes up to ${fig(F.starterUnits, "3")} at one location; Growth takes more. [Compare plans](/pricing)`);
    } else if (plan === "growth" || plan === "") {
      const per = Number(fig(F.unitsPerLocation, "10"));
      const sites = [...new Set(units.map((u) => u.site_name).filter(Boolean))];
      const each = sites.map((s) => ({ s, n: units.filter((u) => u.site_name === s).length }));
      lines.push(`On Growth each location covers up to ${per} fridges and freezers; each one past that is $${fig(F.extraUnit, "15")} a month.${each.length ? ` Yours: ${each.map((x) => `${words(x.s)} ${x.n}`).join(", ")}${each.some((x) => x.n > per) ? "" : `, all within the ${per}`}.` : ""}`);
    }
    lines.push(`The **Money** tab shows what that comes to; **Add a fridge or freezer** adds one.`);
    return lines.join("\n\n");
  }
  // "Which site has the most problems?": the alerts of the last 30 days
  // on the page, counted by location.
  function worstSiteAnswer(ctx) {
    if (unitRankAsked(said(ctx))) return unitRankAnswer(ctx);
    const dd = own();
    if (!dd) return ownPage && signedIn() ? NOT_LOADED : "Signed in, I can count each location's alerts from your own record. [Sign in](/console)";
    const units = Array.isArray(dd.sensors) ? dd.sensors : [];
    const sites = [...new Set(units.map((u) => u.site_name).filter(Boolean))];
    if (sites.length < 2) return "You have one location, so there is nothing to compare. Ask **How many alerts this week?** for its alerts.";
    const since = Date.now() - 30 * 24 * 3600 * 1000;
    const siteOf = (i) => (units.find((u) => u.sensor_id === i.sensor_id) || {}).site_name;
    const recent = (dd.incidents || []).filter((i) => i && !i.site_wide && Date.parse(i.opened_at || "") >= since);
    // 3.55.0: the fewest asked about, the other way round.
    const fewest = /\b(?:fewest|least|lowest|quietest|fewer)\b/i.test(said(ctx)) && !/\bmost\b/i.test(said(ctx));
    const tally = sites.map((s) => ({ s, n: recent.filter((i) => siteOf(i) === s).length })).sort((a, b) => (fewest ? a.n - b.n : b.n - a.n));
    if (!recent.length) return `**No alerts at any of your ${sites.length} locations in the last 30 days**, so none stands out.`;
    const top = tally.filter((x) => x.n === tally[0].n);
    const lead = fewest ? (top.length === 1 ? `**${words(top[0].s)}**, with ${count(top[0].n, "alert")} in the last 30 days, the fewest.` : `**A tie for the fewest**: ${listed(top.map((x) => words(x.s)))}, with ${count(top[0].n, "alert")} each in the last 30 days.`)
      : top.length === 1 ? `**${words(top[0].s)}**, with ${count(top[0].n, "alert")} in the last 30 days.`
      : `**A tie**: ${listed(top.map((x) => words(x.s)))}, with ${count(top[0].n, "alert")} each in the last 30 days.`;
    return `${lead}\n${tally.map((x) => `- ${words(x.s)}: ${x.n}`).join("\n")}\n\nA count of alerts, not a verdict on a kitchen: one unit with a worn door seal can be most of it. Ask about a location by name for its alerts.`;
  }

  // ---------------------------------------------------------------- 3.47.0
  //
  // A unit's limit and wait, what the alert text says, how many texts go
  // out, and who can answer an alert by role: each from the code that does
  // it (the console's #add-kind-hint words, wording.alert_sms,
  // costs.allow_message, voice_dispatch.acknowledge_incident).
  //
  // "How warm can the walk-in get before you text me" got the walk-in's
  // reading now. The limit and the wait, in the words the console uses
  // when a unit is added: "We alert if it stays over 41°F for 20 minutes,
  // or at once if it reaches 56°F, so a door opened for a minute wakes
  // nobody."
  const LIMIT_CUE = /\bhow (?:warm|cold|hot|high|low)\b[^?]*\b(?:can|could|may|might|before|allowed)\b|\b(?:triggers?|sets? off|alarms?|alerts?)\b[^?]*\bwhat (?:temp\w*|degrees?|reading)\b|\bwhat(?:'|’)?s the (?:highest|lowest|most)\b[^?]*\b(?:can|before)\b|\bbefore (?:you|it|kryozyn|the system|the app|they) (?:\w+ )?(?:texts?|alerts?|alarms?|warns?|messages?|calls?|notif\w*|pings?|tells?|goes off|sets? off)\b|\bbefore (?:i|we) (?:get|am|are|'m|'re|hear) (?:a |an )?(?:texts?|texted|alerted|warned|messaged|called|notified|pinged|told|alerts?)\b|\bbefore (?:an?|the|any) (?:alert|alarm|text|message)\b|\bbefore (?:anyone|anybody|someone|somebody|i|we) (?:is|are|gets?|get|will be) (?:texted|alerted|told|called|notified|warned)\b|\b(?:limits?|thresholds?|cut-?off)(?: temp\w*)? (?:on|for|of|at)\b|\bwhat(?:'|’)?s (?:the|its|my|our) (?:limits?|thresholds?|cut-?off)\b|\bwhat (?:is|are) (?:the|its) (?:limits?|thresholds?)\b|\bat what (?:temp\w*|point|reading|degrees?)\b|\bwhat (?:temp\w*|reading|degrees?)\b[^?]*\b(?:alerts?|alarms?|texts?|warns?|triggers?|sets? off|counts? as|is too)\b|\btoo (?:warm|hot|cold) for (?:the|a|my|our)\b|\balarm (?:temp\w*|point|setting|level)\b|\bwhat(?:'|’)?s the most\b[^?]*\b(?:read|get|go)\b/i;
  const LIMIT_CHANGE = /\b(?:change|set|raise|lower|adjust|edit|move|increase|decrease|alter|make it|put|drop|bump|give|more time|longer|wait|different|own|separate|each|new|starts?|default|should|ideal|recommended|respond\w*|answer\w*)\b/i;
  const LIMIT_SENSE = /\bat what point\b|\bhighest\b|\blowest\b|\bhow (?:warm|cold|hot|high|low)\b|\btemp\w*|\bdegrees?\b|\blimits?\b|\bthresholds?\b|\bcut-?off\b|\breading\b|\bwarm\b|\bcold\b|\bhot\b|\bread\b/i;
  function stayWords(u, dd) {
    const deg = (v) => limitDegrees(v, u, dd);
    const celsius = ((u && u.temperature_unit) || (dd && dd.temperature_unit) || "F") === "C";
    const mins = Number(u.alert_after_minutes) || Number(kindOf(u) === "freezer" ? fig(F.alertAfterFreezer, "30") : fig(F.alertAfterFridge, "20"));
    const wait = mins ? ` for ${count(mins, "minute")}` : "";
    const above = u.danger_above_display, below = u.danger_below_display;
    if (below != null && above != null) return `outside ${deg(below)} to ${deg(above)}${wait}`;
    if (above == null && below != null) return `under ${deg(below)}${wait}`;
    if (above == null) return `out of range${wait}`;
    const once = Number(u.alert_at_once_degrees || F.alertAtOnceDegrees || 0);
    const base = Number.isFinite(Number(u.danger_above)) ? Number(u.danger_above) : Number(above);
    const farF = base + once;
    const far = once && Number.isFinite(farF) ? `, or at once if it reaches ${deg(Math.round((celsius && Number.isFinite(Number(u.danger_above)) ? (farF - 32) * 5 / 9 : farF) * 10) / 10)}` : "";
    return `over ${deg(above)}${wait}${far}`;
  }
  function limitNowAnswer(ctx) {
    const typed = said(ctx);
    // 3.53.0: in °C when asked so, and the kind asked about first.
    const asksC = /\bin c\b|\bcelsius\b|°c|\bcentigrade\b/i.test(typed);
    const deg = (f) => (asksC ? `${toC(f)}°C (${f}°F)` : `${f}°F`);
    const frLine = `A fridge: we alert if it stays over ${deg(fig(F.fridgeLimit, "41"))} for ${fig(F.alertAfterFridge, "20")} minutes.`;
    const fzLine = `A freezer: over ${deg(fig(F.freezerLimit, "10"))} for ${fig(F.alertAfterFreezer, "30")} minutes.`;
    const fzFirst = /\bfreezers?\b/i.test(typed) && !/\bfridges?\b/i.test(typed);
    const general = `**${fzFirst ? `${fzLine.replace(/^A freezer: over/, "A freezer: we alert if it stays over")} ${frLine.replace(/^A fridge: we alert if it stays over/, "A fridge: over")}` : `${frLine} ${fzLine}`}** A reading ${asksC ? `${toCDiff(fig(F.alertAtOnceDegrees, "15"))}°C (${fig(F.alertAtOnceDegrees, "15")}°F)` : `${fig(F.alertAtOnceDegrees, "15")}°F`} or more past the limit alerts at once, so a door opened for a minute wakes nobody. Those are the limits a food fridge and freezer start on; each unit has its own, changed with **Change limit** and **Alert wait** on its card.`;
    const dd = own();
    if (!dd) return ownPage && signedIn() ? NOT_LOADED : `${general} [Start a free trial](/signup)`;
    const scope = scopeOf(typed, dd);
    if (scope.unknown || scope.ambiguous.length) return notHere(scope, dd).replace(/ Ask \*\*Which fridges need me\?\*\* for all of them\.$/, "");
    const named = scope.units.length ? scope.units : scope.places.length ? scope.here : [];
    const units = Array.isArray(dd.sensors) ? dd.sensors : [];
    // 3.51.0: "what are the limits on our units": each limit, with the
    // units on it, from the account's own units.
    if (!named.length && units.length && /\b(?:our|my|all|each|every|the) (?:units?|fridges?|freezers?|sensors?)\b/i.test(typed)) {
      const groups = new Map();
      units.forEach((u) => { const k = stayWords(u, dd); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(u); });
      const rows = [...groups.entries()].sort((a, b) => b[1].length - a[1].length);
      return `**Your ${count(units.length, "unit")} ${rows.length === 1 ? `all alert if one stays ${rows[0][0]}` : `are on ${rows.length} limits`}**${rows.length === 1 ? "." : ":"}\n${rows.length === 1 ? "" : rows.map(([k, list]) => `- ${k}: ${count(list.length, "unit")}${list.length <= 3 ? ` (${listed(list.map((u) => words(unitName(u))))})` : ""}`).join("\n")}\n\nA door opened for a minute wakes nobody. To change one: **Change limit** or **Alert wait** on its card${onConsole ? "" : " in the console"} (the **Fridges** tab); an owner or operator can.`.replace(/\n\n\n/, "\n\n");
    }
    if (!named.length) return general;
    const multi = new Set(units.map((u) => u.site_name).filter(Boolean)).size > 1;
    const name = (u) => `**${unitName(u)}**${multi && u.site_name && !stemsOf(unitName(u)).some((w) => stemsOf(u.site_name).includes(w)) ? ` at ${words(u.site_name)}` : ""}`;
    const how = `To change it: **Change limit** or **Alert wait** on its card${onConsole ? "" : " in the console"} (the **Fridges** tab); an owner or operator can.`;
    if (named.length === 1) return `${name(named[0])}: we alert if it stays ${stayWords(named[0], dd)}, so a door opened for a minute wakes nobody.\n\n${how}`;
    const shown = named.slice(0, 8);
    return `We alert if one stays out of range past its wait, so a door opened for a minute wakes nobody:\n${shown.map((u) => `- ${name(u)}: ${stayWords(u, dd)}`).join("\n")}${named.length > shown.length ? `\n- and ${named.length - shown.length} more` : ""}\n\n${how}`;
  }
  // "What does the text message actually say?" (wording.alert_sms): one
  // text, facts first, inside one message of 160 characters.
  function alertTextAnswer(ctx) {
    const dd = own();
    // 3.53.0: "does the alert say which fridge": Yes, then what it says.
    const yes = ctx && yesNoAsked(said(ctx)) && /\b(?:say|tell|show|include|mention|name)s?\b/i.test(said(ctx)) ? "Yes: o" : "O";
    const units = dd && Array.isArray(dd.sensors) ? dd.sensors.filter((u) => u && u.danger_above_display != null) : [];
    const u = units.find((x) => kindOf(x) === "fridge") || units[0] || null;
    const t = (dd && dd.tenant) || {};
    const scale = (u && u.temperature_unit) || (dd && dd.temperature_unit) || "F";
    const limit = u ? Number(u.danger_above_display) : Number(fig(F.fridgeLimit, "41"));
    const over = scale === "C" ? 3 : 5;
    const unit = u ? words(u.location_name) : "Walk-in fridge";
    const place = u ? words(u.site_name || t.company_name || "your kitchen") : "Rose Street Café";
    const example = `${F.appShort}: ${unit} at ${place}: ${limit + over}${scale}, ${over}${scale} above the ${limit}${scale} limit. Check the door and food now. Reply 1 if you are on it.`;
    return [
      `**${yes}ne short text, facts first:** which unit and where, the reading, how far past its limit, what to check first, and how to say you have it. For example${u ? ", with one of your units" : ""}:`,
      `“${example}”`,
      `It fits in one text message (160 characters), so it arrives whole on any phone. Replying **1** says you're on it and stops the calls. A sensor that goes quiet, and the all-clear when a unit comes back by itself before anyone answers, are short texts of their own. The wording is the same for everyone and can't be changed; **Send a test alert** on the **Team** tab shows a real one on your phone.`,
    ].join("\n\n");
  }
  // "Is there a limit to how many texts you send?" (costs.allow_message):
  // a ceiling a day for each business, and one text a person an alert.
  function textCapAnswer(ctx) {
    const typed = said(ctx);
    const perAlert = `**Each alert is texted once to each person on call**: more readings from the same unit update that alert instead of sending another text. Only if every text for it fails is it sent again, ${fig(F.smsRetry, "1, 5 and 15")} minutes after the alert opened. A sensor that goes quiet is one text, and so is the all-clear.`;
    const cap = `**There is a ceiling for each business each day: ${fig(F.smsPerDay, "100")} texts (${fig(F.trialSmsPerDay, "15")} on the free trial)**, and ${fig(F.callsPerDay, "30")} phone calls (${fig(F.trialCallsPerDay, "3")} a day on the trial, ${fig(F.trialCalls, "5")} in all). That is far more than real alerts need; a text past it is recorded as held back, not sent.`;
    const one = /\b(?:one|an?|each|per|every) (?:alert|alarm)\b|\bkeep texting\b|\bevery (?:minute|few minutes)\b|\bspam\b|\btoo many\b/i.test(typed);
    return (one ? [perAlert, cap] : [cap, perAlert]).join("\n\n");
  }
  // "Can Theo answer alerts?": by role (accounts.py; an acknowledgement in
  // the console needs an operator, voice_dispatch.acknowledge_incident),
  // from the people who can sign in, first names only.
  const ROLE_LINE = {
    viewer: "a **viewer** sees everything but changes nothing: no **I'm on it**, no **It's fixed**, no limits",
    operator: "an **operator** answers alerts (**I'm on it**, **It's fixed**), adds units and changes limits",
    owner: "an **owner** does all of that, and also the plan, the bills and who can sign in",
  };
  const NOT_A_PERSON = new Set(["i", "we", "you", "they", "he", "she", "it", "my", "our", "the", "a", "an", "this", "that", "there", "someone",
    "somebody", "anyone", "anybody", "everyone", "everybody", "kryozyn", "pilot", "staff", "team", "people", "chef", "chefs", "manager",
    "managers", "viewer", "viewers", "operator", "operators", "owner", "owners", "us", "me", "them", "your", "their", "his", "her", "one",
    "more", "only", "also", "still", "not", "just", "really", "be", "get", "see", "use", "my", "any", "all", "every", "each", "both",
    "sous", "head", "kitchen", "night", "day", "new", "whoever", "who", "what", "which", "a", "able", "allowed", "your", "alerts", "texts"]);
  function peopleNow() {
    try {
      const b = bridge();
      const list = b && typeof b.people === "function" ? b.people() : null;
      return Array.isArray(list) ? list.filter((p) => p && p.name) : null;
    } catch (_) { return null; }
  }
  // 3.48.0: the list of people who can sign in, fetched once when a role
  // is asked about and the Team card hasn't loaded it ("Theo is a viewer"
  // only worked once the Team tab had been opened). First names and roles
  // only; a viewer, who may not read the list, gets the general answer.
  function peopleLater() {
    try {
      const b = bridge();
      if (!b || typeof b.loadPeople !== "function" || !signedIn()) return null;
      const got = b.loadPeople();
      return got && typeof got.then === "function" ? got.then((list) => (Array.isArray(list) ? list : null), () => null) : null;
    } catch (_) { return null; }
  }
  const ROLE_ACT = /\b(?:answer\w*|acknowledg\w*|ack|press\w*|clos\w*|resolv\w*|chang\w*|edit\w*|add\w*|remov\w*|mark\w*|allowed|able|permissions?|role|access|on it|fixed|limits?|do|an? (?:viewer|operator|owner))\b/i;
  function roleName(t) {
    const text = String(t || "");
    const list = peopleNow();
    if (list) {
      const hit = list.find((p) => new RegExp(`\\b${String(p.name).split(/\s+/)[0].replace(/[^A-Za-z'’-]/g, "")}\\b`, "i").test(text));
      if (hit) return { name: words(String(hit.name).split(/\s+/)[0]), role: String(hit.role || "").toLowerCase() };
    }
    const m = /\b(?:can(?:'?t|not)?|could(?:n'?t)?|is|isn'?t|does|doesn'?t|why can'?t|what can|what is|what role does|which role does|what role is)\s+([A-Za-z][a-z'’]+)\s+(?:answer\w*|acknowledg\w*|ack|press\w*|clos\w*|resolv\w*|chang\w*|edit\w*|add\w*|remov\w*|mark\w*|be\b|allowed|able|do\b|have\b|see\b|use\b|get\b|still|say\b|tell\b|hit\b|tap\b|click\b|fix\w*|mute\w*|silenc\w*|an? (?:viewer|operator|owner)\b)/i.exec(text);
    const like = /\b(?:an? )?(?:viewer|operator|owner)s? (?:like|such as|called) ([A-Za-z][a-z'’]+)\b/i.exec(text);
    if (!m && like && !NOT_A_PERSON.has(like[1].toLowerCase()) && like[1].length > 2) return { name: like[1][0].toUpperCase() + like[1].slice(1).toLowerCase(), role: "" };
    const name = m ? m[1].replace(/(?:'|’)s$/, "") : "";
    return name && !NOT_A_PERSON.has(name.toLowerCase()) && name.length > 2 && !namedNow(name) ? { name: name[0].toUpperCase() + name.slice(1).toLowerCase(), role: "" } : null;
  }
  const ROLE_FORM = /\b(?:can(?:'?t|not)?|could(?:n'?t)?|able to|allowed to|allowed|permissions?|role|what can|why can'?t|access|an? (?:viewer|operator|owner))\b/i;
  function roleAsked(t) {
    const text = String(t || "");
    if (!ROLE_FORM.test(text)) return false;
    if (!ROLE_ACT.test(text) || /\b(?:plan|price|trial|sign ?up|text list|call list|alert list)\b/i.test(text)) return false;
    const who = roleName(text);
    if (!who) return false;
    return /\b(?:answer\w*|acknowledg\w*|press\w*|clos\w*|resolv\w*|chang\w*|edit\w*|add\w*|remov\w*|allowed|able|permissions?|role|on it|fixed|limits?|access)\b|\bwhat can \w+ do\b|\bwhat is \w+ allowed\b|\bis \w+ an? (?:viewer|operator|owner)\b/i.test(text);
  }
  function roleAnswer(ctx, again) {
    const typed = said(ctx);
    // The list isn't here yet: fetch it once, then answer.
    if (!again && peopleNow() === null) {
      const later = peopleLater();
      if (later) return later.then(() => roleAnswer(ctx, true));
    }
    const who = roleName(typed);
    const people = peopleNow();
    if (who && !who.role && people && people.length) {
      return `**${who.name} isn't one of the people who can sign in**, so ${who.name} can't press **I'm on it** or **It's fixed** in the console. An owner adds someone under **People who can sign in** on the ${onConsole ? "" : "console's "}**Team** tab, as a viewer, an operator or an owner.\n\nAnyone on **Who gets alerts** can still reply **1** to an alert text, or press 1 on the call, to say they have it, whatever their role.`;
    }
    const asked = (/\bviewers?\b/i.exec(typed) || /\boperators?\b/i.exec(typed) || [""])[0].toLowerCase().replace(/s$/, "");
    const reply = "Anyone on **Who gets alerts** can still reply **1** to an alert text, or press 1 on the call, to say they have it, whatever their role.";
    const where = `Roles are under **People who can sign in** on the ${onConsole ? "" : "console's "}**Team** tab.`;
    const list = `- ${ROLE_LINE.viewer[0].toUpperCase()}${ROLE_LINE.viewer.slice(1)}.\n- ${ROLE_LINE.operator[0].toUpperCase()}${ROLE_LINE.operator.slice(1)}.\n- ${ROLE_LINE.owner[0].toUpperCase()}${ROLE_LINE.owner.slice(1)}.`;
    if (who && ROLE_LINE[who.role]) {
      const change = who.role === "viewer"
        ? ` To let ${who.name} answer alerts in the console, an owner picks **operator** in the **Role** box beside ${who.name} under **People who can sign in** on the ${onConsole ? "" : "console's "}**Team** tab.` : "";
      const line = ROLE_LINE[who.role];
      const isRole = (/\b(?:is|isn'?t) \w+ an? (viewer|operator|owner)\b/i.exec(typed) || [])[1];
      const yes = isRole ? (isRole.toLowerCase() === who.role ? "Yes: " : "No: ") : "";
      return `**${yes}${who.name} is ${who.role === "viewer" ? "a" : "an"} ${who.role}.** ${line[0].toUpperCase()}${line.slice(1)}.${change}\n\n${reply}`;
    }
    if (who) return `Whether ${who.name} can depends on ${who.name}'s role. ${where}\n${list}\n\n${reply}`;
    if (asked) return `${ROLE_LINE[asked][0].toUpperCase()}${ROLE_LINE[asked].slice(1)}. ${where}\n${list}\n\n${reply}`;
    return `${where}\n${list}\n\n${reply}`;
  }

  // ---------------------------------------------------------------- 3.49.0
  //
  // A share of what it saves, where the data is stored, the business's own
  // name, a person on the account, last night's warmest, downloading
  // everything, changing a password, what stops alerts, the roles and the
  // cheapest plan: each from what the code does, never a guess.
  const signedOther = () => signedIn() && !ownPage;
  const supportAt = () => { const dd = own(); return words(F.supportEmail || (dd && dd.support_email) || ""); };
  const writeTo = () => (supportAt() ? `write to ${supportAt()}` : "get in touch through [the help page](/help)");

  // "Do you take a percentage of the food you save me?": no. The price is
  // the plan's flat price (pricing.py), as the home page says: "never a
  // share of what the monitoring saved". The food kept figure is only an
  // estimate shown to the business (food_value.py), charged on nothing.
  const COMMISSION_ASK = /(?:\b(?:percentage|percent|per cent|cut|commission|slice|share)\b|%)[^?]*\b(?:sav\w*|food|stock|protect\w*|money)\b|\bsav(?:e|ed|es|ing|ings)\b[^?]*\b(?:percentage|percent|%|cut|commission|slice|share)\b|\bfees?\b[^?]*\b(?:on|based on|from|tied to)\b[^?]*\bsav\w*|\b(?:pay|charge)\w* (?:you |us |me )?more if (?:you|it|kryozyn) sav\w*|\b(?:bill|charge|price|fee|pay)\w*\b[^?]*\b(?:based on|tied to|linked to|depend\w* on|according to)\b[^?]*\b(?:sav\w*|rescu\w*|stock|food)\b|\bwhat(?:'|’)?s your cut\b|\bwhats your cut\b|\bflat (?:fee|price|rate)\b[^?]*\bpercent\w*|\bpercent\w*\b[^?]*\bflat\b|\bcommission\b|\bper alert\b[^?]*\bpercent\w*/i;
  const COMMISSION = (ctx) => {
    const typed = said(ctx);
    // 3.53.0: "per alert or a percentage?": neither, by name.
    const lead = eitherOr(typed) && /\bper (?:alert|text|call)\b/i.test(typed) ? "**Neither: a flat price, never a share of what the monitoring saved, and nothing per alert.**"
      : yesNoAsked(typed) ? "**No: a flat price, never a share of what the monitoring saved.**" : "**A flat price, never a share of what the monitoring saved.**";
    return [
      `${lead} Starter is $${fig(F.fromPrice, "59")} a month for one café or shop with up to ${fig(F.starterUnits, "3")} fridges or freezers; Growth is $${fig(F.restaurantPrice, "149")} a month a location for a restaurant (up to ${fig(F.unitsPerLocation, "10")} units there, $${fig(F.extraUnit, "15")} each past that). It is the same whatever the alerts save you, and nothing is charged per alert.`,
      `The **food kept** figure on the Money tab is an estimate for you to see what the alerts were worth; nothing is ever charged on it.${signedIn() ? "" : " [See prices](/pricing)"}`,
    ].join("\n\n");
  };

  // "Is my data kept in Europe?": where, not how long. The privacy
  // statement (legal.py, "Where it is stored") names no country: "On our
  // servers and our sub-processors' servers. If you need your data kept in
  // one country, tell us before you sign up."
  const DATA_WHERE_ASK = /\bwhere\b[^?]*\b(?:data|readings?|records?|temps?|temperatures?|information|info)\b[^?]*\b(?:stored|kept|held|hosted|live|lives|saved|located|go|goes|sit|sits)\b|\bwhere(?:'|’)?s (?:the|my|our) data\b|\bwheres the data\b|\b(?:data|readings?|records?|servers?|info\w*)\b[^?]*\b(?:in|inside|within|stay in|kept in|held in|stored in|hosted (?:in|on|by)|located in|on)\b[^?]*\b(?:europe\w*|eu|uk|u\.k\.?|britain|us|u\.s\.?|usa|america|united states|canada|countr(?:y|ies)|aws|amazon|google cloud|azure|the cloud|data ?cent(?:er|re)s?)\b|\b(?:what|which) (?:country|countries|region|data ?cent(?:er|re))\b[^?]*\b(?:servers?|data|hosted|stored|kept)\b|\bwhere (?:do|are|is) (?:you|it) host\w*|\b(?:are|is) (?:you|it|kryozyn) (?:hosted|stored|based) (?:in|on)\b|\b(?:data|readings?|records?|info\w*) (?:ever )?leaves? (?:the )?(?:uk|u\.k\.?|eu|europe|us|usa|country|canada|australia)\b|\bwhere (?:are|is) (?:your|the) servers?\b|\bdata (?:residency|sovereignty|location)\b|\bwhere (?:do|does) (?:you|kryozyn|it) (?:store|keep|host|hold|save|put)\b[^?]*\b(?:data|readings?|records?|temps?|temperatures?|info\w*)\b/i;
  const DATA_WHERE = (ctx) => (ctx && gdpr31(said(ctx)) ? [
    `**The privacy statement doesn't mention GDPR or claim compliance with it, so Pilot can't tell you it is compliant.** Here is what it does say:`,
    `- Where: **on our servers and our sub-processors' servers**, with no country named. If you need your data kept in one country, tell us before you sign up: they would rather say no than surprise you later.`,
    "- What: your readings, the names and mobile numbers of the people on call, and who signs in (passwords scrambled). Nothing is sold or used to train anything.",
    "- Who else: only Twilio (texts and calls), Google (to word an alert) and the mail host get the bit each needs.",
    "- An owner can download everything, or delete everything, from the Setup tab.",
    `For anything the statement doesn't cover, such as a data processing agreement, ${writeTo()}. [Read the privacy statement](/legal#privacy)`,
  ].join("\n") : [
    `**The privacy statement doesn't name a country.** It says your data is stored **on our servers and our sub-processors' servers**, and that if you need your data kept in one country, you tell us before you sign up: they would rather say no than surprise you later.`,
    `So Pilot can't tell you it's in Europe, the US or anywhere else: it isn't stated. Read [the privacy statement](/legal#privacy), or ${writeTo()} to ask.`,
  ].join("\n\n"));

  // "What's the registered company name on our account?": the business's
  // own name, from the account (tenant.company_name), never the maker's.
  // There is no box to change it in the console: support changes it.
  const BIZ_NAME_ASK = /\b(?:company|business|trading|account|registered|shop|restaurant|caf[eé]) name\b|\bname (?:is )?(?:on|of) (?:our|my|the) (?:account|business|company)\b|\bwhat name\b[^?]*\b(?:account|on here|registered)\b|\bwhich (?:business|company|account)\b[^?]*\b(?:signed in|logged in|am i|is this|are we|is it)\b|\bwhat (?:business|company) is (?:this|the|our|my) account\b|\b(?:account|signed in|logged in) (?:is )?(?:under|as)\b|\bname of (?:my|our) (?:business|company|shop|restaurant|caf[eé])\b|\b(?:rename|change|update|edit|fix|correct)\b[^?]*\b(?:our|my|the) (?:company|business|trading)(?: name)?\b|\btrading name\b|\bwhat(?:'|’)?s (?:our|my) (?:business|company|restaurant|caf[eé]|shop) called\b/i;
  const bizNameAsked = (t) => BIZ_NAME_ASK.test(String(t || "")) && !/\byour (?:company|business)\b|\bthe company(?:'|’)s\b|\bwho (?:makes|made|owns|runs)\b|\bkryozyn(?:'|’)?s\b|\bmtrx\b/i.test(String(t || ""));
  function BIZ_NAME(ctx) {
    const typed = said(ctx);
    const change = /\b(?:rename|change|update|edit|fix|correct|wrong|misspel\w*|typo)\b/i.test(typed);
    const dd = own();
    const name = dd && dd.tenant ? words(dd.tenant.company_name) : "";
    const how = `There's no box to change it in the console: ${writeTo()} with the new name, from the account's own email.`;
    if (!name) {
      if (ownPage && signedIn()) return NOT_LOADED;
      return signedIn()
        ? `Pilot can't see your account on this page. Your business's name is at the top of [the console](/console)${change ? `. ${how}` : ", on every bill and on its insurance packs."}`
        : `Pilot can't see an account here. Signed in, your business's name is at the top of [the console](/console) and on every bill. [Sign in](/console)`;
    }
    const asked = /\b(?:under|as|for|called)\s+(.+?)\s*\??$/i.exec(typed);
    let lead = `Your account is for **${name}**`;
    if (asked && yesNoAsked(typed) && !change) {
      const want = wordsIn(asked[1]).filter((w) => !["the", "and", "our", "my"].includes(w));
      const have = wordsIn(name);
      lead = want.length && want.every((w) => have.includes(w)) ? `**Yes: your account is for ${name}**` : `**No: your account is for ${name}**`;
    } else lead = `**${lead.replace(/\*\*/g, "")}**`;
    const registered = /\bregist\w*|\bincorporat\w*|\bcompany number\b|\blegal name\b/i.test(typed)
      ? " That is the name given at sign-up: Pilot has no company number or registration details for your business, because the account doesn't hold any." : "";
    return `${lead}: the name on its bills, its insurance packs and its proof reports.${registered}${change ? `\n\n${how}` : ""}`;
  }

  // "What does Theo do here?", "who is Theo Marsh?": anyone the page knows
  // by first name: the people who can sign in (and their role), Who gets
  // alerts, the rotation and who an alert reaches now. Never a surname, a
  // number or an email.
  function escalationNow() {
    try {
      const b = bridge();
      const e = b && typeof b.escalation === "function" ? b.escalation() : null;
      return e && typeof e === "object" ? e : null;
    } catch (_) { return null; }
  }
  function alertListNow() {
    try {
      const b = bridge();
      const l = b && typeof b.alertList === "function" ? b.alertList() : null;
      return Array.isArray(l) ? l.filter((c) => c && c.name) : null;
    } catch (_) { return null; }
  }
  function knownPeople() {
    const names = new Map();
    const add = (full) => { const n = firstName(full); if (n && n.length > 1) names.set(n.toLowerCase(), n); };
    (peopleNow() || []).forEach((p) => add(p.name));
    (alertListNow() || []).forEach((c) => add(c.name));
    (rotationsNow() || []).forEach((r) => {
      (r.members || []).forEach((m) => add(m && m.full_name));
      (r.schedule || []).forEach((s) => add(s && s.full_name));
      if (r.on_shift_now) add(r.on_shift_now.full_name);
    });
    const e = escalationNow();
    if (e) (e.texted || []).concat(e.rung || []).forEach(add);
    const dd = own();
    if (dd && Array.isArray(dd.texted_first_names)) dd.texted_first_names.forEach(add);
    return names;
  }
  const PERSON_FORM = /\bwho(?:'|’)?s ([a-z][a-z'’-]+)\b|\bwho is ([a-z][a-z'’-]+)\b|\bwhat (?:does|do) ([a-z][a-z'’-]+) do\b|\bwhat(?:'|’)?s ([a-z][a-z'’-]+?)(?:'|’)s (?:role|job|position)\b|\bwhat is ([a-z][a-z'’-]+?)(?: [a-z][a-z'’-]+?)?(?:'|’)s (?:role|job|position)\b|\btell me about ([a-z][a-z'’-]+)\b|\bis ([a-z][a-z'’-]+) on (?:the |our )?(?:alert|text|call|on[\s-]?call) list\b|\bwhat role (?:does|is) ([a-z][a-z'’-]+)\b|\bis ([a-z][a-z'’-]+) on (?:our|the|this) (?:account|team)\b|\bdoes ([a-z][a-z'’-]+) get (?:the )?(?:alert )?(?:texts?|alerts?|calls?)\b|\b(?:tell me |know |wondering )?who ([a-z][a-z'’-]+) is\s*[?.!]*\s*$|\bwhat(?:'|’)?s ([a-z][a-z'’-]+?)(?:'|’)?s? (?:role|job|position)\b/i;
  function personAsked(t) {
    const text = String(t || "");
    if (!(ownPage && signedIn())) return "";
    const m = PERSON_FORM.exec(text);
    if (!m) return "";
    const name = (m.slice(1).find(Boolean) || "").replace(/(?:'|’)s$/, "").toLowerCase();
    if (!name || NOT_A_PERSON.has(name) || ["on", "next", "texted", "allowed", "the", "in", "at"].includes(name)) return "";
    // "whats theos role": the name with an "s" written for "'s" (3.50.0).
    return knownPeople().get(name) || (name.endsWith("s") ? knownPeople().get(name.slice(0, -1)) : "") || "";
  }
  function personAnswer(ctx, again) {
    const typed = said(ctx);
    if (!again && peopleNow() === null) {
      const later = peopleLater();
      if (later) return later.then(() => personAnswer(ctx, true));
    }
    const name = personAsked(typed);
    if (!name) return `Pilot knows the people on your account by first name, from the **Team** tab: the people who can sign in, **Who gets alerts** and the rotation. [Open the Team tab](${PEOPLE_HERE})`;
    const lower = name.toLowerCase();
    const lines = [];
    const person = (peopleNow() || []).find((p) => firstName(p.name).toLowerCase() === lower);
    const role = person ? String(person.role || "").toLowerCase() : "";
    if (role && ROLE_LINE[role]) {
      const line = ROLE_LINE[role].replace(/^an? \*\*\w+\*\* /, "");
      lines.push(`**${name} is ${role === "viewer" ? "a" : "an"} ${role}** on your account: ${name} ${line.replace(/^(sees|answers|does)/, "$1")}.`);
    } else if (peopleNow()) {
      lines.push(`**${name} doesn't sign in** to the console: ${name} isn't under **People who can sign in**.`);
    }
    const list = alertListNow();
    const onList = list ? list.find((c) => firstName(c.name).toLowerCase() === lower) : null;
    if (list) {
      if (onList && onList.active) lines.push(`${name} is on **Who gets alerts**${onList.texts ? "" : " (texts off)"}${onList.calls ? "" : ", with calls off"}.`);
      else if (onList) lines.push(`${name} is on **Who gets alerts** but muted, so isn't texted now.`);
      else lines.push(`${name} isn't on **Who gets alerts**, so isn't texted or rung about an alert.`);
    }
    const rotas = rotationsNow() || [];
    rotas.forEach((r) => {
      const inIt = (r.members || []).some((m) => firstName(m && m.full_name).toLowerCase() === lower)
        || (r.schedule || []).some((s) => firstName(s && s.full_name).toLowerCase() === lower);
      if (!inIt) return;
      if (r.on_shift_now && firstName(r.on_shift_now.full_name).toLowerCase() === lower) {
        const until = shiftEnd(r);
        lines.push(`${name} is on call now in the rotation${until ? `, until ${until}` : ""}.`);
      } else {
        const turn = (r.schedule || []).find((s) => firstName(s && s.full_name).toLowerCase() === lower);
        const from = turn ? shiftWords(turn.starts_local) : "";
        lines.push(`${name} takes turns in the on-call rotation${from ? `; the next turn starts ${from}${r.timezone ? ` ${zoneWord(r.timezone)}` : ""}` : ""}.`);
      }
    });
    if (!lines.length) lines.push(`${name} is named on your account, but Pilot can't see more about ${name} on this page.`);
    lines.push(`Pilot knows people by first name and role only. Their details are on the ${onConsole ? "" : "console's "}**Team** tab.`);
    return lines.join("\n\n");
  }

  // "Which fridge was warmest overnight?": the overview's own overnight
  // warmest and coldest for each unit (console_api.overnight_for: the
  // readings between 10 PM and 6 AM on the business's clock).
  const OVERNIGHT_ASK = /\b(?:overnight|over ?night|last night|during the night|in the night|through the night)\b/i;
  const OVERNIGHT_WHAT = /\b(?:warmest|hottest|highest|max(?:imum)?|warm\w*|hot\w*|temps?|temperatures?|coldest|lowest|min(?:imum)?|peak\w*|worst|read(?:ing)?s?)\b/i;
  const overnightAsked = (t) => OVERNIGHT_ASK.test(String(t || "")) && OVERNIGHT_WHAT.test(String(t || "")) && !IF_ASK.test(String(t || ""));
  function overnightAnswer(ctx) {
    const dd = own();
    if (!dd) return ownPage && signedIn() ? NOT_LOADED : HISTORY(ctx);
    const typed = said(ctx);
    const units = Array.isArray(dd.sensors) ? dd.sensors : [];
    const scope = scopeOf(typed, dd);
    if (scope.unknown || scope.ambiguous.length) return notHere(scope, dd);
    const pool = (scope.units.length ? scope.units : scope.places.length ? scope.here : units);
    const withNight = pool.filter((u) => u && u.overnight && u.overnight.max_display !== null && u.overnight.max_display !== undefined);
    if (!withNight.length) {
      return `Pilot has no readings from last night for ${pool.length === 1 ? `**${unitName(pool[0])}**` : "your units"} on this page${units.some((u) => u && "overnight" in u) ? ": none came in between 10 PM and 6 AM" : ""}. ${HISTORY(ctx)}`;
    }
    const night = withNight[0].overnight;
    const span = `${night.so_far ? "Tonight so far" : "Last night"} (10 PM to ${night.so_far ? "now" : "6 AM"}${night.time_zone ? ` ${zoneWord(night.time_zone)}` : ""})`;
    const deg = (v, u) => degrees(v, u, dd);
    const cold = /\b(?:coldest|lowest|min(?:imum)?|cold\w*)\b/i.test(typed);
    if (withNight.length === 1 && (scope.units.length === 1 || pool.length === 1)) {
      const u = withNight[0];
      const at = clock(u.overnight.max_at);
      const over = u.danger_above_display !== null && u.danger_above_display !== undefined && Number(u.overnight.max_display) > Number(u.danger_above_display);
      return `${span}, **${unitName(u)}** read between **${deg(u.overnight.min_display, u)}** and **${deg(u.overnight.max_display, u)}**${at ? `, warmest at ${at}` : ""}${over ? `: over its ${limitDegrees(u.danger_above_display, u, dd)} limit` : ""}. Its **History** button shows the readings.`;
    }
    const sorted = withNight.slice().sort((a, b) => (cold ? a.overnight.min_display - b.overnight.min_display : b.overnight.max_display - a.overnight.max_display));
    const top = sorted.slice(0, 3).map((u) => {
      const v = cold ? u.overnight.min_display : u.overnight.max_display;
      const at = !cold ? clock(u.overnight.max_at) : "";
      const over = !cold && u.danger_above_display !== null && u.danger_above_display !== undefined && Number(v) > Number(u.danger_above_display);
      return `- **${unitName(u)}**: ${deg(v, u)}${at ? ` at ${at}` : ""}${over ? ` (over its ${limitDegrees(u.danger_above_display, u, dd)} limit)` : ""}`;
    });
    const anyOver = withNight.some((u) => u.danger_above_display !== null && u.danger_above_display !== undefined && Number(u.overnight.max_display) > Number(u.danger_above_display));
    return [
      `${span}, the ${cold ? "coldest" : "warmest"} ${sorted.length === 1 ? "unit" : "units"}:`,
      top.join("\n"),
      `${anyOver ? "" : `None of the ${count(withNight.length, "unit")} with readings went over its limit. `}A unit's **History** button shows its readings, and **Log for an inspector** any night's.`,
    ].join("\n");
  }

  // "Can I download all my data?": Download everything (erase.py, owners).
  const EXPORT_ASK = /\b(?:download|export|copy|backup|back up)\b[^?]*\b(?:all|every|everything|whole|entire)\b|\bdownload everything\b|\b(?:copy|backup|back-up|back up) of (?:all )?(?:my|our|the) (?:data|records|readings)\b|\btake (?:my|our|all (?:my|our)) data\b|\bexport (?:my|our) (?:data|records)\b|\bdownload (?:my|our) (?:\w+ )?data\b/i;
  const exportAsked = (t) => EXPORT_ASK.test(String(t || "")) && !/\b(?:log|inspector|pack|report|invoice|bill|receipt|csv for)\b|\bwho\b/i.test(String(t || ""));
  const EXPORT = (ctx) => [
    `${yesNoAsked(said(ctx)) ? "Yes. " : ""}An owner presses **Download everything** on the ${onConsole ? "" : "console's "}**Setup** tab (under **Download or delete everything**): one file with every record kept for your business, the readings, the alerts and what was done about them, the people and the bills. Passwords, keys and tokens are left out.`,
    `It works any time, cancelled or not, and you don't have to ask us. For one location or dates to print, the **Log for an inspector** is the one.${signedIn() ? "" : " [Sign in](/console)"}`,
  ].join("\n\n");

  // "How do I change my password?" (accounts: POST /me/password, anyone
  // signed in; the form under People who can sign in).
  const PW_ASK = /\b(?:chang\w*|chng\w*|chnge|updat\w*|new|reset\w*|set|edit)\b[^?]*\bpa+s+(?:s|w)?(?:or|ro|r)?d?s?\b|\bpa+s+w?(?:or|ro)d\w*\b[^?]*\b(?:chang\w*|chnge|updat\w*|new|reset\w*)\b|\bpasword\w*|\bpaswrd\b|\bpassowrd\b/i;
  const pwAsked = (t) => PW_ASK.test(String(t || "")) && !/\bforg[eo]t\w*|\blocked out\b|\bcan(?:'|’)?t (?:get|log|sign) in\b|\bsensor\b|\bwi-?fi\b|\bkey\b/i.test(String(t || ""));
  const PW_CHANGE = (ctx) => (signedIn() && password31(said(ctx)) ? `**Sign out, then press Forgot your password? on the sign-in page**: we email you a link to set a new one. While you're still signed in, you can change it on the ${onConsole ? "" : "console's "}**Team** tab, under **People who can sign in**, if you know the current one.` : `${yesNoAsked(said(ctx)) ? "Yes. " : ""}` + (signedIn()
    ? `On the ${onConsole ? "" : "console's "}**Team** tab, under **People who can sign in**, type your current password and a new one (at least 10 characters), and press **Change password**. Everywhere else you're signed in is signed out at once.\n\nForgotten the current one? Sign out and press **Forgot your password?** on the sign-in page.`
    : `Sign in to [the console](/console), then on the **Team** tab, under **People who can sign in**, type your current password and a new one (at least 10 characters), and press **Change password**.\n\nForgotten it? On [the sign-in page](/console) press **Forgot your password?**, or [reset it here](/reset).`));

  // "What happens if I stop paying?": with an agreement running (auth.
  // under_contract), a late bill never stops alerts; reports, certificates
  // and downloads pause after DELINQUENT_AFTER_DAYS. A plan that runs out
  // with nothing running it, like a trial that ends without a plan, is
  // watched for LICENCE_GRACE_DAYS more, then alerts stop.
  const LAPSE_ASK = /\b(?:stop|stopped|don'?t|dont|do not|can'?t|cannot|miss(?:ed)?|skip(?:ped|s)?|late|fail\w*|bounce\w*|unpaid|forget to|behind on|overdue|never)\b[^?]*\b(?:pay\w*|paid|bills?|invoices?|payments?|card)\b|\b(?:pay\w*|bills?|invoices?|payments?|card)\b[^?]*\b(?:late|fails?|failed|bounces?|bounced|declined|unpaid|overdue|missed)\b|\btrial (?:runs out|ends|is over|expires|ran out)\b[^?]*\b(?:haven'?t|havent|not|without|no)\b/i;
  const lapseAsked = (t) => LAPSE_ASK.test(String(t || "")) && !/^\s*(?:any|are there|do (?:i|we) have|have (?:i|we) got)\b[^?]*\b(?:unpaid|overdue|outstanding|late)\b|\bcancel\w*|\brecords?\b|\bdata\b|\breadings?\b|\bdelet\w*|\bclos\w*|\bpaus\w*|\bholiday|\bseason\w*|\bwinter\b|\bsummer\b|\byear\w*|\bcredit card for\b|\bneed (?:a |my )?card\b|\bwithout a card\b|\bno card\b|\btrial\b[^?]*\bcard\b/i.test(String(t || ""));
  function lapseAnswer(ctx) {
    const typed = said(ctx);
    const dd = own();
    const acct = (dd && dd.account) || {};
    const grace = fig(F.graceDays, "14");
    const late = fig(F.delinquentDays, "45");
    const no = (YES_NO_ASK.test(typed) || YES_NO_INSIDE.test(typed)) && /\b(?:stop|switch\w* off|turn\w* off|cut\w* off|cut|lose|end)\b/i.test(typed);
    const billAsked = /\bbills?\b|\binvoices?\b|\bpayments?\b|\bcard\b|\blate\b|\boverdue\b|\bunpaid\b/i.test(typed);
    const bills = `**${no ? "No: a" : "A"} late bill never switches alerts off while your agreement runs.** We send reminders, and once a bill is more than ${late} days late the reports, certificates and downloads pause until it's paid; the monitoring, the texts and the calls carry on.`;
    const trial = `**A free trial is different: it isn't a bill.** One that ends without a plan is still watched, alerts and all, for ${grace} more days, then alerts stop until you choose a plan on the **Money** tab. The same goes for a plan that runs out unpaid with no agreement running.`;
    const kept = "Nothing is deleted either way: the readings, the alerts and the record stay.";
    if (dd && (acct.on_trial || onTrialNow())) {
      const day = acct.expires_at ? dayWords(acct.expires_at) : "";
      const mine = `**You're on the free trial${day ? `, which ends on ${day}` : ""}.** Nothing is billed during it. If it ends without a plan, your units are still watched for ${grace} more days, then alerts stop until you choose a plan on the **Money** tab.`;
      return (billAsked ? [bills, mine, kept] : [mine, bills, kept]).join("\n\n");
    }
    const closing = /\bmonths?\b|\bweeks?\b|\ba while\b|\bfor now\b/i.test(typed)
      ? `Closing for a while? The account pause, for 1, 2 or 3 months, stops the bills and the alerts until the date you pick, with nothing owed: an owner sets it on the ${onConsole ? "" : "console's "}**Money** tab, under **Pause or cancel**.` : "";
    if (dd && acct.under_contract) return [bills.replace("while your agreement runs", "while your agreement runs, and yours is running"), closing, kept].filter(Boolean).join("\n\n");
    return [bills, trial, closing, kept].filter(Boolean).join("\n\n");
  }

  // "Viewer vs operator", "who's allowed to change fridge limits": the
  // roles as the code checks them (accounts.require_role): a viewer reads;
  // an operator also answers alerts, adds, renames and removes units,
  // changes limits and waits, and edits Who gets alerts; an owner also the
  // plan, the bills, who can sign in, the pause and Download everything.
  const ROLES_ASK = /\bviewers?\b[^?]*\b(?:vs\.?|versus|or|and|difference|compared)\b[^?]*\b(?:operators?|owners?)\b|\boperators?\b[^?]*\b(?:vs\.?|versus|or|and|difference|compared)\b[^?]*\b(?:viewers?|owners?)\b|\bowners?\b[^?]*\b(?:vs\.?|versus|difference)\b[^?]*\b(?:viewers?|operators?)\b|\bwhat (?:can|does|do) (?:an? )?(?:viewer|operator|owner)s? (?:do|see|change|have)\b|\bwhat (?:does|do) an? (?:viewer|operator|owner) do\b|\bdifference between (?:an? )?(?:viewer|operator|owner)s? and (?:an? )?(?:viewer|operator|owner)s?\b|\bwhat(?:'|’)?s an? (?:viewer|operator|owner) (?:allowed|able) to\b|\bwhat (?:is )?an? (?:viewer|operator|owner) (?:allowed|able) to\b|\bwho has (?:the )?(?:permission|rights?|access) to (?:change|edit|set|adjust)\b|\bwhich (?:users?|people|staff|roles?) can (?:change|edit|set|adjust)\b|\bwhat roles?\b|\b(?:explain|list)\b[^?]*\broles\b|\broles? (?:are there|do you have|mean|exist)\b|\bwho(?:'|’)?s allowed to\b|\bwho (?:can|is allowed to|may|is able to|gets to) (?:change|edit|set|adjust|alter|move|raise|lower)\b[^?]*\b(?:limits?|thresholds?)\b|\b(?:which|what) role\b[^?]*\b(?:can|to|for|do|does|is)\b|\bcan (?:a |an )?(?:viewers?|operators?|owners?) (?:change|edit|set|answer|add|remove|see|close|press|acknowledge|rename|mute)\b/i;
  const ROLE_CAN = {
    limit: ["operator", "owner"], answer: ["operator", "owner"], add: ["operator", "owner"], remove: ["operator", "owner"], rename: ["operator", "owner"],
    alerts: ["operator", "owner"], see: ["viewer", "operator", "owner"], plan: ["owner"], people: ["owner"],
  };
  function roleAct(t) {
    if (/\blimits?\b|\bthresholds?\b|\bwait\b/i.test(t)) return "limit";
    if (/\bplan\b|\bbill\w*|\bpay\w*|\bcancel\w*|\bpaus\w*/i.test(t)) return "plan";
    if (/\bsign[\s-]?in\b|\blog[\s-]?in\b|\busers?\b|\bpeople who can\b/i.test(t)) return "people";
    if (/\brenam\w*/i.test(t)) return "rename";
    if (/\bremov\w*|\bdelet\w*/i.test(t)) return "remove";
    if (/\badd\w*/i.test(t)) return "add";
    if (/\banswer\w*|\backnowledg\w*|\bclos\w*|\bpress\w*|\bon it\b|\bfixed\b/i.test(t)) return "answer";
    if (/\bmute\b|\bwho gets alerts\b/i.test(t)) return "alerts";
    if (/\bsee\b|\bview\b|\bread\b|\blook\b/i.test(t)) return "see";
    return "";
  }
  function rolesAnswer(ctx) {
    const typed = said(ctx);
    // 3.54.0: "who's the account owner": the names, from People who can sign in.
    const people = ownerWho31(typed) ? peopleNow() : null;
    if (Array.isArray(people) && people.length) {
      const owners = people.filter((x) => x && x.role === "owner").map((x) => words(x.name)).filter(Boolean);
      const rest = people.filter((x) => x && x.role !== "owner").map((x) => `${words(x.name)} (${words(x.role)})`).filter(Boolean);
      if (owners.length) return `**${listed(owners)} ${owners.length === 1 ? "is the owner" : "are the owners"}** of this account.${rest.length ? ` Also signing in: ${listed(rest)}.` : ""} People and roles are under **People who can sign in** on the ${onConsole ? "" : "console's "}**Team** tab.`;
    }
    const where = `Each person's role is set under **People who can sign in** on the ${onConsole ? "" : "console's "}**Team** tab; an owner adds people and picks it, and changes it later in the **Role** box beside their name.`;
    const list = `- A **viewer** sees everything but changes nothing: no **I'm on it**, no **It's fixed**, no limits.\n- An **operator** also answers alerts, adds, renames and removes units, changes limits and alert waits, and edits **Who gets alerts**.\n- An **owner** does all of that, and also the plan, the bills, who can sign in, the pause and **Download everything**.`;
    const act = roleAct(typed);
    const asked = (/\b(viewer|operator|owner)s?\b/i.exec(typed) || [])[1];
    const reply = "Anyone on **Who gets alerts** can still reply **1** to an alert text, whatever their role.";
    if (act && /^\s*(?:so |and |but )?(?:can|could|is|are|may)\b/i.test(typed) && asked) {
      const role = asked.toLowerCase();
      const yes = (ROLE_CAN[act] || []).includes(role);
      return `**${yes ? "Yes" : "No"}: ${role === "owner" ? "an owner" : role === "operator" ? "an operator" : "a viewer"} ${yes ? "can" : "can't"}${act === "limit" ? " change a unit's limit" : ""}.**\n${list}\n\n${where}`;
    }
    if (act === "limit") return `**An operator or an owner** can change a unit's limit (with **Change limit** on its card), its alert wait and its name; a viewer can't.\n${list}\n\n${where}`;
    return `${list}\n\n${where} ${reply}`;
  }

  // "Anything cheaper than Starter?": Starter is the cheapest plan
  // (pricing.py); the trial is free while it runs.
  const CHEAP_ASK = /\bcheap(?:er|est)\b[^?]*\b(?:than starter|plans?|options?|tiers?|one|you (?:have|do|got)|version|package)\b|\bcheapest\b|\banything (?:cheaper|less|lower|under|below)\b|\blowest (?:price|cost|plan|tier|option|package)\b|\b(?:is|are) \$?\d+(?: a month)? (?:the )?(?:lowest|cheapest|least)\b|\b(?:under|below|less than) \$?\d+ (?:a|per) month\b|\bcheaper plan\b|\bless than starter\b|\bfree (?:plan|tier|version|forever)\b/i;
  const cheapAsked = (t) => CHEAP_ASK.test(String(t || "")) && !/\bcalls?\b|\bphon\w*|\byear\w*|\bannual\w*|\b(?:switch|move|change|downgrad\w*|drop|go|swap)\b|\bsensors?\b|\bthermometers?\b|\bfridges? to buy\b/i.test(String(t || ""));
  const CHEAPEST = (ctx) => {
    const paid = Number(fig(F.yearlyCharged, "10"));
    const lead = /\bfree\b/i.test(said(ctx)) ? `**${yesNoAsked(said(ctx)) ? "No: there's" : "There's"} no free plan. Starter is the cheapest`
      : yesNoAsked(said(ctx)) && /\b(?:cheaper|less|lower|under|below)\b/i.test(said(ctx)) ? "**No: Starter is the cheapest plan" : "**Starter is the cheapest plan";
    return [
      `${lead}, at $${fig(F.fromPrice, "59")} a month** for one café or shop with up to ${fig(F.starterUnits, "3")} fridges or freezers: texts and the site-wide alert, no phone calls. Paid yearly it is $${(Number(fig(F.fromPrice, "59")) * paid).toLocaleString("en-US")} a year (${count(Number(fig(F.yearlyCovered, "12")) - paid, "month")} free).`,
      `There is nothing below it. The free trial costs nothing for its ${fig(F.trialDays, "14")} days, and sensors are bought separately.${signedIn() ? "" : " [See prices](/pricing)"}`,
    ].join("\n\n");
  };

  // "Why did Priya keep the food?": the closed alert whose closer, food
  // answer or note is that person's, never the open one.
  const WHY_FOOD = /(?:^\s*y\b|\bwhy\b|\breason\b|\bwhat made\b|\bhow come\b)[^?]*\b(?:keep|kept|keeping|throw\w*|threw|bin\w*|chuck\w*|toss\w*|discard\w*|dump\w*|fine|ok|okay|safe|food|stock)\b|\b(?:kept|threw|binned|chucked|tossed|discarded)\b[^?]*\bwhy\b/i;
  function alertPeople(dd) {
    const names = new Map();
    (dd && Array.isArray(dd.incidents) ? dd.incidents : []).forEach((i) => {
      ["resolved_by_name", "acknowledged_by_name", "food_answered_by_name", "corrective_action_by_name", "resolved_by", "acknowledged_by"].forEach((k) => {
        const n = firstName(i && i[k]);
        if (n && n.length > 1) names.set(n.toLowerCase(), n);
      });
    });
    return names;
  }
  const WHY_FOOD_NAME = /(?:^\s*y|\bwhy|\bhow come)(?:(?:'|’)d| did| has| had| would)\s+([a-z][a-z'’-]+)\s+(?:keep|throw|bin|chuck|toss|discard|dump|decide)\b|^\s*([a-z][a-z'’-]+)\s+(?:kept|threw|binned|chucked|tossed|discarded)\b[^?]*\bwhy\b|\bwhat made ([a-z][a-z'’-]+) (?:decide|think|say|keep|throw)\b|\bwhat reason did ([a-z][a-z'’-]+) give\b/i;
  function foodPersonAsked(t) {
    const text = String(t || "");
    const dd = own();
    if (!dd || !WHY_FOOD.test(text)) return "";
    const known = alertPeople(dd);
    const hit = wordsIn(text).find((w) => known.has(w));
    if (hit) return known.get(hit);
    // Named, but on no alert here: still that person's question, answered
    // as one with nothing of theirs to look back on.
    const m = WHY_FOOD_NAME.exec(text);
    const name = m ? (m.slice(1).find(Boolean) || "").toLowerCase() : "";
    if (!name || NOT_A_PERSON.has(name) || ["we", "you", "they", "staff", "chef", "cook", "the"].includes(name)) return "";
    return name[0].toUpperCase() + name.slice(1);
  }
  function byPerson(i, name) {
    const lower = name.toLowerCase();
    return ["resolved_by_name", "food_answered_by_name", "corrective_action_by_name", "acknowledged_by_name", "resolved_by", "acknowledged_by"]
      .some((k) => firstName(i && i[k]).toLowerCase() === lower);
  }

  // The phrases of 3.49.0 that point at an answer already there: each is
  // one of that answer's fits too (FITS, below).
  const WHO_NEXT = /\bwho(?:'|’)?s (?:called|rung|phoned|texted) (?:after|next)\b|\bwhat order do you (?:call|ring|phone|text)\b|\bwho(?:'|’)?s next\b|\bwho (?:is|gets|do you|will you) (?:next|second|called next|rung next|ring(?:ing)? next)\b|\bwho (?:do|will) you (?:ring|call|phone|text) (?:after|next|if)\b|\b(?:second|next) in line\b|\bescalation (?:order|ladder|list|chain)\b|\bwho gets (?:the )?(?:call|phone call|texted|text)\b[^?]*\b(?:ignor\w*|doesn'?t|don'?t|nobody|no one|first person|answer\w*|pick\w* up)\b|\bif (?:\w+ )?(?:doesn'?t|doesnt|don'?t|dont) (?:pick up|answer)\b[^?]*\bwho\b/i;
  const NO_SENSOR_YET = /\b(?:don'?t|dont|do not|haven'?t|havent|have not) (?:have|own|got|bought)\b[^?]*\b(?:a |any )?(?:sensors?|hardware|probes?)\b|\bno (?:sensors?|hardware) yet\b|\bwaiting (?:on|for) (?:our |my |the )?sensors?\b|\bbefore (?:buying|i buy|we buy|getting) (?:a |any )?sensors?\b/i;
  const CITY_ABROAD = /\b(?:london|manchester|birmingham|leeds|glasgow|edinburgh|liverpool|bristol|cardiff|belfast|dublin|sydney|melbourne|auckland)\b|\bonly (?:for|in) (?:america|the us|the usa|the states|the united states)\b|\bus only\b/i;
  const NO_SMARTPHONE = /\b(?:no|not|don'?t|dont|doesn'?t|without)\b[^?]*\bsmart ?phones?\b|\bold nokias?\b|\bnokias\b/i;
  const FIRST_STEP = /\bwhat (?:should|do) (?:i|we) (?:be )?(?:doing|do) first\b|\bnow (?:i|we)(?:'|’)?(?:ve| have) signed up\b|\bwhat(?:'|’)?s (?:my|our) first (?:step|thing)\b|\b(?:what(?:'|’)?s )?the first thing (?:i|we) (?:should|need to|have to) do\b|\bwhere (?:do|should) (?:i|we) start\b|\bfirst steps?\b|\bstep one\b|\bwhat (?:do|should) (?:i|we) set up first\b|\b(?:just|now) signed up\b|\bsigned up,? (?:now )?what\b/i;
  const LONG_CLOSE = /\b(?:clos(?:ed|es|e|ing)|shut(?:s|ting)?)\b[^?]*\b(?:for|over) (?:the )?(?:\d+|a few|two|three|several|six) (?:weeks?|months?)\b|\b(?:clos(?:ed|e|ing)|shut(?:ting)?)\b[^?]*\b(?:winter|summer|season|january|february|march|refit|renovat\w*)\b|\b(?:clos(?:ed|es|e|ing)|shut(?:s|ting)?)\b[^?]*\b(?:\d+|a few|two|three|several|six) (?:weeks?|months?)\b|\bseasonal (?:business|closure|cafe|café|shop)\b|\boff[\s-]?season\b|\b(?:pause|stop paying)\b[^?]*\b(?:season|winter|months?|while we(?:'|’)?re closed)\b|\blong holiday\b|\bpause (?:the|my|our) account\b/i;
  const PHARMACY_ASK = /\b(?:could|can|would) an? (?:chemist|pharmacy|pharmacist|vet|vets|veterinary (?:clinic|practice)|vet (?:clinic|practice)|clinic|gp|doctor'?s?(?: surgery)?|dentist'?s?)\b[^?]*\buse\b|\blook(?:s)? after (?:a |any )?pharmac\w*|\b(?:work|works|do you do|do you support|support|suit|suits|for|good for|look after|cover)\b[^?]*\b(?:pharmac\w*|chemists?|drug ?stores?)\b|\bpharmac(?:y|ies)\b[^?]*\b(?:any good|pricing|price|cost|plan)\b|\bwe(?:'|’)?re a pharmacy\b|\bpharmacy here\b|\bvaccine fridge in a (?:chemist|pharmacy)\b/i;
  const NAME_WRONG = /\b(?:labell?ed|named|called) wrong(?:ly)?\b|\bwrong (?:label|name)\b|\bcall (?:the|our|my) (?:[\w-]+ ){0,3}(?:fridge|freezer|walk-?in|cooler|unit|chiller|display|cabinet)\b[^?]{0,30}\binstead\b/i;
  const TAKE_OFF = /\btake (?:\w+ )?off (?:the )?(?:alerts?|texts?|list|rota)\b|\bremove (?:\w+ )?from (?:the )?(?:alerts?|texts?)\b/i;
  const NUMBER_FORMAT = { test: (t) => numberAsked(t) || NUMBER_WORDS_ASK.test(String(t || "")) };
  // A number typed in, asked about (3.50.0): "my cook's number is 07700
  // 900456, will that work?", "is +44 7700 900123 ok?", "can I use 020
  // 7946 0000?". Never "add Luis to the alert list, number 555 0199".
  const numberAsked = (t) => {
    const text = String(t || "");
    return /(?:\+|\b00|\b0|\b)\d{3}[\d\s().-]{4,}\d\b/.test(text) && /\b(?:ok|okay|work|works|right|fine|valid|correct|good|accept\w*|use|enough)\b/i.test(text)
      && /\b(?:number|mobile|phone|cell|use|ok|okay|work|right)\b/i.test(text) && !/\badd \w+ (?:to|on)\b|\bhow much\b|\bfridges?\b|\bsensors?\b|\bunits?\b|°|\bdegrees?\b/i.test(text);
  };
  const NUMBER_WORDS_ASK = /\b(?:phone|mobile|cell) numbers?\b[^?]*\b(?:format|look like|written|type)\b|\bformat\b[^?]*\b(?:phone|mobile|number)\b|\bdo i need the \+?\d{1,3}\b|\bcountry code\b|\b0\d{3,4}[\s-]?\d{5,7}\b|\badd (?:a |my )?(?:uk|british|irish|australian|foreign) (?:mobile|number|phone)\b/i;
  const FOOD_USE = /\b(?:stuff|food|stock|things|cakes?)\b[^?]*\b(?:in|from) (?:the )?[\w ,'’-]{0,30}(?:fridge|freezer|cooler|walk-?in)\b[^?]*\b(?:safe|ok|okay|fine|good) to (?:sell|serve|use|eat)\b|\b(?:still )?(?:use|serve|sell)\b[^?]*\b(?:stuff|food|stock|things|cakes?)\b[^?]*\b(?:in|from) (?:the )?[\w ,'’-]{0,30}(?:fridge|freezer|cooler|walk-?in)\b|\bshould (?:we|i) (?:throw out|bin|toss|chuck) (?:the )?[\w ,'’-]{0,30}(?:fridge|freezer) food\b|\b(?:are|r) the [\w -]+ ok after (?:that|the) alert\b/i;
  const YEARLY_LATER = /\b(?:switch|move|change|go|going)\b[^?]*\b(?:to )?(?:yearly|annual\w*)\b[^?]*\b(?:later|at renewal|next year|when it renews|on)?\b|\bmonthly\b[^?]*\b(?:yearly|annual\w*)\b/i;


  // ---------------------------------------------------------------- 3.50.0
  //
  // Each answer below says what the code does: going bust (the agreement
  // and Download everything, legal.py and erase.py), a hack (the landing
  // page's separate sensor, sitewide.py), a login that sees only part of
  // the console (accounts.ROLES: there is none), turning a fridge colder
  // (it only reads), closing the account for good (Cancel my plan, then
  // Delete everything), paying a bill (mail.payment_instructions: bank
  // transfer first, a card link when one is set), the trial's sensor limit
  // (licenses.seat_limit_message), Starter in one honest summary
  // (BILLING.md), what happens while an alert stays open (voice_dispatch,
  // the sweep, food_value.SAFE_HOURS), a unit's coldest and warmest this
  // week (console_api.week_for), and a cellar or other room with a limit
  // of its own.
  const COMPANY_SUBJECT = "(?:you|you guys|you lot|your (?:company|business|firm|startup|service)|the (?:company|business|firm|startup|people behind (?:this|it|kryozyn))|kryozyn|mtrx(?: horizyn)?|horizyn|this company|the company behind (?:this|it))";
  const BUST_ASK = new RegExp(`\\b(?:go(?:es|ing)?|went) (?:bust|bankrupt|broke|under|out of business|into administration|into liquidation|belly up)\\b|\\bbankrupt\\w*|\\binsolven\\w*|\\bliquidat\\w*|\\bout of business\\b|\\b(?:stop|stops|stopped|cease|ceases|ceased) trading\\b|\\bshut(?:s)? up shop\\b|\\bruns? out of (?:money|cash|funding)\\b|\\b${COMPANY_SUBJECT}\\b[^?]*\\b(?:fold|folds|folded|shut(?:s)? down|clos(?:e|es|ed) down|closes|disappear\\w*|vanish\\w*|stops? existing|fails?|goes away|isn'?t around|aren'?t around|no longer exists?)\\b|\\b(?:be|still be|still) around in (?:a few|five|ten|\\d+) years\\b|\\bare you (?:going to be|gonna be) around\\b`, "i");
  const bustAsked = (t) => BUST_ASK.test(String(t || "")) && !/\b(?:fridge|freezer|cooler|compressor|sensor|unit|walk-?in)s? (?:fails?|dies|shuts? down|goes)\b/i.test(String(t || ""));
  const BUST = () => [
    "**The agreements don't say what happens to your records if the company stops trading: nothing in them promises it either way.** Pilot won't make a promise they don't.",
    `What they do say: your readings belong to you, and an owner can press **Download everything** on the ${onConsole ? "" : "console's "}**Setup** tab at any time, cancelled or not, without asking us: one file with every record kept for your business, the readings, the alerts and what was done about them, the people and the bills. Keeping a copy of that file is how to be sure of them.`,
    `The alerts are sent from our servers, so they need the service running. The **Log for an inspector** (on the **Proof** tab) prints any dates as a PDF to keep too. [Read the agreement](/legal)`,
  ].join("\n\n");

  const HACK_ASK = /\bhack\w*|\bcyber\w*|\battack\w*|\bransomware\b|\bmalware\b|\btamper\w*|\bbreak(?:s|ing)? in(?:to)?\b|\bfak(?:e|es|ed|ing) (?:the |a |our )?readings?\b|\bspoof\w*/i;
  // "Can it turn my fridge colder by itself?": it only reads (sitewide.py,
  // the landing page's "It reads, it never controls").
  const CONTROL_ASK = /\b(?:make|turn|get|set|bring|put|keep)\b[^?]{0,40}\bcolder\b|\bcolder by itself\b|\b(?:can|does|will|could) (?:it|you|kryozyn|this|the (?:system|app|sensor)) (?:\w+ )?(?:cool|chill) (?:down )?(?:my|the|our|it)\b|\bremotely (?:cool|chill|lower|adjust|turn)\b|\b(?:cool|chill) (?:down )?(?:my|the|our) [\w -]*?(?:fridge|freezer|walk-?in|cooler)s? (?:remotely|from here|for me|by itself|automatically)\b|\b(?:can|could) you remotely\b|\b(?:adjust|change|set|turn|control)\w* (?:the |my |our |its )?(?:fridge'?s? |freezer'?s? )?thermostat\b|\bthermostat\b[^?]*\b(?:by itself|automatically|for me|remotely|from here|from the app)\b|\b(?:control|controls|run|runs|operate|operates) (?:the |my |our )?compressor\b|\b(?:switch|turn|put) (?:my |the |our )?(?:[\w -]+ )?(?:fridge|freezer|unit|cooling|walk-?in|cooler)s? back on\b|\b(?:switch|turn) (?:the |my )?cooling (?:up|down|on)\b|\bturn the cooling up\b|\b(?:fix|sort|correct) (?:it|the (?:fridge|freezer|problem|temp\w*)) (?:automatically|by itself|itself)\b|\b(?:fix|fixes|sort|sorts|correct|corrects|cool|cools)\b (?:it|the|a|my|our)\b[^?]{0,30}\b(?:automatically|by itself|itself|on its own)\b|\badjust\w* (?:the |my |our )?(?:cooling|temp\w*|thermostat|fridge|freezer)\b[^?]*\b(?:by itself|automatically|itself|on its own)\b|\bautomatically (?:cool|fix|adjust|lower|correct|turn)\b|\b(?:adjusts?|changes?|lowers?|turns? down) the (?:fridge|freezer|temp\w*) when\b|\bdefrost (?:my|the|our) (?:freezer|fridge)s? (?:for me|by itself|remotely|automatically)\b|\bcan (?:it|you|kryozyn) defrost\b|\breplace (?:my|the|our) (?:fridge'?s? |freezer'?s? )?controller\b|\bset the (?:fridge|freezer) temp\w* from\b|\bturn (?:the |my |our )?[\w -]*?(?:fridge|freezer|walk-?in|cooler) down a (?:few|couple of) degrees\b|\bswitch (?:my |the |our )?(?:fridge|freezer) off\b(?! through| via| from)/i;
  const controlAsked = (t) => CONTROL_ASK.test(String(t || "")) && !/\bwhat (?:temp\w*|should)\b[^?]*\bthermostat\b|\bthermostat\b[^?]*\bshould\b|\bwhat (?:should|do) i set\b|\bhack\w*|\b(?:anyone|someone|somebody|attacker|stranger)\b|\balerts?\b|\blimits?\b|\b\d+\s?(?:°|degrees?\b|f\b|c\b)|\bto \d+\b|\bfor (?:a few )?hours?\b|\bto defrost\b/i.test(String(t || ""));
  const CONTROL = (ctx) => [
    `**${YES_NO_ASK.test(said(ctx)) || YES_NO_INSIDE.test(said(ctx)) ? "No. " : ""}${F.appShort} never controls a fridge: it only reads.** A separate sensor in each one sends its readings, and ${F.appShort} has no way to turn a fridge colder, switch it on or off, change its thermostat or put it in defrost.`,
    `What it does instead: when a unit stays out of range past its wait, everyone on call is texted within ${fig(F.textWithinSeconds, "60")} seconds${F.callAfterMinutes ? `, and on plans with calls, phoned if nobody answers in ${fig(F.callAfterMinutes, "10")} minutes` : ""}, so a person can check the door, the power and the setting on the unit itself.`,
    "Because it only reads, it can't be used to change one either: the fridge's own controls stay the only way.",
  ].join("\n\n");

  // "Can our bookkeeper see the invoices but nothing else?": there is no
  // role that sees part of the console (accounts.ROLES: viewer, operator,
  // owner); everyone who can sign in sees every location (SITE_SCOPE).
  const NARROW_ASK = /\b(?:only|just|nothing else|but not|without (?:seeing|access(?:ing)? to)|not the (?:fridges|readings|alerts|temperatures)|read[\s-]?only|restrict\w*|limit (?:a |what |them|him|her|someone|a user|a staff|access)|limited access|billing[\s-]only|invoices? only|bills? only|accounts? only)\b/i;
  const NARROW_WHO = /\b(?:log ?ins?|sign ?ins?|access|see|sees|seeing|view|views|viewing|role|user|users|bookkeepers?|accountants?|book ?keeping|finance|cleaners?|staff member|someone|somebody|a person|login)\b/i;
  const narrowAsked = (t) => {
    const text = String(t || "");
    if (!NARROW_ASK.test(text) || !NARROW_WHO.test(text)) return false;
    if (/\b(?:sites?|locations?|branch(?:es)?|stores?|restaurants?|kitchens?|venues?)\b/i.test(text) || placeNamedNow(text)) return false;
    return /\b(?:bills?|invoices?|billing|payments?|receipts?|accounts? side|temperatures?|readings?|reports?|cleaning|bookkeepers?|accountants?|finance)\b/i.test(text)
      || /\bread[\s-]?only\b|\brestrict\w*|\blimit (?:what|a user|access|someone|them)\b|\blimited access\b/i.test(text);
  };
  const NARROW = () => [
    "**There's no role that sees only part of the console: no billing-only or invoices-only login.** The roles are:",
    "- A **viewer** sees everything but changes nothing: the fridges, the readings, the alerts, the bills and the rest, with no **I'm on it**, no **It's fixed**, no limits.",
    "- An **operator** also answers alerts, adds, renames and removes units, changes limits and alert waits, and edits **Who gets alerts**.",
    "- An **owner** does all of that, and also the plan, the bills, who can sign in, the pause and **Download everything**.",
    "",
    `So a bookkeeper added as a **viewer** can read the bills, and sees the rest a viewer sees. If that's too much, an owner can send them each bill instead: the bills are on the ${onConsole ? "" : "console's "}**Money** tab. People are added under **People who can sign in** on the **Team** tab, by an owner.`,
  ].join("\n");

  // "Can I pay by card?": how a bill says to pay (mail.payment_instructions):
  // bank transfer first when the details are set, a card link when one is.
  const CARD_ASK = /\bdo you (?:do|take|accept|offer|support) (?:direct debit|standing orders?|bank transfers?|cards?|credit cards?|visa|mastercard|amex|apple pay|google pay|paypal|cheques?|checks?|invoices? by)\b|\b(?:pay|paying|payment|payments|accept|take)\b[^?]*\b(?:card|cards|visa|mastercard|amex|american express|apple pay|google pay|paypal|bank transfer|wire|direct debit|standing order|ach|cheque|check|cash|stripe|online)\b|\b(?:credit|debit) cards?\b|\bhow (?:do|can|should) (?:i|we) pay\b|\bhow (?:do|can) (?:i|we) pay (?:the|a|our|my) (?:bill|invoice)s?\b|\bhow do (?:you|we) get paid\b|\bpayment (?:methods?|options?)\b|\bways? to pay\b/i;
  const cardAsked = (t) => CARD_ASK.test(String(t || "")) && !/\b(?:trial|sign ?up|free)\b|\bhow much\b|\bstop\w* pay\w*|\bdon'?t pay|\bnot pay\w*|\bcan'?t pay|\bskip\w*|\bbounc\w*|\bdeclin\w*|\blate\b|\bmiss\w* (?:a )?pay\w*|\bper (?:alert|text|call)\b|\byear\w*|\bmonthly\b|\bshare\b|\bcut\b|\bpercent\w*/i.test(String(t || ""));
  function CARD(ctx) {
    const link = F.payLink === "yes";
    const wire = F.payTransfer === "yes";
    const where = ownPage && signedIn() ? ` Your bills are on the ${onConsole ? "" : "console's "}**Money** tab, under **Bills**.` : "";
    const yes = yesNoAsked(said(ctx)) && /\bcards?\b|\bvisa\b|\bmastercard\b|\bamex\b|\bapple pay\b|\bgoogle pay\b/i.test(said(ctx));
    let lead;
    if (wire && link) lead = `**${yes ? "Yes: e" : "E"}ach bill says how to pay: by bank transfer first, with the details on it, or by card through the link on it, if that is easier.**`;
    else if (link) lead = `**${yes ? "Yes: e" : "E"}ach bill has a link to pay it online, by card.**`;
    else if (wire) lead = `**Bills are paid by bank transfer: the details are on each one.**${yes ? " No card link is set up on this server, so a card can't be used for now." : ""}`;
    else lead = "**How bills are paid isn't set up on this server yet**, so a bill can't say yet whether a card or a bank transfer is the way: ask whoever runs it for you, through [the help page](/help).";
    return [
      `${lead} An overdue bill also shows a **Pay** button at the top of the console when a link is set.${where}`,
      `Nothing is charged by itself: a bill is paid when you pay it. The free trial takes no card at all.`,
    ].join("\n\n");
  }

  // "How do I close our account for good?": Cancel my plan stops the
  // bills (contracts.cancel); Delete everything (erase.py) deletes the
  // business, asking its name and the owner's password, once nothing is
  // owed. Bills already sent are kept, as the law asks.
  const CLOSE_ASK = /\b(?:close|delete|remove|shut|terminate|end|wipe|erase|get rid of)\b[^?]*\b(?:account|business|profile|everything|all (?:my|our) data)\b[^?]*\b(?:for good|permanently|completely|entirely|forever|altogether|and leave)\b|\b(?:close|delete|remove|terminate|wipe|erase|shut down|get rid of) (?:my|our|the) (?:\w+ )?account\b|\b(?:account|business)\b[^?]*\b(?:for good|permanently|completely|entirely)\b|\b(?:cancel|leave)\b[^?]*\band (?:delete|erase|wipe|remove)\b|\bdelete (?:all (?:my|our) data|everything) and (?:leave|go|close)\b|\bremove (?:our|my) (?:business|company) from\b|\bend everything\b|\bclose (?:it|everything) down for good\b/i;
  const closeAsked = (t) => CLOSE_ASK.test(String(t || "")) && !/\b(?:unit|fridge|freezer|sensor|person|user|staff|contact|login|sign ?in)\b[^?]*\b(?:delete|remove)\b|\b(?:delete|remove)\b[^?]*\b(?:unit|fridge|freezer|sensor|person|user|staff|contact|chef|cook|manager)\b|\bsite\b|\blocation\b|\bpause\b/i.test(String(t || ""));
  function CLOSE_ACCOUNT() {
    const dd = own();
    const trial = Boolean(dd && dd.account && dd.account.on_trial) || onTrialNow();
    return [
      `**Two steps, both by an owner in the ${onConsole ? "" : "console's "}tabs:**`,
      trial ? "- A free trial has no plan to cancel: it ends by itself, and nothing moves you to a paid plan."
        : `- **Cancel my plan**, on the **Money** tab under **Pause or cancel**: one press. ${F.cancelRule || "Nothing more is billed after you cancel, and the service carries on to the end of what you have already paid for."}`,
      `- **Delete everything**, on the **Setup** tab under **Download or delete everything**: it deletes the business, its sensors, readings, people, alerts and records straight away. To stop slips it asks for the business's name and your password, and it waits until no bill is unpaid. The bills already sent are kept, because the law asks for them.`,
      "",
      `Press **Download everything** first if you want a copy: once deleted, it can't be brought back. Daily backups hold a copy until they are replaced, and are not used to restore what you deleted. [How long we keep things](/legal#privacy)`,
    ].join("\n");
  }

  // "Can I add a 6th sensor during the trial?": the trial's limit
  // (domain.PLAN_TIERS, licenses.seat_limit_message).
  const TRIAL_CAP_ASK = /\b(?:trial|free trial)\b[^?]*\b(?:\d+(?:st|nd|rd|th)?|six|sixth|seven|eight|ten|more|extra|another|limit\w*|max\w*|how many)\b[^?]*\b(?:sensors?|fridges?|freezers?|units?)\b|\b(?:\d+(?:st|nd|rd|th)?|sixth|six|seven|eight|ten|more|extra|another|how many)\b[^?]*\b(?:sensors?|fridges?|freezers?|units?)\b[^?]*\b(?:trial|free trial)\b|\btrial\b[^?]*\blimited to\b/i;
  const trialCapAsked = (t) => {
    const text = String(t || "");
    if (!TRIAL_CAP_ASK.test(text) || /\bhow much\b|\bcost\w*|\bprice\w*|\bafter\b|\bonce\b|\bends?\b|\bcalls?\b|\bdays?\b/i.test(text)) return false;
    const n = /\b(\d+)(?:st|nd|rd|th)?\b/.exec(text);
    if (n) return Number(n[1]) > Number(fig(F.trialUnits, "5")) || /\bmore than\b|\blimited to\b|\bonly\b|\bmax\w*\b|\bup to\b/i.test(text);
    return /\b(?:sixth|six|seven|eight|ten|more|extra|another|limit\w*|max\w*)\b/i.test(text) || /\bhow many\b[^?]*\b(?:can|could|do|does|will|allowed|allow|use|have|add|connect|put|get|include|cover)\b/i.test(text);
  };
  const ord = (n) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th"}`;
  function TRIAL_UNITS(ctx) {
    if (ownPage && signedIn() && onTrialNow() && roomAsked(said(ctx))) return ROOM(ctx);
    const cap = Number(fig(F.trialUnits, "5"));
    const typed = said(ctx);
    const m = /\b(\d+)(?:st|nd|rd|th)?\b/.exec(typed);
    const want = m ? Number(m[1]) : /\bsixth|six\b/i.test(typed) ? 6 : /\bseven\b/i.test(typed) ? 7 : /\beight\b/i.test(typed) ? 8 : /\bten\b/i.test(typed) ? 10 : null;
    const over = want !== null && want > cap;
    const no = yesNoAsked(typed) && (over || /\bmore\b|\bextra\b|\banother\b/i.test(typed));
    const dd = own();
    const used = dd && dd.tenant && dd.tenant.seats_used != null && onTrialNow() ? ` You have ${dd.tenant.seats_used} of ${cap} in use.` : "";
    return [
      `**${no ? "No: t" : "T"}he free trial lasts ${fig(F.trialDays, "14")} days for up to ${cap} sensors.**${used} A ${ord(want && over ? want : cap + 1)} is refused with a note saying the trial's ${cap} are in use, and nothing is charged.`,
      `To add more, choose a plan on the ${onConsole ? "" : "console's "}**Money** tab: Growth takes up to ${fig(F.unitsPerLocation, "10")} fridges and freezers a location for $${fig(F.restaurantPrice, "149")} a month, then add it again; Starter holds ${fig(F.starterUnits, "3")}. Or keep the trial to your ${cap} most important units while you try it.`,
    ].join("\n\n");
  }

  // "Is the cheap plan any good?": Starter, honestly (BILLING.md).
  const STARTER_ASK = /\b(?:cheap|cheaper|cheapest|basic|small|smallest|entry|lowest|\$?59)\b[^?]*\b(?:plan|tier|one|option|package)\b[^?]*\b(?:any good|good|worth|enough|catch|downside|miss|lose|limit\w*|bad|decent|ok|okay|suitable)\b|\bstarter\b[^?]*\b(?:any good|good enough|worth|enough|catch|downside|drawback|miss out|lose|limit\w*|decent|ok|okay|suitable|for me|for a)\b|\b(?:any good|worth it|catch|downside|drawback|miss out)\b[^?]*\b(?:starter|cheap plan|\$59|59(?: dollar| buck)?s? plan)\b|\bwhat(?:'|’)?s (?:the catch|wrong) with (?:starter|the cheap)\b/i;
  const starterAsked = (t) => STARTER_ASK.test(String(t || "")) && !/\bhow much\b|\bcalls?\b|\bphon\w*|\bswitch\b|\bmove\b|\bdrop\b|\bdowngrad\w*|\bdifference\b|\bvs\b|\bversus\b|\bcompared?\b|\bor growth\b|\bgrowth or\b/i.test(String(t || ""));
  const STARTER = () => [
    `**Starter, $${fig(F.fromPrice, "59")} a month, is the whole alarm for one small place: one location with up to ${fig(F.starterUnits, "3")} fridges or freezers.**`,
    `- What it has: a text to everyone on call within ${fig(F.textWithinSeconds, "60")} seconds when a unit stays out of range, the site-wide alert when several warm at once, the inspector's log, the monthly report, sealed readings and insurance packs. Safety isn't an upsell.`,
    `- What it doesn't: phone calls when a text goes unanswered, the forecast, or room past ${fig(F.starterUnits, "3")} units or a second location. Those come with Growth, $${fig(F.restaurantPrice, "149")} a month a location.`,
    "",
    `So it suits a café or shop with a few units and someone who answers texts; if a missed text at night is the worry, the phone call is the reason to pick Growth.${ownPage && signedIn() ? "" : " [See prices](/pricing)"}`,
  ].join("\n");

  // "If the bakery fridge is still warm in an hour, what happens next?":
  // one alert, not a new one each reading (telemetry: a sustained breach
  // updates it); a call after the wait on plans with calls, down the
  // ladder until somebody presses 1, tried again 5 and 15 minutes later
  // when every call failed at the phone company; past 2 hours the food is
  // at risk (food_value.SAFE_HOURS); It's fixed closes it once back in
  // range.
  const ESCALATE_ASK = /\b(?:still|stays?|staying|remains?|keeps? (?:being|getting)?)\s+(?:warm|hot|too warm|out of range|open|broken|over)\b[^?]*\b(?:in an hour|an hour|for hours?|all night|for a while|after|next|then|what happens)\b|\b(?:in an hour|for an hour|for hours|all night)\b[^?]*\b(?:still|stays?|what happens|next)\b|\bwhat happens (?:next |after )?if (?:nobody|no one|no-one) (?:fixes|acts|does anything|deals with)\b|\bif (?:nobody|no one|no-one) (?:fixes|acts on|deals with|does anything about)\b[^?]*\b(?:alert|fridge|freezer|it)\b|\b(?:alert|it) (?:stays|is left|remains) open\b|\bignored (?:for (?:hours|an hour|a while|the night)|all night|overnight)\b|\bwhat happens after the call\b|\bkeep (?:texting|calling|ringing)\b[^?]*\b(?:warm|open|stays)\b|\b(?:next step|what next) if (?:the |my |our )?[\w ,'’-]{0,30}(?:stays|is still) warm\b|\bdoes it keep (?:texting|calling)\b|\bwhat(?:'|’)?s the next step if\b[^?]*\bwarm\b|\bstays warm\b[^?]*\bnext\b/i;
  const escalateAsked = (t) => ESCALATE_ASK.test(String(t || "")) && !/\bdoor\b|\bpower\b|\bwi-?fi\b|\bfood\b[^?]*\b(?:safe|ok|okay|eat|use)\b/i.test(String(t || ""));
  function ESCALATE(ctx) {
    const dd = own();
    const calls = dd && dd.entitlements && dd.entitlements.calls ? dd.entitlements.calls : null;
    const noCalls = calls && calls.mode === "none";
    const scope = dd ? scopeOf(said(ctx), dd) : null;
    const unit = scope && scope.units.length === 1 ? scope.units[0] : null;
    const live = unit ? liveAlerts(dd).find((i) => i.sensor_id === unit.sensor_id) : null;
    const lines = [];
    if (unit) {
      lines.push(live ? `**${unitName(unit)}** has an open alert now${live.acknowledged_at || live.acknowledged_by_name ? ", and someone has said they have it" : ", and nobody has answered it yet"}. If it is still warm in an hour:`
        : `**${unitName(unit)}** has no open alert now. If it went warm and stayed warm:`);
    } else {
      lines.push("While a unit stays warm, the alert stays open and works like this:");
    }
    lines.push(`- **It stays one alert.** The readings keep updating it, so a failing fridge sends one text, not one every few minutes.`);
    if (noCalls) lines.push(`- **Your plan sends texts, not calls**, so nobody is phoned: everyone on call got the text when it opened. Growth adds a phone call after ${fig(F.callAfterMinutes, "10")} minutes.`);
    else lines.push(`- **On plans with calls, the phone rings** once nobody has pressed **I'm on it** or replied **1** for ${fig(F.callAfterMinutes, "10")} minutes: the people on call in your order, until one answers and presses 1. If every call fails at the phone company, the list is rung again 5 and 15 minutes after.${F.callsLive === "no" ? ` Calls are off on this server, so no phone rings until whoever runs ${F.appShort} for you switches its phone service on.` : ""}`);
    lines.push("- **Past 2 hours out of range**, the alert says **Food at risk: check it**, and asks what happened to the food when it closes.");
    lines.push(`- **It closes** when someone presses **It's fixed** and the unit is back in range, or on its own once it is back. Closing it while still warm needs **Close anyway** and a note.`);
    lines.push("");
    lines.push(`${F.appShort} can't cool the fridge itself: someone has to check the door, the power and the unit.${unit ? "" : " Ask about a unit by name for its alert now."}`);
    return lines.join("\n");
  }

  // A unit's coldest and warmest this week (3.50.0): the overview's
  // `week` (console_api.week_for), the last 7 days on the business's clock.
  const UNIT_WEEK_ASK = /\b(?:coldest|warmest|hottest|lowest|highest|min(?:imum)?|max(?:imum)?)\b[^?]*\b(?:this week|last 7 days|past (?:7 days|week)|last week|in a week|this past week|seven days)\b|\b(?:this week|last 7 days|past week)\b[^?]*\b(?:coldest|warmest|hottest|lowest|highest)\b|\bhow (?:cold|warm|hot|high|low) (?:did|has)\b[^?]*\b(?:get|got|gone|been|go|went|reach\w*)\b[^?]*\b(?:this week|last 7 days|past week|in the last week)\b|\b(?:coldest|warmest|lowest|highest) (?:reading|temp\w*)?\b[^?]*\bthis week\b|\bwhat range\b[^?]*\bthis week\b/i;
  const unitWeekAsked = (t) => UNIT_WEEK_ASK.test(String(t || "")) && (UNIT_WORDS.test(String(t || "")) || namedNow(t)) && !/\balerts?\b|\balarms?\b/i.test(String(t || ""));
  function unitWeekAnswer(ctx) {
    const dd = own();
    if (!dd) return ownPage && signedIn() ? NOT_LOADED : HISTORY(ctx);
    const typed = said(ctx);
    const scope = scopeOf(typed, dd);
    if (scope.unknown || scope.ambiguous.length) return notHere(scope, dd);
    const cold = /\b(?:coldest|lowest|min(?:imum)?|how cold)\b/i.test(typed);
    const units = Array.isArray(dd.sensors) ? dd.sensors : [];
    const pool = scope.units.length ? scope.units : scope.places.length ? scope.here : units;
    if (pool.length !== 1 && !units.some((x) => x && x.week)) return weekAnswer(ctx);
    if (pool.length !== 1) {
      // Several units (3.50.0): the warmest (or coldest) three this week.
      const withWeek = pool.filter((u) => u && u.week && u.week.max_display !== null && u.week.max_display !== undefined);
      if (!withWeek.length) return `Pilot has no week of readings for your units on this page. Each unit's **History** button (the **Fridges** tab) shows its readings, and the **Log for an inspector** on the **Proof** tab every one for the dates you pick.`;
      const sorted = withWeek.slice().sort((a, b) => (cold ? a.week.min_display - b.week.min_display : b.week.max_display - a.week.max_display));
      const shown = (iso) => clock(iso) || "";
      const top = sorted.slice(0, 3).map((u) => {
        const v = cold ? u.week.min_display : u.week.max_display;
        const over = !cold && u.danger_above_display !== null && u.danger_above_display !== undefined && Number(v) > Number(u.danger_above_display);
        return `- **${unitName(u)}**: ${degrees(v, u, dd)}${shown(cold ? u.week.min_at : u.week.max_at) ? ` (${shown(cold ? u.week.min_at : u.week.max_at)})` : ""}${over ? `, over its ${limitDegrees(u.danger_above_display, u, dd)} limit` : ""}`;
      });
      return [`In the last 7 days, the ${cold ? "coldest" : "warmest"} ${sorted.length === 1 ? "unit" : "units"}${scope.places.length ? ` at ${placeWord(scope)}` : ""}:`, top.join("\n"),
        `A reading over a limit is not an alert by itself: a unit alerts only if it stays out past its wait. Ask about a unit by name for its own week, or **How many alerts this week?**`].join("\n");
    }
    if (!units.some((x) => x && x.week)) return weekAnswer(ctx);
    const u = pool[0];
    const wk = u.week;
    if (!wk || wk.max_display === null || wk.max_display === undefined) {
      return `Pilot has no week of readings for **${unitName(u)}** on this page. Its **History** button (the **Fridges** tab) shows its readings, and the **Log for an inspector** on the **Proof** tab every one for the dates you pick.`;
    }
    const deg = (v) => degrees(v, u, dd);
    const at = (iso) => clock(iso) || "";
    const since = wk.from ? (W() && W().date ? W().date(wk.from) : "") : "";
    const span = wk.partial && since ? `since its first reading on ${since}` : "in the last 7 days";
    const lead = cold ? `**${unitName(u)}**'s coldest ${span} was **${deg(wk.min_display)}**${wk.min_at ? ` (${at(wk.min_at)})` : ""}`
      : `**${unitName(u)}**'s warmest ${span} was **${deg(wk.max_display)}**${wk.max_at ? ` (${at(wk.max_at)})` : ""}`;
    const other = cold ? `its warmest ${deg(wk.max_display)}` : `its coldest ${deg(wk.min_display)}`;
    const over = u.danger_above_display !== null && u.danger_above_display !== undefined && Number(wk.max_display) > Number(u.danger_above_display);
    return `${lead}, and ${other}, from ${count(wk.readings, "reading")}.${over ? ` It went over its ${limitDegrees(u.danger_above_display, u, dd)} limit at some point: ask **How many alerts this week?** for whether it stayed out long enough to alert.` : ` It stayed under its ${limitDegrees(u.danger_above_display, u, dd)} limit.`}\n\nIts **History** button shows the readings.`;
  }

  // A beer cellar, a wine room, a flower cooler: any room a sensor can sit
  // in, with a limit of its own (Change limit sets the top one; the API's
  // danger_below the bottom one).
  const NONFRIDGE_ASK = /\b(?:beer |wine |pub |ale )?cellars?\b|\bwine (?:room|store|storage)\b|\bflower (?:cooler|fridge|room|chiller)\b|\bhumidors?\b|\bcigars?\b|\bserver (?:room|rack|cupboard)\b|\bcheese (?:cave|room|cellar)\b|\bcold rooms? (?:for|at) \d+\b|\bkeg (?:room|cooler)\b|\bproduce (?:room|cooler)\b|\b(?:should|must|has to|needs to|kept) (?:stay|be kept|be) (?:at|around|between) \d+(?:\s?(?:°|degrees?))?\s?c\b|\bstay at \d+ degrees\b/i;
  const nonFridgeAsked = (t) => NONFRIDGE_ASK.test(String(t || "")) && !/\bhow much\b|\bprice\b|\bcost\b/i.test(String(t || ""));
  function NONFRIDGE(ctx) {
    const typed = said(ctx);
    // 3.55.0: a trade's own range (fermenters, a fish display, raw food).
    if (tradeRange32(typed)) { const tr = tradeAnswer32(ctx); if (tr) return tr; }
    // 3.54.0: breast milk or a nursery: honest about what the code has
    // (no preset for it), and how to set a range of your own.
    if (milk31(typed)) {
      const cs = scaleNow() === "C" || /\bcelsius\b|°c\b|\bin c\b/i.test(typed);
      const start = cs ? `${toC(fig(F.fridgeLimit, "41"))}°C (${fig(F.fridgeLimit, "41")}°F)` : `${fig(F.fridgeLimit, "41")}°F`;
      return [`**${yesNoAsked(typed) ? "Yes, as a fridge with a limit you set: " : "As a fridge with a limit you set: "}${F.appShort} has no breast-milk setting of its own.** A nursery signs up as **Other / not listed**, so each fridge starts on the food limits: alert if it stays over ${start} for ${fig(F.alertAfterFridge, "20")} minutes.`,
        `- Set the range your health guidance gives with **Change limit** on its card${onConsole ? "" : " in the console"}, and **Alert wait** for how long it may stay out before anyone is texted.`,
        `- ${F.appShort} reads the air in the fridge, not the milk: whether milk is still fine to use is your own guidance's call.`,
        // 3.55.0: as the pricing page says: restaurants, cafés, shops and
        // pharmacies per location, every other trade by quote.
        `- A nursery is priced by quote: the pricing page prices restaurants, cafés, shops and pharmacies per location, and every other trade by quote. ${TALK}${ownPage && signedIn() ? "." : ", or [start a free trial](/signup): 14 days, no card."}`,
      ].join("\n");
    }
    const m = NONFRIDGE_ASK.exec(typed);
    const what = m ? m[0].toLowerCase().replace(/s$/, "") : "room";
    const yes = yesNoAsked(typed) ? "Yes, " : "";
    const c = /\bc\b|celsius/i.test(typed);
    // 3.51.0: "a pub with a cellar and 2 fridges, which plan": the plan
    // first, the cellar counted as one of the units.
    if (/\b(?:which|what) plan\b|\bplan (?:do|would|should) (?:i|we)\b|\bcheap(?:er|est)? plan\b|\bon (?:the )?(?:starter|cheap|cheapest|basic) plan\b|\bhow many (?:sensors?|units?)\b[^?]*\bplan\b/i.test(typed)) {
      const cap = Number(fig(F.starterUnits, "3"));
      // 3.53.0: the units besides the cellar (unitTotal counts every one).
      const summedAll = unitTotal(typed);
      const besides = summedAll ? summedAll.parts.filter((x) => !/^(?:cellar|humidor|room)$/.test(x.noun)) : [];
      const counted = countsIn(typed);
      const others = besides.length ? besides.reduce((a, x) => a + x.n, 0) : counted && counted.units !== null && !summedAll ? counted.units : null;
      const total = others === null ? null : others + 1;
      const fr = (n) => `${n} ${n === 1 ? "fridge" : "fridges"}`;
      const room = what.replace(/^(?:beer|wine|pub|ale) /, "");
      const lead = total === null ? `**Starter: up to ${cap} units, the ${room} counting as one.**`
        : total <= cap ? `**Starter: up to ${cap} units, so ${fr(others)} plus the ${room} fits.**`
          : `**Growth: Starter stops at ${cap} units, and ${fr(others)} plus the ${room} is ${total}.**`;
      const price = total !== null && total > cap ? `Growth is $${fig(F.restaurantPrice, "149")} a month for the location, up to ${fig(F.unitsPerLocation, "10")} units there, with phone calls.`
        : `Starter is $${fig(F.fromPrice, "59")} a month for one location; more units, or phone calls when a text goes unanswered, means Growth ($${fig(F.restaurantPrice, "149")} a month a location).`;
      return [`${lead} ${price}`,
        `The ${what} needs a limit of its own: it starts on a food fridge's ${fig(F.fridgeLimit, "41")}°F, so press **Change limit** on its card and type the highest it may reach.`,
        ownPage && signedIn() ? "" : "[See prices](/pricing)"].filter(Boolean).join("\n\n");
    }
    // 3.52.0: "what limit should a beer cellar have": a range only where
    // the code has one (the wine and art storage trade starts a cellar on
    // its own range, domain.INDUSTRY_PROFILES); none is made up for beer.
    if (/\b(?:limit|range|temp(?:erature)?s?|degrees|how (?:cold|warm)|set (?:it|the limit) (?:to|at)|what (?:should|temp))\b/i.test(typed) && !/\b(?:which|what) plan\b/i.test(typed)) {
      const wine = /\bwine\b/i.test(typed);
      const lo = fig(F.wineLow, ""), hi = fig(F.wineHigh, "");
      const range = wine && lo && hi ? `**Wine: ${F.appShort}'s wine and art storage starts a cellar on ${lo}°F to ${hi}°F**, alerting if it goes outside that, and you can set your own.`
        : `**${F.appShort} has no ${what} range of its own to suggest, so set the one your ${/\bbeer|ale|keg|pub\b/i.test(typed) ? "brewer or beer supplier" : "supplier or local rules"} gives.** A new unit starts on a food fridge's ${fig(F.fridgeLimit, "41")}°F, which a ${what} kept warmer would set off all day.`;
      return [range,
        `- Press **Change limit** on its card${onConsole ? "" : " in the console"} (the **Fridges** tab) and type the highest it may reach${scaleNow() === "C" || c ? ", in °C (the box is in your console's scale)" : ""}; a lowest one too, if it mustn't get too cold, through the API's \`danger_below\` ([the API reference](/developers)).`,
        `- **Alert wait** on its card sets how long it may stay out before anybody is texted.`,
      ].join("\n");
    }
    return [
      `**${yes ? "Yes, with a limit of its own" : "It works with a limit of its own"}.** A wireless sensor can sit in a ${what} as in a fridge, and every unit has its own limit. A new one starts on a food fridge's (${fig(F.fridgeLimit, "41")}°F, alerting if it stays over it for ${fig(F.alertAfterFridge, "20")} minutes), which a ${what} kept warmer than a fridge would set off all day, so set its own straight away.`,
      `- Add it as a fridge on the ${onConsole ? "" : "console's "}**Fridges** tab, then press **Change limit** on its card and type the highest it may reach${c ? " (the box is in your console's scale; °C and °F switch at the top)" : ""}.`,
      "- A lower limit too (a room that mustn't get too cold) is set through the API's `danger_below`: see [the API reference](/developers).",
      `- **Alert wait** on its card sets how long it may stay out before anybody is texted.`,
      "",
      `Prices are the plan's: on Starter or Growth it counts as one of your units.${ownPage && signedIn() ? "" : " [See prices](/pricing)"}`,
    ].join("\n");
  }

  // Two phones at once (3.50.0): the text goes to everyone on call at
  // once; the call walks the ladder one at a time (docs/ALERTS.md).
  const SAME_TIME_ASK = /\b(?:at the same time|at once|simultaneous\w*|together|both at once|in parallel)\b/i;
  const sameTimeAsked = (t) => SAME_TIME_ASK.test(String(t || "")) && /\b(?:calls?|called|phoned?|phoning|ring|rung|rings?|ringing)\b/i.test(String(t || "")) && !/\bhow much\b|\bwhatsapp\b|\bemail\b|\bslack\b|\bdid\b/i.test(String(t || ""));
  function sameTimeAnswer(ctx) {
    const esc = escalationNow();
    const texted = esc ? (esc.texted || []).map(words).filter(Boolean) : [];
    const rung = esc ? (esc.rung || []).map(words).filter(Boolean) : [];
    const call = /\bcalls?\b|\bcalled\b|\bphon\w*|\bring\w*|\brung\b/i.test(said(ctx));
    const lines = [
      `**${call && yesNoAsked(said(ctx)) ? "No for calls, yes for texts: t" : "T"}he text goes to everyone on call at once; the calls go one at a time, in order.**`,
      `When an alert opens, everyone on call is texted together, within ${fig(F.textWithinSeconds, "60")} seconds. On plans with calls, if nobody presses **I'm on it** or replies **1** within ${fig(F.callAfterMinutes, "10")} minutes, ${F.appShort} phones the first person on the list, then the next, stopping at the first who answers and presses 1, so two phones never ring at once.`,
    ];
    if (texted.length) lines.push(`Right now the text goes to **${listed(texted)}**${rung.length ? `, and the calls go to **${rung.join("**, then **")}**` : ""}.`);
    lines.push(`The order is under **Who gets alerts** on the ${onConsole ? "" : "console's "}**Team** tab.`);
    return lines.join("\n\n");
  }

  // "If I miss the text, who else gets it?" (3.50.0): who else is texted
  // now and who is rung after, from the live preview and the rotation.
  const WHO_ELSE_ASK = /\b(?:miss|ignore|don'?t (?:see|answer|reply to|get)|sleep through|can'?t answer|am busy|'m busy|'m asleep|am asleep)\b[^?]*\b(?:texts?|alerts?|calls?|messages?|it)\b[^?]*\bwho\b|\bwho (?:else|then|next)\b[^?]*\b(?:gets?|is told|is texted|knows?|hears?)\b|\bwho gets it if\b|\bwho else is told\b|\bif i don'?t answer who(?:'|’)?s next\b/i;
  const whoElseAsked = (t) => WHO_ELSE_ASK.test(String(t || ""));
  function whoElseAnswer(ctx) {
    const esc = escalationNow();
    if (!esc) return CALLS(ctx);
    const texted = (esc.texted || []).map(words).filter(Boolean);
    const rung = (esc.rung || []).map(words).filter(Boolean);
    const list = (alertListNow() || []).filter((c) => c.active).map((c) => words(c.name)).filter(Boolean);
    const others = list.filter((n) => !texted.includes(n));
    const rota = (rotationsNow() || []).find((r) => r && r.on_shift_now && r.schedule && r.schedule[1]);
    const lines = [];
    if (texted.length > 1) lines.push(`**The text already goes to ${listed(texted)} at once**, so ${texted.length === 2 ? "the other one" : "the others"} get it too.`);
    else if (texted.length === 1) lines.push(`**Right now the text goes to ${texted[0]} alone**${others.length ? ` (on call in your rotation; ${listed(others)} ${others.length === 1 ? "isn't" : "aren't"} on call now, so ${others.length === 1 ? "isn't" : "aren't"} texted)` : ""}.`);
    else lines.push("**Right now nobody would be texted**: add someone under **Who gets alerts**.");
    if (esc.calls && rung.length) {
      lines.push(`If nobody presses **I'm on it** or replies **1** within ${fig(F.callAfterMinutes, "10")} minutes, we phone **${rung.join("**, then **")}**, stopping at the first who answers.${rung.length === 1 ? ` ${rung[0]} is the only one rung now.` : ""}${F.callsLive === "no" ? ` Calls are off on this server, so no phone rings until whoever runs ${F.appShort} for you switches its phone service on.` : ""}`);
    } else {
      lines.push("Your plan sends texts, not calls, so nobody else is phoned.");
    }
    if (rota) lines.push(`**${firstName(rota.schedule[1].full_name)}** takes over at the hand-over, ${shiftWords(rota.schedule[1].starts_local)}${rota.timezone ? ` ${zoneWord(rota.timezone)}` : ""}.`);
    lines.push(`To have someone else always texted too, take them out of the rotation or add them under **Who gets alerts** on the ${onConsole ? "" : "console's "}**Team** tab: anyone in no rotation is always on call.`);
    return lines.join("\n\n");
  }

  // "Which unit has had the most alerts?" (3.50.0), by unit, beside the
  // locations' count (worstSiteAnswer).
  const UNIT_RANK_ASK = /\b(?:which|what) (?:one |unit |fridge |freezer )?(?:of (?:our|my|the) )?(?:units?|fridges?|freezers?|coolers?|chillers?|walk-?ins?|sensors?|one)\b[^?]*\b(?:most|more often|fewest|least|never|worst|best|most reliable|problematic|troublesome|unreliable|trips?|alarms? (?:the )?most|alerts? (?:the )?most|gone off most|goes off most)\b|\brank (?:our|my|the) (?:units?|fridges?|freezers?)\b|\bmost (?:reliable|problematic|troublesome|unreliable) (?:unit|fridge|freezer|cooler)\b|\bour most (?:reliable|problematic|troublesome) (?:unit|fridge|freezer|cooler|one)\b|\bmost alerts one (?:fridge|unit|freezer)\b|\b(?:units?|fridges?|freezers?) (?:with|that had|that has) the most (?:alerts|alarms|problems)\b|\b(?:unit|fridge|freezer|cooler) (?:alerts?|alarms?|trips?) (?:the )?(?:most|least)\b|\bwhich\b[^?]*\b(?:units?|fridges?|freezers?|coolers?|one)\b[^?]*\bkeeps? (?:alerting|alarming|going off|tripping)\b|\b(?:units?|fridges?|freezers?|coolers?)\b[^?]*\bkeeps? (?:alerting|alarming|going off|tripping)\b[^?]*\bwhich (?:one|unit|fridge|freezer)\b|\b(?:units?|fridges?|freezers?|coolers?)\b[^?]*\bmore (?:alerts|alarms|problems) than\b/i;
  const unitRankAsked = (t) => UNIT_RANK_ASK.test(String(t || "")) && /\b(?:alerts?|alarms?|alerting|trips?|trouble|problems?|issues?|gone off|goes off|go off|reliable|problematic|troublesome|unreliable)\b/i.test(String(t || ""))
    && !/\b(?:buy|brand|model|recommend\w*|sensors? (?:is|are) best)\b/i.test(String(t || ""))
    && !/\b(?:sites?|locations?|restaurants?|kitchens?|branch(?:es)?|stores?)\b/i.test(String(t || "")) && !/\b(?:warmest|coldest|hottest|cheapest|buy|brand)\b/i.test(String(t || ""));
  function unitRankAnswer(ctx) {
    const dd = own();
    if (!dd) return ownPage && signedIn() ? NOT_LOADED : "Signed in, I can count each unit's alerts from your own record. [Sign in](/console)";
    const units = Array.isArray(dd.sensors) ? dd.sensors : [];
    const since = Date.now() - 30 * 24 * 3600 * 1000;
    const recent = (dd.incidents || []).filter((i) => i && !i.site_wide && Date.parse(i.opened_at || "") >= since);
    const typed = said(ctx);
    const least = /\b(?:fewest|least|never|most reliable|best)\b/i.test(typed);
    const tally = units.map((u) => ({ u, n: recent.filter((i) => i.sensor_id === u.sensor_id).length }));
    if (!recent.length) return `**No alerts on any of your ${count(units.length, "unit")} in the last 30 days**, so none stands out.`;
    if (least) {
      const none = tally.filter((x) => x.n === 0);
      return `**${none.length} of your ${count(units.length, "unit")} had no alert in the last 30 days**${none.length && none.length <= 4 ? `: ${listed(none.map((x) => words(unitName(x.u))))}` : ""}. ${tally.filter((x) => x.n).map((x) => `${words(unitName(x.u))} had ${count(x.n, "alert")}`).join("; ")}.\n\nA count of alerts, not a verdict on a unit: an alert can be a door left open as easily as a fault.`;
    }
    const ranked = tally.filter((x) => x.n).sort((a, b) => b.n - a.n);
    const top = ranked.filter((x) => x.n === ranked[0].n);
    const lead = top.length === 1 ? `**${words(unitName(top[0].u))}**, with ${count(top[0].n, "alert")} in the last 30 days.`
      : `**A tie**: ${listed(top.map((x) => words(unitName(x.u))))}, with ${count(top[0].n, "alert")} each in the last 30 days.`;
    return `${lead}\n${ranked.slice(0, 5).map((x) => `- ${words(unitName(x.u))}: ${x.n}`).join("\n")}\n\nEvery other unit had none. A count of alerts, not a verdict on a unit: one door left open counts the same as a failing compressor. Ask about a unit by name for its alerts.`;
  }

  // ---------------------------------------------------------------- 3.51.0
  //
  // A person's role changed, the account's own facts (its locations, its
  // clock, the sensors online, a fridge past the plan, the trial's calls
  // left, a card, a longer trial, a real person), an inspector, Bluetooth,
  // and the account's own scale: each from what the code and the page's
  // data say, with the direct answer first.

  // The scale the console shows now (the overview's temperature_unit, the
  // °F/°C button at the top), or null when Pilot can see no account.
  function scaleNow() {
    const dd = own();
    const u = dd ? String(dd.temperature_unit || (dd.tenant && dd.tenant.temperature_unit) || "").toUpperCase() : "";
    return u === "C" || u === "F" ? u : null;
  }
  // "Press °F at the top to show °C", in the account's own scale: a °C
  // account was told to press °F.
  function scaleScreen(typed) {
    const t = String(typed || "");
    const want = /\bfahrenheit\b|°\s?f\b|\bin f\b/i.test(t) && !/\bcelsius\b|\bcentigrade\b|°\s?c\b/i.test(t) ? "F" : "C";
    const other = (u) => (u === "C" ? "F" : "C");
    const now = scaleNow();
    const follows = "the alert texts, the inspector's log and the insurance packs follow";
    if (!now) return { same: false, line: `press **°F** at the top of the console to show every reading in °C (and **°C** to switch back); ${follows}.` };
    if (now === want) return { same: true, line: `your console already shows every reading in °${now}, and ${follows}. **°${now}** at the top of the console switches it to °${other(now)}.` };
    return { same: false, line: `press **°${now}** at the top of the console to show every reading in °${want}; ${follows}.` };
  }
  const capital = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

  // "How do I make Theo an operator?", "change Priya's role to viewer":
  // the Role box beside the person under People who can sign in, owner
  // only, asked first (console.js renderTeam, accounts.py set_role), with
  // the person's role now. Never shown beside your own name, and the last
  // owner stays an owner.
  const ROLE_WORD = "(?:viewers?|operators?|owners?|admins?|administrators?|managers? role|roles?|access level|(?:operator|owner|viewer|admin) (?:access|rights|permissions?|role))";
  const ROLE_CHANGE_ASK = new RegExp(`\\b(?:make|making|made|change|changing|switch|switching|set|setting|turn|turning|move|moving|promot\\w*|demot\\w*|upgrad\\w*|downgrad\\w*|swap\\w*|take \\w+ (?:down|back) to|bump \\w+ up to|give|giving|convert\\w*)\\b[^?]*\\b${ROLE_WORD}\\b|\\b(?:want|need|should|would like)\\b[^?]*\\b(?:to be|be|become|as) (?:an? )?(?:viewer|operator|owner|admin)\\b|\\b(?:viewer|operator|owner) instead\\b|\\b(?:become|be made|turn into) (?:an? )?(?:viewer|operator|owner|admin)\\b|\\bchange (?:the )?role\\b|\\b(?:have|get|given|giving) (?:operator|owner|viewer|admin) (?:access|rights|permissions?|role)\\b|\\b(?:someone|somebody|a user|a person|people|staff|their|his|her|my|someone(?:'|’)s|a user(?:'|’)s|ade(?:'|’)s|\\w+(?:'|’)s) (?:role|access level|permissions)\\b[^?]*\\b(?:change|switch|set|move|edit)\\b`, "i");
  function roleChangeAsked(t) {
    const text = String(t || "");
    if (!ROLE_CHANGE_ASK.test(text)) return false;
    if (/\b(?:viewers?|operators?|owners?) or (?:an? )?(?:viewers?|operators?|owners?)\b|\bwhich role\b|\bwhat role should\b/i.test(text)) return false;
    // What a role may do, or adding a new person, is another answer.
    if (/\bwhat (?:can|does|do)\b[^?]*\b(?:viewers?|operators?|owners?)\b[^?]*\b(?:do|see|change)\b|\b(?:can|could|may) (?:a |an )?(?:viewers?|operators?|owners?)\b|\b(?:viewers?|operators?|owners?) (?:can|could|may|change|see)\b/i.test(text)
      && !/\b(?:make|promot\w*|demot\w*|upgrad\w*|downgrad\w*|switch \w+ to|change (?:\w+ )?\w+(?:'|’)s role|(?:someone|somebody|another person|other people|a user)(?:'|’)?s? role)\b/i.test(text)) return false;
    if (/\blimits?\b|\bthresholds?\b|\bplan\b|\bprice\b|\bfridge|\bfreezer|\bsensor|\bunit\b|\bbusiness owner\b|\bowner of\b|\bnew owner\b|\bsold\b/i.test(text)) return false;
    return /\b(?:viewers?|operators?|owners?|admins?|administrators?|roles?|access level|access|rights|permissions?)\b/i.test(text);
  }
  function roleWanted(t) {
    const all = String(t || "").toLowerCase().match(/\b(?:viewer|operator|owner|admin|administrator)s?\b/g) || [];
    if (!all.length) return "";
    // "from viewer to operator": the one after "to"; else the last named.
    const to = /\bto (?:an? |the )?(viewer|operator|owner|admin|administrator)s?\b/i.exec(String(t || ""));
    const w = (to ? to[1] : all[all.length - 1]).toLowerCase().replace(/s$/, "");
    return w === "administrator" ? "admin" : w;
  }
  function roleChangeAnswer(ctx, again) {
    const typed = said(ctx);
    if (ownPage && signedIn() && !again && peopleNow() === null) {
      const later = peopleLater();
      if (later) return later.then(() => roleChangeAnswer(ctx, true));
    }
    const want = roleWanted(typed);
    const target = want && want !== "admin" ? want : "";
    const a = (r) => (r === "viewer" ? "a" : "an");
    const team = `the ${onConsole ? "" : "console's "}**Team** tab`;
    const where = `under **People who can sign in** on ${team}, then presses **OK** when it asks to confirm`;
    const what = target && ROLE_LINE[target] ? `\n\n${capital(ROLE_LINE[target])}.` : "";
    const rules = "Only an owner sees the **Role** box. It isn't shown beside your own name, so nobody changes their own role, and the last owner can't be made something else. The change is written in **Who did what**; Pilot doesn't change roles itself.";
    const admin = want === "admin" ? " There's no admin role: the roles are viewer, operator and owner, and an **owner** runs everything, the plan, the bills and who can sign in included." : "";
    if (/\b(?:my|my own)\b[^?]*\brole\b|\bmake me\b|\bchange me\b/i.test(typed)) {
      return `**You can't change your own role: the Role box isn't shown beside your own name.** Another owner picks it in the **Role** box beside you ${where}.${what}\n\nThe last owner can't be made something else.`;
    }
    const general = (who) => `**To make ${who} ${target ? `${a(target)} ${target}` : "something else"}, an owner picks ${target || "the new role"} in the Role box beside ${who === "someone" ? "them" : who}** ${where}.${admin}${what}\n\n${rules}`;
    if (!(ownPage && signedIn())) return `${general("someone")}${signedIn() ? "" : " [Start a free trial](/signup)"}`;
    const people = peopleNow();
    const known = knownPeople();
    const asked = (String(typed || "").match(/\b[a-z][a-z'’-]+\b/gi) || []).map((w) => w.replace(/(?:'|’)s$/i, "").toLowerCase());
    const name = asked.find((w) => !NOT_A_PERSON.has(w) && (known.has(w) || (people || []).some((p) => firstName(p.name).toLowerCase() === w)));
    const person = name && people ? people.find((p) => firstName(p.name).toLowerCase() === name) : null;
    if (person) {
      const shown = firstName(person.name);
      const role = String(person.role || "").toLowerCase();
      if (target && role === target) return `**${shown} is already ${a(role)} ${role}.** ${capital(ROLE_LINE[role] || "")}.\n\nTo change it, an owner picks another role in the **Role** box beside ${shown} ${where}.`;
      const now = ROLE_LINE[role] ? ` ${shown} is ${a(role)} ${role} now.` : "";
      return `${general(shown).replace(/\.(\s|$)/, `.${now}$1`)}`;
    }
    if (name && known.has(name)) {
      const shown = known.get(name);
      return `**${shown} doesn't sign in to the console, so there's no role to change.** ${shown} is on your account through **Who gets alerts** or the rotation. To give ${shown} a sign-in${target ? ` as ${a(target)} ${target}` : ""}, an owner presses **Add someone** under **People who can sign in** on ${team}: ${shown}'s name, email, a first password, and the role.${admin}${what}`;
    }
    return `${general("someone")}${people ? "" : ` [Open People who can sign in](${PEOPLE_HERE})`}`;
  }

  // "How many locations do we have?": the count and the names, from the
  // overview's sites and units (the sites answer says it).
  const LOCATIONS_ASK = /\bhow many (?:locations?|sites?|places|branch(?:es)?|restaurants?|kitchens?|stores?|venues?|outlets?)\b(?![^?]*\b(?:can|could|allowed|max\w*|limit|plan|growth|starter|trial|cost|price)\b)|\b(?:what|which|list|name)\b[^?]*\b(?:locations?|sites?|branch(?:es)?)\b[^?]*\b(?:do we have|have we got|on (?:our|my|the|this) account|are set up|set up|called|we have|i have)\b|\b(?:list|name) (?:our|my|the|all)(?: \w+)? (?:locations?|sites?|branch(?:es)?)\b|\bnumber of (?:locations?|sites?|branch(?:es)?)\b|\b(?:more than one|several|multiple) (?:site|location|branch)\b[^?]*\?*$|^\s*(?:list |show |what are )?(?:our|my) (?:locations?|sites?)\s*\??\s*$/i;
  const locationsAsked = (t) => LOCATIONS_ASK.test(String(t || "")) && !/\bonly\b|\bmanagers?\b|\bsee\b|\bdiscount\b|\bhow much\b|\bcost\b|\bprice\b|\badd(?:ing)?\b|\bnew\b|\bmost\b|\bworst\b|\balerts?\b/i.test(String(t || ""));

  // "What time zone is my account on?", "what time is it on my account?":
  // the business's clock (console_api.business_time_zone, the overview's
  // time_zone: the on-call rotation's, else quiet hours', else the one
  // signed up in), and the time on it now. Every alert time on the console
  // and /today, the log and the proof report is said on it, labelled.
  const TZ_ASK = /\btime[\s-]?zones?\b|\btimezones?\b|\bwhat time is it\b(?! in\b)|\bwhat(?:'|’)?s the time\b(?! in\b)|\b(?:account|business|console|kryozyn|system)(?:'|’)?s? (?:clock|time)\b|\blocal time\b(?! in\b)|\b(?:on|in) (?:central|eastern|pacific|mountain|uk|british|london|gmt|bst|utc|european|irish) time\b|\bwhich clock\b|\bwhat clock\b|\bwhat time does (?:the|my|our) (?:console|account|app|kryozyn)\b/i;
  const tzAsked = (t) => TZ_ASK.test(String(t || "")) && !/\bwhat time (?:did|was|were|do|does) (?:the|it|they|an?|we|i)\b(?! (?:console|account|app|kryozyn) think)|\bwhat time is it in\b|\b(?:alerts?|readings?|text) at\b/i.test(String(t || ""));
  function zoneNow(dd) {
    if (dd && dd.time_zone) return String(dd.time_zone);
    const r = (rotationsNow() || []).find((x) => x && x.timezone);
    return r ? String(r.timezone) : "";
  }
  function timeOn(zone) {
    try { return new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: zone }); } catch (_) { return ""; }
  }
  function dayOn(iso, zone) {
    const t = Date.parse(iso || "");
    if (!Number.isFinite(t)) return "";
    try { return new Date(t).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: zone || "UTC" }); } catch (_) {
      return new Date(t).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
    }
  }
  function timezoneAnswer(ctx) {
    const dd = own();
    if (!dd) return NOT_LOADED;
    const typed = said(ctx);
    const zone = zoneNow(dd);
    const team = `the ${onConsole ? "" : "console's "}**Team** tab`;
    const change = `It comes from your on-call rotation's **Time zone** (${team}, **On call now**, **Change**); with no rotation, from someone's quiet hours, else the time zone the business signed up in. Change the rotation's to change it.`;
    if (!zone) {
      const own = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (_) { return ""; } })();
      return `**Your account names no time zone, so times show on this device's own clock${own ? ` (${own.replace(/_/g, " ")})` : ""}.** ${change}`;
    }
    const place = zoneWord(zone) || zone.split("/").pop().replace(/_/g, " ");
    const now = timeOn(zone);
    const rota = (rotationsNow() || []).some((r) => r && r.timezone === zone);
    const asked = /\b(central|eastern|pacific|mountain|uk|british|london|gmt|bst|utc|european|irish)\b/i.exec(typed);
    const fit = { central: /Chicago|Central/, eastern: /New_York|Eastern|Detroit|Toronto/, pacific: /Los_Angeles|Pacific|Vancouver/, mountain: /Denver|Mountain|Phoenix|Edmonton/,
      uk: /London/, british: /London/, london: /London/, gmt: /London|GMT|UTC/, bst: /London/, utc: /UTC|GMT/, european: /^Europe\//, irish: /Dublin/ };
    const yes = asked && yesNoAsked(typed) ? ((fit[asked[1].toLowerCase()] || /$^/).test(`${zone} ${place}`) ? "Yes: y" : "No: y") : "Y";
    const how = /\bchang\w*|\bset\b|\bswitch\w*|\bwrong\b/i.test(typed);
    return [
      `**${yes}our account is on ${place} time (${zone.replace(/_/g, " ")})${now ? `: it's ${now} there now` : ""}.**`,
      `Every alert time on the console and the Simple view, the inspector's log and the proof report is said on that clock, labelled.${rota ? " It is your on-call rotation's time zone." : ""}`,
      how || !rota ? change : "",
    ].filter(Boolean).join(" ");
  }

  // "Do I need to put a card in?": no. The trial takes no card (signup.py
  // asks for none), and nothing is ever charged by itself: a bill is paid
  // when it is paid (mail.payment_instructions).
  const NOCARD_ASK = /\b(?:need|needs|needed|required?|requires|have to|has to|must|put|enter|entering|give|giving|take|taking|ask(?:s|ing)? (?:for|me for)|want|keep|keeps|store|stores|save|saves|hold|holds|on file|add)\b[^?]*\b(?:(?:credit |debit |bank |my |a |your |our )?cards?|card details|card number|payment (?:details|info\w*|method|card))\b(?![^?]*\bpay(?:ing)? (?:by|with)\b)|\b(?:credit |debit )?cards?\b[^?]*\b(?:needed|required|on file|necessary)\b|\bno (?:credit )?card\b|\bcard[\s-]?free\b|\bwithout (?:a |my |any )?(?:credit )?card\b/i;
  const nocardAsked = (t) => NOCARD_ASK.test(String(t || "")) && !/\b(?:accept|take) (?:credit |debit )?cards\b|\bpay (?:by|with|via|using)\b|\bvisa\b|\bmastercard\b|\bamex\b|\bapple pay\b|\bgoogle pay\b|\bpaypal\b|\bcard (?:bounces|bounced|declined|is declined|fails|failed)\b|\b(?:sim|sd|gift|id|key) ?cards?\b|\bbusiness cards?\b/i.test(String(t || ""));
  function NOCARD() {
    const dd = own();
    const trial = !dd || onTrialNow() || Boolean(dd && dd.account && dd.account.on_trial);
    if (trial) {
      return [
        `**No: the free trial takes no card.** Nothing is billed during its ${fig(F.trialDays, "14")} days, and nothing moves you to a paid plan by itself: you choose one${dd ? ` on the ${onConsole ? "" : "console's "}**Money** tab` : ""} when you're ready.`,
        `When you do, nothing is charged by itself either: each bill says how to pay, and is paid when you pay it.${dd ? "" : " [Start a free trial](/signup)"}`,
      ].join("\n\n");
    }
    return `**No: no card is kept on file, and nothing is ever charged by itself.** Each bill says how to pay, and is paid when you pay it; your bills are on the ${onConsole ? "" : "console's "}**Money** tab, under **Bills**.`;
  }

  // "Can I get a longer trial?": a referral code from a business that
  // already uses Kryozyn, or an insurance partner's, typed at sign-up,
  // makes it 30 days (referrals.give_welcome, pricing.REFERRAL_TRIAL_DAYS).
  // It is taken at sign-up only; a trial already running isn't extended.
  const LONGER_ASK = /\b(?:longer|extend\w*|extension|more (?:time|days|weeks?)|extra (?:time|days?|weeks?|month)|another (?:week|month|two weeks))\b[^?]*\btrial\b|\btrial\b[^?]*\b(?:longer|extend\w*|extension|more (?:time|days|weeks?)|extra (?:time|days?|weeks?))\b|\b(?:30|thirty)[\s-]days?(?: free| trial| free trial)\b|\b(?:30|thirty)[\s-]day (?:free )?trial\b|\bmore than (?:14|fourteen) days\b|\b(?:14|fourteen) days\b[^?]*\b(?:longest|maximum|max|only|enough)\b|\b(?:referral|partner|friend(?:'|’)?s?) code\b[^?]*\b(?:longer|trial|days|extend\w*)\b|\bget \d+ days free\b|\b(?:another|extra|more|a few more) (?:week|two weeks|fortnight|month|\d+ days|few days|days)(?: free| of (?:the |my )?(?:free )?trial)\b/i;
  const longerAsked = (t) => LONGER_ASK.test(String(t || "")) && !/\bhow much\b|\bcost\b|\bafter (?:the|my) trial\b|\bsensors?\b|\bcalls?\b/i.test(String(t || ""));
  function LONGER_TRIAL(ctx) {
    const days = fig(F.referralDays, "30");
    const usual = fig(F.trialDays, "14");
    const dd = own();
    const trialNow = dd && (onTrialNow() || (dd.account && dd.account.on_trial));
    const yes = yesNoAsked(said(ctx)) && /\b(?:referral|partner|friend)\b/i.test(said(ctx)) ? "Yes: a" : "A";
    const lead = `**${yes} referral code makes the free trial ${days} days instead of ${usual}.** It comes from a business that already uses ${F.appShort}, or from an insurance partner, and is typed in the **Referral code** box when you sign up.`;
    if (trialNow) {
      return [
        yes === "Yes: a" ? `**Yes: a referral code makes the free trial ${days} days instead of ${usual}, but only typed at sign-up**, so it can't lengthen a trial that has already started, like yours.`
          : `**Not for a trial that has already started: the code is taken at sign-up only.** Yours is the usual ${usual} days. A referral code typed at sign-up makes it ${days}.`,
        `When it ends your fridges are still watched, alerts and all, for ${fig(F.graceDays, "14")} more days while you decide, and nothing is billed until you choose a plan on the ${onConsole ? "" : "console's "}**Money** tab. To ask about more time, ${writeTo()}.`,
      ].join("\n\n");
    }
    if (dd) return `${lead}\n\nYou're past the free trial: your plan is on the ${onConsole ? "" : "console's "}**Money** tab.`;
    return `${lead}\n\nWithout one it is ${usual} days, with no card, and when it ends your fridges are still watched for ${fig(F.graceDays, "14")} more days while you decide. [Start a free trial](/signup)`;
  }

  // "How much is a 12th fridge?": Growth's location price covers up to 10
  // units there; each past that is $15 a month (pricing.EXTRA_UNIT_MONTHLY_USD).
  // Starter holds 3 at one location; a 4th means Growth.
  const EXTRA_ASK = /\b(?:\d{1,3}(?:st|nd|rd|th)|eleventh|twelfth|thirteenth|fourteenth|fifteenth|twentieth)\s+(?:fridge|freezer|unit|sensor|cooler)\b|\b(?:extra|additional|another|one more|each (?:additional|extra)|more) (?:fridges?|freezers?|units?|sensors?|coolers?)\b[^?]*\b(?:cost|price|charge|how much|pay|fee|more|over|past|beyond)\b|\b(?:cost|price|charge|how much|fee)\b[^?]*\b(?:extra|additional|each additional|one more|another|more) (?:fridges?|freezers?|units?|sensors?|coolers?)\b|\b(?:extra|additional) units? (?:price|cost|fee)\b|\bprice per (?:extra|additional) (?:unit|fridge|sensor)\b|\b(?:each|every) (?:fridge|freezer|unit|sensor) (?:over|past|beyond|above) \d+\b|\b(?:over|past|beyond) the (?:limit|plan|allowance)\b[^?]*\b(?:cost|price|charge|how much)\b|\b(?:cost|how much|price)\b[^?]*\b(?:over|past|beyond) the (?:limit|plan|allowance)\b|\bcharge for (?:extra|additional|more) (?:fridges?|freezers?|units?|sensors?)\b|\bdo (?:extra|additional|more) (?:fridges?|freezers?|units?|sensors?) cost\b|\bextra unit price\b/i;
  const extraAsked = (t) => EXTRA_ASK.test(String(t || "")) && !/\btrial\b|\bhow do i add\b|\bhow to add\b/i.test(String(t || ""));
  function EXTRA_UNIT(ctx) {
    const typed = said(ctx);
    const per = Number(fig(F.unitsPerLocation, "10")), extra = Number(fig(F.extraUnit, "15")), growth = Number(fig(F.restaurantPrice, "149"));
    const cap = Number(fig(F.starterUnits, "3"));
    const words2 = { eleventh: 11, twelfth: 12, thirteenth: 13, fourteenth: 14, fifteenth: 15, twentieth: 20 };
    const m = /\b(\d{1,3})(?:st|nd|rd|th)\b/i.exec(typed) || /\b(eleventh|twelfth|thirteenth|fourteenth|fifteenth|twentieth)\b/i.exec(typed);
    const nth = m ? (Number(m[1]) || words2[m[1].toLowerCase()]) : null;
    const rule = `On Growth, $${growth} a month covers up to ${per} fridges and freezers at a location; each one past that is $${extra} a month. Starter holds ${cap} at one location, so a ${ord(cap + 1)} means Growth.`;
    let lead;
    if (nth && nth > per) lead = `**$${extra} a month: Growth's $${growth} covers ${per} fridges and freezers at a location, and the ${ord(nth)} is past them.** So ${nth} at one location is $${(growth + (nth - per) * extra).toLocaleString("en-US")} a month in all ($${growth} + ${nth - per} × $${extra}).`;
    else if (nth && nth > cap) lead = `**Nothing extra on Growth: the ${ord(nth)} is within the ${per} its $${growth} a month covers at a location.** On Starter it would be past its ${cap}, so it means Growth.`;
    else if (nth) lead = `**Nothing extra: the ${ord(nth)} is within Starter's ${cap} at one location ($${fig(F.fromPrice, "59")} a month).**`;
    else lead = `**${yesNoAsked(typed) ? "Yes: $" : "$"}${extra} a month for each fridge or freezer past the ${per} Growth covers at a location.**`;
    const dd = own();
    const units = dd && Array.isArray(dd.sensors) ? dd.sensors : [];
    const plan = dd ? ((dd.subscription && dd.subscription.plan) || (dd.account && dd.account.plan) || "") : "";
    const sites = [...new Set(units.map((u) => u.site_name).filter(Boolean))].map((s) => ({ s, n: units.filter((u) => u.site_name === s).length }));
    const yours = plan === "growth" && sites.length ? ` Yours: ${sites.map((x) => `${words(x.s)} ${x.n}`).join(", ")}, so ${sites.every((x) => x.n < per) ? `each has room for ${sites.length === 1 ? "" : "at least "}${Math.min(...sites.map((x) => per - x.n))} more before any is $${extra}` : "some are past it"}.` : "";
    return [lead, `${rule}${yours}`, signedIn() ? "" : "[Work out your price](/pricing#calc-title)"].filter(Boolean).join("\n\n");
  }

  // "Can I talk to a real person?": where customers write
  // (helpdesk.support_address) and the help page; Pilot itself is not a
  // person.
  const HUMAN_ASK = /\b(?:talk|speak|chat) (?:to|with) (?:a |an |some )?(?:real |actual |live )?(?:person|human|someone|somebody|people|support|sales|agent|team|you guys)\b|\b(?:real|actual|live) (?:person|human|people)\b|\bcontact (?:you|support|sales|the team|your team|kryozyn|customer)\b|\bcustomer (?:service|support|care)\b|\bsupport (?:team|email|line|number|phone|desk)\b|\b(?:phone|email|number) (?:for|to reach|to contact) (?:support|you|kryozyn|help)\b|\bhow (?:do|can) (?:i|we) (?:reach|contact|email|get hold of|get in touch with) (?:you|support|your team|kryozyn|someone|somebody|a person|the team)\b|\bget hold of (?:support|someone|somebody|you)\b|\bwho do (?:i|we) (?:email|write to|contact|call|ring) (?:for|about) (?:help|support|a problem)\b|\bhelp from a (?:person|human)\b|\bcan (?:i|we) (?:call|ring|phone) you\b|\bsomeone (?:i|we) can (?:chat|talk|speak) to\b|\b(?:someone|somebody|a person|anyone|anybody) (?:to|i can|we can) (?:talk|speak|chat) (?:to|with)\b|\bhuman\b|\b(?:your|kryozyn(?:'|’)?s?|the company(?:'|’)s|support(?:'|’)?s?) (?:phone )?(?:number|phone|line|email|address)\b|\bphone number (?:for|to call|to ring) (?:you|kryozyn|support|the company)\b/i;
  const humanAsked = (t) => (HUMAN_ASK.test(String(t || "")) || /^\s*contact(?: us| you| support| form)?\s*[?!.]*\s*$|\bcontact form\b|\bcan (?:i|we) (?:email|e-mail|write to|message) (?:you|kryozyn|support|someone)\b|\b(?:phone|telephone) number (?:i|we) can (?:call|ring)\b|\bnumber (?:i|we) can (?:call|ring)\b/i.test(String(t || "")))
    && !/\bdo you (?:call|phone|ring) (?:us|me)\b|\bon call\b|\bhuman error\b|\bfood\b/i.test(String(t || ""));
  function HUMAN(ctx) {
    // helpdesk.py: the support address when one is set; else the help
    // page's "How do I get help?" says to write to the address on the
    // latest invoice or agreement.
    const at = supportAt();
    const yes = yesNoAsked(said(ctx)) ? "Yes: " : "";
    // No phone line is set anywhere Pilot can read: said so, not guessed.
    const phone = /\bphone\b|\bnumber\b|\bcall (?:you|me)\b|\bring\b/i.test(said(ctx));
    // 3.53.0: a call back asked for: there is none, said first.
    if (callbackAsked(said(ctx))) {
      return [`**No call-back service: a person answers by email.** Use the contact form on the help page${at ? `, or write to ${at}` : ""}, with your name, your email and your message, and say which business you are (and a sensor's name, if it is about one).`,
        `Pilot is built in and answers from the product itself; it isn't a person and can't arrange a call. [Open the contact form](/help#contact)`].join("\n\n");
    }
    // 3.52.0: the contact form on the help page, which anyone can use, and
    // the support address too when one is set.
    const how = `use the contact form on the help page${at ? `, or write to ${at}` : ""}.`;
    const lead = phone ? `**Pilot has no phone number to give you: ${how}**` : `**${capital(`${yes}${how}`)}**`;
    return [
      `${lead} Your name, your email and your message: a person reads it and answers by email. Say which business you are, and if it is about a sensor, its name. Pilot is built in and answers from the product itself; it isn't a person.`,
      `[Open the contact form](/help#contact)`,
    ].join("\n\n");
  }

  // "Is any sensor offline?": a live count from the page's own units (a
  // sensor is online when it has reported in the last 30 minutes,
  // records.Sensor.online, the overview's online and summary).
  const ONLINE_ASK = /\b(?:offline|online|disconnected|connected|reporting|not reporting|stopped reporting|gone quiet|go(?:ne)? silent|down)\b/i;
  const onlineAsked = (t) => {
    const text = String(t || "");
    if (!ONLINE_ASK.test(text)) return false;
    if (!/\b(?:sensors?|devices?|units?|anything|everything|any|all|which|probes?|fridges?|freezers?)\b/i.test(text)) return false;
    if (/\bif\b|\bwhat happens\b|\bwhen\b|\bwi-?fi\b|\binternet\b|\bpower\b|\bbattery\b|\bhow (?:do|can|to)\b|\bwhy\b|\bconnect (?:a|my|the|it)\b|\bset ?up\b|\bwhat does\b|\bmean\b|\bshut ?down\b|\bwind down\b|\bcooling down\b|\btemp\w*/i.test(text)) return false;
    return /^\s*(?:is|are|has|have|any|which|how many|is there|are there|do (?:we|i) have)\b|\b(?:all|every|any)\b[^?]*\b(?:online|offline|connected|reporting|disconnected|down)\b|\b(?:which|any)\b[^?]*\b(?:stopped|not) reporting\b/i.test(text);
  };
  function onlineAnswer(ctx) {
    if (onlineBatteryAsked(said(ctx))) return onlineBatteryAnswer();
    const dd = own();
    if (!dd) return NOT_LOADED;
    const units = Array.isArray(dd.sensors) ? dd.sensors : [];
    const mins = fig(F.offlineMinutes, "30");
    if (!units.length) return `**You have no sensors yet, so none is online or offline.** Once one is added and sends its first reading, its card shows it; a sensor quiet for ${mins} minutes is a text to everyone on call. [Connect your sensor](${CONNECT})`;
    const waiting = units.filter((u) => stateOf(u).state === "waiting_first");
    const off = units.filter((u) => u.online === false && stateOf(u).state !== "waiting_first");
    const last = (u) => (u.last_seen ? `, last heard ${clock(u.last_seen)}` : "");
    const lines = [];
    if (!off.length && !waiting.length) lines.push(`**${units.length === 1 ? "Your sensor is" : `All ${units.length} are`} online**: each has reported in the last ${mins} minutes.`);
    else if (!off.length) lines.push(`**None is offline.** ${units.length - waiting.length} of ${units.length} are online; ${listed(waiting.map((u) => words(unitName(u))))} ${waiting.length === 1 ? "is" : "are"} still waiting for a first reading.`);
    else lines.push(`**${off.length} of ${units.length} ${off.length === 1 ? "is" : "are"} offline**: ${listed(off.slice(0, 6).map((u) => `${words(unitName(u))}${last(u)}`))}${off.length > 6 ? ` and ${off.length - 6} more` : ""}.`);
    lines.push(`A sensor quiet for ${mins} minutes is a text to everyone on call, so you hear about one that stops. Until it reports again, check that fridge with a thermometer. [What to check](/help#sensor-offline)`);
    return lines.join("\n\n");
  }

  // "Will a health inspector accept your records?": honestly, it is a
  // record, not a certificate, and the inspector decides; then where the
  // log is.
  const ACCEPT_ASK = /\b(?:accept\w*|approv\w*|valid|recogni[sz]\w*|certif\w*|good enough|pass|legal|official|count|stand up)\b[^?]*\b(?:inspect\w*|inspectors?|eho|environmental health|health (?:department|dept|officer|inspector|board|authority)|council|food safety|audit\w*|fda|usda|health code|regulators?|authorit\w*)\b|\b(?:inspectors?|eho|environmental health|health (?:department|dept|officer|inspector)s?|council|auditors?|regulators?)\b[^?]*\b(?:accept\w*|approv\w*|take|valid|recogni[sz]\w*|ok with|happy with|good enough|count)\b|\bis (?:kryozyn|it|this|the (?:log|system|app)) (?:certified|approved|accredited|compliant)\b|\b(?:digital|electronic) (?:temperature )?(?:records?|logs?)\b[^?]*\b(?:legal|valid|accepted|allowed|ok)\b/i;
  const acceptAsked = (t) => ACCEPT_ASK.test(String(t || "")) && !/\bhaccp\b|\bwhere\b|\bhow do i (?:get|print|open|find)\b|\binsur\w*/i.test(String(t || ""));
  function ACCEPT() {
    return [
      `**It's a record, not a certificate: whether an inspector accepts it is up to the inspector and your local rules, and ${F.appShort} can't promise it for them.** What it gives them is every reading with its time, each time a unit went out of range and for how long, who was told and who answered, and what was done with the food, sealed so a change made later would show.`,
      `${F.appShort} isn't certified or approved by any authority. Your food safety plan sets the limits; **Change limit** on each unit matches them.`,
      `The **Log for an inspector** is on the ${onConsole ? "" : "console's "}**Proof** tab (on a small account, under **More**): pick the dates, and print it or save it as a PDF.${ownPage && signedIn() ? ` [Open the log for the last 7 days](${LOG_HERE})` : " [Sign in](/console)"}`,
    ].join("\n\n");
  }

  // "Do Bluetooth sensors work?": only through something that puts the
  // readings online. Kryozyn reads a sensor that sends to a web address,
  // or its maker's cloud (sensor_guides.py); some kinds need a gateway.
  const BT_ASK = /\bbluetooth\b|\bble\b/i;
  const btAsked = (t) => BT_ASK.test(String(t || ""));
  function BLUETOOTH() {
    return [
      `**Only through a gateway or hub that puts its readings online.** ${F.appShort} reads a sensor over the internet: one that sends each reading to a web address, or one whose maker's cloud we read every few minutes. Bluetooth reaches only a few metres, so a Bluetooth-only sensor's readings never get here by themselves.`,
      "- With its maker's gateway or a hub that sends to a web address, or to a maker's cloud with an API, it works like any other sensor. Some kinds need a small gateway: about $100 to $300, once per site.",
      "- One that only talks to a phone app nearby doesn't: check with the seller that it has a gateway like that before you buy.",
      "[Which sensors work, brand by brand](/help/sensors)",
    ].join("\n");
  }

  // "What happened with the walk-in freezer at Old Mill?": that unit's
  // last alert, the same story as "when did it last go off".
  const WHAT_HAPPENED = /\bwhat (?:happened|went on|went wrong|was (?:the |that )?(?:problem|issue|matter|trouble)) (?:with|to|at|on|in)\b|\btell me about (?:the|our|my|that) [\w ,'’-]{0,50}\b(?:alert|alarm|problem|incident)\b|\b(?:any|what) (?:problems?|issues?|trouble) (?:with|on|at)\b[^?]*\b(?:lately|recently|before|this week)\b/i;
  const noUnits = () => { const dd = own(); return Boolean(dd) && !(Array.isArray(dd.sensors) && dd.sensors.length); };
  const unitPastAsked = (t) => ownPage && signedIn() && (namedNow(t) || UNIT_WORDS.test(String(t || "")))
    && (WHAT_HAPPENED.test(String(t || "")) || (noUnits() && (PAST_ONE.test(String(t || "")) || LAST_PROBLEM.test(String(t || "")))))
    && !dayIn(t) && !/\bnow\b|\bright now\b|\bcurrently\b|\bat the moment\b|\bif\b|\bhow (?:do|can|to)\b|\b(?:ring|rang|rung|call|called|phoned?|texted|nobody|no one)\b/i.test(String(t || ""));
  // "How much for one little coffee shop?": a price first (Starter).
  const SHOP_ONE = /\b(?:how much|cost\w*|price\w*|pay|charge\w*)\b[^?]*\b(?:one|a single|single|1|a|my|our)\s+(?:(?:little|small|tiny|wee|local|independent)\s+)*(?:coffee shop|coffee bar|caf[eé]|cafe|shop|bakery|deli|kiosk|store|sandwich shop|bar)\b|\b(?:one|a single|single|1)\s+(?:(?:little|small|tiny)\s+)*(?:coffee shop|caf[eé]|cafe|shop|bakery|deli)\b[^?]*\b(?:how much|cost|price)\b/i;
  const shopOneAsked = (t) => SHOP_ONE.test(String(t || "")) && !/\b\d+\s+(?:fridges?|freezers?|units?|sensors?|coolers?)\b|\b(?:two|three|four|five|six|seven|eight|nine|ten)\s+(?:fridges?|freezers?|units?|sensors?)\b|\bpharmac/i.test(String(t || ""));
  // "When does my plan renew?", "what's our monthly bill", "which plan are we on".
  const OWN_BILL = /\b(?:which|what) plan (?:are we|am i|is (?:this|our|my) account) on\b|\bwhat(?:'|’)?s (?:our|my|the) (?:monthly )?bill\b|\b(?:our|my) monthly bill\b|\bwhen (?:does|do|is|will)\b[^?]*\b(?:renew\w*|renewal)\b|\brenewal date\b|\b(?:plan|subscription|contract|account) renew\w*\b/i;
  const ownBillAsked = (t) => ownPage && signedIn() && OWN_BILL.test(String(t || "")) && !/\bcancel\w*|\bswitch\w*|\bchang\w*|\bupgrad\w*|\bdowngrad\w*|\bshould\b|\bwhich plan (?:should|would|for)\b|\bpay (?:by|with)\b|\bstop\w*\b|\bskip\w*|\bmiss\w*|\bdon'?t pay\b|\blate\b|\bkey\b|\binsur\w*|\bproof\b|\bevidence\b|\bmonitor\w*|\bhow many\b|\bsensors?\b|\bhow (?:do|can) (?:i|we) pay\b|\bmove\b|\bstarter\b|\bgrowth\b|\d/i.test(String(t || ""));
  // "What limit is the walk-in freezer set to?": that unit's own limit.
  const UNIT_LIMIT = /\b(?:limits?|thresholds?|alarm (?:limit|temp\w*|point|setting)|alert (?:limit|temp\w*|point|setting)|set (?:to|at))\b/i;
  const unitLimitAsked = (t) => ownPage && signedIn() && UNIT_LIMIT.test(String(t || ""))
    && (namedNow(t) || UNIT_WORDS.test(String(t || "")))
    && !/\b(?:chang\w*|raise|lower|adjust\w*|edit\w*|increase|decrease|move|how (?:do|can|to)|can i|should|recommend\w*|ideal|texts?|calls?|per day|sensors? (?:can|do)|how many|new|start\w*|default|drop|bump|put|make|instead|be set|set (?:the|a|my|our|its|it))\b|\d/i.test(String(t || ""));
  // A visitor's "what limit is the walk-in set to": the limits a unit
  // starts on (no account to read).
  const visitorLimitAsked = (t) => !(ownPage && signedIn()) && /\bwhat\b[^?]*\b(?:limits?|thresholds?)\b[^?]*\b(?:set to|on|for|of)\b|\bwhat (?:is|are) (?:the|its|their) (?:limits?|thresholds?)\b/i.test(String(t || ""))
    && UNIT_WORDS.test(String(t || "")) && !/\b(?:chang\w*|raise|lower|adjust\w*|how (?:do|can|to)|texts?|calls?|sensors? (?:can|do))\b/i.test(String(t || ""));
  // "How many test calls do I have left?": the trial's calls left, as
  // the Team tab says (costs.calls_offer).
  const callsLeftAsked = (t) => /\b(?:calls?|rings?)\b/i.test(String(t || "")) && /\b(?:left|remaining|remain|used up|use up|allowance|quota)\b|\bused (?:our|my|all|the)\b|\bhow many (?:test |trial |alert |phone )?(?:calls?|rings?) (?:do|have|can|will|are|did) (?:i|we)\b/i.test(String(t || ""))
    && !/\bwhy\b|\bnobody\b|\bno one\b|\bmissed\b|\bwho\b|\bper day\b|\ba day\b|\btexts?\b/i.test(String(t || ""));
  // "Do restaurants with 3 locations get a discount?": the chain discount
  // (pricing.CHAIN_DISCOUNT_TIERS), from its first step.
  const DISCOUNT_ASK = /\bdiscount\w*\b|\bcheaper (?:for|with) (?:\d+|two|three|four|five|six|several|multiple|more|many|chains?)\b|\bmulti[\s-]?(?:site|location)s? (?:deal|pric\w*|rate)\b|\bvolume (?:deal|pric\w*|discount)\b|\bdeal for (?:\d+|chains?|multiple|several)\b/i;
  const discountAsked = (t) => DISCOUNT_ASK.test(String(t || "")) && /\b(?:locations?|sites?|restaurants?|branch(?:es)?|stores?|shops?|caf[eé]s?|kitchens?|venues?|outlets?|chains?|multi[\s-]?(?:site|location)s?|groups?|pubs?|bars?)\b/i.test(String(t || ""))
    && !/\byear\w*|\bannual\w*|\breferr\w*|\bfound\w*|\bcoupon\b|\bpromo\w*|\bcharit\w*|\bnon[\s-]?profit\b|\bstudent\b/i.test(String(t || ""));
  // A phone number typed with a question about it: run through the phone
  // table (phones.normalize) and answered Yes or No first.
  const numberCheckAsked = (t) => {
    const text = String(t || "");
    const m = PHONE_IN_TEXT.exec(text);
    if (!m || m[0].replace(/\D/g, "").length < 7 || /\d{4}-\d{2}-\d{2}/.test(text) || /\$\s?\d/.test(text) || /\badd \w+ (?:to|on)\b/i.test(text)) return false;
    return /\b(?:texts?|texted|alerts?|sms|work|works|reach|ok|okay|fine|valid|get|gets|add|check|number|mobile|phone|cell|chef|manager|cook|staff|right|correct)\b/i.test(text);
  };
  // "No alert in October?": a month asked about, before monitoring began.
  const monthAlertsAsked = (t) => ownPage && signedIn() && /\b(?:alerts?|alarms?|problems?|incidents?|went off|go(?:ne)? off)\b/i.test(String(t || ""))
    && !/\b(?:most|least|fewest|worst|rank\w*|which (?:site|location|unit|fridge|freezer))\b/i.test(String(t || ""))
    && Boolean(monthIn(String(t || "").toLowerCase(), new Date())) && !/\b(?:proof|insur\w*|report|claim|bill|invoice|paid|pay)\b/i.test(String(t || ""));
  // "How many fridges on the cheap plan?", "how many locations can Growth have?".
  const PLAN_CAP = /\bhow many\b[^?]*\b(?:fridges?|freezers?|units?|sensors?|locations?|sites?)\b[^?]*\b(?:on|with|in|under) (?:the )?(?:cheap(?:er|est)?|starter|growth|basic|bottom|entry|lowest|smallest) (?:plan|tier|one|level)?\b|\bhow many\b[^?]*\b(?:fridges?|freezers?|units?|sensors?|locations?|sites?)\b[^?]*\b(?:can|does|do|will)\b[^?]*\b(?:growth|starter)\b|\b(?:growth|starter)\b[^?]*\bhow many\b[^?]*\b(?:fridges?|freezers?|units?|sensors?|locations?|sites?)\b/i;
  const planCapAsked = (t) => PLAN_CAP.test(String(t || "")) && !/\btrial\b|\bhow much\b|\bcost\b|\bprice\b|\bcellar\b/i.test(String(t || ""));
  function planCap(ctx) {
    const typed = said(ctx);
    // 3.54.0: Growth's own sensor cap (domain.PLAN_TIERS), and Enterprise past it.
    if (growthCapAsked(typed)) {
      const most = fig(F.growthUnits, "50"), ent = Number(fig(F.enterpriseUnits, "1000")).toLocaleString("en-US");
      if (/\b(?:biggest|largest|top|highest|max\w*) plan\b/i.test(typed)) {
        return `**Enterprise is the largest plan: up to ${ent} sensors**, at the same rate card ($${fig(F.restaurantPrice, "149")} a month a location, up to ${fig(F.unitsPerLocation, "10")} fridges and freezers there), with a contract and invoices for a chain or an estate. Growth takes up to ${most} sensors in all; past ${ent}, ${TALK.replace("Talk", "talk")} for a quote.${signedIn() ? "" : " [See prices](/pricing)"}`;
      }
      if (/\b(?:include|come with|get|cover|give)\b|\b(?:in|included in|with) (?:the )?growth\b/i.test(typed) && !/\b(?:max\w*|most|limit|cap|how many)\b/i.test(typed)) {
        return `**Growth: $${fig(F.restaurantPrice, "149")} a month a location, up to ${fig(F.unitsPerLocation, "10")} fridges and freezers there ($${fig(F.extraUnit, "15")} a month for each past that), up to ${most} sensors in all.** Everything in Starter (texts to everyone on call, the site-wide alert when several units warm at once, the inspector's log and the monthly proof report), plus phone calls until somebody answers and the forecast: a warning before a unit gets too warm.${signedIn() ? "" : " [See prices](/pricing)"}`;
      }
      return `**Growth takes up to ${most} sensors in all**, at any number of locations: $${fig(F.restaurantPrice, "149")} a month a location for up to ${fig(F.unitsPerLocation, "10")} fridges and freezers there, and $${fig(F.extraUnit, "15")} a month for each past that. More than ${most} is Enterprise, up to ${ent} sensors at the same rate card, with a contract and invoices for a chain or an estate.${signedIn() ? "" : " [See prices](/pricing)"}`;
    }
    if (!planCapAsked(typed)) return "";
    const cap = fig(F.starterUnits, "3"), per = fig(F.unitsPerLocation, "10"), extra = fig(F.extraUnit, "15"), growth = fig(F.restaurantPrice, "149");
    const most = F.growthUnits ? ` and up to ${F.growthUnits} sensors in all` : "";
    if (/\bgrowth\b/i.test(typed)) {
      if (/\b(?:locations?|sites?)\b/i.test(typed)) return `**Growth has no limit on locations${most}: each location is $${growth} a month for up to ${per} fridges and freezers there**, and $${extra} a month for each one past that.${signedIn() ? "" : " [See prices](/pricing)"}`;
      return `**Growth: up to ${per} fridges and freezers at each location for its $${growth} a month, and $${extra} a month for each one past that**, with no limit on locations${most}.${signedIn() ? "" : " [See prices](/pricing)"}`;
    }
    return `**Starter: up to ${cap} units, at one location, for $${fig(F.fromPrice, "59")} a month.** A ${ord(Number(cap) + 1)} unit or a second location means Growth: $${growth} a month a location, up to ${per} there and $${extra} a month for each past that, with phone calls.${signedIn() ? "" : " [See prices](/pricing)"}`;
  }
  // The answer to a role, a time zone, a card, a longer trial, a fridge
  // past the plan, a real person, sensors online, an inspector and
  // Bluetooth, by phrase (PHRASES, FITS below).

  // The key idea a question turns on (3.50.0). An answer to the rest of
  // the question that leaves it out answers a different question with a
  // confident lead: "which unit has had the most alerts" got the open
  // alert, "what if your company goes bust" how long readings are kept,
  // "is my data safe if someone hacks my fridge" "Yes." and the privacy
  // statement. Each idea names the answers that carry it; any other answer
  // gives way to the honest note, with the answers that do carry it
  // offered under it (CLOSE_HINTS).
  const KEY_IDEAS = [
    { id: "rank", test: (t) => /\b(?:most|least|fewest|more often|most often|worst|most reliable|least reliable|rank\w*|never (?:alerts?|alarms?|goes off))\b/i.test(t)
      && !/\bthermometers?\b|\bloggers?\b|\bcompetitors?\b|\bother (?:systems?|apps?|products?|services?)\b/i.test(t)
      && /\b(?:alerts?|alarms?|alerting|alarming|trips?|trouble|problems?|issues?|gone off|goes off|go off|went off|reliable|problematic|troublesome|incidents?)\b/i.test(t)
      || (/\bwhich\b/i.test(t) && /\bkeeps? (?:alerting|alarming|going off|tripping)\b/i.test(t)) || /\bmore (?:alerts|alarms|problems) than\b/i.test(t),
      covers: ["worstsite", "unitweek", "overnight", "warmest", "week", "pastalert"] },
    { id: "bust", test: bustAsked, covers: ["bust"] },
    { id: "hack", test: (t) => HACK_ASK.test(t) && !/\bheart attack\b/i.test(t), covers: ["security"] },
    { id: "narrow", test: narrowAsked, covers: ["narrowrole", "sitescope", "canrole", "roles", "insurerview"] },
    { id: "stoppay", test: (t) => /\b(?:stop(?:ped|s)? paying|not pay(?:ing)?|don'?t pay|didn'?t pay|never pay|can'?t (?:afford to )?pay|skip(?:ped)? (?:a |the )?payments?|miss(?:ed)? (?:a |the )?payments?|card (?:bounces|bounced|is declined|declined|fails)|stop the payments?)\b/i.test(t),
      covers: ["lapse", "pause", "cancel", "trialafter", "commission", "retention"] },
    { id: "control", test: controlAsked, covers: ["control", "security", "limits", "limit", "unitpause"] },
    { id: "close", test: closeAsked, covers: ["closeaccount", "export"] },
    { id: "card", test: (t) => /\b(?:credit|debit) cards?\b|\b(?:pay|paying|payment|accept|take)\b[^?]*\b(?:by card|cards|visa|mastercard|amex|apple pay|google pay|paypal|bank transfer|direct debit|cheque)\b/i.test(t),
      covers: ["paycard", "trial", "signup", "lapse", "nocard"] },
    { id: "sametime", test: (t) => SAME_TIME_ASK.test(t) && /\b(?:calls?|called|phoned?|ring|rung|rings?|texts?|texted|alerts?)\b/i.test(t) && !/\bdid\b/i.test(t) && !atOnce32(t), covers: ["calls", "team", "whotold"] },
    { id: "trialcap", test: trialCapAsked, covers: ["trialunits", "trial", "usage", "addunit"] },
  ];
  // The idea a question turns on that this answer doesn't carry, or null.
  function keyIdeaMissed(text, topic) {
    if (!topic) return null;
    const t = String(text || "");
    return KEY_IDEAS.find((k) => k.test(t) && !k.covers.includes(topic.id)) || null;
  }
  const keyed = (text, topic) => (topic && keyIdeaMissed(text, topic) ? null : topic);

  // Words a typed question may use for each answer or link that needs no
  // key (core 1.4.2, matchTyped). With no key, "Is my walk-in fridge OK?"
  // gets "Which fridges need me?" and "How much is it?" the prices, at
  // once, in this browser; nothing is sent. The core takes an item only
  // when two typed words are in its label or here (one, if it is listed
  // here and all that was typed) and no other item on the page comes as
  // close, so a word two of a page's items share makes neither match on its
  // own. Plurals count as one word; "what", "is", "my", "does", "this" and
  // the like never count. (3.32.1: core 1.4.3 drops those before it takes a
  // plural "s" off, so "does" and "this" no longer count as "doe" and "thi";
  // this app's workaround, the two listed on "Which fridges need me?" and
  // "It's fixed now" so they tied, is gone.) Since core 1.4.3 a pill's or a
  // suggestion's own label, typed, always gets that item, and a question
  // nothing fits gets the core's note in the chat, with this page's answers
  // under it (noKeyReply, left at its default), instead of key settings.
  const MATCH = {
    "Which fridges need me?": ["fridge", "freezer", "unit", "warm", "cold", "ok", "fine", "temperature", "temp", "problem", "wrong", "status",
      "walk", "hot", "reading"],
    "What does this alert mean?": ["alert", "alarm", "mean", "warning", "happened", "message", "going"],
    "Is the food still OK?": ["food", "safe", "eat", "keep", "kept", "throw", "thrown", "bin", "spoiled", "bad", "good", "discard", "stock"],
    "How do I connect a sensor?": ["sensor", "connect", "add", "setup", "set", "install", "probe", "device", "new"],
    "Will it work for my café?": ["cafe", "café", "restaurant", "bakery", "kitchen", "coffee", "shop", "bar", "diner", "small", "business"],
    "Who gets the texts?": ["text", "chef", "cook", "staff", "team", "manager", "employee", "colleague", "worker", "person", "people",
      "someone", "add", "roster", "mobile", "invite"],
    "What does it cost?": ["cost", "price", "pricing", "much", "pay", "fee", "month", "monthly", "expensive", "cheap", "subscription", "dollar", "charge",
      "starter", "growth"],
    "See it live": ["demo", "live", "try", "example", "preview", "tour", "sample", "pretend", "watch"],
    "What sensors do I need?": ["sensor", "probe", "device", "hardware", "thermometer", "brand", "buy", "sell", "compatible", "kind", "type", "work"],
    "Log for the inspector": ["log", "inspector", "inspection", "record", "report", "print", "pdf", "haccp", "health", "audit", "history", "export"],
    "It's fixed now": ["fixed", "fix", "close", "closed", "resolve", "resolved", "sorted", "done", "finished", "alert"],
    // 3.35.0: "What did Kryozyn do for me?" ("did" and "do" are little
    // words the matching leaves out, so the ones left must carry it).
    [DID_LABEL]: [F.appShort.toLowerCase(), "summary", "week", "weekly", "worth", "value", "done"],
    "Will a door left open wake us?": ["door", "open", "opened", "opening", "wake", "false", "alarm", "trigger", "set", "minute", "short", "quick", "delay", "wait"],
    "Wi-Fi or power goes off?": ["wifi", "internet", "power", "outage", "cut", "down", "offline", "signal", "connection", "electricity", "blackout"],
    "Do you phone at night?": ["phone", "call", "night", "ring", "voice", "escalate"],
    "Do you phone us?": ["phone", "call", "night", "ring", "voice", "escalate"],
    "Which plan for a café?": ["plan", "cafe", "café", "best", "choose", "pick", "starter", "growth", "small", "restaurant"],
    "What's in the trial?": ["trial", "free", "card", "try", "day", "include"],
    "A fridge is warm: what now?": ["warm", "hot", "too", "freezer", "alarm", "alert", "happen"],
    "A log for the inspector": ["log", "inspector", "inspection", "record", "report", "print", "pdf", "haccp", "health", "audit", "history", "export"],
    "Set up step by step": ["setup", "set", "step", "install", "connect", "guide", "start", "sensor", "instructions"],
    "Power or Wi-Fi goes off?": ["wifi", "internet", "power", "outage", "cut", "down", "offline", "signal", "connection", "electricity", "blackout"],
    "What am I seeing?": ["seeing", "demo", "pretend", "fake", "kitchen", "happening", "screen"],
    "What happens next?": ["happen", "next", "then", "after", "warm", "text", "call", "alert"],
    "Start a free trial": ["trial", "free", "signup", "register", "join", "start"],
    "How do I sign in?": ["sign", "signin", "login", "log", "account", "email", "enter"],
    "I forgot my password": ["forgot", "forgotten", "password", "reset", "lost", "change"],
  };

  // The built-in answers on every page (3.32.0), each with its words: the
  // ones its labels carry above, and a few more. A typed question gets the
  // best of all of them, whichever of the page's pills or suggestions the
  // core matched it to, so "Do you sell sensors?" on the console gets the
  // sensors answer and a tie between two goes to the closer answer rather
  // than to key settings. Read in the browser; nothing is sent.
  // ---------------------------------------------------------------- round 29's answers (3.52.0)
  // A unit named that has an alert open now (the bakery fridge "says 46"):
  // the food question and "how long" are that alert's, not a reading.
  function liveUnitNamed(t) {
    const dd = own();
    if (!dd) return null;
    let units = unitsNamed(String(t || ""), Array.isArray(dd.sensors) ? dd.sensors : []);
    // 3.54.0: a unit's whole name said ("the Commissary Prep fridge,
    // bakery") is that one, though its words name others too.
    if (units.length > 1) {
      const said0 = new Set(wordsIn(t));
      const whole = units.filter((u) => wordsIn(unitName(u)).every((w) => said0.has(w)));
      if (whole.length === 1) units = whole;
      else {
        const hits = units.map((u) => wordsIn(unitName(u)).filter((w) => said0.has(w)).length);
        const most = Math.max(...hits);
        if (hits.filter((n) => n === most).length === 1) units = [units[hits.indexOf(most)]];
      }
    }
    if (units.length !== 1) return null;
    return liveAlerts(dd).some((i) => i.sensor_id === units[0].sensor_id) ? units[0] : null;
  }
  // "remove ade from who gets alerts", "stop texting ade".
  const removeAlertAsked = (t) => /\b(?:remove|take|delete|drop|kick|get rid of)\b[^?]*\b(?:from|off)\b[^?]*\b(?:who gets (?:the )?alerts|alert list|alerts? list|the texts|texts|alerts|call list|the list|rota|rotation)\b|\bstop (?:texting|alerting|calling|messaging|sending (?:the )?(?:alerts|texts) to)\s+(?!me\b|us\b|everyone\b)[a-z]+/i.test(String(t || ""));
  // "where is the inspector log", "what's in the log for the inspector",
  // "does the inspector log show who fixed things".
  const logAsked = (t) => /\b(?:inspector(?:'s|s)?|inspection|haccp|health inspector(?:'s)?) logs?\b|\blogs? for (?:the |an |a )?(?:health )?inspector\b|\bthe log\b[^?]*\b(?:show|say|include|list|record|contain|have)s?\b/i.test(String(t || ""))
    && !/\bhow long\b|\bkeep\b|\bkept\b|\bretain\w*|\bhold on\b|\bdelete\w*|\bstore[ds]?\b|\baccept\w*|\blegal\b|\bgood enough\b|\bwill (?:a |an |the )?(?:health )?inspector\b|\bhack\w*|\btamper\w*|\bfake\b|\bsays closed\b|\bclosed by hand\b/i.test(String(t || ""));
  // "has the dairy cooler had alerts": its history, not whether it is warm now.
  const unitHistoryAsked = (t) => /\bha(?:s|ve) (?:the |our |my )?[\w ,'’-]{0,40}? had (?:any )?(?:alerts?|alarms?|problems?|issues?|trouble)\b|\bany (?:alerts?|alarms?) (?:on|for|from) (?:the |our |my )?[\w ,'’-]{2,40}?\b(?:this|last) (?:week|month)\b/i.test(String(t || "")) && namedNow(t);
  // "is old mill all ok": that location's units now.
  const placeOkAsked = (t) => /^\s*(?:is|are|how(?:'s| is)) (?:everything |it |things |all )?(?:at |in )?(?:the )?[\w ,'’-]{2,40}? (?:all |still )?(?:ok|okay|fine|alright|good|doing)\b/i.test(String(t || "")) && placeNamedNow(t);
  const liveFoodAsked = (t) => /\b(?:is|are) (?:the |my |our )?(?:food|stock)\b[^?]*\b(?:ok|okay|safe|fine|good|still)\b|\b(?:can|should|could) (?:i|we) (?:still )?(?:use|serve|sell|keep|eat)\b|\bsafe to (?:eat|use|serve|sell)\b|\bfood (?:ok|okay|safe)\b/i.test(String(t || ""))
    && !/\b(?:did|was|were|happened|ended up|threw|thrown)\b/i.test(String(t || "")) && Boolean(liveUnitNamed(t));
  const liveHowLongAsked = (t) => /\bhow long (?:has|have|is|'s)\b|\bsince when\b|\bhow long\b[^?]*\b(?:now|so far|been)\b/i.test(String(t || ""))
    && !/\b(?:did|was|were|take|took|until|before anyone|respond\w*|answer\w*)\b/i.test(String(t || "")) && Boolean(liveUnitNamed(t));
  //
  // Slot questions about the account (how many people, a person's number,
  // how many of a kind of unit), who covers while someone is away, an
  // insurer checking a report or asking for a login, a plan never chosen,
  // the default limit in the account's own scale, help, the currency, a
  // phone abroad, a new person who should answer alerts, a question in
  // another language, and quiet hours set or asked about. Each says only
  // what the page's own data and the code say.
  const toC = (f) => { const c = Math.round(((Number(f) - 32) * 5 / 9) * 10) / 10; return String(c).replace(/^-0$/, "0"); };
  const toCDiff = (f) => String(Math.round((Number(f) * 5 / 9) * 10) / 10);
  // Every °F figure in an answer said in °C first on a °C account (3.52.0):
  // "41°F" is "5°C (41°F)", "15°F or more past" (a difference) is "8.3°C
  // (15°F) or more past", and "41°F (5°C)" turns round to "5°C (41°F)".
  // 3.53.0: in °C too when the question asks for it ("... in celsius").
  function inScale(text, typed) {
    // 3.55.0: a conversion asked for is said as asked ("5°C is 41°F"), never turned round.
    if (typeof text === "string" && /^\*\*-?\d+(?:\.\d+)?(?:°[CF]| degrees Fahrenheit \(-?[\d.]+°F\)) is -?\d+(?:\.\d+)?(?:°[CF]| degrees Fahrenheit)/.test(text)) return text;
    // 3.54.0: "in fahrenheit" on a °C account: each °C with its °F after it.
    if (typeof text === "string" && scaleNow() === "C" && /\bin (?:fahrenheit|f|°f|degrees f)\b/i.test(String(typed || "")) && /\d\s?°C/.test(text) && !/\d\s?°F/.test(text)) {
      return text.replace(/(-?\d+(?:\.\d+)?)\s?°C(?!\s*\()/g, (m, c) => `${c}°C (${String(Math.round((Number(c) * 9 / 5 + 32) * 10) / 10).replace(/^-0$/, "0")}°F)`);
    }
    const asked = /\bin (?:celsius|centigrade|c|°c|degrees c)\b/i.test(String(typed || ""));
    if (typeof text !== "string" || (scaleNow() !== "C" && !asked) || !/\d\s?°F/.test(text)) return text;
    return text.replace(/(-?\d+(?:\.\d+)?)\s?°F(\s*\((-?\d+(?:\.\d+)?)\s?°C\))?(\s+or more\b)?/g, (m, f, paired, c, more, at, whole) => {
      // Already said after its °C ("5°C (41°F)"): left as it is.
      if (/°C\s*\($/.test(whole.slice(Math.max(0, at - 6), at))) return m;
      if (paired) return `${c}°C (${f}°F)${more || ""}`;
      if (more) return `${toCDiff(f)}°C (${f}°F)${more}`;
      return `${toC(f)}°C (${f}°F)`;
    });
  }

  // How many people: who can sign in and who gets the alerts, by name.
  const TEAM_COUNT_ASK = /\bhow many\b[^?]*\b(?:people|persons|users|staff|logins?|log-ins?|owners|operators|viewers|members|employees|colleagues|team ?mates|of us)\b|\bhow many\b[^?]*\b(?:on|in) (?:my|our|the) team\b|\b(?:count|number|total) of (?:people|users|staff|logins|team members)\b|\bcount (?:the|our|my) (?:people|users|staff|team)\b|\bnumber of people\b|\b(?:list|show) (?:everyone|everybody|all (?:the )?(?:people|users|staff)) on (?:the|my|our) (?:team|account)\b|\bhow many\b[^?]*\b(?:get|gets|receive|receives)\b[^?]*\b(?:texts?|alerts?|alarms?|alerted)\b|\bhow many people (?:get|are) (?:alerted|texted|told)\b|\bwho(?:'s| is) on the alert list and how many\b/i;
  const teamCountAsked = (t) => TEAM_COUNT_ASK.test(String(t || "")) && !/\bcan (?:get|receive|be|have)\b|\btexts? will\b|\bwill i get\b|\bper alert\b|\bfor one alert\b|\bbranch|\bvenues?\b|\blocations?\b|\bsites?\b/i.test(String(t || "")) && !/\b(?:fridges?|freezers?|units?|sensors?|locations?|sites?|alerts? (?:did|were|have|are open)|pressed|this (?:week|month))\b/i.test(String(t || "").replace(/\b(?:get|gets|receive|receives) (?:the )?alerts?\b/gi, ""));
  function teamCountAnswer() {
    if (!(ownPage && signedIn())) return null;
    const build = (people) => {
      const list = alertListNow();
      const signIn = (people || []).filter((p) => p && p.name);
      const alerts = (list || []).filter((c) => c && c.name);
      const lines = [];
      const head = [];
      if (people) head.push(`${count(signIn.length, "person", "people")} can sign in`);
      if (list) head.push(`${count(alerts.length, "person", "people")} ${alerts.length === 1 ? "gets" : "get"} the alerts`);
      if (!head.length) return `Who can sign in and who gets the alerts are on the ${onConsole ? "" : "console's "}**Team** tab: **People who can sign in** and **Who gets alerts**. Pilot can read them once the Team tab has loaded. [Open the Team tab](${TEAM_LINK})`;
      lines.push(`**${capital(head.join(", and "))}.**`);
      if (people) lines.push(`- Sign in: ${listed(signIn.map((p) => `${words(firstName(p.name))}${p.role ? ` (${words(p.role)})` : ""}`))}.`);
      if (list) lines.push(`- Who gets alerts: ${listed(alerts.map((c) => `${words(firstName(c.name))}${c.active === false ? " (muted)" : ""}`))}.`);
      if (people && list) {
        const a = new Set(alerts.map((c) => firstName(c.name).toLowerCase()));
        const s2 = new Set(signIn.map((p) => firstName(p.name).toLowerCase()));
        const onlyAlerts = alerts.filter((c) => !s2.has(firstName(c.name).toLowerCase())).map((c) => words(firstName(c.name)));
        const onlySign = signIn.filter((p) => !a.has(firstName(p.name).toLowerCase())).map((p) => words(firstName(p.name)));
        const notes = [];
        if (onlyAlerts.length) notes.push(`${listed(onlyAlerts)} ${onlyAlerts.length === 1 ? "gets" : "get"} alerts but ${onlyAlerts.length === 1 ? "doesn't" : "don't"} sign in`);
        if (onlySign.length) notes.push(`${listed(onlySign)} ${onlySign.length === 1 ? "signs" : "sign"} in but ${onlySign.length === 1 ? "isn't" : "aren't"} on the alert list`);
        if (notes.length) lines.push("", `${capital(notes.join("; "))}.`);
      }
      lines.push("", `Both lists are on the ${onConsole ? "" : "console's "}**Team** tab. [Open the Team tab](${TEAM_LINK})`);
      return lines.join("\n");
    };
    const now = peopleNow();
    if (now) return build(now);
    const later = peopleLater();
    return later ? later.then((p) => build(p)) : build(null);
  }

  // How many units, or of one kind ("how many freezers do we have").
  const COUNT_ASK = /\bhow many\b[^?]*\b(fridges?|freezers?|coolers?|walk-?ins?|units?|sensors?|chillers?|displays?|refrigerators?)\b|\b(?:count|number|total(?: number)?) of (?:the |our |my )?(fridges?|freezers?|coolers?|walk-?ins?|units?|sensors?|chillers?)\b|\bhow many\b[^?]*\b(?:in total|altogether|all together)\b/i;
  function countAsked(t) {
    const text = String(t || "");
    const m = COUNT_ASK.exec(text);
    if (!m) return false;
    if (/\b(?:can|could|may|allowed|max\w*|limit|trial|plan|starter|growth|take|hold|cover|add|buy|need|should|warm|hot|cold|ok|okay|fine|offline|online|alert\w*|alarm\w*|too|out of range|broken|reporting|working|wrong|price|cost|pay\w*|bill\w*|charg\w*|using|used|towards|month|week|today|texted|texts?|told|each|every|per)\b|\bgot (?:the|a|an)\b/i.test(text)) return false;
    const noun = String(m[1] || m[2] || "").toLowerCase();
    // A kind ("freezers", "walk-ins"), or every unit in all; "how many
    // fridges at Old Mill" is the locations' own answer.
    return /^(?:freezers?|coolers?|walk-?ins?|chillers?|displays?)$/.test(noun) || /\bin total\b|\baltogether\b|\ball together\b|\btotal number\b|\b(?:count|number) of\b/i.test(text);
  }
  function countAnswer(ctx) {
    const dd = own();
    if (!dd) return null;
    const typed = said(ctx);
    const units = Array.isArray(dd.sensors) ? dd.sensors : [];
    if (!units.length) return `**No fridges or freezers yet**: none is added. Press **Add a fridge or freezer** on the ${onConsole ? "" : "console's "}**Setup** tab for the first.`;
    const m = COUNT_ASK.exec(typed);
    // 3.53.0: "fridges and freezers", "in total": the total first, then by kind.
    const both = /\bfridges? (?:and|&|\+|or|n) freezers?\b|\bfreezers? (?:and|&|\+|or|n) fridges?\b|\b(?:in total|total|altogether|all together|in all|overall|everything)\b/i.test(typed);
    if (both) {
      const scope0 = scopeOf(typed, dd);
      const here0 = scope0 && scope0.places.length ? (scope0.here || units) : units;
      const fr = here0.filter((u) => kindOf(u) === "fridge").length;
      const fz = here0.length - fr;
      const where0 = scope0 && scope0.places.length ? ` at **${words(placeWord(scope0))}**` : "";
      const sites0 = Array.isArray(dd.sites) ? dd.sites : [];
      const rows = sites0.length > 1 && !where0 ? sites0.map((x) => [words(x.name), here0.filter((u) => u.site_id === x.site_id)]).filter(([, l]) => l.length)
        .map(([name, l]) => `- ${name}: ${l.length} (${count(l.filter((u) => kindOf(u) === "fridge").length, "fridge")}, ${count(l.filter((u) => kindOf(u) !== "fridge").length, "freezer")})`) : [];
      return [`**${count(here0.length, "fridge or freezer", "fridges and freezers")}${where0}**: ${count(fr, "fridge")} and ${count(fz, "freezer")}.`].concat(rows).join("\n");
    }
    const noun = String((m && (m[1] || m[2])) || "unit").toLowerCase().replace(/s$/, "").replace(/^walk-?in$/, "walk-in");
    const test = { freezer: (u) => kindOf(u) === "freezer", fridge: (u) => kindOf(u) === "fridge", refrigerator: (u) => kindOf(u) === "fridge",
      "walk-in": (u) => /walk-?in/i.test(u.location_name || ""), cooler: (u) => /cooler/i.test(u.location_name || ""),
      chiller: (u) => /chiller/i.test(u.location_name || ""), display: (u) => /display/i.test(u.location_name || "") }[noun] || (() => true);
    const scope = scopeOf(typed, dd);
    const here = scope && scope.places.length ? (scope.here || units) : units;
    const pick = here.filter(test);
    const sites = Array.isArray(dd.sites) ? dd.sites : [];
    const nounWords = noun === "unit" || noun === "sensor" ? ["fridge or freezer", "fridges and freezers"] : [noun, `${noun}s`];
    const where = scope && scope.places.length ? ` at **${words(placeWord(scope))}**` : "";
    const lines = [`**${count(pick.length, nounWords[0], nounWords[1])}${where}.**`];
    if (pick.length && pick.length <= 12) {
      const bySite = sites.length && !where
        ? sites.map((x) => [words(x.name), pick.filter((u) => u.site_id === x.site_id)]).filter(([, l]) => l.length)
        : [["", pick]];
      bySite.forEach(([name, list]) => lines.push(`- ${name ? `${name}: ` : ""}${listed(list.map((u) => unitName(u).replace(/^[^/]+\/\s*/, "")))}`));
    }
    if (noun !== "unit" && noun !== "sensor") lines.push("", `${count(units.length, "unit")} in all.`);
    return lines.join("\n");
  }

  // A person's number, as Who gets alerts shows it to the people who can
  // see the Team tab.
  const CONTACT_ASK = /\b(?:numbers?|phone|mobile|cell|contact(?: details| info)?|digits)\b/i;
  function contactPerson(t) {
    if (!(ownPage && signedIn())) return "";
    const text = String(t || "");
    const how = /\bhow (?:do|can|would) (?:i|we) (?:reach|get hold of|contact|get in touch with)\b/i.test(text);
    if (!/\b(?:numbers?|mobile|cell|contact(?: details| info)?|digits|phone number)\b|\b[a-z]+(?:'|’)?s phone\b|\bphone (?:for|of)\b/i.test(text) && !how) return "";
    if (/\b(?:change|update|edit|new|wrong|add|remove|format|country code|will .* work|did|didn'?t|got|get|gets|reach(?:ed|es)?|told|answer\w*|able|pick up|on call|texted|never)\b/i.test(text.replace(/\bhow (?:do|can|would) (?:i|we) reach\b/i, "")) && !how) return "";
    const people = knownPeople();
    const found = (text.match(/\b[a-z][a-z'’]+\b/gi) || []).map((w) => w.replace(/(?:'|’)s$/i, "").toLowerCase())
      .map((w) => people.get(w) || (w.endsWith("s") ? people.get(w.slice(0, -1)) : "")).filter(Boolean);
    return found.length ? found[0] : "";
  }
  const contactAsked = (t) => Boolean(contactPerson(t)) && !/\bwho(?:'s| is)\b(?! (?:the )?number)/i.test(String(t || ""));
  function contactAnswer(ctx) {
    const name = contactPerson(said(ctx));
    if (!name) return null;
    const list = alertListNow() || [];
    const c = list.find((x) => firstName(x.name).toLowerCase() === name.toLowerCase());
    const team = `the ${onConsole ? "" : "console's "}**Team** tab`;
    if (c && c.phone) {
      return `**${words(name)}'s number: ${words(c.phone)}**, as **Who gets alerts** on ${team} shows it.${c.active === false ? ` ${words(name)} is muted now, so isn't texted until someone presses **Unmute**.` : ""}\n\n**Change number** beside the name changes it; Pilot doesn't change numbers itself.`;
    }
    if (c) return `**${words(name)} is on Who gets alerts**, and the number is beside the name there, on ${team}. Pilot isn't handed people's numbers on this page. [Open Who gets alerts](${TEAM_LINK})`;
    const signs = (peopleNow() || []).find((p) => firstName(p.name).toLowerCase() === name.toLowerCase());
    return `**${words(name)} isn't on Who gets alerts, so there's no number for alerts.**${signs ? ` ${words(name)} signs in as ${signs.role === "operator" ? "an" : "a"} ${words(signs.role)}.` : ""} To have ${words(name)} texted, add the name and mobile number under **Who gets alerts** on ${team}. [Open Who gets alerts](${TEAM_LINK})`;
  }

  // An insurer checking that a report is real: /verify, the code and the
  // fingerprint (proofreports.py).
  const VERIFY_ASK = /\/verify\b|\bverify (?:page|link|code)\b|\bcheck code\b|\bfingerprint\b|\b(?:verify|verif\w*|authenticat\w*|validat\w*)\b[^?]*\b(?:reports?|pdf|logs?|records?|readings?|pack)\b|\b(?:reports?|pdf|logs?|records?|readings?|pack)\b[^?]*\b(?:verif\w*|authentic\w*)\b|\b(?:check|tell|know|confirm|prove|sure|show)\b[^?]*\b(?:genuine|real|fake|faked|forged|authentic|legit\w*|edited|changed|tampered|doctored|altered|made up|isn'?t fake|hasn'?t been (?:changed|edited))\b/i;
  const verifyAsked = (t) => VERIFY_ASK.test(String(t || "")) && /\b(?:reports?|pdf|logs?|records?|readings?|pack|proof|insur\w*|broker|underwriter|adjuster|verify|code|fingerprint|genuine|fake)\b/i.test(String(t || ""))
    && !/\b(?:sensor|thermometer|probe)s? (?:is|are) (?:accurate|real)\b|\bfridge\b[^?]*\breal\b/i.test(String(t || ""));
  function VERIFY() {
    return [
      `**Yes: anyone can check a proof of monitoring report at /verify.** Each report carries a 16-character check code and a link; the insurer opens the link, or types the code at /verify, and the page says whether the report is genuine and unchanged.`,
      `- A genuine one shows its headline figures (the business, the month, the sensors watched, time online, the alerts and how fast they were answered, the longest gap) and the report's **fingerprint**, which is printed at the foot of the report: if they match, the numbers on the paper are the ones ${F.appShort} holds.`,
      "- The report is sealed when it is made, so a figure changed afterwards, or a made-up code, shows as changed instead of showing numbers.",
      "- The check page shows no readings, no names and no unit or location names. An owner can switch a report's link off, and from then on it says so.",
      "",
      `An owner makes the report on the ${onConsole ? "" : "console's "}**Proof** tab, under **Proof of monitoring**. For a claim, the insurance pack's readings are sealed too.${ownPage && signedIn() ? ` [Open Proof of monitoring](${PROOF_HERE})` : ""}`,
    ].join("\n");
  }
  // An insurer asking for a login: the report's link and code instead.
  const INSURER_VIEW_ASK = /\b(?:insur\w*|broker|underwriter|adjuster|loss adjuster)\b[^?]*\b(?:access|log ?in|login|log on|sign ?in|account|dashboard|console|read[\s-]?only|view(?:er)?|guest|their own|look(?: at)?|see (?:the|our|my) (?:temps?|temperatures?|readings?|fridges?|dashboard|console|data))\b|\b(?:access|log ?in|login|account|view|guest|read[\s-]?only)\b[^?]*\b(?:for|to) (?:my|our|the) (?:insur\w*|broker|underwriter)\b|\binstead of a (?:log ?in|login|account)\b[^?]*\binsur\w*|\binsur\w*\b[^?]*\binstead of a (?:log ?in|login|account)\b/i;
  const insurerViewAsked = (t) => INSURER_VIEW_ASK.test(String(t || "")) && !verifyAsked(t);
  function INSURER_VIEW(ctx) {
    const yn = yesNoAsked(said(ctx)) && !/\bneed\b/i.test(said(ctx));
    return [
      `**${yn ? "No login for an insurer: " : NEED_ASK.test(said(ctx)) ? "No: an insurer needs no account. " : "Not a login: "}share the proof of monitoring report's link and code instead.** It is read-only by nature: the insurer sees the month's figures, and checks them at /verify, without signing in to anything.`,
      "",
      `A sign-in isn't the right route: there is no insurer role, and even a **viewer** sees the whole console, every unit, reading and alert, the bills and who is on your team, which is more than an insurer needs, and they would keep it until someone removes them.`,
      "",
      `- An owner makes the report on the ${onConsole ? "" : "console's "}**Proof** tab, under **Proof of monitoring**: pick the location (or every location) and the month, press **Make the report**, and send its link and code (or **Open** it to print or save as a PDF).`,
      "- Nobody sees it until you share the link, and you can switch the link off.",
      `- After a loss, the **insurance pack** for that alert is the one for a claim.${ownPage && signedIn() ? ` [Open Proof of monitoring](${PROOF_HERE})` : ""}`,
    ].join("\n");
  }

  // Away: who covers, from the rotation's own turns.
  const HOLIDAY_ASK = /\b(?:holiday|holidays|vacation|annual leave|on leave|go(?:ing)? on leave|away|off (?:for|next|from|work)|out of (?:town|office|the country)|abroad|trip|travel\w*|maternity|paternity|sick)\b[^?]*\b(?:who|cover\w*|take over|takes over|alerts?|texts?|texted|on[\s-]?call|happens|someone else|somebody else|instead)\b|\b(?:who|cover\w*|takes? over)\b[^?]*\b(?:holiday|vacation|leave|while (?:i'?m|i am|we'?re|she'?s|he'?s|they'?re) away|away)\b|\bcover (?:for )?me\b|\bholiday cover\b|\bswap (?:my|our|a) (?:on[\s-]?call )?(?:week|turn|shift)\b/i;
  const holidayAsked = (t) => HOLIDAY_ASK.test(String(t || "").replace(/\b(?:throw|threw|thrown|put|go|goes|went|chuck\w*|bin\w*|tossed?|give|gave|right|straight|far)\s+(?:\w+\s+)?away\b/gi, " "))
    && !/\b(?:bank holiday|christmas day|on christmas|close[ds]?|closing|shut|pause|the business|the restaurant|the cafe|the kitchen|stop getting|stop (?:the )?(?:alerts|texts))\b/i.test(String(t || ""))
    && !FAIL_ASK.test(String(t || "")) && !(IF_ASK.test(String(t || "")) && ifTopicFor(String(t || "")) === "ifwarm");
  function holidayAnswer(ctx) {
    if (!(ownPage && signedIn())) return null;
    const typed = said(ctx);
    const rotations = rotationsNow() || [];
    const team = `the ${onConsole ? "" : "console's "}**Team** tab`;
    const people = knownPeople();
    const named = (typed.match(/\b[a-z][a-z'’]+\b/gi) || []).map((w) => people.get(w.replace(/(?:'|’)s$/i, "").toLowerCase())).filter(Boolean);
    const mute = `- **Mute** beside the name under **Who gets alerts** stops texts and calls to that person until **Unmute**; an alert still reaches whoever else is on call.`;
    const r = rotations.find((x) => x && Array.isArray(x.schedule) && x.schedule.length);
    if (!r) {
      const list = (alertListNow() || []).filter((c) => c.active !== false).map((c) => words(firstName(c.name)));
      return [`**You have no rotation, so everyone on Who gets alerts is texted${list.length ? `: ${listed(list)}` : ""}.** Nobody takes over by turns.`,
        `While you're away:`, mute,
        `- ${list.length === 1 ? "With one person on the list, add someone first (their name and mobile under **Who gets alerts**), so an alert still reaches a person." : "Or set up a rotation under **On call now**, so people take turns by the day or the week."}`,
        "", `All on ${team}. [Open On call now](${TEAM_LINK})`].join("\n");
    }
    const turns = r.schedule.slice(0, 4).map((x) => ({ who: words(firstName(x.full_name)), from: shiftWords(x.starts_local), to: shiftWords(x.ends_local) }));
    const zone = r.timezone ? ` ${zoneWord(r.timezone)}` : "";
    const focus = named.length ? named[0] : "";
    const theirs = focus ? turns.filter((x) => x.who.toLowerCase() === focus.toLowerCase()) : [];
    const lead = focus && theirs.length
      ? `**${focus}'s next turn on call is ${theirs[0].from} to ${theirs[0].to}${zone}; ${(() => { const k = turns.indexOf(theirs[0]); return turns[k + 1] ? `${turns[k + 1].who} takes over after it` : "the rotation carries on after it"; })()}.**`
      : `**The rotation covers it: ${turns[0].who} is on call until ${turns[0].to}${zone}, then ${turns[1] ? `${turns[1].who} until ${turns[1].to}` : "the next in turn"}${turns[2] ? `, then ${turns[2].who}` : ""}.**`;
    return [lead, "",
      `Whoever is on call is texted; anyone in no rotation always is. While someone is away:`,
      `- To have someone else take a turn, an owner or operator changes the rotation under **On call now** (**Change**: the order, the days per turn and the hand-over time, then **Save rotation**). There's no swap for a single turn: change the order, and put it back after.`,
      mute, "", `All on ${team}. [Open On call now](${TEAM_LINK})`].join("\n");
  }

  // A plan never chosen, or day 15: what licences.py and the trial do.
  const NO_PLAN_ASK = /\b(?:never|not|don'?t|do not|didn'?t|did not|won'?t|forget to|without)\b[^?]*\b(?:pick|choose|chose|select|sign up for|buy|upgrade|pay for|go for|take)\b[^?]*\b(?:a |any |the )?plan\b|\b(?:never|not|don'?t|didn'?t) (?:pick|choose|select)\b|\bday (?:15|fifteen)\b|\bignore the trial\b|\btrial (?:ends|ended|is over|runs out|ran out)\b[^?]*\b(?:do nothing|didn'?t (?:pick|choose)|nothing|now what|then what)\b|\b(?:after|once) the trial\b[^?]*\bif (?:i|we) do nothing\b|\b(?:two|2) weeks after the trial\b|\bdo alerts stop\b[^?]*\b(?:trial|don'?t pay|plan)\b|\btrial ended and (?:i|we) didn'?t\b|\bhaven'?t (?:chosen|picked|decided|chose|chosen a plan)\b|\bstill (?:be )?watched\b[^?]*\b(?:trial|plan)\b|\b(?:trial|plan)\b[^?]*\bstill (?:be )?watched\b/i;
  const noPlanAsked = (t) => NO_PLAN_ASK.test(String(t || ""));

  // The limits a new unit starts on, in the account's own scale.
  const DEFAULT_LIMIT_ASK = /\b(?:normal|standard|default|usual|typical|starting|out of the box|by default|recommended|regular)\b[^?]*\b(?:limits?|temp(?:erature)?s?|alert|alarm|threshold)\b|\b(?:limits?|temp(?:erature)?s?|threshold)\b[^?]*\b(?:by default|default|normal|standard|usual)\b|\bwhat do (?:fridges|freezers) (?:alert|alarm) at\b/i;
  const defaultLimitAsked = (t) => (DEFAULT_LIMIT_ASK.test(String(t || "")) || /^\s*(?:a |the )?(?:fridge|freezer)s? (?:limit|temp(?:erature)?|threshold)s?\s*[?.!]*\s*$|\bwhat temp(?:erature)? should (?:my|a|the|our) (?:fridge|freezer|refrigerator)s? be\b/i.test(String(t || ""))) && /\b(?:fridges?|freezers?|refrigerators?|coolers?|limits?)\b/i.test(String(t || ""))
    && !/\b(?:change|set|lower|raise|make|alert wait|wait)\b/i.test(String(t || ""));

  // Help: what Pilot can answer with no key.
  const HELP_ALONE = /^\s*(?:help|help me|help please|please help|menu|options|commands?|\?+|what can (?:you|pilot|i) (?:do|help (?:me )?with|ask(?: you)?)|what can pilot help (?:me )?with|what do you do|how do i use (?:you|pilot)|what (?:can|should) i ask(?: you)?|what are you for|hilfe|aide|ayuda|aiuto)\s*[?!.]*\s*$/i;
  function HELP_MENU() {
    const mine = ownPage && signedIn();
    return [
      `**Ask me in your own words, and I answer from ${mine ? "your account and " : ""}the product itself:**`,
      mine ? "- **Your fridges now**: which need you, a unit's reading or limit, this week's alerts, who was told." : "- **Will it work for me**: your kind of business, sensors, Wi-Fi or power going off, the night.",
      mine ? "- **Your team**: who is on call, who covers, who gets the texts, a role or a number." : "- **Prices**: Starter, Growth, a price for your number of fridges or locations, the trial.",
      mine ? "- **Your plan**: the bill, what a change would cost (a site or fridges more or fewer), the trial." : "- **How it works**: limits, the alert wait, texts and calls, the inspector's log, proof for an insurer.",
      mine ? "- **Records**: the inspector's log, the proof report for an insurer, the insurance pack." : "- **The company**: who's behind it, your data, how to reach a person.",
      "",
      `For anything else, the **contact form** on the help page reaches a person. [Contact us](/help#contact)`,
    ].join("\n");
  }

  // The currency: one price list, in US dollars (pricing.calculator_rates).
  const CURRENCY_ASK = /\b(?:pounds?(?: sterling)?|sterling|gbp|quid|euros?|eur|£|€|currenc(?:y|ies)|dollars?|usd|exchange rate|local money|my money)\b/i;
  const currencyAsked = (t) => CURRENCY_ASK.test(String(t || "")) && (/\b(?:price|prices|priced|pricing|cost|costs|charge|charged|bill|billed|pay|paid|cheaper|show|in|currency|currencies)\b/i.test(String(t || "")))
    && !/\b\d+\s*(?:pounds?|lbs?)\s+(?:of|weight)\b|\bdo you (?:accept|take)\b/i.test(String(t || ""));
  function CURRENCY(ctx) {
    const typed = said(ctx);
    const yes = /\bdollars?\b|\busd\b/i.test(typed) && yesNoAsked(typed);
    const cheaper = /\bcheaper\b/i.test(typed);
    return [
      `**${yes ? "Yes: p" : cheaper ? "No: there's one price list, and p" : "P"}rices are in US dollars**, and so are the bills: Starter $${fig(F.fromPrice, "59")} a month, Growth $${fig(F.restaurantPrice, "149")} a month a location. Pilot doesn't convert them: what a dollar price comes to in pounds or euros is up to your bank or card on the day you pay.`,
      `Nothing else changes by country: texts go to any mobile with its country code, and the console shows °C at a press.${ownPage && signedIn() ? "" : " [See all prices](/pricing)"}`,
    ].join("\n\n");
  }

  // A phone abroad: any mobile, with its country code (phones.py).
  const PHONE_ABROAD_ASK = /\b(?:us|u\.s\.?|american|usa|united states|local)\s+(?:phone |mobile |cell )?(?:numbers?|phones?|mobiles?)\b|\bnumbers? (?:have|has|need|needs) to be (?:american|us|from the us|in the us|local)\b|\b(?:american|us) numbers\b/i;
  const phoneAbroadAsked = (t) => PHONE_ABROAD_ASK.test(String(t || ""));
  function PHONE_ABROAD(ctx) {
    const typed = said(ctx);
    const need = NEED_ASK.test(typed) || /\bhave to be\b|\bmust\b/i.test(typed);
    return [
      `**${need ? "No: a" : "Yes: a"}ny mobile number works, with its country code.** Pick the country beside the number box under **Who gets alerts** on the ${ownPage && signedIn() && onConsole ? "" : "console's "}**Team** tab (it starts on your time zone), or type the number with + and its code: **07700 900123** in the UK is saved as **+44 7700 900123**, as it will be texted.`,
      `The line under the box says the number it will text before anything is saved; then press **Send a test alert** to check it arrives. Alerts are plain texts and calls, so no smartphone or app is needed.`,
    ].join("\n\n");
  }

  // A new person who should answer alerts: the alert list, and a sign-in
  // as an operator for the console's buttons.
  const ADD_PERSON_ASK = /\b(?:add|invite|set up|get|let|allow|give)\b[^?]*\b(?:answer|respond|acknowledge|ack|reply to|press (?:i'?m on it|it'?s fixed)|deal with|handle)\b[^?]*\b(?:alerts?|alarms?|texts?|them)?|\b(?:get|receive)s? (?:the )?alerts? and (?:acknowledge|answer|respond|press)\b|\bso (?:she|he|they) can (?:answer|respond|acknowledge|get)\b/i;
  const addPersonAsked = (t) => ADD_PERSON_ASK.test(String(t || "")) && /\b(?:chef|cook|manager|staff|someone|somebody|person|colleague|employee|sous|team|assistant|her|him|them|new)\b/i.test(String(t || ""))
    && !/\b(?:how long|nobody|no one|didn'?t|why)\b/i.test(String(t || ""));
  function ADD_PERSON() {
    const tab = `the ${ownPage && signedIn() && onConsole ? "" : "console's "}**Team** tab`;
    return [
      `**Two steps, both on ${tab}:**`,
      `1. **Who gets alerts**: add their name and mobile number. They're texted when a fridge stays too warm (and phoned on plans with calls), and they can answer by replying **1** to the alert text, or pressing 1 on the call: no sign-in needed.`,
      `2. To press **I'm on it** and **It's fixed** in the console too, an owner adds them under **People who can sign in** (**Add someone**: name, email, a first password) as an **operator**. A viewer sees everything but can't answer alerts.`,
      "",
      `Then press **Send a test alert** so they know what one looks like.${ownPage && signedIn() ? ` [Open the Team tab](${TEAM_LINK})` : ""}`,
    ].join("\n");
  }

  // Another language: Pilot answers in English, and the price when that
  // is plainly what was asked.
  const FOREIGN = new Set(("wie viel kostet kosten das ist monat funktioniert hilfe ich nicht kühlschrank gefrierschrank preis preise gibt deutsch deutschland "
    + "combien coûte coute ça est-ce c'est mois parlez vous français francais prix frigo fonctionne "
    + "cuánto cuanto cuesta hablas español espanol precio ayuda nevera funciona "
    + "quanto costa custa mese prezzo aiuto frigorifero funziona italiano "
    + "hoeveel kost het prijs werkt koelkast nederlands").split(" "));
  const FOREIGN_PRICE = /\b(?:wie viel|kostet|kosten|combien|co[uû]te|cu[aá]nto|cuesta|quanto|costa|custa|hoeveel|kost|preis|prix|precio|prezzo|prijs)\b/i;
  function langAsked(t) {
    const toks = String(t || "").toLowerCase().replace(/[?!.,;:¿¡]/g, " ").split(/[\s-]+/).filter(Boolean);
    if (!toks.length || toks.length > 9) return false;
    const foreign = toks.filter((w) => FOREIGN.has(w)).length;
    const english = toks.filter((w) => !FOREIGN.has(w) && (SMALL.has(w) || knownWord(w))).length;
    return foreign >= 1 && foreign > english;
  }
  function LANG(ctx) {
    const typed = said(ctx);
    // 3.54.0: the site itself in another language: no, it's English only
    // (every page is lang="en"; there is no translation in the code).
    if (langSite31(typed) || langSite32(typed)) {
      const m = new RegExp(LANG_NAME32, "i").exec(typed);
      const which = m ? capital(m[0].toLowerCase().replace(/^deutsch\w*$/, "German").replace(/^(?:espa(?:ñ|n)ol|castellano)$/, "Spanish").replace(/^fran(?:ç|c)ais$/, "French").replace(/^italiano$/, "Italian").replace(/^polski$/, "Polish").replace(/^portugu[eê]s$/, "Portuguese")) : "";
      const yes = /\benglish only\b|\bonly (?:in )?english\b|\bjust (?:in )?english\b/i.test(typed) && yesNoAsked(typed);
      return [`**${yes ? "Yes" : "No"}: ${F.appShort} is in English only${which ? `, with no ${which} version` : ""}.** The website, the console, the alert texts and Pilot are all in English; there is no other language yet.`,
        `What does work anywhere: readings in °C at a press (°F and °C switch at the top of the console), alerts to a mobile in any country with its dialling code, and prices in US dollars.`].join("\n\n");
    }
    const note = `**Pilot answers in English** (no other language yet), so here it is in English.`;
    if (FOREIGN_PRICE.test(typed)) {
      // 3.53.0: the price first, then the note.
      return [`**From $${fig(F.fromPrice, "59")} a month**: Starter, for one café or shop with up to ${fig(F.starterUnits, "3")} fridges or freezers; Growth, $${fig(F.restaurantPrice, "149")} a month a location, up to ${fig(F.unitsPerLocation, "10")} there, with phone calls. Prices are in US dollars, and sensors are bought separately.${ownPage && signedIn() ? "" : " [See all prices](/pricing)"}`, note].join("\n\n");
    }
    if (/\b(?:funktioniert|marche|fonctionne|funciona|funziona|werkt)\b/i.test(typed)) {
      return [note, `**It works in any country** with internet for the sensors: texts go to any mobile with its country code, readings show in °C at a press, and prices are in US dollars.`].join("\n\n");
    }
    return [note, `Ask in English, for example "What does it cost?" or "Which fridges need me?", or tap a question below.`].join("\n\n");
  }

  // Quiet hours: set (Pilot can't, so where and what to type), or asked
  // about (from Who gets alerts).
  const QUIET_SET_ASK = /\b(?:set|make|turn on|add|give|put|change|start|switch on|create|schedule)\b[^?]*\bquiet hours?\b|\bquiet hours?\b[^?]*\b(?:from|between)?\s*(?:\d{1,2}(?::\d{2})?\s?(?:am|pm)|midnight|noon)\b/i;
  const quietSetAsked = (t) => QUIET_SET_ASK.test(String(t || "")) && /\b\d{1,2}(?::\d{2})?\s?(?:am|pm)?\b|\bmidnight\b|\bnoon\b/i.test(String(t || "")) && !/\bwhat are\b|\bdo (?:i|we|you) have\b|\bwho has\b/i.test(String(t || ""));
  const QUIET_NOW_ASK = /^\s*(?:and |any )?quiet hours?\s*[?.!]*\s*$|^\s*(?:and )?quiet hours? (?:for|of) [a-z]+\s*[?.!]*\s*$|^\s*[a-z]+(?:'|’)s quiet hours?\s*[?.!]*\s*$|\bwhat(?:'s| is| are)\b[^?]*\bquiet hours?\b|\b(?:do|does|have|has) (?:i|we|anyone|anybody|someone|somebody|everyone)\b[^?]*\bquiet hours?\b|\bwho has quiet hours?\b|\bany(?:one)? (?:with|on|got) quiet hours?\b|\bquiet hours? (?:set|on)\?/i;
  const quietNowAsked = (t) => QUIET_NOW_ASK.test(String(t || "")) && !quietSetAsked(t);
  function clockWords(h, m) {
    const hh = Number(h) % 24;
    return `${hh % 12 || 12}:${String(m || "00").padStart(2, "0")} ${hh < 12 ? "AM" : "PM"}`;
  }
  function quietTimes(text) {
    const t = String(text || "").toLowerCase().replace(/\bmidnight\b/g, "12am").replace(/\bnoon\b/g, "12pm");
    const re = /\b(\d{1,2})(?::(\d{2}))?\s?(am|pm)?\b/g;
    const found = [];
    let m;
    while ((m = re.exec(t))) found.push({ h: Number(m[1]), m: m[2] || "00", ap: m[3] || "" });
    if (found.length < 2) return null;
    const [a, b] = found;
    const hour = (x, other, first) => {
      if (x.ap === "am") return x.h % 12;
      if (x.ap === "pm") return (x.h % 12) + 12;
      // No am or pm: the start is in the evening, the end in the morning.
      return first ? (x.h === 12 ? 0 : x.h < 12 && other.ap !== "pm" ? x.h + 12 : x.h) : x.h % 12;
    };
    if (a.h > 23 || b.h > 23) return null;
    return { from: clockWords(hour(a, b, true), a.m), to: clockWords(hour(b, a, false), b.m) };
  }
  function quietSetAnswer(ctx) {
    const typed = said(ctx);
    const times = quietTimes(typed);
    const people = knownPeople();
    const who = (typed.match(/\b[a-z][a-z'’]+\b/gi) || []).map((w) => people.get(w.replace(/(?:'|’)s$/i, "").toLowerCase())).find(Boolean) || "";
    const tab = `the ${ownPage && signedIn() && onConsole ? "" : "console's "}**Team** tab`;
    const zone = (() => { const dd = own(); return dd && dd.time_zone ? words(dd.time_zone) : ""; })();
    return [
      `**I can't change settings, but here's exactly where:** on ${tab}, under **On call now**, the **Quiet hours** form.`,
      `1. **Person**: ${who ? `pick **${who}**` : "pick the person (yourself, if it's for you)"}.`,
      `2. **Quiet from**: ${times ? times.from : "the time it starts"}, and **Until**: ${times ? times.to : "the time it ends"}.`,
      `3. **Time zone**: ${zone ? `**${zone}**, your account's` : "theirs"}. Then press **Save quiet hours**.`,
      "",
      `In those hours they're texted only if nobody else would be, and phoned last, so an alert still reaches someone. An owner or operator can set them.${ownPage && signedIn() ? ` [Open On call now](${TEAM_LINK})` : ""}`,
    ].join("\n");
  }
  // 3.54.0: one person's quiet hours, from Who gets alerts.
  function quietOfAnswer(typed) {
    const list = ownPage && signedIn() ? alertListNow() : null;
    const who = peopleIn(typed)[0];
    if (!list || !who) return null;
    const c = list.find((x) => words(firstName(x.name)).toLowerCase() === String(who).toLowerCase());
    if (!c) return null;
    const how = `They're set in the **Quiet hours** form under **On call now** on the ${onConsole ? "" : "console's "}**Team** tab. In those hours someone is texted only if nobody else would be, and phoned last.`;
    const end = /\bto\s+(\d{1,2}:\d{2}(?:\s?[ap]m\b)?)/i.exec(String(c.quiet || ""));
    return c.quiet ? `**${words(firstName(c.name))}'s quiet hours are ${words(c.quiet)}**${end ? `: they end at ${end[1]} each day` : ""}. ${how}` : `**${words(firstName(c.name))} has no quiet hours**, so is texted at any hour while on call. ${how}`;
  }
  function quietNowAnswer() {
    const list = ownPage && signedIn() ? alertListNow() : null;
    if (!list) return null;
    const q = list.filter((c) => c.quiet);
    const lead = q.length ? `**${listed(q.map((c) => `${words(firstName(c.name))} (${words(c.quiet)})`))} ${q.length === 1 ? "has" : "have"} quiet hours; nobody else on Who gets alerts does.**`
      : `**Nobody on Who gets alerts has quiet hours**, so whoever is on call is texted at any hour.`;
    return [lead, "", `To set or change them: the **Quiet hours** form under **On call now** on the ${onConsole ? "" : "console's "}**Team** tab (a person, the hours and their time zone, then **Save quiet hours**). In those hours someone is texted only if nobody else would be, and phoned last.${ownPage && signedIn() ? ` [Open On call now](${TEAM_LINK})` : ""}`].join("\n");
  }

  // Texting someone abroad, by country (phones.COUNTRIES): Yes, pick it.
  const COUNTRY_NAMES = { spain: "ES", spanish: "ES", germany: "DE", german: "DE", france: "FR", french: "FR", ireland: "IE", irish: "IE",
    "united kingdom": "GB", uk: "GB", britain: "GB", british: "GB", england: "GB", scotland: "GB", wales: "GB", australia: "AU", australian: "AU",
    canada: "CA", canadian: "CA", "united states": "US", usa: "US", america: "US", american: "US" };
  const ABROAD_TEXT_ASK = new RegExp(`\\b(?:text|texts|texted|alert|alerts|message|reach|sms|get the texts|get alerts|get the alerts|add)\\b[^?]*\\b(?:in|from|lives in|living in|works in|based in|who(?:'s| is) in)\\s+(${Object.keys(COUNTRY_NAMES).join("|")})\\b|\\b(?:chef|cook|manager|staff|someone|person|colleague|partner)\\b[^?]*\\b(?:in|lives in|works in|based in)\\s+(${Object.keys(COUNTRY_NAMES).join("|")})\\b`, "i");
  // "does it work with a german mobile number", "will a spanish number get the texts".
  const ABROAD_NUMBER_ASK = new RegExp(`\\b(${Object.keys(COUNTRY_NAMES).join("|")})\\s+(?:mobile|cell|phone)?\\s*(?:numbers?|mobiles?|phones?|cells?)\\b`, "i");
  const abroadTextAsked = (t) => (ABROAD_TEXT_ASK.test(String(t || ""))
    || (ABROAD_NUMBER_ASK.test(String(t || "")) && /\b(?:work|works|support|accept|ok|okay|fine|go to|goes to|reach|get the (?:texts?|alerts?)|receive)\b/i.test(String(t || "")) && !/\b(?:add|put|type|enter|format)\b/i.test(String(t || ""))))
    && !/\+\d|\b0\d{3,4}\b|\bcanad\w*|\btoronto\b|\bvancouver\b|\bmontreal\b/i.test(String(t || "")) && !PHONE_ABROAD_ASK.test(String(t || ""));
  function abroadTextAnswer(ctx) {
    const m = ABROAD_TEXT_ASK.exec(said(ctx)) || ABROAD_NUMBER_ASK.exec(said(ctx));
    const code = m ? COUNTRY_NAMES[String(m[1] || m[2]).toLowerCase()] : "";
    const row = code ? PHONE_TABLE[code] : null;
    const tab = `the ${ownPage && signedIn() && onConsole ? "" : "console's "}**Team** tab`;
    if (!row) return PHONE_ABROAD(ctx);
    const digits = row.lo === row.hi ? `${row.lo} digits` : `${row.lo} to ${row.hi} digits`;
    const trunk = row.trunk ? `, without the first ${row.trunk}` : "";
    return [
      `**Yes: pick ${words(row.name)} (+${row.dial}) beside the number on the ${ownPage && signedIn() && onConsole ? "" : "console's "}Team tab, or type it with +${row.dial}.** A mobile there is +${row.dial} and ${digits}${trunk}; the line under the box shows the number as it will be texted before anything is saved.`,
      `Add them under **Who gets alerts** with their name, then press **Send a test alert** to check it arrives. They're texted like anyone else on the list, wherever they are.`,
    ].join("\n\n");
  }

  // Taking someone off the alert list only.
  const ALERT_LIST_OFF = /\b(?:alert list|alerts? list|who gets (?:the )?alerts|the texts|texts?|texting|alerts|call list|the list|alerting)\b/i;
  const SIGN_IN_OFF = /\bsign(?:s|ing)? in\b|\blog ?in\b|\baccount\b|\baccess\b|\bthe team\b|\bpeople who can sign in\b|\bfired\b|\bleft\b|\bleaving\b|\bquit\b/i;

  // Who can see a proof report.
  const PROOF_SEE_ASK = /\b(?:who|anyone|anybody|someone|staff|team|public|everyone)\b[^?]*\b(?:see|view|read|open|access|look at)\b[^?]*\b(?:proof|report)\b|\b(?:proof|report)\b[^?]*\b(?:public|private|who can see|visible)\b/i;
  const PROOF_TRIAL_ASK = /\b(?:proof|insurer|insurance)\b[^?]*\b(?:trial|free)\b|\btrial\b[^?]*\b(?:proof|insurer report|insurance report)\b/i;

  const TOPICS = [
    { id: "fixed", labels: ["It's fixed now"], answer: fixedAnswer },
    { id: "status", labels: ["Which fridges need me?"], also: ["refrigerator", "cooler", "degree"], answer: needsAnswer },
    { id: "alert", labels: ["What does this alert mean?"], answer: (ctx) => (onAlert32(said(ctx)) ? onAlertAnswer32(ctx) : alertAnswer(ctx)) },
    { id: "food", labels: ["Is the food still OK?"], answer: foodAnswer },
    { id: "sensors", labels: ["What sensors do I need?"], also: ["recommend", "wireless", "model", "monnit", "sensorpush", "elitech", "dickson",
      "metal", "steel", "range", "wall"],
      answer: SENSORS },
    { id: "price", labels: ["What does it cost?"], also: ["afford", "subscribe", "paying"], answer: PRICE },
    // 3.33.0: a pharmacy's price, cancelling, who gets the texts, and
    // whether the data is safe, each with its own words.
    { id: "pharmacy", labels: [], ask: "How much for a pharmacy?",
      also: ["pharmacy", "pharmacist", "chemist", "drugstore", "vaccine", "cost", "price", "much"], answer: PHARMACY },
    // 3.37.0: a price for a number of fridges or places, by phrase only.
    { id: "quote", labels: [], ask: "What would mine cost?", answer: QUOTE },
    { id: "cancel", labels: [], ask: "How do I cancel?",
      also: ["cancel", "cancellation", "unsubscribe", "refund", "quit", "contract", "subscription", "stop", "leave", "commitment"], answer: CANCEL },
    { id: "team", labels: ["Who gets the texts?"], answer: (ctx) => (eitherOr(said(ctx)) && WHO_EITHER.test(said(ctx)) ? callsWhich(said(ctx), own(), (own() && own().entitlements && own().entitlements.calls) || null) : TEAM(ctx)) },
    { id: "privacy", labels: [], ask: "Is my data safe?", also: ["data", "privacy", "private", "secure", "security", "gdpr", "sold", "safe"], answer: PRIVACY },
    // 3.41.0: a sector with its own page, an alarm on a unit named, after
    // the trial, a second location, the alert wait, taking someone off,
    // and a new phone number. By phrase only (PHRASES below).
    { id: "sector", labels: [], ask: "Do you work for my trade?", answer: sectorAnswer },
    { id: "alarm", labels: [], ask: "A fridge alarm is going off", answer: alarmAnswer },
    { id: "trialafter", labels: [], ask: "What happens after the trial?", answer: trialAfterAnswer },
    { id: "addsite", labels: [], ask: "Can I add a location?", answer: addSiteAnswer },
    { id: "wait", labels: [], ask: "Can I change the alert wait?", answer: waitAnswer },
    { id: "removeperson", labels: [], ask: "How do I take someone off?", answer: removeAnswer },
    { id: "number", labels: [], ask: "How do I change someone's number?", answer: numberAnswer },
    { id: "plan", labels: ["Which plan for a café?"], also: ["tier", "option", "upgrade"], answer: PLAN },
    { id: "cafe", labels: ["Will it work for my café?"], answer: cafeAnswer },
    { id: "connect", labels: ["How do I connect a sensor?"], also: ["pair"], answer: CONNECT_HOW },
    { id: "steps", labels: ["Set up step by step"], answer: STEPS },
    { id: "trial", labels: ["What's in the trial?", "Start a free trial"], also: ["credit"], answer: TRIAL },
    { id: "door", labels: ["Will a door left open wake us?"], answer: DOOR },
    { id: "power", labels: ["Wi-Fi or power goes off?", "Power or Wi-Fi goes off?"],
      also: ["battery", "drop", "dropped", "router", "disconnect", "disconnected"], answer: POWER },
    { id: "calls", labels: ["Do you phone at night?", "Do you phone us?"],
      also: ["ring", "ringing", "phoned", "phoning", "nobody", "answer", "unanswered"], answer: CALLS },
    { id: "log", labels: ["Log for the inspector", "A log for the inspector"], answer: LOG },
    // What happens when a fridge is warm, for a visitor: on the person's
    // own pages "which fridges need me" says it with their own fridges.
    { id: "warm", labels: ["A fridge is warm: what now?", "What happens next?"], answer: WARM, only: () => !ownPage },
    { id: "did", labels: [DID_LABEL], also: ["recap", "saved"], answer: didAnswer },
    // 3.35.0: the insurance pack, and signing up.
    // The loss chip itself is a link and carries no words of its own: the
    // connect pill lends them, so the two never tie (a typed question goes
    // to the pill, and from there to this answer).
    { id: "pack", labels: ["Make the insurance pack"], also: ["packet", "claim", "insurer", "adjuster", "evidence", "paperwork"],
      answer: packAnswer },
    { id: "signup", labels: [], ask: "How do I sign up?", also: ["signup", "register", "registration", "join", "create"], answer: SIGNUP },
    // 3.36.0: how hard it is to set up, Canada, the note of what was thrown
    // away, why nobody got a text, and the pack's address.
    { id: "easy", labels: [], ask: "Is it hard to set up?", also: ["hard", "easy", "difficult", "complicated", "technical", "simple",
      "electrician", "install", "installation", "wiring", "installer"], answer: EASY },
    { id: "canada", labels: [], ask: "Does it work in Canada?", also: ["canada", "canadian", "province"], answer: CANADA },
    { id: "lossnote", labels: [], ask: "What was thrown away?", also: ["binned", "note", "went", "lost"], answer: thrownAnswer, only: () => ownPage && signedIn() },
    { id: "delivery", labels: [], ask: "Why did nobody get a text?", also: ["nobody", "didnt", "delivered", "arrive", "arrived", "received", "receive"], answer: deliveryAnswer },
    { id: "address", labels: [], ask: "How do I add my address?", also: ["address", "street"], answer: ADDRESS },
    // 3.38.0: who is on call, what the account pays, pausing for a
    // closure, and changing a limit.
    { id: "oncall", labels: [], ask: "Who is on call?", also: ["rota", "rotation", "shift", "duty", "oncall", "turn"], answer: oncallAnswer },
    { id: "bill", labels: [], ask: "What am I paying?", also: ["paying", "bill", "billed", "invoice", "invoiced", "spend", "spending", "owe", "unpaid", "outstanding"],
      answer: billAnswer, only: () => ownPage && signedIn() },
    { id: "pause", labels: [], ask: "Can I pause alerts?", also: ["pause", "paused", "holiday", "christmas", "vacation", "seasonal",
      "snooze", "closure", "away"], answer: pauseAnswer },
    { id: "limit", labels: [], ask: "How do I change a limit?", also: ["limit", "threshold", "adjust", "raise", "lower"], answer: limitAnswer },
    // 3.39.0: another fridge, trying with no sensor, an app, this week's
    // alerts, the warmest unit.
    { id: "addunit", labels: [], ask: "How do I add another fridge?", also: ["second", "another", "extra"], answer: addUnitAnswer },
    { id: "try", labels: [], ask: "Can I try it without a sensor?", also: ["simulate", "simulated", "simulation", "hardware"], answer: tryAnswer },
    { id: "app", labels: [], ask: "Is there an app?", also: ["app", "iphone", "android", "homescreen"], answer: APP },
    { id: "week", labels: [], ask: "How many alerts this week?", answer: weekAnswer, only: () => ownPage && signedIn() },
    // 3.55.0: readings out of range, a call going out now, "heard from". By phrase only.
    { id: "outrange", labels: [], ask: "How many readings were out of range?", answer: outRangeAnswer32, only: () => ownPage && signedIn() },
    { id: "callingnow", labels: [], ask: "Is anyone being phoned now?", answer: callingNowAnswer32, only: () => ownPage && signedIn() },
    { id: "heard", labels: [], ask: "What does heard from mean?", answer: (ctx) => HEARD32(ctx) },
    { id: "warmest", labels: [], ask: "Which is the warmest?", also: ["warmest", "hottest"], answer: warmestAnswer, only: () => ownPage && signedIn() },
    // 3.40.0: hello, what it is, the limits, a reading typed in, the
    // phone, turning texts on, calls left, a thermometer alarm, how long
    // it takes, the next step, the trial's end, the food kept, the
    // forecast, each location's count and the sensor key.
    { id: "hello", labels: [], ask: "Hi", also: ["hi", "hello", "hey", "hiya"], answer: helloAnswer },
    { id: "what", labels: [], ask: `What is ${F.appShort}?`, answer: WHAT },
    // 3.48.0: what it does, step by step.
    { id: "about", labels: [], ask: "What does it actually do?", answer: ABOUT },
    { id: "limits", labels: [], ask: "What temperature should a fridge be?", also: ["ideal", "recommended", "correct", "range"], answer: LIMITS },
    { id: "reading", labels: [], ask: "My freezer is at 15 degrees", answer: readingAnswer },
    { id: "mobile", labels: [], ask: "Can I see it on my phone?", also: ["tablet", "ipad", "browser"], answer: MOBILE },
    { id: "texts", labels: [], ask: "How do I turn texts on?", also: ["sms", "enable"], answer: TEXTS_ON },
    { id: "callsleft", labels: [], ask: "How many calls do I have left?", also: ["left", "remaining", "allowance"], answer: callsLeftAnswer },
    { id: "versus", labels: [], ask: "How is it different from a thermometer alarm?", also: ["thermometer", "logger", "beep", "buzzer", "different", "difference"],
      answer: VERSUS },
    { id: "setuptime", labels: [], ask: "How long does setup take?", answer: SETUP_TIME },
    { id: "next", labels: [], ask: "What do I do next?", answer: nextAnswer },
    { id: "trialend", labels: [], ask: "When does my trial end?", answer: trialEndAnswer },
    { id: "saved", labels: [], ask: "How much has it saved me?", answer: savedAnswer },
    { id: "forecast", labels: [], ask: "Is anything about to go wrong?", also: ["forecast", "predict", "prediction", "drifting", "risk"], answer: forecastAnswer },
    { id: "sites", labels: [], ask: "How many fridges at each location?", answer: sitesAnswer, only: () => ownPage && signedIn() },
    { id: "sensorkey", labels: [], ask: "What is a sensor key?", also: ["key"], answer: SENSOR_KEY },
    // 3.42.0: quiet hours, recording the food, fees, keeping data, how
    // fast a text comes, paying yearly, HACCP, no readings, another
    // sign-in, removing a unit and a battery. By phrase only (PHRASES).
    // 3.43.0: the night, sleep, a phone buzzing and weekends are quiet
    // hours' words, not the calls answer's.
    { id: "quiet", labels: [], ask: "Can I stop texts at night?", also: ["quiet", "sleep", "sleeping", "asleep", "buzz", "buzzing", "woken",
      "waking", "disturb", "weekend", "overnight", "nighttime", "bedtime"], answer: QUIET },
    { id: "foodrecord", labels: [], ask: "How do I record the food?", answer: foodRecordAnswer },
    { id: "fees", labels: [], ask: "Is there a setup fee?", answer: FEES },
    { id: "retention", labels: [], ask: "How long do you keep my data?", answer: RETENTION },
    { id: "speed", labels: [], ask: "How quickly does a text come?", answer: SPEED },
    { id: "yearly", labels: [], ask: "Is it cheaper yearly?", answer: YEARLY },
    { id: "haccp", labels: [], ask: "Does it help with HACCP?", answer: HACCP },
    { id: "noreadings", labels: [], ask: "My sensor isn't sending readings", answer: noReadingsAnswer },
    { id: "addlogin", labels: [], ask: "How do I add someone who can sign in?", answer: ADD_LOGIN },
    { id: "removeunit", labels: [], ask: "How do I remove a fridge?", answer: REMOVE_UNIT },
    { id: "battery", labels: [], ask: "A sensor's battery is low", answer: batteryAnswer },
    { id: "proof", labels: [], ask: "How do I make a proof report?", answer: PROOF },
    // 3.43.0: a unit being defrosted or cleaned, why no call came, staff
    // with no training, and alerts by email. By phrase, and their words.
    { id: "unitpause", labels: [], ask: "Can I stop one unit alerting while it's cleaned?", also: ["defrost", "defrosting", "maintenance"], answer: UNIT_PAUSE },
    { id: "whycall", labels: [], ask: "Why wasn't I called?", answer: whyCallAnswer },
    { id: "training", labels: [], ask: "Can my staff use it without training?", also: ["training", "train", "trained", "learn"], answer: TRAINING },
    { id: "email", labels: [], ask: "Can I get alerts by email?", also: ["email", "mail", "inbox"], answer: EMAIL },
    // 3.44.0: a failure at night or on a holiday, a test alert, a past
    // day's readings, a manager kept to one location. By phrase only.
    { id: "ifwarm", labels: [], ask: "What happens if a fridge fails at night?", answer: IF_WARM },
    { id: "testalert", labels: [], ask: "How do I send a test alert?", answer: TEST_ALERT },
    { id: "history", labels: [], ask: "Where are yesterday's readings?", answer: HISTORY },
    { id: "sitescope", labels: [], ask: "Can someone see only one location?", answer: SITE_SCOPE },
    // 3.45.0: a sensor's scale, a hack, who an alert reached, Closed by
    // hand and the texts-off banner. By phrase, and their own words.
    { id: "celsius", labels: [], ask: "My sensor reads in Celsius: is that OK?", also: ["celsius", "fahrenheit", "centigrade", "metric"], answer: CELSIUS },
    { id: "security", labels: [], ask: "Can someone hack my fridge?", also: ["hack", "hacker", "hacked", "hacking", "cyber", "tamper"], answer: SECURITY },
    { id: "whotold", labels: [], ask: "Who has been told about this alert?", answer: whoToldAnswer },
    { id: "closedhand", labels: [], ask: "What does Closed by hand mean?", answer: CLOSED_HAND },
    { id: "textsoff", labels: [], ask: "Why are texts off?", answer: TEXTS_OFF },
    // 3.46.0: an alert that is over, a test text that didn't come, WhatsApp,
    // the company, the sensors used and the location with the most alerts.
    { id: "pastalert", labels: [], ask: "What happened with that alert?", answer: pastAlertAnswer, only: () => ownPage && signedIn() },
    { id: "testfail", labels: [], ask: "Why didn't my test text come?", answer: testFailAnswer },
    { id: "channels", labels: [], ask: "Can I get alerts on WhatsApp?", also: ["whatsapp", "telegram", "messenger", "imessage"], answer: CHANNELS },
    { id: "company", labels: [], ask: "Is this a real company?", answer: COMPANY },
    // 3.48.0: renaming a unit, changing plan, a phone with no apps, and a
    // business outside the US. By phrase only.
    { id: "rename", labels: [], ask: "Can I rename a fridge?", answer: RENAME },
    { id: "planchange", labels: [], ask: "How do I change my plan?", answer: planChangeAnswer },
    { id: "anyphone", labels: [], ask: "Does it work without a smartphone?", answer: ANYPHONE },
    { id: "country", labels: [], ask: "Do you work outside the US?", answer: COUNTRY },
    { id: "guarantee", labels: [], ask: "Can you guarantee it catches every failure?", answer: GUARANTEE },
    { id: "usage", labels: [], ask: "How many sensors am I using?", answer: usageAnswer, only: () => ownPage && signedIn() },
    { id: "worstsite", labels: [], ask: "Which location has the most alerts?", answer: worstSiteAnswer, only: () => ownPage && signedIn() },
    // 3.47.0: a unit's limit and wait, what the alert text says, how many
    // texts go out, and who can answer alerts by role. By phrase only.
    { id: "limitnow", labels: [], ask: "How warm can it get before you text?", answer: limitNowAnswer },
    { id: "alerttext", labels: [], ask: "What does the alert text say?", answer: alertTextAnswer },
    { id: "textcap", labels: [], ask: "Is there a limit on texts?", answer: textCapAnswer },
    { id: "canrole", labels: [], ask: "Who can answer alerts?", answer: (ctx) => (moneyRole32(said(ctx)) ? moneyRoleAnswer32(ctx) : roleAnswer(ctx)), only: () => ownPage && signedIn() },
    // 3.49.0: a share of what it saves, where the data is stored, the
    // business's own name, a person on the account, last night's warmest,
    // downloading everything, a new password, what stops alerts, the
    // roles and the cheapest plan. By phrase, and their own words.
    { id: "commission", labels: [], ask: "Do you take a share of what you save?", also: ["commission", "percentage", "percent", "cut"], answer: COMMISSION },
    { id: "datawhere", labels: [], ask: "Where is my data stored?", also: ["stored", "hosted", "server", "servers", "europe", "residency"], answer: DATA_WHERE },
    { id: "bizname", labels: [], ask: "What name is on our account?", answer: BIZ_NAME },
    { id: "person", labels: [], ask: "Who is someone on our account?", answer: personAnswer, only: () => ownPage && signedIn() },
    { id: "overnight", labels: [], ask: "Which fridge was warmest overnight?", also: ["overnight"], answer: overnightAnswer, only: () => ownPage && signedIn() },
    { id: "export", labels: [], ask: "Can I download all my data?", also: ["export", "backup", "everything"], answer: EXPORT },
    { id: "pwchange", labels: [], ask: "How do I change my password?", also: ["password", "pasword"], answer: PW_CHANGE },
    { id: "lapse", labels: [], ask: "What happens if I stop paying?", also: ["unpaid", "overdue", "late"], answer: lapseAnswer },
    { id: "roles", labels: [], ask: "What can a viewer, an operator and an owner do?", also: ["viewer", "operator", "owner", "role", "roles", "permission", "permissions", "allowed"], answer: rolesAnswer },
    { id: "cheapest", labels: [], ask: "What is the cheapest plan?", also: ["cheapest", "cheaper", "lowest"], answer: CHEAPEST },
    // 3.50.0: going bust, a hack's other words, a login for part of the
    // console, turning a fridge colder, closing the account, paying a bill,
    // the trial's sensors, Starter honestly, an alert left open, a unit's
    // week, a cellar, two phones at once and who else gets it. By phrase.
    { id: "bust", labels: [], ask: "What if the company goes bust?", also: ["bust", "bankrupt", "insolvent", "insolvency"], answer: BUST },
    { id: "control", labels: [], ask: "Can it turn my fridge colder?", also: ["thermostat", "compressor", "colder"], answer: CONTROL },
    { id: "narrowrole", labels: [], ask: "Can someone see only the bills?", also: ["bookkeeper", "accountant"], answer: NARROW },
    { id: "closeaccount", labels: [], ask: "How do I close the account for good?", answer: CLOSE_ACCOUNT },
    { id: "paycard", labels: [], ask: "Can I pay by card?", also: ["visa", "mastercard", "transfer"], answer: CARD },
    { id: "trialunits", labels: [], ask: "How many sensors on the trial?", answer: TRIAL_UNITS },
    { id: "starter", labels: [], ask: "Is Starter any good?", answer: STARTER },
    { id: "escalate", labels: [], ask: "What if it's still warm in an hour?", answer: ESCALATE },
    { id: "unitweek", labels: [], ask: "A unit's coldest this week", answer: unitWeekAnswer, only: () => ownPage && signedIn() },
    { id: "nonfridge", labels: [], ask: "Will it work for a cellar?", also: ["cellar", "humidor"], answer: NONFRIDGE },
    // 3.51.0: a role changed, the account's clock, a card, a longer trial,
    // a fridge past the plan, a real person, sensors online, an inspector
    // and Bluetooth. By phrase.
    { id: "rolechange", labels: [], ask: "How do I change someone's role?", answer: roleChangeAnswer },
    { id: "timezone", labels: [], ask: "What time zone is my account on?", also: ["timezone"], answer: timezoneAnswer, only: () => ownPage && signedIn() },
    { id: "nocard", labels: [], ask: "Do I need a card?", answer: NOCARD },
    { id: "longertrial", labels: [], ask: "Can I get a longer trial?", answer: LONGER_TRIAL },
    { id: "extraunit", labels: [], ask: "How much is a fridge past the plan?", answer: EXTRA_UNIT },
    { id: "human", labels: [], ask: "How do I reach a person?", answer: HUMAN },
    { id: "online", labels: [], ask: "Is any sensor offline?", answer: onlineAnswer, only: () => ownPage && signedIn() },
    { id: "accept", labels: [], ask: "Will an inspector accept the records?", answer: ACCEPT },
    { id: "bluetooth", labels: [], ask: "Do Bluetooth sensors work?", also: ["bluetooth"], answer: BLUETOOTH },
    // 3.52.0: round 29's slot questions and the near-matches put right.
    { id: "teamcount", labels: [], ask: "How many people are on the team?", answer: (ctx) => teamCountAnswer(ctx) || TEAM(ctx), only: () => ownPage && signedIn() },
    { id: "count", labels: [], ask: "How many freezers do we have?", answer: (ctx) => countAnswer(ctx) || usageAnswer(ctx), only: () => ownPage && signedIn() },
    { id: "contact", labels: [], ask: "What's someone's number?", answer: (ctx) => contactAnswer(ctx) || TEAM(ctx), only: () => ownPage && signedIn() },
    { id: "verify", labels: [], ask: "Can my insurer check a report is real?", answer: VERIFY },
    { id: "insurerview", labels: [], ask: "Can my insurer have a login?", answer: INSURER_VIEW },
    { id: "holiday", labels: [], ask: "Who covers while I'm away?", answer: (ctx) => holidayAnswer(ctx) || oncallAnswer(ctx), only: () => ownPage && signedIn() },
    { id: "helpmenu", labels: [], ask: "What can you help with?", answer: HELP_MENU },
    { id: "currency", labels: [], ask: "Can I see prices in pounds or euros?", answer: CURRENCY },
    { id: "usphone", labels: [], ask: "Do I need a US phone number?", answer: PHONE_ABROAD },
    { id: "addperson", labels: [], ask: "How do I add someone who can answer alerts?", answer: ADD_PERSON },
    { id: "lang", labels: [], ask: "Do you answer in other languages?", answer: LANG },
    // 3.53.0: a number abroad, tax, a defrost, what an alert costs, a
    // simulated unit and the step after I'm on it. By phrase.
    { id: "tax", labels: [], ask: "Is tax included?", also: ["tax", "vat"], answer: TAX },
    // 3.54.0: "what's the catch": the price, the trial and cancelling, honestly.
    { id: "catch", labels: [], ask: "What's the catch?", also: ["catch"], answer: WHATS_CATCH },
    { id: "simreal", labels: [], ask: "Is a simulated unit a real reading?", answer: SIM_REAL },
    { id: "onit", labels: [], ask: "I pressed I'm on it: what next?", answer: ON_IT_NEXT },
    { id: "seeing", labels: ["What am I seeing?"], answer: () => DEMO_WHAT, only: () => path === "/demo" },
    { id: "demo", labels: ["See it live"], answer: DEMO_LINK },
    { id: "signin", labels: ["How do I sign in?"], answer: () => SIGN_IN, only: () => !signedIn() },
    { id: "password", labels: ["I forgot my password"], answer: PASSWORD, only: () => !signedIn() },
  ].map((t) => ({ ...t, words: [...new Set([].concat(...t.labels.map((l) => wordsIn(l).concat((MATCH[l] || []).map(stemWord))),
    (t.also || []).map(stemWord)).filter((w) => w.length > 1 && !SMALL.has(w)))] }));
  const TOPIC_OF = {};
  TOPICS.forEach((t) => t.labels.forEach((l) => { TOPIC_OF[l] = t; }));
  // How common each word is across the answers: a word only one answer has
  // counts for more than one three share.
  const SHARED = {};
  TOPICS.forEach((t) => t.words.forEach((w) => { SHARED[w] = (SHARED[w] || 0) + 1; }));

  // ---------------------------------------------------------------- a misspelt name or word (3.52.0)
  //
  // "is the frezer at old mil ok" got the honest note: Pilot knew neither
  // word. A word nobody types on purpose is put right when exactly one of
  // the account's own names (its units, its locations, its people) or one
  // of the service's words is that close to it, and never otherwise:
  //   - a word Pilot already knows ("milk", "quite", "diary", "tests") is
  //     never changed, nor a number, nor a word of one or two letters;
  //   - the first letter stays (people rarely mistype it);
  //   - one letter wrong, missing, extra or two swapped, for a word of 4
  //     to 7 letters ("dessrt", "bakrey"; a 4-letter word only towards a
  //     longer one, so "case" never becomes "cake"), two for 8 or more
  //     ("comisary"), three for a long name of the account ("harbersid");
  //   - a 3-letter word only as the start of a two-word name whose first
  //     word is right before it ("old mil" is Old Mill);
  //   - and only when one word fits best: a tie is left as typed.
  const SPELL_WORDS = ("fridge fridges freezer freezers cooler coolers chiller chillers walk-in display cabinet celsius fahrenheit "
    + "temperature temperatures limit limits inspector inspection insurer insurance location locations sensor sensors alert alerts "
    + "alarm alarms reading readings bakery dessert pastry salads salad grill dairy blast quiet holiday vacation report verify proof "
    + "price prices pounds euros currency starter growth trial calls texts phone number account harbourside commissary rotation "
    + "acknowledge refrigerator thermometer subscription invoice yearly monthly cellar "
    // 3.53.0: more of the words people ask with ("how do i cancle").
    + "cancel refund discount guarantee password receive notification offline battery batteries weekend overnight "
    + "minimum maximum").split(" ");
  // Real words a few letters from one of those, kept as typed.
  const KEEP_WORDS = new Set(("milk mile mild mall mail will well fill till still quite diary tests test testing started start starting "
    + "fudge pantry cooker case came cage cane cape care cells senior baker desert rotating fried fries trail trials freer frees "
    + "frieze binder limo lime dire dairy reader leading heading insure insured insurers inspect inspected verified prove price priced "
    + "pricey pound euro report reports reporter reported grills grilled salary sales sale display displayed blasted cooled cools "
    + "cooling chilled chilly dairies holidays location located sensory sensible alerted alarmed calls called caller texted texting "
    + "phoned phones numbers accounts trialing growing starters inspector cellular sellers seller").split(" "));
  // Two ways to write one name: "icecream" and "walkin" are the names'
  // "ice-cream" and "walk-in".
  const JOINED = { icecream: "ice-cream", walkin: "walk-in", walkins: "walk-ins", harborside: "harbourside" };
  let knownWords = null;
  function knownWord(w) {
    if (!knownWords) {
      knownWords = new Set([...SMALL, ...KEEP_WORDS, ...SPELL_WORDS]);
      TOPICS.forEach((t) => t.words.forEach((x) => knownWords.add(x)));
      Object.values(MATCH).forEach((list) => list.forEach((x) => knownWords.add(String(x).toLowerCase())));
    }
    return knownWords.has(w) || knownWords.has(stemWord(w));
  }
  // Letters apart (optimal string alignment: a swap of two counts as one),
  // or more than `most` once it is plainly further.
  function lettersApart(a, b, most) {
    if (Math.abs(a.length - b.length) > most) return most + 1;
    let prev2 = null;
    let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i += 1) {
      const row = [i];
      let low = i;
      for (let j = 1; j <= b.length; j += 1) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        let v = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + cost);
        if (prev2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
        row.push(v);
        if (v < low) low = v;
      }
      if (low > most) return most + 1;
      prev2 = prev;
      prev = row;
    }
    return prev[b.length];
  }
  // The account's own names, word by word: [{word, before}] where `before`
  // is the word before it in its name ("mill" after "old").
  function ownNameWords() {
    const out = [];
    const add = (name) => {
      const ws = String(name || "").toLowerCase().split(/[^a-z0-9'’-]+/).map((w) => w.replace(/['’]s$/, "")).filter(Boolean);
      ws.forEach((w, k) => { if (w.length >= 3 && !/^\d+$/.test(w)) out.push({ word: w, before: k ? ws[k - 1] : "", own: true }); });
    };
    const dd = own();
    if (dd) {
      (dd.sensors || []).forEach((u) => add(u.location_name));
      (dd.sites || []).forEach((x) => add(x.name));
    }
    try { knownPeople().forEach((n) => add(n)); } catch (_) { /* nobody known yet */ }
    return out;
  }
  const fixedCache = new Map();
  function fixTypos(text) {
    const given = String(text || "");
    if (!given.trim()) return given;
    const names = ownNameWords();
    const cacheKey = `${names.map((n) => n.word).join(",")}|${given}`;
    if (fixedCache.has(cacheKey)) return fixedCache.get(cacheKey);
    const targets = new Map();
    SPELL_WORDS.forEach((w) => targets.set(w, { word: w, before: "", own: false }));
    names.forEach((n) => { if (!targets.has(n.word) || !targets.get(n.word).own) targets.set(n.word, n); });
    const nameSet = new Set(names.map((n) => n.word));
    const tokens = given.split(/([^A-Za-z0-9'’-]+)/);
    let before = "";
    const out = tokens.map((tok) => {
      if (!/[A-Za-z]/.test(tok) || /[^A-Za-z'’-]/.test(tok)) { if (/[A-Za-z0-9]/.test(tok)) before = tok.toLowerCase(); return tok; }
      const lower = tok.toLowerCase();
      const poss = /['’]s$/.test(lower) ? lower.slice(-2) : "";
      const w = poss ? lower.slice(0, -2) : lower;
      const prior = before;
      before = w;
      if (JOINED[w]) return JOINED[w] + poss;
      if (w.length < 3 || nameSet.has(w) || knownWord(w)) return tok;
      let best = null;
      let bestD = 99;
      let tie = false;
      targets.forEach((t) => {
        const x = t.word;
        if (x[0] !== w[0] || x === w) return;
        let most;
        if (w.length === 3) {
          if (!(t.own && t.before && t.before === prior && x.length === 4 && x.startsWith(w))) return;
          most = 1;
        } else if (w.length === 4) {
          if (x.length < 5) return;
          most = 1;
        } else if (w.length <= 7) most = 1;
        else most = t.own && w.length >= 9 && x[1] === w[1] ? 3 : 2;
        const dist = lettersApart(w, x, most);
        if (dist > most) return;
        if (dist < bestD) { best = x; bestD = dist; tie = false; } else if (dist === bestD && x !== best) tie = true;
      });
      if (!best || tie) return tok;
      return best + poss;
    });
    const fixed = out.join("");
    if (fixedCache.size > 500) fixedCache.clear();
    fixedCache.set(cacheKey, fixed);
    return fixed;
  }

  // The answer that best fits typed words, or null. `own` wins a tie: the
  // item the core matched was the right one.
  // Phrases whose telling word is a little one the matching leaves out
  // (3.35.0): "sign up" is "sign" alone, the same as "sign in".
  // "How many fridges at Old Mill?" (3.40.0), never a price ("8 fridges
  // per restaurant" is the quote's).
  const SITES_RE = /\bhow many\b[^?]*\b(?:fridges?|freezers?|units?|sensors?|coolers?)\b[^?]*\b(?:at|in)\b(?![^?]*\b(?:plan|trial|starter|growth|cost|price)\b)|\bhow many\b[^?]*\b(?:each|every|per) (?:location|site|restaurant|kitchen|store|branch)\b|\bhow many (?:fridges?|freezers?|units?|sensors?)(?: and freezers?)? (?:do|have) (?:i|we)\b(?! need)|\b(?:fridges?|freezers?|units?|sensors?) (?:per|at each|in each|at every) (?:location|site|restaurant|kitchen|store|branch)\b|\bhow many (?:fridges?|freezers?|units?|sensors?|coolers?) (?:does|do) [\w ’'-]{2,30}? have\b(?![^?]*\b(?:plan|trial|starter|growth)\b)/i;
  // For the alarm phrases (3.41.0): a unit's word, a unit the question
  // names, and what is not about one alarm ("the alert wait", "who gets
  // the walk-in alerts").
  const UNIT_WORDS = /\b(?:fridges?|freezers?|coolers?|walk-?ins?|refrigerators?|chillers?|units?|display|cold room)\b/i;
  const ALARM_NOT = /\b(?:wait|delay|limits?|thresholds?|who|whom|staff|team|people|employees?|crew|turn off|switch off|stop|mute|pause|how many|this week|last week|calls?|texts?|sms|cost|price|false|test|nobody|no one|answer(?:ed)?|mean|means)\b/i;
  // 3.42.0, for the phrases below. The food asked about ("is the food
  // still ok", "should I throw out the milk", "can I still serve the
  // fish"); not food safety in general ("raw chicken above cooked", a
  // recipe, refreezing).
  const FOOD_RE = /\b(?:food|stock)\b[^?]*\b(?:ok|okay|safe|good|fine|alright|all right|spoiled|bad)\b|\b(?:ok|okay|safe|good|fine|alright) to (?:eat|use|serve)\b|\bshould (?:i|we) (?:throw|toss|bin|chuck|discard|keep|serve|use)\b|\b(?:can|could|should) (?:i|we) still (?:serve|use|eat|sell|keep)\b/i;
  const FOOD_NOT = /\b(?:above|below|next to|beside|shelf|shelves|raw|recipes?|cook(?:ed|ing)?|refreez\w*|thaw\w*|defrost\w*|safety (?:plan|compliance|rules|regulations?|law|standards?)|deliver(?:y|ies)|expiry|expiration)\b/i;
  // A trade asked about ("do you support bakeries?"), not a unit named.
  const TRADE_ASK = /\b(?:do you|does it|will it|would it|can it|is it (?:for|good|suitable|ok)|support|suit|work (?:for|with)|good for|suitable)\b/i;
  // "Can I use it for two restaurants?", "I have three restaurants".
  const MULTI_SITE = /\b(?:two|three|four|five|six|several|multiple|many|more than one|\d+|all (?:my|our)|both|each of (?:my|our))\s+(?:of (?:my|our) )?(?:locations?|sites?|restaurants?|stores?|shops?|cafes?|cafés?|kitchens?|branch(?:es)?|venues?|outlets?)\b/i;
  // Not ours to answer with a built-in answer: calling us, a person, an
  // integration. The honest note, never "Yes, on plans with calls".
  const NOT_OURS = /\b(?:your|you(?:r)? guys(?:')?|kryozyn(?:'s)?|company|support|customer service) (?:phone )?(?:number|line|email|address)\b|\b(?:phone number|number) (?:i|we) can (?:call|ring)\b|\b(?:talk|speak|chat) (?:to|with) (?:a |an |someone|somebody|a real|a human|a person|support|sales|an agent)\b|\bcontact (?:you|us|support|sales)\b|\bhuman\b|\b(?:slack|teams|zapier|toast|square|pos|api|webhooks?|integrat\w*)\b|\b(?:customi[sz]e|personali[sz]e|reword|rewrite)\b|\b(?:readings?|temp(?:erature)?s?|sensor) (?:looks?|seems?|is|are) (?:wrong|off|odd|weird|strange|inaccurate|incorrect|too high|too low)\b|\binaccurate\b|\bcalibrat\w*/i;
  const namedNow = (t) => { const dd = own(); return Boolean(dd) && unitsNamed(t, Array.isArray(dd.sensors) ? dd.sensors : []).length > 0; };
  function shopInUnit(t) {
    const text = String(t || "");
    const m = FOOD_SHOP.exec(text);
    const x = m ? null : sectorIn(text);
    if (!m && !x) return false;
    // 3.44.0: the food in it is the food's ("is the food in the bakery
    // fridge still safe" got the alarm's answer).
    if (/\b(?:food|stock|safe|eat|serve|sell|keep|kept|throw|thrown|bin)\b/i.test(text)) return false;
    if (ALARM_RE.test(text) || WARM_WORDS.test(text)) return true;
    // "Commissary bakery fridge now" is how it is now, not an alarm.
    if (!/\bwhat (?:should|do|can|now)\b|\bhelp\b|\bwhat to do\b/i.test(text)) return false;
    // A bakery, a butcher's or a deli in a unit's own name ("Prep fridge,
    // bakery"); another trade only with an alarm or warm word ("What
    // about ice cream shops?" is not the ice-cream freezer).
    const dd = own();
    if (!m || !dd) return false;
    // "Do you support bakeries?" (3.42.0) asks about the trade, even with
    // "Prep fridge, bakery" on the list.
    if (TRADE_ASK.test(text) || /ies\b|s\b/i.test(m[0])) return false;
    const shop = wordsIn(m[0]);
    return (dd.sensors || []).some((u) => { const w = wordsIn(u.location_name || ""); return shop.some((s) => w.includes(s)); });
  }
  // 3.43.0. Why no call came ("why wasn't I called?", "nobody phoned me").
  const WHY_NO_CALL = /\bwhy\b[^?]*\b(?:nobody|no one|no-one)\b[^?]*\b(?:call|ring|phone)\w*|\b(?:meant|supposed|should have|should've|promised)\b[^?]*\b(?:to )?(?:call|ring|phone)\w*\b|\bwhy\b[^?]*(?:\bno\b|\bnot\b|n'?t\b|\bnever\b)[^?]*\b(?:calls?|called|phoned?|phone calls?|rang|ring|rung)\b|\b(?:nobody|no one|no-one|you|it|they)\b (?:never |didn'?t |did not )?(?:phoned|called|rang)\b(?! (?:the |my |our )?(?:list|ladder))|\b(?:didn'?t|did not|never) (?:get|receive|have|got) (?:a |any |the )?(?:phone )?calls?\b|\b(?:thought|expected|supposed)\b[^?]*\b(?:call|phone|ring)\b/i;
  // A unit being defrosted, cleaned or worked on, or one unit's alerts
  // paused, muted or snoozed: never "No alert is open... check the door".
  const SERVICE_WORDS = /\brestock\w*|\bdefrost\w*|\bdeep[\s-]?clean\w*|\bclean(?:ing|ed|s)?\b|\bmaintenance\b|\bengineer\b|\btechnician\b|\brepair\w*|\bservic(?:e|ing)\b(?! (?:fee|charge|plan|level))|\bmoving (?:the )?(?:stock|food)\b|\bswitched off\b|\bturned off\b/i;
  const STOP_WORDS = /\balarm\w*|\balert\w*|\btext\w*|\bgo(?:es)? off\b|\bset off\b|\bstop\w*|\bpaus\w*|\bmute\b|\bsilenc\w*|\bsnooze\w*|\bdisable\w*|\bturn (?:it |them )?off\b|\bswitch (?:it |them )?off\b|\bcycles?\b/i;
  function unitPauseAsked(t) {
    const text = String(t || "");
    if (/\b(?:chicken|meat|fish|food|stock is|refreez\w*|eat|safe|sold|scrapped|replaced|for good|permanently|remove|delete|any ?more|no longer|wording|account|card|bill)\b/i.test(text)) return false;
    if (/\bmaintenance (?:mode|window)\b|\bturn (?:a|the|one|this|that|my) (?:unit|fridge|freezer|cooler|walk-?in)s? off\b/i.test(text)) return true;
    const unit = UNIT_WORDS.test(text) || namedNow(text);
    if (SERVICE_WORDS.test(text) && STOP_WORDS.test(text) && !/\bwhat (?:temp|temperature)\b|\b(?:recommend|company|companies|who can|find a)\b/i.test(text)) return true;
    // "We're doing a deep clean on the blast chiller tonight", not "how
    // do I defrost a freezer".
    if (unit && /\bdeep[\s-]?clean\w*|\bdefrost(?:ing|ed)\b|\bbeing (?:cleaned|serviced|repaired|defrosted|fixed)\b|\bserviced\b|\bmaintenance\b/i.test(text)
      && !/^\s*how (?:do|can|should|would) (?:i|we|you)\b|\bhow to\b/i.test(text)) return true;
    if (/\bbeep|\bbuzz/i.test(text)) return false;
    return unit && /\b(?:paus(?:e|ing)|snooze|mute|silence|disable|hold (?:the )?(?:alerts?|alarms?|texts?)|turn off|switch off|stop (?:the )?(?:alerts?|alarms?|texts?|it alarming|alarming)|stop alerts|pause monitoring)\b/i.test(text)
      && !/\bnights?\b|\bweekends?\b|\b\d{1,2}\s?am\b|\bsleep|\bwoken|\bwak(?:e|ing)\b|\bfor (?:[A-Z][a-z]+|him|her|them|me)\b/.test(text);
  }
  // A limit to change ("Change the walk-in freezer alarm to 5 degrees",
  // "I want the walk-in to alert at 39"), never which unit needs you.
  function limitChangeAsked(t) {
    const text = String(t || "");
    if (!/\b(?:change|changing|set|setting|raise|raising|lower|lowering|adjust|adjusting|alter|edit|move|increase|decrease|make|want|put|bump|drop|like)\b(?![\s-]*up\b(?! to))/i.test(text)) return false;
    if (!/\balarms?\b|\balert(?:s|ing)?\b|\blimits?\b|\bthresholds?\b|\bgo(?:es)? off\b|\btriggers?\b/i.test(text)) return false;
    if (/\b(?:wait|delay|how long|minutes?|mins?|wording|message|words|who|whom|people|person|number|phone|night|quiet|mute|snooze|pause|defrost\w*|clean\w*|email|sound|volume|ringtone|language)\b/i.test(text)) return false;
    const figure = /\d|\bdegrees?\b|°|\bhigher\b|\blower\b|\bwarmer\b|\bcolder\b|\btemp(?:erature)?s?\b|\blimits?\b|\bthresholds?\b/i.test(text);
    const strong = /\b(?:change|raise|lower|adjust|alter|edit|increase|decrease|bump|drop)\b/i.test(text) && (UNIT_WORDS.test(text) || namedNow(text));
    return figure || strong;
  }
  // Something in the past: the 7-day history, or for a visitor the honest
  // note, never the alert open now or which unit needs you now.
  const PAST_STRONG = /\b(?:yesterday|last night|last week|this week|past week|(?:last|past) (?:7|seven) days|last month|earlier(?: today| on)?|this morning|ago|over the weekend|last weekend|(?:mon|tues|wednes|thurs|fri|satur|sun)day(?!s))\b/i;
  // 3.46.0: how long an alert took to answer, whose fault it was, why it
  // happened or what caused it ("how long did it take us to respond to the
  // bakery alert", "was the old mill freezer alert our fault") are about
  // an alert that is over: they got "No alert is open... check the door".
  const PAST_ONE = /\bhow (?:long|fast|quick(?:ly)?|soon)\b[^?]*\b(?:did|was|were|had)\b[^?]*\b(?:respond\w*|answer\w*|react\w*|deal\w*|dealt|pick\w* up|picked up|sort\w*|clos\w*|get to it|stay(?:ed)? (?:warm|open|out))\b|\b(?:take|took|taken|taking)\b[^?]*\b(?:to )?(?:respond|answer|react|get answered|deal with|sort)\b|\bresponse time\b|\btime to respond\b|\b(?:our|my|whose|anyone(?:'|’)?s|somebody(?:'|’)?s|someone(?:'|’)?s|staff(?:'|’)?s?|the team(?:'|’)?s) fault\b|\bat fault\b|\bwho(?:'|’)?s to blame\b|\bwho (?:caused|was responsible)\b|\bwhat caused\b|\b(?:the )?reason for (?:the|that|this|our|my)\b|\bwhy did\b(?![^?]*\b(?:i|we|you|my phone)\b[^?]*\b(?:get|got|receive|texted|called|phoned|woken)\b)|\bdid (?:we|i|they|someone|anyone|the team|my staff) (?:do (?:something|anything) wrong|take too long|answer (?:it )?in time|deal with it)\b|\b(?:were|was) (?:we|i|they) (?:too )?slow\b|\bwhen did (?:the|that|this|our|my)\b[^?]*\b(?:alert|alarm)\w*\b|\bwhen did\b[^?]*\blast (?:alert|alarm|go off)\w*|\bhow long ago\b[^?]*\b(?:alert|alarm)\w*|\bwhen was the last (?:alert|alarm)\b|\bdid (?:we|i|they|someone|somebody|anyone|anybody|the team|my staff|staff) (?:\w+ )?(?:deal with|respond to|react to|answer|pick up|handle|sort)\b[^?]*\b(?:in time|quickly|fast|properly|well|right|soon enough|too slowly|late)\b|\bhow did (?:we|i|they|you|the team|my staff|staff|everyone|someone)\b[^?]*\b(?:respond|react|deal|handle)\w*|\bdid (?:the|that|this|my|our|it)\b[^?]*\bcome back\b|\bhow long (?:before|until|till) (?:anyone|anybody|someone|somebody|we|i|they)\b[^?]*\b(?:responded|answered|reacted|picked up|dealt)\b|\bwas (?:the )?door (?:left )?(?:open|ajar)\b|\bwhat (?:note|notes|reason|comment)s?\b[^?]*\b(?:left|written|given|added|put)\b|\bwhat did [a-z]+ (?:write|note|put down)\b|\bwas the (?:food|stock) (?:kept|thrown|binned)\b|\bhow long (?:was|were|did)\b[^?]*\b(?:out of range|out|warm|too warm|over|above)\b|\bwhat happened (?:to|with|in|at|during) (?:the|that|this|our|my) (?:[\w-]+ ){0,3}?(?:alert|alarm|problem|issue|incident)\b|\b(?:did|was|were|had)\b[^?]*\b(?:alert|alarm|warm|go(?:es)? off|went off|happen)\w*\b[^?]*\btoday\b|\bhow (?:quick(?:ly)?|fast|slow) (?:were|was) (?:we|i|they|you|the team|staff|everyone|someone)\b|\bhow long did (?:we|i|they|you|the team|staff|someone|anyone) (?:leave|let|take)\b|\bcause of (?:the|that|this|our|my)\b|\bhow did (?:the|that|this|our|my)\b[^?]*\b(?:alert|alarm|problem)s?\b[^?]*\b(?:end|finish|close|get closed|get sorted|go)\b|\bdid (?!(?:anyone|anybody|someone|somebody|we|i|you|they|it|everyone|nobody)\b)[a-z]+ (?:sort|deal with|close|handle|fix)(?: out)?\b[^?]*\b(?:alert|alarm|problem)\b|\bhow long (?:was|were|did)\b[^?]*\b(?:alert|alarm)\b[^?]*\b(?:open|last|go on)\b/i;
  const PAST_WEAK = new RegExp(String.raw`\bwho (?:closed|shut|resolved)\b|\b(?:was|were|did|had)\b(?:(?!\b(?:will|would|should|could|can|if)\b)[^?])*\b(?:handled|answered|acknowledged|closed|dealt with|responded(?: to)?|sorted|picked up|happen(?:ed)?)\b|\b(?:last|previous|latest|most recent) (?:alert|alarm|warning)s?\b|\bhow many times (?:did|has|have|was)\b|\b(?:any|were there|was there)\b[^?]*\b(?:alerts?|alarms?|problems?|issues?|warm|out of range)\b[^?]*\bovernight\b|\b(?:was|were|did)\b[^?]*\b(?:warm|alarm\w*|alert\w*|go off|went off|out of range)\b[^?]*\bovernight\b|\bhow (?:warm|hot) did\b[^?]*\b(?:get|go)\b[^?]*\b(?:overnight|last night|yesterday)\b|${PAST_ONE.source}`, "i");
  const PAST_NOT = /\b(?:pay|paid|bill|billed|billing|invoice|charged?|price|cost|cancel\w*|trial|refund|will|going to|next|tomorrow|tonight|on[\s-]*call|rota|rotation|shift|plan|every|wi-?fi|internet|power|outage|router|electricity|blackout|logs?|inspectors?|inspections?|health|records?|reports?|export|print|pdf|download|summary|saved?|nobody|no one|no-one)\b|\bwhat happens\b|\bdo for (?:me|us)\b|\bdone for\b/i;
  // Earlier today (3.45.0): "did anyone answer the alert from this
  // afternoon" got "No alert is open". Only about something that happened
  // ("I'm free this afternoon, can you set it up" is not the past).
  const PAST_TODAY = /\b(?:this afternoon|this evening|earlier today|today(?:'|’)s)\b/i;
  const PAST_EVENT = /\b(?:alert\w*|alarm\w*|text\w*|warm\w*|cold|happen\w*|problems?|issues?|wrong|fridges?|freezers?|units?|walk-?ins?|coolers?|chillers?|displays?|temp(?:erature)?s?|readings?|answer\w*|respond\w*|closed|handled|sorted|dealt|picked up|go(?:es)? off|went off|out of range|beep\w*)\b/i;
  const pastAsked = (t) => {
    const text = String(t || "");
    // "Was the food in the walk-in freezer ok on Wednesday?" is the food's.
    const food = /\b(?:food|stock)\b/i.test(text) && /\b(?:ok|okay|safe|good|fine|alright|spoiled|bad|keep|serve|eat|use|do with)\b/i.test(text);
    return (PAST_STRONG.test(text) || PAST_WEAK.test(text) || (PAST_TODAY.test(text) && PAST_EVENT.test(text))) && !PAST_NOT.test(text) && !food;
  };
  // Adding someone to the alerts ("add my sous chef Marco to alerts").
  function teamAddAsked(t) {
    const text = String(t || "");
    if (/\b(?:doesn'?t|doesnt|don'?t|dont|not|never|stop|without|no longer|only)\b/i.test(text)) return false;
    if (UNIT_WORDS.test(text) || /\b(?:sensors?|log[\s-]?ins?|sign[\s-]?ins?|accounts?|dashboard|console|access|e-?mail|password|location|site)\b/i.test(text)) return false;
    return /\b(?:add|put|include)\b[^?]*\b(?:to|on|onto|into)\s+(?:the\s+)?(?:alerts?|alert list|texts?|text list|list|roster|call(?:ing)? list|phone list|notification list)\b/i.test(text)
      || /\b(?:go|get|be) (?:on|onto|added to) (?:the )?(?:call(?:ing)?|text|alert|phone)s? list\b|\b(?:want|like|need) (?:my|our|the) [a-z]+(?: [a-z]+)? (?:on|added to) (?:the )?(?:call(?:ing)?|text|alert|phone)s? list\b|\b(?:get|put) (?:my|our|the|a) [a-z]+(?: [a-z]+)? (?:on|onto|added to) (?:the )?(?:call(?:ing)?|text|alert|phone)s? list\b/i.test(text)
      || /\badd(?:ing)? (?:another|a second|a new|an extra|one more|a) (?:phone |mobile )?(?:number|person|people|phone)\b/i.test(text)
      || /\badd(?:ing)? (?:my |our |the |a )?(?:\w+ )?(?:\w+(?:'|’)s )?(?:phone |mobile |cell )?number\b/i.test(text)
      || /\badd\b[^?]*\b(?:so (?:she|he|they) (?:gets?|can get)|to get|to receive|to be texted|gets?)\b[^?]*\b(?:alerts?|texts?|texted)\b/i.test(text)
      || (!NIGHT_WORDS.test(text) && /\b(?:needs?|wants?|should get)\b (?:the |to get (?:the )?)?(?:alerts?|texts?)\b/i.test(text))
      || /\b(?:alerts?|texts?) (?:on|to) (?:two|2|three|3|more|multiple|several|both) (?:phones?|numbers?|people)\b/i.test(text)
      || /\btext (?:my|our|the) \w+(?: \w+)? (?:too|as well|also)\b/i.test(text)
      || /\bcan (?:\d+|two|three|four|five) people get\b/i.test(text)
      || /\b(?:whole|entire|all (?:the|my|our)) (?:team|staff|crew)\b[^?]*\b(?:texted|alerted|notified|get (?:the )?(?:texts?|alerts?))\b/i.test(text)
      || /^\s*(?:[Hh]ow (?:do|can) (?:[Ii]|we) )?add\s+[A-Z][a-z]+\s*[?.!]*\s*$/.test(text);
  }
  // The night, sleep, a phone buzzing, weekends: quiet hours, a rotation
  // and Mute. The calls answer only when calls or phoning are asked about.
  const NIGHT_WORDS = /\bday ?time\b|\bduring the day\b|\bnights?\b|\bovernight\b|\bmidnight\b|\b\d{1,2}\s?(?:am|a\.m)\b|\basleep\b|\bsleep(?:ing)?\b|\bbuzz(?:es|ing|ed)?\b|\bwak(?:e|es|ing)\b|\bwoken\b|\bwoke\b|\bweekends?\b|\bbed(?:time)?\b|\bdo not disturb\b|\bbusiness hours\b|\b(?:off|opening|working)[\s-]?hours\b|\bdays? off\b|\bannoying\b/i;
  const CALL_ASK = /\b(?:calls?|calling|called|phoned|phoning|rang)\b|\bring(?:s|ing)? (?:me|us|my|our|the|people|someone|them)\b|\b(?:do|will|would|can|does|could) (?:you|it|they) (?:also )?(?:phone|ring)\b|\bphone (?:me|us|people|someone|them)\b/i;
  // 3.44.0: a time or "overnight" alone is not about quiet hours ("what
  // was the freezer at 3am" got quiet hours): something about being
  // woken, a stop, or someone else is.
  const QUIET_INTENT = /\b(?:stop\w*|no|not|don'?t|dont|without|avoid|quiet|mute|only|asleep|sleep\w*|woken|woke|wak(?:e|es|ing)|buzz\w*|disturb\w*|annoy\w*|instead|else|between|daytime|day ?time|business hours|bed(?:time)?|baby|partner|family|wife|husband|kids|skip|hold|silence|rather|off duty|days? off|weekends?|too early|bother\w*)\b/i;
  function nightAsked(t) {
    const text = String(t || "");
    return NIGHT_WORDS.test(text) && QUIET_INTENT.test(text) && !CALL_ASK.test(text) && !NOBODY_ANSWERS.test(text)
      && !/\bwhy\b|\bwhat happens\b|\bdoors?\b|\b(?:nobody|no one|no-one|didn'?t|did not|never|wasn'?t|weren'?t)\b|\b(?:wi-?fi|internet|broadband|network|power|outage|router|electricity|connection|signal)\b|\bfood\b|\b(?:price|cost|trial)\b|\bon[\s-]*call\b|\brota\b|\brotation\b|\bshift\b|\bturns\b|\bcover\b/i.test(text);
  }
  // Alerts by email.
  const EMAIL_ASK = /\b(?:alerts?|notifications?|warnings?|texts?|messages?)\b[^?]*\b(?:by|via|to|through|on|in|over) (?:my |our |an? |the )?e-?mail\b|\be-?mail (?:alerts?|notifications?|instead)\b|\b(?:send|get|receive|do)\b[^?]*\be-?mails?\b|\be-?mails?\b[^?]*\b(?:instead of|rather than|not) (?:a )?(?:texts?|sms)\b|\be-?mail (?:me|us)\b/i;
  // ---------------------------------------------------------------- precision first (3.44.0)
  //
  // Four reviews in a row each found five to seven new confident wrong
  // answers among questions nobody had written yet, and a wrong answer
  // costs far more than an honest "no built-in answer". So an answer from
  // the business's own data (its units now, a reading, the week, the
  // warmest, the places, the alert, the food, who is on call) is given
  // only when the question is plainly about that data:
  //   - a what-if ("if the freezer packs in at 3am", "what if the walk-in
  //     fails on a saturday night", "a Sunday") is how the alerts work
  //     then, the calls, the power, or the honest note, never today's data;
  //   - a time of day ("3am", "2:30", "o'clock", "at 2 this morning") is
  //     never read as a temperature, and gets no guess at the data then;
  //   - a change asked for ("how do I", "can someone else", "can I
  //     change") is the how-to answer, never the status;
  //   - several questions at once get the honest note.
  // Places and units it can't pin down exactly are said so by the answers
  // themselves (scopeOf: notHere).
  const DATA_TOPICS = new Set(["status", "reading", "week", "warmest", "sites", "alarm", "alert", "food", "oncall", "forecast", "lossnote", "delivery", "whotold",
    "pastalert", "usage", "worstsite", "online"]);
  const TIME_OF_DAY = /\b\d{1,2}(?:[:.]\d{2})?\s?(?:am|pm|a\.m\b\.?|p\.m\b\.?)(?![a-z])|\b\d{1,2}:\d{2}\b|\bo['’]?\s?clock\b|^\s*at (?:[1-9]|1[0-2])\b(?![.\d])|\bat (?:[1-9]|1[0-2])(?:[:.][0-5]\d)?\b(?![.\d])(?=[^?]*\b(?:morning|evening|afternoon|tonight|last night|in the night|midnight)\b)|\b\d{1,2} in the (?:morning|evening|afternoon|night)\b|\b(?:from|between) \d{1,2} (?:till|until|to|and) \d{1,2}\b/i;
  const DAY_NAME = "(?:mon|tues|wednes|thurs|fri|satur|sun)day";
  const IF_ASK_RE = new RegExp(`\\bif\\b|\\bwhat if\\b|\\bwould\\b|\\bsuppos(?:e|ing)\\b|\\bimagin(?:e|ing)\\b|\\bin case\\b|\\bshould (?:the|a|an|my|our|it|any|one)\\b[^?]*\\b(?:fail|die|break|stop|go|warm|pack)|\\bwhen(?:ever)? (?:the |a |an |my |our |one |any )?[\\w ,'’-]{0,40}?\\b(?:fails?|dies|breaks?(?: down)?|stops? working|packs? (?:in|up)|conks? out|goes (?:off|down|warm|wrong)|gets? (?:warm|too warm)|loses? power)\\b|\\b(?:a|on a|any) ${DAY_NAME}\\b|\\bon a (?:bank )?holiday\\b|\\bon christmas\\b`, "i");
  // "wants to know if the walk-in is cold enough" asks, it doesn't
  // suppose: those words before "if" are taken out first (no lookbehind,
  // which older iPhones can't read).
  const IF_ASK = { test: (t) => IF_ASK_RE.test(String(t || "").replace(/\b(know|knows|wonder|wondering|asking|ask|asked|check|checking|tell me|see|sure|curious|find out)\s+if\b/gi, "$1 whether")) };
  const FAIL_ASK = /\b(?:fail\w*|die[sd]?|dying|dead|break(?:s|ing)?(?: down)?|broke(?:n)?(?: down)?|stops? working|stopped working|stops?(?= (?:overnight|at night|tonight|on|at|while|when))|packs? (?:in|up)|packed (?:in|up)|conks? out|goes (?:off|down|warm|wrong)|went (?:off|warm|down)|gets? (?:warm|hot|too warm)|warms? up|is warm|too warm|go(?:es)? off|out of range|over (?:its |the )?limit|alarm\w*|alert\w* goes)\b/i;
  const CHANGE_ASK = /\bhow (?:do|can|would|should|could) (?:i|we|you|they)\b|\bhow to\b|\b(?:can|could) (?:i|we|you|someone|somebody|anyone|another person|my \w+)(?: else)? (?:change|set|swap|switch|move|edit|adjust|stop|turn|make|take|cover|mute|rename|update|reset|put)\b|\b(?:change|swap|switch|edit|adjust|update|alter|raise|lower|rename|reset|stop|silence|mute|turn (?:it |that |the \w+ )?off|switch (?:it |that )?off|dismiss)\b|\bsomeone else\b|\bsomebody else\b/i;
  const MULTI_ASK = /\?\s*\S|\b(?:and|also|plus|then|but)\s+(?:is|are|was|were|what|whats|what's|who|whose|how|can|could|when|where|why|do|does|did|will|which|should)\b/i;
  // The how-to answer for a change asked about, or null.
  function howToFor(text) {
    const t = String(text || "");
    if (/\blimits?\b|\bthresholds?\b|\balarm temp(?:erature)?\b|\b(?:alert|alarm|go off|trigger)s? at \d/i.test(t)) return "limit";
    if (/\bwait\b|\bdelay\b|\blater\b|\blonger before\b/i.test(t)) return "wait";
    if (/\bnights?\b|\bsleep\w*|\bwoken\b|\bwoke\b|\bwak(?:e|es|ing)\b|\bquiet\b|\bmute\b|\b\d{1,2}\s?am\b/i.test(t)) return "quiet";
    if (/\b(?:stop|turn (?:\w+ )*off|switch (?:\w+ )*off|silence|close|clear|dismiss)\b[^?]*\b(?:alerts?|alarms?|alerting|alarming|beep\w*)\b|\b(?:turn|switch) (?:the |my |our )?[\w -]{0,30}?(?:alerts?|alarms?) off\b/i.test(t)) return "fixed";
    if (/\bon[\s-]*call\b|\brota\b|\brotation\b|\bshifts?\b|\bhand ?over\b|\bcover\w*\b|\bswap\b|\btake over\b|\btake turns\b|\bwhose turn\b|\bweekends?\b|\bsomeone else\b|\bsomebody else\b/i.test(t)) return "oncall";
    if (/\b(?:who gets|gets? the|get the|receives?|texted|text)\b[^?]*\b(?:alerts?|texts?)\b/i.test(t)) return "team";
    return null;
  }
  // What a what-if is after: the calls, the power, the door, how the
  // alerts work when a unit fails, or nothing built in.
  function ifTopicFor(text) {
    const t = String(text || "");
    if (NOBODY_ANSWERS.test(t) || /\b(?:ignore|miss(?:ed)?|sleep through)\b[^?]*\b(?:texts?|alerts?|calls?)\b|\bphone is off\b|\bwho(?:'s|’s| is)? next\b/i.test(t)) return "calls";
    if (/\b(?:power|wi-?fi|internet|broadband|electricity|router|connection)\b/i.test(t)) return "power";
    if (/\bbatter(?:y|ies)\b/i.test(t)) return "battery";
    if (/\bdoors?\b/i.test(t)) return "door";
    if (/\b(?:sensor|readings?)\b[^?]*\b(?:offline|loses? (?:signal|connection))\b/i.test(t)) return "power";
    if (/\b(?:sensor|readings?)\b[^?]*\b(?:stops? sending|stops? working|stops? reporting|goes quiet)\b/i.test(t)) return "noreadings";
    if (/\bhow (?:soon|quick(?:ly)?|fast|long until|long before|long till)\b/i.test(t)) return "speed";
    if (/\bwho\b[^?]*\b(?:texted|alerted|notified|gets? (?:the )?(?:texts?|alerts?|alarms?))\b/i.test(t)) return "team";
    if (/\b(?:food|stock)\b/i.test(t)) return null;
    if (CALL_ASK.test(t) && !/\bon[\s-]*call\b/i.test(t)) return FAIL_ASK.test(t) ? "ifwarm" : "calls";
    if (UNIT_WORDS.test(t) && /\b(?:goes|went|go)\b(?! (?:to|up|in|into|on (?:the|my|our) (?:list|rota)))/i.test(t)) return "ifwarm";
    if (FAIL_ASK.test(t) || /\b(?:who|anyone|anybody|someone)\b[^?]*\b(?:finds? out|knows?|told|deals? with|gets? (?:it|told|the text|texted))\b/i.test(t)) return "ifwarm";
    return null;
  }
  // A reading said with its unit ("15 degrees", "-5", "38°F"), not a time.
  const SAID_DEGREES = /(?:^|\s)-\d|\d\s*(?:°|degrees?\b|deg\b|[cf]\b)/i;
  function gated(text, topic) {
    if (!topic) return topic;
    const t = String(text || "");
    const to = (id) => (id ? TOPICS.find((x) => x.id === id && (!x.only || x.only())) || null : null);
    if (!DATA_TOPICS.has(topic.id)) return topic;
    // A what-if: never today's data. "If the freezer reads 15, what
    // happens?" is the reading's, said with its figure.
    if (IF_ASK.test(t) && !(topic.id === "reading" && !TIME_OF_DAY.test(t) && !CALL_ASK.test(t))) return to(ifTopicFor(t));
    // A change asked for: the how-to answer. Who is on call keeps its own
    // answer, which says how to change the rotation when asked.
    if (CHANGE_ASK.test(t) && !(topic.id === "status" && /\b(?:see|show|check|view|look at)\b/i.test(t) && !/\b(?:change|set|swap|switch|edit|adjust|stop|turn)\b/i.test(t))) {
      const how = howToFor(t);
      return how === topic.id ? topic : to(how);
    }
    // A time of day is not a temperature, and there's no reading for it
    // here; who is on call says until when.
    if (TIME_OF_DAY.test(t) && topic.id !== "oncall" && !(topic.id === "reading" && SAID_DEGREES.test(t.replace(TIME_OF_DAY, " ")))) return null;
    // "Who closed it and why", "who did you notify, and when" (3.47.0):
    // one question with its last word, not two.
    // Nor a polite start: "sorry to bother you but is the walk-in ok".
    // 3.48.0: who closed it and what reason they gave is one story.
    if ((topic.id === "pastalert" || topic.id === "week") && closerAsked(t)) return topic;
    // 3.53.0: "sensors offline? batteries low?" and "when was the last
    // alert and how was it closed" are one answer each.
    if (topic.id === "online" && onlineBatteryAsked(t)) return topic;
    if (topic.id === "food" && liveUnitNamed(t)) return topic;
    if (topic.id === "pastalert" && PAST_ASK.test(t)) return topic;
    if (MULTI_ASK.test(t.replace(/\?\s*$/, "").replace(/,?\s+(?:and|or) (?:why|when|how|where|who|what time)\s*[?.!]*\s*$/i, "")
      .replace(/^\s*(?:(?:sorry|excuse me|hi|hey|hello|ok(?:ay)?|so|um+|quick question)(?: to (?:bother|trouble) you)?[,!.:]?\s+)+(?:but\s+)?/i, ""))) return null;
    return topic;
  }

  // A what-if about a unit failing, the calls, the power or a sensor:
  // its answer's id, or "" (never a price, the trial or a count).
  function whatIf(t) {
    const text = String(t || "");
    if (!IF_ASK.test(text)) return "";
    if (/\b(?:price|prices|cost|costs|pay|paid|charged?|trial|cancel\w*|plans?|sign(?:ing)? up|fees?|contract|refund|money|card|bill\w*|have \d|had \d|\d+ (?:fridges?|freezers?|units?|sensors?|locations?|sites?|restaurants?))\b/i.test(text)) return "";
    return ifTopicFor(text) || "";
  }
  const placeNamedNow = (t) => { const dd = own(); return Boolean(dd) && placesIn(String(t || ""), dd).length > 0; };
  // "Can my Harbourside manager see only her site?", "can the Old Mill
  // chef get only Old Mill alerts", "access to just Harbourside".
  function siteScopeAsked(t) {
    const text = String(t || "");
    if (!/\b(?:only|just|own)\b/i.test(text)) return false;
    if (!/\b(?:see|sees|view|access|get|gets|receive|alerts?|texts?|log ?in|sign ?in|dashboard|console)\b/i.test(text)) return false;
    return /\b(?:only|just|own)\b[^?]*\b(?:sites?|locations?|branch(?:es)?|stores?|restaurants?|kitchens?|venues?)\b/i.test(text)
      || /\b(?:only|just)\s+(?:(?:see|view|access|get|have)\s+)?(?:the\s+)?[A-Z][a-z]+/.test(text)
      || /\b(?:chef|manager|staff|cook|team|head|supervisor)\b[^?]*\b(?:(?:see|view|access)\w* (?:only|just)|(?:only|just) (?:see|view|access)\w*) (?:the )?[a-z]{3,}\b(?! (?:the )?(?:bills?|invoices?|temperatures?|readings?))/i.test(text) || (placeNamedNow(text) && /\b(?:only|just)\b/i.test(text) && /\b(?:managers?|chefs?|staff|team|people|person|her|his|their)\b/i.test(text));
  }
  // A past day's readings (3.44.0): the log, never the week's alerts.
  // 3.45.0: a weekday's own ("last tuesday's temperatures for the salad
  // fridge" got "No alert on Tuesday"), "last <weekday>", and earlier
  // today.
  const HISTORY_ASK = /\b(?:temp(?:erature)?s?|readings?|graphs?|charts?|data)\b[^?]*\b(?:yesterday|last (?:night|week|month)|this week|earlier|past (?:week|days?)|previous|history|this morning|this afternoon|today|(?:the |last |this )?weekend|(?:mon|tues|wednes|thurs|fri|satur|sun)day)\b|\b(?:yesterday|last week|last night|this week|this morning|this afternoon|today|(?:last )?(?:mon|tues|wednes|thurs|fri|satur|sun)day)(?:'|’)?s? (?:fridge |freezer |walk-?in |unit )?(?:temp(?:erature)?s?|readings?|logs?|graphs?|charts?)\b|\b(?:history|graph|chart) of (?:the |my |our )?(?:temp(?:erature)?s?|readings?|fridges?|freezers?|units?)\b|\breadings? history\b|\bpast readings?\b|\bold readings?\b/i;
  // 3.45.0. Security: a hack, a tamper, a fake reading, or the service
  // working the fridge ("can Kryozyn change my fridge settings"), never a
  // limit or a wait to change.
  function securityAsked(t) {
    const text = String(t || "");
    if (/\bhack\w*|\bcyber\w*|\btamper\w*|\bfake (?:the |my |our )?(?:readings?|temp\w*|records?|logs?|data)\b|\bencrypt\w*|\bsteal\w*\b[^?]*\bkeys?\b|\bkeys?\b[^?]*\bstolen\b/i.test(text)) return true;
    if (/^\s*(?:is|are) (?:it|this|kryozyn|the (?:app|system|service|console|sensor))(?: \w+)? (?:secure|safe from \w+)\s*[?.!]*\s*$|\bsecurity risk\b|\bhow (?:secure|safe) is (?:it|this|kryozyn|the (?:app|system|service|sensor))\b/i.test(text)) return true;
    if (/\b(?:limits?|thresholds?|wait|delay|alerts?|alarms?|numbers?|names?|plan|password)\b/i.test(text)) return false;
    return /\b(?:can|could|does|will|is able to) (?:kryozyn|you|your (?:system|app|service|software)|the (?:app|system|service)|this|it|anyone|someone|somebody)\b[^?]*\b(?:control|switch off|turn off|shut off|change|adjust|alter)\b[^?]*\b(?:my|the|our) (?:fridges?|freezers?|thermostats?|compressors?|controls?|controllers?|(?:fridge|freezer) settings)\b/i.test(text)
      || /\b(?:can|could) (?:kryozyn|you|anyone|someone|somebody|a stranger)\b[^?]*\b(?:switch|turn|shut) (?:my|the|our) (?:fridges?|freezers?|walk-?ins?|coolers?) off\b/i.test(text);
  }
  // Who an alert reached ("who has been told about this", "who got the
  // alert", "has anyone been texted about the bakery fridge"): the past,
  // never who would get one (that is "Who gets the texts?").
  // 3.46.0: "which of my staff got notified about the bakery problem" (it
  // got the pitch for bakeries), "did Priya get the text", "who received
  // the bakery alert", "were my staff told", "how many people were texted".
  const TOLD_WORDS = "(?:told|notified|alerted|texted|informed|contacted|messaged|warned)";
  const NOTE_WORDS = "(?:texts?|texted|alerts?|alerted|alarms?|messages?|notifications?|notified|sms)";
  const WHO_TOLD_MORE = new RegExp([
    `\\b(?:which|what)(?: ones?)?(?: of)? (?:my |our |the )?(?:[\\w-]+ )?(?:staff|people|team|employees?|members? of (?:my |our |the )?(?:staff|team|crew)|team members?|crew|workers?|numbers?|phones?|chefs?|managers?|persons?)\\b[^?]*\\b(?:got|were|was|have been|has been|had|received|saw)\\b[^?]*\\b(?:${TOLD_WORDS}|${NOTE_WORDS})\\b`,
    `\\bdid (?!you\\b|it\\b|that\\b|this\\b)[a-z'’]+(?: [a-z'’]+){0,3} (?:get|receive|see|got)\\b(?: (?:the|a|an|that|this|my|our|any|his|her|their))?(?: [\\w-]+){0,3}? ?${NOTE_WORDS}\\b`,
    `\\bdid (?:the|that|this|my|our) (?:[\\w-]+ ){0,3}?(?:text|alert|alarm|message)s? (?:reach|get to|go to|go out to)\\b`,
    `\\bwho did (?:the|that|this|my|our) (?:[\\w-]+ ){0,3}?(?:alert|alarm|text)s? (?:text|go to|reach|notify|alert|wake|call)\\b`,
    `\\bwho (?:got|received|has had|has got|saw|was sent) (?:the |this |that |an |my |our )?(?:[\\w-]+ ){0,3}?(?:alert|text|alarm|message|notification)s?\\b`,
    `\\bwho got ${TOLD_WORDS}\\b`, `\\bwho got it\\b`, `\\bwho knew\\b`,
    // 3.47.0: "who did you notify about the bakery fridge", "did you
    // tell anyone about the bakery fridge".
    `\\bdid (?:you|kryozyn|it|the app|the system) (?:tell|text|notify|alert|message|contact|ping|warn|call) (?:anyone|anybody|someone|somebody|people|everyone|the team|my staff|my team)\\b`,
    `\\bwho(?: exactly)? (?:did|have|has) (?:you|you guys|kryozyn|it|they|the system|the app)(?: (?:just|already|actually))? (?:notif(?:y|ied)|alert(?:ed)?|tell|told|text(?:ed)?|message[ds]?|ping(?:ed)?|contact(?:ed)?|inform(?:ed)?|warn(?:ed)?|call(?:ed)?|phone[ds]?|send (?:it|the (?:[\\w-]+ ){0,3}?(?:alert|text|message)s?) to|sen[dt] (?:it|the (?:[\\w-]+ ){0,3}?(?:alert|text|message)s?) to)\\b`,
    `\\b(?:did|has|have|was|were) (?:anyone|anybody|someone|somebody) else (?:get |been |got )?${TOLD_WORDS}\\b`,
    `\\b(?:was|were) (?:i|we) (?:ever )?${TOLD_WORDS}\\b`,
    `\\b(?:was|were|have|has) (?:any of )?(?:my |our |the |any )?(?:[\\w-]+ ){0,2}?(?:staff|people|team|employees?|crew|chefs?|managers?|workers?)(?: (?:been|all))? ${TOLD_WORDS}\\b`,
    `\\bhow many (?:people|staff|numbers|phones|persons|of (?:my|our|the) [\\w-]+)\\b[^?]*\\b(?:${TOLD_WORDS}|got (?:the |a |an )?(?:[\\w-]+ ){0,2}?(?:texts?|alerts?|alarms?|messages?))`,
  ].join("|"), "i");
  function whoToldAsked(t) {
    const text = String(t || "");
    if (/\b(?:wi-?fi|password|price|prices|plan|bill|invoice|change|news|update)\b/i.test(text)) return false;
    // A day asked about (3.46.0: "was anyone notified today") is that day's
    // alerts, said by whoToldAnswer; a week or a month is the history's.
    if (/\b(?:last|this|past) (?:week|month)\b|\b(?:7|seven|30|thirty) days\b|\bhow many (?:alerts|alarms|times)\b/i.test(text)) return false;
    // Another day ("was anybody texted on saturday") is the history's.
    if (PAST_STRONG.test(text.replace(/\bthis morning\b|\bearlier today\b/gi, " "))) return false;
    // "Why didn't I get a text?" is the delivery's.
    if (/\bwhy\b|\b(?:didn'?t|did not|not|never|nobody|no one)\b/i.test(text)) return false;
    // "Did we get an alert last night?", "did the bakery get an alert
    // today" ask whether there was one.
    if (/\bdid (?:the|my|our)\b[^?]*\bget (?:an?|any) (?:[\w-]+ )?(?:alerts?|alarms?)\b/i.test(text)) return false;
    if (/\bdid (?:we|i|us) (?:get|have|receive) (?:an?|any|the)? ?(?:[\w-]+ )?(?:alerts?|alarms?)\b/i.test(text)) return false;
    if (WHO_TOLD_MORE.test(text)) return true;
    return /\bwho(?:'s|’s| has| have| was| were)? (?:been )?(?:told|notified|alerted|texted|informed|contacted)\b(?! (?:if|when|whenever))|\bwho (?:got|received|has had|has got) (?:the |this |that |an |my )?(?:alert|text|alarm|message|notification)s?\b|\bwho knows about\b|\bwho (?:has|have|was|were) (?:the |this |that |my |our )?(?:[\w-]+ ){0,3}?(?:alert|text|alarm)s? (?:gone|been sent|sent|been) to\b|\bwho did (?:the |this |that |my |our )?(?:[\w-]+ ){0,3}?(?:alert|text|alarm)s? go to\b|\b(?:has|have|was|were) (?:anyone|anybody|someone|somebody|the team|everyone|(?!(?:we|you|they|i|it|us|he|she|there)\b)[A-Za-z]+) (?:been )?(?:told|texted|notified|alerted|informed)\b|\bdid (?:the|my|our|that|this) (?:text|alert)s? (?:reach|get to|go to) (?:anyone|anybody|someone|people|everyone)\b/i.test(text);
  }
  // A door opened ("will the alarm go off every time a cook opens the
  // door", "does it alert when someone opens the fridge"), not a door to
  // fix or a unit being cleaned.
  function doorAsked(t) {
    const text = String(t || "");
    if (/\bdefrost\w*|\bdeep[\s-]?clean\w*|\brepair\w*|\bmaintenance\b|\bwon'?t (?:close|shut|seal)\b/i.test(text)) return false;
    const opened = /\bdoors?\b[^?]*\b(?:opens?|opened|opening|ajar|propped|left open)\b|\b(?:opens?|opened|opening|propp\w*)\b[^?]*\bdoors?\b|\b(?:opens?|opened|opening)\s+(?:the\s+|a\s+|my\s+|our\s+)?(?:fridges?|freezers?|walk-?ins?|coolers?|units?|chillers?|displays?)\b|\b(?:keep|keeps) opening\b/i.test(text);
    const alert = /\balert\w*|\balarm\w*|\btext\w*|\bgo(?:es)? off\b|\bset (?:it )?off\b|\bping\w*|\bwake\b|\bnotif\w*|\btrigger\w*|\bevery time\b|\bconstantly\b|\ball day\b|\bwhenever\b|\bfalse\b|\bwhat happens\b|\bkeep(?:s)? opening\b/i.test(text);
    return opened && alert;
  }
  // What a unit should be set to ("what should the walk-in be set to",
  // "what do you set fridges to by default"): the limits it starts on.
  function setToAsked(t) {
    const text = String(t || "");
    if (/\b(?:chicken|meat|fish|milk|eggs?|food|cook\w*|reheat\w*|change|raise|lower|increase|decrease|bump|wait|delay|how long)\b/i.test(text)) return false;
    const unit = /\b(?:fridges?|freezers?|walk-?ins?|coolers?|reach-?ins?|displays?|chillers?|refrigerators?|units?)\b/i.test(text) || namedNow(text);
    const asks = /\bset (?:to|at|on)\b|\bset (?:the |my |our |a |an )?[\w -]{0,30}? (?:to|at)\b|\bsettings?\b|\bthermostat\b|\b(?:right|correct|best|recommended|ideal|normal|usual|default) (?:setting|temp\w*)\b|\bsetting for\b|\bby default\b|\bdefault (?:limit|temp\w*|setting)s?\b|\brecommend\w*\b[^?]*\b(?:temp\w*|setting)\b|\b(?:temp\w*|setting)\b[^?]*\brecommend\w*|\b(?:run|sit) at\b|\bstarts? (?:with|on|at)\b/i.test(text);
    const intent = /\bshould\b|\brecommend\w*|\bdefault\b|\bideal\b|\bright\b|\bcorrect\b|\bbest\b|\bwhat (?:do|does|would|will) (?:you|it|kryozyn|a new)\b|\bnew (?:fridge|freezer|unit)s?\b/i.test(text);
    return unit && asks && intent;
  }
  // One unit's reading now, asked by its name ("what temp is the dessert
  // display at", "how cold is the ice-cream freezer"), signed in: the
  // status answer, for that unit. A name nobody here has is said so; with
  // no unit named, no answer from the data.
  function unitReadingAsked(t) {
    const text = String(t || "");
    if (!/\btemp(?:erature)?s?\b|\breadings?\b|\bhow (?:cold|warm|hot) is\b|\bwhat(?:'|’)?s\b[^?]*\b(?:at|reading|now)\b|\bwhats\b[^?]*\b(?:at|reading|now)\b|\bwhat is\b[^?]*\b(?:at|reading|now)\b/i.test(text)) return false;
    if (/\b(?:should|must|ought|supposed|ideal|recommend\w*|right|correct|safe|proper|best|normal|usual|typical|set|setting|limits?|thresholds?|default|alarm\w*|alert\w*|was|were|yesterday|last|ago|history|log|graph|chart|average|highest|lowest|warmest|coldest|hottest|peak|max(?:imum)?|min(?:imum)?|outside|food|stock|celsius|fahrenheit|change|why|no|not|nothing|missing|blank|empty|new|how long|how often|how many|keep|kept|stay|stays|store|stored|delete|today|tonight|morning|afternoon|evening|night|week|weekend|month|(?:mon|tues|wednes|thurs|fri|satur|sun)day(?:'|’)?s?)\b|°/i.test(text)) return false;
    // Signed out (3.45.0): a unit's reading is the status answer's "Sign
    // in to see your fridges", never how alerts work.
    if (!ownPage || !signedIn()) return UNIT_WORDS.test(text);
    const dd = own();
    if (!dd) return false;
    const scope = scopeOf(text, dd);
    return Boolean(scope.units.length || ((scope.unknown || scope.ambiguous.length) && UNIT_WORDS.test(text)));
  }
  // ---------------------------------------------------------------- 3.46.0, for the phrases
  //
  // One alert that is over, asked about by its unit or as "the last alert"
  // (how long it took to answer, whose fault, why, how it closed): that
  // alert's own story. A day, a week or "any alerts" is the list (week).
  // 3.48.0: who closed an alert and why ("who closed it and why", "who
  // shut the bakery alert and what reason did they give") is that
  // alert's story, the latest closed one when none is named; and a unit or
  // a place with its last problem ("when did the Old Mill freezer last
  // have a problem") is the story of its latest alert.
  const CLOSER_ASK = /\bwho (?:closed|shut|resolved|ended|cleared|dismissed|stopped|signed off|marked|finished|sorted)\b|\bwho dealt with\b[^?]*\b(?:clos\w*|why|reason)\b|\bwhy (?:was|did|were|has|had|is)\b[^?]*\b(?:clos(?:e|ed)|shut|resolv(?:e|ed)|ended|cleared|dismiss(?:ed)?)\b|\b(?:reason|note|comment|explanation)s?\b[^?]*\b(?:clos\w*|shut(?:ting)?|resolv\w*|end(?:ed|ing)|clear(?:ed|ing))\b|\bclos(?:ed|ing|e)\b[^?]*\b(?:reason|note|comment|why)\b|\bclose note\b|\bwhat did \w+ (?:say|write|put|give)\b[^?]*\b(?:clos\w*|shut\w*|resolv\w*)/i;
  function closerAsked(t) {
    const text = String(t || "");
    if (!CLOSER_ASK.test(text)) return false;
    if (/\b(?:how (?:do|can|should) (?:i|we)|can (?:i|we|\w+) (?:close|shut)|by hand|anyway|mean|means)\b/i.test(text)) return false;
    return /\b(?:alerts?|alarms?|it|that|this|problem|incident|one)\b/i.test(text) || namedNow(text);
  }
  const LAST_PROBLEM = /\b(?:when|last time)\b[^?]*\blast\b[^?]*\b(?:problems?|issues?|alerts?|alarms?|trouble|go(?:ne)? off|went off|faults?|warm|out of range|incidents?)\b|\blast (?:problem|issue|alert|alarm|incident|fault|time)\b[^?]*\b(?:with|on|at|for|had|did|was)\b|\bwhen (?:did|was|were)\b[^?]*\b(?:last|previous|most recent)\b|\b(?:had|have|has had) (?:any )?(?:problems?|issues?|alerts?|alarms?|trouble)\b[^?]*\b(?:before|previously|in the past|lately|recently)\b|\b(?:\w+(?:'|’)s )?last (?:alert|alarm|problem|issue)\b|\blast time\b[^?]*\b(?:went off|go(?:es)? off|alarm\w*|alert\w*|beep\w*|problems?|issues?|warm\w*|fail\w*|broke)\b/i;
  function lastProblemAsked(t) {
    const text = String(t || "");
    if (!LAST_PROBLEM.test(text)) return false;
    if (/\bhow many\b|\b(?:this|last|past) (?:week|month)\b|\bbill|\binvoice|\bpay|\btrial\b|\breading\b|\btemp\w*/i.test(text)) return false;
    return namedNow(text) || placeNamedNow(text);
  }
  function pastOneAsked(t) {
    const text = String(t || "");
    const whoDid = namedNow(text) && /\bwho (?:answered|acknowledged|responded to|took|dealt with|closed)\b|\bhow (?:was|did)\b[^?]*\b(?:clos|handl|answer|respon|deal|sort)\w*/i.test(text);
    if (!pastAsked(text) && !PAST_ONE.test(text) && !whoDid) return false;
    if (/\bhow many\b|\bany\b|\b(?:alerts|alarms|problems|issues|incidents)\b|\b(?:this|last|past) (?:week|month)\b|\btoday\b|\bthis (?:morning|afternoon|evening)\b|\bearlier today\b|\byesterday\b|\blast night\b|\bovernight\b|\bweekend\b|\b(?:7|seven|30|thirty) days\b|\baverage\b|\btypical(?:ly)?\b|\busually\b/i.test(text)) return false;
    if (new RegExp(`\\b${DAY_NAME}(?:'|’)?s?\\b`, "i").test(text)) return false;
    if (/\b(?:pay|paid|bill|invoice|price|cost|trial|plan|password|sign(?:ed)? up|sensor key|wi-?fi|power)\b/i.test(text)) return false;
    const target = namedNow(text) || /\b(?:the|that|this|our|my) (?:last |latest |previous |most recent )?(?:alert|alarm|problem|incident)\b|\blast (?:alert|alarm)\b/i.test(text);
    const one = PAST_ONE.test(text) || /\bwho (?:closed|shut|resolved|answered)\b|\bhow (?:was|did)\b[^?]*\b(?:clos|handl|answer|respon|deal|sort)\w*|\b(?:handled|dealt with|sorted|answered|closed|happen(?:ed)?|went wrong|come back)\b/i.test(text);
    return Boolean(target && one);
  }
  // An owner asking about their own units, alerts or people (3.46.0):
  // "which of my staff got notified about the bakery problem" got the
  // pitch for bakeries. Never the trade's answer when signed in.
  function ownAsked(t) {
    if (!(ownPage && signedIn())) return false;
    const text = String(t || "");
    return /\b(?:my|our)\b[^?]*\b(?:staff|people|team|crew|employees?|alerts?|alarms?|fridges?|freezers?|units?|sensors?|problems?|issues?|readings?)\b|\b(?:alerts?|alarms?|problems?|issues?|notified|texted|told|alerted|warm\w*|too cold|temp(?:erature)?s?|readings?|fault|respon\w*|reacted|answered|closed|today|this (?:morning|afternoon|evening)|earlier|yesterday|last (?:night|week))\b/i.test(text)
      || (/\b(?:my|our) (?:bakery|bar|deli|caf[eé]|kitchen|shop|restaurant|pub|diner)(?![a-z])/i.test(text) && !/\bfor (?:my|our) (?:small |little )?(?:bakery|bar|deli|caf[eé]|kitchen|shop|restaurant|pub|diner)(?![a-z])/i.test(text))
      || (namedNow(text) && /\bthe (?:bakery|bar|deli|caf[eé]|pastry|kitchen)\b/i.test(text));
  }
  // A food named ("is the custard safe", "can we still serve the cream
  // cakes from the bakery fridge"): the food answer, which says Kryozyn
  // can't judge food. Never a cooking or holding temperature.
  const FOOD_NOUN = /\b(?:custards?|cream(?: cakes?)?|cakes?|cheesecakes?|milk|dairy|cheeses?|butter|yogh?urts?|chicken|meat|beef|pork|lamb|fish|seafood|prawns?|shrimp|salmon|sandwich(?:es)?|salads?|eggs?|ice[\s-]?cream|desserts?|pastr(?:y|ies)|tarts?|pies|ham|sauces?|soups?|leftovers|produce|veg(?:etables?)?|fruit|berries)\b/i;
  // The food named, if any: never a unit's own name ("the pastry fridge",
  // "Prep fridge, pastry", "the dairy cooler").
  function foodNamed(t) {
    const text = String(t || "").replace(new RegExp(`${FOOD_NOUN.source}[\\s,-]+(?:${UNIT_NOUNS}|walk-?ins?|units?|case|cases)\\b`, "gi"), " ");
    const m = FOOD_NOUN.exec(text);
    if (!m) return null;
    const dd = own();
    const names = dd && Array.isArray(dd.sensors) ? dd.sensors.map((u) => wordsIn(u.location_name || "")).flat() : [];
    // A unit's word ("dairy", "ice cream") is the food when the question
    // says where it is kept ("the dairy from the bakery fridge").
    const unitWord = wordsIn(m[0]).every((w) => names.includes(w));
    return unitWord && !/\b(?:from|in|out of|inside|after)\b/i.test(text) ? null : m[0];
  }
  function foodNamedAsked(t) {
    const text = String(t || "");
    if (!foodNamed(text)) return false;
    // "We sell ice cream from a cart" says what the business is.
    if (/\b(?:we|i) (?:sell|make|serve|bake|do|run|have|own)\b/i.test(text)) return false;
    if (/\btemp(?:erature)?s?\b|\bdegrees\b|\bhow (?:hot|cold|warm)\b|\brecipes?\b|\bcook(?:ed|ing)?\b|\breheat\w*|\bheld at\b|\bfreez(?:e|ing) (?:it|them)\b|\bprice\b|\bcost\b/i.test(text)) return false;
    return /\b(?:safe|ok|okay|good|fine|alright|all right|still|bin|throw|toss|chuck|discard|serve|use|sell|eat|keep|spoil\w*|gone off|go(?:ne)? bad)\b/i.test(text);
  }
  // A unit set to a figure ("set the walk-in to 38"): its limit, and that
  // the thermostat is the unit's own.
  function setFigureAsked(t) {
    const text = String(t || "");
    if (/\bset[\s-]?up\b|\bquiet\b|\bnight\b|\bwait\b|\bminutes?\b|\bmins?\b|\bhours?\b/i.test(text)) return false;
    const m = /\b(?:set|put|turn|change|make|bring|keep)\b(?: (?:the|my|our))?(?: [\w,'’-]+){0,5}?(?: (?:to|at|down to|up to|on))? -?\d{1,3}(?:\.\d)?(?:\s*(?:°\s*[cf]?|degrees?(?: [cf])?|f|c))?(?:[,\s]+(?:please|pls|thanks(?: so much| a lot)?|thank you(?: so much)?|cheers|ta))*\s*[?.!]*\s*$/i.exec(text);
    return Boolean(m) && (UNIT_WORDS.test(text) || namedNow(text) || /\bwalk-?ins?\b/i.test(text));
  }
  // The sensors used out of the plan, and the location with the most
  // alerts (3.46.0).
  // 3.48.0: the sensors paid for ("how many sensors am I paying for", "how
  // many units are on my bill", "billable").
  const PAID_FOR = /\bhow many (?:of (?:my|our) )?(?:sensors?|units?|fridges?(?: and freezers?)?|freezers?|devices?)\b[^?]*\b(?:paying for|pay for|paid for|being (?:charged|billed) for|charged for|billed for|on (?:my|our|the) (?:bill|invoice|plan)|billable|count(?:ed)? (?:on|towards?))\b|\bbillable (?:sensors?|units?)\b|\b(?:sensors?|units?) (?:am i|are we) (?:paying|billed|charged)\b/i;
  function usageAsked(t) {
    const text = String(t || "");
    if (PAID_FOR.test(text)) return true;
    if (/\b(?:cheapest|starter|growth|enterprise|cost|price|how much|pay)\b/i.test(text) && !/\bmy\b|\bour\b|\bam i\b|\bare we\b/i.test(text)) return false;
    return /\bhow many (?:sensors?|units?|fridges? and freezers?|devices?)\b[^?]*\b(?:am i|are we|have i|have we)\b[^?]*\b(?:using|used|got)\b|\bhow many (?:sensors?|units?) (?:have i|have we|am i|are we|do i) (?:used|using|got left)\b|\b(?:sensors?|units?) (?:used|in use|left)\b(?! for)|\b(?:near|close to|reached|hit|at|over) (?:my|our|the) (?:sensor|unit|plan)(?:(?:'|’)s)? (?:limit|cap|allowance|maximum|max)\b|\b(?:sensor|unit) (?:limit|allowance|cap|count|quota)\b|\bhow many (?:more )?(?:sensors?|units?|fridges?)\b[^?]*\b(?:can (?:i|we) still (?:add|have)|left|remaining|does my plan|on my plan|in my plan)\b|\bhow many more (?:sensors?|units?|fridges?)\b[^?]*\bcan (?:i|we) (?:add|have)\b|\bout of (?:my|our) (?:plan|allowance|limit)\b/i.test(text);
  }
  const WORST_SITE = /\b(?:which|what) (?:one )?(?:of (?:all )?(?:my|our|the|these) (?:(?:\d|two|three|four|five|six|several|many|different) )?)?(?:sites?|locations?|restaurants?|kitchens?|stores?|branch(?:es)?|places?|venues?|shops?)\b[^?]*\b(?:most|more|worst|least reliable|trouble\w*|grief|problem child|worry about|keeps? (?:having|getting|alarming|alerting))\b|\b(?:of|across|out of|from) (?:all )?(?:my|our|the) (?:(?:\d|two|three|four|five|six|several|many|different) )?(?:sites?|locations?|restaurants?|kitchens?|places?|branch(?:es)?|stores?)\b[^?]*\bwhich\b[^?]*\b(?:most|worst|problems?|issues?|trouble\w*|alerts?|alarms?)\b|\b(?:my|our) (?:(?:\d|two|three|four|five|six) )?(?:sites?|locations?|restaurants?|kitchens?|places?)\b[^?]*\bwhich (?:one )?(?:is|has|had)\b[^?]*\b(?:worst|most)\b|\bwhere do (?:we|i) (?:get|have|see) (?:the )?most\b|\bbetween\b[^?]*\bwhich\b[^?]*\b(?:most|worst)\b|\brank (?:our|my|the) (?:sites?|locations?|restaurants?|kitchens?|branch(?:es)?)\b|\bmost (?:problematic|troublesome|unreliable) (?:site|location|restaurant|kitchen|branch|place)\b|\bworst (?:site|location|restaurant|kitchen|store|branch|venue)\b|\bmost (?:alerts|alarms|problems|issues)\b[^?]*\b(?:by|per|at which|which) (?:site|location|restaurant|kitchen)\b|\bwhere do (?:most|the most)\b[^?]*\b(?:alerts|alarms|problems|issues)\b|\b(?:site|location)s? (?:alarms?|alerts?) the most\b|\b(?:alerts|alarms|problems) (?:by|per) (?:site|location)\b/i;
  // 3.47.0, for the phrases.
  const ALERT_TEXT_ASK = /\bwhat words\b[^?]*\b(?:texts?|messages?|sms)\b|\bhow long is (?:the|an|each) (?:alert )?(?:texts?|messages?|sms)\b|\b(?:what|how)\b[^?]*\b(?:does|do|will|would|is|are)\b[^?]*\b(?:the |an |a |your |my |these |those )?(?:alert )?(?:texts?|sms|messages?|alerts?)\b[^?]*\b(?:say|says|look(?:s)? like|read|reads|contain|written)\b|\bwhat(?:'|’)?s (?:written )?in (?:the |an |your )?(?:alert )?(?:texts?|sms|messages?)\b|\bwhat(?:'|’)?s written in the (?:alert )?(?:texts?|sms|messages?)\b|\b(?:an? )?(?:example|sample) (?:of (?:an?|the) )?(?:alert )?(?:texts?|sms|messages?)\b|\bsee what (?:the|an) (?:alert )?(?:texts?|messages?|sms) (?:says|looks like)\b|\bwhat (?:the|an) (?:alert )?(?:texts?|sms|messages?) (?:says|looks like)\b/i;
  const TEXT_CAP_PLAIN = /\bmost (?:texts?|messages?|sms)\b|\b(?:limits?|limited|caps?|capped|max(?:imum)?|ceilings?|allowance|quota)\b[^?]*\b(?:texts?|sms|messages?|texting)\b|\b(?:texts?|sms|messages?|texting)\b[^?]*\b(?:limits?|limited|caps?|capped|max(?:imum)?|ceilings?|allowance|quota)\b/i;
  const TEXT_CAP_ASK = /\b(?:limit|cap|maximum|max|ceiling)\b[^?]*\balerts?\b[^?]*\b(?:a day|per day|daily|a month|per month)\b|\b(?:alerts?|texts?|messages?) (?:a|per) day\b[^?]*\b(?:limit|cap|max\w*)\b|\b(?:limit|cap|maximum|max|ceiling)\b[^?]*\b(?:texts?|sms|messages?|alert texts?)\b|\b(?:limit|cap)s? (?:to|on) how many\b|\bhow many (?:alert )?(?:texts?|sms|messages?)\b[^?]*\b(?:can|will|do|does|would|a day|per day|daily|send|get|go out|for one|for an?|for each|per)\b|\btoo many (?:texts?|messages?)\b|\bkeep (?:on )?texting\b|\btext(?:ing)? (?:me |us )?every (?:minute|few minutes)\b|\bspam\w* (?:me|us)\b|\b(?:cap|limit) the number of\b|\bdaily (?:limit|cap) on (?:texts?|sms)\b/i;
  const KEEP_ASK = /\b(?:hold|hang) (?:on ?to|onto) (?:old |past |the |my |our |all )?(?:readings?|records?|data|logs?|history|temp(?:erature)?s?)\b|\b(?:data|readings?|records?|history|logs?)\b[^?]*\b(?:ever )?(?:deleted|erased|wiped|purged)\b|\bhow long\b[^?]*\b(?:keep|kept|store|stored|retain\w*|hang (?:on )?(?:to|onto)|hold (?:on )?(?:to|onto)|save|saved)\b[^?]*\b(?:records?|readings?|data|logs?|history|alerts?|temp(?:erature)?s?|information|info|everything)\b(?![^?]*\b(?:food|stock|chicken|milk|meat|fish|door)\b)|\bhow long\b[^?]*\b(?:records?|readings?|data|logs?|history|temp(?:erature)? (?:data|records?|logs?))\b[^?]*\b(?:kept|stored|saved|retained|held)\b|\bhow far back\b[^?]*\b(?:records?|readings?|data|logs?|history|go)\b|\bhow many (?:years|months)\b[^?]*\b(?:keep|kept|store|data|records?|readings?)\b|\b(?:records?|readings?|data) forever\b|\bkeep (?:my|our|the) (?:records?|data|readings?) (?:forever|for ever)\b|\bdelete (?:the|my|our) (?:readings?|records?|data) after\b|\bfor how long\b[^?]*\b(?:store|keep|save)\b/i;
  const FOOD_FATE = /\bwhat (?:did|have) (?:we|you|they|i|[a-z]+) (?:end up )?(?:do(?:ing)?|done|did) with\b|\bwhat happened (?:to|with) the (?:food|stock|custard|cream|cakes?|meat|milk|pastr\w*|tarts?)\b|\bwhat (?:did|have) (?:we|i|they) (?:lose|lost|throw\w*|bin\w*|waste\w*)\b|\bhow much did (?:we|i|they) (?:lose|throw\w*|waste)\b|\bwhat food did (?:we|i|they) (?:lose|throw\w*|bin)\b|\bdid (?:we|they) (?:keep or (?:bin|throw)|bin or keep|keep|bin|throw (?:out|away))\b[^?]*\bfood\b|\bwhat was (?:lost|thrown (?:out|away)|binned)\b|\bwas (?:anything|any (?:food|stock)|the (?:food|stock)|food|stock) (?:thrown|binned|tossed|lost|wasted|kept)\b|\bwhat (?:got|was|were) (?:binned|thrown|tossed|lost|wasted)\b/i;
  const KEEPS_GOING = /\bwhy (?:does|do|is|are|has|have|did) (?:the|my|our|this|that) [\w ,'’-]{0,40}?\b(?:keeps?|keep on|always|so often|again|every (?:day|night|week))\b/i;
  const MOBILE_SHOP = /\b(?:food|coffee|ice[\s-]?cream|taco|burger|pizza|street food|mobile food) (?:trucks?|vans?|trailers?|carts?|stalls?)\b|\bfood ?trucks?\b/i;
  // Proof of monitoring (3.48.0): prove, proof or evidence that the units
  // are watched (24/7, around the clock, all the time, monitored), or the
  // report by its name; never a loss to claim for.
  const ROUND_CLOCK = /\b24\s*\/\s*7\b|\b24-7\b|\b24 ?x ?7\b|\b24 hours a day\b|\b(?:a)?round the clock\b|\ball the time\b|\bconstantly\b|\bcontinuous\w*|\bday and night\b|\bnonstop\b|\bnon-stop\b|\bmonitor(?:s|ed|ing)?\b|\bwatched\b|\bunder watch\b/i;
  function proofAsked(t) {
    const text = String(t || "");
    // 3.50.0: "the proof for my insurer for last month", "my insurer wants
    // proof for September": a month's proof of monitoring.
    if (/\b(?:proof|report|evidence|record)\b/i.test(text) && /\binsur\w*|\bbrokers?\b|\bunderwrit\w*/i.test(text)
      && monthIn(text.toLowerCase(), new Date()) && !/\b(?:claim|lost|loss|spoil\w*|thrown|threw|binned|damaged?|ruined|wasted)\b/i.test(text)) return true;
    if (/\bproof[\s-]of[\s-]monitoring\b|\bmonitoring (?:proof|report|certificate)\b|\bproof reports?\b/i.test(text)) return true;
    if (!/\bprov(?:e|es|ed|ing|en)\b|\bproof\b|\bevidence\b|\bdemonstrat\w*|\bshow(?:s|ing|ed)?\b|\bconvince\b|\bsee that\b|\bwants? to see\b|\bconfirm\w*|\bverif\w*/i.test(text)) return false;
    if (!ROUND_CLOCK.test(text)) return false;
    if (/\b(?:claim|lost|loss|spoil\w*|thrown|threw|binned|damaged?|ruined|wasted)\b/i.test(text)) return false;
    return /\bprov|\bproof\b|\binsur\w*|\bbrokers?\b|\bunderwrit\w*|\binsurers?\b/i.test(text);
  }
  function pastReadingAsked(t) {
    const text = String(t || "");
    if (!(pastPeriod(text) || PAST_READING.test(text)) || !PAST_READING_WORDS.test(text)) return false;
    if (/\b(?:this|last|past) week\b/i.test(text) && !/\b(?:temps|temperatures|readings)\b/i.test(text)) return false;
    if (KEEP_ASK.test(text) || READING_RE.test(text) || READING_FOR.test(text) || /\bcaus\w*|\bwhy\b|\breason\b|\bfault\b|\bhow many\b/i.test(text)) return false;
    if (!(UNIT_WORDS.test(text) || namedNow(text) || /\b(?:temp(?:erature)?s?|readings?|degrees|warmest|coldest|hottest|highest|lowest)\b/i.test(text))) return false;
    if (/\balert\w*|\balarm\w*|\btexts?\b|\btexted\b|\bnotif\w*|\bwho\b|\bfood\b|\bstock\b|\bgo(?:es)? off\b|\bwent off\b|\bbeep\w*|\bproblems?\b|\bissues?\b|\bwrong\b|\bhappen\w*|\bshould\b|\bideal\b|\blimits?\b|\bstop\b|\bquiet\b|\bcall\w*|\bsafe\b|\bok\b|\bokay\b|\bfine\b|\bhealth\b|\binspect\w*|\blogs?\b|\brecords?\b|\bprint\w*|\bdownload\w*|\breports?\b|\bdepartment\b|\bexport\w*|\bpdf\b/i.test(text)) return false;
    return !IF_ASK.test(text);
  }
  // ---------------------------------------------------------------- round 30 (3.53.0): robust to wording
  //
  // Four rounds of reviewers each found new wordings that broke: "ades nr
  // pls", "quiet hrs?", "frezer harbersid", "and 5 more at Harbourside",
  // "does it phone me or just text", "café with 3 fridges and a freezer".
  // Each was patched where it broke. This round puts general steps in
  // front of every answer instead:
  //   - normalise: abbreviations and slang made plain ("nr" is number,
  //     "hrs" hours, "u" you, "temp" temperature), and a greeting in
  //     another language made "hello", before anything is matched;
  //   - unitTotal: every fridge, freezer, cooler, cellar, walk-in or
  //     display case counted, "a" and "an" as one, before a plan or price;
  //   - eitherOr: "X or Y?" is never answered Yes or No;
  //   - a short follow-up ("and 5 more at Old Mill", "what about yearly",
  //     "what did she do") read with the last what-if, unit or person;
  //   - one answer for a number abroad, by country name or dial code.
  const SLANG = [
    [/\b(?:pls|plz|plez|pleez|pleas)\b/gi, "please"],
    [/\b(?:thx|thnx|thanx|tnx)\b/gi, "thanks"],
    [/\bppl\b/gi, "people"],
    [/\br(?= (?:u|you)\b)/gi, "are"],
    [/\bu\b(?!\.\w)/gi, "you"],
    [/\bur\b/gi, "your"],
    [/\bno\.? of\b/gi, "number of"],
    [/(\b[a-z]+(?:'|’)s|\b(?:phone|mobile|cell|contact|his|her|their|my|your|the))\s+no\.?(?=\s*(?:$|[?!,.]|\b(?:please|thanks|for|of|is)\b))/gi, "$1 number"],
    [/\b(?:nr|nmbr|numb|num)\b\.?/gi, "number"],
    [/\bhrs\b/gi, "hours"], [/\bhr\b/gi, "hour"],
    [/\bmin\b(?= (?:contract|term|order|spend|commitment|period|price)\b)/gi, "minimum"],
    [/\bmins\b/gi, "minutes"], [/\bmin\b/gi, "minute"],
    [/\bsecs\b/gi, "seconds"], [/\bsec\b/gi, "second"],
    [/\bmsgs\b/gi, "messages"], [/\bmsg\b/gi, "message"],
    [/\btxts\b/gi, "texts"], [/\btxt\b/gi, "text"],
    [/\b(?:temps|tmps)\b/gi, "temperatures"], [/\b(?:temp|tmp)\b/gi, "temperature"],
    [/\binfo\b/gi, "information"],
    [/\b(?:acct|acc)\b/gi, "account"],
    [/\bwks\b/gi, "weeks"], [/\bwk\b/gi, "week"],
    [/\b(?:tmrw|tmr|tmrow|tomoz|2moro|2morrow)\b/gi, "tomorrow"],
    [/\byrs\b/gi, "years"], [/\byr\b/gi, "year"], [/\b(?:a|the) (?:whole|full|entire|complete) year\b/gi, "a year"], [/\b(?:mth|mnth)\b/gi, "month"], [/\b(?:mths|mnths)\b/gi, "months"],
    [/\b(?:wat|wot|wht)\b/gi, "what"], [/\b(?:wats|whats|wots)\b/gi, "what's"],
    [/\bwheres\b/gi, "where's"], [/\bwhos\b/gi, "who's"], [/\bhows\b/gi, "how's"],
    [/\bim\b/gi, "I'm"], [/\bive\b/gi, "I've"], [/\bdont\b/gi, "don't"], [/\bcant\b/gi, "can't"], [/\bwont\b/gi, "won't"],
    [/\bdoesnt\b/gi, "doesn't"], [/\bisnt\b/gi, "isn't"], [/\bdidnt\b/gi, "didn't"], [/\bthats\b/gi, "that's"],
    [/\brn\b/gi, "right now"], [/\bb4\b/gi, "before"], [/\b(?:tonite|2nite)\b/gi, "tonight"], [/\b(?:nite|nyt)\b/gi, "night"],
    [/\babt\b/gi, "about"], [/\b(?:cuz|coz)\b/gi, "because"], [/\bw\/o\b/gi, "without"], [/\bw\/\s*/gi, "with "],
    [/\bw(?= (?:a|an|one|two|three|\d+)\b)/gi, "with"],
    [/\backs?\b/gi, "acknowledge"], [/\backed\b/gi, "acknowledged"], [/\bmgr\b/gi, "manager"], [/\bfone\b/gi, "phone"], [/\b(?:mch|mutch)\b/gi, "much"], [/\bhw\b/gi, "how"],
    [/\b(?:frig|frige|fridg)\b/gi, "fridge"], [/\b(?:frigs|friges)\b/gi, "fridges"],
    [/\b(?:pw|pwd|passwd)\b/gi, "password"], [/\bdiff\b/gi, "difference"], [/\bthru\b/gi, "through"],
    [/\bgonna\b/gi, "going to"], [/\bwanna\b/gi, "want to"], [/\bgotta\b/gi, "have to"],
    [/(\b(?:much|price|prices|cost|costs|plan|quote|pay|bill|charge)\s+)4(?=\s+(?:a|an|the|my|our|one|two|three|\d+)\b)/gi, "$1for"],
    [/\s+n\s+(?=\w)/gi, " and "], [/\s+&\s+/g, " and "], [/(\w)\s+\+\s+(?=[a-z\d])/gi, "$1 and "],
    [/\bwalk ins\b/gi, "walk-ins"], [/\bwalk in\b(?= (?:freezer|fridge|cooler|chiller|unit|room)s?\b|\s*[?.!,]*\s*$|,| and\b| or\b| at\b| in\b)/gi, "walk-in"],
    [/\breach ins?\b/gi, (m) => (/s$/i.test(m) ? "reach-ins" : "reach-in")],
    // A free "trail" is the free trial ("trail" itself is a word, kept elsewhere).
    [/\b(free|the|my|your|our|a|on|during|after) trail\b/gi, "$1 trial"], [/\btrail (period|ends?|days?|account|plan|version|length)\b/gi, "trial $1"],
    [/\b(?:tempreture|temprature|temperture|tempurature|temperatur)\b/gi, "temperature"], [/\b(?:recieve|recieved)\b/gi, (m) => m.replace(/ie/i, "ei")],
    // 3.54.0: "nr of sensors with low batt" was the count of every unit;
    // "frzr temps", "chg my pw", "cost/mo", "qty of units", "$ for 2
    // fridges", "approx price", "plus 19% MwSt" and "forgot my pasword".
    [/\b(?:batts|btrys|battrys|bateries|batterys)\b/gi, "batteries"], [/\b(?:batt|btry|battry|batery|bttry)\b/gi, "battery"],
    [/\blvls\b/gi, "levels"], [/\blvl\b/gi, "level"], [/\bqty\b/gi, "number"], [/\b(?:approx\.?|approximately|roughly|ballpark)\s+/gi, ""],
    [/\s*\b(?:p\/m|p\/mo|per mo|\/mo|\/month)\b\.?/gi, " a month"], [/(\w)\/mo\b\.?/gi, "$1 a month"], [/(\w)\s*\/\s*month\b/gi, "$1 a month"],
    [/^\s*\$\s+(?=for\b)/i, "price "], [/\b(?:chg|chng)\b/gi, "change"],
    [/\b(?:frzrs|frzers|freezrs)\b/gi, "freezers"], [/\b(?:frzr|frzer|freezr)\b/gi, "freezer"], [/\b(?:frdgs|frdges)\b/gi, "fridges"], [/\b(?:frdg|frdge)\b/gi, "fridge"],
    [/\b(?:pasword|passwrd|passord|pssword|paswd|passwort|pasword|passwd)\b/gi, "password"], [/\b(?:paswords|passwrds)\b/gi, "passwords"],
    [/\bwkly\b/gi, "weekly"], [/\b(?:mthly|mnthly)\b/gi, "monthly"], [/\bea\b(?=\s*[?.!,]|\s*$)/gi, "each"],
    [/\bincl\.?(?=\s)/gi, "including"], [/\binc\.?\s+(?=(?:tax|vat|gst|hst|sales tax)\b)/gi, "including "], [/\bexcl\.?(?=\s)/gi, "excluding"],
    [/\b(?:mwst|mehrwertsteuer|ust)\b\.?/gi, "VAT"], [/(\d\s*%\s*)(?:btw|iva|tva|moms)\b/gi, "$1VAT"],
    [/\br(?= (?:offline|online|open|there|working|ok|okay|low|on call|due|covered|included)\b)/gi, "are"],
  ];
  // A greeting in another language (3.53.0): "hola" got the note.
  const FOREIGN_HELLO = /^\s*(?:hola|bonjour|bonsoir|salut|hallo|guten (?:tag|morgen|abend)|moin|servus|gr[uü](?:e|ß)?(?:ss)? gott|ciao|buongiorno|buonasera|buenos d[ií]as|buenas(?: tardes| noches)?|ol[aá]|oi|bom dia|hej|hoi|goedemorgen|goedendag|namaste|konnichiwa|ahoj|cze(?:s|ś)(?:c|ć)|merhaba|shalom|salaam|salam|privet|g'?day)\b[\s,!.¡]*/i;
  function normalise(text) {
    let t = String(text || "");
    if (!t.trim()) return t;
    t = t.replace(FOREIGN_HELLO, "hello ").replace(/^hello\s+$/i, "hello");
    SLANG.forEach(([re, to]) => { t = t.replace(re, to); });
    return t.replace(/\s{2,}/g, " ").trim();
  }
  const foreignHello = (raw) => FOREIGN_HELLO.test(String(raw || ""));

  // "X or Y?" (3.53.0): a choice, never a Yes or a No. "Does it phone me or
  // just text" got "No."; "is the price in dollars or pounds" got "Yes".
  const EITHER_NOT = /\bor\s+(?:not|no|so|more|less|something|anything|else|whatever|similar|anyone|anybody|whoever|wherever|however|what)\b|\bor (?:two|three|four|2|3|4) (?:more|of|times|fridges?|freezers?|units?|sensors?|minutes?|days?|weeks?)\b|\b(?:one|1) or (?:two|2)\b|\bwhether or\b/i;
  const eitherOr = (t) => /\b\w[\w'’-]*,?\s+or\s+\w/i.test(String(t || "")) && !EITHER_NOT.test(String(t || ""));

  // Every unit counted (3.53.0): "3 fridges and a freezer" is 4, "two
  // fridges, one freezer and a display case" 4, "1 walk-in and 2
  // reach-ins" 3. Number words and digits, "a", "an" and "another" as
  // one, a bare "and freezer" as one; words in between that describe it
  // ("upright", "ice cream", "under-counter") are passed over, and two
  // unit words together ("walk-in freezer", "wine fridge") are one unit.
  // {total, parts: [{n, noun, more}], noun (the one noun, or "")}, or null.
  const UNIT_WORD = /^(?:fridges?|freezers?|coolers?|chillers?|walk-?ins?|cellars?|refrigerators?|units?|sensors?|appliances?|cabinets?|displays?|reach-?ins?|merchandisers?|showcases?|kegerators?|lowboys?|fridge-?freezers?)$/i;
  const CASE_BEFORE = /^(?:display|deli|cake|glass|chilled|refrigerated|cold|pastry|bakery|dessert|meat|fish|cheese|serve-?over)$/i;
  const COUNT_WORDS = { a: 1, an: 1, one: 1, another: 1, single: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
    eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20,
    thirty: 30, forty: 40, fifty: 50, couple: 2, pair: 2 };
  const COUNT_BREAK = /^(?:and|or|with|plus|at|in|on|for|per|each|but|also|then|to|from|of|is|are|have|has|had|got|we|i|it|my|our|the|what|how|which|price|cost|monthly)$/i;
  function unitTotal(text) {
    const toks = String(text || "").toLowerCase().replace(/[’']s\b/g, "").replace(/[?!.,;:()=/]/g, " , ").split(/\s+/).filter(Boolean);
    const isUnit = (k) => {
      const w = toks[k] || "";
      if (UNIT_WORD.test(w)) return true;
      return /^cases?$/.test(w) && CASE_BEFORE.test(toks[k - 1] || "");
    };
    const parts = [];
    let k = 0;
    while (k < toks.length) {
      if (!isUnit(k)) { k += 1; continue; }
      // Two unit words in a row are one unit, counted at the last.
      let end = k;
      while (isUnit(end + 1)) end += 1;
      const noun = toks[end].replace(/s$/, "").replace(/^(?:walkin|walk-in)$/, "walk-in");
      // Back over describing words to a number, at most three words.
      let n = null;
      let more = false;
      let start = k - 1;
      if (/^cases?$/.test(toks[k])) start = k - 2;
      for (let j = start, seen = 0; j >= 0 && seen <= 3; j -= 1, seen += 1) {
        const w = toks[j];
        if (w === ",") break;
        if (/^\d{1,4}$/.test(w)) { n = Number(w); break; }
        if (COUNT_WORDS[w] !== undefined) {
          if ((w === "a" || w === "an") && toks[j + 1] === "few") break;
          if (w === "couple" || w === "pair") { n = 2; break; }
          n = COUNT_WORDS[w];
          if (w === "another") more = true;
          break;
        }
        if (/^(?:more|extra|additional|new)$/.test(w)) { more = true; continue; }
        if (COUNT_BREAK.test(w)) {
          // "and freezer": a bare singular unit after "and" or "plus" is one.
          if (/^(?:and|plus|with)$/.test(w) && j === k - 1 && !/s$/.test(toks[end]) && !/^(?:units?|sensors?)$/.test(toks[end])) n = 1;
          break;
        }
        if (isUnit(j)) break;
      }
      if (n !== null) parts.push({ n, noun, more });
      k = end + 1;
    }
    if (!parts.length) return null;
    const total = parts.reduce((a, p) => a + p.n, 0);
    const nouns = [...new Set(parts.map((p) => p.noun))];
    return { total, parts, noun: nouns.length === 1 ? nouns[0] : "" };
  }

  // A number abroad (3.53.0), the same answer on every page: by country
  // name, by what its people are called ("a Spanish number") or by its
  // dial code ("+34"), for every country phones.COUNTRIES knows. "My chef
  // is in Spain, can I add him with +34" got the note on the console and
  // a general answer on the home page.
  const DEMONYMS = { american: "US", usa: "US", america: "US", "the us": "US", "the states": "US", canadian: "CA", british: "GB", english: "GB",
    scottish: "GB", welsh: "GB", uk: "GB", britain: "GB", "great britain": "GB", england: "GB", scotland: "GB", wales: "GB", "northern ireland": "GB",
    irish: "IE", australian: "AU", aussie: "AU", "new zealander": "NZ", kiwi: "NZ", german: "DE", french: "FR", spanish: "ES", italian: "IT",
    dutch: "NL", holland: "NL", belgian: "BE", portuguese: "PT", swiss: "CH", austrian: "AT", swedish: "SE", norwegian: "NO", danish: "DK",
    finnish: "FI", polish: "PL", greek: "GR", czech: "CZ", "czech republic": "CZ", mexican: "MX", brazilian: "BR", "south african": "ZA",
    nigerian: "NG", kenyan: "KE", emirati: "AE", uae: "AE", dubai: "AE", "abu dhabi": "AE", israeli: "IL", indian: "IN", singaporean: "SG",
    "hong kong": "HK", japanese: "JP", filipino: "PH", philippine: "PH",
    // 3.54.0: the bigger cities ("my partner in munich").
    munich: "DE", berlin: "DE", hamburg: "DE", frankfurt: "DE", cologne: "DE", paris: "FR", lyon: "FR", marseille: "FR", madrid: "ES", barcelona: "ES",
    rome: "IT", milan: "IT", amsterdam: "NL", rotterdam: "NL", brussels: "BE", lisbon: "PT", porto: "PT", zurich: "CH", geneva: "CH", vienna: "AT",
    stockholm: "SE", oslo: "NO", copenhagen: "DK", helsinki: "FI", warsaw: "PL", krakow: "PL", athens: "GR", prague: "CZ", toronto: "CA",
    vancouver: "CA", montreal: "CA", london: "GB", manchester: "GB", edinburgh: "GB", glasgow: "GB", dublin: "IE", sydney: "AU", melbourne: "AU",
    auckland: "NZ", "mexico city": "MX", "sao paulo": "BR", "rio de janeiro": "BR", johannesburg: "ZA", "cape town": "ZA", lagos: "NG",
    nairobi: "KE", "tel aviv": "IL", mumbai: "IN", delhi: "IN", bangalore: "IN", tokyo: "JP", osaka: "JP", manila: "PH" };
  const COUNTRY_WORDS = (() => {
    const out = {};
    Object.entries(PHONE_TABLE).forEach(([code, row]) => { if (row.name) out[row.name.toLowerCase()] = code; });
    Object.entries(DEMONYMS).forEach(([w, code]) => { if (PHONE_TABLE[code] && !out[w]) out[w] = code; });
    return out;
  })();
  const COUNTRY_RE = Object.keys(COUNTRY_WORDS).length
    ? new RegExp(`\\b(${Object.keys(COUNTRY_WORDS).sort((a, b) => b.length - a.length).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})\\b`, "i") : null;
  // The countries a question names, by name or by dial code: {codes, dial}, or null.
  function countryPhone(text) {
    const t = String(text || "");
    const m = COUNTRY_RE ? COUNTRY_RE.exec(t) : null;
    if (m) {
      const code = COUNTRY_WORDS[m[1].toLowerCase()];
      // "us" alone is the word, not the country, unless it is "the US".
      if (code && PHONE_TABLE[code]) return { codes: [code], dial: PHONE_TABLE[code].dial };
    }
    const d = /(?:^|[\s(])\+\s?(\d{1,3})(?![\d])/.exec(t) || /\b00(\d{1,3})\b(?!\s?\d)/.exec(t);
    if (d) {
      const codes = Object.keys(PHONE_TABLE).filter((c) => PHONE_TABLE[c].dial === d[1]);
      if (codes.length) return { codes, dial: d[1] };
    }
    return null;
  }
  const ABROAD_CONTEXT = /\b(?:numbers?|mobiles?|phones?|cells?|cellphones?|sms|texts?|texted|texting|alerts?|alerted|calls?|called|ring|rung|add|added|reach|list|contact|on call|on the rota|get the|receive)\b/i;
  const ABROAD_NOT = /\b(?:data|stored|hosted|servers?|gdpr|residency|currency|prices?|priced|pricing|costs?|pounds?|euros?|dollars?|vat|tax|sensors?|ship\w*|deliver\w*|buy|sell|laws?|rules|regulations?|limits?|celsius|fahrenheit|time ?zones?|language|speak|translate|company|based|registered|office)\b/i;
  function abroadPhoneAsked(t) {
    const text = String(t || "");
    const dialled = /(?:^|[\s(])\+\s?\d{1,3}(?![\d])/.test(text);
    if (!Object.keys(PHONE_TABLE).length || !(ABROAD_CONTEXT.test(text) || (dialled && /\b(?:work|works|ok|okay|fine|supported|allowed|accepted)\b/i.test(text))) || ABROAD_NOT.test(text)) return false;
    // A whole number typed is checked digit by digit (numberCheck).
    if (/(?:\+|\b00)?\d[\d\s().-]{6,}\d/.test(text.replace(/\+\s?\d{1,3}(?![\d\s().-]*\d{4})/, ""))) return false;
    const hit = countryPhone(text);
    if (!hit) return false;
    // "do you work in canada", "is it american": no phone in it.
    if (/\btoronto\b|\bvancouver\b|\bmontreal\b|\bcalgary\b|\bottawa\b|\bwe(?:'re| are) (?:in|based in) canada\b/i.test(text)) return false;
    if (/^\s*how (?:do|can|should|would) (?:i|we|you)\b|\bwhat format\b|\bhow to (?:type|enter|add|write)\b/i.test(text)) return false;
    return !(hit.codes.includes("US") && !/\+\s?1\b/.test(text) && /\b(?:us|u\.s\.?|usa|american|america)\b/i.test(text) && PHONE_ABROAD_ASK.test(text));
  }
  function ABROAD_PHONE(ctx) {
    const hit = countryPhone(said(ctx));
    if (!hit) return PHONE_ABROAD(ctx);
    const rows = hit.codes.map((c) => PHONE_TABLE[c]);
    const names = listed(rows.map((r) => theName(words(r.name)))).replace(/ and /, " or ");
    const row = rows[0];
    const digits = row.lo === row.hi ? `${row.lo} digits` : `${row.lo} to ${row.hi} digits`;
    const trunk = row.trunk ? `, without the first ${row.trunk}` : "";
    return [
      `**Yes: pick ${names} (+${hit.dial}) beside the number**, under **Who gets alerts** on the console's **Team** tab, or type it with +${hit.dial}.`
        + ` A mobile there is +${hit.dial} and ${digits}${trunk}; the line under the box shows the number as it will be texted before anything is saved.`,
      `Texts and calls go to any mobile with its country code, wherever the person is, and nothing in the plan or its price changes. Then press **Send a test alert** to check it arrives.`,
    ].join("\n\n");
  }

  // Tax (3.53.0): the pricing page says "Prices in US dollars, before any tax."
  const taxAsked = (t) => /\b(?:tax|taxes|taxed|vat|gst|hst|sales tax)\b/i.test(String(t || "")) && !/\b(?:deductible|write ?off|returns?|accountant|tax id|tax number|receipts?)\b/i.test(String(t || ""));
  function TAX(ctx) {
    const typed = said(ctx);
    const rate = taxRateIn(typed);
    const link = ownPage && signedIn() ? "" : " [See all prices](/pricing)";
    if (rate === null) {
      return [
        `**Prices are before any tax**: the pricing page says "Prices in US dollars, before any tax." Starter is $${fig(F.fromPrice, "59")} a month and Growth $${fig(F.restaurantPrice, "149")} a month a location, before it.`,
        `Pilot can't tell you which tax applies to your business where you are; that is down to your local rules.${link}`,
      ].join("\n\n");
    }
    // 3.54.0: a rate given is worked out, amount × (1 + rate), on the
    // amount named, the price asked about with it, your own bill, or the
    // figure just quoted; the rate stays the asker's.
    const base = taxBase(typed);
    const pct = `${rate}%`;
    const note = `The ${pct} is the rate you gave: prices are in US dollars, before any tax, and Pilot can't say which tax or rate applies to your business; your local rules decide.${link}`;
    const plus = (v) => round2(v + Math.floor(Math.round(v * 100) * rate / 100 + 0.5 + 1e-9) / 100);
    if (!base) {
      const st = Number(fig(F.fromPrice, "59")), gr = Number(fig(F.restaurantPrice, "149"));
      return [`**With ${pct} tax added: Starter's ${usd(st)} a month is ${usd(plus(st))}, and Growth's ${usd(gr)} a month a location is ${usd(plus(gr))}.**`, note].join("\n\n");
    }
    const tax = Math.floor(Math.round(base.usd * 100) * rate / 100 + 0.5 + 1e-9) / 100;
    const per = base.per ? ` a ${base.per}` : "";
    return [`**${base.what ? `${base.what} (${usd(base.usd)}${per})` : `${usd(base.usd)}${per}`} plus ${pct} tax is ${usd(round2(base.usd + tax))}${per}**, ${usd(tax)} of it tax.`, note].join("\n\n");
  }
  // "What's the catch?" (3.54.0): what you pay and don't, the trial and
  // cancelling, from the figures the pricing page and checkout use.
  function WHATS_CATCH(ctx) {
    const typed = said(ctx);
    const trial = `The free trial: ${fig(F.trialDays, "14")} days, up to ${fig(F.trialUnits, "5")} sensors, no card, and nothing moves you onto a paid plan by itself.`;
    const lead = /\btrial\b|\bfree\b|\bcard\b/i.test(typed)
      ? `**No catch that Pilot knows of: the free trial takes no card, lasts ${fig(F.trialDays, "14")} days, and nothing moves you onto a paid plan by itself.**`
      : `**No catch that Pilot knows of: you pay the plan's monthly price, and nothing else to ${F.appShort}.**`;
    // 3.55.0: one plan's catch asked about: what that plan doesn't have.
    const planNamed = /\bstarter\b/i.test(typed) ? "starter" : /\bgrowth\b/i.test(typed) ? "growth" : "";
    const planLine = planNamed === "starter" ? `\n- Starter's limits: one location, up to ${fig(F.starterUnits, "3")} fridges or freezers, and texts only, with no phone call when a text goes unanswered and no forecast; Growth has those.`
      : planNamed === "growth" ? `\n- Growth's limits: up to ${fig(F.growthUnits, "50")} sensors in all (more is Enterprise, at the same rate card), and each fridge or freezer past ${fig(F.unitsPerLocation, "10")} at a location is $${fig(F.extraUnit, "15")} a month.` : "";
    return [planNamed ? `**${planLine.replace(/^\n- /, "").replace(/: /, ": ").replace(/\.$/, "")}.** No other catch that Pilot knows of.` : lead,
      `- The price: Starter $${fig(F.fromPrice, "59")} a month for one café or shop with up to ${fig(F.starterUnits, "3")} fridges or freezers, or Growth $${fig(F.restaurantPrice, "149")} a month a location (up to ${fig(F.unitsPerLocation, "10")} there, $${fig(F.extraUnit, "15")} a month for each past that). Texts are included on every plan, and phone calls on Growth and Enterprise (Starter sends texts only); there's no setup fee, and prices are in US dollars, before any tax.`,
      "- The one other cost: the sensors, bought from their makers, not from us.",
      `- ${trial}`,
      `- Cancelling: ${fig(F.cancelRule, "Cancel any time. Nothing more is billed after you cancel, and the service carries on to the end of the month or year you have already paid for. What you have already paid is not refunded, in part or in full.")}`,
      ownPage && signedIn() ? "" : "[See all prices](/pricing)",
    ].filter(Boolean).join("\n");
  }
  // The amount a tax is added to: {usd, per, what}, or null.
  function taxBase(typed) {
    const t = String(typed || "");
    // 3.55.0: "2 shops, one with 3 fridges the other with 12, plus 10% tax": that estate's price.
    const whole = est32(t.replace(/(\d{1,2}(?:[.,]\d{1,3})?)\s*(?:%|percent\b|per ?cent\b|pct\b)/gi, " "));
    if (whole) return { usd: priceFor({ counts: whole.counts, pharmacy: /pharmac/i.test(t) }).monthly, per: "month", what: `${count(whole.counts.length, "location")}` };
    const dollars = /\$\s?(\d[\d,]*(?:\.\d{1,2})?)/.exec(t);
    const perSaid = /\b(?:a|per) year\b|\byearly\b|\bannual\w*/i.test(t) ? "year" : /\b(?:a|per) month\b|\bmonthly\b/i.test(t) ? "month" : "";
    if (dollars) return { usd: Number(dollars[1].replace(/,/g, "")), per: perSaid, what: "" };
    const stripped = t.replace(/(\d{1,2}(?:[.,]\d{1,3})?)\s*(?:%|percent\b|per ?cent\b|pct\b)/gi, " ").replace(new RegExp(TAX_WORD.source, "gi"), " ");
    const bare = /(?:^|\s)(\d{2,6}(?:\.\d{1,2})?)(?!\s*(?:\w+\s+)?(?:fridges?|freezers?|units?|sensors?|locations?|sites?|restaurants?|caf[eé]s?|shops?|stores?|pharmac\w*|kitchens?|branch\w*|days?|months?|years?))(?=\s|$|[?.!,])/i.exec(stripped);
    if (bare) return { usd: Number(bare[1]), per: perSaid, what: "" };
    if (/\bstarter\b/i.test(stripped) && !/\d/.test(stripped)) return { usd: Number(fig(F.starterPrice, fig(F.fromPrice, "59"))), per: "month", what: "Starter" };
    const plan = (() => { try { return calcPlan(stripped); } catch (_) { return null; } })();
    if (plan && plan.counts && plan.counts.length && !plan.rel) {
      const priced = priceFor({ counts: plan.counts, pharmacy: plan.pharmacy });
      const L = priced.locations;
      const what = L > 1 ? count(L, plan.pharmacy ? "pharmacy" : "location", plan.pharmacy ? "pharmacies" : "locations") : priced.plan === "starter" ? "Starter" : plan.pharmacy ? "A pharmacy" : "Growth for one location";
      return plan.yearly ? { usd: priced.year, per: "year", what } : { usd: priced.monthly, per: "month", what };
    }
    if (/\bgrowth\b/i.test(stripped)) return { usd: Number(fig(F.restaurantPrice, "149")), per: "month", what: "Growth for one location" };
    const dd = own();
    const monthly = dd && dd.subscription && Number(dd.subscription.monthly_total_usd);
    if (dd && monthly && /\b(?:my|our) (?:bill|invoice|plan|subscription|monthly|price|total)\b|\bwhat (?:we|i) pay\b|\bbill\b/i.test(stripped)) return { usd: monthly, per: "month", what: "Your bill" };
    if (memory.amount) return { usd: memory.amount.usd, per: memory.amount.per, what: "" };
    if (dd && monthly && !onTrialNow()) return { usd: monthly, per: "month", what: "Your bill" };
    return null;
  }

  // A freezer's own defrost (3.53.0): telemetry holds a routine one
  // (patterns.defrost_in_progress), as the help page's "My freezer warmed
  // up during defrost" says. "My freezer defrosts every night, will that
  // wake me up" got the quiet-hours answer.
  const DEFROST_ASK = /\bdefrost\w*/i;
  const defrostAsked = (t) => DEFROST_ASK.test(String(t || ""))
    && !/\b(?:can|could|will|would|does|do) (?:it|you|kryozyn|the system|the app) (?:\w+ )?defrost\b|\bwe defrost\b|\bi defrost\b|\b(?:stop|pause|mute|silence|snooze|switch off|turn off|disable)\b[^?]*\b(?:alert\w*|alarm\w*|texts?|it)\b[^?]*\b(?:while|during|when|for)\b|\bby hand\b|\bmanual\w*|\bwe(?:'re| are) defrosting\b|\bi(?:'m| am) defrosting\b|\bto defrost\b|\bhow (?:do|to|should) (?:i|we|you) defrost\b|\b(?:thaw|refreez)\w*|\bfood\b|\bmeat\b|\bfish\b|\bchicken\b/i.test(String(t || ""));
  function DEFROST(ctx) {
    const typed = said(ctx);
    const most = fig(F.defrostMax, "45");
    const wait = fig(F.alertAfterFreezer, "30");
    const lead = yesNoAsked(typed) && /\b(?:wake|alert|alarm|text|call|ring|trigger|set off|go off|phone|notify|page)\w*/i.test(typed)
      ? `No, not once ${F.appShort} has learned that freezer's defrost.`
      : `A freezer's own defrost wakes nobody once ${F.appShort} has learned it.`;
    return [
      `**${lead}** After it has seen the unit warm up on its timer and come back down (at least three times), a warm spell that starts on time and is no warmer than usual is recorded but texts nobody.`,
      `If one lasts much longer than its usual defrosts, or longer than ${most} minutes at all, or gets warmer than usual, the alert goes out as normal: a defrost that fails, or one stretched on purpose, still reaches you. Until the rhythm is learned, the usual wait applies: a freezer has to stay over its limit for ${wait} minutes before anybody is texted (${fig(F.alertAtOnceDegrees, "15")}°F or more past it alerts at once). [Defrost, on the help page](/help#defrost)`,
    ].join("\n\n");
  }

  // What an alert costs (3.53.0): texts and calls are in the plan's price;
  // nothing is charged per alert (costs.py caps them each day instead).
  const ALERT_COST_ASK = /\b(?:charg\w*|cost\w*|pay|paying|bill\w*|fee|fees|price|extra|free)\b[^?]*\b(?:per|each|every|a|an|for (?:a|an|each|every)?)\s*(?:alert|text|sms|call|phone call|message|alarm)s?\b|\b(?:alerts?|texts?|sms|calls?|phone calls?|messages?)\b[^?]*\b(?:cost (?:extra|me|us|anything|money)|charged|billed|free|included|extra)\b|\bwhat (?:does|do|would|will) (?:an?|each|one|the) (?:text |phone )?(?:alerts?|texts?|calls?|messages?) cost\b|\bcharge per (?:text|alert|call)\b|\bper[- ](?:text|alert|call|message)\b/i;
  const alertCostAsked = (t) => alertCost31(t) || ALERT_COST_ASK.test(String(t || "")) && !/\bsensors?\b|\bsetup\b|\bpercent\w*|\bshare\b|\bcut\b|\bcommission\b|\bsaved?\b|\btrial\b(?![^?]*\bcalls?\b)/i.test(String(t || ""))
    && !/\b(?:how many|limit|cap|ceiling|maximum)\b|\bdid\b|\b(?:that|this|the last|last|yesterday'?s|today'?s) (?:alert|alarm)\b/i.test(String(t || ""));
  function ALERT_COST(ctx) {
    const typed = said(ctx);
    const trial = /\btrial\b/i.test(typed) || (ownPage && signedIn() && onTrialNow());
    const lead = yesNoAsked(typed) && !/\bincluded\b|\bfree\b/i.test(typed) ? "No: nothing is charged per alert." : yesNoAsked(typed) ? "Yes: texts and calls are included."
      : trial ? `Nothing: alerts cost nothing on the free trial, texts and its ${fig(F.trialCalls, "5")} calls included, and after it they're in the plan's price.` : "Nothing per alert: texts and calls are included in the plan's price.";
    return [
      `**${lead}** Alert texts are in every plan's monthly price, and so are the phone calls on plans with calls (Growth and Enterprise; the free trial has ${fig(F.trialCalls, "5")} to try). It is the same flat price however many alerts there are.`,
      `There is a ceiling for each business each day, ${fig(F.smsPerDay, "100")} texts and ${fig(F.callsPerDay, "30")} calls (${fig(F.trialSmsPerDay, "15")} texts on the trial), far more than real alerts need; it isn't charged, a text past it is held back.${ownPage && signedIn() ? "" : " [See prices](/pricing)"}`,
    ].join("\n\n");
  }

  // A simulated unit (3.53.0): the console's own card says "SIMULATED ·
  // not a real reading, not recorded". "Is my simulated fridge a real
  // reading" got "I can't find a unit called simulated fridge".
  const simRealAsked = (t) => /\bsimulat\w*|\bsimulator\b|\bpretend (?:fridge|unit|freezer)s?\b/i.test(String(t || ""))
    && /\breal\b|\bactual\b|\btrue\b|\bgenuine\b|\brecorded\b|\bcount\w*|\blogged\b|\bdata\b|\breadings?\b|\bfake\b|\bwhat is\b|\bwhat'?s\b/i.test(String(t || ""))
    && !/\bhow (?:do|can|to)\b|\btry\b|\bwithout (?:a )?sensor\b|\badd\b|\bstart\b|\bstop\b|\bremove\b/i.test(String(t || ""));
  function SIM_REAL(ctx) {
    const typed = said(ctx);
    const no = yesNoAsked(typed) && /\breal\b|\bactual\b|\btrue\b|\bgenuine\b|\brecorded\b|\bcount\w*|\blogged\b/i.test(typed) ? "No: " : "";
    return [
      `**${no}${no ? "a" : "A"} simulated unit's readings come from the simulator, not a sensor.** Its card says so: **SIMULATED · not a real reading, not recorded**.`,
      `It is there to show the wait, the alert and **It's fixed**: nothing it does is recorded, it isn't in the inspector's log or the reports, and nobody is texted. Real readings come only from a sensor you connect (**Connect your sensor** on the **Fridges** tab).`,
    ].join("\n\n");
  }

  // After "I'm on it" (3.53.0): the alert's next step, as the console's
  // alert card has it: It's fixed once it is sorted, and the food asked.
  const onItAsked = (t) => /\b(?:pressed|press|hit|clicked|click|tapped|tap|did|done|said)\b[^?]*\b(?:i'?m on it|on it|acknowledg\w*)\b[^?]*\b(?:now what|what next|next|then what|what now|what do i do|what should i do|what happens)\b|\b(?:after|once) (?:i(?:'ve)? )?(?:press\w*|hit\w*|click\w*|tap\w*)? ?(?:i'?m on it|acknowledg\w*)\b[^?]*\b(?:what|next|then)\b|\bnext step after (?:i'?m on it|acknowledg\w*)\b|\bi'?m on it\b[^?]*\b(?:what'?s next|what next|now what|then what|what now|next step|what do i do)\b|\bwhat(?:'s| is) next after (?:i'?m on it|acknowledg\w*)\b/i.test(String(t || ""));
  function ON_IT_NEXT() {
    const dd = own();
    const live = dd ? liveAlerts(dd).filter((i) => !i.site_wide) : [];
    const acked = live.find((i) => i.state === "acknowledged");
    const which = acked ? ` on **${unitName((dd.sensors || []).find((u) => u.sensor_id === acked.sensor_id) || { sensor_id: acked.sensor_id })}**` : "";
    return [
      `**Next, sort the unit${which}, then press It's fixed.** **I'm on it** records that you have it and stops the phone calls; the alert stays open while the unit is out of range.`,
      `1. Check the door is shut and the unit is running, and move the food if it stays warm.`,
      `2. Once it's sorted, press **It's fixed**: the alert closes when the unit is back in range (or close it by hand with a reason).`,
      `3. Then say what happened to the food, **Food kept** or **Thrown away**, for the record.`,
    ].join("\n");
  }

  // A sensor offline (3.53.0): the help page's "What to check", in order
  // (helpdesk.offline_steps), not only a link to it.
  const offlineStepsAsked = (t) => /\b(?:offline|no signal|not reporting|stopped reporting|stopped sending|gone quiet|went quiet|disconnected|lost connection|not connecting|says? offline|shows? offline)\b/i.test(String(t || ""))
    && /\b(?:what (?:do|should|can) (?:i|we)|what to (?:do|check)|steps?|fix|help|check|how (?:do|can) (?:i|we)|why|troubleshoot\w*|what now|what do)\b/i.test(String(t || ""))
    && !/\bif (?:the )?(?:power|wi-?fi|internet)\b|\bwhat happens (?:if|when)\b/i.test(String(t || ""));
  function OFFLINE_STEPS() {
    const dd = own();
    const units = dd && Array.isArray(dd.sensors) ? dd.sensors : [];
    const quiet = units.filter((u) => stateOf(u).state === "offline");
    const now = dd ? (quiet.length ? `Offline now: ${listed(quiet.slice(0, 4).map((u) => `**${unitName(u)}**`))}.\n\n` : units.length ? "Every sensor here is reporting right now.\n\n" : "") : "";
    return [
      `${now}**A sensor shows offline after ${fig(F.offlineMinutes, "30")} minutes with nothing from it**, and everyone on call is texted once. What to check, in order (the help page's steps):`,
      `1. **Power**: is it plugged in, or are its batteries in and charged? Its card shows the battery level when it sends one. A power cut takes the fridge down too.`,
      `2. **The gateway or Wi-Fi**: if several went quiet at once, it is almost always this. Check the gateway and router have power and lights; turn them off and on.`,
      `3. **The signal**: a walk-in's metal walls block radio. Move the gateway closer, out of a metal cupboard, and keep the door shut while you test.`,
      `4. **A new key**: pressing **New key** on its card stops the old one at once; put the new key into the sensor's settings.`,
      `5. **The maker's cloud**: for a sensor that sends through its maker's app, check it shows there.`,
      `6. **The account**: after a trial or paid term ends and its grace period runs out, readings are turned away and every sensor shows offline.`,
      "",
      `Until it reports again, check that fridge with a thermometer and write the reading down. Still offline? Use the contact form, with the sensor's name. [What to check](/help#sensor-offline)`,
    ].join("\n");
  }

  // "Any sensors offline or low battery?" (3.53.0): both, from the page.
  const onlineBatteryAsked = (t) => /\b(?:offline|online|reporting|disconnected|connected|dead|silent|quiet|down|not sending)\b/i.test(String(t || "")) && /\bbatter\w*/i.test(String(t || ""));
  function onlineBatteryAnswer() {
    const dd = own();
    if (!dd) return NOT_LOADED;
    const units = Array.isArray(dd.sensors) ? dd.sensors : [];
    if (!units.length) return onlineAnswer();
    const off = units.filter((u) => u.online === false && stateOf(u).state !== "waiting_first");
    const low = units.filter((u) => u && u.battery_low);
    const offWords = off.length ? `${count(off.length, "sensor")} offline (${listed(off.slice(0, 4).map((u) => words(unitName(u))))})` : "no sensor offline";
    const lowWords = low.length ? `${count(low.length, "battery", "batteries")} low (${listed(low.slice(0, 4).map((u) => `${words(unitName(u))}${u.battery_percent != null ? ` ${Math.round(Number(u.battery_percent))}%` : ""}`))})` : "no battery reported low";
    return [
      `**${capital(offWords)}, and ${lowWords}.** All ${units.length} were checked: online means it reported in the last ${fig(F.offlineMinutes, "30")} minutes, and a battery counts as low at 20% or less on a sensor that reports it.`,
      `A sensor that goes quiet, from a flat battery or anything else, is a text to everyone on call after ${fig(F.offlineMinutes, "30")} minutes. [What to check](/help#sensor-offline)`,
    ].join("\n\n");
  }

  // "How many sensors can I add?" (3.53.0): the room left, from the
  // account's own count (licenses: seats_used of seats_total), and what
  // each plan takes (domain.PLAN_TIERS).
  const roomAsked = (t) => /\bhow many (?:more )?(?:sensors?|units?|fridges?|freezers?|devices?)\b[^?]*\b(?:can|could|may) (?:i|we) (?:still )?(?:add|connect|put|monitor|watch)\b|\bhow many (?:more )?(?:sensors?|units?)\b[^?]*\b(?:left|remaining|room)\b|\b(?:sensor|unit) (?:limit|allowance|cap|max\w*)\b(?! on (?:starter|growth))|\broom for (?:more|another) (?:sensors?|units?|fridges?)\b|\bhow many (?:sensors?|units?) (?:am i|are we) allowed\b/i.test(String(t || ""))
    && !/\bstarter\b|\bgrowth\b|\benterprise\b|\bcost\b|\bprice\b|\bhow much\b|\bcheap\w*|\bbasic\b|\bcellar\b/i.test(String(t || ""));
  function ROOM(ctx) {
    const dd = own();
    const t = (dd && dd.tenant) || {};
    const used = Number(t.seats_used);
    const total = Number(t.seats_total);
    if (!dd || !Number.isFinite(used) || !Number.isFinite(total) || !total) return onTrialNow() ? TRIAL_UNITS({ ...ctx, label: "" }) : usageAnswer({ ...ctx, label: "" });
    const left = Math.max(0, total - used);
    if (onTrialNow()) {
      return [
        `**${left === 0 ? "None more" : count(left, "more sensor", "more sensors")} on the free trial: you have ${used} of its ${total} in use.**${left === 0 ? " A sixth is refused with a note, and nothing is charged." : ""}`,
        `After the trial: Starter holds ${fig(F.starterUnits, "3")} at one location; Growth takes up to ${fig(F.unitsPerLocation, "10")} a location for $${fig(F.restaurantPrice, "149")} a month (each past that $${fig(F.extraUnit, "15")} a month)${F.growthUnits ? `, up to ${F.growthUnits} in all` : ""}. Add one with **Add a fridge or freezer** on the **Setup** tab.`,
      ].join("\n\n");
    }
    return [
      `**${count(left, "more sensor", "more sensors")}: you have ${used} of the ${total} your plan takes.**`,
      `Each location includes ${fig(F.unitsPerLocation, "10")} fridges and freezers on Growth; each one past that at a location is $${fig(F.extraUnit, "15")} a month. Add one with **Add a fridge or freezer** on the **Setup** tab.`,
    ].join("\n\n");
  }

  // The whole alert list (3.53.0): "who gets my alerts" listed only who is
  // texted right now. Everyone on Who gets alerts, then who is texted now.
  const alertListAsked = (t) => /\bwho(?:'s| is| are)? (?:on|in) (?:the |my |our )?(?:alert|alerts|text|texts|call|sms) list\b|\bwho (?:receives?|gets?|is getting|are getting|will get|would get|is on|should get)\b[^?]*\b(?:alerts?|texts?|messages?|sms|notifications?|alarms?)\b|\b(?:list|show|tell me|name)\b[^?]*\b(?:everyone|everybody|all the people|people|who)\b[^?]*\b(?:texted|alerted|gets? (?:the )?(?:alerts?|texts?)|on the (?:alert )?list)\b|\bwho(?:'s| is) getting (?:the )?(?:alerts?|texts?)\b/i.test(String(t || ""))
    && !/\bwho (?:got|was|were|has been|did)\b|\bright now\b|\btonight\b|\bthis week\b|\bwhen\b|\bnext\b|\bif\b|\b(?:remove|take|delete|drop|kick|stop|off)\b/i.test(String(t || ""));
  function teamListLine() {
    const list = alertListNow();
    if (!list || !list.length) return "";
    const names = list.map((c) => words(firstName(c.name))).filter(Boolean);
    const muted = list.filter((c) => c.active === false || c.texts === false).map((c) => words(firstName(c.name)));
    return `**On Who gets alerts: ${listed(names)}** (${count(names.length, "person", "people")}).${muted.length ? ` ${listed(muted)} ${muted.length === 1 ? "is" : "are"} muted now.` : ""}`;
  }

  // Two trades at once (3.53.0): "a café and a pharmacy together" priced
  // by each trade's own rate (pricing.quote_monthly over {restaurant: n,
  // pharmacy: m}), the chain discount over all of them together. Starter
  // is one café on its own, so never part of a mix. {food, pharmacies}, or null.
  const FOOD_PLACE = "(?:restaurants?|caf[eé]s?|coffee ?shops?|bakery|bakeries|bars?|pubs?|delis?|diners?|kitchens?|pizzerias?|butchers?|ice[ -]?cream (?:shops?|parlou?rs?)|food trucks?|takeaways?|bistros?|canteens?|cafeterias?|locations?|sites?|shops?|stores?)";
  const PHARM_PLACE = "(?:pharmac(?:y|ies)|chemists?|drugstores?|vaccine clinics?|clinics?)";
  function mixedTrades(text) {
    const t = ` ${String(text || "").toLowerCase().replace(/[’']/g, "'").replace(/[?!.,;:()]/g, " ")} `;
    const num = (w) => (/^\d+$/.test(w) ? Number(w) : COUNT_WORDS[w] !== undefined ? COUNT_WORDS[w] : null);
    const grab = (noun) => {
      let n = 0;
      const re = new RegExp(`\\b(\\d+|a|an|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|another)\\s+(?:(?:small|little|busy|big|local|new|hospital|retail|independent)\\s+)?${noun}\\b`, "g");
      let m;
      while ((m = re.exec(t))) n += num(m[1]) || 0;
      return n;
    };
    const pharmacies = grab(PHARM_PLACE);
    const food = grab(FOOD_PLACE);
    return pharmacies > 0 && food > 0 ? { food, pharmacies } : null;
  }
  function mixedAnswer(mix, typed) {
    const r = priceRules();
    const places = mix.food + mix.pharmacies;
    const before = round2(mix.food * r.growth + mix.pharmacies * r.pharmacy);
    const chain = chainOff(before, places, r.tiers);
    const monthly = round2(before - chain.off);
    const yearly = /\b(?:yearly|annual(?:ly)?|a year|per year|per annum|12 months)\b/i.test(typed);
    const foodWord = mix.food === 1 ? "the café or restaurant" : `${mix.food} cafés or restaurants`;
    const what = `${count(mix.food, "café or restaurant", "cafés or restaurants")} and ${count(mix.pharmacies, "pharmacy", "pharmacies")}`;
    const lead = `**${capital(what)}: ${yearly ? `${usd(round2(monthly * r.yearlyMonths))} a year` : `${usd(monthly)} a month`}.**`;
    const parts = `${usd(r.growth)} a month for each café or restaurant (Growth, a location) and ${usd(r.pharmacy)} for each pharmacy, up to ${r.allowance} fridges and freezers at each (${usd(r.extra)} a month for each past that): ${usd(before)} before any discount.`;
    const disc = chain.percent ? ` From ${r.tiers[0][0]} locations, ${chain.percent}% comes off each location's price together (the chain discount): ${usd(chain.off)} off.` : "";
    const starter = ` Starter covers one café on its own, not ${foodWord} beside a pharmacy.`;
    return [lead, `${parts}${disc}${starter}${yearly ? ` That is ${r.yearlyMonths} months' price for 12: ${usd(monthly)} a month paid by the month.` : ""}`,
      withTrial("Sensors are bought separately.", "[Work out your price](/pricing#calc-title)")].join("\n\n");
  }

  // ---------------------------------------------------------------- the last thing talked about (3.53.0)
  //
  // The last what-if (its locations and units, the trade, monthly or
  // yearly), the last unit, place and person named, and the question. A
  // short follow-up ("and 5 more at Old Mill", "what about yearly", "and
  // for 7 sites", "what did she do", "is it ok") is read with it. Only a
  // short one, starting with "and", "plus", "what about" or "how about",
  // or with a pronoun in it; anything else is a new question.
  const memory = { calc: null, unit: null, person: null, place: null, text: "", topic: null, amount: null };
  const FOLLOW_START = /^\s*(?:(?:ok(?:ay)?|so|right|cool|thanks)[,!.]?\s+)?(?:and what about|and how about|what about|how about|and|plus)\b[,]?\s*/i;
  // The answers a pronoun can follow (3.53.0): "what did she do" after one
  // about a person, "is it ok" after one about a unit, never after others.
  const PERSON_TOPICS = /^(?:pastalert|whotold|week|contact|person|oncall|holiday|roles|canrole|rolechange|removeperson|teamcount|team|quiet|number)$/;
  const UNIT_TOPICS = /^(?:status|reading|limitnow|alarm|alert|food|unitweek|warmest|overnight|pastalert|history|limit|wait|battery)$/;
  const PERSON_PRONOUN = /\b(?:she|her|hers|he|him|his|they|them|their)\b/i;
  const UNIT_PRONOUN = /\b(?:it|its|it's|that one|this one|that fridge|that freezer|that unit|the same one)\b/i;
  function peopleIn(text) {
    if (!(ownPage && signedIn())) return [];
    const people = knownPeople();
    return [...new Set((String(text || "").match(/\b[a-z][a-z'’-]+\b/gi) || []).map((w) => people.get(w.replace(/(?:'|’)s$/i, "").toLowerCase())).filter(Boolean))];
  }
  function unitsIn(text) {
    const dd = own();
    if (!dd) return [];
    const scope = scopeOf(String(text || ""), dd);
    return scope.units || [];
  }
  // A unit said so another question can find it: "the Harbourside Ice-cream freezer".
  const unitPhrase = (u) => `the ${words(unitName(u)).replace(/\s\/\s/, " ")}`;
  function calcKind(plan) {
    if (!plan) return "";
    // 3.55.0: an estate with a count at each location: "5 more" is units.
    if (plan.whole && plan.whole.counts.some((n) => n !== null)) return "units";
    const c = plan.change || {};
    if (c.units !== null && c.units !== undefined) return "units";
    if ((c.unitsAt && c.unitsAt.length) || c.each !== null) return "units";
    return "places";
  }
  function remember(text, topicId, answer) {
    const t = String(text || "");
    memory.text = t;
    memory.topic = topicId;
    const people = peopleIn(t);
    const said = typeof answer === "string" ? answer : "";
    if (people.length === 1) memory.person = people[0];
    else if (!people.length && said && /^(?:pastalert|whotold|week|oncall|holiday|person|contact|roles|canrole)$/.test(String(topicId))) {
      const inAnswer = peopleIn(said);
      if (inAnswer.length === 1) memory.person = inAnswer[0];
    }
    const units = unitsIn(t);
    if (units.length === 1) memory.unit = units[0];
    else if (units.length > 1) memory.unit = null;
    const dd = own();
    const places = dd ? placesIn(t, dd) : [];
    if (places.length === 1) memory.place = places[0];
    // 3.54.0: the figure an answer led with, for "plus VAT at 20%?" after it.
    const amount = /\*\*[^*]*?\$(\d[\d,]*(?:\.\d+)?)(?: a (month|year))?/.exec(said);
    if (amount && /^(?:quote|price|bill|trialafter|pharmacy|yearly|cheapest|starter|plan)$/.test(String(topicId))) memory.amount = { usd: Number(amount[1].replace(/,/g, "")), per: amount[2] || "" };
    else if (topicId && topicId !== "tax") memory.amount = null;
    // 3.54.0: the one unit an answer is about ("which fridge is too warm"
    // names it only in the answer), for "how long has it been like that".
    if (!units.length && said && UNIT_TOPICS.test(String(topicId)) && dd) {
      const inAnswer = (Array.isArray(dd.sensors) ? dd.sensors : []).filter((u) => said.includes(`**${unitName(u)}**`));
      if (inAnswer.length === 1) memory.unit = inAnswer[0];
    }
    if (topicId === "quote") {
      const plan = calcPlan(t);
      if (plan && plan.counts && plan.counts.length) {
        // 3.55.0: the location it was about, for "and if it had 13 instead".
        const ch = plan.change || {};
        const focus = ch.setAt && ch.setAt.length ? ch.setAt[ch.setAt.length - 1].k : ch.unitsAt && ch.unitsAt.length ? ch.unitsAt[ch.unitsAt.length - 1].k
          : plan.base && plan.counts.length > plan.base.length ? plan.counts.length - 1 : null;
        memory.calc = { counts: plan.counts.slice(), pharmacy: plan.pharmacy, yearly: plan.yearly, kind: calcKind(plan), rel: Boolean(plan.rel && plan.base), focus };
      }
    } else if (topicId) memory.calc = null;
  }
  // A place's words as somebody would type them: "old mill", "harbourside".
  function placeSpan(text, place) {
    const dd = own();
    if (!dd) return null;
    const site = sitesOf(dd).find((x) => x.name === place);
    if (!site) return null;
    const lower = String(text || "").toLowerCase();
    const tries = [place.toLowerCase(), site.own.join(" "), site.longest].filter(Boolean).sort((a, b) => b.length - a.length);
    for (const w of tries) {
      const at = lower.indexOf(w);
      if (at >= 0) return { at, len: w.length };
    }
    return null;
  }
  const shortPlace = (place) => { const dd = own(); const site = dd ? sitesOf(dd).find((x) => x.name === place) : null; return site && site.own.length ? capital(site.own.join(" ")) : place; };
  // The question a follow-up stands for, with what it needs to be read
  // with, or null: {text, calc}.
  function followUp(text) {
    const t = String(text || "").trim();
    const wordsN = t.split(/\s+/).length;
    if (!t || wordsN > 10) return null;
    const lead = FOLLOW_START.exec(t);
    const rest = lead ? t.slice(lead[0].length).trim() : t;
    const restPlain = rest.replace(/[?!.]+\s*$/, "").trim();
    // 1. The last what-if: a number, more, yearly or monthly, a place.
    if (memory.calc && memory.topic === "quote") {
      const money = /\b(?:yearly|annual(?:ly)?|a year|per year|per annum|monthly|a month|per month)\b/i.test(rest);
      const bareNumber = /^(?:for |with |at |to )?(\d{1,4}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty)\s*$/i.exec(restPlain);
      const bareOrdinal = /^(?:a |the |an )?(\d{1,3}(?:st|nd|rd|th)|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth)\s*(?:one)?\s*$/i.exec(restPlain);
      if (lead && bareOrdinal) return { text: `a ${bareOrdinal[1]} ${memory.calc.pharmacy ? "pharmacy" : "location"} how much`, calc: memory.calc };
      const moreNoNoun = /\b(\d{1,4}|one|two|three|four|five|six|seven|eight|nine|ten|another|a few) more\b(?!\s+(?:\w+\s+)?(?:fridges?|freezers?|units?|sensors?|coolers?|locations?|sites?|restaurants?|cafes?|cafés?|shops?|stores?|pharmac\w*|branch\w*|cellars?|chillers?|walk-?ins?))/i;
      const counted = new RegExp(`\\b(?:\\d+|one|two|three|four|five|six|seven|eight|nine|ten|another|a|an)\\s+(?:more\\s+)?(?:\\w+\\s+)?(?:${CALC_PLACE}|${CALC_UNIT})\\b`, "i").test(rest);
      const placeHere = (() => { const dd = own(); return dd ? placesIn(rest, dd).length > 0 : false; })();
      const bareMoney = /^(?:paid |paying |billed |pay )?(?:yearly|annual(?:ly)?|monthly|per year|a year|per month|a month|by the year|by the month)$/i.test(restPlain);
      // 3.55.0: one count changed ("and if that 4th site had 14 instead",
      // "what if the second had 13", "with 12 each", "5 of them"), or the
      // figure just given asked for by the year ("what would that be paid annually").
      const edit = /\b(?:it|that one|that site|that location|the new one)\b(?:'s| had| has| have| with| gets?| got| was| is)+ (?:about |only |just )?(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty)\b|\bmake (?:the |that )?(?:\d+(?:st|nd|rd|th)|first|second|third|fourth|fifth|last)\b|\b(?:\d+(?:st|nd|rd|th)|first|second|third|fourth|fifth|sixth|seventh|eighth|last)\b(?: (?:\w+ )?(?:site|location|shop|store|cafe|café|restaurant|branch|pub|bar|bakery|place|kitchen|one))?(?: one)? (?:had|has|have|with|gets?|got|was|is|having|needs?)\b|\b(?:one|1) of (?:them|the \w+)\b[^?]*\b(?:had|has|with|got)\b|\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty) (?:each|apiece)\b|\b(?:\d+|two|three|four|five|six|seven|eight|nine|ten) of them\b/i.test(rest);
      const makeIt = /^\s*(?:ok(?:ay)?,? |so |actually,? )?(?:make (?:that|it)|change (?:that|it) to|say) (?:\d+|two|three|four|five|six|seven|eight|nine|ten)\b/i.test(t);
      const fresh = !lead && /\b(?:add|adding|open|opening|another|new)\b/i.test(rest) && !/\binstead\b|\bthat\b|\bit\b/i.test(rest);
      if (((edit || makeIt) && !fresh && t.split(/\s+/).length <= 12) || (money && /\b(?:that|it|this|those|them|the total)\b/i.test(rest) && !/\b(?:trial|calls?|texts?|sensors? cost)\b/i.test(rest))) {
        return { text: `${restPlain}${money || /\b(?:how much|cost|price|pay|bill)\b/i.test(restPlain) ? "" : " how much"}`, calc: memory.calc };
      }
      if ((lead || bareMoney || bareNumber) && (money || bareNumber || moreNoNoun.test(rest) || counted || placeHere)
        && !/\b(?:who|why|when|where|how long|food|safe|wait|limit|call|text|sensor brand|trial (?:end|over))\b/i.test(rest)) {
        const noun = memory.calc.kind === "units" ? "units" : (memory.calc.pharmacy ? "pharmacies" : "locations");
        let q = restPlain;
        // 3.55.0: "and 8 more there?": there is the place the last what-if named.
        const ddThere = own();
        const placeBefore = ddThere && /\bthere\b/i.test(q) ? placesIn(memory.text || "", ddThere) : [];
        if (placeBefore.length === 1) q = q.replace(/\b(?:at |in )?there\b/i, `at ${shortPlace(placeBefore[0])}`);
        if (bareNumber) q = `${bareNumber[1]} ${noun}`;
        else q = q.replace(moreNoNoun, (m) => `${m} ${noun}`);
        return { text: `${q}${money || /\b(?:how much|cost|price|pay|bill)\b/i.test(q) ? "" : " how much"}`, calc: memory.calc };
      }
    }
    // 3.55.0: "and for a freezer?" after a limit: the same question, of the other kind.
    if (memory.text && /^(?:limits|limitnow|wait|speed|celsius)$/.test(String(memory.topic)) && kindFollow32(t)) {
      const want = /freez/i.test(t) ? "freezer" : "fridge";
      const other = want === "freezer" ? "fridge" : "freezer";
      const q = memory.text.replace(new RegExp(`\\b${other}(s?)\\b`, "gi"), `${want}$1`);
      if (q !== memory.text) return { text: q };
    }
    // 2. A person: "what did she do", "whats her number", "and ade's?".
    if (ownPage && signedIn()) {
      const named = peopleIn(rest);
      if (memory.person && !named.length && PERSON_PRONOUN.test(t) && wordsN <= 7 && !/\b(?:they|them|their)\b/i.test(t) && PERSON_TOPICS.test(String(memory.topic))) {
        const p = memory.person;
        const q = t.replace(/\b(?:her|his|their)\s+(?=[a-z])(?!own\b)/gi, `${p}'s `).replace(/\b(?:she|he|they|her|him|them|hers)\b/gi, p);
        return { text: q };
      }
      if (lead && named.length === 1 && memory.text) {
        const before = peopleIn(memory.text);
        if (before.length === 1 && before[0] !== named[0] && wordsN <= 5) {
          const re = new RegExp(`\\b${before[0]}(?:'|’)?s?\\b`, "i");
          const poss = new RegExp(`\\b${before[0]}(?:'|’)s\\b|\\b${before[0]}s\\b`, "i").test(memory.text);
          return { text: memory.text.replace(re, poss ? `${named[0]}'s` : named[0]) };
        }
      }
      // 3. A unit: "is it ok", "what's its limit".
      if (memory.unit && UNIT_TOPICS.test(String(memory.topic)) && UNIT_PRONOUN.test(t) && wordsN <= 7 && !unitsIn(rest).length && !/\bon it\b|\bfix(?:ed)? it\b|\bit'?s fixed\b/i.test(t)
        && /\b(?:ok|okay|fine|alright|temp\w*|limit|reading|warm\w*|cold\w*|hot|degrees|working|doing|alert\w*|wait|safe|batter\w*|signal|online|offline)\b/i.test(t)
        && /^\s*(?:and\s+|so\s+)?(?:is (?:it|that one)|how(?:'s| is) it|what(?:'s| is) (?:it|its)|what's its|its|it's|has it|did it|was it|does it|what about it|how about it|is it still|how warm is it|how cold is it|what temp\w* is it)\b/i.test(t)) {
        const name = unitPhrase(memory.unit);
        const q = t.replace(/\b(?:its|it's)\s+(?=limit|temp|reading|wait|alert|batter)/i, `${name}'s `).replace(/\b(?:it|that one|this one|that fridge|that freezer|that unit|the same one)\b/i, name);
        if (q !== t) return { text: q };
      }
      // 3.54.0: "how long has it been like that", "since when", "who's on it".
      if (memory.unit && UNIT_TOPICS.test(String(memory.topic)) && wordsN <= 9 && !unitsIn(rest).length
        && /^\s*(?:and\s+|so\s+)?(?:how long(?:'s| has| have| is)|since when|when did|how warm|how cold|what (?:should|do) i do|is (?:the )?food)\b/i.test(t)
        && (/\b(?:it|it's|its|that|that one|like that|this|there|been|warm|over|out)\b/i.test(t) || /^\s*(?:and\s+)?since when\b/i.test(t))) {
        const name = unitPhrase(memory.unit);
        const q = t.replace(/\b(?:its|it's)\s+(?=limit|temp|reading|wait|alert|batter)/i, `${name}'s `).replace(/\b(?:it|that one|this one|that fridge|that freezer|that unit|the same one)\b/i, name);
        if (q !== t) return { text: q };
        if (/\bhow long\b|\bsince when\b/i.test(t)) return { text: `how long has ${name} been out of range` };
      }
      // 4. Another place or unit, in the last question's place.
      if (lead && memory.text) {
        const dd = own();
        const placesNow = dd ? placesIn(rest, dd) : [];
        const before = dd ? placesIn(memory.text, dd) : [];
        const unitWords = UNIT_WORDS.test(rest) || unitsIn(rest).length > 0;
        if (placesNow.length === 1 && !unitWords && wordsN <= 6) {
          if (before.length === 1 && before[0] !== placesNow[0]) {
            const span = placeSpan(memory.text, before[0]);
            if (span) return { text: `${memory.text.slice(0, span.at)}${shortPlace(placesNow[0])}${memory.text.slice(span.at + span.len)}` };
          }
          if (!before.length && unitsIn(memory.text).length) return { text: `${memory.text.replace(/[?!.]+\s*$/, "")} at ${shortPlace(placesNow[0])}` };
        }
        if (unitWords && !placesNow.length && memory.place && /^(?:status|reading|limitnow)$/.test(String(memory.topic)) && wordsN <= 7) {
          return { text: `${restPlain} at ${shortPlace(memory.place)}` };
        }
        if (unitWords && /^(?:status|reading|limitnow)$/.test(String(memory.topic))) return { text: restPlain };
      }
    }
    return null;
  }

  // "Does it phone the owner or the whole team" is about who (3.53.0).
  const WHO_EITHER = /\b(?:owner|whole team|everyone|everybody|all of us|the team|just me|only me|one person|whoever|the person on call|just the|only the)\b/i;
  // A follow-up to a what-if is the what-if's (the submit handler marks it).
  const forcedQuote = (t) => Boolean(asking && asking.forced === "quote" && (sameLabel(t, asking.text) || sameLabel(t, politeStrip(asking.text))));
  // Units counted with a plan or a price asked ("café with 3 fridges and
  // a freezer, which plan?"): the price for all of them, not the first count.
  const UNIT_QUOTE_MONEY = /\bho?w much\b|\bcosts?\b|\bprices?\b|\bpricing\b|\bpay\b|\bmonthly\b|\ba month\b|\bper month\b|\bfees?\b|\bquote\b|\b(?:which|what) plan\b|\bplan (?:do|should|would|for|is)\b|\bstarter\b|\bgrowth\b|\bcheapest\b|\btotal\b|\bbill\b|\bper year\b|\byearly\b|\bannual\w*/i;
  const unitQuoteAsked = (t) => {
    const text = String(t || "");
    if (!UNIT_QUOTE_MONEY.test(text) || !unitTotal(text)) return false;
    if (NONFRIDGE_ASK.test(text) && !/\bho?w much\b|\bcosts?\b|\bprices?\b|\bpay\b|\bmonthly\b|\ba month\b|\btotal\b/i.test(text)) return false;
    if (/\bcheap(?:er|est)\b|\b(?:an?|one) (?:extra|additional|more)\b|\bone more\b|\banother (?:fridge|freezer|unit|sensor)\b|\bover the (?:limit|allowance)\b|\bpast the (?:limit|allowance|10)\b/i.test(text) && !/\b(?:caf[eé]|restaurant|shop|bar|pub|bakery|deli|kitchen|truck|place|store)s?\b/i.test(text)) return false;
    if (/\bhow many\b|\bper (?:fridge|freezer|sensor|unit)\b|\btrial\b[^?]*\b(?:more than|take|allow|cover|hold|limit)\b|\b\d+(?:st|nd|rd|th) (?:fridge|freezer|unit|sensor)\b|\bin (?:pounds|euros?|gbp|eur)\b|\bcalls?\b|\bphon\w*|\bring\b|\bsensors? (?:cost|price)\b|\bcost of (?:a |the )?sensors?\b/i.test(text)) return false;
    // The account's own units are the what-if's (calcAsked), not a new estate.
    return !(ownPage && signedIn() && /\b(?:my|our|we|us)\b/i.test(text) && !/\b(?:a|an|one|two|\d+) (?:\w+ )?(?:caf[eé]s?|restaurants?|shops?|bars?|pubs?|bakery|bakeries|delis?|kitchens?|food trucks?|pizza places?)\b/i.test(text));
  };
  // ---------------------------------------------------------------- synonyms (3.53.0)
  //
  // Near wordings routed as one: the team's size, the whole alert list,
  // what happened on a past alert, a call back, a bare unit or place name.
  const TEAM_SIZE_ASK = /\bhow big is (?:my|our|the) (?:team|alert list|staff)\b|\b(?:team|alert list|staff) size\b|\bsize of (?:my|our|the) (?:team|alert list|text list|staff)\b|\bhow many (?:folks|guys|bodies|names)\b[^?]*\b(?:team|account|list)\b|\bhead ?count\b|\bstaff count\b|\b(?:number|count) of (?:people|staff|users|members)\b|\bhow many (?:people|ppl|staff|users|members|of us|persons)\b[^?]*\b(?:team|account|alert list|alerts?|log ?in|sign in|texts?|texted)\b|\bhow many (?:are )?on (?:the|my|our) (?:alert list|team|account)\b|\bhow many (?:people|users|staff) (?:have|has) access\b/i;
  const teamSizeAsked = (t) => ownPage && signedIn() && TEAM_SIZE_ASK.test(String(t || "")) && !/\bcan\b|\bcould\b|\bmay\b|\ballowed\b|\bmax\w*\b|\blimit\b|\bper (?:alert|text)\b|\bfor one alert\b|\b(?:were|was|got|have been|has been|did)\b|\babout (?:the|that|this)\b/i.test(String(t || ""));
  // A unit named whose alert is closed ("who closed the old mill freezer alert").
  function closedOnNamed(t) {
    const dd = own();
    if (!dd) return false;
    const named = unitsIn(t);
    return named.length > 0 && (dd.incidents || []).some((i) => i && i.state === "resolved" && named.some((u) => u.sensor_id === i.sensor_id));
  }
  // A day or a period ("on Tuesday", "this evening", "earlier this week")
  // is the week's list, not one alert's story.
  const PERIOD_WORDS = /\b(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|today|today's|tonight|yesterday|yesterday's|this (?:morning|afternoon|evening|week|month)|this evening's|earlier|last night|last week|overnight)\b/i;
  const PAST_ASK = /^\s*(?:so\s+)?what happened\b(?!\s+if\b)|\bwhat did ([a-z][a-z'’-]+) do\b|\bhow did ([a-z][a-z'’-]+) (?:handle|deal with|sort|manage|respond to|fix|close|answer)\b|\bhow (?:was|did) (?:the |that |our )?(?:last |latest |previous )?(?:alert|alarm|incident|one)(?: get)? (?:handled|dealt with|closed|sorted|resolved)\b|\b(?:last|latest|most recent|previous) (?:alert|alarm|incident)\b[^?]*\b(?:what happened|who|how|closed|handled|dealt|when)\b|\bwhen was the (?:last|latest|most recent|previous) (?:alert|alarm|incident)\b[^?]*\b(?:and|what happened|how|who)\b|^\s*(?:the )?(?:last|latest|most recent|previous) (?:alert|alarm|incident)\s*[,?.!]*\s*(?:what happened)?\s*[?.!]*\s*$/i;
  const pastAsked30 = (t) => ownPage && signedIn() && PAST_ASK.test(String(t || "")) && !/\bwhat happened if\b|\bwhat happens\b/i.test(String(t || "")) && !PERIOD_WORDS.test(String(t || ""))
    && (() => { const m = /\b(?:what did ([a-z][a-z'’-]+) do|how did ([a-z][a-z'’-]+) (?:handle|deal with|sort|manage|respond to|fix|close|answer))\b/i.exec(String(t || "")); return !m || knownPeople().has(String(m[1] || m[2]).toLowerCase()); })();
  const CALLBACK_ASK = /\b(?:call|ring|phone)\w* (?:me|us) back\b|\bcall-?backs?\b|\bring-?backs?\b|\b(?:can|could|will|would) (?:a person|a human|someone|somebody|sales|support|a rep\w*|your team|a member of (?:staff|your team)) (?:call|ring|phone) (?:me|us)\b(?! (?:if|when|at|in|during|overnight)\b)|\b(?:speak|talk) (?:to|with) (?:someone|somebody|a person|a human|sales|support)\b[^?]*\b(?:phone|call)\b|\b(?:phone |telephone )?number (?:i|we) can (?:call|ring)\b|\b(?:a )?call from (?:sales|support|someone|a person|you)\b|\b(?:get|have) (?:someone|somebody|sales|a person) (?:call|ring|phone)\b|\bphone (?:you|support|sales)\b/i;
  const callbackAsked = (t) => CALLBACK_ASK.test(String(t || "")) && !/\bfridge\b|\bfreezer\b|\balert\b(?! (?:me|us) back)|\bon call\b|\bnobody answers\b/i.test(String(t || ""));
  // A unit or a place named with nothing else asked ("frezer harbersid",
  // "blast chiller commissary?", "harbourside bar fridge"): what it reads now.
  const BARE_FILLER = new Set(["temperature", "temp", "reading", "readings", "status", "ok", "okay", "fine", "now", "please", "the", "at",
    "in", "of", "how", "is", "what", "what's", "whats", "and", "its", "it's", "current", "currently", "today", "check", "show", "me", "tell", "doing",
    "my", "our", "a", "an", "for", "on", "there", "here", "still", "hows", "how's", "reading", "level"]);
  function bareNameAsked(t) {
    if (!(ownPage && signedIn())) return false;
    const text = String(t || "").replace(/\bright now\b/gi, "now");
    const dd = own();
    if (!dd || !(namedNow(text) || placeNamedNow(text))) return false;
    const units = Array.isArray(dd.sensors) ? dd.sensors : [];
    const known = new Set([].concat(...units.map((u) => wordsIn(`${u.location_name || ""} ${u.site_name || ""}`)),
      ...(Array.isArray(dd.sites) ? dd.sites : []).map((x) => wordsIn(x && x.name)),
      ["fridge", "freezer", "cooler", "chiller", "walk", "walkin", "display", "unit", "cabinet", "refrigerator", "all", "every", "temperature"]));
    const toks = text.toLowerCase().replace(/[?!.,;:]/g, " ").split(/\s+/).filter(Boolean);
    if (toks.length > 8 || foodNamed(text) || /\b(?:should|ideal|recommend\w*|supposed|meant|correct|best|right temp\w*|right (?:limit|setting))\b/i.test(text)) return false;
    const digitsOk = UNIT_NUMBER.test(text);
    const fits = toks.every((w) => BARE_FILLER.has(w) || (/^\d{1,2}$/.test(w) && digitsOk) || known.has(stemWord(w)) || (wordsIn(w).length > 0 && wordsIn(w).every((x) => known.has(x))));
    // A unit word or a place, or two of a unit's own words ("dessert display").
    const named = toks.filter((w) => !BARE_FILLER.has(w) && !/^\d+$/.test(w));
    return fits && (UNIT_WORDS.test(text) || placeNamedNow(text) || named.length >= 2);
  }
  // "Freezer 2", "walk-in freezer no. 3": the unit with that number in its
  // name, or {unknown} when no unit asked about has it.
  const UNIT_NUMBER = /\b(?:fridges?|freezers?|coolers?|chillers?|walk-?ins?|displays?|cabinets?|units?|number|no\.?|#)\s*#?(\d{1,2})\b(?!\s*(?:°|degrees?\b|f\b|c\b|%|am\b|pm\b|hours?\b|minutes?\b|more\b|units?\b|fridges?\b|freezers?\b|sites?\b|locations?\b))/i;
  function byNumber(text, named) {
    const m = UNIT_NUMBER.exec(String(text || ""));
    if (!m || !named.length) return null;
    const n = m[1];
    const hit = named.filter((u) => new RegExp(`(?:^|\\D)${n}(?:\\D|$)`).test(String(u.location_name || "").replace(/^[^/]*\/\s*/, "")));
    return hit.length ? { units: hit } : { unknown: true, n };
  }

  // ---------------------------------------------------------------- round 32 (3.55.0): an estate read whole
  //
  // "2 shops, one has 3 fridges the other 12, price?" was priced as 3
  // fridges, and "3 sites now + 2 new ones with 8 fridges each" as 24 at
  // the owner's 3: each wording a parser of its own had missed. So an
  // estate is read once, in one place, as a list of locations with a
  // count at each (null where none was said): a header ("2 shops", "3
  // sites now"), locations named by an anchor ("one has 3", "the other
  // 12", "the first has 4", "soho has 4", "site 1: 3 fridges", "a cafe
  // with 3"), a count before its anchor ("3 at one and 12 at the other"),
  // a list ("with 3 and 12 fridges", "10 fridges and 11 fridges"), groups
  // ("three with 6 and one with 14", "the others have 5 each") and
  // additions ("+ 2 new ones with 8 each", "plus 1 more"). Signed in, an
  // addition to "the 3 sites we have now" starts from the account's own
  // units. tests/test_round32_estimate_grid.py holds the whole of it to
  // pricing.quote_monthly over hundreds of generated wordings.
  const EST_UNIT = /^(?:fridges?|freezers?|coolers?|units?|sensors?|refrigerators?|chillers?|walk-?ins?|appliances?|cabinets?|displays?|cellars?|reach-?ins?|fridge-?freezers?|probes?)$/;
  const EST_PLACE = /^(?:locations?|sites?|restaurants?|stores?|shops?|caf[eé]s?|coffee-?shops?|kitchens?|branch(?:es)?|outlets?|venues?|pubs?|bars?|diners?|bakeries|bakery|delis?|bistros?|pizzerias?|pharmac(?:y|ies)|places?|trucks?|vans?|canteens?|hotels?|clubs?|stalls?|kiosks?|eateries|eatery|premises|butchers?|grocer(?:y|ies|s)?|takeaways?|ones?)$/;
  const EST_ADJ = /^(?:small|smaller|big|bigger|large|larger|little|busy|more|extra|new|walk-?in|chest|upright|display|reach-?in|glass|wine|beer|drinks?|ice-?cream|under-?counter|commercial|prep|additional|separate|different|other|main|tiny|huge|coffee|pizza|sandwich|juice)$/;
  const EST_NUM_WORDS = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13,
    fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50 };
  const EST_ORDINAL = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10 };
  const EST_HAS = /^(?:has|have|with|having|holds?|contains?|runs?|got|needs?|uses?|gets?|had|wants?)$/;
  const EST_STOP = /^(?:we|i|it|they|you|that|which|who|each|every|all|both|them|there|he|she|also|now|currently|still|just|only|and|or|but|plus|to|so|if|then|what|how|much|price|cost|would|will|do|does|is|are|be|me|us|my|our|your|their|its|this|these|those|a|an|the|one|other|another|in|at|for|of|on|by|per|about|around|approx|roughly|total|altogether|together|time|month|year|day|week|today|tomorrow)$/;
  function estTokens(text) {
    let s = ` ${String(text || "").toLowerCase().replace(/[’]/g, "'")} `;
    s = s.replace(/\bhalf a dozen\b/g, " 6 ").replace(/\b(?:a )?dozen\b/g, " 12 ").replace(/\ba (?:couple|pair) of\b/g, " 2 ")
      .replace(/(\d)\s*\/\s*(?=\d)/g, "$1 and ")
      .replace(/\$\s?\d[\d,]*(?:\.\d+)?/g, " _money ")
      .replace(/-?\d+(?:[.,]\d+)?\s*(?:%|percent\b|°\s*[cf]?\b|°|degrees?\b|deg\b)/g, " _value ")
      .replace(/-?\b\d+(?:\.\d+)?[cf]\b/g, " _value ")
      .replace(/\b\d+\s*(?:minutes?|mins?|hours?|hrs?|days?|weeks?|months?|years?|yrs?|am|pm|o'?clock)\b/g, " _time ")
      .replace(/\b\d+\.\d+\b/g, " _value ")
      .replace(/\b(\d+)(?:st|nd|rd|th)\b/g, " #$1 ")
      .replace(/\b(first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth)\b/g, (m) => ` #${EST_ORDINAL[m]} `)
      .replace(/'s got\b|'ve got\b|\bhas got\b|\bhave got\b/g, " has ").replace(/\b(?:one|other)'s\b/g, (m) => `${m.slice(0, -2)} has`)
      .replace(/\b(two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty)\b/g, (m) => ` ${EST_NUM_WORDS[m]} `)
      .replace(/(\d)\s*\+\s*(?=\d)/g, "$1 and ").replace(/\+/g, " plus ")
      .replace(/\s[-–—]+\s|[,;:()!?–—]|\.(?!\d)/g, " , ")
      .replace(/\brespectively\b/g, " ")
      .replace(/\banother (?:one|1)\b/g, " 1 more ").replace(/\b(open|opening|add|adding|plus|buy|buying)\s+another\b(?=\s+\w+\s+(?:with|having)\s+\d)/g, "$1 1 more");
    const t = s.split(/\s+/).filter(Boolean);
    // "one" and "a" before a unit word are the number 1 ("one fridge", "a freezer").
    for (let k = 0; k < t.length; k += 1) {
      if ((t[k] === "one" || t[k] === "a" || t[k] === "an" || t[k] === "single") && (EST_UNIT.test(t[k + 1] || "") || (EST_ADJ.test(t[k + 1] || "") && EST_UNIT.test(t[k + 2] || "")))) t[k] = "1";
      // "camden has one": a count of one, not a location.
      else if (t[k] === "one" && /^(?:has|have|had|with|having|got|just|only)$/.test(t[k - 1] || "") && !EST_HAS.test(t[k + 1] || "") && !/^(?:of|is|more|new|extra)$/.test(t[k + 1] || "") && !EST_PLACE.test(t[k + 1] || "")) t[k] = "1";
    }
    return t;
  }
  const estNum = (w) => (/^\d{1,4}$/.test(String(w || "")) ? Number(w) : null);
  // Index of the unit word after k (over up to two describing words), or -1.
  function estUnitAt(t, k) {
    for (let j = k + 1, n = 0; j < t.length && n < 3; j += 1, n += 1) {
      if (EST_UNIT.test(t[j])) return j;
      if (!EST_ADJ.test(t[j])) return -1;
    }
    return -1;
  }
  // Index of the place word after k (over describing words, or one other
  // word: "2 coffee shops", "2 pizza places"), or -1.
  function estPlaceAt(t, k) {
    for (let j = k + 1, n = 0; j < t.length && n < 3; j += 1, n += 1) {
      if (EST_PLACE.test(t[j]) && !/^ones?$/.test(t[j])) return j;
      if (EST_UNIT.test(t[j]) || t[j] === "," || estNum(t[j]) !== null || /^(?:with|has|have|and|at|in|for|of|each|now|more|new)$/.test(t[j])) {
        if (!(t[j] === "more" || t[j] === "new")) return -1;
      }
    }
    return -1;
  }
  const EST_ANCHOR_WORD = /^(?:one|other|others|another|#\d+|last|rest)$/;
  // An estate from the words: {sites: [{n, idx, add, group}], header,
  // relNow, listed, anchors} or null when no estate is described.
  function estParse(text) {
    const t = estTokens(text);
    const segs = [];      // {n: count or null, idx: ordinal or null, add: bool, k: how many locations (group), each: bool, rest: bool}
    let header = null;    // {n, at, group: each count or null, now: bool}
    let pending = [];     // unit counts seen before their anchor
    let cur = null;       // the location being described ("one has ...")
    let unitWords = [];   // the nouns of the unit counts, for a list
    let numbersSeen = 0;
    let k = 0;
    const open = (seg) => { segs.push(seg); cur = seg; pending = []; return seg; };
    const addTo = (seg, n) => { seg.n = (seg.n || 0) + n; };
    // "with 8 fridges each", "each with 8", "8 each", "8 at each": the count at
    // each of a group starting at j, or null; sets k past it.
    const eachAfter = (j) => {
      let i = j;
      if (t[i] === ",") i += 1;
      if (t[i] === "each" && EST_HAS.test(t[i + 1] || "") && estNum(t[i + 2]) !== null) { const n = estNum(t[i + 2]); const u = estUnitAt(t, i + 2); k = (u >= 0 ? u : i + 2) + 1; return n; }
      if (EST_HAS.test(t[i] || "") || t[i] === "of") {
        if (t[i] === "of") i += 1;
        if (/^(?:about|around|roughly|approximately|maybe)$/.test(t[i + 1] || "")) i += 1;
        const n = estNum(t[i + 1]);
        if (n === null) return null;
        const u = estUnitAt(t, i + 1);
        const after = u >= 0 ? u + 1 : i + 2;
        if (/^(?:each|apiece)$/.test(t[after] || "") || (/^(?:at|in)$/.test(t[after] || "") && t[after + 1] === "each") || /^(?:per)$/.test(t[after] || "")) {
          k = after + (t[after] === "per" || t[after] === "at" || t[after] === "in" ? 2 : 1); return n;
        }
        return null;
      }
      const n = estNum(t[i]);
      if (n !== null) {
        const u = estUnitAt(t, i);
        const after = u >= 0 ? u + 1 : i + 1;
        if (/^(?:each|apiece)$/.test(t[after] || "") || (/^(?:at|in)$/.test(t[after] || "") && t[after + 1] === "each")) { k = after + (t[after] === "each" || t[after] === "apiece" ? 1 : 2); return n; }
      }
      return null;
    };
    // A count straight after an anchor ("one has 3 fridges", "with 12",
    // "the other 12"): adds the number at j to the open location.
    while (k < t.length) {
      const w = t[k];
      const n = estNum(w);
      if (n !== null) {
        numbersSeen += 1;
        const place = estPlaceAt(t, k);
        const prev = t[k - 1] || "";
        const unitAt = estUnitAt(t, k);
        // "2 new ones", "2 more sites", "3 more": locations added.
        const moreAt = (t[k + 1] === "more" || t[k + 1] === "new" || t[k + 1] === "extra" || t[k + 1] === "additional" || t[k + 1] === "further")
          && (k + 2 >= t.length || EST_PLACE.test(t[k + 2]) || /^(?:,|and|later|next|soon|in|this|with|each|plus|then|what|how|price|cost|now|opening|coming|planned|on|to|due|after|would|will|that|so)$/.test(t[k + 2]) || estPlaceAt(t, k + 1) >= 0);
        const addVerb = /^(?:add|adding|added|open|opening|opened|plus|another|and|then|buy|buying|build|building)$/.test(prev) || (prev === "," && /^(?:plus|and)$/.test(t[k - 2] || ""));
        if (unitAt < 0 && (moreAt || (place >= 0 && (addVerb || /^(?:new|more|extra|additional)$/.test(t[k + 1] || ""))) || (/^ones?$/.test(t[k + 1] || "") && addVerb))) {
          let j = place >= 0 ? place + 1 : k + 2;
          if (t[j] === "ones" || t[j] === "one") j += 1;
          if (j === k + 2 && /^(?:ones?)$/.test(t[k + 2] || "")) j = k + 3;
          if (/^(?:later|soon|next|this|in)$/.test(t[j] || "")) { j += 1; if (/^(?:year|month|week|spring|summer|autumn|fall|winter)$/.test(t[j] || "")) j += 1; }
          k = j;
          const each = eachAfter(j);
          const seg = { n: null, idx: null, add: true, k: n, each: each !== null };
          if (each !== null) seg.n = each;
          else if (EST_HAS.test(t[k] || "") && estNum(t[k + 1]) !== null && n === 1) {
            seg.n = estNum(t[k + 1]); const u = estUnitAt(t, k + 1); k = (u >= 0 ? u : k + 1) + 1;
            while (t[k] === "and" && estNum(t[k + 1]) !== null && estUnitAt(t, k + 1) >= 0) { seg.n += estNum(t[k + 1]); k = estUnitAt(t, k + 1) + 1; }
          }
          segs.push(seg); cur = seg.n === null && n === 1 ? seg : null; pending = [];
          continue;
        }
        // "2 shops", "3 sites now": the header; "with 8 each" makes it a group.
        if (place >= 0 && unitAt < 0 && prev !== "#" && !/^(?:site|location|shop|store|branch)$/.test(prev)) {
          const of = t[place + 1] === "of" && /^(?:them|which|those)$/.test(t[place + 2] || "");
          if (header === null && !of) {
            header = { n, at: k, group: null, now: false };
            k = place + 1;
            if (/^(?:now|currently|today|already|at|at present)$/.test(t[k] || "")) { header.now = true; k += 1; }
            let each = eachAfter(k);
            // ", all with 4 fridges", "all have 4": the same at each.
            if (each === null && (t[k] === "all" || (t[k] === "," && t[k + 1] === "all"))) {
              const j = t[k] === "all" ? k + 1 : k + 2;
              if ((EST_HAS.test(t[j] || "") || t[j] === "of") && estNum(t[j + 1]) !== null) { each = estNum(t[j + 1]); const u = estUnitAt(t, j + 1); k = (u >= 0 ? u : j + 1) + 1; if (/^(?:each|apiece)$/.test(t[k] || "")) k += 1; }
            }
            if (each !== null) header.group = each;
            cur = null;
            continue;
          }
          // A second count of places: a group of those ("and 2 shops with 6 each").
          k = place + 1;
          const each = eachAfter(k);
          segs.push({ n: each, idx: null, add: addVerb, k: n, each: each !== null });
          cur = null; pending = [];
          continue;
        }
        // "three with 6 fridges", "4 of them with 6", "2 have 5 each".
        if (unitAt < 0 && header && n <= header.n && (EST_HAS.test(t[k + 1] || "") || (t[k + 1] === "of" && /^(?:them|which|those)$/.test(t[k + 2] || "")))) {
          let j = k + 1;
          if (t[j] === "of") j += 2;
          if (EST_HAS.test(t[j] || "") && estNum(t[j + 1]) !== null) {
            const m = estNum(t[j + 1]);
            const u = estUnitAt(t, j + 1);
            k = (u >= 0 ? u : j + 1) + 1;
            if (/^(?:each|apiece)$/.test(t[k] || "")) k += 1;
            open({ n: m, idx: null, add: false, k: n, each: true });
            cur = null;
            continue;
          }
        }
        // "3 fridges at one", "12 in the other": a count before its anchor.
        const after = unitAt >= 0 ? unitAt + 1 : k + 1;
        let a = after;
        if (/^(?:at|in|for)$/.test(t[a] || "")) {
          a += 1;
          if (/^(?:the|our|my)$/.test(t[a] || "")) a += 1;
          if (EST_ANCHOR_WORD.test(t[a] || "") && !(t[a] === "one" && EST_UNIT.test(t[a + 1] || ""))) {
            const anchor = t[a];
            const idx = /^#\d+$/.test(anchor) ? Number(anchor.slice(1)) : null;
            const seg = { n: pending.reduce((x, y) => x + y, 0) + n, idx, add: false, k: 1, each: false };
            segs.push(seg); pending = []; cur = null;
            if (unitAt >= 0) unitWords.push(t[unitAt]);
            k = a + 1;
            if (EST_PLACE.test(t[k] || "")) k += 1;
            if (t[k] === "one") k += 1;
            continue;
          }
        }
        // A plain count: to the location being described, else waiting.
        if (unitAt >= 0) unitWords.push(t[unitAt]);
        if (cur && (unitAt >= 0 || EST_HAS.test(prev) || /^(?:about|around|other|#\d+|one|another|,|and|just|only)$/.test(prev) || EST_ANCHOR_WORD.test(prev))) addTo(cur, n);
        else if (unitAt >= 0) pending.push(n);
        else if (/^(?:and|,)$/.test(prev) && pending.length && /^(?:and|,|$)/.test(t[k + 1] || "")) pending.push(n);
        else if (/^(?:with)$/.test(prev) && header) pending.push(n);
        else if (header && /^(?:,|and)$/.test(prev) && /^(?:,|and)$/.test(t[k + 1] || "")) pending.push(n);
        else if (/^(?:and|,)$/.test(prev) && pending.length === 0 && unitAt < 0 && /^(?:and)$/.test(t[k + 1] || "") ) pending.push(n);
        k = unitAt >= 0 ? unitAt + 1 : k + 1;
        continue;
      }
      // Anchors that start a location's description.
      const prevW = t[k - 1] || "";
      const afterPrep = /^(?:at|in|for|to|of)$/.test(prevW) || (prevW === "the" && /^(?:at|in|for)$/.test(t[k - 2] || ""));
      if (!afterPrep) {
        // "the other 2 have 4 each", "the others have 5 each", "the rest 5 each".
        if ((w === "other" || w === "remaining") && estNum(t[k + 1]) !== null && estUnitAt(t, k + 1) < 0) {
          const g = estNum(t[k + 1]);
          let j = k + 2;
          if (EST_PLACE.test(t[j] || "")) j += 1;
          if (EST_HAS.test(t[j] || "")) j += 1;
          const m = estNum(t[j]);
          if (m !== null) {
            const u = estUnitAt(t, j);
            k = (u >= 0 ? u : j) + 1;
            if (/^(?:each|apiece)$/.test(t[k] || "")) k += 1;
            segs.push({ n: m, idx: null, add: false, k: g, each: true }); cur = null; pending = [];
            continue;
          }
        }
        if (w === "others" || w === "rest" || (w === "other" && /^(?:ones|sites|locations|shops|places)$/.test(t[k + 1] || ""))) {
          let j = k + 1;
          if (/^(?:ones|sites|locations|shops|places|of)$/.test(t[j] || "")) j += 1;
          if (t[j] === "them") j += 1;
          if (EST_HAS.test(t[j] || "") || t[j] === "are" || t[j] === "at") j += 1;
          const m = estNum(t[j]);
          if (m !== null) {
            const u = estUnitAt(t, j);
            k = (u >= 0 ? u : j) + 1;
            if (/^(?:each|apiece)$/.test(t[k] || "")) k += 1;
            segs.push({ n: m, idx: null, add: false, k: null, each: true, rest: true }); cur = null; pending = [];
            continue;
          }
        }
        // "one has", "the other 12", "another with 8", "the first has",
        // "a second shop with 6", "one cafe with 2", "one of them has 12".
        const ord = /^#(\d+)$/.exec(w);
        const isOne = w === "one" && !/^(?:more|new|extra|of)$/.test(t[k + 1] || "") ;
        const oneOf = w === "one" && t[k + 1] === "of" && /^(?:them|which|those|the)$/.test(t[k + 2] || "");
        if ((isOne || oneOf || w === "other" || w === "another" || ord || w === "last") && !(ord && estUnitAt(t, k - 1) === k + 1 - 1 + 0 && EST_UNIT.test(t[k + 1] || ""))) {
          let j = k + 1;
          if (oneOf) j = k + 3;
          if (t[j] === "the" && oneOf) j += 1;
          if (EST_ADJ.test(t[j] || "") && EST_PLACE.test(t[j + 1] || "")) j += 1;
          if (EST_PLACE.test(t[j] || "")) j += 1;
          else if (j < t.length && !EST_HAS.test(t[j]) && estNum(t[j]) === null && t[j] !== "," && t[j] !== "is" && t[j] !== "one" && /^[a-z'-]+$/.test(t[j]) && EST_HAS.test(t[j + 1] || "")) j += 1;
          if (t[j] === "one") j += 1;
          if (t[j] === ",") j += 1;
          if (t[j] === "is" || t[j] === "at" || t[j] === "are") j += 1;
          if (EST_HAS.test(t[j] || "")) j += 1;
          if (/^(?:about|around|roughly|just|only|maybe)$/.test(t[j] || "")) j += 1;
          if (estNum(t[j]) !== null && !(ord && EST_UNIT.test(t[k + 1] || ""))) {
            // "except one with 16", "but one has 16": in place of one of a group.
            const except = /^(?:except|but|apart|save|besides)$/.test(prevW) || (prevW === "from" && t[k - 2] === "apart");
            open({ n: null, idx: ord ? Number(ord[1]) : null, add: false, k: 1, each: false, anchor: w, except });
            k = j;
            continue;
          }
        }
        // "soho has 4", "the bakery has 3", "site 1: 3 fridges", "site a has 5",
        // "location 1 has 12", "a cafe with 3", "our restaurant has 14".
        if (/^[a-z'-]+$/.test(w) && !EST_STOP.test(w) && !EST_UNIT.test(w)) {
          let j = k + 1;
          let label = false;
          if (EST_PLACE.test(w) && /^(?:[a-e]|[1-9]|one)$/.test(t[j] || "") && (EST_HAS.test(t[j + 1] || "") || t[j + 1] === "," || estNum(t[j + 1]) !== null)) { j += 1; label = true; }
          else if (/^[a-z'-]+$/.test(t[j] || "") && !EST_STOP.test(t[j]) && !EST_HAS.test(t[j]) && !EST_UNIT.test(t[j]) && EST_HAS.test(t[j + 1] || "")) j += 1;
          const subjOk = estNum(prevW) === null && prevW !== "#" && !/^(?:we|i|they|you)$/.test(prevW);
          const viaHas = EST_HAS.test(t[j] || "") && t[j] !== "with" || (t[j] === "with" && (/^(?:a|an|one|the|our|my|another)$/.test(prevW) || label));
          let m = null;
          let jj = j;
          if (viaHas) { jj = j + 1; if (/^(?:about|around|roughly|just|only)$/.test(t[jj] || "")) jj += 1; m = estNum(t[jj]); }
          else if (label && t[j] === ",") { jj = j + 1; m = estNum(t[jj]); }
          else if (label) { jj = j; m = estNum(t[jj]); }
          if (subjOk && m !== null && (EST_PLACE.test(w) || label || viaHas) && (label || /^(?:,|and|the|our|my|a|an|while|but|plus|whereas|another|^)$/.test(prevW) || k === 0)) {
            open({ n: null, idx: null, add: false, k: 1, each: false, anchor: w });
            k = jj;
            continue;
          }
        }
      }
      // A boundary: "and", ",", "while" keep the open location until the next anchor.
      k += 1;
    }
    return { t, segs, header, pending, unitWords, numbersSeen };
  }
  // The counts at each location, or null: {counts, listed (as said),
  // add (locations added to a header or to the account), base (the
  // account's own units used), fromScratch}.
  function est32(text) {
    const p = estParse(text);
    const { segs, header } = p;
    let pending = p.pending;
    const explicit = segs.filter((x) => !x.add);
    const adds = segs.filter((x) => x.add);
    // A list after a header: "2 sites: 10 fridges and 11 fridges", "2
    // shops with 3 and 12 fridges", "5 shops with 2, 3, 4, 5 and 12".
    let listed = null;
    if (header && !header.group && !explicit.length && pending.length >= 2 && pending.length === header.n) {
      const nouns = p.unitWords.map((w) => w.replace(/s$/, ""));
      const kinds = new Set(nouns);
      const oneNoun = nouns.length <= 1 || kinds.size === 1;
      if (oneNoun) listed = pending.slice();
    }
    // An addition alone, signed in ("if we open 2 new sites with 12 each"): to the account's own.
    const base = typeof baseEstate === "function" ? baseEstate() : null;
    const owned = base && base.length ? base.map((x) => x.count) : null;
    let counts = [];
    let rel = false;
    if (listed) counts = listed.slice();
    else {
      // The header's locations, by an ordinal or in turn, then groups.
      const H = header ? header.n : 0;
      const slots = [];
      const byIdx = explicit.filter((x) => x.idx);
      const inTurn = explicit.filter((x) => !x.idx && !x.rest && !x.except);
      const headerGroup = header && header.group !== null;
      if (headerGroup) { for (let i = 0; i < H; i += 1) slots.push(header.group); }
      inTurn.forEach((x) => { for (let i = 0; i < (x.k || 1); i += 1) slots.push(x.n); });
      explicit.filter((x) => x.except).forEach((x, i) => { if (slots.length > i) slots[slots.length - 1 - i] = x.n; else slots.push(x.n); });
      byIdx.sort((a, b) => a.idx - b.idx).forEach((x) => {
        const at = x.idx - 1;
        while (slots.length < at) slots.push(undefined);
        if (slots[at] === undefined) slots[at] = x.n; else slots.splice(at, 0, x.n);
      });
      const rest = explicit.find((x) => x.rest);
      const filled = slots.filter((x) => x !== undefined).length;
      if (rest && H > filled) { for (let i = filled; i < H; i += 1) slots.push(rest.n); }
      const given = slots.length;
      let room = Math.max(0, (headerGroup ? 0 : H) - given);
      if (header && !headerGroup && adds.length && !explicit.length && owned && (header.now || header.n === owned.length) && header.n === owned.length) {
        counts = owned.slice(); rel = true; room = 0;
      } else if (!header && adds.length && !explicit.length && owned && !/\b(?:clos\w*|shut\w*|drop\w*|sell|sold|without|lose|losing|get rid of|remove\w*|instead of)\b/.test(p.t.join(" "))) {
        counts = owned.slice(); rel = true;
      } else {
        counts = slots.map((x) => (x === undefined ? null : x));
        for (let i = 0; i < room; i += 1) counts.push(pending.length && !explicit.length && !adds.length ? null : null);
      }
      adds.forEach((x) => { for (let i = 0; i < (x.k || 1); i += 1) counts.push(x.n); });
    }
    // Only an estate with something the plain price can't read: two or more
    // locations with a count said for at least one of them, or locations added.
    const named = counts.filter((x) => x !== null).length;
    if (counts.length < 2) return null;
    if (!listed && !adds.length && explicit.length < 2 && !(explicit.length >= 1 && header) && !(header && header.group !== null && explicit.length)) return null;
    if (explicit.some((x) => x.except) && !(header && header.group !== null)) return null;
    if (!listed && !adds.length && explicit.length === 1 && header && explicit[0].k === header.n) return null;
    if (!named && !adds.length) return null;
    // An addition alone, with no locations of the asker's to add to, is the plain "N more locations";
    // and with no count and no price asked ("can I add another site"), it is how to add one.
    if (!header && !explicit.length && adds.length && !rel) return null;
    if (!header && !explicit.length && adds.length && adds.every((a) => a.n === null) && !/\bho?w much\b|\bcosts?\b|\bprice\b|\bpay\b|\bbill\b|\btotal\b|\bmonthly\b|\ba month\b|\bcharge\b|\bwhat would\b|\bwhat will\b/i.test(p.t.join(" "))) return null;
    return { counts, listed: Boolean(listed) || (explicit.length >= 2 && !adds.length), add: adds.length > 0, rel, base: rel ? owned : null, header: Boolean(header) };
  }

  // ---------------------------------------------------------------- round 31 (3.54.0): concepts first
  //
  // A reviewer's fresh wordings broke in four ways, each a class rather
  // than a sentence: a narrow idea beaten by an earlier, broader route
  // ("what does one alert cost me on the trial" got the food thrown away,
  // "nr of sensors with low batt" the count of every unit); an
  // abbreviation read wrong; a follow-up that lost what it followed; and a
  // visitor told less than a signed-in owner about the same rule. So each
  // narrow idea is detected here from its concepts (a cost and a message;
  // a call and a when; an offline and a how long; a battery; a rate and a
  // tax) and routed before anything broader can take it (R31_PHRASES,
  // first of all the phrases), the same on every page.
  const MESSAGE_WORD = /\b(?:alerts?|alarms?|alerting|texts?|sms|messages?|calls?|calling|ringing|phone ?calls?|notifications?)\b/i;
  const COST_WORD = /\b(?:costs?|costing|price[sd]?|pricing|charg(?:e|es|ed|ing)|fees?|pay|paying|paid|bill(?:ed|ing)?|set (?:me|us) back|how much|extra|free|money)\b/i;
  function alertCost31(t) {
    const s = String(t || "").replace(/\bfree (?:trial|period|version|plan)\b/gi, " ");
    if (/\bpercent\w*|\bshare\b|\bcut\b|\bcommission\b|\bsaved?\b|\bsavings?\b/i.test(s)) return false;
    if (!MESSAGE_WORD.test(s) || !COST_WORD.test(s)) return false;
    // A price for an estate, a plan with calls, sensors, the food lost, a
    // person added, or calls left: those have answers of their own.
    if (/\b\d+\s*(?:fridges?|freezers?|units?|sensors?|locations?|sites?|restaurants?|caf[eé]s?|shops?|pharmac\w*)\b|\b(?:for|with) (?:a|one|two|three|four|five) (?:fridges?|freezers?|locations?|restaurants?|caf[eé]s?|shops?)\b|\bwhich plans?\b|\bplans? (?:with|that|which)\b|\bwith (?:phone )?calls\b|\bsensors?\b|\bset ?up\b|\b(?:left|remaining)\b|\bhow many\b|\b(?:add|adding)\b[^?]*\b(?:person|people|someone|staff|number|chef)\b|\bper (?:person|user|seat|number)\b|\bcall (?:you|us|sales|support)\b|\bcall-?back\b|\bfood\b|\bthrown\b|\bwasted?\b|\blost\b|\bthat (?:alert|alarm)\b|\bthe (?:last|bakery) (?:alert|alarm)\b|\bwhatsapp\b|\bemail\b/i.test(s)) return false;
    return /\b(?:one|1|single|each|every|per|an?)\s+(?:\w+\s+)?(?:alert|alarm|text|sms|message|call|notification)s?\b|\b(?:alerts?|alarms?|texts?|sms|calls?|calling|ringing|messages?)\b[^?]*\b(?:each|apiece|per minute|cost|costs|charged|billed|extra|free|paid|included)\b|\bhow much (?:is|are|do|does) (?:an? |the )?(?:\w+ )?(?:alerts?|texts?|calls?|sms|messages?)\b|\b(?:pay|charged?|billed|cost|extra)\b[^?]*\b(?:when|if|each time|every time)\b[^?]*\b(?:alerts?|alarms?|goes off|texts?|calls?|rings?)\b|\b(?:alerts?|alarms?)\s+\d+ times\b|\b(?:alert|text|sms|call) (?:price|cost|fee)\b|\bfees? for (?:every|each|an?) (?:alert|alarm|text|sms|call)/i.test(s);
  }
  // When the phone calls start: a call and a "when", in any words ("when
  // does it start phoning people", "how long till it rings me", "when do
  // the calls kick in"). It was a miss on every page.
  const CALL_WORD = /\b(?:phon(?:e|es|ing)|rings?|ringing|call(?:s|ing)?|escalat\w*)\b/i;
  const WHEN_WORD = /\bwhen\b|\bhow (?:long|soon|quickly|quick|fast|many minutes)\b|\bafter how long\b|\bat what (?:point|stage|time)\b|\b(?:till|until|before)\b|\bstraight away\b|\bright away\b|\bimmediately\b|\binstantly\b|\bor wait\b|\b(?:straight|right|immediately|directly) after\b|\bas soon as\b/i;
  function callWhen31(t) {
    const s = String(t || "");
    const bare = s.replace(/\bon[\s-]call\b/gi, " ");
    if (!CALL_WORD.test(bare) || !WHEN_WORD.test(s)) return false;
    if (/\bcall(?:ed)? (?:me|us) back\b|\bcall-?backs?\b|\bphone (?:number|no)\b|\bcalls? (?:left|remaining|used)\b|\bhow many (?:\w+ )?calls\b|\bhow long (?:is|does|do|will) (?:a |the |each |an )?(?:alert |phone )?calls?(?: last| take)?\b|\blasts?\b|\bduration\b|\b(?:did|was|were|called|rang|phoned)\b|\bstop\w*\b|\bquiet\b|\bnight\b|\bweekends?\b|\bwho\b|\bwhich (?:number|person)\b|\btest\w*\b|\bsales\b|\bsupport\b|\bdoor\b|\brun out\b|\bused up\b|\btrial calls\b|\bexpir\w*|\bsensor\b|\bset ?up\b|\boffline\b|\bbell\b/i.test(s)) return false;
    return true;
  }
  // When a sensor counts as offline, and how long it may be silent: the
  // same 30 minutes the help page states, for a visitor too (it was
  // answered only when signed in).
  const OFFLINE_WORD = /\b(?:offline|silent|quiet|goes quiet|gone quiet|not reporting|stops? reporting|stops? sending|no signal|disconnected|loses? (?:connection|signal)|dead (?:sensor|probe)s?|sensors? (?:dies|died|goes dead|is dead))\b/i;
  function offlineWhen31(t) {
    const s = String(t || "");
    if (!OFFLINE_WORD.test(s) || /\bquiet hours?\b|\bkeep (?:it )?quiet\b|\bat night\b|\bwhat happens\b|\bwhat if\b/i.test(s)) return false;
    if (!/\bhow (?:long|many (?:hours|minutes|mins|hrs))\b|\bwhen\b|\bafter how long\b|\bafter how many\b|\bcounts? as\b|\bconsidered\b|\bdeemed\b|\bmarked\b|\bflagged\b|\bshows? (?:as|up as)\b|\ballowed to\b|\bbefore\b|\bwhat counts\b|\bwould (?:i|we) (?:know|hear|be told)\b|\bwill (?:i|we) (?:know|hear|be told)\b/i.test(s)) return false;
    return !/\bwhat (?:do|should|can) (?:i|we) do\b|\bhow (?:do|can) (?:i|we) (?:fix|get)\b|\bwhy\b|\bsteps?\b|\btroubleshoot\w*|\bwhich (?:sensors?|units?)\b|\bany (?:sensors?|units?)\b|\bis (?:any|anything)\b|\bhow many (?:sensors?|units?)\b/i.test(s);
  }
  // A rate and a tax: the sum worked out (it said "before any tax" even
  // with the rate given).
  const TAX_WORD = /\b(?:tax|taxes|taxed|vat|gst|hst|pst|qst|mwst|mehrwertsteuer|ust|btw|iva|tva|moms|sales tax)\b/i;
  function taxRateIn(t) {
    const m = /(\d{1,2}(?:[.,]\d{1,3})?)\s*(?:%|percent\b|per ?cent\b|pct\b)/i.exec(String(t || ""));
    const r = m ? Number(m[1].replace(",", ".")) : null;
    return r !== null && r > 0 && r <= 40 ? r : null;
  }
  const taxMaths31 = (t) => TAX_WORD.test(String(t || "")) && taxRateIn(t) !== null && !/\bdeductible\b|\bwrite ?off\b|\btax (?:id|number)\b/i.test(String(t || ""));
  // A battery, on the account's own page: the battery answer, never the
  // count of every unit ("nr of sensors with low batt" got "20").
  const battery31 = (t) => ownPage && signedIn() && /\bbatter(?:y|ies)\b/i.test(String(t || "")) && !onlineBatteryAsked(t);
  // The coldest, the mirror of the warmest.
  const coldest31 = (t) => ownPage && signedIn() && /\b(?:coldest|chilliest|lowest (?:temp\w*|reading))\b/i.test(String(t || "")) && !pastPeriod(String(t || "")) && !PAST_READING.test(String(t || ""))
    && !/\blast \d+ days\b|\bin the last\b|\bweek\b|\bmonth\b|\btoday\b|\byesterday\b/i.test(String(t || "")) && !(namedNow(t) && !/\b(?:which|what)\b/i.test(String(t || "")));
  // Which button closes it ("what do i press once i've sorted it").
  function fixedButton31(t) {
    const s = String(t || "");
    return /\b(?:press|click|hit|tap|push|button)\b/i.test(s)
      && /\b(?:fixed|sorted|dealt with|done|back to normal|back in range|resolved|solved|cleared|over|cold again)\b/i.test(s)
      && /\bwhat\b|\bwhich\b|\bhow do i (?:close|clear|mark)\b/i.test(s) && !/\bi'?m on it\b|\backnowledg\w*/i.test(s);
  }
  // The days left on a trial, said any way.
  const trialLeft31 = (t) => ownPage && signedIn() && onTrialNow()
    && /\bhow (?:many|much) (?:days|time|longer)\b[^?]*\b(?:left|remaining|got|have|until|till|before)\b|\bdays? (?:left|remaining)\b|\bhow long (?:have|'ve|do) (?:i|we) (?:got|have)\b|\bhow long (?:is )?left\b|\bhow much longer\b|\bwhen does (?:my|our|the) (?:free )?(?:period|trial|time|free time)\b[^?]*\b(?:end|run out|finish|expire|stop)\b/i.test(String(t || ""))
    && !/\bcalls?\b|\bsensors?\b|\bunits?\b|\bhow many days (?:is|does)\b/i.test(String(t || ""));
  // Growth's own sensor cap asked about ("max sensors on growth").
  const growthCapAsked = (t) => /\b(?:max\w*|most|limit|cap|up to|how many|ceiling)\b[^?]*\b(?:sensors?|units?|fridges?)\b[^?]*\bgrowth\b|\bgrowth\b[^?]*\b(?:max\w*|most|limit|cap|up to|how many|take|hold|handle)\b[^?]*\b(?:sensors?|units?|fridges?)\b|^\s*max(?:imum)? (?:sensors?|units?) (?:on|for|with) growth\b|\bgrowth\b[^?]*\b(?:sensors?|units?)\b[^?]*\b(?:max\w*|most|limit|cap)\b|\b(?:biggest|largest|top|highest|max\w*) plan\b|\bwhat(?:'s| is| does)\b[^?]*\bgrowth\b[^?]*\b(?:include|come with|get|cover|give)\b|\bwhat(?:'s| is) (?:in|included in|with) (?:the )?growth\b/i.test(String(t || "")) && !/\d/.test(String(t || ""));
  // Another language for the site itself ("is there a german language version").
  const LANG_NAME = "(?:german|deutsch|spanish|español|espanol|french|français|francais|italian|portuguese|dutch|polish|arabic|chinese|mandarin|japanese|turkish|greek|swedish|danish|norwegian|finnish|czech|hindi|korean|russian|ukrainian|welsh|irish)";
  const langSite31 = (t) => new RegExp(`\\blanguages?\\b|\\btranslat\\w*|\\b(?:in|into) ${LANG_NAME}\\b|\\b${LANG_NAME}(?:[- ]language)? (?:version|site|website|app|console|translation|interface)\\b|\\bversion in ${LANG_NAME}\\b|\\b(?:switch|change|set|put|turn|use)\\b[^?]*\\b(?:to|into) ${LANG_NAME}\\b|\\b(?:speak|support|available in|do you do) ${LANG_NAME}\\b|\\bsprechen sie\\b|\\bhabla(?:s)?\\b|\\bparlez\\b`, "i").test(String(t || ""))
    && !/\b(?:numbers?|mobiles?|phones?|cells?|chefs?|cooks?|staff|managers?|partners?|sous|colleagues?|texts? (?:reach|get)|customers?)\b/i.test(String(t || ""))
    && !/\bprogramming\b|\bcode\b|\bapi\b|^\s*(?:please |can you |could you )?translate\b/i.test(String(t || ""));
  // A fridge's or a freezer's limit in °C (it got how to switch the scale).
  const limitsC31 = (t) => /\b(?:fridges?|freezers?|refrigerators?|coolers?)\b/i.test(String(t || "")) && /\b(?:limits?|temp\w*|range|should|safe|threshold|be at|kept at|ideal|recommend\w*|max\w*)\b/i.test(String(t || ""))
    && /\bcelsius\b|°\s?c\b|\bin c\b|\bcentigrade\b/i.test(String(t || "")) && !/\d/.test(String(t || "")) && !(own() && namedNow(t));
  const gdpr31 = (t) => /\bgdpr\b|\bdsgvo\b|\bdata protection (?:law|act|regulation|rules)\b/i.test(String(t || ""));
  // Breast milk, a nursery or a day care: a fridge with a limit set to suit.
  // 3.55.0: the milk itself, never a nursery or a day care alone ("a doggy
  // daycare with a fridge for raw food" got the breast-milk answer).
  const milk31 = (t) => (/\bbreast ?milk\b|\bexpressed milk\b|\bbaby (?:milk|formula)\b|\bformula milk\b|\bmilk for (?:the )?(?:bab(?:y|ies)|infants?|little ones)\b|\binfant (?:milk|formula|feeds?)\b|\bbab(?:y|ies)(?:'s|s'|')? (?:milk|bottles|feeds?|formula)\b/i.test(String(t || ""))
    || (/\bmilk\b/i.test(String(t || "")) && /\bnurser(?:y|ies)\b|\bday ?care\b|\bchild ?care\b|\bcr[eè]ches?\b|\bbab(?:y|ies)\b|\binfants?\b/i.test(String(t || "")) && !/\b(?:dog|doggy|pet|puppy|cat|kennel)\w*\b/i.test(String(t || ""))))
    && /\b(?:fridges?|store|stored|storage|range|temp\w*|limit|use|work|keep|kept|monitor\w*|can we|will it|suit\w*|watch)\b/i.test(String(t || ""));
  const catch31 = (t) => /\b(?:what(?:'s| is)|whats|any|is there a?|where'?s)\b[^?]*\bcatch\b|^\s*(?:the )?catch\s*[?!.]*\s*$|^\s*(?:so |ok |okay )?(?:the )?catch\s*\?/i.test(String(t || "")) && !/\bcatch(?:es)? (?:every|all|it|a|any|problems?|failures?)\b/i.test(String(t || ""))
    && !/\bstarter\b|\$?\b59\b|\b(?:cheap|cheaper|cheapest|basic|small|entry) (?:plan|tier|one|option)\b/i.test(String(t || ""));
  // The inspector's log for one location: said there is no such filter.
  const siteLog31 = (t) => (logAsked(t) || /\b(?:inspector(?:'s)?|inspection|haccp)\b[^?]*\b(?:logs?|reports?|records?|sheets?)\b|\blogs?\b[^?]*\binspector\b/i.test(String(t || "")))
    && (/\bonly\b|\bjust\b|\b(?:one|single|each|a) (?:site|location|branch|restaurant|kitchen)\b|\bper (?:site|location)\b|\bby (?:site|location)\b|\bfilter\w*|\bseparate\w*/i.test(String(t || "")) || (own() && placeNamedNow(t)));
  // A vet's, doctor's or dentist's practice: "Clinic or vet" at sign-up,
  // which is the pharmacy sector (signup.COMMON_KINDS).
  const vet31 = (t) => /\bvets?\b|\bveterinar\w*|\banimal (?:hospital|clinic)s?\b|\bdent(?:al|ists?)\b|\bdoctor'?s?\b|\bgp\b|\bclinics?\b/i.test(String(t || ""))
    && /\bpric\w*|\bcosts?\b|\bcharg\w*|\bhow much\b|\bsectors?\b|\bplans?\b|\bpharmac\w*|\brates?\b|\btrades?\b|\bcover\b|\bone of\b/i.test(String(t || "")) && !/\bvaccines?\b[^?]*\b(?:limits?|range|temp\w*)\b/i.test(String(t || ""));
  const password31 = (t) => (/\b(?:forg[eo]t\w*|can'?t remember|cannot remember|don'?t remember|lost|locked out|reset\w*|recover\w*)\b/i.test(String(t || ""))
    && /\bpasswords?\b|\blocked out\b|\b(?:log|sign) ?in details\b/i.test(String(t || ""))
    || /\b(?:get|getting) back (?:in|into) (?:my|our|the) (?:account|console)\b|\bcan'?t (?:get|log|sign) (?:in|into)\b/i.test(String(t || ""))) && !/\bsensor\b|\bwi-?fi\b|\bkey\b|\bsomeone(?:'s)? else\b|\bfor (?:priya|theo|ade|a colleague|my staff)\b/i.test(String(t || ""));
  // How long before a fridge or freezer alerts: its wait, first.
  const alertWait31 = (t) => /\bhow (?:long|many minutes)\b|\bminutes? (?:before|till|until)\b/i.test(String(t || "")) && /\b(?:before|till|until)\b/i.test(String(t || ""))
    && /\b(?:fridges?|freezers?|walk-?ins?|coolers?|units?)\b/i.test(String(t || "")) && /\b(?:alerts?|alarms?|texts?|goes off|notif\w*|warn\w*)\b/i.test(String(t || ""))
    && !callWhen31(t) && !OFFLINE_WORD.test(String(t || "")) && !/\bdoors?\b|\bchang\w*|\bset\b|\bcan i\b|\bafter\b|\b(?:i|we|you) (?:get|receive|hear)\b/i.test(String(t || ""));
  // The demo owner's words for "is anything wrong".
  const attention31 = (t) => ownPage && signedIn() && /\b(?:need|needs|needing) (?:my |our |any )?attention\b|\banything (?:i should know about|to worry about|i need to (?:know|do))\b/i.test(String(t || ""));
  // Who the owner is ("acct owner?").
  const ownerWho31 = (t) => ownPage && signedIn() && (peopleNow() || []).some((x) => x && x.role === "owner") && (/\bwho owns (?:this|our|my|the) (?:account|business)\b/i.test(String(t || "")) || /\b(?:account )?owners?\b/i.test(String(t || "")) && /^\s*(?:who(?:'s| is| are)\b|(?:the )?account owners?\s*\??\s*$|(?:our |my )?owner\s*\??\s*$)/i.test(String(t || "")));
  // Who has answered the open alert ("has the bakery fridge been answered").
  const answered31 = (t) => ownPage && signedIn() && /\b(?:been|is it|was it|has (?:it|anyone|anybody|someone|somebody)|did (?:anyone|anybody|someone|somebody)) (?:been )?(?:answered|acknowledged|picked up|seen|dealt with|responded to|respond(?:ed)?|answer(?:ed)?|pick(?:ed)? (?:it )?up)\b/i.test(String(t || "")) && Boolean(liveUnitNamed(t)) && !pastPeriod(String(t || "")) && !PERIOD_WORDS.test(String(t || ""));
  const whatToDo31 = (t) => ownPage && signedIn() && /\bwhat (?:should|do|can|must) (?:i|we) do\b|\bwhat now\b/i.test(String(t || "")) && Boolean(liveUnitNamed(t));
  // How it knows a fridge is warm, and whether a kind of unit works.
  const howKnow31 = (t) => /\bhow (?:does|do|can|will) (?:it|kryozyn|you|the system|the app|this)\b[^?]*\b(?:know|tell|detect|find out|notice|see|work out|measure|sense)\b/i.test(String(t || ""));
  const unitKind31 = (t) => /\b(?:does|will|would|can) (?:it|this|kryozyn|a sensor|the sensors?) (?:work|be used|go) (?:with|for|in|on|inside) (?:a |an |my |our )?(?:walk-?in|chest|upright|display|reach-?in|under-?counter|glass[- ]door|blast|commercial|metal)?\s?(?:coolers?|freezers?|fridges?|chillers?|cold rooms?|walk-?ins?)\b/i.test(String(t || ""));
  const bookCall31 = (t) => /\b(?:book|schedule|arrange|set up|get) (?:a |an )?(?:call|meeting|demo call|video call|chat|zoom|teams call)\b[^?]*\b(?:with|from)? ?(?:sales|someone|you|a person|the team|support)?\b/i.test(String(t || "")) && !/\btest\b|\balert\b/i.test(String(t || ""));
  const pauseOne31 = (t) => /\b(?:stop|pause|mute|silence|snooze|turn off)\b[^?]*\b(?:one|a|the|this|that|single|just one) (?:\w+ )?(?:fridge|freezer|unit|walk-?in|cooler|chiller)\b[^?]*\b(?:during|while|for (?:a|an|the)|when)\b/i.test(String(t || ""));
  const openCount31 = (t) => ownPage && signedIn() && /\b(?:how many|number of|count of|qty of)\b[^?]*\b(?:alerts?|alarms?)\b[^?]*\b(?:open|active|live|going|on)\b|\b(?:how many|number of|count of) (?:open|active|live|current) (?:alerts?|alarms?)\b|\b(?:fridges?|units?|freezers?) with (?:open |active |live )?(?:alerts?|alarms?)(?: open)?\b/i.test(String(t || ""));
  const cardCharge31 = (t) => /\b(?:charge|bill|take money from|debit|use)\b[^?]*\b(?:my |a |the )?(?:credit |debit )?card\b/i.test(String(t || "")) && /\btrial\b/i.test(String(t || ""));
  const noSensors31 = (t) => ownPage && signedIn() && noUnits() && /\b(?:no|nothing|none|not|can'?t see)\b[^?]*\b(?:sensors?|fridges?|readings?|units?)\b|\b(?:sensors?|fridges?|readings?|units?)\b[^?]*\b(?:not|nothing) (?:show\w*|there|appear\w*)\b/i.test(String(t || ""));
  const trialAdd31 = (t) => /\b(?:add|connect|put|use)\b[^?]*\b(?:\d+|two|three|another|more|extra) (?:more )?sensors?\b[^?]*\btrial\b|\btrial\b[^?]*\b(?:add|connect)\b[^?]*\b(?:\d+|two|three|another|more) (?:more )?sensors?\b/i.test(String(t || ""));
  const trialInfo31 = (t) => /\b(?:information|details|info|more|tell me) (?:on|about) (?:the |your )?(?:free )?trial\b/i.test(String(t || ""));
  // Charged by itself when the trial ends: No, said first (trialAfterAnswer).
  const autoCharge31 = (t) => /\b(?:charged|billed|charge|bill|take (?:money|payment)|pay)\b[^?]*\b(?:automatically|auto|by itself|without asking)\b|\bauto[\s-]?(?:renew|charge|bill)\w*\b/i.test(String(t || ""));
  const quietWho31 = (t) => ownPage && signedIn() && peopleIn(t).length === 1 && (/\bquiet (?:hours?|time)\b/i.test(String(t || ""))
    || (/\b(?:at night|overnight|in the night|night ?time|\d{1,2}\s?am)\b/i.test(String(t || "")) && /\b(?:calls?|called|texts?|texted|alerts?|alerted|rung|phoned|woken|woke)\b/i.test(String(t || ""))));
  // ---------------------------------------------------------------- round 32 (3.55.0): answers of their own
  //
  // A concept route needs its concept: a nursery's breast milk is never
  // a doggy daycare's raw food. The plan pair asked about is the pair
  // compared. The account's own "which site has the most fridges", how
  // many readings were out of range (the dashboard's own figure), who can
  // see the Money tab, whether anyone is being phoned now and what "heard
  // from" means are read from the page. Each trade is answered from the
  // real sign-up kinds (signup.COMMON_KINDS) and the pricing page:
  // restaurants, cafés and shops per location, pharmacies and clinics per
  // pharmacy, every other trade by quote.
  const LANG_NAME32 = "(?:german|deutsch\\w*|spanish|español|espanol|castellano|french|français|francais|italian|italiano|portuguese|portugu[eê]s|dutch|polish|polski|arabic|chinese|mandarin|cantonese|japanese|turkish|greek|swedish|danish|norwegian|finnish|czech|hindi|urdu|korean|russian|ukrainian|romanian|hungarian|vietnamese|thai|tagalog|welsh|irish)";
  const langSite32 = (t) => {
    const s = String(t || "");
    if (/\b(?:numbers?|mobiles?|phones?|dial\w*|country codes?)\b/i.test(s)) return false;
    if (/^\s*(?:please |can you |could you )?translate\b|\bprogramming\b|\bapi\b/i.test(s)) return false;
    return new RegExp(`\\b(?:in|into|auf|en|em|op|na|w|po) ${LANG_NAME32}\\b|\\b${LANG_NAME32} (?:version|site|website|app|console|translation|interface|language|texts?|alerts?)\\b|\\b(?:speak|speaks|read|reads|use it in|available in|do you do|support|offer) ${LANG_NAME32}\\b|\\b${LANG_NAME32}\\b[^?]*\\b(?:version|translat\\w*)\\b|\\b(?:staff|team|cooks?|chefs?|workers?|crew|employees?)\\b[^?]*\\b(?:only )?(?:reads?|speaks?|understands?) ${LANG_NAME32}\\b|\\b(?:staff|team|cooks?|chefs?|workers?|crew)\\b[^?]*\\b(?:don'?t|do not|can'?t|cannot|only) (?:read|speak|understand)\\b|\\benglish only\\b|\\bonly (?:in )?english\\b|\\bother languages?\\b|\\bdeutsche version\\b|\\bauf deutsch\\b|\\ben espa(?:ñ|n)ol\\b|\\ben fran(?:ç|c)ais\\b|\\bhabla(?:s)? espa(?:ñ|n)ol\\b`, "i").test(s);
  };
  const CONVERT32 = /(-?\d+(?:\.\d+)?)\s*(?:°|degrees?|deg)?\s*(f|c|fahrenheit|celsius|centigrade)\b[^?]*?\b(?:in|to|into|as)\s+(?:degrees\s+)?(celsius|centigrade|fahrenheit|c|f|°c|°f)\b/i;
  const convert32 = (t) => CONVERT32.test(String(t || "")) && (() => { const m = CONVERT32.exec(String(t || "")); return m[2][0].toLowerCase() !== m[3].replace("°", "")[0].toLowerCase(); })()
    && !(own() && namedNow(String(t || "").replace(/\bhow (?:hot|cold|warm)\b/gi, " ").replace(/-?\d+(?:\.\d+)?\s*(?:°|degrees?)?\s*[cf]\b/gi, " ")));

  // ---- the plan pair asked about
  const PLAN_NAMES32 = /\b(starter|growth|enterprise)\b/gi;
  function planPair32(t) {
    const s = String(t || "");
    const names = [...new Set((s.match(PLAN_NAMES32) || []).map((x) => x.toLowerCase()))];
    if (names.length !== 2 && !(names.length === 1 && /\b(?:enterprise)\b/i.test(s) && /\b(?:add|over|more than|beyond|extra)\b/i.test(s))) return null;
    if (!/\bdiff\w*|\bvs\.?\b|\bversus\b|\bcompar\w*|\bor\b|\bbetween\b|\badd(?:s)? (?:over|on top)\b|\bover\b|\bbetter\b|\bcheaper\b|\bmore expensive\b|\bdearer\b|\bsame\b|\bunlike\b/i.test(s)) return null;
    if (/\b\d+\s*(?:fridges?|freezers?|units?|sensors?|locations?|sites?|restaurants?|shops?|caf[eé]s?)\b/i.test(s)) return null;
    return names.length === 2 ? names : ["growth", "enterprise"];
  }
  const PLAN_LINE32 = () => ({
    starter: `Starter is $${fig(F.starterPrice, fig(F.fromPrice, "59"))} a month for one location with up to ${fig(F.starterUnits, "3")} fridges or freezers: texts to everyone on call, the site-wide alert, the inspector's log and insurance packs, but no phone calls and no forecast`,
    growth: `Growth is $${fig(F.restaurantPrice, "149")} a month a location (up to ${fig(F.unitsPerLocation, "10")} fridges and freezers there, $${fig(F.extraUnit, "15")} a month for each past that), up to ${fig(F.growthUnits, "50")} sensors in all, and adds the phone call when a text goes unanswered and the forecast`,
    enterprise: `Enterprise is the same rate card as Growth, with the calls and the forecast, for up to ${Number(fig(F.enterpriseUnits, "1000")).toLocaleString("en-US")} sensors, with a contract and invoices for a chain or an estate`,
  });
  function planPairAnswer32(ctx) {
    const typed = said(ctx);
    const pair = planPair32(typed);
    if (!pair) return "";
    const order = ["starter", "growth", "enterprise"];
    const [a, b] = pair.slice().sort((x, y) => order.indexOf(x) - order.indexOf(y));
    const L = PLAN_LINE32();
    const name = (x) => capital(x);
    // Signed in: which of the two covers this account, from its own units.
    const base = baseEstate();
    const mine = ownPage && signedIn() && base && base.length && /\b(?:us|we|our|me|my|mine|i)\b/i.test(typed);
    if (mine) {
      const counts = base.map((x) => x.count);
      const units = counts.reduce((s, n) => s + n, 0);
      const r = priceRules();
      const fits = counts.length <= r.starterLocations && units <= r.starterUnits;
      const priced = priceFor({ counts, plan: fits ? "starter" : "growth" });
      const growthPrice = priceFor({ counts, plan: "growth" });
      if (a === "starter") {
        const lead = fits ? `**Starter: your ${count(units, "fridge or freezer", "fridges and freezers")} at one location fit it, at ${usd(priced.monthly)} a month** (Growth would be ${usd(growthPrice.monthly)}, with phone calls and the forecast).`
          : `**Growth: Starter can't cover ${counts.length > 1 ? `${count(counts.length, "location")}` : `${units} units`}.** Starter takes one location with up to ${r.starterUnits} fridges or freezers; you have ${count(counts.length, "location")} and ${count(units, "unit")}, so Growth at ${usd(growthPrice.monthly)} a month is the plan that covers you.`;
        return [lead, `${L.starter}. ${L.growth}.`, onConsole ? "The plan is on the **Money** tab." : ""].filter(Boolean).join("\n\n");
      }
    }
    const yn = yesNoAsked(typed) && /\b(?:more expensive|dearer|cheaper|cost (?:more|less))\b/i.test(typed) ? "No: " : "";
    const lead = a === "growth" && b === "enterprise"
      ? `**${yn}Growth and Enterprise are the same rate card, $${fig(F.restaurantPrice, "149")} a month a location; Enterprise is for more than ${fig(F.growthUnits, "50")} sensors.** ${L.growth}. ${L.enterprise}.`
      : a === "starter" && b === "growth"
        ? `**Starter is one location with up to ${fig(F.starterUnits, "3")} fridges or freezers and texts only; Growth adds more units and locations, phone calls and the forecast.** ${L.starter}. ${L.growth}.`
        : `**Starter is one small location with texts only; Enterprise is the rate card for more than ${fig(F.growthUnits, "50")} sensors, with calls.** ${L.starter}. ${L.enterprise}.`;
    const cheaper = "";
    return [`${lead}${cheaper}`, ownPage && signedIn() ? "" : `[Compare plans](/pricing) · ${TALK} about Enterprise`].filter(Boolean).join("\n\n");
  }
  const planPairAsked32 = (t) => Boolean(planPair32(t));
  // "would starter work for us", "can we go down to starter": from the account's own units.
  const ownStarter32 = (t) => ownPage && signedIn() && !onTrialNow() && /\bstarter\b/i.test(String(t || "")) && /\b(?:us|we|our|me|my|i)\b/i.test(String(t || ""))
    && /\b(?:work|enough|fit|fits|cover|cheaper|instead|possible|ok|suit|right)\b/i.test(String(t || "")) && !/\bwhat(?:'s| is| does)\b[^?]*\binclude\b|\bhow (?:do|can|to)\b|\b(?:move|switch|change|go|drop|downgrade)\w*\b/i.test(String(t || ""));
  function ownStarterAnswer32(ctx) {
    const base = baseEstate() || [];
    const counts = base.map((x) => x.count);
    const units = counts.reduce((s, n) => s + n, 0);
    const r = priceRules();
    const fits = counts.length <= r.starterLocations && units <= r.starterUnits;
    const g = priceFor({ counts, plan: "growth" });
    if (fits) return `**Yes: your ${count(units, "unit")} at one location fit Starter, $${r.starter} a month**, against ${usd(g.monthly)} on Growth. Starter has no phone calls and no forecast. An owner moves on the ${onConsole ? "" : "console's "}**Money** tab.`;
    return `**No: Starter takes one location with up to ${r.starterUnits} fridges or freezers, and you have ${count(counts.length, "location")} and ${count(units, "unit")}.** Growth, at ${usd(g.monthly)} a month, is the plan that covers you; it also has the phone calls and the forecast. The plan is on the ${onConsole ? "" : "console's "}**Money** tab.`;
  }

  // ---- which location has the most or fewest units, of a kind
  const RANK_MOST = /\b(?:most|more|biggest|largest|bigger|larger|highest number of|max(?:imum)?)\b/i;
  const RANK_LEAST = /\b(?:least|fewest|fewer|smallest|smaller|lowest number of|min(?:imum)?)\b/i;
  const siteRank32 = (t) => {
    const s = String(t || "");
    if (!(ownPage && signedIn())) return false;
    const dd = own();
    if (!dd || !(Array.isArray(dd.sites) && dd.sites.length > 1)) return false;
    if (/\balerts?\b|\balarms?\b|\btrouble\b|\bproblems?\b|\bissues?\b|\bwarm\w*|\bcold\w*|\bbattery\b|\btemp\w*|\breadings?\b|\bhot\w*\b/i.test(s)) return false;
    const site = /\b(?:sites?|locations?|branch(?:es)?|kitchens?|restaurants?|places?|venues?|shops?|stores?|where)\b/i.test(s);
    if (!/\b(?:which|what|where)\b|^\s*(?:most|fewest|least|biggest|smallest|largest)\b|\b(?:biggest|smallest|largest) (?:site|location|branch|kitchen|place)\b/i.test(s) || /\d/.test(s)) return false;
    return site && /\b(?:most|fewest|least|biggest|largest|smallest)\b/i.test(s) && (/\b(?:fridges?|freezers?|units?|sensors?|coolers?)\b/i.test(s) || /\b(?:biggest|largest|smallest)\b/i.test(s));
  };
  function siteRankAnswer32(ctx) {
    const dd = own();
    if (!dd) return NOT_LOADED;
    const typed = said(ctx);
    const units = Array.isArray(dd.sensors) ? dd.sensors : [];
    const sites = (Array.isArray(dd.sites) ? dd.sites : []).map((x) => ({ name: words(x.name), id: x.site_id }));
    const kind = /\bfreezers?\b/i.test(typed) && !/\bfridges?\b/i.test(typed) ? "freezer" : /\bfridges?\b/i.test(typed) && !/\bfreezers?\b/i.test(typed) && /\bonly\b|\bjust\b/i.test(typed) ? "fridge" : "unit";
    const rows = sites.map((x) => {
      const here = units.filter((u) => u.site_id === x.id);
      return { name: x.name, all: here.length, fridge: here.filter((u) => kindOf(u) === "fridge").length, freezer: here.filter((u) => kindOf(u) === "freezer").length };
    });
    const key = kind === "unit" ? "all" : kind;
    const least = RANK_LEAST.test(typed) && !RANK_MOST.test(typed);
    const best = least ? Math.min(...rows.map((r) => r[key])) : Math.max(...rows.map((r) => r[key]));
    const top = rows.filter((r) => r[key] === best);
    const noun = (n) => (kind === "unit" ? count(n, "unit") : count(n, kind));
    const split = (r) => `${r.all} (${count(r.fridge, "fridge")} and ${count(r.freezer, "freezer")})`;
    const lead = top.length === rows.length ? `**All ${count(rows.length, "location")} have the same: ${noun(best)} each.**`
      : top.length > 1 ? `**${listed(top.map((r) => r.name))} tie for the ${least ? "fewest" : "most"} ${kind === "unit" ? "units" : `${kind}s`}: ${noun(best)} each.**`
        : `**${top[0].name} has the ${least ? "fewest" : "most"} ${kind === "unit" ? "units" : `${kind}s`}: ${noun(best)}.**`;
    const fridgesAll = rows.every((r) => r.fridge === rows[0].fridge);
    const note = kind === "unit" && /\bfridges?\b/i.test(typed) && fridgesAll ? ` Counting fridges alone, every location has ${rows[0].fridge}.` : "";
    return [`${lead}${note}`, rows.map((r) => `- ${r.name}: ${split(r)}`).join("\n")].join("\n");
  }

  // ---- readings out of range: the dashboard's own tiles (summary.readings_breached)
  const outRange32 = (t) => {
    const s = String(t || "");
    if (!(ownPage && signedIn())) return false;
    if (!/\breadings?\b/i.test(s) && !/\bin[ -]range\b|\bout of range\b/i.test(s)) return false;
    if (/\bnow\b|\bright now\b|\bcurrently\b|\bwhich\b|\bwhat (?:is|was) the\b|\bdownload|\bexport|\blog\b|\bprint|\bhistory\b|\bgraph|\bchart|\bwhy\b|\bhow (?:do|does|can)\b|\bwhat is a\b|\bheld\b/i.test(s) && !/\bhow many\b/i.test(s)) return false;
    return /\bhow many\b|\bnumber of\b|\bcount\b|\btotal\b|%|\bpercent\w*|\bshare\b|\bproportion\b|\bwhat (?:%|percent\w*|share)\b/i.test(s)
      && (/\bout of range\b|\boutside\b|\bbad\b|\bbroke\b|\bbreach\w*|\bover (?:the |its )?limit\b|\babove (?:the )?limit\b|\bin[ -]range\b|\blogged\b|\btaken\b|\btake\b|\btook\b|\brecorded\b|\bwe (?:have|got)\b|\bthis week\b|\blast 7 days\b|\bwarm\b/i.test(s));
  };
  function outRangeAnswer32() {
    const dd = own();
    if (!dd) return NOT_LOADED;
    const s = dd.summary || {};
    const days = Number(s.compliance_days) || 7;
    const logged = Number(s.readings_logged || 0);
    const out = Number(s.readings_breached || 0);
    const pct = s.compliance_ready && s.compliance_percent !== null && s.compliance_percent !== undefined ? `${s.compliance_percent}%` : "";
    const lead = `**${out.toLocaleString("en-US")} of ${logged.toLocaleString("en-US")} readings in the last ${days} days were out of range${pct ? ` (${pct} in range)` : ""}.**`;
    return [lead, `That is the same count as the console's **Readings logged** and **Readings in range** tiles. A reading out of range is not an alert by itself: a unit alerts only if it stays out past its wait. The **Log for an inspector** on the **Proof** tab lists each one with its time.`].join(" ");
  }

  // ---- is anyone being phoned now: the open alert's own call step
  const callingNow32 = (t) => {
    const s = String(t || "").replace(/\bon[\s-]call\b/gi, " ");
    if (ownPage && signedIn() && /\b(?:has|have|was|were) (?:anyone|anybody|someone|somebody|morgan|priya|ade|the team) (?:been )?(?:rung|phoned|called)\b/i.test(s) && !/\btext\w*\b/i.test(s)) return true;
    return ownPage && signedIn() && /\b(?:phon(?:e|ed|ing)|call(?:ed|ing)?|ring(?:ing)?|rung|dial\w*)\b/i.test(s)
      && /\b(?:right now|now|at the moment|currently|as we speak|being|getting|going out|this minute)\b/i.test(s)
      && /\b(?:anyone|anybody|someone|somebody|is (?:it|the system|kryozyn)|are you|a call|the call|being|getting)\b/i.test(s)
      && !/\bwho(?:'s| is)? (?:on call|covering)\b|\bhow (?:do|can|to)\b|\bwhen (?:do|does|will)\b|\bcan (?:i|we)\b|\bcost\b|\bprice\b|\bleft\b/i.test(s);
  };
  function callingNowAnswer32() {
    const dd = own();
    if (!dd) return NOT_LOADED;
    const units = Array.isArray(dd.sensors) ? dd.sensors : [];
    const open = (Array.isArray(dd.incidents) ? dd.incidents : []).filter((i) => i && i.state !== "resolved" && !i.site_wide);
    const esc = escalationNow();
    const rung = esc ? (esc.rung || []).map(words).filter(Boolean) : [];
    if (!open.length) return `**No: nobody is being phoned, because no alert is open.** A call starts only when an alert has had no answer for ${fig(F.callAfterMinutes, "10")} minutes${rung.length ? `; the first call would go to **${rung[0]}**` : ""}.`;
    const lines = open.map((i) => {
      const u = units.find((x) => x.sensor_id === i.sensor_id) || {};
      const name = `**${unitName(u)}**`;
      if (i.state === "acknowledged" || i.acknowledged_at) return `No call for ${name}: ${i.acknowledged_by_name ? firstName(i.acknowledged_by_name) : "someone"} has answered it, so calls stopped.`;
      if (i.phoned) return `${name}: the people on call were phoned${i.voice_escalated_at ? ` from ${clock(i.voice_escalated_at)}` : ""}, and nobody has answered yet.`;
      if (i.voice_escalated_at && (i.calls_off || F.callsLive === "no")) return `${name} reached the call step at ${clock(i.voice_escalated_at)} with nobody answering, but calls are off on this server, so no phone rang${rung.length ? `; it would have phoned **${rung.join("**, then **")}**` : ""}.`;
      if (i.voice_escalated_at) return `${name} reached the call step at ${clock(i.voice_escalated_at)}${rung.length ? `: **${rung[0]}** was called first` : ""}.`;
      return `${name} is open with no answer yet; if nobody answers within ${fig(F.callAfterMinutes, "10")} minutes of the text, we phone${rung.length ? ` **${rung.join("**, then **")}**` : " the people on call"}.`;
    });
    const ringing = open.some((i) => i.phoned && !i.acknowledged_at);
    return [`**${ringing ? "Yes" : "No"}: ${ringing ? "a call is going out now" : "no phone is ringing right now"}.** ${lines.join(" ")}`, `Pressing **I'm on it**, or replying **1** to the text, stops the calls.`].join("\n\n");
  }

  // ---- "heard from 2 minutes ago"
  const heard32 = (t) => /\bheard from\b|\blast heard\b|\bnot heard\b/i.test(String(t || "")) && /\bmean\w*\b|\bwhat\b|\bwhy\b|\bsays?\b|\bis that\b/i.test(String(t || ""));
  const HEARD32 = () => `**“Heard from 2 minutes ago” is how long ago that unit's sensor last sent a reading.** The figure beside it is that reading. If a sensor sends nothing for ${fig(F.offlineMinutes, "30")} minutes it counts as offline, and everyone on call is texted that it has gone quiet. ${ownPage && signedIn() ? "Each unit on the Today page and the console shows its own." : "On the Today page each fridge and freezer shows its own."}`;

  // ---- who can see the Money tab, the bills, change the plan
  const moneyRole32 = (t) => {
    const s = String(t || "");
    if (!(ownPage && signedIn())) return false;
    if (!/\bmoney(?: tab)?\b|\bbills?\b|\binvoices?\b|\bbilling\b|\bplan\b|\bsubscription\b|\bcancel\b|\bpause\b|\bpay(?:ment|ments)?\b/i.test(s)) return false;
    if (/\bhow much\b|\bcost\b|\bwhat plan are\b|\bwhen\b|\bnext\b|\blast\b/i.test(s)) return false;
    const who = peopleIn(s).length > 0 || /\b(?:an? (?:viewer|operator)|staff|everyone|anyone|who can)\b/i.test(s);
    return who && /\b(?:see|sees|access|view|open|look at|read|change|cancel|pause|pay|allowed|able|permission)\b/i.test(s) && !/\btold\b|\btexted\b|\bemailed\b/i.test(s);
  };
  function moneyRoleAnswer32(ctx) {
    const typed = said(ctx);
    const person = peopleIn(typed)[0] || null;
    const people = peopleNow() || [];
    const row = person ? people.find((p) => words(p.name).toLowerCase() === String(person).toLowerCase()) : null;
    const role = row ? row.role : ((/\bviewers?\b/i.exec(typed) || /\boperators?\b/i.exec(typed) || /\bowners?\b/i.exec(typed) || [""])[0].toLowerCase().replace(/s$/, ""));
    const owners = people.filter((p) => p.role === "owner").map((p) => words(p.name));
    const change = /\bchange\b|\bswitch\b|\bupgrade\b|\bdowngrade\b|\bmove\b|\bcancel\w*|\bpause\b|\bclose\b/i.test(typed);
    const pay = /\bpay(?:s|ing)?\b/i.test(typed) && !change;
    const who = person ? `${person}${role ? ` (${/^[aeiou]/.test(role) ? "an" : "a"} ${role})` : ""}` : role ? `${/^[aeiou]/.test(role) ? "An" : "A"} ${role}` : "Everyone who can sign in";
    const ownerWho = owners.length ? ` (${listed(owners)})` : "";
    let lead;
    if (change) lead = role === "owner" ? `**Yes: ${who} can change the plan, pause or cancel, on the Money tab.**` : `**No: only an owner${ownerWho} can change the plan, pause or cancel.** ${who} can open the Money tab and see the plan and bills.`;
    else if (pay) lead = `**${who} can see each bill on the Money tab, and each bill says how to pay it.** Changing the plan, pausing or cancelling is for an owner${ownerWho} only.`;
    else if (/^\s*who\b/i.test(typed)) lead = `**Everyone who can sign in can see the Money tab: the plan and the bills.** Only an owner${ownerWho} can change the plan, pause or cancel.`;
    else lead = `**Yes: ${person ? who : who.toLowerCase().replace(/^an? /, (m) => m)} can see the Money tab, with the plan and the bills.** Everyone who can sign in sees it; only an owner${ownerWho} can change the plan, pause or cancel.`;
    lead = lead.replace(/\*\*Yes: an? /, (m) => m.replace(/: an? /, ": a ")).replace(/: a operator/, ": an operator").replace(/: a owner/, ": an owner");
    return `${lead}\n\nRoles are set under **People who can sign in** on the ${onConsole ? "" : "console's "}**Team** tab, by an owner.`;
  }

  // ---- a unit asked "in C" with no other word
  const unitInScale32 = (t) => ownPage && signedIn() && namedNow(t) && /\bin (?:celsius|centigrade|c|°c|degrees c|fahrenheit|f|°f|degrees f)\b|\b(?:celsius|fahrenheit)\s*\??\s*$/i.test(String(t || ""))
    && !/\blimit\b|\bchange\b|\bset\b|\bswitch\b|\bwait\b/i.test(String(t || ""));

  // ---- a trade: the sign-up kind it picks and how it is priced
  const TRADE32 = [
    // [words, kind (signup.COMMON_KINDS name), what it is]
    [/\bkonditorei\b|\bb[aä]ckerei\b|\bpatisseri\w*|\bp[aâ]tisserie\b|\bcake (?:shop|maker)s?\b|\bcaf[eé][- ]bakery\b|\bbakery[- ]caf[eé]\b|\bboulangerie\b|\bpanader[ií]a\b|\bbakehouse\b/i, "Restaurant or café", "a bakery or café"],
    [/\bgelat(?:o|eria)\b|\bice[- ]?cream (?:vans?|parlou?rs?|shops?|stands?)\b|\bfrozen yogh?urt\b|\bfroyo\b/i, "Restaurant or café", "an ice-cream shop"],
    [/\bjuice bars?\b|\bsmoothie bars?\b|\bschool (?:canteens?|cafeterias?|kitchens?)\b|\bcanteens?\b/i, "Restaurant or café", "a food business"],
    [/\bfishmongers?\b|\bfish (?:shops?|counters?|markets?|stalls?)\b|\bcheese (?:shops?|mongers?)\b|\bcheesemongers?\b|\bcorner shops?\b|\bconvenience stores?\b|\bgreengrocers?\b|\bfarm shops?\b|\bmini-?marts?\b|\bbodegas?\b|\bgrocer(?:y|ies)(?: stores?)?\b|\bsupermarkets?\b/i, "Shop or grocery", "a food shop"],
    [/\bvets?\b|\bveterinar\w*|\bdent(?:al|ists?)\b|\bdoctor'?s?\b|\bgp (?:surgery|practice)\b|\bclinics?\b/i, "Clinic or vet", "a clinic or vet"],
    [/\bpharmac(?:y|ies|ist)\b|\bchemists?\b|\bdrug ?stores?\b/i, "Pharmacy", "a pharmacy"],
    [/\bflorists?\b|\bflower (?:shops?|stores?|stalls?)\b|\bbrewer(?:y|ies)\b|\bbrewpubs?\b|\bnurser(?:y|ies)\b|\b(?:doggy |dog |pet )?day ?care\b|\bkennels?\b|\bcatteries\b|\bcattery\b|\b(?:pet |dog )?groomers?\b|\bgrooming\b|\banimal (?:shelters?|rescues?|sanctuar(?:y|ies))\b|\bpet (?:shops?|stores?)\b|\bkombucha\b|\bcider(?:y| makers?)\b|\bcr[eè]ches?\b|\bchild ?care\b|\bcare homes?\b|\bwiner(?:y|ies)\b|\bdistiller(?:y|ies)\b/i, "Other / not listed", "a trade other than a restaurant, a shop or a pharmacy"],
  ];
  const unitKindsOut32 = (t) => String(t || "").replace(/\b(?:wine|beer|ice[- ]?cream|keg|drinks?|flower|vaccine|milk|meds?|medicines?|pet food|raw food|dog food)\s+(?:fridges?|coolers?|freezers?|cellars?|chillers?|cabinets?|displays?)\b/gi, " ");
  function trade32(t, signup) {
    const s = String(t || "");
    // A count of units or places, or two trades together, is a price (the quote's).
    const units = unitTotal(s);
    const counted = (units && units.total >= 2) || /\b\d+\s*(?:\w+\s+)?(?:fridges?|freezers?|units?|sensors?|locations?|sites?|shops?|pharmac\w*)\b/i.test(s) || Boolean(mixedTrades(s));
    // A trade with a page of its own (florists, breweries, ice-cream shops)
    // has its sector's answer; a "vaccine fridge" or a "wine fridge" is a unit, not a trade.
    if (!signup && sectorIn(unitKindsOut32(s))) return null;
    for (const [re, kind, what] of TRADE32) {
      const m = re.exec(s);
      // A count is a price (the quote's), except for a trade priced by quote.
      if (m && (signup || !/^(?:Pharmacy|Clinic or vet)$/.test(kind)) && (signup || !counted || kind === "Other / not listed")) return { kind, what, word: m[0].toLowerCase() };
    }
    return null;
  }
  const PRICE_WORD32 = /\bho?w much\b|\bcosts?\b|\bprice[ds]?\b|\bpricing\b|\bpay\b|\bcharge\w*\b|\bquote\b|\bmonthly\b|\ba month\b/i;
  const tradeSignup32 = (t) => Boolean(trade32(t, true)) && /\b(?:sign ?up|signing up|register\w*|business type|type of business|which (?:kind|type|option|category|sector)|what (?:kind|type|option|category|sector)|do i (?:pick|choose|select)|should i (?:pick|choose|select)|option for|kind do i)\b/i.test(String(t || ""));
  const tradeCovered32 = (t) => {
    const tr = trade32(t);
    if (!tr || tradeSignup32(t)) return false;
    const s = String(t || "");
    if (/\b(?:limits?|range|temp\w*|degrees|°|ferment\w*|on ice|raw (?:food|meat)|pet food|meds?|medicines?)\b/i.test(s) && !PRICE_WORD32.test(s)) return false;
    if (milk31(s)) return false;
    return /\bcover\w*|\bok\b|\bokay\b|\bwork\w*|\bsuit\w*|\bfor (?:a|an|my|our)\b|\bdo you do\b|\bcan (?:a|an|we|i)\b|\bis (?:a|an|that|it)\b|\bwhat about\b|\bpriced\b|\bsupport\w*|\bany good\b|\buse (?:it|this|kryozyn)\b|\bcan we use\b/i.test(s) || PRICE_WORD32.test(s);
  };
  const tradeRange32 = (t) => {
    const s = String(t || "");
    const tr = trade32(s);
    if (milk31(s)) return false;
    if (/\bferment\w*|\bon ice\b|\bice (?:display|bed|counter)s?\b|\bfish (?:counter|display|on ice)\b|\bfor (?:the )?fish\b|\bfish\b[^?]*\b(?:limits?|range|°|degrees|cold room)\b|\braw (?:food|meat|pet food)\b|\bpet food\b|\bdog food\b|\bmeds? fridge\b|\bmedicines? fridge\b/i.test(s)) return true;
    if (tr && /\b(?:limits?|range|temp\w*|degrees|°)\b/i.test(s)) return true;
    if (/\boutside (?:of )?\d+\s*(?:-|to)\s*\d+|\bbetween \d+ and \d+\s*(?:°|degrees|c\b|f\b)|\bbrewing\b[^?]*\b(?:\d+\s*(?:°|degrees)|limit|range)/i.test(s)) return true;
    if (/\bcan i set\b[^?]*\b(?:\d+\s*(?:-|to)\s*\d+|minimum|min|lowest|bottom|lower)\b|\b(?:minimum|lower|bottom|low) (?:temp\w*|limit)\b[^?]*\b(?:too|as well|also|not just)\b|\brange (?:of|be|from)?\s*\d+\s*(?:-|to)\s*\d+/i.test(s)) return true;
    return false;
  };
  function tradeAnswer32(ctx) {
    const typed = said(ctx);
    const tr = trade32(typed, tradeSignup32(typed));
    const r = priceRules();
    const range = tradeRange32(typed);
    const cs = scaleNow() === "C" || /°\s?c\b|\bcelsius\b|\b\d+\s?c\b/i.test(typed);
    const fridgeStart = cs ? `${toC(fig(F.fridgeLimit, "41"))}°C (${fig(F.fridgeLimit, "41")}°F)` : `${fig(F.fridgeLimit, "41")}°F (${toC(fig(F.fridgeLimit, "41"))}°C)`;
    const priceOf = (kind) => kind === "Pharmacy" || kind === "Clinic or vet"
      ? `priced as a pharmacy: $${fig(F.pharmacyPrice, "199")} a month a location, up to ${r.allowance} fridges and freezers there`
      : kind === "Other / not listed"
        ? `priced by quote: the pricing page prices restaurants, cafés, shops and pharmacies per location and every other trade by quote, so ${TALK.replace("Talk", "talk")}`
        : `priced as a restaurant: Starter, $${r.starter} a month for one location with up to ${r.starterUnits} fridges or freezers, or Growth, $${r.growth} a month a location (up to ${r.allowance} there) with phone calls`;
    const setRange = `Set its own range with **Change limit** on its card${onConsole ? "" : " in the console"}: that is the highest it may reach. A lowest one too${/\bferment\w*|\bbrew\w*/i.test(typed) ? " (a fermenter that must not go cold, say)" : ""} is set through the API's thresholds call (\`danger_below\`): see [the API reference](/developers).`;
    if (range) {
      const what = /\bferment\w*|\bbrew\w*/i.test(typed) ? "fermenters" : /\bfish\b|\bon ice\b|\bfishmonger/i.test(typed) ? "a fish display" : /\braw|\bpet food|\bdog food/i.test(typed) ? "a raw-food fridge" : /\bmeds?\b|\bmedicines?\b/i.test(typed) ? "a medicines fridge" : "this";
      const lowest = /\bminimum\b|\bmin\b|\blowest\b|\bbottom\b|\blower (?:limit|temp\w*)\b|\bnot just a max\b/i.test(typed);
      if (lowest && what === "this") {
        return [`**Yes: a unit can have a lowest limit as well as a highest one.** **Change limit** on its card${onConsole ? "" : " in the console"} sets the highest; the lowest (\`danger_below\`) is set through the API's thresholds call, and then the unit alerts if it goes below that too. See [the API reference](/developers).`,
          `Many food fridges already have one, so a fridge that starts to freeze is caught as well as one that warms.`].join("\n\n");
      }
      const lead = what === "fermenters" ? `**Yes, with a range you set: ${F.appShort} has no fermenting preset, and each unit starts on a food fridge's limit (alert over ${fridgeStart} for ${fig(F.alertAfterFridge, "20")} minutes).**`
        : what === "a fish display" ? `**${F.appShort} has no fish preset: a fish display starts on a food fridge's limit, alert over ${fridgeStart} for ${fig(F.alertAfterFridge, "20")} minutes.** If your food safety plan asks for colder, change the limit.`
          : `**${yesNoAsked(typed) ? "Yes: " : ""}${what === "this" ? (yesNoAsked(typed) ? "each unit" : "Each unit") : (yesNoAsked(typed) ? what : capital(what))} starts on a food fridge's limit (alert over ${fridgeStart} for ${fig(F.alertAfterFridge, "20")} minutes), and you set your own.**`;
      const kind = tr ? `${capital(tr.what)} signs up as **${tr.kind}**, ${priceOf(tr.kind)}.` : "";
      return [lead, setRange, kind, `${F.appShort} reads the air where the sensor sits, not the food or the beer itself.`].filter(Boolean).join("\n\n");
    }
    if (!tr) return "";
    const signup = tradeSignup32(typed);
    const van = /\bvans?\b|\btrucks?\b|\bcarts?\b|\bstalls?\b/i.test(tr.word);
    const vanLine = van ? ` A sensor sends its readings over Wi-Fi or its maker's gateway, so a van needs a hotspot or gateway that stays on; parked with everything off, a sensor goes quiet and after ${fig(F.offlineMinutes, "30")} minutes everyone on call is texted.` : "";
    const lead = signup
      ? `**Pick ${tr.kind} for ${/^(?:a|an) /.test(tr.word) ? tr.word : `${/^[aeiou]/.test(tr.word) ? "an" : "a"} ${tr.word}`}.**`
      : tr.kind === "Other / not listed"
        ? `**${/\b(?:priced|charged|costs?|pay)\b[^?]*\b(?:like|as|same as)\b/i.test(typed) && yesNoAsked(typed) ? "No: " : yesNoAsked(typed) ? "Yes: " : ""}${/\b(?:priced|charged|costs?|pay)\b[^?]*\b(?:like|as|same as)\b/i.test(typed) || yesNoAsked(typed) ? "" : ""}${(/^[aeiou]/.test(tr.word) ? "an " : "a ") + tr.word} signs up as **Other / not listed** and is ${priceOf(tr.kind)}.**`.replace(/^\*\*(No: |Yes: |)a/, (m, yn) => `**${yn}${yn ? "a" : "A"}`).replace(/\*\*Other \/ not listed\*\*/, "Other / not listed")
        : `**Yes: ${/^[aeiou]/.test(tr.word) ? "an" : "a"} ${tr.word} is ${tr.what}, so it signs up as ${tr.kind} and is ${priceOf(tr.kind)}.**`;
    const kinds = `The sign-up form's kinds: Restaurant or café, Shop or grocery, Pharmacy, Clinic or vet, and Other / not listed (food limits to start, changeable per unit).`;
    const body = signup ? `It starts each unit on ${tr.kind === "Pharmacy" || tr.kind === "Clinic or vet" ? "vaccine fridge limits" : "food fridge and freezer limits"}, and it is ${priceOf(tr.kind)}.${vanLine}` : `It starts each unit on ${tr.kind === "Pharmacy" || tr.kind === "Clinic or vet" ? "vaccine fridge limits" : "food fridge and freezer limits"}, changeable per unit.${vanLine}`;
    return [lead, body, kinds, ownPage && signedIn() ? "" : "[Start a free trial](/signup): 14 days, no card."].filter(Boolean).join("\n\n");
  }
  const otherTrade32 = (t) => (tradeRange32(t) || tradeCovered32(t)) && !(own() && namedNow(t) && !trade32(t) && !/\bfish\w*|\bferment\w*|\braw (?:food|meat)\b|\bpet food\b/i.test(String(t || "")));

  const batteryTop32 = (t) => ownPage && signedIn() && /\bbatter(?:y|ies)\b/i.test(String(t || "")) && /\b(?:highest|best|fullest|strongest|most charged|healthiest|top)\b/i.test(String(t || ""));
  const alertsRank32 = (t) => ownPage && signedIn() && /\b(?:which|what) (?:site|location|branch|kitchen|place|restaurant)\b[^?]*\b(?:fewest|least|most|lowest|quietest)\b[^?]*\b(?:alerts?|alarms?|problems?|trouble)\b/i.test(String(t || ""));
  const kindList32 = (t) => ownPage && signedIn() && /\b(?:which|what) (?:of (?:our|my|the) )?(?:units|ones|sensors)\b[^?]*\b(?:are|is) (?:the )?(fridges|freezers)\b|\b(?:list|show|name) (?:all |our |my |the )*(?:fridges|freezers)\b(?! at\b)/i.test(String(t || ""));
  function kindListAnswer32(ctx) {
    const dd = own();
    if (!dd) return NOT_LOADED;
    const kind = /\bfreezers\b/i.test(said(ctx)) ? "freezer" : "fridge";
    const list = (dd.sensors || []).filter((u) => kindOf(u) === kind);
    if (!list.length) return `**You have no ${kind}s on this account.**`;
    return `**${count(list.length, kind)}:**\n${list.map((u) => `- ${unitName(u)}`).join("\n")}`;
  }
  const atOnce32 = (t) => /\b(?:at once|straight away|straightaway|immediately|right away|instantly|without waiting|skip the wait)\b/i.test(String(t || ""))
    && /\b(?:really|very|way|much|extremely|super) (?:hot|warm)\b|\b(?:way|far|well) (?:over|above|past)\b|\bhuge (?:jump|spike)\b|\bspikes?\b|\bfire\b|\bbroken? down\b/i.test(String(t || ""))
    && /\b(?:alert|alarm|text|tell|call|warn|notify)\w*/i.test(String(t || ""));
  const starterCalls32 = (t) => /\bstarter\b/i.test(String(t || "")) && /\b(?:phone )?calls?\b|\bphon\w*|\brings?\b/i.test(String(t || "")) && /\binclud\w*|\bcomes? with\b/i.test(String(t || "")) && !/\bcost\b|\bprice\b|\bhow much\b|\bor\b/i.test(String(t || ""));
  const planLocations32 = (t) => !/\bstarter\b/i.test(String(t || "")) && /\b(?:max\w*|how many|limit\w*|up to|most|number of|cap)\b[^?]*\b(?:locations?|sites?|shops?|restaurants?|branch\w*|venues?)\b[^?]*\b(?:growth|starter|enterprise)\b|\b(?:growth|starter|enterprise)\b[^?]*\b(?:max\w*|how many|limit\w*|up to|cap)\b[^?]*\b(?:locations?|sites?|shops?|restaurants?|branch\w*)\b|^\s*max(?:imum)? (?:locations?|sites?) (?:on|for|with) (?:growth|starter|enterprise)\b/i.test(String(t || "")) && !/\d/.test(String(t || ""));
  const enterpriseCost32 = (t) => /\benterprise\b/i.test(String(t || "")) && PRICE_WORD32.test(String(t || "")) && !/\bgrowth\b|\bstarter\b/i.test(String(t || "")) && !/\d/.test(String(t || ""));
  function planExtra32(ctx) {
    const typed = said(ctx);
    const r = priceRules();
    if (starterCalls32(typed)) return `**No: Starter sends texts, not phone calls.** The phone call when a text goes unanswered comes with Growth and Enterprise. Growth is $${r.growth} a month a location; the free trial includes ${fig(F.trialCalls, "5")} calls so you can hear one.${ownPage && signedIn() ? "" : " [Compare plans](/pricing)"}`;
    if (planLocations32(typed)) {
      const which = /\bstarter\b/i.test(typed) ? "starter" : /\benterprise\b/i.test(typed) ? "enterprise" : "growth";
      if (which === "starter") return `**Starter is one location**, with up to ${r.starterUnits} fridges or freezers there. A second location means Growth, $${r.growth} a month a location.`;
      return `**${capital(which)} has no limit on locations**: each is $${r.growth} a month (up to ${r.allowance} fridges and freezers there), and the chain discount starts at ${r.tiers[0][0]}. What it caps is sensors: ${which === "growth" ? `up to ${fig(F.growthUnits, "50")} in all, and past that Enterprise, up to ${Number(fig(F.enterpriseUnits, "1000")).toLocaleString("en-US")}` : `up to ${Number(fig(F.enterpriseUnits, "1000")).toLocaleString("en-US")}`}.`;
    }
    if (enterpriseCost32(typed)) return `**Enterprise is the same rate card as Growth: $${r.growth} a month a location**, up to ${r.allowance} fridges and freezers there and $${r.extra} a month for each past that, with ${r.tiers[0][1]}% off each location from ${r.tiers[0][0]} locations. It is for more than ${fig(F.growthUnits, "50")} sensors, up to ${Number(fig(F.enterpriseUnits, "1000")).toLocaleString("en-US")}, with a contract and invoices. ${TALK} to set it up.`;
    return "";
  }
  // A country named beside a number ("for dubai", "irish number").
  const COUNTRY_WORDS32 = [[/\buae\b|\bdubai\b|\babu dhabi\b|\bsharjah\b|\bemirat\w*/i, "AE"], [/\birish\b|\bireland\b|\bdublin\b/i, "IE"],
    [/\bgerman\w*\b|\bberlin\b|\bmunich\b|\bdeutschland\b/i, "DE"], [/\bfrench\b|\bfrance\b|\bparis\b/i, "FR"], [/\bspain\b|\bspanish\b|\bmadrid\b/i, "ES"],
    [/\bital(?:y|ian)\b/i, "IT"], [/\bdutch\b|\bnetherlands\b|\bholland\b|\bamsterdam\b/i, "NL"], [/\baustralia\w*\b|\baussie\b|\bsydney\b|\bmelbourne\b/i, "AU"],
    [/\bnew zealand\b|\bkiwi\b|\bauckland\b/i, "NZ"], [/\bcanad\w*\b|\btoronto\b|\bvancouver\b/i, "CA"], [/\b(?:uk|u\.k\.|britain|british|england|english number|scotland|scottish|wales|welsh|london)\b/i, "GB"],
    [/\bindia\w*\b|\bmumbai\b|\bdelhi\b/i, "IN"], [/\bsingapore\w*\b/i, "SG"], [/\bhong kong\b/i, "HK"], [/\bsouth africa\w*\b/i, "ZA"], [/\bmexic\w*\b/i, "MX"],
    [/\bbrazil\w*\b/i, "BR"], [/\bjapan\w*\b|\btokyo\b/i, "JP"], [/\bisrael\w*\b/i, "IL"], [/\bkenya\w*\b/i, "KE"], [/\bnigeria\w*\b/i, "NG"], [/\bphilippin\w*\b|\bfilipino\b/i, "PH"],
    [/\bportug\w*\b|\blisbon\b/i, "PT"], [/\bswiss\b|\bswitzerland\b|\bzurich\b/i, "CH"], [/\baustria\w*\b|\bvienna\b/i, "AT"], [/\bbelgi\w*\b|\bbrussels\b/i, "BE"],
    [/\bswed\w*\b|\bstockholm\b/i, "SE"], [/\bnorw\w*\b|\boslo\b/i, "NO"], [/\bdenmark\b|\bdanish\b|\bcopenhagen\b/i, "DK"], [/\bfinland\b|\bfinnish\b|\bhelsinki\b/i, "FI"],
    [/\bpoland\b|\bpolish\b|\bwarsaw\b/i, "PL"], [/\bgreece\b|\bgreek\b|\bathens\b/i, "GR"], [/\bczech\w*\b|\bprague\b/i, "CZ"], [/\b(?:usa|u\.s\.a?\.?|america|american|united states)\b/i, "US"]];
  function countryNamed32(t) {
    const hits = COUNTRY_WORDS32.filter(([re]) => re.test(String(t || ""))).map(([, c]) => c);
    return hits.length === 1 ? hits[0] : null;
  }
  const numberAbroad32 = (t) => PHONE_IN_TEXT.test(String(t || "")) && Boolean(countryNamed32(t)) && /\b(?:numbers?|mobiles?|phones?|cells?|saved|work|ok|okay|write|format|type|enter)\b/i.test(String(t || ""));
  // Who is on the open alert ("is anyone on the bakery alert").
  const onAlert32 = (t) => ownPage && signedIn() && /\bis (?:anyone|anybody|someone|somebody|any ?one) (?:on|handling|dealing with|looking at|seeing to|sorting)\b|\b(?:has|did) (?:anyone|anybody|someone|somebody) (?:answered|picked up|taken|acknowledged|responded to|replied to|pressed i'?m on it)\b/i.test(String(t || ""))
    && (Boolean(liveUnitNamed(t)) || /\b(?:the|that|this) (?:alert|alarm)\b|\bit\b/i.test(String(t || ""))) && !PERIOD_WORDS.test(String(t || ""));
  function onAlertAnswer32(ctx) {
    const dd = own();
    if (!dd) return NOT_LOADED;
    const typed = said(ctx);
    const units = Array.isArray(dd.sensors) ? dd.sensors : [];
    const named = liveUnitNamed(typed);
    const open = (dd.incidents || []).filter((i) => i && i.state !== "resolved" && !i.site_wide && (!named || (named.sensor_id ? i.sensor_id === named.sensor_id : true)));
    if (!open.length) return `**No alert is open now, so there is nothing to answer.** **How many alerts this week?** lists the ones that were.`;
    return open.map((i) => {
      const u = units.find((x) => x.sensor_id === i.sensor_id) || {};
      const since = i.opened_at ? outFor(i.opened_at, new Date().toISOString()) : "";
      if (i.acknowledged_at || i.state === "acknowledged") return `**Yes: ${i.acknowledged_by_name ? firstName(i.acknowledged_by_name) : "someone"} is on the alert on ${unitName(u)}**${i.acknowledged_at ? `, since ${clock(i.acknowledged_at)}` : ""}. Calls stop once someone has answered.`;
      return `**No: nobody has answered the alert on ${unitName(u)} yet**${since ? `; it has been open ${since}` : ""}. Press **I'm on it** on its card, or reply **1** to the text, to say you have it.`;
    }).join("\n\n");
  }
  // ---- a follow-up that changes the kind of unit ("and for a freezer?")
  const kindFollow32 = (t) => /^\s*(?:and|what about|how about|and what about)?\s*(?:for |with |on )?(?:a |an |the )?(fridges?|freezers?)(?:'s)?\s*\??\s*$|^\s*(?:and|what about|how about) (?:for )?(?:a |an |the )?(fridges?|freezers?)(?:'s)?(?: one| limit)?\s*\??\s*$/i.test(String(t || ""));

  // Round 32's routes (3.55.0), first of all: [test, answer id], each its answer's fit too.
  const estAsked32 = (t) => Boolean(est32(t)) && !taxMaths31(t) && !/\bhow many\b|\btrial\b[^?]*\b(?:take|allow|cover|hold)\b/i.test(String(t || ""));
  const R32_PHRASES = [
    [forcedQuote, "quote"],
    [estAsked32, "quote"],
    [convert32, "celsius"],
    [(t) => langSite32(t) && !/\bpilot\b/i.test(String(t || "")), "lang"],
    [planPairAsked32, "plan"],
    [ownStarter32, "plan"],
    [siteRank32, "sites"],
    [outRange32, "outrange"],
    [callingNow32, "callingnow"],
    [heard32, "heard"],
    [moneyRole32, "canrole"],
    [unitInScale32, "status"],
    [(t) => !(ownPage && signedIn()) && /\b(?:fridges?|freezers?)(?:'s)?\b/i.test(String(t || "")) && /\blimits?\b|\bthresholds?\b|\bmax(?:imum)? temp\w*\b/i.test(String(t || "")) && /^\s*(?:what|what's|whats|and what|tell me)\b/i.test(String(t || "")) && !/\bchang\w*|\bset\b|\bcan i\b|\bwhy\b/i.test(String(t || "")), "limits"],
    [batteryTop32, "battery"],
    [alertsRank32, "worstsite"],
    [kindList32, "sites"],
    [(t) => /\b(?:\d+|two|three|another|more|extra) (?:more )?sensors?\b[^?]*\btrial\b[^?]*\b(?:possible|can i|ok|okay|allowed|add|room)\b|\btrial\b[^?]*\b(?:\d+|two|three|another) more sensors?\b/i.test(String(t || "")), "trialunits"],
    [atOnce32, "wait"],
    [numberAbroad32, "number"],
    [onAlert32, "alert"],
    [(t) => ownPage && signedIn() && /\b(?:closest|nearest|close) to (?:its |their |the )?limits?\b|\bnearest (?:its|the) limit\b|\bmost at risk\b/i.test(String(t || "")), "warmest"],
    [starterCalls32, "plan"],
    [planLocations32, "plan"],
    [enterpriseCost32, "plan"],
    [tradeSignup32, "signup"],
    // A trade priced by quote, with a count: by quote all the same, as the pricing page says.
    [(t) => { const bare = unitKindsOut32(t); return PRICE_WORD32.test(bare) && Boolean(sectorIn(bare)) && !sectorIn(bare).price && !mixedTrades(t); }, "sector"],
    [(t) => otherTrade32(t) && tradeRange32(t), "nonfridge"],
    [(t) => otherTrade32(t) && !tradeRange32(t), "sector"],
  ];
  const R31_PHRASES = [
    [taxMaths31, "tax"],
    [alertCost31, "fees"],
    [callWhen31, "calls"],
    [offlineWhen31, "noreadings"],
    [battery31, "battery"],
    [coldest31, "warmest"],
    [fixedButton31, "fixed"],
    [trialLeft31, "trialend"],
    [growthCapAsked, "plan"],
    [langSite31, "lang"],
    [limitsC31, "limits"],
    [gdpr31, "datawhere"],
    [milk31, "nonfridge"],
    [catch31, "catch"],
    [siteLog31, "log"],
    [vet31, "pharmacy"],
    [(t) => password31(t) && !signedIn(), "password"],
    [(t) => password31(t) && signedIn(), "pwchange"],
    [alertWait31, "wait"],
    [attention31, "status"],
    [ownerWho31, "roles"],
    [answered31, "alert"],
    [whatToDo31, "alarm"],
    [howKnow31, "about"],
    [unitKind31, "sensors"],
    [bookCall31, "human"],
    [pauseOne31, "unitpause"],
    [cardCharge31, "nocard"],
    [noSensors31, "noreadings"],
    [trialAdd31, "trialunits"],
    [trialInfo31, "trial"],
    [quietWho31, "quiet"],
    [(t) => /\bwhat (?:does|do|will|happens (?:when|if|after) (?:i|you|we) (?:press|hit|tap|click))\b[^?]*\bi'?m on it\b|\bi'?m on it\b[^?]*\bwhat (?:does|do) (?:it|that)\b|\bwhat(?:'s| is) (?:the )?i'?m on it (?:button )?for\b/i.test(String(t || "")), "onit"],
    [openCount31, "status"],
    [(t) => /\b(?:a |the )?(?:reading|temp(?:erature)?) of\s+-?\d/i.test(String(t || "")) && READING_FOR.test(String(t || "")), "reading"],
    [(t) => /\balert (?:message|text|sms)s?\b[^?]*\b(?:like|look like|say|says|read)\b|\bwhat(?:'s| is| does) the (?:alert )?(?:message|text|sms) (?:like|look like|say)\b/i.test(String(t || "")), "alerttext"],
    [(t) => ownPage && signedIn() && /\b(?:alert )?wait\b|\bdelay\b/i.test(String(t || "")) && /\bwhat(?:'s| is)\b|\bhow long\b/i.test(String(t || "")) && namedNow(t) && !/\bchang\w*|\bset\b|\bmake\b|\bto \d+\b|\bcan (?:it|i|we|you)\b/i.test(String(t || "")), "limitnow"],
    [(t) => autoCharge31(t) && !/\btrial\b|\bfree\b/i.test(String(t || "")) && ownPage && signedIn() && onTrialNow(), "trialafter"],
    [(t) => /\bmonthly minimum\b|\bminimum (?:monthly|spend|charge|fee|order|amount|price|bill)\b/i.test(String(t || "")) && !/\btemp\w*|\breading|\blimit|\bsensors?\b|\bpeople\b|\bcontract\b|\bterm\b|\bcommitment\b/i.test(String(t || "")), "fees"],
  ];

  // Round 30's phrases (3.53.0), first of all: [test, answer id]. Each
  // is its answer's fit as well (FITS), so a phrase that picks an answer
  // is never sent on to another one.
      // 3.53.0, first: a follow-up to a what-if, a number abroad, two trades
      // together, units summed for a plan, tax, a defrost, a simulated unit,
      // the step after I'm on it, what an alert costs, a call back, a sensor
      // offline and the batteries, the team's size, the whole alert list,
      // a past alert, the room for more sensors, and a bare unit's name.
  const R30_PHRASES = [
    [forcedQuote, "quote"],
    [abroadPhoneAsked, "country"],
    [(t) => Boolean(mixedTrades(t)) && (CALC_MONEY.test(t) || /\btogether\b|\bboth\b/i.test(t)), "quote"],
    [taxAsked, "tax"],
    [defrostAsked, "unitpause"],
    [simRealAsked, "simreal"],
    [onItAsked, "onit"],
    [alertCostAsked, "fees"],
    [callbackAsked, "human"],
    [(t) => ownPage && signedIn() && onlineBatteryAsked(t), "online"],
    [offlineStepsAsked, "noreadings"],
    [teamSizeAsked, "teamcount"],
    [(t) => ownPage && signedIn() && alertListAsked(t), "team"],
    [pastAsked30, "pastalert"],
    [(t) => ownPage && signedIn() && onTrialNow() && roomAsked(t) && /\btrial\b/i.test(t), "trialunits"],
    [(t) => ownPage && signedIn() && onTrialNow() && roomAsked(t), "usage"],
    [(t) => ownPage && signedIn() && !onTrialNow() && roomAsked(t) && !/\btrial\b/i.test(t), "usage"],
    [bareNameAsked, "status"],
    [(t) => eitherOr(t) && WHO_EITHER.test(t) && /\b(?:alerts?|texts?|phone|calls?|ring|messages?)\b/i.test(t), "team"],
    [(t) => eitherOr(t) && /\bemails?\b/i.test(t) && /\b(?:texts?|sms|alerts?)\b/i.test(t) && !/\btrial\b/i.test(t), "email"],
    [(t) => eitherOr(t) && /\b(?:phon\w*|call\w*|ring\w*|rung|text\w*|sms)\b/i.test(t) && !/\b(?:trial|price|cost|pay|plan|starter|growth|emails?|whatsapp|telegram|messenger|imessage|slack|teams|app)\b/i.test(t), "calls"],
    [(t) => eitherOr(t) && /\bsensors?\b/i.test(t) && /\b(?:wi-?fi|cellular|4g|5g|lte|sim|wired|wireless|battery|mains)\b/i.test(t) && !/\bbluetooth\b/i.test(t), "sensors"],
    [(t) => eitherOr(t) && /\$?\b(?:59|149)\b[^?]*\bor\b[^?]*\$?\b(?:59|149)\b/.test(t), "plan"],
    [(t) => /\btrial\b[^?]*\b\d+\s*(?:days?\s+)?or\s+\d+|\btrial\b[^?]*\bin (?:weeks|days)\b/i.test(t), "trial"],
    [(t) => /^\s*how (?:many minutes|many mins|long)\b[^?]*\bbefore (?:you|it|kryozyn|the system|i get|we get|anyone gets?)\b[^?]*\b(?:texts?|alerts?|calls?|messages?|rings?|tells?|notif\w*)\b/i.test(t) && !/\bdoor\b|\bchange\b|\bset\b|\bmake\b|\bto \d+\b|\bcan (?:the|a|my|our)\b|\bbe warm\b|\bstay\b|\brespond\w*|\banswer\w*|\banyone\b(?! gets?)/i.test(t) && !(own() && namedNow(t)), "speed"],
    [(t) => /\b(?:max(?:imum)?|highest|warmest|how warm)\b[^?]*\b(?:temp\w*|degrees?|it)\b[^?]*\b(?:before|till|until)\b[^?]*\b(?:alert|alarm|text|call)\w*/i.test(t), "limitnow"],
    [(t) => /\b(?:max\w*|how many|limit|up to|most)\b[^?]*\b(?:units?|sensors?|fridges?)\b[^?]*\b(?:on|with|for|in) (?:the )?(?:growth|starter|enterprise)\b|\b(?:growth|starter|enterprise)(?: plan)?\b[^?]*\b(?:max\w*|limit|how many|up to)\b[^?]*\b(?:units?|sensors?|fridges?)\b|^\s*max(?:imum)? (?:units?|sensors?|fridges?) (?:on|for|with) (?:growth|starter|enterprise)\b/i.test(t), "plan"],
    [(t) => /\b(?:send|message|text|run|do)\b[^?]*\b(?:a )?test\b(?! drive)|\btest (?:alert|text|message|call)\b/i.test(t) && !/\bdidn'?t\b|\bnot (?:come|arrive|received?)\b|\bnever\b|\bnothing\b|\bhasn'?t\b|\bno (?:text|message|alert)\b|\bwhy\b|\bleft\b|\bremain\w*\b|\bused\b/i.test(t), "testalert"],
    [(t) => /\b(?:number of|how many|max\w*|limit\w*|count of)\b[^?]*\b(?:sensors?|units?|fridges?)\b[^?]*\b(?:trial|free trial)\b|\b(?:sensor|unit) (?:limit|count|number|allowance)\b[^?]*\btrial\b|\btrial(?:'s)? (?:sensor|unit) (?:limit|count|allowance)\b/i.test(t) && !/\bcost\b|\bprice\b|\bafter\b/i.test(t), "trialunits"],
    [(t) => /\b(?:do|does|can) (?:you|you guys|kryozyn|it|the service) (?:do|make|offer|have|send|place) (?:phone )?calls\b|\b(?:you|you guys) do (?:phone )?calls\b/i.test(t), "calls"],
    [(t) => /\b(?:fridge|freezer)s? (?:limit|temp\w*|threshold)s?\b/i.test(t) && /\b(?:c and f|f and c|celsius and fahrenheit|fahrenheit and celsius|both scales|in c\b|in f\b)/i.test(t), "limits"],
    [(t) => /\b(?:information|details|info|more) (?:on|about) (?:the |your )?(?:pric\w*|costs?|plans?|fees?)\b/i.test(t), "price"],
    [(t) => ownPage && signedIn() && /\balert list\b[^?]*\b(?:same|different|differ)\b|\b(?:same|different)\b[^?]*\b(?:alert list|who gets alerts)\b/i.test(t), "teamcount"],
    [(t) => ownPage && signedIn() && /^\s*(?:the |our |my )?total (?:number of )?(?:fridges?|freezers?|units?|sensors?)\b/i.test(t), "count"],
    [(t) => ownPage && signedIn() && /\bwho (?:closed|answered|dealt with|handled|fixed|resolved|acknowledged|sorted)\b/i.test(t) && !/\b(?:can|could|should|will|is allowed|log|inspector|record|report|show)\b/i.test(t) && !PERIOD_WORDS.test(t) && !/\bwhy\b/i.test(t) && closedOnNamed(t), "pastalert"],
    [(t) => /\b(?:convert|what(?:'s| is))\b[^?]*-?\d+(?:\.\d+)?\s*°?\s*(?:f|c)\b[^?]*\b(?:in|to|into) (?:degrees )?(?:celsius|fahrenheit|c|f)\b|^\s*-?\d+(?:\.\d+)?\s*°?\s*(?:f|c) (?:in|to) (?:celsius|fahrenheit|c|f)\b/i.test(t), "celsius"],
    [(t) => /\btrial\b/i.test(t) && /\b(?:emails?|e-mails?|remind\w*|warn\w*|notif\w*|heads up|let (?:me|us) know|tell (?:me|us))\b/i.test(t) && /\b(?:end|ends|ending|over|expire\w*|run(?:s)? out|finish\w*)\b/i.test(t), "trialend"],
    [(t) => /\bhow (?:do|can|to|should) (?:i|we|you)?\s*(?:add|connect|set ?up|install|pair|hook up|link|register)\b[^?]*\b(?:a |my |the |new |another |our )?(?:temperature |wireless |wi-?fi |new |fridge |freezer )?(?:sensors?|probes?|devices?)\b/i.test(t) && !/\bhow many\b|\bcost\b|\bprice\b|\btrial\b|\bwhich\b|\bwhat (?:sensors?|kind|type|brand)\b|\bbuy\b|\bbluetooth\b|\bbut\b|\bnot\b|\bno\b|\bnothing\b/i.test(t), "connect"],
    [(t) => (/\b(?:close|closing|delete|deleting|cancel\w*)\s+(?:my |our |the )?account\b|\baccount\b[^?]*\b(?:closed|closing|deleted|deletion)\b/i.test(t)) && !/\b(?:unit|sensor|fridge|freezer|person|user|staff|someone|login|sign ?in|password|from)\b/i.test(t) && !namesOwn(t), "closeaccount"],
    [(t) => ownPage && signedIn() && /\b(?:food|stock)\b[^?]*\b(?:ok|okay|safe|fine)\b/i.test(t) && Boolean(liveUnitNamed(t)), "food"],
    [(t) => FOOD_TIME_ASK.test(t), "food"],
    [(t) => /\bmonthly fee\b|\bfee (?:per|a|each) month\b|\bsubscription (?:fee|cost|price)\b/i.test(t) && !/\bsetup\b|\bhidden\b|\bextra\b/i.test(t) && !unitTotal(t), "price"],
    [(t) => /\b(?:explain|tell me|walk me through)\b[^?]*\bhow (?:the )?(?:alerts?|alarms?|it|this|kryozyn|the system|the service) (?:work|works)\b|^\s*how do (?:the )?alerts work\b/i.test(t), "about"],
    [(t) => /\bhow (?:many|much) (?:hours|days|weeks|time)\b[^?]*\b(?:free )?trial\b|\btrial\b[^?]*\bhow (?:many|much) (?:hours|days|weeks)\b|\b\d+\s*(?:days?\s+)?or\s+\d+\s*days?\b[^?]*\b(?:free|trial)\b/i.test(t) && !/\bleft\b|\bremaining\b|\buntil\b|\btill\b|\bends?\b/i.test(t), "trial"],
    [(t) => /\b(?:how long|how many days|how much time|time|days)\b[^?]*\b(?:left|remaining)\b[^?]*\btrial\b|\btrial\b[^?]*\b(?:left|remaining)\b/i.test(t) && !/\bcalls?\b|\bsensors?\b/i.test(t), "trialend"],
    [(t) => /\bcancel(?:lation|ling|led)? (?:policy|terms|rules|fees?|notice|period)\b|\bnotice period\b/i.test(t), "cancel"],
    [(t) => /\b(?:beer|wine|keg|drinks?|bottle|soft drinks?|cider|ale) (?:cooler|fridge|chiller|cellar)s?\b/i.test(t) && /\b(?:range|temp\w*|limit|set|setting|should|ideal|degrees)\b/i.test(t) && !/\bho?w much\b|\bprice\b|\bcost\b|\bplan\b/i.test(t), "nonfridge"],
    [(t) => /\b(?:limit|max\w*|cap)\b[^?]*\bhow many (?:people|staff|numbers|phones)\b|\bhow many (?:people|numbers|phones|staff) can (?:get|receive|be on)\b/i.test(t), "team"],
    [(t) => /\b(?:does|will|would) (?:the )?(?:alert|text|sms|message)s?\b[^?]*\b(?:say|tell|show|include|mention|name)\b/i.test(t) && !/\bwhy\b|\bclosed\b|\bby hand\b/i.test(t), "alerttext"],
    [(t) => (/\b(?:wait|delay)\b[^?]*\bbefore\b[^?]*\b(?:alert|text|call)\w*/i.test(t) && /\b(?:fridges?|freezers?|walk-?ins?|coolers?)\b/i.test(t) || /\bhow long (?:does|do) (?:a |the )?(?:fridge|freezer)s? (?:wait|have)\b/i.test(t)) && !/\bchang\w*|\bset\b|\bdoor\b/i.test(t), "wait"],
    [(t) => ownPage && signedIn() && (/\b(?:which|what) (?:location|site|place|kitchen)\b[^?]*\b(?:most|more|fewest|fewer|least)\b[^?]*\b(?:units?|fridges?|freezers?|sensors?)\b|\bvs\.?\b[^?]*\b(?:more|most|fewer) (?:units?|fridges?|freezers?)\b/i.test(t)) && !/\btrouble|\balerts?\b|\balarms?\b|\bproblems?|\bissues?\b|\bwarm/i.test(t), "sites"],
    [(t) => ownPage && signedIn() && /\b(?:list|show|name|what are)\b[^?]*\b(?:units?|fridges?|freezers?|sensors?)\b/i.test(t) && placeNamedNow(t) && !/\bwarm|\balert|\blimit|\breadings?\b|\btemp\w*|\bhistory\b|\bgraph\b/i.test(t) && !pastPeriod(t), "count"],
    [(t) => ownPage && signedIn() && /\b(?:temp\w*|reading|how (?:cold|warm))\b/i.test(t) && /\bin (?:celsius|fahrenheit|c|f|°c|°f)\b/i.test(t) && namedNow(t), "status"],
    [(t) => /\b(?:fridge|freezer)s? limits?\b|\blimits? (?:do you|does it) start\b|\bstart(?:ing)? limits?\b/i.test(t) && /\bin (?:celsius|c|°c|fahrenheit|f)\b|\bcelsius\b/i.test(t) && !namedNow(t), "limits"],
  ];
  const PHRASES = [
    // 3.54.0, first of all: round 31's concepts (R31_PHRASES above).
    // 3.55.0, before them: round 32's (R32_PHRASES above).
    ...R32_PHRASES.map(([test, id]) => [{ test }, id]),
    ...R31_PHRASES.map(([test, id]) => [{ test }, id]),
    // 3.53.0, first: round 30's phrases (R30_PHRASES above), each its answer's fit too.
    ...R30_PHRASES.map(([test, id]) => [{ test }, id]),
    // 3.52.0, first: a bill worked out for a change or a count.
    [{ test: calcAsked }, "quote"],
    [{ test: unitQuoteAsked }, "quote"],
    // Help alone, another language, an insurer checking a report or
    // asking for a login, how many people, a person's number, who covers,
    // a plan never chosen, the default limit, the currency, a phone abroad,
    // a new person who should answer alerts, quiet hours set or asked
    // about, and who can see a proof report.
    [{ test: (t) => HELP_ALONE.test(String(t || "")) }, "helpmenu"],
    [{ test: langAsked }, "lang"],
    [{ test: verifyAsked }, "verify"],
    [{ test: insurerViewAsked }, "insurerview"],
    [{ test: (t) => ownPage && signedIn() && teamCountAsked(t) }, "teamcount"], [{ test: teamCountAsked }, "miss"],
    [{ test: contactAsked }, "contact"],
    [{ test: (t) => ownPage && signedIn() && holidayAsked(t) }, "holiday"],
    [{ test: noPlanAsked }, "trialafter"],
    [{ test: defaultLimitAsked }, "limits"],
    [{ test: currencyAsked }, "currency"],
    [{ test: phoneAbroadAsked }, "usphone"],
    [{ test: abroadTextAsked }, "country"],
    [{ test: addPersonAsked }, "addperson"],
    [{ test: quietSetAsked }, "quiet"], [{ test: quietNowAsked }, "quiet"],
    [{ test: (t) => PROOF_SEE_ASK.test(String(t || "")) || (PROOF_TRIAL_ASK.test(String(t || "")) && /\b(?:proof|report|monitor\w*)\b/i.test(String(t || ""))) }, "proof"],
    [{ test: liveFoodAsked }, "food"],
    [{ test: liveHowLongAsked }, "alarm"],
    [{ test: removeAlertAsked }, "removeperson"],
    // The unseen batch (3.52.0): the trial's length, the plan you're on,
    // the sensors supported, more than one location, Starter's one
    // location.
    [{ test: (t) => /\btrial(?:'s)? (?:length|long)\b|\blength of the (?:free )?trial\b/i.test(String(t || "")) }, "trial"],
    [{ test: (t) => ownPage && signedIn() && /\bwhat(?:'s| is) (?:my|our) (?:current )?plan\b|\b(?:which|what) plan (?:am i|are we) on\b/i.test(String(t || "")) }, "bill"],
    [{ test: (t) => /\bwhat (?:sensors?|probes?|thermometers?|brands?|devices?) (?:do you|does it|does kryozyn|can you) (?:support|work with|take|accept|read)\b/i.test(String(t || "")) }, "sensors"],
    [{ test: (t) => /\b(?:can|could) (?:i|we) (?:have|add|get|run|use it (?:for|at)) (?:more than one|multiple|several|two|2|a second|another) (?:locations?|sites?|restaurants?|shops?|caf[eé]s?)\b/i.test(String(t || "")) }, "addsite"],
    [{ test: (t) => ownPage && signedIn() && /^\s*(?:and |so |ok |okay )?(?:what|how) about (?:the |our |my )?[\w ,'’-]{2,60}\s*[?.!]*\s*$/i.test(String(t || "")) && (namedNow(t) || placeNamedNow(t)) && !HACK_ASK.test(String(t || "")) }, "status"],
    [{ test: (t) => !(ownPage && signedIn()) && /\bha(?:s|ve) (?:the |our |my )?[\w ,'’-]{0,40}? had (?:any )?(?:alerts?|alarms?|problems?|issues?)\b/i.test(String(t || "")) }, "miss"],
    [{ test: logAsked }, "log"],
    [{ test: (t) => ownPage && signedIn() && unitHistoryAsked(t) }, "week"],
    [{ test: (t) => ownPage && signedIn() && placeOkAsked(t) }, "status"],
    [{ test: (t) => /\b(?:are|is) (?:all )?(?:the |my |our )?(?:fridges?|freezers?|units?|coolers?)\b[^?]*\bset (?:to|at) -?\d+/i.test(String(t || "")) }, "limitnow"],
    [{ test: (t) => /\bvaccines?\b[^?]*\b(?:limits?|range|temp\w*)\b|\b(?:limits?|range|temp\w*)\b[^?]*\bvaccines?\b/i.test(String(t || "")) }, "pharmacy"],
    [{ test: (t) => /\b(?:which|what) (?:sensors?|probes?|thermometers?) (?:work|works|fit|suit|are best|go|can i use)\b/i.test(String(t || "")) }, "sensors"],
    [{ test: (t) => /\b(?:will|does|do|would) (?:it|you|kryozyn) (?:text|call|ring|phone|wake) (?:me|us)\b[^?]*\b(?:night|\d{1,2}\s?am|midnight|overnight|asleep)\b/i.test(String(t || "")) }, "calls"],
    [{ test: (t) => /\b(?:what(?:'s| is)|how long is) the alert wait\b|\balert wait for\b/i.test(String(t || "")) }, "wait"],
    [{ test: (t) => /\bwhat(?:'s| is| does)\b[^?]*\bstarter\b[^?]*\b(?:include|come with|get|cover|have|give)\b|\bwhat(?:'s| is) (?:in|included in) (?:the )?starter\b/i.test(String(t || "")) }, "starter"],
    [{ test: (t) => /\bper (?:fridge|freezer|sensor|unit|device)\b|\b(?:fridge|sensor|unit)[\s-]by[\s-](?:fridge|sensor|unit)\b/i.test(String(t || "")) && /\b(?:cost|price|pay|charge|how much|fee)\b/i.test(String(t || "")) }, "price"],
    [{ test: (t) => !(ownPage && signedIn()) && holidayAsked(t) && !IF_ASK.test(String(t || "")) && !/\bwhat happens\b/i.test(String(t || "")) }, "oncall"],
    [{ test: (t) => !(ownPage && signedIn()) && holidayAsked(t) }, "pause"],
    // 3.51.0, first: Bluetooth, a role changed, the account's clock, a
    // card, a longer trial, a fridge past the plan, a real person, sensors
    // online, an inspector, the locations, a unit's past alert, a number
    // checked, a month before monitoring, one shop's price, the chain
    // discount, a plan's limits, the bill and a unit's limit.
    [{ test: btAsked }, "bluetooth"],
    [{ test: roleChangeAsked }, "rolechange"],
    [{ test: tzAsked }, "timezone"], [{ test: (t) => !(ownPage && signedIn()) && tzAsked(t) }, "miss"],
    [{ test: nocardAsked }, "nocard"],
    [{ test: longerAsked }, "longertrial"],
    [{ test: extraAsked }, "extraunit"],
    [{ test: humanAsked }, "human"],
    [{ test: onlineAsked }, "online"], [{ test: (t) => !(ownPage && signedIn()) && onlineAsked(t) }, "miss"],
    [{ test: acceptAsked }, "accept"],
    [{ test: locationsAsked }, "sites"], [{ test: (t) => !(ownPage && signedIn()) && locationsAsked(t) }, "miss"],
    [{ test: (t) => ownPage && signedIn() && countAsked(t) }, "count"],
    [{ test: unitPastAsked }, "pastalert"],
    [{ test: numberCheckAsked }, "number"],
    [{ test: monthAlertsAsked }, "week"],
    [{ test: shopOneAsked }, "quote"],
    [{ test: discountAsked }, "quote"],
    [{ test: planCapAsked }, "plan"],
    [{ test: ownBillAsked }, "bill"],
    [{ test: unitLimitAsked }, "limitnow"],
    [{ test: visitorLimitAsked }, "limits"],
    [{ test: callsLeftAsked }, "callsleft"],
    [{ test: (t) => !(ownPage && signedIn()) && WHAT_HAPPENED.test(String(t || "")) && UNIT_WORDS.test(String(t || "")) }, "miss"],
    // 3.50.0, first: going bust, a hack, a login for part of the console,
    // turning a fridge colder, closing the account for good, the trial's
    // sensors, paying a bill, Starter honestly, a unit's week, an alert
    // left open, a cellar, the unit with the most alerts, two phones at
    // once and who else gets it.
    [{ test: bustAsked }, "bust"],
    [{ test: (t) => HACK_ASK.test(String(t || "")) && !/\bheart attack\b/i.test(String(t || "")) }, "security"],
    [{ test: controlAsked }, "control"],
    [{ test: narrowAsked }, "narrowrole"],
    [{ test: closeAsked }, "closeaccount"],
    [{ test: trialCapAsked }, "trialunits"],
    [{ test: cardAsked }, "paycard"],
    [{ test: starterAsked }, "starter"],
    [{ test: unitWeekAsked }, "unitweek"], [{ test: (t) => !(ownPage && signedIn()) && unitWeekAsked(t) }, "miss"],
    [{ test: escalateAsked }, "escalate"],
    [{ test: nonFridgeAsked }, "nonfridge"],
    [{ test: unitRankAsked }, "worstsite"], [{ test: (t) => !(ownPage && signedIn()) && unitRankAsked(t) }, "miss"],
    [{ test: sameTimeAsked }, "calls"],
    [{ test: whoElseAsked }, "calls"],
    [/\bwhat do (?:i|we) owe\b|\bdo (?:i|we) owe\b|\bhow much do (?:i|we) owe\b|^\s*(?:any|are there (?:any )?|do (?:i|we) have (?:any )?)(?:unpaid|outstanding|overdue) (?:bills?|invoices?)\b/i, "bill"],
    [{ test: (t) => !(ownPage && signedIn()) && /^\s*(?:(?:um+|so|ok|hi),?\s+)?is (?:the|my|our) (?![\w ,'’-]*\b(?:food|milk|cheese|stock|meat|fish|cream|cakes?|stuff|in the|in our|in my)\b)[\w ,'’-]{0,30}?(?:fridge|freezer|cooler|walk-?in|chiller|unit) (?:still )?(?:too )?(?:warm|cold|hot|ok|okay|fine|alright)\b/i.test(String(t || "")) }, "status"],
    // 3.49.0, first: a share of what it saves (never the food kept figure),
    // where the data is stored (never how long), the business's own name
    // (never the maker's), why a person kept or threw the food (their
    // closed alert), a person on the account, last night's warmest,
    // downloading everything, a new password, what stops alerts, the
    // roles and the cheapest plan.
    [{ test: (t) => COMMISSION_ASK.test(String(t || "")) && !/\bsetup fee\b|\bhidden\b/i.test(String(t || "")) }, "commission"],
    [{ test: (t) => DATA_WHERE_ASK.test(String(t || "")) && !/\bexport\b|\bdownload\w*/i.test(String(t || "")) }, "datawhere"],
    [{ test: bizNameAsked }, "bizname"],
    [{ test: (t) => Boolean(foodPersonAsked(t)) }, "pastalert"],
    [{ test: (t) => Boolean(personAsked(t)) }, "person"],
    [{ test: overnightAsked }, "overnight"],
    [{ test: exportAsked }, "export"],
    [{ test: pwAsked }, "pwchange"],
    [{ test: lapseAsked }, "lapse"],
    [{ test: (t) => ROLES_ASK.test(String(t || "")) && !roleName(t) }, "roles"],
    [{ test: cheapAsked }, "cheapest"],
    [/\bwhat (?:sensors?|probes?|thermometers?) (?:can|do|should|could|will) (?:i|we) (?:use|buy|get)\b|\b(?:which|what) (?:sensor |thermometer )?brands?\b|\bwhat make of (?:sensor|thermometer|probe)\b/i, "sensors"],
    [/\bweather\b/i, "miss"],
    [{ test: offTopic }, "miss"],
    // Who is next when nobody answers: the calls answer, with names.
    // The price once the trial ends: what comes after it, with prices.
    [/\b(?:how much|cost|costs|price|pay|charge)\b[^?]*\b(?:after|once|when) (?:the |my |our |your )?(?:free )?trial\b|\b(?:after|once|when) (?:the |my |our )?(?:free )?trial(?: ends| is over| finishes| runs out)?\b[^?]*\b(?:how much|cost|price|pay)\b|\bprice after (?:the )?trial\b|\b(?:after|once|when) (?:the |my |our )?free (?:period|weeks?|time)\b[^?]*\b(?:charged?|pay|cost|price|how much)\b|\b(?:after|once|when) (?:the |my |our )?(?:14|fourteen) (?:free )?days\b|\bafter (?:14|fourteen) days\b[^?]*\bhow much\b/i, "trialafter"],
    [WHO_NEXT, "calls"],
    // No sensor yet: try it without one.
    [NO_SENSOR_YET, "try"],
    // Outside the US, by a city.
    [CITY_ABROAD, "country"],
    // No smartphones.
    [NO_SMARTPHONE, "anyphone"],
    // What to do first.
    [FIRST_STEP, "next"],
    // Closed for weeks or months: the account pause.
    [LONG_CLOSE, "pause"],
    // Pharmacies.
    [{ test: (t) => PHARMACY_ASK.test(String(t || "")) && !isQuote(t) && !/\d/.test(String(t || "")) }, "pharmacy"],
    // A unit with the wrong name, or called something else.
    [NAME_WRONG, "rename"],
    // Taking someone off the alerts.
    [TAKE_OFF, "removeperson"],
    // A number's format, a country code, a UK mobile.
    [NUMBER_FORMAT, "number"],
    // The stuff in a unit: is it still OK to use.
    [FOOD_USE, "food"],
    // Monthly now, yearly later.
    [YEARLY_LATER, "yearly"],
    // 3.48.0, first: proof of monitoring for an insurer, before anything
    // about insurance ("how do I give the insurance company proof we
    // monitor 24/7" got the food-loss pack).
    [{ test: proofAsked }, "proof"],
    [{ test: aboutAsked }, "about"],
    [{ test: (t) => RENAME_ASK.test(String(t || "")) && !/\b(?:person|people|someone|staff|contact|my name|his name|her name|their name|user ?name|password|email|number|chef|manager)\b/i.test(String(t || "")) && (UNIT_WORDS.test(String(t || "")) || namedNow(t) || /\brenam|\b(?:locations?|sites?|sensors?)\b/i.test(String(t || ""))) }, "rename"],
    [{ test: (t) => PLAN_CHANGE_ASK.test(String(t || "")) && !/\bhow much\b|\bshould\b|\bbetter\b|\bbest\b|\b(?:starter|growth|enterprise) or (?:starter|growth|enterprise)\b|\bcost\b|\bprice\b|\bdifference\b|\bcompare\b|\bwhich plan\b|\bvs\b|\bversus\b|\bcall\w*\b|\bphone\b/i.test(String(t || "")) }, "planchange"],
    [{ test: (t) => ANYPHONE_ASK.test(String(t || "")) && !/\bnumbers?\b|\bchang\w*|\blost\b|\bbroke\w*|\bstolen\b|\bupgrad\w*/i.test(String(t || "")) }, "anyphone"],
    [{ test: (t) => GUARANTEE_ASK.test(String(t || "")) && !/\bfood\b|\bstock\b|\bsensors? (?:brand|model)\b|\bmoney[\s-]back\b|\brefund\w*/i.test(String(t || "")) }, "guarantee"],
    // The audit of every leading "Yes" or "No" (3.48.0): a question that
    // asks whether something is needed, or is the only way, gets the
    // answer that says "No." to it.
    [/\bneed (?:a |any |the |my own |special )?(?:sensors?|hardware|thermometers?|probes?|devices?|gateways?|hubs?)\b[^?]*\b(?:to )?(?:try|test|see|demo|start the trial|use the trial|for the trial)\b/i, "try"],
    [/\b(?:need|have|has) to (?:download|install)\b[^?]*\b(?:anything|an? app|something)\b|\bdownload anything\b/i, "app"],
    [{ test: (t) => /\bwhat does (?:the |my |our )?[\w ,'’-]{0,40}?\bread\b(?:\s+(?:now|right now|at the moment|currently))?\s*[?.!]*\s*$/i.test(String(t || "")) && (UNIT_WORDS.test(String(t || "")) || namedNow(t)) }, "status"],
    [/\bwhat(?:'|’)?s (?:in|on) (?:the |an |my )?(?:inspector(?:'|’)?s? |health )?(?:log|logbook)\b|\bwhat (?:does|will) (?:the |an )?(?:inspector(?:'|’)?s? )?log (?:show|contain|have|include)\b/i, "log"],
    [{ test: (t) => /\b(?:starter|growth|enterprise)\b[^?]*\b(?:phones?|phoning|calls?|calling|rings?|ringing)\b|\b(?:phones?|phoning|calls?|calling|rings?|ringing)\b[^?]*\b(?:starter|growth|enterprise)\b/i.test(String(t || "")) && !/\bhow much\b|\bcost\w*|\bprice\w*|\bcheapest\b|\bdifference\b|\bcompare\b|\bvs\b|\bversus\b|\bmove\b|\bswitch\b|\bupgrad\w*/i.test(String(t || "")) }, "calls"],
    [/\b(?:separate|another|second|new|different|own|extra) (?:accounts?|log ?ins?|sign[\s-]?ups?|subscriptions?|consoles?) (?:for|per) (?:each|every|another|the other|a second|our other|my other|a new)? ?(?:sites?|locations?|restaurants?|stores?|branch(?:es)?|kitchens?|shops?)\b/i, "addsite"],
    [/\b(?:need|have to have|requires?|must have)\b[^?]*\b(?:computers?|laptops?|pcs?|desktops?|macs?)\b|\b(?:computer|desktop|laptop|pc) only\b/i, "mobile"],
    [/\b(?:alert )?wait\b[^?]*\b(?:fixed|set in stone|the same for (?:all|every)|permanent)\b|\bfixed (?:alert )?wait\b/i, "wait"],
    [/\b(?:connect|hook (?:up )?|set ?up|add|pair|link)\w*\b[^?]*\b(?:monnit|sensorpush|elitech|dickson|govee)\b/i, "connect"],
    [/\b(?:only|just|exclusively) (?:for|meant for|made for|designed for|built for) (?:restaurants?|caf[eé]s?|food|kitchens?|food (?:businesses|places)|hospitality)\b/i, "cafe"],
    [{ test: (t) => COUNTRY_ASK.test(String(t || "")) && !/\bcanad/i.test(String(t || "")) && !/\benglish (?:only|language)\b|\bin english\b|\bplain english\b/i.test(String(t || ""))
      && /\b(?:work\w*|use|using|available|support\w*|operate|serve|sell|ship|offer|get|texts?|numbers?|phones?|mobiles?|staff|customers?|based|sign ?up|run|kitchens?|restaurants?|cafes?|caf[eé]s?|countries|international\w*|abroad|overseas|outside)\b/i.test(String(t || "")) }, "country"],
    [{ test: (t) => ownPage && signedIn() && (closerAsked(t) || lastProblemAsked(t)) }, "week"],
    [{ test: (t) => !(ownPage && signedIn()) && (closerAsked(t) || (LAST_PROBLEM.test(String(t || "")) && UNIT_WORDS.test(String(t || "")))) }, "miss"],
    [{ test: (t) => ownPage && signedIn() && COST_OF_ALERT.test(String(t || "")) }, "lossnote"],
    [{ test: (t) => !(ownPage && signedIn()) && COST_OF_ALERT.test(String(t || "")) }, "miss"],
    [{ test: (t) => (CALL_ONLY.test(String(t || "")) && !/\bemail\b|\bwhats ?app\b/i.test(String(t || ""))) || (/\b(?:trial|try|hear|test)\b[^?]*\b(?:phone\w*|calls?|ring\w*)\b|\b(?:phone|calls?|ring)\b[^?]*\b(?:on|in|during|with) (?:the |a |my )?(?:free )?trial\b|\bsounds? like\b[^?]*\bcall\b|\bcall\b[^?]*\bsounds? like\b/i.test(String(t || ""))
      && !/\bhow many\b|\bleft\b|\bremaining\b|\bnumbers?\b|\bnobody\b|\bno one\b|\binclud\w*|\bnothing\b|\bnever\b|\bdidn'?t\b|\bnot\b|\bno text\b|\bwhy\b/i.test(String(t || ""))) }, "calls"],
    [{ test: (t) => REGISTRATION_ASK.test(String(t || "")) && /\b(?:you|your|kryozyn|company|business|firm|mtrx|horizyn|behind|this)\b/i.test(String(t || "")) && !/\b(?:my|our) (?:business|company|restaurant|cafe|café|kitchen|shop)\b|\bregister (?:my|a|our|the) (?:sensor|unit|fridge|device)|\bsign ?up\b|\baccount\b/i.test(String(t || "")) }, "company"],
    // 3.46.0, first: WhatsApp and the like; whether the company is real;
    // a test text that didn't come.
    [/\bwhats ?app\b|\btelegram\b|\b(?:facebook )?messenger\b|\bimessage\b|\bviber\b|\bwechat\b|\b(?:signal|whats ?app) or (?:signal|whats ?app)\b|\bon signal\b|\bvia signal\b/i, "channels"],
    [/\b(?:real|legit(?:imate)?|genuine|trustworthy|proper|actual) (?:company|business|firm|outfit)\b|\bis (?:this|it|kryozyn|this (?:app|site|service|company)) (?:legit(?:imate)?|real|a scam|a real (?:company|business)|genuine|trustworthy)\b|\bwho(?:'|’)?s (?:actually |really )?behind\b|\bwho is (?:actually |really )?behind\b|\bcompany or (?:one|a) (?:person|guy|man|individual)\b|\bwho (?:makes|made|owns|runs|built|created|developed) (?:this|it|kryozyn|the app|this app|this service|this site|you)\b|\bwhat company (?:is|makes|owns|runs)\b|\bwhat company is this\b|\b(?:are you|is kryozyn) a (?:real )?(?:company|business)\b|\bwhich company\b|\bcompany behind\b|\bregistered (?:company|business|firm|outfit)\b|\bside (?:project|hustle|gig)\b|\bone[\s-]man band\b|\b(?:real|proper|actual) (?:\w+ )?(?:company|business)\b(?![^?]*\b(?:cafe|restaurant|kitchen|mine|my|our)\b)|\bbehind (?:this|it|kryozyn)(?: app| service| site)?\s*[?.!]*\s*$/i, "company"],
    [{ test: (t) => /\btest(?:s|ed|ing)?\b/i.test(String(t || "")) && !/\btest[\s-]?drive\b/i.test(String(t || ""))
      && /\b(?:didn'?t|did not|never|nothing|not (?:received|receiv\w*|arriv\w*|com\w*|work\w*|get|got|show\w*)|no (?:text|message|sms)|got nothing|hasn'?t|haven'?t|wasn'?t|won'?t|doesn'?t|isn'?t|failed|why no)\b/i.test(String(t || "")) }, "testfail"],
    // Why an alert's text didn't come: the delivery record (texts off
    // first), never the unit's alarm.
    [/\bwhy (?:no|not a|wasn'?t (?:there )?an?|weren'?t (?:there )?any) (?:texts?|sms|messages?)\b|\bwhy (?:didn'?t|did not|did nobody|did no ?one|hasn'?t|haven'?t|wasn'?t|weren'?t)\b[^?]*\b(?:texts?|texted|sms|messages?)\b|\bwhy (?:didn'?t|did not)\b[^?]*\b(?:get|got|receive)\b[^?]*\b(?:alerts?|alarms?|notifications?|notified)\b|\bhow come\b[^?]*\b(?:never|no|not|didn'?t|nobody|no ?one)\b[^?]*\b(?:texts?|texted|sms)\b|\bwhy (?:did|was|were|have|has) (?:i|we|they|you|he|she|[a-z]+) not\b[^?]*\b(?:get|got|receive|received|texted|told|notified)\b/i, "delivery"],
    [/\b(?:do|does|will|would|can|could) (?:my|our|the) (?:[\w-]+ )?(?:staff|team|crew|employees?|chefs?|cooks?|managers?|workers?)\b[^?]*\b(?:get|receive|see) (?:the |these |those )?(?:alerts?|texts?|alarms?)\b/i, "team"],
    [{ test: usageAsked }, "usage"], [{ test: (t) => !(ownPage && signedIn()) && usageAsked(t) && !/\btrial\b/i.test(String(t || "")) }, "miss"],
    [WORST_SITE, "worstsite"], [{ test: (t) => !(ownPage && signedIn()) && WORST_SITE.test(String(t || "")) }, "miss"],
    // 3.47.0, first: who can answer alerts by role; what the alert text
    // says; how many texts go out; how long records are kept; a unit's
    // limit and wait; a past period's readings (History, never the status
    // now); what happened to the food in an alert that is over; a food
    // truck or a coffee cart.
    [{ test: (t) => /^\s*(?:is |are )?(?:there )?(?:anything|something|any (?:fridges?|freezers?|units?|coolers?))\b[^?]*\b(?:too warm|too cold|warm|out of range|over (?:the|its|their) limits?)\b/i.test(String(t || "")) && NOW_STATUS_NOT(String(t || "")) && !IF_ASK.test(String(t || "")) }, "status"],
    [/\bhow many days\b[^?]*\b(?:left|remaining|to go)\b|\bdays? (?:do i|have i|are) (?:have |got )?left\b/i, "trialend"],
    [/\bbuilt[\s-]?in(?:to)?\b[^?]*\b(?:alarms?|thermometers?|beepers?)\b|\b(?:alarms?|thermometers?|beepers?)\b[^?]*\b(?:already )?built[\s-]?in(?:to)?\b|\bbetter than (?:the|my|a|an|our) (?:\w+ )?(?:alarms?|thermometers?|beepers?|loggers?)\b/i, "versus"],
    [{ test: (t) => ownPage && signedIn() && KEEPS_GOING.test(String(t || "")) && namedNow(t) }, "week"],
    [{ test: roleAsked }, "canrole"], [{ test: (t) => !(ownPage && signedIn()) && roleAsked(t) }, "miss"],
    [{ test: (t) => /\b(?:viewers?|operators?)\b/i.test(String(t || "")) && /\b(?:can|could|able|allowed|what)\b/i.test(String(t || "")) && !/\blimits?\b|\bthresholds?\b/i.test(String(t || "")) }, "addlogin"],
    [{ test: (t) => ALERT_TEXT_ASK.test(String(t || "")) && !/\b(?:chang\w*|customi[sz]\w*|edit\w*|reword\w*|rewrit\w*|personali[sz]\w*|my own)\b|\d/i.test(String(t || "")) }, "alerttext"],
    [{ test: (t) => TEXT_CAP_ASK.test(String(t || "")) && !/\b(?:last|this) (?:week|month)\b|\byesterday\b|\bdid (?:we|you)\b|\bdoors?\b/i.test(String(t || "")) }, "textcap"],
    // 3.48.0: "are there limits on texts" is the text cap, not a unit's
    // temperature limit: a limit, a cap or a maximum with texts or messages.
    [{ test: (t) => TEXT_CAP_PLAIN.test(String(t || "")) && !/\btemp\w*|\bdegrees?\b|°|\bwarm\w*|\bcold\w*|\bover (?:the|its|a) limit\b|\bthe limit is\b|\b(?:say|says|show|shows|mention)\b|\b(?:last|this) (?:week|month)\b|\byesterday\b|\bdid (?:we|you)\b|\bfridges?\b|\bfreezers?\b|\bsensors?\b|\bunits?\b|\blocations?\b|\busers?\b|\bpeople\b|\bcharacters?\b|\blength\b|\blong\b/i.test(String(t || "")) }, "textcap"],
    [KEEP_ASK, "retention"],
    [{ test: (t) => LIMIT_CUE.test(String(t || "")) && LIMIT_SENSE.test(String(t || "")) && !LIMIT_CHANGE.test(String(t || "")) && !/\d|\bneeds? to\b|\bhow many\b|\btexts? (?:a|per) day\b|\bfood\b|\bstock\b|\bwhat(?:'|’)?s the (?:limit|threshold)\b/i.test(String(t || ""))
      && (UNIT_WORDS.test(String(t || "")) || namedNow(t) || /\bwalk-?ins?\b/i.test(String(t || ""))) }, "limitnow"],
    [{ test: pastReadingAsked }, "history"],
    [{ test: (t) => ownPage && signedIn() && FOOD_FATE.test(String(t || "")) && (namedNow(t) || /\b(?:incident|alert|alarm|problem)\b/i.test(String(t || ""))) }, "week"],
    [{ test: (t) => ownPage && signedIn() && FOOD_FATE.test(String(t || "")) }, "lossnote"],
    [{ test: (t) => !(ownPage && signedIn()) && FOOD_FATE.test(String(t || "")) }, "miss"],
    [{ test: (t) => MOBILE_SHOP.test(String(t || "")) && /\b(?:work\w*|use|suit\w*|ok|okay|good|fine|need)\b/i.test(String(t || "")) }, "cafe"],
    // 3.40.0, first: hello on its own; what Kryozyn is; the sensor key; a
    // reading typed in and the limits ("should" is never which fridge
    // needs you); calls left; the trial's end; the food kept; turning texts
    // on; a cheap alarm; how long setup takes; the next step; the forecast;
    // a count at each location; the food on a unit and a day; a food truck.
    [/^\s*(?:hi|hello|hey|hiya|howdy|yo|good (?:morning|afternoon|evening))(?:\s+(?:there|pilot|team))?[\s!.,?]*$/i, "hello"],
    // 3.41.0, first: who can see the readings, and which sensor to buy,
    // before anything about your fridges ("Who can see my temperature
    // readings?" got "Sign in to see your fridges"); a new phone number
    // before the phone; the alert wait before the door; after the trial
    // before its end date.
    [WHO_SEES, "privacy"],
    [/\b(?:private(?! (?:aviation|jets?|hangars?|planes?))|privacy|confidential)\b|\b(?:my|our) (?:data|readings|information|info)\b[^?]*\b(?:safe|secure|shared?|sold|private|protected)\b|\b(?:shared?|sold) (?:with|to) (?:anyone|anybody|others|third parties|other companies)\b|\b(?:sell|share)s? (?:my|our) (?:data|readings|information)\b/i, "privacy"],
    // 3.48.0: selling, sharing, adverts, training or protecting the data,
    // however it's put ("do you sell my temperature readings to anyone").
    [{ test: (t) => /\b(?:data|readings?|info(?:rmation)?|records?|details|numbers)\b|\bwhat (?:my|our) (?:sensors?|units?|fridges?) (?:report|send|say|record)\b/i.test(String(t || "")) && !/\b(?:sensors?|fridges?) (?:data ?sheets?|specs?)\b|\bhow long\b|\bdelete\b|\bexport\b|\bdownload\b/i.test(String(t || ""))
      && /\bsold\b|\bsell\w*|\bbuy\w*|\bbought\b|\bhand\w* (?:\w+ )*(?:to|over|on)\b|\bcop(?:y|ies) of\b|\bat risk\b|\bencrypt\w*|\bshar(?:e|ed|es|ing)\b|\bthird[\s-]part\w*|\badverti\w*|\bmarketers?\b|\btrain(?:s|ed|ing)? (?:an? )?(?:ai|models?|anything)\b|\bused? (?:to|for) train\w*|\bpass(?:ed|es)? (?:on|it on)\b|\bpass (?:my|our|the|any) \w+ (?:on|to)\b|\bprotect\w*|\btrust (?:you|kryozyn)\b|\bmonetis\w*|\bmonetiz\w*|\bwhat (?:data|information|info) do you (?:keep|hold|have|collect|store)\b|\bwhat do you do with (?:my|our) (?:data|info\w*)\b/i.test(String(t || "")) }, "privacy"],
    [/\badvertis\w*\b[^?]*\b(?:my|our) (?:info\w*|data)\b/i, "privacy"],
    // 3.42.0, first: what is not ours to answer, then a battery, HACCP,
    // how long data is kept, recording the food, quiet at night, taking
    // a unit off, another sign-in, who gets the alerts, fees, paying
    // yearly, a sensor with no readings. Each needs its intent words: a
    // confident wrong answer is worse than the honest note.
    [NOT_OURS, "miss"],
    // 3.43.0, first: why no call came; a unit being defrosted or cleaned;
    // a limit or a wait to change; anything in the past (the 7-day
    // history, never what is open now); a phone buzzing or a weekend
    // (quiet hours, never "Yes, on plans with calls"); adding someone;
    // and the common questions that had no answer.
    [WHY_NO_CALL, "whycall"],
    // 3.45.0, first: what is not ours (cooking temperatures, the weather,
    // opening a door, opening hours); a fridge hacked; who an alert
    // reached; Closed by hand; texts off; a sensor's scale; a door opened;
    // a key in with nothing showing; what a unit should be set to; which
    // one is the problem; a unit's own limit.
    [{ test: (t) => /\btemp(?:erature)?s?\b|\bdegrees\b|\bheld at\b|\bhow (?:hot|cold|warm)\b/i.test(String(t || "")) && /\b(?:soup|chicken|rice|meat|beef|pork|fish|seafood|eggs?|milk|sauce|gravy|stew|curry|pizza|burgers?|turkey|leftovers|buffet|bain[\s-]?marie)\b/i.test(String(t || ""))
      && !/\b(?:fridges?|freezers?|walk-?ins?|coolers?|chillers?|displays?|units?|safe|ok|okay|still|throw|bin|keep|kept)\b/i.test(String(t || "")) }, "miss"],
    [/\btemp(?:erature)?s?\b[^?]*\b(?:cook(?:ed|ing)?|reheat\w*|core|internal|hot[\s-]?hold\w*|outside|weather|room)\b|\b(?:cook(?:ed|ing)?|reheat\w*)\b[^?]*\btemp(?:erature)?s?\b|^\s*how (?:do|can|should) (?:i|we|you) (?:open|close|shut|fix|unlock|lock|repair)\b[^?]*\bdoors?\b|\bdoors? (?:won'?t|doesn'?t|will not|does not|isn'?t) (?:close|shut|seal|open|closing|shutting|sealing)\b|\b(?:are you|is (?:it|kryozyn|support|the office))\b[^?]*\b(?:open|closed)\b[^?]*\b(?:on )?(?:sundays?|saturdays?|weekends?|holidays?|christmas)\b/i, "miss"],
    [{ test: securityAsked }, "security"],
    [{ test: whoToldAsked }, "whotold"],
    [/\bclos(?:e|ed|es|ing) (?:it |them |the alert |an alert |alerts |this |that )?(?:by hand|anyway)\b|\bclose anyway\b/i, "closedhand"],
    [/\btexts?(?: and calls)? (?:are|is) (?:off|switched off|turned off|disabled|not (?:switched|turned) on)\b|\btexts? off\b|\btexting (?:is )?(?:off|switched off|not (?:switched |turned )?on)\b|\bwhy (?:are|is) (?:the )?text(?:s|ing) (?:switched |turned )?off\b|\bbanner\b[^?]*\btexts?\b|\btexts?\b[^?]*\bbanner\b/i, "textsoff"],
    [/\b(?:the )?texts? (?:are |is )?working\b/i, "testalert"],
    [{ test: (t) => !/\bcanad/i.test(String(t || "")) && !READING_RE.test(String(t || "")) && !READING_FOR.test(String(t || ""))
      && /\bcelsius\b|\bfahrenheit\b|°\s?[cf]\b|\bcentigrade\b|\b(?:reads?|reports?|sends?) in c\b|\bsays? the unit\b|\bdoes(?:n'?t| not) say (?:the|its|which) (?:unit|scale)\b/i.test(String(t || "")) }, "celsius"],
    [{ test: doorAsked }, "door"],
    [/\bkeys?\b[^?]*\b(?:nothing|no (?:readings?|data|temp\w*|numbers?)|still (?:waiting|blank|empty|says waiting|nothing)|blank|empty|not (?:showing|working|appearing|coming))\b|\b(?:sensor|it)\b[^?]*\b(?:connected|set up|installed|plugged in|paired)\b[^?]*\b(?:but|still)\b[^?]*\b(?:nothing|no (?:readings?|data|temp\w*)|blank|empty|waiting)\b|\bsensor\b[^?]*\b(?:blank|empty)\b|\bwizard\b[^?]*\b(?:no|nothing)\b[^?]*\b(?:data|readings?|showing|happen\w*)\b|\bstill (?:says |shows |on )?waiting\b|\bsays waiting\b/i, "noreadings"],
    [{ test: setToAsked }, "limits"],
    [{ test: setFigureAsked }, "limit"],
    [{ test: foodNamedAsked }, "food"],
    [{ test: (t) => ownPage && signedIn() && /\bwhat(?:'|’)?s (?:the )?(?:limit|threshold|alarm (?:limit|temp(?:erature)?)) (?:on|of|for|set on) (?:the|my|our)\b/i.test(String(t || "")) && namedNow(t) }, "limit"],
    [{ test: (t) => !pastAsked(t) && /\bwhich (?:one|fridge|freezer|unit|cooler|walk-?in|chiller)s?\b[^?]*\b(?:problems?|issues?|wrong|playing up|acting up|misbehaving|broken|faulty)\b|\bproblem (?:fridge|freezer|unit|cooler)s?\b/i.test(String(t || "")) }, "status"],
    [{ test: unitReadingAsked }, "status"],
    [/\b(?:is|are) (?:the |my |our )?[\w ,'’-]{0,40}?\b(?:fridges?|freezers?|coolers?|walk-?ins?|units?|chillers?|displays?)\b(?: \d+)? (?:back to normal|back in range|ok again|okay again|fine again|working again|recovered|cold again)\b/i, "status"],
    [/\bhow (?:did|have) we (?:do|done|get on|been doing)\b(?![^?]*\b(?:alerts?|alarms?|last week|this week)\b)/i, "did"],
    // 3.44.0, first: a what-if (how the alerts work when a unit fails at
    // night or on a holiday, the calls, the power), a manager kept to one
    // location, a test alert, a past day's readings, who is covering,
    // seeing it without signing up, and the basics that had no answer.
    [{ test: (t) => whatIf(t) === "calls" }, "calls"], [{ test: (t) => whatIf(t) === "power" }, "power"],
    [{ test: (t) => whatIf(t) === "battery" }, "battery"], [{ test: (t) => whatIf(t) === "door" }, "door"],
    [{ test: (t) => whatIf(t) === "noreadings" }, "noreadings"], [{ test: (t) => whatIf(t) === "ifwarm" }, "ifwarm"],
    [{ test: (t) => /\bpaus\w*|\bsnooze\w*|\bholidays?\b|\bclos(?:ed|ing)\b/i.test(String(t || "")) && placeNamedNow(t) && !UNIT_WORDS.test(String(t || "")) && !/\balert|\balarm/i.test(String(t || "")) }, "miss"],
    [/\bmove\b[^?]*\b(?:sensors?|units?|fridges?|freezers?)\b[^?]*\b(?:to|between) (?:another|a different|the other|other|a new)\b/i, "miss"],
    [{ test: siteScopeAsked }, "sitescope"],
    [{ test: (t) => /\b(?:warmest|hottest|coldest)\b/i.test(String(t || "")) && !(ownPage && signedIn()) }, "miss"],
    [/\bcosts? extra\b|\bextra (?:for|per) (?:texts?|sms|messages?|calls?|alerts?)\b|\bpay (?:for|per) (?:each |every )?(?:texts?|sms|messages?|alerts?)\b/i, "fees"],
    [/\b(?:check|make sure|see if|test|know)\b[^?]*\b(?:texts?|alerts?)\b[^?]*\b(?:reach\w*|arriv\w*|gets? to|come through|comes through|get through|work(?:s|ing)?)\b/i, "testalert"],
    [/\bmore time before\b|\b(?:longer|more time) (?:before|until|till) (?:it )?(?:alerts?|texts?|alarms?|warns?)\b/i, "wait"],
    [/\bwho (?:gets?|is|are) (?:texted|alerted|called|woken|the (?:alerts?|texts?))\b[^?]*(?:\bat night\b|\bnights?\b|\bovernight\b|\b\d{1,2}\s?am\b)/i, "quiet"],
    [/\btest (?:alerts?|texts?|messages?|sms|calls?)\b|\bsend (?:me |us |a )?(?:a )?test\b|\btest(?:ing)? (?:the |my |our )?(?:alerts?|texts?|notifications?|alarms?)\b|\b(?:check|make sure|see if|know if|know that) (?:the |my |our )?(?:alerts?|texts?) (?:work|works|arrive|come through|get through|are working)\b/i, "testalert"],
    [{ test: (t) => !/\b(?:highest|warmest|hottest|peak|max(?:imum)?|lowest|coldest|minimum|worst|alerts?|alarms?|inspect\w*|health|department|log|records?|print|pdf|download|export|food)\b/i.test(String(t || "")) && HISTORY_ASK.test(String(t || "")) }, "history"],
    [/\b(?:who(?:'s|’s| is| are)?|anyone|anybody|someone|somebody|is there)\b[^?]*\bon[\s-]*call\b|\bwho(?:'s|’s| is)? covering\b|\bcovering (?:tonight|tomorrow|this weekend|the weekend|nights?)\b|\bhand ?over\b|\bhandover\b|\bswap (?:shifts?|turns?|with)\b|\bshift swap\b|\b(?:someone|somebody|anyone) else\b[^?]*\b(?:get|take|cover|receive|have|answer)\b[^?]*\b(?:alerts?|texts?|nights?|weekends?|calls?|on call|over)\b/i, "oncall"],
    [/\bhook(?:ing)? (?:up|in)\b|\bhook (?:it|my|the|a|our) [\w ]{0,20}?(?:up|in)\b|\blink (?:up )?(?:my|the|a|our) (?:sensor|thermometer|probe)\b|\bget (?:my|the|our) (?:sensor|probe)s? (?:working|going|connected|online|set up)\b|\bconnect (?:my|the|a|our) (?:sensor|thermometer|probe)s?\b/i, "connect"],
    [/\bhow many\b[^?]*\b(?:fridges?|freezers?|units?|sensors?|coolers?)\b[^?]*\btrial\b|\btrial\b[^?]*\bhow many\b|\btrial\b[^?]*\b(?:covers?|limit|allows?)\b|\b(?:fridges?|freezers?|units?|sensors?) (?:on|in|with) (?:the |a )?(?:free )?trial\b/i, "trial"],
    [/\b(?:once|when|after) (?:the |my |our )?(?:14|fourteen|\d+) days\b|\b(?:14|fourteen) days (?:are|is) (?:up|over|done|finished)\b|\bforget to cancel\b/i, "trialafter"],
    [/\bmoney back\b|\brefund\w*\b|\breimburs\w*/i, "cancel"],
    [/\b(?:special|particular|specific|certain) (?:thermometers?|sensors?|probes?|hardware)\b|\bdo (?:i|we) need (?:new |special |my own |our own )?(?:thermometers?|sensors?|probes?)\b|\bwhat (?:kind|type|sort|brand) of (?:sensors?|thermometers?|probes?)\b|\b(?:my own|existing|our own|the ones? (?:i|we) have) (?:sensors?|thermometers?|probes?)\b/i, "sensors"],
    [/^\s*(?:please\s+)?sign (?:me|us) up\b/i, "signup"],
    [/\bwithout (?:signing up|registering|an account|creating an account|a log ?in|joining)\b|\bshow me how it works\b|\b(?:have|take) a (?:look|peek|nosey|nose)\b|\blook around\b|\bis the demo free\b|\b(?:see|watch|open|try) the demo\b|\b(?:poke|click|look|nose) (?:around|about)\b|\bexplore\b[^?]*\b(?:without|before|first)\b|\btest[\s-]?drive\b|\bwithout (?:giving|entering|handing over) (?:my |an? |any )?(?:email|e-mail|card|details)\b/i, "demo"],
    [/\bonly\b[^?]*\b(?:after|before|between|during|in the)\b[^?]*(?:\d\s?(?:am|pm)\b|\bday(?:time)?\b|\bnight\b|\bmorning\b|\bevening\b)/i, "quiet"],
    [/\b(?:get|gets|receive|have) (?:the )?(?:alerts?|texts?|alarms?)\b[^?]*\b(?:too|as well|also)\b|\b(?:can|could) (?:my|our|the) [a-z]+(?: [a-z]+)? (?:also )?(?:get|receive) (?:the |these |those |all the )?(?:alerts?|texts?|alarm texts?)\b|\bget (?:my|our|the) [a-z]+(?: [a-z]+)? (?:on|onto|added to) (?:the )?(?:alert|text)s?(?: list)?\b|\b(?:want|like|need) (?:my|our|the) [a-z]+(?: [a-z]+)? to (?:get|receive|have) (?:the |these )?(?:alerts?|texts?)\b/i, "team"],
    [{ test: unitPauseAsked }, "unitpause"],
    [{ test: limitChangeAsked }, "limit"],
    [/\b(?:change|set|adjust|alter|make|increase|decrease|lengthen|shorten|extend)\b(?![\s-]*up\b)[^?]*\bhow long\b[^?]*\b(?:before|until|till)\b[^?]*\b(?:alert|alerts|alerting|texts?|texting|warns?)\b|\b(?:wait|waits) longer before\b|\b(?:longer|shorter) (?:wait|delay) before\b|\b(?:different|own|separate|individual) (?:alert )?(?:waits?|delays?)\b/i, "wait"],
    [{ test: (t) => pastAsked(t) && !(ownPage && signedIn()) }, "miss"],
    // One alert that is over (3.46.0): the week's answer tells that one's
    // story (pastAlertAnswer).
    [{ test: (t) => ownPage && signedIn() && pastOneAsked(t) }, "week"],
    [{ test: (t) => !(ownPage && signedIn()) && PAST_ONE.test(String(t || "")) }, "miss"],
    [{ test: pastAsked }, "week"],
    [/\b(?:buzzed|woke (?:me|us)|went off|rang|pinged|beeped)\b[^?]*\bwhy\b/i, "alert"],
    [{ test: teamAddAsked }, "team"],
    [{ test: nightAsked }, "quiet"],
    [/\b(?:text|message|tell|notify|let)\b[^?]*\bwhen (?:it(?:'|’)s|it is|the alert is|the (?:fridge|freezer|unit) is|it gets?) (?:fixed|back|ok|okay|closed|normal|sorted)\b/i, "miss"],
    [/\bon (?:mon|tues|wednes|thurs|fri|satur|sun)days\b|\bweekdays\b|\b(?:mon|tues|wednes|thurs|fri|satur|sun)days?\b[^?]*\b(?:off|cover)\b|\bsomeone else (?:cover|take over)\b/i, "oncall"],
    [/\bwait (?:an? |\d+ |one |two |half an )?(?:hours?|minutes?|mins?|longer)\b[^?]*\bbefore\b/i, "wait"],
    [/\brenew\w*\b[^?]*\bcancel\w*|\bcancel\w*\b[^?]*\brenew\w*|\bcan (?:i|we) (?:still )?cancel\b/i, "cancel"],
    [{ test: (t) => /\b(?:is|are) (?:everything|all|anything)\b[^?]*\b(?:ok|okay|fine|alright|all right|good|right)\b/i.test(String(t || ""))
      && !/\b(?:food|stock|plan|price|trial|account|bill|payment|data)\b/i.test(String(t || "")) && !pastAsked(t) }, "status"],
    [/\b(?:weekend|night|evening|holiday) cover\b|\btak(?:e|ing) turns\b|\brotat(?:e|ing)\b[^?]*\b(?:who|alerts?|texts?|woken|on call)\b/i, "oncall"],
    [/\b(?:different|own|separate|individual|custom)\b[^?]*\b(?:limits?|thresholds?|alarm temp(?:erature)?s?)\b/i, "limit"],
    [/\b(?:readings?|temp(?:erature)?s?|numbers?|data)\b[^?]*\b(?:isn'?t|aren'?t|not|never|won'?t|doesn'?t|don'?t)\b[^?]*\b(?:show\w*|appear\w*|com(?:e|es|ing) (?:up|through|in)|updat\w*|load\w*|there)\b|\bno (?:temp(?:erature)?s?|readings?|numbers?|data)\b[^?]*\b(?:on|for|from|showing|coming|sensor|fridge|freezer)\b/i, "noreadings"],
    [/\b(?:charged|billed|pay|charge)\b[^?]*\bafter (?:the )?(?:\d+|fourteen|14) days\b|\bafter (?:the )?(?:\d+|fourteen) days\b[^?]*\b(?:charged|billed|pay|charge)\b/i, "trialafter"],
    [/\btraining\b|\btrain(?:ed)? (?:my |our |the )?(?:\w+ )?(?:staff|team|cooks?|chefs?|employees?|workers?|people|crew)\b|\b(?:staff|team|cooks?|chefs?|employees?|workers?|crew)\b[^?]*\b(?:understand|figure (?:it )?out|learn|cope|manage it)\b|\b(?:easy|simple|straightforward)\b(?: enough)? for (?:my |our |the )?(?:\w+ )?(?:staff|team|cooks?|chefs?|employees?|workers?|crew|kids|teenagers)\b/i, "training"],
    [{ test: (t) => EMAIL_ASK.test(String(t || "")) && !/\b(?:report|summary|digest|invoice|bill|receipt|password|sign[\s-]?in|log[\s-]?in|weekly|monthly)\b/i.test(String(t || "")) }, "email"],
    [/\b(?:wi-?fi|internet|power|connection|router|network|broadband|electricity)\b[^?]*\b(?:dies|died|dead|dying|cuts? out|gone)\b/i, "power"],
    [/\bbatter(?:y|ies)\b(?! (?:storage|banks?|rooms?|backup|back-up|systems?))/i, "battery"],
    [/\bhaccp\b|\bhazard analysis\b|\bfood safety (?:compliance|plans?|regulations?|rules|law|standards?|audits?|inspections?|checks?|requirements?)\b|\bcomplian(?:t|ce)\b/i, "haccp"],
    [/\bhow long (?:do|does|will|is|are|can)\b[^?]*\b(?:keep|kept|store|stored|save|saved|retain|retained|hold|held)\b(?![^?]*\b(?:food|stock|fridge|freezer|chicken|milk|meat|fish|cold|door)\b)|\b(?:data|readings|records?|history|information)\b[^?]*\b(?:kept|stored|retained|deleted|erased|wiped)\b|\bwhat happens to (?:(?:all|my|our|the)\s+){1,3}(?:temp(?:erature)?\s+)?(?:data|readings|records?|history|logs?|alerts?|account|information|info)\b|\bhow far back\b|\bhow long (?:do|does|will|are|is)\b[^?]*\b(?:readings?|data|records?|history|alerts?)\b[^?]*\b(?:stay|last|remain|around)\b|\b(?:delete|deleting|erase|wipe)\b[^?]*\b(?:data|readings|records?|history|everything|account)\b|\bmonths? of (?:history|data|readings|records)\b|\b(?:keep|store|retain)\b[^?]*\b(?:data|readings|records?|history|alerts?|logs?)\b[^?]*\b(?:years?|months?|forever|long)\b|\blose (?:my|our|the|all) (?:data|readings|records?|history)\b|\bdata retention\b|\bexport\b[^?]*\b(?:data|readings|records?|everything)\b|\bdownload (?:all|everything|my data|our data)\b/i, "retention"],
    [/\b(?:record|log|mark|note|enter|write down|put down|report|say|tell (?:you|it|the system))\b[^?]*\b(?:thrown|threw|throw (?:it |them |the \w+ )?(?:away|out)|binned|tossed|discarded|wasted|disposed)\b|\b(?:thrown|threw|binned|tossed|discarded|disposed of)\b[^?]*\b(?:record|log|mark|note|enter|write)\b|\b(?:record|log|mark|say|enter|note|tell)\b(?=[^?]*\bkept\b)(?=[^?]*\b(?:food|stock|it|them)\b)|\b(?:thrown|threw|binned|tossed|discarded)\b[^?]*\b(?:where|how) (?:do|can|should) (?:i|we)\b|\b(?:food|stock) kept\b[^?]*\b(?:button|press|where)\b/i, "foodrecord"],
    [/\bquiet (?:hours?|times?|periods?|nights?)\b|\bdo not disturb\b|\bmute\b|\bunmute\b|\b(?:stop|stopping|no|not|don'?t|dont|doesn'?t|doesnt|without|avoid|turn off|switch off|silence|block)\b[^?]*\b(?:texts?|texting|texted|alerts?|messages?|calls?|calling|woken|waking|wake|buzz\w*|ringing|going off|disturb\w*|bother\w*)\b[^?]*(?:\bnights?\b|\b\d{1,2}\s?(?:am|a\.m)\b|\bin the morning\b|\bmidnight\b|\bovernight\b|\basleep\b|\bsleep(?:ing)?\b|\bweekends?\b|\bdays? off\b|\boff duty\b|\bbed\b)|(?:\bnights?\b|\b\d{1,2}\s?am\b|\bsleep\b)[^?]*\b(?:stop|without|no|don'?t want)\b[^?]*\b(?:texts?|alerts?)\b/i, "quiet"],
    [{ test: (t) => !personNamed(t) && /\b(?:remove|removing|delete|deleting|get rid of|got rid of|retire|decommission|take off|stop monitoring|stop watching|unregister)\b[^?]*\b(?:fridges?|freezers?|coolers?|units?|sensors?|walk-?ins?|chillers?|refrigerators?)\b(?![^?]*\b(?:food|stock|chicken|meat|milk|key)\b)/i.test(String(t || ""))
      || /\b(?:sold|scrapped|replaced|got rid of|threw out|retired|binned)\b[^?]*\b(?:fridges?|freezers?|coolers?|units?|sensors?|walk-?ins?|chillers?)\b[^?]*\b(?:remove|delete|take (?:it |them )?off)\b/i.test(String(t || "")) }, "removeunit"],
    [/\b(?:own|separate|individual|another|second|extra) (?:logins?|log[\s-]ins?|sign[\s-]?ins?|user accounts?|users?|passwords?)\b|\b(?:add|invite|create|set up|make|give)\b[^?]*\b(?:logins?|log[\s-]ins?|sign[\s-]?ins?|user accounts?|users?)\b|\bcan (?:my|our) (?:[a-z]+ ){0,2}(?:staff|team|managers?|chefs?|employees?|partner|cooks?|porters?|wife|husband|supervisor)\b[^?]*\b(?:see|view|use|open|access)\b[^?]*\b(?:dashboard|console|account)\b|\bwho can (?:log|sign) in\b|\bcan (?:my|our|the|a|another|other|more|staff|managers?|chefs?)\b[^?]*\b(?:log|sign)[\s-]?in\b(?! (?:on|from|with) (?:my|a|the|their) (?:phone|mobile|tablet|ipad))|\bmore than one (?:person|user|people)\b[^?]*\b(?:log|sign|use it|access)\b|\bgive\b[^?]*\baccess\b|\baccess to (?:the |my |our )?(?:console|account|dashboard|business)\b|\binvite\b(?![^?]*\b(?:friend|business|referral)\b)/i, "addlogin"],
    [{ test: (t) => !/\bon[\s-]*(?:call|shift|duty)\b|\brot(?:a|ation)\b/i.test(String(t || "")) && /\bwho\b[^?]*\b(?:gets?|getting|receives?|is sent|are sent|will get|would get)\b[^?]*\b(?:texts?|alerts?|messages?|texted|calls?|notified|notifications?)\b|\bwho (?:is|are|will be|gets?) (?:texted|notified|alerted|called|phoned)\b|\bwhich (?:people|persons?|staff|numbers?|phones?)\b[^?]*\b(?:get|gets|are|is)\b[^?]*\b(?:texted|notified|alerted|texts?|alerts?)\b|\b(?:more than one|several|multiple|many|other|extra|two|2) (?:people|persons?|staff|numbers?|phones?)\b[^?]*\b(?:texts?|alerts?|notified|texted)\b|\b(?:texts?|alerts?) (?:to|for) (?:more than one|several|multiple|everyone|the whole team|my team)\b|\b(?:can|could|will) (?:you|it) (?:also )?(?:text|alert|notify) (?:my|our|the|a|another|other)\b/i.test(String(t || "")) }, "team"],
    [/\bset[\s-]?up (?:fee|cost|charge)s?\b|\bhidden (?:fees?|costs?|charges?|extras?)\b|\b(?:extra|additional|other|surprise) (?:fees?|costs?|charges?)\b|\bany (?:fees?|charges?)\b|\b(?:installation|activation|onboarding|sign[\s-]?up|joining) (?:fees?|costs?|charges?)\b|\bcharge (?:for|per) (?:installation|install|setup|set up|texts?|sms|messages?|alerts?|calls?)\b|\b(?:texts?|sms|messages?|calls?) (?:are |cost )?(?:extra|charged)\b|\bpay (?:extra|more) for\b|\bfees?\b(?![^?]*\bcancel)/i, "fees"],
    [/\byearly\b|\bannual(?:ly)?\b|\bup ?front\b|\bin advance\b|\bpre-?pay\w*\b|\b12 months\b|\bper year\b|\ba year\b|\b(?:whole|full) year\b|\bby the year\b|\bpay(?:ing)? (?:for )?(?:the |a )?year\b/i, "yearly"],
    [/\b(?:no|not|isn'?t|isnt|aren'?t|arent|doesn'?t|doesnt|stopped|never|hasn'?t)\b[^?]*\b(?:readings?|data|reporting|sending|updating)\b(?![^?]*\b(?:texts?|sms|alerts?|sold|shared|safe|private)\b)|\bwaiting for (?:its |a |the )?first reading\b|\bsensor\b[^?]*\b(?:not|isn'?t|won'?t|doesn'?t|stopped)\b[^?]*\b(?:work(?:ing)?|connect(?:ing|ed)?|show(?:ing)?|send(?:ing)?|report(?:ing)?)\b/i, "noreadings"],
    [RECOMMEND, "sensors"],
    [/\b(?:change|update|edit|fix|correct)\b[^?]*\b(?:phone|mobile|cell)(?: number)?\b|\b(?:phone|mobile|cell) number\b[^?]*\b(?:change|changed|update|edit|wrong|new)\b|\bnew (?:phone|mobile|cell) number\b|\bwrong (?:phone |mobile )?number\b|\b(?:change|update|edit|fix|correct)\b[^?]*\b\w+(?:'|’)s (?:phone |mobile |cell )?number\b|\bchange (?:the |my |a |their |his |her )?number\b/i, "number"],
    [{ test: (t) => /\b(?:remove|delete|kick|get rid of|revoke|disable|block)\b[^?]*\b(?:from (?:the |my |our )?(?:account|team|business|console|list|alerts?|alert list|texts?)|access|sign(?:ing)?[\s-]*in|log(?:ging)?[\s-]*in|login)\b|\bremove (?:him|her|them)\b/i.test(String(t || "")) || (/\b(?:remove|delete|kick out|get rid of)\s+[A-Z][a-z]+\b/.test(String(t || "")) && Boolean(personNamed(t)))
      || /\b(?:left|leaving|quit|fired|leaves)\b[^?]*\b(?:remove|stop|delete|take)\b[^?]*\b(?:him|her|them|texts?|alerts?|access)\b/i.test(String(t || ""))
      || /\btake (?:[A-Z][a-z]+|him|her|them) off\b/.test(String(t || "")) }, "removeperson"],
    [/\b(?:alert )?wait\b[^?]*\b(?:change|set|longer|shorter|to \d+|\d+ min)|\b(?:change|set|make|increase|decrease|lengthen|shorten|extend|raise|lower)\b[^?]*\b(?:alert )?(?:wait|delay)\b|\bdelay (?:the |an |my )?alerts?\b|\bwait (?:longer|less) before\b|\b(?:change|set|adjust|alter|choose|pick|edit)\b[^?]*\bhow long\b[^?]*\bwaits?\b|\bwaits? (?:longer|less|shorter)\b/i, "wait"],
    // 3.42.0: how fast a text comes, after the wait ("how long does it
    // wait" is the wait's), and never setting up or the trial.
    [/(?:\bhow (?:quick(?:ly)?|fast|soon)\b|\bhow long (?:does|will|until|till|before)\b)(?![^?]*\b(?:waits?|waiting|set ?up|setting up|install\w*|running|going|started|trial|take to (?:set|install))\b)[^?]*\b(?:texts?|alerts?|alerted|notif(?:y|ied|ications?)|messages?|sms|warn(?:ed|ing)?|find out|know|hear|told)\b|\b(?:texts?|alerts?|messages?)\b[^?]*\b(?:instant(?:ly)?|immediate(?:ly)?|real[\s-]?time|right away|straight away|delay(?:ed)?)\b|\bhow (?:fast|quick) (?:are|is) (?:the |your )?(?:alerts?|texts?)\b|\b(?:is there|any) (?:a |any )?(?:lag|delay)\b/i, "speed"],
    [/\bafter (?:the |my |our )?(?:free )?trial\b|\bwhat happens (?:when|once|at the end of) (?:the |my |our )?(?:free )?trial\b|\b(?:when|once) (?:the |my |our )?(?:free )?trial (?:ends|is over|finishes|runs out|expires)\b[^?]*\b(?:what|happen)|\b(?:pay|charged?|billed|bill)\b[^?]*\b(?:when|once|at the end of)\b[^?]*\btrial\b|\b(?:charged|billed)\b[^?]*\btrial\b|\btrial\b[^?]*\b(?:ends?|over|finish(?:es)?|expires?)\b[^?]*\b(?:pay|charged?|billed)\b/i, "trialafter"],
    [new RegExp(`^\\s*(?:so\\s+)?(?:what(?:'|’)?s|what is|what does|who (?:is|are)|tell me about|explain)\\s+(?:${F.appShort.replace(/[^A-Za-z0-9]/g, "") || "kryozyn"}|this(?: app| site| service| product| thing)?|it|you)(?:\\s+do)?\\s*[?.!]*\\s*$|^\\s*how does (?:${F.appShort.replace(/[^A-Za-z0-9]/g, "") || "kryozyn"}|it|this) work\\b`, "i"), "what"],
    [/^\s*(?:so\s+)?how (?:do|can|should|would) (?:i|we|you) (?:set (?:it|this|everything|things) up|get (?:it )?(?:started|set up)|install (?:it|this))\s*[?.!]*\s*$/i, "connect"],
    [/\bsensor[\s-]*keys?\b|\bingest(?:ion)? keys?\b|\bwhat(?:'|’)?s (?:a |the |my )?key\b|\bwhat is (?:a |the |my )?key\b/i, "sensorkey"],
    [{ test: (t) => (READING_RE.test(String(t || "")) || READING_FOR.test(String(t || ""))) && !isQuote(t) }, "reading"],
    // 3.42.0: an alert text got, or who answered it: that alert.
    [/\b(?:got|get|getting|received?|had)\b[^?]*\b(?:texts?|alerts?|messages?|alarms?)\b[^?]*\b(?:what (?:do|should|now|does)|saying|says|said|but)\b|\b(?:the |an |my |this )?(?:alert|text|alarm) (?:says|said|shows|showing|reads)\b/i, "alarm"],
    [/\bwhy (?:did|do|does|was|am|have) (?:i|we|my phone|someone|everyone)\b[^?]*\b(?:get|got|getting|receive|received|texted|woken|called|phoned|go|go off|went|buzz(?:ed)?|ring|rang|beep(?:ed)?)\b/i, "alert"],
    [/\b(?:did|has|have) (?:anyone|anybody|someone|somebody|any ?one)\b[^?]*\b(?:answer(?:ed)?|ack(?:nowledged?)?|respond(?:ed)?|picked up|seen it)\b|\bwho (?:answered|acknowledged|responded|is on it|has it|took it)\b|\bis (?:anyone|someone|anybody|somebody) on it\b/i, "alert"],
    [/\bhow long (?:has|have|was|is|did) (?:the |my |our |it |this )?[\w ,-]{0,40}?\b(?:been )?(?:warm|too warm|too cold|out|out of range|over)\b/i, "alert"],
    [/\bhow long\b[^?]*\bwait\b|\bwait (?:before|until) (?:an |the |it )?(?:alert|alerts|text|texts)\b/i, "door"],
    // 3.44.0: "Harbourside ice cream freezer ok?", "Old Mill walk-in
    // cooler now", "how's Juniper Old Mill doing", "is anything warm at
    // Juniper Commissary": that unit or place now.
    [{ test: (t) => !/\b(?:food|stock|chicken|meat|milk|fish|should|vaccines?|plan|price|trial|limits?|alarms?|alerts?|change|set|ideal|right|correct|safe|recommended|proper|best|normal|usual|typical|good)\b/i.test(String(t || "")) && !NOT_STATUS.test(String(t || ""))
      && (/^\s*(?:(?:the|my|our|is the|is my|is our)\s+)?[\w ,'’-]{0,50}?\b(?:fridges?|freezers?|coolers?|walk[\s-]?ins?|units?|chillers?|displays?)(?: \d+)?\s+(?:ok|okay|fine|alright|all right|good|working|now|right now|temp(?:erature)?s?|reading|status)\s*[?.!]*\s*$/i.test(String(t || ""))
        || /\bhow (?:is|are|(?:'|’)?s) (?:the |my |our )?[\w ,'’-]{0,40}?\b(?:fridges?|freezers?|coolers?|walk[\s-]?ins?|units?|chillers?|displays?)\b(?: \d+)? (?:doing|looking|going)\b/i.test(String(t || ""))
        || (placeNamedNow(t) && /^\s*(?:how(?:'|’)?s|how is|how are(?: things)?(?: at)?|is everything ok(?:ay)? at|is all ok(?:ay)? at)\b[^?]*\b(?:doing|going|looking|ok|okay|fine)?\s*[?.!]*\s*$/i.test(String(t || "")))
        || /\b(?:is|are) (?:anything|something|any(?: of (?:them|the units))?|any units?) (?:warm|too warm|hot|out of range|over (?:its|the|their) limits?)\b/i.test(String(t || ""))) }, "status"],
    // 3.43.0: "how's the old mill bar fridge", "are all the Old Mill units
    // fine", "is the blast chiller 2 working": that unit or place now.
    [{ test: (t) => !/\b(?:food|stock|chicken|meat|milk|fish|should|vaccines?|plan|price|trial)\b/i.test(String(t || ""))
      && (/^\s*how(?:(?:'|’)?s| is| are) (?:the |my |our )?[\w ,'’-]{0,40}?\b(?:fridges?|freezers?|coolers?|walk-?ins?|units?|chillers?|displays?)\s*[?.!]*\s*$/i.test(String(t || ""))
        || /\b(?:is|are) (?:all )?(?:the |my |our )?[\w ,'’-]{0,40}?\b(?:fridges?|freezers?|coolers?|walk-?ins?|units?|chillers?|displays?)\b(?: \d+)? (?:all )?(?:ok|okay|fine|alright|all right|good|working|running|cold enough)\b/i.test(String(t || ""))) }, "status"],
    [/\bhow(?:'|’)?s\b[^?]*\b(?:fridges?|freezers?|coolers?|walk-?ins?|units?|chillers?|everything)\b[^?]*\b(?:doing|looking|going)\b|\bhow (?:is|are) (?:the|my|our) [\w ,-]{0,30}?\b(?:fridges?|freezers?|coolers?|walk-?ins?|units?|chillers?)\b[^?]*\b(?:doing|looking|going)\b/i, "status"],
    [/\bwhat(?:'|’)?s (?:the |my |our )?(?:[\w,-]+ ){0,3}?(?:fridge|freezer|cooler|walk-?in)s? (?:at|reading|temp(?:erature)?)\b|\bwhat is (?:the |my |our )?(?:[\w,-]+ ){0,3}?(?:fridge|freezer|cooler|walk-?in)s? (?:at|reading)\b|\bhow (?:cold|warm) is (?:the|my|our)\b/i, "status"],
    [/\bwhat (?:temp(?:erature)?s?|degrees?)\b[^?]*\b(?:alert|alerts|alarm|alarms|text|texts|warn|trigger)s?\b(?! (?:wait|delay))|\b(?:at what|which) (?:temp(?:erature)?|degrees?)\b/i, "limits"],
    [/\bwhat (?:temp(?:erature)?s?|degrees?)\b[^?]*\b(?:should|must|ought|supposed|needs? to)\b|\b(?:should|must) (?:a |my |the |our )?(?:fridges?|freezers?|coolers?|walk-?ins?)\b[^?]*\b(?:be|sit|run|stay)\b|\b(?:right|correct|safe|ideal|recommended|proper|best|good|normal) (?:(?:fridge|freezer|walk-?in|cooler) )?(?:temp(?:erature)?s?|range)\b|\bhow (?:cold|warm) should\b|\bhow (?:cold|warm) (?:does|do|must|has|have) (?:a |an |my |the |our )?(?:fridges?|freezers?|coolers?|walk-?ins?)\s+(?:need to|have to|has to)?\s*be\b|\b(?:temp(?:erature)?|degrees?) (?:limits?|range) for\b|\bwhat(?:'|’)?s (?:the |a )?(?:limit|safe temp(?:erature)?) for\b|\bwhat is (?:the |a )?(?:limit|safe temp(?:erature)?) for\b/i, "limits"],
    [/\bhow many (?:phone )?calls\b|\b(?:phone )?calls?\b[^?]*\b(?:left|remaining|remain|allowance|quota|used up)\b/i, "callsleft"],
    [/\btrial\b[^?]*\b(?:end|ends|ending|over|expire|expires|expiring|left|remaining|finish|finishes|run out|runs out)\b|\bdays? left\b|\bwhen (?:does|will|is) (?:my |the |our )?(?:free )?trial\b|\bhow long (?:is|does) (?:my |the |our )?(?:free )?trial\b/i, "trialend"],
    [/\b(?:how much|what) (?:has|have|did|is)\b[^?]*\b(?:sav(?:e|ed|ing)|kept)\b|\bsav(?:ed|ings?|e) (?:me|us)\b|\bhow much (?:money |food )?(?:have|did|has) (?:i|we|it|this|you)\b[^?]*\bsav(?:e|ed|ings?)\b|\bpaid for itself\b|\bworth (?:it|the money)\b|\breturn on\b|\broi\b|\bfood kept\b|\bmoney saved\b/i, "saved"],
    [/\b(?:turn|switch|set|put|get)(?:ting)? (?:on|up) (?:the |my |our )?(?:texts?|sms|text alerts?|text messages?|texting)\b|\b(?:turn|switch)(?:ing)? (?:the |my |our )?(?:texts?|sms|text alerts?) on\b|\b(?:texts?|sms|text alerts?|texting) (?:on|switched on|turned on)\b|\benabl(?:e|ing) (?:the )?(?:texts?|sms|text alerts?|texting)\b|\b(?:texts?|sms) (?:are |is )?(?:not |n(?:'|’)t )?(?:switched|turned) on\b/i, "texts"],
    [/\b(?:thermometers?|data ?loggers?|temperature alarms?|fridge alarms?|freezer alarms?|beepers?|buzzers?|cheap(?:er)? alarms?)\b[^?]*\b(?:differ|different|difference|better|vs\.?|versus|compare|compared|instead|rather)\b|\b(?:differ|different|difference|why not|instead of|vs\.?|versus|compared? (?:to|with)|better than|rather than|over)\b[^?]*\b(?:thermometers?|data ?loggers?|(?:temperature |fridge |freezer |cheap |\$\d+ )alarms?|beepers?|buzzers?)\b|\bwhy (?:not |wouldn(?:'|’)?t (?:i|we) )?(?:just )?(?:use|buy|get) (?:a |an )?(?:cheap |\$\d+ )?(?:thermometer|alarm)/i, "versus"],
    [/\bhow long\b[^?]*\b(?:set ?up|setting up|install(?:ing|ation)?|get(?:ting)? (?:started|going|running|set up)|to start|connect(?:ing)?)\b|\b(?:set ?up|installation)\b[^?]*\bhow long\b|\bhow (?:quick|quickly|fast)\b[^?]*\b(?:set ?up|start|install|running|going)\b/i, "setuptime"],
    [/\bwhat (?:do|should|can|must) (?:i|we) do next\b|\bwhat(?:'|’)?s next\b|\bwhat is next\b|\bnext steps?\b|\bwhere (?:do|should) (?:i|we) (?:start|begin)\b|\bwhat(?:'|’)?s left to (?:do|set ?up)\b|\bwhat is left to (?:do|set ?up)\b|\bgetting started\b|^\s*(?:ok(?:ay)?,?\s*)?(?:so\s+)?what now\s*\??\s*$/i, "next"],
    [/\bforecast\b|\babout to (?:go wrong|fail|break|warm up|go warm)\b|\b(?:going|likely|heading) to (?:fail|go wrong|break|warm up)\b|\bheading (?:for trouble|the wrong way)\b|\bpredict(?:ion|ions|ive|ed)?\b|\bat risk\b|\bdrifting\b|\b(?:will|might|could) (?:any|a|my|the) (?:fridge|freezer|unit|cooler)s? (?:fail|break|go wrong)\b|\bwhich (?:one|fridge|freezer|unit)s? (?:will|might|could|is going to) (?:fail|break|go wrong)\b/i, "forecast"],
    [{ test: (t) => SITES_RE.test(String(t || "")) && !isQuote(t) }, "sites"],
    // 3.42.0: "I have a food truck, is that ok?" is a food truck, not the
    // food; "food safety compliance" is HACCP's. Storing raw above cooked
    // and recipes are not ours.
    [{ test: (t) => !FOOD_SHOP.test(String(t || "")) && !FOOD_NOT.test(String(t || "")) && FOOD_RE.test(String(t || "")) }, "food"],
    // 3.39.0, first: "can I see it working before signing up?" is trying
    // it, not signing up.
    [/\bwithout (?:a |any |buying (?:a |any )?)?(?:sensors?|hardware|devices?)\b|\bno (?:sensors?|hardware) yet\b|\b(?:see|watch) it work(?:ing)?\b|\bbefore (?:i |we )?(?:sign(?:ing)? up|buy(?:ing)?|pay(?:ing)?|commit(?:ting)?)\b|\btry it (?:out|first|before)\b|\bsimulat/i, "try"],
    // 3.36.0, first: "my address on the insurance pack" is the address.
    [/\b(?:site|street|shop|business|our|my|the) address\b|\baddress (?:to|on|in|for) (?:the |my |our )?(?:pack|insurance)/i, "address"],
    [/\bsign(?:ing)?[\s-]*up\b|\bregister\b|\bcreate (?:an |my )?account\b/i, "signup"],
    // 3.42.0: the proof of monitoring report, before the insurance pack.
    [/\bproof(?:[\s-]of[\s-]monitoring)?(?: of monitoring)? reports?\b|\bproof of monitoring\b|\bproof (?:that|my|our) (?:fridges?|freezers?|units?)\b[^?]*\b(?:watched|monitored)\b|\bmonthly report for (?:my|the|our) insurer\b/i, "proof"],
    [/\binsurance (?:pack|packet|claim)|\bclaim (?:pack|form)|\bfor (?:my|the) insurer\b/i, "pack"],
    [/\bwhat (?:was |got |were |did (?:we|you|they|i) )?(?:thrown|throw|binned|tossed)\b|\bwhat went in the bin\b/i, "lossnote"],
    // 3.41.0: an alarm on a unit named ("the bakery fridge alarm, what
    // should I do", "the walk-in is beeping"), signed in: the alert on it,
    // never the pitch for bakeries. A shop's word in a unit's name counts.
    [{ test: (t) => ownPage && signedIn() && shopInUnit(t) && !/\b(?:staff|team|people|employees?|crew)\b/i.test(String(t || "")) }, "alarm"],
    [{ test: (t) => !(ownPage && signedIn()) && ALARM_RE.test(String(t || "")) && (PAST_ONE.test(String(t || "")) || /\bwhat happened\b|\bhas\b[^?]*\bbeen\b|\bwhat (?:time|note)\b|\bwhy did(?:n'?t| not)?\b|\bwrite\b/i.test(String(t || ""))) }, "miss"],
    [{ test: (t) => ALARM_RE.test(String(t || "")) && (UNIT_WORDS.test(String(t || "")) || namedNow(t))
      && !ALARM_NOT.test(String(t || "")) }, "alarm"],
    // 3.38.0, before the texts and the night: the account's own bill, a
    // pause for a closure, a limit to change, who is on call, and nobody
    // answering.
    [/^(?![\s\S]*\b(?:cancel|pause)\b)[\s\S]*(?:\b(?:how much|what) (?:am|are|do|does) (?:i|we) (?:paying|pay|being charged|charged|billed)\b|\b(?:my|our) (?:bill|invoice)\b|\bwhat (?:plan|tier) (?:am|are) (?:i|we)\b|\bwhat did (?:i|we) pay\b|\b(?:last|latest|previous|recent|next|newest) (?:bill|invoice|payment|charge|receipt)s?\b|\binvoices?\b|\bwhen (?:is|will|do|does|am|are)\b[^?]*\b(?:bill|billed|charged|invoice)\b|\bbilling date\b)/i, "bill"],
    // 3.42.0: which plan, by its words.
    [/\b(?:starter|growth|enterprise)\b[^?]*\b(?:or|vs\.?|versus|difference|compared?)\b[^?]*\b(?:starter|growth|enterprise)\b|\b(?:difference|compare)\b[^?]*\b(?:starter|growth|enterprise|plans)\b|\bwhich plan\b|\bwhat plan (?:should|do|would|will)\b/i, "plan"],
    [/\bpause\b|\bpausing\b|\bsnooze\b|\b(?:closed|closing|shut) (?:for|over|during)\b|\bholidays?\b|\bvacation\b|\bchristmas\b|\bseasonal\b|\b(?:turn off|switch off|stop|mute) (?:the |all |my )?(?:alerts|alarms)\b/i, "pause"],
    [/\b(?:change|set|raise|lower|move|adjust|edit)\b.*\b(?:limits?|thresholds?)\b|\blimits? (?:to|at) -?\d|\bthresholds?\b/i, "limit"],
    [/\bwho(?:'s|’s| is| are)?\b.*\bon[\s-]*(?:call|shift|duty)\b|\bon[\s-]*call (?:this|next|now|today|tonight|right now)\b|\bwhose turn\b|\brota\b|\brotation\b/i, "oncall"],
    [NOBODY_ANSWERS, "calls"],
    [/(?=.*\b(?:texts?|sms|messages?|alerts?)\b)(?:\b(?:nobody|no one|no-one)\b|\b(?:didn'?t|did not|never|wasn'?t|was not|weren'?t)\b.*\b(?:get|got|receive|received|arrive|arrived|come|came|sent|texted)\b)/i, "delivery"],
    [/\b(?:hard|difficult|complicated|tricky|technical|easy)\b.*\bset(?:ting)?[\s-]*up\b|\bset(?:ting)?[\s-]*up\b.*\b(?:hard|difficult|complicated|tricky|easy)\b|\bhow (?:hard|easy|difficult) is it\b|\belectrician\b|\bwiring\b|\b(?:hard|easy|difficult) to install\b|\b(?:need|hire|pay) (?:someone|somebody|a professional|an installer|a technician) to install\b/i, "easy"],
    // 3.45.0: Canada by its name only; Celsius is the sensor's scale or the
    // screen's (CELSIUS, above).
    [/\bcanad/i, "canada"],
    [/\b(?:my|the|our) insurer\b|\binsurance company\b/i, "pack"],
    // 3.42.0: the inspector, the health department, a temperature log.
    [/\bhealth (?:department|dept|inspectors?|inspections?|officers?)\b|\binspectors?\b|\binspections?\b|\btemp(?:erature)? (?:logs?|records?|sheets?)\b|\bpaper (?:logs?|records?|sheets?)\b|\blog ?books?\b/i, "log"],
    // 3.40.0: insurance or an insurer, however asked, is the pack.
    [/\binsurance\b|\binsurers?\b|\binsured\b|\bunderwriters?\b/i, "pack"],
    [new RegExp(`\\bwhat (?:did|has|does) ${F.appShort.replace(/[^A-Za-z0-9]/g, "") || "it"}\\b.*\\b(?:do|done)\\b`, "i"), "did"],
    // 3.37.0: a price with a number of fridges or places, worked out.
    [{ test: isQuote }, "quote"],
    // 3.42.0: priced by the fridge or the location; what the trial has;
    // a vaccine fridge.
    [/\bper (?:fridge|freezer|unit|sensor|location|site|restaurant|store)\b[^?]*\b(?:or|price|cost|charge)\b|\b(?:price|priced|cost|charge|pay)\b[^?]*\bper (?:fridge|freezer|unit|sensor|location|site|restaurant|store)\b/i, "price"],
    [/\b(?:included|include|includes|get|comes?) (?:in|with) (?:the |a |my )?(?:free )?trial\b|\btrial\b[^?]*\b(?:include|includes|included|card|credit)\b/i, "trial"],
    [/\b(?:suitable|work|good|use|support|for)\b[^?]*\bvaccines?\b(?![^?]*\b(?:warm|cold|alarm|alert|reading|clinics?|at \d)\b)/i, "pharmacy"],
    // 3.39.0: this week's alerts, the warmest, another fridge, trying with
    // no sensor, an app, and a butcher, a bakery or a deli.
    [/\b(?:alerts?|alarms?)\b.*\b(?:this|last|past) (?:week|7 days|seven days|month|30 days|thirty days)\b|\b(?:this|last) (?:week|month)(?:'|’)?s (?:alerts|alarms)\b|\bhow many (?:alerts|alarms)\b|\b(?:monthly|month(?:'|’)?s) (?:alert|alarm) (?:count|total|tally)\b/i, "week"],
    [/\b(?:warmest|hottest)\b/i, "warmest"],
    [{ test: (t) => (/\b(?:add|adding|open|opening|set up|another|second|third|new|more|extra)\b[^?]*\b(?:locations?|sites?|branch(?:es)?|stores?|restaurants?|kitchens?|shops?|cafes?|cafés?)\b/i.test(String(t || ""))
      || MULTI_SITE.test(String(t || ""))) && !UNIT_WORDS.test(String(t || "")) && !isQuote(t) }, "addsite"],
    // 3.42.0: "I bought a new freezer, how do I add it?"
    [/\b(?:bought|got|have|installed|getting|buying|ordered)\b[^?]*\b(?:new|another|second|extra)\s+(?:fridges?|freezers?|coolers?|walk-?ins?|units?|chillers?)\b[^?]*\b(?:add|set up|connect|watch|monitor)\b/i, "addunit"],
    [/\b(?:add|adding|connect|set up|get)\b[^?]*\b(?:second|another|more|extra|third|new|other)\b[^?]*\b(?:fridges?|freezers?|sensors?|units?|coolers?|walk-?ins?)\b|\b(?:second|another|extra|third)\s+(?:fridges?|freezers?|sensors?|units?|coolers?)\b|\badd(?:ing)? (?:a |an |my |one )?(?:\w+ )?(?:fridges?|freezers?|coolers?)\b/i, "addunit"],
    [/\b(?:have|got|is there|are there|download|install|get|need)\b[^?]*\bapps?\b|\bapp store\b|\bplay store\b|\bhome ?screen\b|\b(?:iphone|android|mobile|phone) app\b/i, "app"],
    // 3.40.0: "Can I see it on my phone?" is the console in a phone's
    // browser, not a phone call.
    [/\b(?:on|from|with|using|via) (?:my |a |an |the |your |our )?(?:phone|mobile|cell ?phone|cell|smartphone|iphone|android|tablet|ipad)\b(?!\s*(?:calls?|numbers?|list))|\bmobile[\s-]*(?:friendly|version|site)\b|\b(?:phone|mobile)(?:'|’)?s? browser\b/i, "mobile"],
    // A butcher's, a bakery or a deli as a business, not "the deli fridge".
    // "I have a food truck, is that ok?" (3.42.0) asks about the truck.
    [{ test: (t) => FOOD_SHOP.test(String(t || "")) && !ownAsked(t) && !/\b(?:the|this|that) (?:bakery|butcher(?:'|’)?s?|deli)\b|\b(?:bakery|butcher|deli) (?:alerts?|alarms?|problems?|issues?)\b/i.test(String(t || "")) && !/\b(?:fridges?|freezers?|coolers?|cases?|warm|cold|temp(?:erature)?s?)\b/i.test(String(t || ""))
      && (!/\b(?:ok|okay)\b/i.test(String(t || "")) || /\b(?:is (?:that|it|this)|would (?:that|it|this) be|be) (?:ok|okay)\b/i.test(String(t || ""))) }, "cafe"],
    // "Would this suit a café?" (3.46.0), never an owner's own.
    [{ test: (t) => !ownAsked(t) && /\b(?:suit(?:able)?|good|right|ok(?:ay)?|work|made|designed|meant|anything|something)\b[^?]*\bfor (?:a |an |my |our )?(?:small |little )?(?:caf[eé]s?|coffee shops?|bars?|pubs?|restaurants?|diners?|bakery|bakeries)(?![a-z])|\bwould (?:this|it) suit (?:a |an |my )?(?:small |little )?(?:caf[eé]|coffee shop|bar|pub|restaurant|diner|bakery)(?![a-z])/i.test(String(t || "")) }, "cafe"],
    // 3.41.0: any other sector with a page ("Do you do florists?").
    [{ test: (t) => Boolean(sectorIn(t)) && !ownAsked(t) && !/\b(?:fridges?|freezers?|coolers?|cases?|warm|temp(?:erature)?s?|alarms?|alerts?)\b/i.test(String(t || ""))
      && (!/\b(?:ok|okay)\b/i.test(String(t || "")) || /\b(?:ok|okay) for\b|\b(?:is (?:that|it|this)|would (?:that|it|this) be|be) (?:ok|okay)\b/i.test(String(t || ""))) }, "sector"],
    // The Wi-Fi or the power dropping, and a card's "No signal".
    [/\b(?:wi-?fi|internet|power|connection|router|network|broadband|electricity)\b.*\b(?:drops?|dropped|dropping|down|off|out|cuts?|fails?|failed|goes|went|lost|lose|loses|outage|offline|reboot\w*|restart\w*|resets?)\b|\b(?:drops?|dropped|lost|lose|no)\b.*\b(?:wi-?fi|internet|power|connection)\b|\boffline\b|\boutage\b|\bblackout\b|\bpower cut\b|\bno signal\b|\b(?:without|needs?|requires?)\b[^?]*\b(?:wi-?fi|internet)\b/i, "power"],
    // The door before the night: "will a door left open wake us at night?".
    [/\bdoors?\b.*\b(?:open|opened|opening|ajar|left)\b|\b(?:open|opened|opening)\b.*\bdoors?\b|\bfalse (?:alarms?|alerts?|positives?)\b|\bnuisance (?:alarms?|alerts?)\b|\bfor no reason\b/i, "door"],
    // The night, 3 AM, a call.
    // 3.42.0: a call and the night together, not "3am" or "night" alone
    // ("Why did I get a text at 3am?" is the alert's).
    [/(?=[^?]*\b(?:call|calls|calling|called|phone|phones|phoning|phoned|ring|rings|ringing|rung|wake|wakes|woken)\b)(?=[^?]*(?:\bnight\b|\bovernight\b|\bmidnight\b|\b\d{1,2}\s?(?:am|a\.m)\b|\basleep\b|\bsleeping\b|\bweekends?\b))|\bwhat happens\b[^?]*(?:\bat night\b|\bovernight\b|\bmidnight\b|\b\d{1,2}\s?(?:am|a\.m)\b)|\b(?:do|will|would|can) (?:you|it) (?:phone|call|ring)\b(?! (?:my|a|the)? ?landline)/i, "calls"],
    // Metal walls, a walk-in, the signal: the sensors answer, with its lead.
    [THROUGH_METAL, "sensors"],
    // 3.42.0: what sensors cost, and does each unit need one.
    [/\b(?:how much|costs?|prices?|included|include)\b[^?]*\bsensors?\b|\bsensors?\b[^?]*\b(?:cost|costs|price|included|how much)\b|\b(?:need|needs)\b[^?]*\b(?:its own|their own|own|separate|one|a|each|every|another)\s+sensors?\b|\bsensors? (?:for|in) (?:each|every)\b|\bhow many sensors (?:do|would|will) (?:i|we) need\b/i, "sensors"],
    // 3.38.0, last: a contract or leaving any time is cancelling; "what's
    // wrong right now?" is which fridges need you.
    [/\bcontract\b|\bcommitment\b|\block(?:ed)?[\s-]*in\b|\btied in\b|\b(?:leave|cancel|quit|stop) (?:at )?any ?time\b|\brefunds?\b/i, "cancel"],
    // 3.42.0: the cheapest plan is the prices; a demo is the demo.
    [/\bcheapest\b|\b(?:least|lowest) (?:expensive|price|cost)\b/i, "price"],
    [/\bdemo\b|\bsee it (?:live|in action|working)\b/i, "demo"],
    [/\bwhat(?:'|’)?s (?:wrong|the matter|up with|the status|going on|happening)\b|\bwhat is (?:wrong|happening|going on)\b|\b(?:anything|something) wrong\b|\b(?:anything|something) (?:i|we) (?:need|have|should) to (?:deal with|do|look at|check|worry about|know)\b|\b(?:cold|warm) enough\b|\bany (?:problems?|issues?)\b|\bstatus\b|(?=[^?]*\b(?:fridges?|freezers?|units?|coolers?|walk-?ins?|temp(?:erature)?s?|everything|anything|ok|okay|fine|wrong|warm|cold|at)\b)[^?]*\bright now\b/i, "status"],
  ];
  // ---------------------------------------------------------------- the answer's fit (3.47.0)
  //
  // Every review since round 20 found about four new confident wrong
  // answers of one kind: an answer fired on a loose match of its words
  // while the question asked something else. "Which of our three sites
  // has the most trouble" got "press Add site" ("three sites"); "which
  // fridge was the warmest overnight" got the warmest now; "how warm can
  // the walk-in get before you text me" its reading now; "how long do you
  // hang on to the temperature records" how to print the log. Patching
  // each phrasing found the next one.
  //
  // So every answer says what a question must carry for that answer to
  // make sense: its fit, below, one for every answer (a test fails when
  // one has none). It is checked last, after the phrases and the words
  // have picked: a pick that doesn't fit gives way to the next candidate
  // that does (a past period to the History answer, a limit asked about
  // to the unit's limit, then the other phrases the question fits, then
  // the answers its words surely point at), and when none fits, the
  // honest note with the two closest answers under it. A fit is loose on
  // purpose: it never picks, it only says no to an answer that can't be
  // what was asked.
  const PERIOD_CUE = /\b(?:overnight|over ?night|last night|tonight(?:'|’)?s? past|yesterday(?:'|’)?s?|last (?:week|weekend|month|shift)|past (?:week|few days|7 days|24 hours)|this (?:week|morning|afternoon|evening)|earlier(?: today| on)?|ago|(?:over|at|during) the weekend|in the night|during the night|midnight)\b|\b(?:mon|tues|wednes|thurs|fri|satur|sun)day(?!s)\b/i;
  const PAST_READING = /\bwhat (?:was|were)\b|\bgot (?:the )?(?:warmest|coldest|hottest|highest|lowest)\b|\bhow (?:warm|cold|hot|high|low)\b[^?]*\b(?:did|was|were|got|get to)\b|\b(?:was|were) (?:the )?(?:warmest|coldest|hottest|highest|lowest)\b|\b(?:warmest|coldest|hottest|highest|lowest)\b[^?]*\b(?:was|were|got|did|ran|been|went)\b|\bran (?:warm|cold|hot)\w*\b|\bwhat did\b[^?]*\bread\b|\bhow high did\b/i;
  const PAST_READING_WORDS = /\btemp(?:erature)?s?\b|\breadings?\b|\bread\b|\bdegrees\b|\b(?:warmest|coldest|hottest|highest|lowest)\b|\bwhat (?:was|were)\b[^?]*\bat\b|\bwhat (?:the |my |our )?[\w ,'’-]{0,40}? (?:was|were) at\b|\bhow (?:cold|high|low|hot) did\b|\bhow (?:warm|cold|hot) (?:was|were)\b|\bhow did (?:the |my |our )?[\w ,'’-]{0,40}?\b(?:do|get on|hold up|cope|manage)\b/i;
  const READING_WORDS = /\btemp(?:erature)?s?\b|\breadings?\b|\bread\b|\bdegrees\b|\bwarm\w*|\bcold\w*|\bhot\w*|\bhigh\w*|\blow\w*|\bwhat (?:was|were)\b[^?]*\bat\b|\bdo\b|\bgo\b/i;
  const pastPeriod = (t) => PERIOD_CUE.test(t) || (TIME_OF_DAY.test(t) && !/\b(?:will|would|if|when(?:ever)?|stop|quiet|only|between|no texts?|don'?t)\b/i.test(t));
  const NOW_STATUS_NOT = (t) => !pastPeriod(t) && !PAST_READING.test(t) && !LIMIT_CUE.test(t) && !RETENTION_CUE.test(t);
  const RETENTION_CUE = /\b(?:hold|hang) (?:on ?to|onto)\b|\bhow long\b[^?]*\b(?:keep|kept|keeping|store|stored|storing|retain\w*|hang (?:on )?(?:to|onto)|hold (?:on )?(?:to|onto)|hold|held|save|saved|stay|stays|last|remain|around)\b|\bhow far back\b|\bfor how long\b|\bhow many (?:years|months|days)\b|\bforever\b|\b(?:delete[ds]?|deleting|erase[ds]?|wipe[ds]?|purge[ds]?)\b|\bwhat happens to (?:my|our|the|all)\b|\b(?:kept|stored|retained|saved) for\b|\blos[et] (?:my|our|the|all)(?: \w+)? (?:data|readings|records?|history)\b|\bkeep (?:my |our |the |all )?(?:records?|data|readings?|logs?|history)\b|\bfor \d+ (?:years?|months?)\b|\bbefore (?:i|we) (?:leave|cancel|go)\b|\bexport\w*\b[^?]*\bdata\b|\b(?:data|readings|records?|history)\b[^?]*\b(?:kept|stored|retained|deleted|erased|wiped|lost|gone)\b/i;
  const TRADE_FORM = /\b(?:only|just|exclusively) (?:for|meant for|made for|designed for|built for)\b|\b(?:what|how) about\b|\bis (?:it|this|that|kryozyn) for\b|\b(?:will|would|does|do|can|could|is) (?:it|this|you|kryozyn|that)\b[^?]*\b(?:work|suit|do|cover|support|handle|help|ok|okay|good|right|fit)\b|\b(?:suit(?:able)?|good|right|made|designed|meant|ok(?:ay)?|works?|built|great|use it|use this) (?:for|with|in|on)\b|\bdo you (?:do|cover|support|work with|serve|have)\b|\bfor (?:a|an|my|our) (?:small |little )?(?:bakery|caf[eé]|bar|pub|restaurant|deli|butcher|shop|truck|van|cart)\b/i;
  const visitorOrForm = (t) => (!(ownPage && signedIn()) || TRADE_FORM.test(t)
      || /^\s*(?:i|we) (?:own|run|have|operate|manage|work (?:in|at)|sell|make) (?:a|an)\b|\b(?:can|could) (?:a|an)\b[^?]*\buse (?:it|this|kryozyn)\b/i.test(t)
      || ((Boolean(sectorIn(t)) || FOOD_SHOP.test(t)) && (tradeOnly(t) || PRICE_WORDS.test(t))))
    && !/\bhow(?:'|’)?s (?:my|our)\b|\bhow (?:is|are) (?:my|our)\b|\b(?:my|our) (?:\w+ )?(?:doing|pays?|paying|bill|invoice)\b|\bwhat does (?:my|our)\b/i.test(t);
  // Nothing but the trade's own words ("flower shop", "a bakery?").
  function tradeOnly(t) {
    const sector = sectorIn(t);
    const shop = FOOD_SHOP.exec(t);
    const own = new Set([].concat(sector ? [].concat(...sector.phrases) : [], shop ? stemsOf(shop[0]) : [], ["shop", "store"]));
    return wordsIn(t).every((w) => own.has(w) || own.has(stemWord(w)));
  }
  const re = (r) => (t) => r.test(t);
  const FITS = {
    fixed: (t) => /\bfix\w*|\bclos\w*|\bresolv\w*|\bsorted\b|\bdone\b|\bfinished\b|\bback (?:to normal|in range)\b|\bclear\w*|\bdismiss\w*|\bstop\w*|\bend\b|\bsilenc\w*|\bturn (?:it |\w+ )?off\b|\bswitch (?:it |\w+ )?off\b/i.test(t)
      && !/\bwho (?:closed|shut|resolved)\b|\bwhy\b[^?]*\bclosed\b|\bclosed (?:by hand|anyway)\b/i.test(t),
    status: (t) => NOW_STATUS_NOT(t) && !/\b(?:warmest|hottest|coldest)\b/i.test(t) && /\b(?:fridges?|freezers?|units?|coolers?|walk-?ins?|chillers?|displays?|refrigerators?|cabinets?|everything|anything|something|all|ok|okay|fine|alright|good|status|wrong|problems?|issues?|matter|warm\w*|cold\w*|hot|temp\w*|readings?|degrees?|doing|going|looking|need\w*|attention|now|working|running|at|normal|range)\b/i.test(t),
    alert: re(/\balert\w*|\balarm\w*|\bwarning\b|\btexts?\b|\btexted\b|\bmessages?\b|\bmean\w*|\bgoing on\b|\bhappen\w*|\bbeep\w*|\bbuzz\w*|\bwent off\b|\bgo(?:es)? off\b|\banswer\w*|\back\w*|\brespond\w*|\bon it\b|\bwoke\b|\bwoken\b|\bphone\b|\brang\b|\bpinged\b|\bwarm\w*|\bout\b|\bover\b|\bwhy\b|\bwho\b/i),
    food: (t) => /\bfood\b|\bstock\b|\bsafe\b|\beat\b|\bserve\b|\bsell\b|\buse\b|\bkeep\b|\bkept\b|\bthrow\w*|\bthrew\b|\bbin\w*|\btoss\w*|\bchuck\w*|\bdiscard\w*|\bspoil\w*|\bbad\b|\bgone off\b|\bok\b|\bokay\b|\bfine\b|\bgood\b|\bstill\b/i.test(t) || FOOD_NOUN.test(t),
    sensors: re(/\bsensors?\b|\bprobes?\b|\bdevices?\b|\bthermometers?\b|\bhardware\b|\bbrands?\b|\bmodels?\b|\bmonnit\b|\bsensorpush\b|\belitech\b|\bdickson\b|\bgovee\b|\bbuy\b|\bsell\b|\bcompatible\b|\bmetal\b|\bsteel\b|\bsignal\b|\bwalls?\b|\brange\b|\bloggers?\b|\bgateways?\b|\bwireless\b|\brecommend\w*|\bneed\b|\bwork\w*\b|\bkind\b|\btype\b/i),
    price: re(/\bcosts?\b|\bprices?\b|\bpricing\b|\bpriced\b|\bhow much\b|\bpay\w*|\bfees?\b|\bmonth\w*|\bsubscri\w*|\bdollars?\b|\$|\bcharge\w*|\bcheap\w*|\bexpensive\b|\bafford\w*|\bstarter\b|\bgrowth\b|\bplans?\b|\bper\b|\bbudget\b|\brates?\b/i),
    pharmacy: re(/\bpharmac\w*|\bchemists?\b|\bdrugstores?\b|\bvaccines?\b|\bclinics?\b|\bpharmacists?\b/i),
    quote: (t) => isQuote(t) || PRICE_WORDS.test(t) || calcAsked(t),
    cancel: re(/\bcancel\w*|\bcontract\w*|\bcommit\w*|\block\w*|\btied\b|\bleav\w*|\bquit\w*|\brefund\w*|\bmoney back\b|\bunsubscribe\w*|\bstop (?:paying|using)\b|\brenew\w*|\bany ?time\b|\bsubscri\w*|\bend (?:my|our|the)\b/i),
    team: (t) => !/\bmost reliable\b|\b(?:best|fastest|slowest|worst|laziest|quickest)\b/i.test(t) && /\btexts?\b|\btexted\b|\balerts?\b|\bcall list\b|\blists?\b|\bstaff\b|\bteam\b|\bpeople\b|\bpersons?\b|\bchefs?\b|\bcooks?\b|\bmanagers?\b|\bsomeone\b|\bsomebody\b|\badd\w*|\bwho gets\b|\bnumbers?\b|\bmobiles?\b|\bphones?\b|\bpartner\b|\broster\b|\binvite\w*|\breceiv\w*|\bnotif\w*|\bmessages?\b|\bsms\b|\bemployees?\b|\bcolleagues?\b|\bworkers?\b|\bassistant\b|\bporter\b/i.test(t),
    privacy: re(/\bdata\b|\bprivacy\b|\bprivate\b|\bsecur\w*|\bshar\w*|\bsold\b|\bsell\w*|\bsee\w*|\bview\w*|\baccess\w*|\bconfidential\b|\bgdpr\b|\binformation\b|\binfo\b|\bsafe\b|\bread\w*|\blook at\b|\badverti\w*|\btrain\w*|\bprotect\w*|\btrust\b|\bmarket\w*|\bpass\w*|\bthird[\s-]part\w*|\bhand\w*|\bbuy\w*|\bbought\b|\bcop(?:y|ies)\b|\bnumbers\b|\bencrypt\w*|\breport\w*/i),
    sector: visitorOrForm,
    cafe: visitorOrForm,
    plan: re(/\bplans?\b|\btiers?\b|\boptions?\b|\bupgrad\w*|\bdowngrad\w*|\bstarter\b|\bgrowth\b|\benterprise\b|\bwhich (?:one|plan)\b|\bchoose\b|\bpick\b|\bbest\b|\bcaf[eé]s?\b|\bdifference\b|\bswitch\b|\bget\b|\bneed\b/i),
    alarm: (t) => liveHowLongAsked(t) || re(/\balarm\w*|\balert\w*|\bbeep\w*|\bbuzz\w*|\bgo(?:es|ing)? off\b|\bwent off\b|\bsiren\b|\bsounding\b|\bwarm\w*|\bhot\b|\btoo cold\b|\btexts?\b|\bmessages?\b|\bsays\b|\bsaid\b|\bproblem\b/i)(t),
    trialafter: (t) => /\btrial\b|\b14 days\b|\bfourteen\b|\bafter\b|\bforget to cancel\b|\bends?\b|\bover\b|\bcharged?\b|\bbilled\b|\bruns? out\b|\bexpir\w*/i.test(t) || noPlanAsked(t),
    addsite: (t) => (/\b(?:add\w*|open\w*|another|new|second|third|fourth|fifth|more|extra|expand\w*|grow\w*|join\w*|bring\w*|include|put)\b[^?]*\b(?:sites?|locations?|branch(?:es)?|stores?|restaurants?|kitchens?|shops?|caf[eé]s?|venues?|outlets?|places?)\b/i.test(t)
      || /\b(?:sites?|locations?|branch(?:es)?|stores?|restaurants?|kitchens?|shops?|caf[eé]s?|venues?)\b[^?]*\b(?:same|one|single) (?:account|log ?in|sign ?in|console|bill|plan|dashboard)\b|\b(?:on|under|in) (?:one|the same|a single) (?:account|log ?in|console|dashboard)\b/i.test(t)
      || (MULTI_SITE.test(t) && /\b(?:use|work\w*|cover\w*|see|one place|one account|single account|manage|handle|for|on)\b/i.test(t))
      ) && !/\b(?:most|worst|trouble|grief|problems?|issues?|alerts?|alarms?|warm\w*|ok|okay|fine|share|limits?|how many|each|which|who|cost|price|pay|bill|on[\s-]*call|different|people|staff|team|logs?|inspector)\b/i.test(t)
      || /\b(?:separate|another|second|new|different|own|extra) (?:accounts?|log ?ins?|sign[\s-]?ups?|subscriptions?|consoles?) (?:for|per)\b/i.test(t),
    wait: re(/\blater\b|\bsooner\b|\bwait\w*|\bdelay\w*|\blonger\b|\bshorter\b|\bhow long\b|\bminutes?\b|\bmins?\b|\bmore time\b|\bbefore\b|\bhours?\b/i),
    removeperson: re(/\bremov\w*|\bdelet\w*|\bkick\w*|\bget rid\b|\brevok\w*|\bdisabl\w*|\bblock\w*|\btake\b[^?]*\boff\b|\bleft\b|\bleaving\b|\bquit\b|\bfired\b|\bleaves\b|\bstop (?:texting|alerting|sending)\b|\bno longer\b/i),
    number: re(/\bnumbers?\b|\bmobiles?\b|\bcell\b|\bphones?\b/i),
    connect: re(/\bset (?:it|this|everything|things|them) up\b|\bconnect\w*|\bhook\w*|\blink\w*|\bpair\w*|\bset ?up\b|\bsetting up\b|\binstall\w*|\badd\w*|\bwizard\b|\bkey\b|\bsensors?\b|\bthermometers?\b|\bprobes?\b|\bget (?:it|my|the|our)\b|\bstart\w*|\bworking\b|\bgoing\b/i),
    steps: re(/\bset (?:it|this|everything|things|them) up\b|\bsteps?\b|\bguide\b|\bset ?up\b|\binstructions?\b|\bstart\w*|\bhow\b|\binstall\w*|\bconnect\w*/i),
    trial: re(/\btrial\b|\bfree\b|\btry\w*|\bcards?\b|\bcredit\b|\bdays?\b|\binclud\w*|\bsign ?up\b|\bstart\b/i),
    door: re(/\bdoors?\b|\bopen\w*|\bajar\b|\bpropp\w*|\bfalse\b|\bnuisance\b|\bfor no reason\b|\bevery time\b|\bwake\b|\bminutes?\b|\bquick\w*|\bshort\b|\bwait\w*|\bdelay\w*|\bdeliver\w*|\bspam\w*|\bkeep\b|\bconstantly\b/i),
    power: re(/\bwi-?fi\b|\binternet\b|\bpower\b|\boutage\b|\bcuts?\b|\boffline\b|\bsignal\b|\bconnection\b|\belectricity\b|\bblackout\b|\brouter\b|\bbroadband\b|\bnetwork\b|\bbatter\w*|\bdrops?\b|\bdropped\b|\bdown\b|\bdies\b|\bdied\b|\bhotspot\b|\bgoes off\b|\bgo off\b|\bwent off\b/i),
    calls: (t) => CALL_ONLY.test(t) || sameTimeAsked(t) || whoElseAsked(t) || /\b(?:doesn|don|didn|won)(?:'|’)?t (?:answer|pick up|reply|respond)\b|\bwho(?:'|’)?s next\b|\bignor\w*|\bmiss(?:es|ed)?\b|\bcall\w*|\bphon\w*|\bring\w*|\brang\b|\brung\b|\bvoice\b|\bnights?\b|\b\d{1,2}\s?am\b|\basleep\b|\bsilent\b|\bnobody\b|\bno one\b|\bunanswered\b|\bpick(?:s|ed)? up\b|\bescalat\w*|\bhear\b|\bwake\b|\bwoken\b|\bsleep\w*/i.test(t),
    log: (t) => /\blogs?\b|\blogbooks?\b|\binspect\w*|\brecords?\b|\breports?\b|\bprint\w*|\bpdf\b|\bhaccp\b|\bhealth\b|\baudit\w*|\bexport\w*|\bdownload\w*|\bshow\w*|\bsheets?\b|\bpaper\w*/i.test(t) && !RETENTION_CUE.test(t),
    warm: re(/\bwarm\w*|\bhot\b|\btoo (?:warm|hot|cold)\b|\bwhat (?:now|happens|do i do|should i do)\b|\bnext\b|\bthen\b|\bfail\w*|\bdie\w*|\bbreak\w*|\bgo(?:es)? off\b|\bwent off\b|\bwrong\b/i),
    did: re(new RegExp(`\\b${(F.appShort || "kryozyn").toLowerCase().replace(/[^a-z0-9]/g, "")}\\b|\\bdid for\\b|\\bdone for\\b|\\bdo for\\b|\\bsummary\\b|\\bweek\\w*|\\brecap\\b|\\bworth\\b|\\bvalue\\b|\\bhow did we do\\b|\\bhow (?:did|have) we (?:do|done|get on|been doing)\\b|\\bdone\\b|\\bsaved\\b`, "i")),
    pack: re(/\binsur\w*|\bclaims?\b|\bpacks?\b|\bpackets?\b|\badjusters?\b|\bevidence\b|\bpaperwork\b|\bunderwrit\w*/i),
    signup: re(/\bsign (?:me|us) up\b|\bsign(?:ing)?[\s-]*up\b|\bsignup\b|\bregist\w*|\bjoin\w*|\bcreate\b|\baccounts?\b|\bstart\w*/i),
    easy: re(/\bhard\b|\beasy\b|\bdifficult\b|\bcomplicated\b|\btechnical\b|\bsimple\b|\belectrician\b|\binstall\w*|\bwiring\b|\btricky\b|\bprofessional\b|\btechnician\b/i),
    canada: re(/\bcanad\w*|\bprovinces?\b|\btoronto\b|\bvancouver\b|\bmontreal\b|\bontario\b|\bquebec\b|\balberta\b|\bcalgary\b|\bottawa\b/i),
    lossnote: re(/\bthrown\b|\bthrow\w*|\bthrew\b|\bbinned\b|\bbin\b|\btossed\b|\blost\b|\blose\b|\bwasted?\b|\bwent\b|\bloss\b|\bnotes?\b|\bdiscard\w*|\bdo with\b|\bend up\b|\bcost\b|\bset us back\b/i),
    delivery: re(/\bwhy\b|\bhow come\b|\bdidn'?t\b|\bdid not\b|\bnever\b|\bnobody\b|\bno one\b|\bno-one\b|\bnot\b|\bwasn'?t\b|\bweren'?t\b|\bhasn'?t\b|\bhaven'?t\b|\bdeliver\w*|\barriv\w*|\breceiv\w*/i),
    address: re(/\baddress\w*|\bstreet\b/i),
    oncall: (t) => holidayAsked(t) || re(/\bsome(?:one|body) else\b|\binstead\b|\bwhile i(?:'|’)?m\b|\baway\b|\bholiday\b|\bon[\s-]*call\b|\brota\w*|\brotation\b|\bshifts?\b|\bduty\b|\bcover\w*|\bwhose turn\b|\bhand ?over\b|\bswap\w*|\bweekends?\b|\btonight\b|\btomorrow\b|\bturns?\b|\bnext\b|\bweekdays?\b|\b(?:mon|tues|wednes|thurs|fri|satur|sun)days?\b|\bwho(?:'|’)?s up\b/i)(t),
    bill: re(/\bpay\w*|\bpaid\b|\bbill\w*|\binvoic\w*|\bcharg\w*|\bcosts?\b|\bspend\w*|\bplan\b|\btier\b|\breceipts?\b|\bmonth\w*|\bdue\b|\bowe\b|\bprice\b|\bsubscri\w*/i),
    pause: (t) => holidayAsked(t) || re(/\bpaus\w*|\bsnooz\w*|\bholidays?\b|\bvacation\b|\bchristmas\b|\bclos(?:ed|ing)\b|\bshut\b|\bseasonal\b|\baway\b|\bturn\b[^?]*\boff\b|\bswitch\b[^?]*\boff\b|\bstop\w*|\bmute\b|\bsilenc\w*/i)(t),
    limit: re(/\blimits?\b|\bthresholds?\b|\bset\b|\bsetting\b|\bchang\w*|\braise\b|\blower\b|\badjust\w*|\bturn\b|\bput\b|\bmake\b|\bkeep\b|\bbring\b|\balarm temp\w*|\bdifferent\b|\bown\b|\bcustom\b|\bseparate\b|\bindividual\b|\bwhat(?:'|’)?s the\b|\balert\w* at\b|\balarm\w* at\b|\bgo(?:es)? off at\b|\btrigger\w* at\b|\bwant\b|\blike\b|\bbump\w*|\bdrop\w*|\bup to\b|\bdown to\b|\blater\b|\bearlier\b|\bat -?\d/i),
    addunit: re(/\badd\w*|\banother\b|\bsecond\b|\bextra\b|\bthird\b|\bnew\b|\bmore\b|\bbought\b|\bconnect\w*|\bset up\b|\bget\b/i),
    try: re(/\btry\w*|\bwithout\b|\bno sensors?\b|\bhardware\b|\bsimulat\w*|\bsee it work\w*|\bwatch it\b|\bbefore\b|\btest\b/i),
    app: re(/\bapps?\b|\biphone\b|\bandroid\b|\bhome ?screen\b|\bdownload\w*|\bstore\b|\binstall\w*/i),
    week: re(/\balert\w*|\balarm\w*|\btexts?\b|\btexted\b|\bnotif\w*|\btold\b|\bwarm\w*|\bcold\b|\bhot\b|\bhappen\w*|\bproblems?\b|\bissues?\b|\bwrong\b|\bwent off\b|\bgo(?:es)? off\b|\bincidents?\b|\banswer\w*|\brespon\w*|\breact\w*|\bclos\w*|\bfault\b|\bwhy\b|\breason\b|\bcaus\w*|\bhow long\b|\bhow (?:fast|quick\w*|slow)\b|\bslow\b|\bdealt\b|\bdeal\b|\bhandl\w*|\bsort\w*|\bfood\b|\bstock\b|\blos[te]\b|\bthrown\b|\bbinned\b|\bkept\b|\bnotes?\b|\bwr[io]te\b|\bblame\b|\bdoors?\b|\bout of range\b|\bbeep\w*|\bfridges?\b|\bfreezers?\b|\bunits?\b|\bwalk-?ins?\b|\bcoolers?\b|\bchillers?\b|\bdisplays?\b|\btemp\w*|\breadings?\b|\bcalls?\b|\bphoned\b|\banything\b|\bsomething\b|\bproblem\b|\bbakery\b|\bweek\w*|\bmonth\w*|\btimes\b/i),
    warmest: (t) => /\b(?:warmest|hottest|coldest|warmer|colder|highest|lowest|worst)\b/i.test(t) && !pastPeriod(t) && !PAST_READING.test(t),
    hello: re(/^\s*(?:hi|hello|hey|hiya|howdy|yo|good (?:morning|afternoon|evening))\b/i),
    what: re(/\bwhat(?:'|’)?s\b|\bwhat (?:is|does|do)\b|\bexplain\b|\btell me about\b|\bhow does\b|\bwho are you\b|\bwhat kind\b/i),
    rename: re(RENAME_ASK),
    planchange: re(PLAN_CHANGE_ASK),
    anyphone: re(ANYPHONE_ASK),
    country: (t) => COUNTRY_ASK.test(t) || abroadTextAsked(t),
    guarantee: re(GUARANTEE_ASK),
    about: re(/\bdo\b|\bdoes\b|\bwork\w*|\bpoint\b|\bpurpose\b|\bfor\b|\bexplain\b/i),
    limits: (t) => /\btemp\w*|\bdegrees?\b|\blimits?\b|\bthresholds?\b|\branges?\b|\bcold\b|\bwarm\b|\bshould\b|\bideal\b|\brecommend\w*|\bcorrect\b|\bsafe\b|\bright\b|°|\bat what\b|\balarm\w*|\balert\w*|\bset (?:to|at|on)\b|\bsetting\b|\bdefault\b|\btoo (?:warm|cold|hot)\b|\bhow (?:warm|cold)\b/i.test(t) && !pastPeriod(t) && !PAST_READING.test(t),
    reading: re(/\d/),
    mobile: re(/\bphones?\b|\bmobiles?\b|\bcell\w*|\btablets?\b|\bipads?\b|\bbrowser\b|\biphone\b|\bandroid\b|\bsmartphones?\b|\blaptop\b|\bcomputer\b/i),
    texts: re(/\btext\w*|\bsms\b|\bturn (?:on|it on)\b|\bswitch\w* on\b|\benabl\w*/i),
    callsleft: (t) => /\bcalls?\b/i.test(t) && /\bleft\b|\bremain\w*|\ballowance\b|\bused\b|\bhow many\b|\bquota\b/i.test(t),
    versus: re(/\bthermometers?\b|\bloggers?\b|\balarms?\b|\bbeep\w*|\bbuzzers?\b|\bdiffer\w*|\bbetter\b|\bvs\.?\b|\bversus\b|\bcompar\w*|\binstead\b|\bwhy not\b|\bbuilt[\s-]?in\b|\balready (?:have|got)\b|\brather\b/i),
    setuptime: (t) => /\bhow (?:long|quick\w*|fast)\b|\bminutes?\b|\bhours?\b|\btime\b/i.test(t) && /\bset ?up\b|\bsetting up\b|\binstall\w*|\bstart\w*|\brunning\b|\bgoing\b|\bconnect\w*/i.test(t),
    next: re(/\bnext\b|\bstart\b|\bbegin\b|\bleft to\b|\bwhat now\b|\bgetting started\b|\bdo now\b/i),
    trialend: re(/\btrial\b|\bdays? left\b|\bend\w*|\bexpir\w*|\bhow long\b/i),
    saved: re(/\bsav(?:e|ed|es|ing|ings)\b|\bkept\b|\bworth\b|\broi\b|\breturn\b|\bpaid for itself\b|\bmoney\b/i),
    forecast: re(/\bforecast\w*|\bpredict\w*|\babout to\b|\bgoing to\b|\blikely\b|\brisk\b|\bdrifting\b|\bheading\b|\bnext\b|\bsoon\b|\bwill\b|\bmight\b|\bcould\b|\btrend\w*/i),
    sites: re(/\bhow many\b|\beach\b|\bevery\b|\bper\b|\bcount\b/i),
    sensorkey: re(/\bkeys?\b/i),
    quiet: (t) => QUIET_INTENT.test(t) || /\bquiet\b|\bdo not disturb\b|\bmute\b/i.test(t)
      || (NIGHT_WORDS.test(t) && /\b(?:turn|switch)\w* (?:\w+ )?off\b|\bchang\w*|\bwho gets\b|\bwho(?:'|’)?s texted\b|\bone person\b/i.test(t)),
    foodrecord: (t) => /\brecord\w*|\blog\w*|\bmark\w*|\bnote\w*|\benter\w*|\bwrite\b|\bput down\b|\bsay\b|\btell\b|\bbutton\b|\bpress\b|\bwhere\b|\bhow\b/i.test(t) && /\bthrown\b|\bthrew\b|\bthrow\b|\bkept\b|\bbinned\b|\btossed\b|\bdiscarded\b|\bwasted\b|\bdisposed\b|\bfood\b|\bstock\b/i.test(t),
    fees: re(/\bfees?\b|\bcharg\w*|\bextra\b|\bhidden\b|\bcosts?\b|\bset ?up\b|\binstallation\b|\bpay (?:more|extra|for)\b|\bactivation\b|\bonboarding\b/i),
    retention: re(RETENTION_CUE),
    speed: re(/\bhow (?:quick\w*|fast|soon|long)\b|\binstant\w*|\bimmediate\w*|\breal[\s-]?time\b|\bright away\b|\bstraight away\b|\bdelay\w*|\blag\b|\bseconds?\b|\bminutes?\b/i),
    yearly: re(/\byear\w*|\bannual\w*|\bup ?front\b|\bin advance\b|\bpre-?pay\w*|\b12 months\b/i),
    haccp: re(/\bhaccp\b|\bhazard\b|\bcomplian\w*|\bfood safety\b|\bregulat\w*|\baccept\w*|\binspect\w*|\bhealth\b|\bpaper\b|\blaw\b|\blegal\w*|\bstandards?\b|\baudit\w*|\brecords?\b/i),
    noreadings: re(/\breadings?\b|\bdata\b|\bsending\b|\breporting\b|\bblank\b|\bempty\b|\bnothing\b|\bwaiting\b|\bno temp\w*|\boffline\b|\bnot (?:work\w*|show\w*|connect\w*|send\w*|report\w*|com\w*|updat\w*)|\bstopped\b|\bwon'?t\b|\bdoesn'?t\b|\bisn'?t\b|\baren'?t\b|\bnumbers?\b/i),
    addlogin: re(/\blog[\s-]?ins?\b|\bsign[\s-]?ins?\b|\busers?\b|\baccess\b|\baccounts?\b|\bpasswords?\b|\bsee\b|\bview\b|\bconsole\b|\bdashboard\b|\broles?\b|\bviewers?\b|\boperators?\b|\bowners?\b|\binvite\w*|\bjoin\w*|\buse\b|\bopen\b/i),
    removeunit: re(/\bremov\w*|\bdelet\w*|\bget rid\b|\bgot rid\b|\bretir\w*|\bdecommission\w*|\btake off\b|\bstop (?:monitoring|watching)\b|\bunregister\w*|\bsold\b|\bscrapped\b|\breplaced\b|\bmistake\b|\bwrong\b/i),
    battery: re(/\bbatter\w*/i),
    proof: re(/\bproof\b|\bprov(?:e|es|ed|ing|en)\b|\bevidence\b|\breports?\b|\bmonitor\w*|\bwatched\b|\b24\s*\/\s*7\b|\baround the clock\b|\ball the time\b/i),
    unitpause: re(/\boff\b|\bdisabl\w*|\bsnooz\w*|\btemporar\w*|\bhours?\b|\bfor a (?:bit|while)\b|\bdefrost\w*|\bclean\w*|\bmaintenance\b|\brepair\w*|\bservic\w*|\brestock\w*|\bengineer\b|\btechnician\b|\bmoving\b|\bswitched off\b|\bturned off\b|\bcycles?\b|\bpaus\w*|\bstop\w*|\bmute\b|\bsilenc\w*/i),
    whycall: re(/\bcall\w*|\bphon\w*|\bring\w*|\brang\b|\brung\b/i),
    training: re(/\btrain\w*|\blearn\w*|\bunderstand\b|\beasy\b|\bsimple\b|\bfigure\b|\bcope\b|\bmanage\b|\bstraightforward\b/i),
    email: re(/\be-?mails?\b|\binbox\b|\bmail\b/i),
    ifwarm: re(/\bif\b|\bwhat if\b|\bwould\b|\bsuppos\w*|\bimagin\w*|\bin case\b|\bwhen\w*|\bfail\w*|\bdie\w*|\bbreak\w*|\bgoes\b|\bgo\b|\bwent\b|\bwarm\w*|\bnight\b|\bweekends?\b|\bholiday\b|\bshould\b|\bpack\w* (?:in|up)\b|\bconk\w*/i),
    testalert: re(/\btest\w*|\bworking\b|\bworks?\b|\breach\w*|\barriv\w*|\bcome through\b|\bget through\b|\bcheck\w*|\bmake sure\b/i),
    history: (t) => pastPeriod(t) || PAST_READING.test(t) || /\bhistory\b|\bpast\b|\bprevious\b|\bold\b|\bearlier\b|\byesterday\b|\bgraph\w*|\bchart\w*|\btrend\w*|\blog\b|\blast\b|\btoday\b|\bweekend\b/i.test(t),
    sitescope: re(/\bonly\b|\bjust\b|\bown\b/i),
    celsius: re(/\bcelsius\b|\bfahrenheit\b|\bcentigrade\b|°|\bmetric\b|\bunit\b|\bscale\b|\bin c\b|\bc\b|\bf\b/i),
    security: re(/\battack\w*|\bransomware\b|\bmalware\b|\bspoof\w*|\bbreak\w* in\w*|\bswitch\b[^?]*\boff\b|\bturn\b[^?]*\boff\b|\bthrough (?:your|the) app\b|\bremotely\b|\bhack\w*|\bcyber\w*|\btamper\w*|\bsecur\w*|\bcontrol\w*|\bswitch\w* off\b|\bturn\w* off\b|\bshut\w* off\b|\bchang\w*|\badjust\w*|\balter\w*|\bfake\b|\bsteal\w*|\bstolen\b|\bencrypt\w*|\bsafe\b|\bkeys?\b|\bmess\w*|\binterfer\w*/i),
    whotold: re(/\btold\b|\btell\b|\bnotif\w*|\balert\w*|\btext\w*|\bmessag\w*|\bping\w*|\bcontact\w*|\binform\w*|\bwarn\w*|\breceiv\w*|\bgot\b|\bget\b|\bknew\b|\breach\w*|\bsent\b|\bsend\b|\bgo to\b|\bwent to\b|\bsms\b|\balarm\w*|\bcalled\b|\bphoned\b/i),
    closedhand: re(/\bby hand\b|\banyway\b/i),
    textsoff: (t) => /\btext\w*|\bsms\b/i.test(t) && /\boff\b|\bbanner\b|\bdisabled\b|\bnot (?:switched|turned) on\b|\bworking\b/i.test(t),
    pastalert: (t) => FITS.week(t),
    testfail: re(/\btest\w*/i),
    channels: re(/\bwhats ?app\b|\btelegram\b|\bmessenger\b|\bimessage\b|\bviber\b|\bwechat\b|\bsignal\b|\bfacebook\b/i),
    company: re(/\bregist\w*|\bincorporat\w*|\blegal\b|\blimited\b|\bllc\b|\bltd\b|\binc\b|\bcompany\b|\bbusiness\b|\bfirm\b|\boutfit\b|\blegit\w*|\breal\b|\bgenuine\b|\bbehind\b|\bwho (?:makes|made|owns|runs|built|created|developed|are you)\b|\bregistered\b|\bside (?:project|hustle|gig)\b|\bhobby\b|\bscam\b|\btrust\w*|\bone[\s-]man\b|\bstart-?up\b|\bwho owns\b|\bwho built\b/i),
    usage: re(/\bhow many\b|\bleft\b|\bremaining\b|\bused\b|\busing\b|\blimit\b|\ballowance\b|\bcap\b|\bnear\b|\bout of\b|\bin use\b|\bquota\b|\bmax\w*/i),
    worstsite: (t) => unitRankAsked(t) || /\b(?:most|worst|least reliable|more|trouble\w*|grief|problems?|issues?|alarms?|alerts?|worry|reliable)\b/i.test(t) && (/\b(?:sites?|locations?|restaurants?|kitchens?|stores?|branch(?:es)?|places?|venues?|shops?|where|between)\b/i.test(t) || placeNamedNow(t)),
    seeing: re(/\bsee\w*|\bdemo\b|\bpretend\b|\bfake\b|\bkitchen\b|\bhappening\b|\bscreen\b|\bwhat is this\b|\bwhat am i\b/i),
    demo: re(/\bdemo\b|\blive\b|\btry\b|\bexamples?\b|\bpreview\b|\btour\b|\bsamples?\b|\bpretend\b|\bwatch\b|\bsee it\b|\blook\w*\b|\bshow me\b|\btest[\s-]?drive\b|\bwithout\b|\bpoke\b|\bexplore\b|\bnose\b|\bpeek\b/i),
    signin: re(/\bsign\w*|\blog\w*|\baccount\b|\be-?mail\b|\bpassword\b|\benter\b|\bget in\b/i),
    password: re(/\bpasswords?\b|\bforg[eo]t\w*|\breset\b|\blost\b|\blocked out\b|\bcan(?:'|’)?t (?:get|log|sign) in\b/i),
    limitnow: (t) => (LIMIT_CUE.test(t) && LIMIT_SENSE.test(t) && !LIMIT_CHANGE.test(t)) || /\b(?:are|is) (?:all )?(?:the |my |our )?(?:fridges?|freezers?|units?|coolers?)\b[^?]*\bset (?:to|at) -?\d+/i.test(t),
    alerttext: re(/\btexts?\b|\bsms\b|\bmessages?\b|\balerts?\b|\bwording\b/i),
    textcap: (t) => /\bper day\b|\blimits?\b|\blimited\b|\bmost\b|\bquota\b|\bceiling\b|\bcaps?\b|\bcapped\b|\bmaximum\b|\bmax\b|\bhow many\b|\btoo many\b|\bspam\w*|\bevery (?:minute|few minutes|5 minutes)\b|\bkeep (?:on )?texting\b|\bdaily\b|\ba day\b|\bper day\b/i.test(t) && /\btexts?\b|\bsms\b|\bmessages?\b|\btexting\b|\balerts?\b/i.test(t),
    canrole: roleAsked,
    commission: re(COMMISSION_ASK),
    datawhere: re(DATA_WHERE_ASK),
    bizname: bizNameAsked,
    person: (t) => Boolean(personAsked(t)),
    overnight: overnightAsked,
    export: exportAsked,
    pwchange: pwAsked,
    lapse: lapseAsked,
    roles: re(ROLES_ASK),
    cheapest: cheapAsked,
    // 3.51.0.
    rolechange: roleChangeAsked,
    timezone: tzAsked,
    nocard: nocardAsked,
    longertrial: longerAsked,
    extraunit: extraAsked,
    human: humanAsked,
    teamcount: teamCountAsked,
    count: countAsked,
    contact: contactAsked,
    verify: verifyAsked,
    insurerview: insurerViewAsked,
    holiday: holidayAsked,
    helpmenu: (t) => HELP_ALONE.test(t),
    currency: currencyAsked,
    usphone: phoneAbroadAsked,
    addperson: addPersonAsked,
    lang: langAsked,
    online: onlineAsked,
    accept: acceptAsked,
    bluetooth: btAsked,
    // 3.50.0.
    bust: bustAsked,
    control: controlAsked,
    narrowrole: narrowAsked,
    closeaccount: closeAsked,
    paycard: cardAsked,
    trialunits: trialCapAsked,
    starter: (t) => starterAsked(t) || /\bwhat(?:'s| is| does)\b[^?]*\bstarter\b[^?]*\b(?:include|come with|get|cover|have|give)\b|\bwhat(?:'s| is) (?:in|included in) (?:the )?starter\b/i.test(t),
    escalate: escalateAsked,
    unitweek: unitWeekAsked,
    nonfridge: nonFridgeAsked,
  };
  [["calls", WHO_NEXT], ["try", NO_SENSOR_YET], ["country", CITY_ABROAD], ["anyphone", NO_SMARTPHONE], ["next", FIRST_STEP], ["pause", LONG_CLOSE], ["pharmacy", PHARMACY_ASK], ["rename", NAME_WRONG], ["removeperson", TAKE_OFF], ["number", NUMBER_FORMAT], ["food", FOOD_USE], ["yearly", YEARLY_LATER]].forEach(([id, r]) => { const f = FITS[id]; FITS[id] = (t) => Boolean(f && f(t)) || r.test(String(t || "")); });
  // 3.51.0: each new phrase is one of its answer's fits too.
  // 3.53.0: round 30's phrases are their answers' fits too.
  [["teamcount", (t) => /\balert list\b[^?]*\b(?:same|different|differ)\b|\b(?:same|different)\b[^?]*\b(?:alert list|who gets alerts)\b/i.test(t)],
    ["count", (t) => /^\s*(?:the |our |my )?total (?:number of )?(?:fridges?|freezers?|units?|sensors?)\b/i.test(t)]].forEach(([id, f]) => { const g = FITS[id]; FITS[id] = (t) => Boolean(g && g(t)) || Boolean(f(t)); });
  R30_PHRASES.forEach(([f, id]) => { const g = FITS[id]; FITS[id] = (t) => Boolean(g && g(t)) || Boolean(f(t)); });
  // 3.54.0: and round 31's.
  R31_PHRASES.forEach(([f, id]) => { const g = FITS[id]; FITS[id] = (t) => Boolean(g && g(t)) || Boolean(f(t)); });
  // 3.55.0: and round 32's.
  R32_PHRASES.forEach(([f, id]) => { const g = FITS[id]; FITS[id] = (t) => Boolean(g && g(t)) || Boolean(f(t)); });
  [["country", abroadPhoneAsked], ["tax", taxAsked], ["fees", alertCostAsked], ["simreal", simRealAsked],
    ["onit", onItAsked], ["teamcount", teamSizeAsked], ["team", alertListAsked], ["pastalert", pastAsked30], ["human", callbackAsked],
    ["noreadings", offlineStepsAsked], ["online", onlineBatteryAsked], ["status", bareNameAsked], ["trialunits", roomAsked], ["usage", roomAsked],
    ["quote", unitQuoteAsked], ["quote", (t) => Boolean(mixedTrades(t))], ["quote", forcedQuote], ["hello", (t) => /^\s*hello\b/i.test(t)]]
    .forEach(([id, f]) => { const g = FITS[id]; FITS[id] = (t) => Boolean(g && g(t)) || Boolean(f(t)); });
  [["quote", discountAsked], ["quote", shopOneAsked], ["sites", locationsAsked], ["bill", ownBillAsked], ["limitnow", unitLimitAsked],
    ["number", numberCheckAsked], ["week", monthAlertsAsked], ["plan", planCapAsked], ["pastalert", unitPastAsked], ["callsleft", callsLeftAsked],
    ["limits", visitorLimitAsked]].forEach(([id, f]) => { const g = FITS[id]; FITS[id] = (t) => Boolean(g && g(t)) || Boolean(f(t)); });
  function fits(topic, text) {
    const fit = topic && FITS[topic.id];
    return Boolean(fit) && Boolean(fit(String(text || "")));
  }
  // The next candidate that fits, when the pick doesn't: a past period to
  // History, a limit asked about to the unit's limit, the other phrases
  // the question fits (stopping at one that says nothing built in fits),
  // then the answers two or more of its words surely point at.
  function nextThatFits(text, first) {
    const t = String(text || "");
    const tried = new Set([first && first.id]);
    const cands = [];
    const add = (id) => { if (id && !tried.has(id)) { tried.add(id); cands.push(id); } };
    if (pastReadingAsked(t)) add("history");
    if (LIMIT_CUE.test(t) && LIMIT_SENSE.test(t)) add("limitnow");
    for (const [test, id] of PHRASES) {
      if (!test.test(t)) continue;
      if (id === "miss") break;
      add(id);
    }
    const asked = wordsIn(t);
    TOPICS.filter((x) => !x.only || x.only())
      .map((x) => ({ x, hits: asked.filter((w) => x.words.includes(w)).length, n: asked.reduce((s, w) => s + (x.words.includes(w) ? 1 / SHARED[w] : 0), 0) }))
      .filter((s) => s.hits >= 2 && s.hits * 2 >= asked.length).sort((a, b) => b.n - a.n).forEach((s) => add(s.x.id));
    for (const id of cands) {
      const x = TOPICS.find((y) => y.id === id && (!y.only || y.only()));
      if (x && gated(t, x) === x && fits(x, t)) return x;
    }
    return null;
  }
  function fitted(text, pick) {
    if (!pick) return pick;
    return fits(pick, text) ? pick : nextThatFits(text, pick);
  }
  // "Yes." or "No." starts an answer only to a yes-or-no question
  // (3.47.0): "which of our three sites has the most trouble" got "Yes."
  const YES_NO_ASK = /^\s*(?:(?:ok(?:ay)?|so|hi|hey|um+|uh+|well|and|also|please|sorry|thanks!?|thank you|quick question|just wondering|pilot)[,!.:]?\s+)*(?:can|does|is|will|do|are|should|could|would|has|have|did|was|were|am|may|might|must|isn'?t|doesn'?t|don'?t|won'?t|can'?t|aren'?t|wasn'?t|didn'?t|hasn'?t|haven'?t|shall|any good|good|ok|okay|suitable|fine|possible)\b/i;
  const YES_NO_INSIDE = /(?:,|\band\b|\bso\b|\bbut\b|\bor\b)\s*(?:can|does|is|will|do|are|should|could|would|has|have|did|was|were)\s+(?:i|we|you|it|they|this|that|there|my|our|the|kryozyn|he|she|anyone|someone)\b/i;
  const YES_NO_END = /^(?!\s*(?:what|how|where|which|who|why|when)\b)(?![^?]*\b(?:what|how|where|which|who|whom|why|when)\s+(?:do|does|will|would|can|could|is|are|should)\s+(?:you|it|they|kryozyn|i|we)\b)[^?]*\bif\b[^?]*\b(?:do|does|will|would|can|could|is|are|should)\s+(?:you|it|they|kryozyn|i|we)\b[^?.,]{0,30}\??\s*$/i;
  // 3.53.0: never "X or Y?" (eitherOr), which is answered by naming which.
  const yesNoAsked = (t) => (YES_NO_ASK.test(String(t || "")) || YES_NO_INSIDE.test(String(t || "")) || YES_NO_END.test(String(t || ""))) && !eitherOr(t);
  function plainStart(typed, text) {
    if (typeof text !== "string" || !typed || yesNoAsked(typed)) return text;
    // 3.55.0: "Gibt es das auf Deutsch?" is a yes-or-no question in any language.
    if (/^\*\*(?:No|Yes): \S+ is in English only\b/.test(text)) return text;
    const m = /^(\*\*)?(?:(?:Most likely|Probably|Almost certainly), )?(?:Yes|No|yes|no)(?:\*\*)?(?:[.:!]|,)\s*/.exec(text);
    if (!m) return text;
    let rest = text.slice(m[0].length);
    // "Yes, on plans with calls. If nobody answers..." : the condition
    // alone is no sentence, and the next one says it.
    rest = rest.replace(/^on plans with calls\.\s+/i, "");
    if (!rest) return text;
    return `${m[1] || ""}${rest[0].toUpperCase()}${rest.slice(1)}`;
  }

  // A question with "should", "what is" or "how long" in it is never
  // answered with the list of your fridges by its words alone (3.40.0):
  // "What temperature should my fridge be?" got the walk-in's status. A
  // phrase above can still mean it ("what is wrong?").
  // 3.42.0: nor one about a download, a graph or a report.
  const NOT_STATUS = /\bshould\b|\bwhat is\b|\bhow long\b|\b(?:download|graph|chart|export|print|report|csv|pdf|clean|cleaning|noise|noisy|buy)\b/i;
  // The phrase a question fits, if any: [test, id], where the id "miss"
  // means no built-in answer fits and the honest note is right (3.42.0).
  const phraseFor = (text) => PHRASES.find(([re, id]) => re.test(String(text || ""))
    && (id === "miss" || TOPICS.some((t) => t.id === id && (!t.only || t.only()))));
  function bestTopic(text, own) { return gated(text, rawBestTopic(text, own)); }
  function rawBestTopic(text, own) {
    const phrased = phraseFor(text);
    if (phrased) return phrased[1] === "miss" ? null : TOPICS.find((t) => t.id === phrased[1]);
    const asked = wordsIn(text);
    // 3.46.0: an owner's own bakery or bar is never the pitch for the trade.
    const barred = (t) => Boolean(t) && ((t.id === "status" && NOT_STATUS.test(String(text || ""))) || ((t.id === "cafe" || t.id === "sector") && ownAsked(text)));
    let best = null;
    let top = 0;
    const score = (t) => asked.reduce((n, w) => n + (t.words.includes(w) ? 1 / SHARED[w] : 0), 0);
    TOPICS.forEach((t) => {
      if ((t.only && !t.only()) || barred(t)) return;
      const n = score(t);
      if (n > top + 1e-9) { best = t; top = n; }
    });
    if (own && !barred(own) && best && score(own) >= top - 1e-9) return own;
    return best;
  }
  // ---------------------------------------------------------------- a typed question, and every miss (3.37.0)
  //
  // This file works out which built-in answer a typed question is after
  // (sure: a phrase above, or two of its words that one answer has and
  // they are half of what was typed), and tells the core by the words the
  // item it should take carries for that one question (matching below):
  // "How much for 2 fridges?", "Do you call at 3am?", "What if the wifi
  // drops?" and "Will a sensor work in a metal walk-in?" each shared one
  // word with two items, so the core took neither and said it needed a
  // key. The core reads the items while the question is sent; `asking` is
  // the question then, from the chat box's own submit, and only for that
  // moment.
  let asking = null;
  try {
    if (typeof document.addEventListener === "function") {
      document.addEventListener("submit", (event) => {
        const form = event.target;
        if (!form || !form.classList || !form.classList.contains("pilot-compose")) return;
        const box = form.querySelector(".pilot-input");
        const text = box ? String(box.value || "").trim() : "";
        if (!text) return;
        // 3.52.0: the words as typed (raw), and with a misspelt name or
        // word put right (fixTypos: only where one name or word plainly
        // fits), which is what the answers read.
        // 3.53.0: abbreviations and slang made plain first (normalise),
        // and a short follow-up read with the last what-if, unit or person.
        const plain = fixTypos(normalise(text));
        let follow = null;
        try { follow = followUp(plain); } catch (_) { follow = null; }
        asking = { text: follow ? fixTypos(follow.text) : plain, raw: text, route: undefined,
          follow: follow && follow.calc ? { calc: follow.calc } : null, forced: follow && follow.calc ? "quote" : null };
        setTimeout(() => { asking = null; }, 0);
      }, true);
    }
  } catch (_) { /* no chat box here: the core's own matching, as before */ }

  // The answer a question is surely after, or null.
  // One word alone that says nothing about which answer (3.42.0): "ok"
  // got the list of your fridges.
  const VAGUE_ONE = new Set(["ok", "okay", "fine", "good", "yes", "yeah", "yep", "no", "nope", "thank", "thanks", "cool", "great",
    "sure", "alright", "help", "hmm", "lol", "please", "sorry", "test", "wrong", "problem", "work", "working", "new", "set", "add"]);
  // Sure of it, and (3.47.0) it fits: the answer a question surely gets.
  function sureTopic(text) { const plain = politeStrip(text); return keyed(plain, fitted(plain, sureRaw(plain))); }
  // A greeting, a sorry or a please around a question is not the question
  // (3.47.0): "hi there, what does it cost please" got the honest note.
  function politeStrip(text) {
    const t = String(text || "");
    const out = t.replace(/^\s*(?:(?:hi|hello|hey|hiya)(?: there| pilot)?|sorry(?: to (?:bother|trouble) you)?|excuse me|ok(?:ay)?|so|um+|uh+|well|quick question|just wondering|thanks!?|thank you|pilot)[,!.:]?\s+(?:but\s+|and\s+)?/i, "")
      .replace(/^\s*(?:(?:could|can|would) you (?:please )?|please )?tell me (?:if |whether |(?=(?:who|which|what|how|when|where|why)\b))/i, "")
      .replace(/^\s*please,?\s+/i, "")
      .replace(/[,\s]+(?:please|pls|thanks(?: so much| a lot)?|thank you(?: so much)?|cheers|ta)\s*[?.!]*\s*$/i, "");
    return out !== t && out.trim().split(/\s+/).length >= 2 ? politeStrip(out) : t;
  }
  function sureRaw(text) {
    const typed = String(text || "");
    const phrased = phraseFor(typed);
    if (phrased) return phrased[1] === "miss" ? null : gated(typed, TOPICS.find((t) => t.id === phrased[1]));
    const asked = wordsIn(typed);
    if (!asked.length) return null;
    const raw = rawBestTopic(typed, null);
    const best = gated(typed, raw);
    if (!best) return null;
    // Sent somewhere else by the gate (3.44.0): sure of that one.
    if (best !== raw) return best;
    const hits = asked.filter((w) => best.words.includes(w)).length;
    return (hits >= 2 && hits * 2 >= asked.length) || (asked.length === 1 && hits === 1 && !VAGUE_ONE.has(asked[0])) ? best : null;
  }
  // For the question being sent: {host, topic, words, stems}, or null. The
  // host is the item on the page that answers it (its own pill or
  // suggestion where there is one); it carries the question's own words,
  // and no other item carries them, for this question only.
  function typedRoute() {
    if (!asking) return null;
    if (asking.route !== undefined) return asking.route;
    asking.route = null;
    const topic = sureTopic(asking.text);
    // The core compares the words as typed; the answer reads them put right.
    const asked = [...new Set(wordsIn(asking.raw).concat(wordsIn(asking.text)))];
    // 3.50.0: the answer's own link on the page ("Log for the inspector"
    // on the console opens the log) takes it, as its label would: routed
    // to another item, the two tied and neither was taken.
    const own = topic ? pageItems().find((i) => !i.answers && TOPIC_OF[i.label] === topic) : null;
    if (own && wordsIn(own.label).filter((w) => wordsIn(asking.raw).includes(w)).length >= 2
      && !/\b(?:where|what|which|who|does|do|show|shows|contain\w*|include\w*|say|says|list|find)\b/i.test(asking.text) && !siteLog31(asking.text)) { asking.linkTakes = true; return asking.route; }
    if (topic && asked.length && asked.length <= 12) {
      const items = pageItems().filter((i) => i.answers);
      // A label's own words count for its item whatever it carries, so an
      // item whose label has more of the question's words would tie with
      // the host (3.42.0: "Who gets the alerts?" with "What does this
      // alert mean?" on the page). Such an item hosts it instead.
      const inLabel = (i) => wordsIn(i.label).filter((w) => asked.includes(w)).length;
      const most = Math.max(0, ...items.map(inLabel));
      const mine = items.find((i) => TOPIC_OF[i.label] === topic);
      const host = (mine && inLabel(mine) >= most ? mine : items.find((i) => inLabel(i) === most)) || items[0];
      if (host) asking.route = { host: host.label, topic, words: asked.slice(0, MOST), stems: new Set(asked) };
    }
    return asking.route;
  }

  // The last question nothing answered, for the note and the two closest
  // answers under it: {text, from, again}. Cleared by any answer of this
  // app's own.
  let lastMiss = null;
  let priorMiss = null;
  // The answers closest to some typed words, best first: `n` of them,
  // topped up with the page's usual first questions when fewer come close.
  function closeCount(text, n) { closest(text, n); return lastCloseCount; }
  let lastCloseCount = 0;
  function closest(text, n) {
    const asked = wordsIn(text);
    // 3.51.0: "account" is not near "accountant": a word and a longer one
    // it starts are near only when they are nearly the same length.
    const near = (a, b) => a === b || (a.length >= 4 && b.length >= 4 && (a.startsWith(b) || b.startsWith(a))
      && Math.min(a.length, b.length) / Math.max(a.length, b.length) >= 0.75);
    // Never "It's fixed now" or what an alert means with no alert open
    // (3.41.0: "Can I change the alert wait?" was offered "It's fixed
    // now"), and never on a word three or more answers share alone: the
    // page's usual first questions are better than a guess.
    const live = alertOpen();
    // A visitor (3.45.0) is never offered "Which fridges need me?" or any
    // answer from a business's own data: Pilot can see no fridges of
    // theirs. The demo, the prices and how it works instead.
    const mine = ownPage && signedIn();
    // 3.47.0: nor, signed in, the pitch for a trade or for signing up
    // ("Will it work for my café?" under an owner's question).
    const usable = TOPICS.filter((t) => (!t.only || t.only()) && t.id !== "quote" && (live || (t.id !== "fixed" && t.id !== "alert"))
      && (mine ? !["cafe", "sector", "signup", "try", "what", "plan", "trial"].includes(t.id)
        : (!DATA_TOPICS.has(t.id) && !["fixed", "foodrecord", "next", "trialend", "saved", "callsleft"].includes(t.id))));
    // 3.49.0: the topic a miss is plainly near, by what it is about, first
    // ("closed for a while" was offered "It's fixed now", "viewer vs
    // operator" a thermometer alarm); and no suggestion on a little word
    // alone ("off", "log", "change"), which said nothing about the topic.
    const hinted = [];
    CLOSE_HINTS.forEach(([re, ids]) => {
      if (!re.test(String(text || ""))) return;
      ids.forEach((id) => { const t = usable.find((x) => x.id === id); if (t && !hinted.includes(t)) hinted.push(t); });
    });
    const strong = asked.filter((w) => !WEAK_WORDS.has(w));
    const scored = usable.map((t, order) => ({ t, order,
      n: strong.reduce((sum, w) => sum + (t.words.some((x) => near(x, w)) ? 1 / (SHARED[w] || 1) : 0), 0) }))
      .filter((x) => x.n >= 0.34).sort((a, b) => b.n - a.n || a.order - b.order).map((x) => x.t);
    const sure = sureTopic(text);
    const fill = (mine ? ["status", "alert", "food", "calls", "power"] : ["demo", "price", "what", "cafe", "sensors"])
      .map((id) => usable.find((t) => t.id === id)).filter(Boolean);
    const out = [];
    const off = offTopic(text);
    (off ? fill : [sure].filter((t) => usable.includes(t)).concat(hinted, scored, fill)).forEach((t) => { if (t && out.length < n && !out.includes(t)) out.push(t); });
    // How many of those came close by what was asked, not the fill.
    const close = off ? [] : [sure].filter((t) => usable.includes(t)).concat(hinted, scored);
    lastCloseCount = out.filter((t) => close.includes(t)).length;
    return out;
  }
  // Little words that say nothing about which answer (3.49.0).
  const WEAK_WORDS = new Set(["off", "log", "change", "chang", "get", "see", "use", "work", "turn", "time", "show", "set", "make", "keep", "put",
    "want", "need", "know", "tell", "mean", "thing", "stuff", "way", "something", "anything", "ok", "okay", "good", "bad", "new", "old"]);
  // What a missed question is plainly about, and the answers to offer
  // under it (3.49.0). Only answers this page can give are offered.
  const CLOSE_HINTS = [
    [/\bpaus\w*|\bfortnight\b|\bfor a (?:while|bit|few (?:days|weeks))\b|\bclos(?:ed|ing)\b|\bshut\w*|\bholiday\w*|\bvacation\b|\bseason\w*|\balerts? off\b|\bturn\w* (?:the )?alerts? off\b/i, ["pause", "unitpause"]],
    [/\bviewers?\b|\boperators?\b|\bowners?\b|\broles?\b|\bpermissions?\b|\ballowed\b|\baccess\b/i, ["roles", "addlogin"]],
    [/\b(?:delete|remove|get rid of|kick)\b[^?]*\b(?:person|people|someone|somebody|staff|user|employee|chef|cook|manager)\b/i, ["removeperson", "addlogin"]],
    [/\blog ?out\b|\bsign ?out\b|\bpasswords?\b|\blog ?in\b|\bsign ?in\b/i, ["pwchange", "signin", "addlogin"]],
    [/\bbills?\b|\binvoices?\b|\breceipts?\b|\bpay (?:by|with|via)\b|\bbank transfer\b|\bdirect debit\b|\bcard\b/i, ["bill", "price", "yearly"]],
    [/\blandlines?\b|\bphone numbers?\b|\bmobile numbers?\b|\bcountry codes?\b/i, ["number", "anyphone"]],
    [/\b(?:limits?|max\w*|how many)\b[^?]*\b(?:locations?|sites?|units?|sensors?|fridges?)\b/i, ["usage", "addsite", "price"]],
    [/\baccura\w*|\bcalibrat\w*|\bprobes?\b|\bcables?\b|\bsensors?\b|\bthermometers?\b/i, ["sensors", "noreadings", "connect"]],
    [/\bdisplay\b|\bdifferent (?:number|reading|temp\w*)\b|\breads? (?:higher|lower|different)\b/i, ["noreadings", "celsius", "sensors"]],
    [/\breferr\w*|\bfriend\b|\bdiscount\b|\bcoupon\b|\bpromo\w*|\bcode\b/i, ["price", "yearly", "trial"]],
    [/\bbadge\b|\bcolou?r\b|\bred\b|\borange\b|\bamber\b|\bgreen\b|\bdot\b|\bicon\b/i, ["status", "alert", "what"]],
    [/\bhelp\b|\bsupport\b|\bcontact\b|\bemail\b|\bperson\b|\bhuman\b|\bsomeone\b/i, ["human", "company"]],
    // 3.51.0: a clock or a time zone, never "Can someone see only the bills?".
    [/\btime ?zones?\b|\bclock\b|\bwhat time\b|\blocal time\b/i, ["timezone", "oncall"]],
    [/\bbluetooth\b|\bwi-?fi sensors?\b|\bzigbee\b|\blora\w*\b/i, ["bluetooth", "sensors"]],
    [/\boffline\b|\bonline\b|\bconnected\b|\breporting\b/i, ["online", "noreadings", "power"]],
    [/\bdata\b|\bprivacy\b|\bgdpr\b|\bstored\b/i, ["privacy", "datawhere", "export"]],
  ];
  const askOf = (t) => t.ask || t.labels[0] || "";
  // Not about fridges, alerts or this service at all (3.50.0): the
  // weather, sport, a joke. Said plainly, with no "the two closest" (there
  // are none) and the page's usual first questions under it.
  const OFF_TOPIC = /\bweather\b|\bforecast for (?:today|tomorrow|the weekend)\b|\bfootball\b|\bsoccer\b|\bbaseball\b|\bbasketball\b|\bcricket\b|\bwho won\b|\bscore (?:of|in) the\b|\b(?:tell|know) (?:me )?(?:a )?jokes?\b|\bpoems?\b|\blimericks?\b|\bsongs?\b|\bcapital of\b|\bpresident\b|\bprime minister\b|\bbitcoin\b|\bcrypto\w*|\bstock (?:price|market)\b|\bshare price\b|\b(?:recommend|good) (?:a )?(?:film|movie|book|show|series)\b|\bfilms?\b|\bmovies?\b|\btranslate\b|\bwhat (?:is|'s) \d+ ?(?:times|plus|minus|divided by|x|\*) ?\d+\b|\bwhat time is it in\b|\bhoroscope\b|\bsourdough\b|\brecipes?\b|\bhow (?:do|to) (?:i )?(?:make|bake|cook) (?:a |an |some )?(?!.*\b(?:fridge|freezer|sensor|alert|log|report|account)\b)\w+|\bbest (?:chef|restaurant|pizza|burger|coffee|cafe|café) in\b|\bwrite (?:me )?(?:an? )?(?:email|letter|essay|story|poem)\b(?!.*\b(?:inspector|insurer|kryozyn)\b)|\bnews\b|\blottery\b|\bdating\b/i;
  function offTopic(t) {
    const text = String(t || "");
    return OFF_TOPIC.test(text) && !/\bfridges?\b|\bfreezers?\b|\bsensors?\b|\balerts?\b|\balarms?\b|\btemp\w*|\bkryozyn\b|\bpilot\b|\binspector\b|\binsur\w*|\bwalk-?ins?\b|\bcoolers?\b/i.test(text)
      && !namesOwn(text);
  }
  // A person, a unit or a place on the account named (3.51.0): "how do I
  // make Ade a viewer" was "outside what I can help with". Such a
  // question is about this account, so it is never called off-topic.
  function namesOwn(text) {
    if (!(ownPage && signedIn())) return false;
    const t = String(text || "");
    const people = knownPeople();
    if ((t.match(/\b[a-z][a-z'’-]+\b/gi) || []).some((w) => people.has(w.replace(/(?:'|’)s$/i, "").toLowerCase()))) return true;
    const dd = own();
    return Boolean(dd) && (namedNow(t) || placesIn(t, dd).length > 0);
  }
  const OUTSIDE = "That's outside what I can help with: I answer questions about your fridges and freezers, the alerts, and this service. Here are some things I can help with.";
  // The note in the chat when nothing fits (core 1.4.3's noKeyReply, read
  // as each question misses): which question, and that the two closest are
  // under it. A second miss says so in other words, so the chat changes:
  // the core puts each miss's note in place of the last, and with the same
  // words every time a second miss looked like no reply at all.
  function missNote() {
    let text = asking ? asking.raw : "";
    if (!text) {
      try { const box = document.querySelector(".pilot-input"); text = box ? String(box.value || "").trim() : ""; } catch (_) { text = ""; }
    }
    if (!text) return "";
    const from = asking || text;
    if (!lastMiss && priorMiss) lastMiss = priorMiss;
    if (!lastMiss || lastMiss.from !== from) {
      const again = lastMiss && sameLabel(lastMiss.text, text) ? lastMiss.again + 1 : (lastMiss ? 1 : 0);
      lastMiss = { text, from, again };
    }
    if (offTopic(text)) return OUTSIDE;
    const quoted = text.replace(/\s+/g, " ").slice(0, 80) + (text.length > 80 ? "…" : "");
    const lead = lastMiss.again === 0 ? "I don't have a built-in answer for"
      : lastMiss.again % 2 ? "That one isn't built in either:" : "Still no built-in answer for";
    // 3.51.0: said only of suggestions that really are close to it; the
    // page's usual first questions are "things I can help with".
    const near = closeCount(text, 2);
    const under = near >= 2 ? "The two closest are first below." : near === 1 ? "The closest is first below." : "Here are some things I can help with.";
    return `${lead} \u201c${quoted}\u201d. ${under} With an AI key, I can answer anything.`;
  }
  const answered = (fn) => (ctx) => {
    // The question has its answer: no item for it any more (typedCatch).
    if (asking) asking.done = true;
    // A miss before this question still counts for the note's words
    // ("That one isn't built in either"), now that a miss is an answer too.
    priorMiss = lastMiss;
    lastMiss = null;
    quietLead();
    let got;
    try { got = fn(ctx); } finally { priorMiss = null; }
    const typed = ctx && typeof ctx.label === "string" ? ctx.label : "";
    // 3.53.0: what this question was about, for a follow-up to it.
    try { remember(asking && sameLabel(asking.raw, typed) ? asking.text : fixTypos(normalise(typed)), lastTopic, typeof got === "string" ? got : ""); } catch (_) { /* never in an answer's way */ }
    // 3.53.0: a number abroad is "Yes: pick ..." on every page, however asked.
    const keepYes = lastTopic === "country" && abroadPhoneAsked(typed) && !/^\s*(?:how|what|where|which|when|why|who)\b/i.test(typed);
    const start = (x) => (keepYes ? x : plainStart(typed, x));
    return got && typeof got.then === "function" ? got.then((x) => inScale(noPitch(start(x)), typed)) : inScale(noPitch(start(got)), typed);
  };
  // Nobody signed in is told to start the free trial or sign up (3.49.0):
  // a paying owner on /pricing or /help was. Every answer passes here.
  function noPitch(text) {
    if (typeof text !== "string" || !signedIn()) return text;
    return text
      .replace(/\s*·\s*\[Start a free trial\]\(\/signup\)/g, "")
      .replace(/\[Start a free trial\]\(\/signup\)\s*·\s*/g, "")
      .replace(/\s*No account yet\? \[Start a free trial\]\(\/signup\)\.?/g, "")
      .replace(/\s*\[Start a free trial\]\(\/signup\)\.?/g, "")
      .replace(/\s*Start with the free \d+-day trial, no card\.?/g, "")
      .replace(/,? or try it free for \d+ days with no card\./g, ".")
      .replace(/\s*Once you've signed up, it's one press\./g, "")
      .replace(/Once you've signed up, (\S)/g, (m, c) => c.toUpperCase())
      .replace(/[ \t]+\n/g, "\n").replace(/\s+$/, "");
  }

  // "Here's what I can tell you without an AI key:" once a conversation
  // (3.39.0), not before every typed answer. The core puts the line in
  // front of each one it matches (MATCH_LEAD); this app cannot change the
  // core, so where its own answers are drawn the line is kept on the first
  // of them in the chat and left off the rest. Each drawing of the chat
  // goes through the answers in order in one go, so the first one in a
  // drawing is the first in the chat.
  let leadDrawing = null;
  const MISS_LEADS = /^(?:I don't have a built-in answer|That one isn't built in either|Still no built-in answer|That's outside what I can help with)/;
  function quietLead() {
    const R = window.PilotRender;
    if (!R || typeof R.render !== "function" || R.kryozynLead) return;
    const lead = (window.PilotPanel && window.PilotPanel.MATCH_LEAD) || "Here's what I can tell you without an AI key:";
    const draw = R.render;
    R.render = function (text, doc, opts) {
      let shown = text;
      if (typeof text === "string" && opts && opts.local && text.startsWith(lead)) {
        if (!leadDrawing) {
          leadDrawing = { seen: false };
          Promise.resolve().then(() => { leadDrawing = null; });
        }
        const rest = text.slice(lead.length).replace(/^\s+/, "");
        // A note that nothing fits (3.42.0) is not something it can tell.
        if (leadDrawing.seen || MISS_LEADS.test(rest)) shown = rest;
        leadDrawing.seen = true;
      }
      return draw.call(this, shown, doc, opts);
    };
    R.kryozynLead = true;
  }

  // An item's answer, routed: pressed (the label itself), its own; typed,
  // the answer the question is surely after (3.37.0), else the best of
  // every built-in answer.
  // Which answer was given last, by its id (3.42.0), or null for a miss
  // note: for the tests' table of phrasings. Reads nothing but the words.
  let lastTopic = null;
  const idOf = (label) => (TOPIC_OF[label] ? TOPIC_OF[label].id : label);
  function routed(label, own) {
    return answered((ctx) => {
      const said0 = ctx && typeof ctx.label === "string" ? ctx.label : "";
      if (!said0 || sameLabel(said0, label)) { lastTopic = idOf(label); return own(ctx); }
      // 3.52.0: a misspelt name or word put right first ("frezer at old
      // mil"), and the answer reads the question that way too.
      const sending = asking && sameLabel(asking.raw, said0);
      const typed = sending ? asking.text : fixTypos(normalise(said0));
      if (typed !== said0) ctx = { ...ctx, label: typed };
      const route = sending ? typedRoute() : null;
      if (route && !keyIdeaMissed(politeStrip(typed), route.topic)) { lastTopic = route.topic.id; return route.topic.answer(ctx); }
      // Sure of it, as a typed question sent from the chat box would be.
      const sure = sureTopic(typed);
      if (sure) { lastTopic = sure.id; return sure.answer(ctx); }
      // A question no item on the page took (3.52.0): the honest note, as
      // before, only now under the question.
      if (label === CATCH) { lastTopic = null; return missNote() || (offTopic(typed) ? OUTSIDE : "I don't have a built-in answer for that."); }
      const mine = TOPIC_OF[label] || null;
      // 3.47.0: the closest answer only where it fits the question; 3.50.0:
      // and carries the idea it turns on.
      const pick = keyed(politeStrip(typed), fitted(politeStrip(typed), bestTopic(politeStrip(typed), mine)));
      if (!pick && mine && mine.id === "status" && NOT_STATUS.test(typed)) {
        lastTopic = null;
        return `${missNote() || "I don't have a built-in answer for that."}`.replace(/ The two closest are first below\./, " Ask **Which fridges need me?** for your fridges now.");
      }
      // Not sure (3.42.0): no phrase fits, and the closest answer shares
      // only one word with the question, or none (the item the core took
      // was "It's fixed now" for "How do I sign in?"). The honest note,
      // with the two closest under it, never a guess.
      const asked = wordsIn(typed);
      const hits = pick ? asked.filter((w) => pick.words.includes(w)).length : 0;
      const phrased = Boolean(pick) && Boolean(phraseFor(typed));
      if (!pick || !(phrased || hits >= 2 || (pick === mine && hits === 1 && asked.length === 1 && !VAGUE_ONE.has(asked[0])))) {
        lastTopic = null;
        return missNote() || (offTopic(typed) ? OUTSIDE : "I don't have a built-in answer for that.");
      }
      lastTopic = pick.id;
      return pick.answer(ctx);
    });
  }

  // ---------------------------------------------------------------- the words each item carries (3.36.0)
  //
  // The core takes a typed question to an item only when two of its words
  // are that item's (one, if it is all that was typed and listed), and no
  // other item has as many; from there routed() picks the closest answer
  // of all. Since 3.36.0 the welcome follows the situation (the pack after
  // a loss, no "How do I connect a sensor?" once a sensor reports, no
  // "Is the food still OK?" once it is answered), so which items are on
  // the page changes, and the words of an answer that has no item of its
  // own here go to one that is: each group of words whole, on the item it
  // fits best, never past the core's 20. The groups are in order of how
  // much they matter; one that finds no room is left out. Hand-placed
  // words (3.32.0 to 3.35.0, CARRY and LEND) could not follow a welcome
  // that changes.
  //
  // An item's own words: its label's, MATCH, and a few more for answers
  // only it gives (who was texted, the pack's address).
  const OWN_WORDS = {
    "Which fridges need me?": ["fridge", "freezer", "unit", "warm", "cold", "ok", "fine", "temperature", "temp", "walk", "hot",
      "reading", "work", "working"],
    "Is the food still OK?": ["food", "safe", "eat", "keep", "kept", "throw", "thrown", "away", "bin", "spoiled", "discard", "stock"],
    "How do I connect a sensor?": ["sensor", "connect", "add", "setup", "set", "install", "new", "work", "monnit", "sensorpush",
      "elitech", "dickson", "sell", "buy"],
    "Who gets the texts?": ["text", "chef", "cook", "staff", "team", "manager", "person", "people", "someone", "add", "mobile",
      "invite", "nobody", "didnt", "delivered"],
    "Make the insurance pack": ["insurer", "claim", "adjuster", "evidence", "address", "packet", "paperwork"],
    "Will a door left open wake us?": ["door", "open", "opened", "opening", "wake", "false", "alarm", "trigger", "set", "minute",
      "short", "delay", "wait"],
    "What does it cost?": ["cost", "price", "much", "pay", "month", "expensive", "subscription", "starter", "growth"],
    "Will it work for my café?": ["cafe", "café", "restaurant", "bakery", "kitchen", "coffee", "shop", "small", "business"],
    "What sensors do I need?": ["sensor", "probe", "device", "thermometer", "brand", "buy", "sell", "compatible", "work"],
    "A log for the inspector": ["log", "inspector", "inspection", "record", "report", "print", "pdf", "haccp", "audit"],
  };
  const ownWords = (label) => OWN_WORDS[label] || MATCH[label] || [];
  // Signing up: "sign" only where no "How do I sign in?" is (the console's
  // sign-in page), as a word two items share matches neither.
  const signWords = () => ["signup", "register"].concat(onConsole && !signedIn() ? [] : ["sign"]);
  // [words, the items that answer it themselves (then the group is not
  // needed), the items it would rather sit on]. The person's own pages,
  // then the public ones.
  const OWN_GROUPS = () => [
    [["sensor", "work", "connect", "add", "new", "monnit", "sensorpush", "sell", "buy"], ["How do I connect a sensor?"]],
    [["food", "safe", "eat", "throw", "thrown", "away", "bin", "kept", "discard"], ["Is the food still OK?"]],
    [["cost", "price", "much", "starter", "growth", "pharmacy", "cancel", "subscription", "refund"], [],
      [DID_LABEL, "What does this alert mean?"]],
    [["insurance", "pack", "claim", "insurer", "address"], ["Make the insurance pack"]],
    [["data", "privacy", "safe"], []],
    [["alert", "alarm", "mean"], ["What does this alert mean?"]],
    [[F.appShort.toLowerCase(), "summary"], [DID_LABEL]],
    [["wifi", "power", "goes", "outage", "down"], ["Wi-Fi or power goes off?"]],
    [["phone", "call", "night"], ["Do you phone us?"]],
    [["canada", "celsius", "work"], [], ["Which fridges need me?"]],
    [["hard", "easy", "set"], [], ["How do I connect a sensor?"]],
    [signWords(), []],
    [["plan", "café", "cafe", "best"], []],
    [["door", "trial"], ["Will a door left open wake us?"]],
  ];
  const VISIT_GROUPS = () => [
    [["monnit", "sensorpush", "elitech", "dickson"], [], ["What sensors do I need?"]],
    // Signed out, "Is my walk-in fridge OK?" says where to sign in.
    [["walk", "fridge", "freezer"], [], ["Will it work for my café?"]],
    // "plan" beside the café pill's own "café": "Which plan for my café?".
    [["plan", "best"], ["Which plan for a café?"], ["Will it work for my café?"]],
    [["chef", "staff", "team", "text"], []],
    [["pharmacy", "cancel", "refund"], [], ["What does it cost?"]],
    [["data", "privacy", "safe"], [], ["Will it work for my café?"]],
    [["insurance", "pack", "claim", "insurer"], []],
    [["food", "eat", "safe"], [], ["Will it work for my café?"]],
    // "Does it work in Canada?" is two words wherever these go.
    [["canada", "celsius", "work"], [], ["Will it work for my café?"]],
    [["hard", "easy", "set"], [], ["Set up step by step"]],
    [signWords(), []],
    [["wifi", "power", "goes", "outage", "down"], ["Wi-Fi or power goes off?", "Power or Wi-Fi goes off?"]],
    [["phone", "call", "night"], ["Do you phone at night?", "Do you phone us?"]],
    [["door"], ["Will a door left open wake us?"]],
    [["trial"], ["What's in the trial?", "Start a free trial"]],
  ];
  const MOST = 20;
  // items: [{label, answers}] (answers: an answer of this app's, which a
  // typed question can be routed from; a link cannot). Returns label ->
  // words.
  function allocate(items) {
    const out = {};
    const stems = {};
    items.forEach(({ label }) => {
      const list = [...new Set(ownWords(label))].slice(0, MOST);
      out[label] = list;
      stems[label] = new Set(list.map(stemWord).concat(wordsIn(label)));
    });
    const here = new Set(items.map((i) => i.label));
    const hosts = items.filter((i) => i.answers);
    (ownPage ? OWN_GROUPS() : VISIT_GROUPS()).forEach(([group, homes, prefer]) => {
      if ((homes || []).some((l) => here.has(l))) return;
      const need = (h) => group.filter((w) => !stems[h.label].has(stemWord(w)));
      const room = (h) => MOST - out[h.label].length;
      const liked = (h) => ((prefer || []).includes(h.label) ? 1 : 0);
      const order = hosts.slice().sort((a, b) => liked(b) - liked(a) || room(b) - room(a));
      const host = order.find((h) => room(h) >= need(h).length)
        || order.slice().sort((a, b) => room(b) - room(a))[0];
      if (!host) return;
      need(host).slice(0, room(host)).forEach((w) => { out[host.label].push(w); stems[host.label].add(stemWord(w)); });
    });
    return out;
  }
  // The words for this page as it is now, worked out once a state.
  let lastPlan = { key: "", words: {} };
  function planWords() {
    const items = pageItems();
    const key = items.map((i) => `${i.label}${i.answers ? "+" : ""}`).join("|");
    if (key !== lastPlan.key) lastPlan = { key, words: allocate(items) };
    return lastPlan.words;
  }
  function matching(label) {
    const route = typedRoute();
    if (route) {
      if (label === route.host) return { match: route.words };
      const rest = (planWords()[label] || ownWords(label)).filter((w) => !route.stems.has(stemWord(w)));
      return rest.length ? { match: rest.slice(0, MOST) } : {};
    }
    const list = planWords()[label] || ownWords(label);
    return list.length ? { match: list.slice(0, MOST) } : {};
  }

  // Each a label and what it does: words for the AI, or a {link} / {answer}
  // that needs no key (core 1.4.0).
  const link = (to) => ({ link: to });
  const answer = (fn) => ({ answer: fn });
  // Signed in, under the welcome's own five (so none says the same thing).
  // Signed in: straight to the log for the last seven days (3.30.0), not
  // an answer that says where it is. On the console it only changes the
  // page's #, so nothing reloads. 3.32.0: "What Kryozyn did for you" in
  // place of "Make a proof report", which needed an AI key.
  const LOG_HERE = `${onConsole ? window.location.pathname + (window.location.search || "") : "/console?view=full"}#inspector-log?open=1`;
  // A page's own address with the #: a bare "#did" is not a link in Pilot's
  // answers. On /today only the # changes, so nothing reloads.
  const DID_HERE = "/today#did";
  // With an alert open: what it means and "It's fixed now" first. With
  // none (3.33.0), neither: those two were offered beside "Nothing needs
  // you right now". The week's summary and the power instead.
  const LIVE_ALERT = [["What does this alert mean?", answer(alertAnswer)],
    ["It's fixed now", answer(fixedAnswer)],
    ["Log for the inspector", link(LOG_HERE)]];
  const LIVE_CALM = [["Log for the inspector", link(LOG_HERE)],
    [DID_LABEL, answer(didAnswer)],
    ["Wi-Fi or power goes off?", answer(POWER)]];
  function alertOpen() {
    const dd = overview();
    return Boolean(dd) && liveAlerts(dd).length > 0;
  }
  // Food thrown away in the last day (3.35.0): since 3.36.0 the pack is
  // the welcome's first pill, so the suggestions are the calm three.
  function LIVE() {
    return alertOpen() ? LIVE_ALERT : LIVE_CALM;
  }
  // Written for the person most of these pages are for: a café or small
  // restaurant with a few fridges and a freezer, reading on a phone.
  const CHIPS = {
    // Under the visitor's welcome buttons, so none of these repeats one.
    "/": [["Will a door left open wake us?", answer(DOOR)],
      ["Wi-Fi or power goes off?", answer(POWER)],
      ["Do you phone at night?", answer(CALLS)]],
    "/pricing": [["Which plan for a café?", answer(PLAN)],
      ["Do you phone us?", answer(CALLS)],
      ["What's in the trial?", answer(TRIAL)]],
    "/help": [["A fridge is warm: what now?", answer(WARM)],
      ["Will a door left open wake us?", answer(DOOR)],
      ["A log for the inspector", answer(LOG)]],
    "/help/sensors": [["Easiest way to set up", "What's the easiest way to set up a sensor, with no coding?"],
      ["Set up step by step", answer(STEPS)],
      ["Power or Wi-Fi goes off?", answer(POWER)]],
    "/for": [["When do you alert?", `At what temperature, and after how long, does ${F.appShort} alert, and can I change it?`],
      ["A log for the inspector", answer(LOG)]],
    "/demo": [["What am I seeing?", answer(() => DEMO_WHAT)],
      ["What happens next?", answer(WARM)],
      ["Start a free trial", link("/signup")]],
    // 3.35.0: the sample pack's page.
    "/sample-insurance-pack": [["What's in the trial?", answer(TRIAL)],
      ["Start a free trial", link("/signup")]],
    "/console-out": [["How do I sign in?", answer(() => SIGN_IN)],
      ["I forgot my password", link("/reset")],
      ["Start a free trial", link("/signup")]],
    "/for/*": [["How would this work for me?", `How would ${F.appShort} work for a business like mine?`],
      ["When do you alert?", `At what temperature, and after how long, does ${F.appShort} alert for this trade, and can I change it?`],
      ["A log for the inspector", answer(LOG)]],
  };

  const TASKS = {
    live: "Show my open alerts and tell me what to check first",
    "/": "Help me work out what my café needs to start watching its fridges: ",
    "/pricing": "Help me pick a plan for my business: ",
    "/help/sensors": "Help me set up this sensor: ",
  };

  // This page's suggestions as they are now.
  function chipList() {
    if (ownPage && signedIn()) return LIVE();
    if (onConsole) return CHIPS["/console-out"];
    if (path.startsWith("/for/")) return CHIPS["/for/*"];
    return CHIPS[path] || [];
  }
  // Every item on the page now, pills and suggestions, for the words each
  // carries (allocate): [{label, answers}].
  function pageItems() {
    const pills = ownPage ? ownList() : VISITOR;
    return pills.map(([, label, fn]) => ({ label, answers: Boolean(fn) }))
      .concat(chipList().map(([label, what]) => ({ label, answers: typeof what !== "string" && Boolean(what.answer), prompt: typeof what === "string" })))
      .filter((i) => !i.prompt);
  }

  // "Your message is waiting in the box. It sends as soon as you add a
  // key." (3.50.0): only for somebody who can add a key. A visitor reads it
  // under every miss as a promise of an answer; the account holder adds the
  // key (keyNoteShort). The class hides that line in the no-key row
  // (theme.css); key settings still say it to anyone who opens them.
  function markVisitor() {
    try {
      const root = document.documentElement;
      if (root && root.classList) root.classList.toggle("pilot-visitor", !signedIn());
    } catch (_) { /* no page to mark */ }
  }
  function chips() {
    markVisitor();
    // After a question nothing answered (3.37.0): the two answers closest
    // to it, as this page's suggestions, so they lead the row under the
    // note. Back to the page's own once anything is answered.
    // (The core may draw before the question's moment is over: the miss
    // of the question being sent counts already.)
    const list = lastMiss && (!asking || lastMiss.from === asking)
      ? closest(lastMiss.text, 2).map((t) => ({ label: askOf(t), answer: answered((ctx) => t.answer({ ...ctx, label: askOf(t) })) }))
      : chipList().map(([label, what]) => {
        if (typeof what === "string") return { label, prompt: what };
        const plain = what.answer ? { answer: routed(label, what.answer) } : what;
        return { label, ...plain, ...matching(label) };
      });
    const all = typedCatch(list);
    return all ? [all].concat(list) : list;
  }
  // Every typed question gets a reply under it (3.52.0). With no key, a
  // question none of the page's items took went to the core's note in
  // place of an answer: the question itself wasn't shown, so the answer
  // before it read as the reply (reviewers quoted "tell me a joke" getting
  // the power answer), and "Your message is waiting in the box" promised
  // what nobody may be able to give. While a question Pilot isn't sure of
  // is being sent, one item more carries its own words as its label (the
  // core takes an item whose label is what was typed), and answers with
  // the best that fits or the honest note, under the question. It exists
  // only for that moment: nothing more is drawn on the page.
  const CATCH = "\u0001typed";
  const labelKey = (t) => String(t || "").toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  function typedCatch(list) {
    if (!asking || asking.done || asking.linkTakes) return null;
    const said = labelKey(asking.raw);
    if (!said) return null;
    const items = (ownPage ? OWN_PILLS() : VISITOR_PILLS()).concat(list.filter((c) => c.answer || c.link).slice(0, 3));
    if (items.some((i) => labelKey(i.label) === said)) return null;
    // Sure of the answer: the item carrying the question's words takes it,
    // unless another (a link with the same words in its label) ties with
    // it; then this item answers it instead. Not sure: only when no item
    // on the page would take it at all.
    const route = typedRoute();
    const taken = coreTakes(asking.raw, items);
    if (route ? taken && taken.label === route.host : taken) return null;
    return { label: asking.raw, answer: routed(CATCH, () => "") };
  }
  // Whether the core would take one of these items for the typed words, by
  // its own rule (core 1.4.3's matchTyped): two of the words are the
  // item's and at least half of what was typed, or every word of its
  // label, or the one word typed is listed; and no other item as close.
  function coreTakes(text, items) {
    const asked = wordsIn(text);
    if (!asked.length || asked.length > 12) return false;
    const scored = items.filter((i) => i && (i.link || i.answer !== undefined) && typeof i.label === "string").map((i) => {
      const mine = new Set(wordsIn(i.label));
      const listed = new Set((i.match || []).map(stemWord));
      const hits = asked.filter((w) => mine.has(w) || listed.has(w)).length;
      const half = hits * 2 >= asked.length;
      const fits = (hits >= 2 && half) || (mine.size > 0 && half && [...mine].every((w) => asked.includes(w))) || (asked.length === 1 && listed.has(asked[0]));
      return { i, n: hits, fits };
    });
    const best = scored.filter((x) => x.fits).sort((a, b) => b.n - a.n)[0];
    if (!best) return null;
    return scored.some((x) => x !== best && x.n >= best.n && x.i.answer !== best.i.answer && labelKey(x.i.label) !== labelKey(best.i.label)) ? null : best.i;
  }

  // The welcome's five. In the console and on /today (the person's own
  // fridges) they are what a café asks about its fridges, answered from the
  // page with no key (core 1.4.0); on the public pages, where Pilot can see
  // nobody's fridges, what a visitor deciding asks: will it work for me,
  // what it costs (the real plan figures, 3.32.0), can I see it, which
  // sensors. Only the key pill and typed questions the answers don't cover
  // need the AI.
  const pill = (icon, label, fn) => ({ icon, label, answer: routed(label, fn) });
  const OWN = [
    ["bars", "Which fridges need me?", needsAnswer],
    ["chat", "Is the food still OK?", foodAnswer],
    ["bolt", "How do I connect a sensor?", CONNECT_HOW],
    ["help", "Who gets the texts?", TEAM],
  ];
  // The welcome follows the situation (3.36.0). After food was thrown away
  // (the day /today leads with it), "Make the insurance pack" comes first.
  // "How do I connect a sensor?" goes once a sensor has reported, and "Is
  // the food still OK?" once there is nothing left to answer: no alert
  // live and no closed one waiting for Food kept or Thrown away. Their
  // places go to two questions a business that is set up still asks.
  // Before the page has loaded (or signed out) it is the four above.
  const PACK_PILL = ["download", "Make the insurance pack", packAnswer];
  const SPARE = [
    ["spark", "Do you phone us?", CALLS],
    ["help", "Will a door left open wake us?", DOOR],
  ];
  function ownList() {
    const dd = signedIn() ? overview() : null;
    if (!dd) return OWN;
    const units = Array.isArray(dd.sensors) ? dd.sensors : [];
    const reported = units.some((u) => u && u.last_temperature_display !== null && u.last_temperature_display !== undefined);
    const live = liveAlerts(dd).some((i) => !i.site_wide);
    const waiting = (dd.incidents || []).some((i) => i && i.state === "resolved" && !i.site_wide
      && i.food_question && i.food_question.ask_on_today);
    const list = [];
    if (lossNow() && !live) list.push(PACK_PILL);
    list.push(OWN[0]);
    if (live || waiting) list.push(OWN[1]);
    if (!reported) list.push(OWN[2]);
    list.push(OWN[3]);
    SPARE.forEach((p) => { if (list.length < 4) list.push(p); });
    return list;
  }
  const VISITOR = [
    ["chat", "Will it work for my café?", cafeAnswer],
    ["bars", "What does it cost?", PRICE],
    ["spark", "See it live", null],
    ["help", "What sensors do I need?", SENSORS],
  ];
  // Built once a situation, so a pill keeps one answer function (the core
  // tells items apart by it).
  const built = new Map();
  function pillsFor(list) {
    return list.map(([icon, label, fn]) => {
      if (!built.has(label)) built.set(label, fn ? pill(icon, label, fn) : { icon, label, link: "/demo" });
      return { ...built.get(label), ...matching(label) };
    }).concat(keyPillShown() ? [{ icon: "key", label: "Add my AI key", action: "settings" }] : []);
  }
  // 3.55.0: "Add my AI key" opened a panel saying "No key yet. Add one to
  // start chatting" to a visitor on the home and pricing pages, where the
  // built-in chat already works and only an account holder can add a
  // key. It is shown on the console and /today, and to anyone signed in.
  // (The panel's words and the key pill under a missed question are the
  // shared core's, pinned unchanged by tests/test_pilot.py.)
  function keyPillShown() { return ownPage || signedIn(); }
  const OWN_PILLS = () => pillsFor(ownList());
  const VISITOR_PILLS = () => pillsFor(VISITOR);

  // ---------------------------------------------------------------- off the page's words on a phone (3.39.0)
  //
  // On a phone the robot tucked into a bottom corner sat over words: the
  // texts-off notice on /today at 375 and 320, the pricing page's opening
  // lines, the console's "Readings logged" tile. The core lets a tucked
  // robot sit over words and hides it only rather than cover something it
  // is asked to avoid. So, at most every so often, the words actually in
  // the robot's corners (and a small picture there, like the logo) are
  // marked, and `yieldTo` (read with `avoid` on
  // every placement) names them: the robot sits in a free corner, or
  // hides, and its handle shows where it covers nothing. Only on a phone:
  // a desktop corner has room. Never more than the four corners are
  // looked at, so a long page costs no more than a short one.
  const CORNER_W = 80;
  const CORNER_H = 130;
  const NARROW_PX = 720;
  let marked = [];
  let markedAt = 0;
  function textInCorners() {
    try {
      const w = window.innerWidth || 0;
      const h = window.innerHeight || 0;
      if (!w || w > NARROW_PX || typeof document.elementsFromPoint !== "function") return [];
      const now = Date.now();
      if (now - markedAt < 120) return marked.length ? ["[data-pilot-text]"] : [];
      markedAt = now;
      marked.forEach((el) => el.removeAttribute("data-pilot-text"));
      marked = [];
      const zones = [[w - CORNER_W, h - CORNER_H, w, h], [0, h - CORNER_H, CORNER_W, h],
        [w - CORNER_W, 0, w, CORNER_H], [0, 0, CORNER_W, CORNER_H]];
      const own = document.querySelector(".pilot-root");
      const seen = new Set();
      zones.forEach(([l, t, r, b]) => {
        for (let y = t + 2; y < b; y += 8) {
          for (let x = l + 2; x < r; x += 8) {
            // The page under the robot, not the robot.
            const el = document.elementsFromPoint(x, y).find((e) => !(own && own.contains(e)));
            if (el && !seen.has(el)) seen.add(el);
          }
        }
      });
      const inZone = (box) => zones.some(([l, t, r, b]) => box.left < r && box.right > l && box.top < b && box.bottom > t);
      seen.forEach((el) => {
        // A small picture (the logo) counts as the words do; a big one,
        // like the page's backdrop, is scenery.
        if (/^(IMG|SVG|PICTURE)$/i.test(el.tagName || "") && typeof el.getBoundingClientRect === "function") {
          const box = el.getBoundingClientRect();
          if (box.width > 0 && box.width <= 160 && box.height <= 160 && inZone(box)) { el.setAttribute("data-pilot-text", ""); marked.push(el); }
          return;
        }
        const range = document.createRange();
        const words = Array.from(el.childNodes || []).some((n) => {
          if (n.nodeType !== 3 || !n.textContent.trim()) return false;
          range.selectNodeContents(n);
          return Array.from(range.getClientRects()).some((box) => box.width > 0 && inZone(box));
        });
        if (words) { el.setAttribute("data-pilot-text", ""); marked.push(el); }
      });
    } catch (_) { marked = []; }
    return marked.length ? ["[data-pilot-text]"] : [];
  }

  // On /today (3.42.0) the alert's cards are kept clear by their words and
  // buttons, not their whole boxes: listed whole, at 320px with an alert
  // open they filled both screen edges from the top of the page down, so
  // neither the robot nor its handle had anywhere to be until a scroll.
  // The words stay listed, so nothing is covered; the handle peeks in at
  // the card's empty edge.
  const TODAY_EDGE = new Set(["#verdict", "#needs-wrap", "#needs", ".need"]);
  const TODAY_WORDS = ["#verdict > *", ".need-what", ".need-when"];

  window.Pilot.mount({
    appName: F.appName,
    name: "Pilot",
    // Core 1.2.0: the welcome is Kryozyn's own (docs/PILOT.md): the
    // console's five on the person's own pages, the visitor's five on the
    // public ones (OWN_PILLS, VISITOR_PILLS above).
    tagline: "Your fridge-alarm helper",
    // Read when the window opens and for each typed question (3.36.0):
    // the welcome of the situation the page is in then.
    get welcomePills() { return ownPage ? OWN_PILLS() : VISITOR_PILLS(); },
    // Under the first answer Pilot gives without a key (core 1.4.0; once
    // per chat since core 1.4.1, and the welcome's pills come back under it).
    // 3.54.0: only for someone signed in: a visitor was offered "Add your
    // AI key ... Key settings" under a built-in answer, which they had no
    // use for.
    get answerMore() { return signedIn() ? "Want more? Add your AI key to ask anything." : false; },
    // Core 1.4.2: the suggestion after the page's own. On the console and
    // /today, this app's own summary of the person's fridges, with no key
    // and nothing sent (summaryAnswer), in place of "Summarise this", which
    // sends the screen to the AI. On the public pages the core's own, shown
    // only once a key is set. Typed questions that fit one of the answers
    // above are answered with no key (MATCH; matchTyped left on), and the
    // handle at the screen's edge while the robot is hidden is left on.
    // Core 1.4.3: anything else typed with no key gets the core's note in
    // the chat ("I need an AI key to answer that one...") with this page's
    // answers and the key pill under it, the words kept in the box
    // (noKeyReply left at its default).
    screenChip: ownPage ? { label: "Sum up my fridges", answer: answered(summaryAnswer) } : undefined,
    // Core 1.4.3's note when nothing fits, in this app's words for each
    // question (3.37.0, missNote above): read as the question misses.
    get noKeyReply() { return missNote(); },
    // Kryozyn has no use for making pictures or videos.
    hideKeySections: ["image", "video"],
    // With every corner busy the robot shrinks into its corner, wholly on
    // the screen, instead of hanging off the edge (it replaced this app's
    // own stylesheet fix of 3.23.0).
    keepInViewport: true,
    // The phone's Menu on the public pages is a <details> drop-down, not a
    // dialog: the robot steps back while it is open.
    modals: [".menu[open] > nav"],
    storagePrefix: "cyberlogix-pilot",
    pack: d.pack || "",
    // Exactly the hosts the security policy lets a browser reach for an
    // OpenAI-compatible API (main.PILOT_COMPATIBLE_HOSTS) and the person's
    // own computer.
    compatibleHosts: (d.hosts || "").split(/\s+/).filter(Boolean),
    privacyUrl: "/legal#privacy",
    // The one line above the box (core 1.3.0 on the welcome; since core
    // 1.4.1 for the whole chat, with "More" opening the full note in place).
    // 3.48.0: in a business tool's words. Nothing here checks an age; the
    // AI companies' own terms ask that whoever holds a key be 18 or over.
    keyNoteShort: "The account holder adds the AI helper key.",
    keyNote: "An AI key is a private code the account holder makes on an AI company's website (OpenAI, Anthropic, Google AI Studio), usually under API keys. That company bills the key for what Pilot uses, and its terms ask that the key holder be 18 or over.",
    audienceNote: "The people using this run businesses with fridges and freezers to keep cold: restaurants, pharmacies, labs and more. Many read on a phone in a busy kitchen, so keep answers short and practical. If a unit is warm right now, say to check it first. Pilot never makes a food safety decision: when asked if food is OK, give what was measured and the rule of thumb with its note that it is not a ruling, and say their own written food safety plan and local code decide.",
    kidView: () => false,
    // Never sit on top of an alert, a banner, the buttons that answer one,
    // the console's tabs or the front page's first-screen facts: the robot
    // moves to a free corner instead, and looks again as the page scrolls
    // (core 1.1.1). On a phone it sat on "Everything" and on "5 alert
    // calls"; on a desktop on "Advanced"; and on the Getting started card.
    // The header bars are no longer listed (3.27.0): core 1.4.0 never tucks
    // the robot into a phone's top corner while a bottom one will do, and
    // weighs a link or button it would cover, so the logo and Sign in stay
    // clear without it (checked in a browser on every page at 320 to 1440).
    // Core 1.4.1 (3.29.0): on a phone, where every corner would cover a
    // link, a button, a box, a pinned bar or something listed here, the
    // robot fades out instead (hideWhenCrowded, left at its default). So the
    // console's search box and tabs (.finder, .f-tab) are off the list: the
    // core hides the robot rather than tuck it over them (at 320px with an
    // open alert it tucked over the search box's end), the same with or
    // without them (checked in a browser at 320 to 1440). The words listed
    // below (temperatures, status labels) stay: the core lets a tucked robot
    // sit over words, and listing them is what makes it hide instead.
    // 3.49.0: the one-line notices card ("Texts are off", Details, x): at
    // 375 and 320px the robot's handle sat on its left edge on load.
    avoid: ["#site-wide-banner", "#stale-banner", "#account-banner", "#delivery-banner", "#notice-line",
      "#offline-banner", "#terms-banner", "#role-banner", "#needs-wrap", ".need-acts",
      "#needs-bar", ".needs-bar-acts",
      ".incident-actions", "#verdict", ".toast", ".hero-cta", ".cta-row", "#facts", ".facts",
      ".kicker", "#add-form button[type=submit]", ".fix-dialog",
      // The Getting started checklist's buttons (Add a sensor, Add me,
      // Send a test). Its words are kept clear by the core's own check of
      // the page's text. Not the whole card (3.26.0): on a phone it spans
      // the screen, and a big area to avoid lets the robot tuck over its
      // edge only (core 1.4.0 docs, "Moving an app to core 1.4.0").
      ".checklist-acts", ".btn-go",
      // Its tick circles too (3.45.0): at 375px the robot sat on the first
      // step's tick. And every "I'm on it" and "It's fixed" by its own
      // button, wherever it is drawn: at 320px the robot sat on one.
      ".checklist .tick", "[data-ack]", "[data-fixed]",
      // The Recent activity panel's title and Clear (3.44.0): the robot
      // sat on "Recent activity" at the bottom of a desktop console.
      ".term-head",
      // A fridge's status label ("Too warm", "No signal", "Fine") on its
      // card, in Problems, on /today and in the demo, and the alert's
      // own heading: the robot must never hide whether a fridge is OK.
      ".sensor-top", ".incident-top", ".thing-word", ".demo-word", ".badge",
      // A fridge's temperature and name on /today and the demo (3.28.0): at
      // 375px the robot waved over "62.5°" on the Simple view's last row,
      // and over the demo Freezer card's edge. And /today's own "Needs you
      // now" card, buttons and all.
      ".thing-temp", ".thing-name", ".demo-unit-temp", ".demo-unit-top", "#needs", ".need",
      // What Kryozyn did for you, opened on /today (3.33.0): at 375px
      // the robot waved over its first lines.
      "#did-lines", "#did-sample-lines", ".did-tabs",
      // The note of what was thrown away, quoted under the month line
      // (3.35.0): at 375px the robot sat on its last words.
      ".answer-note", ".answer-what",
      // /today's "Texts are not switched on" note (3.43.0): at 375px with
      // an alert open the robot sat on its edge.
      "#texts-off",
      // The console's header (3.38.0): at 375px with the alert bar pinned
      // under it and the search box and tabs at the bottom, the free top
      // corner was the header's own, beside °F. Listed, the robot keeps
      // clear of it (it hides rather than sit there). Only the console's:
      // the public pages' and /today's headers stay off the list.
      "#app > .nav"].filter((sel) => !(onToday && TODAY_EDGE.has(sel))).concat(onToday ? TODAY_WORDS : [])
      // The pricing page's headline (3.46.0): at 320px the robot sat a
      // little over "Small café? Starter is $59 a month."
      .concat(path === "/pricing" ? ["main > h1"] : [])
      // 3.47.0: at 375px the robot sat on the demo Freezer card's corner,
      // and on the header of /for (the page's cards below are links, so
      // the top corner was the free one). Listed, it keeps clear of the
      // cards and the header, or hides rather than sit there.
      .concat(path === "/demo" ? [".demo-unit", ".demo-units"] : [])
      // 3.48.0: at 375 and 320 it still sat over a card's border on the
      // demo ("Your fridges and freezers"), on /today (the alert's card)
      // and on the console's tiles. Every card is listed whole now: the
      // robot never sits over one, and where no corner is free it steps
      // aside to its handle at the screen's edge.
      .concat(path === "/demo" ? [".card", ".demo-verdict"] : [])
      .concat(onConsole ? [".tile"] : [])
      // 3.52.0: at 375px the robot sat over the Money tab's "What you pay"
      // header. Listed, it keeps off the header and its note.
      .concat(onConsole ? ["#find-subscription .card-head"] : [])
      .concat(onToday ? [".need", ".verdict", ".month", ".did", ".intro", ".todo"] : [])
      .concat(path === "/for" || path.startsWith("/for/") ? ["header.top"] : []),
    // Not the logo (3.31.0): it is a picture and words, not a link, on most
    // pages, so core 1.4.2's handle may peek in beside it at the screen's
    // left edge. At 320px and 375x667 on /today with an alert that is the
    // only free spot on the first screen (the alert and "Needs you now"
    // cards, both listed, fill both edges below it); listed, the robot was
    // nowhere to be found there until a scroll.
    // The words in the robot's corners on a phone (3.39.0, textInCorners).
    get yieldTo() { return textInCorners(); },
    // /today has no <main>: its column gets the phone's side room as the
    // other pages' <main> does (3.39.0), so the tucked robot's edge and
    // its handle stop short of the words there too.
    // 3.45.0: none on the industry pages (/for and /for/...): with the
    // page's own 16px it made 50px at each edge of a 320px phone. The
    // robot still keeps off their words (avoid, yieldTo).
    gutter: onToday ? ["body > .wrap"] : path === "/for" || path.startsWith("/for/") ? false : ["main"],
    screen,
    chips,
    // Which built-in answer a typed question gets, by its id (3.40.0): for
    // the tests' table of phrasings, and for anybody checking in the
    // browser's console. Reads nothing but the words.
    // Abbreviations and slang made plain (3.53.0), for the tests' table of them.
    normalise: (text) => normalise(text),
    topicFor: (text) => { const t = sureTopic(text) || fitted(text, bestTopic(text, null)); return t ? t.id : null; },
    // Each answer and whether it has a fit (3.47.0), for the test that
    // fails when one has none.
    answerFits: () => TOPICS.map((t) => ({ id: t.id, fit: typeof FITS[t.id] === "function" })),
    // The answer the last typed question really got, by its id, or null
    // when it got the note for a question nothing fits (3.42.0).
    answeredTopic: () => lastTopic,
    // 3.54.0: how a typed question is read, for the tests: the words made
    // plain, the phrase that takes it and the answer it is sure of.
    routeOf: (text) => {
      const plain = fixTypos(normalise(text));
      const phrased = phraseFor(plain);
      const raw = sureRaw(politeStrip(plain));
      const sure = sureTopic(plain);
      return { plain, phrase: phrased ? phrased[1] : null, raw: raw ? raw.id : null, sure: sure ? sure.id : null };
    },
    // The what-if bill's pricing (3.52.0), for tests/test_pilot_calculator.py,
    // which holds it to the server's pricing.quote_monthly.
    priceFor: (estate) => priceFor(estate || {}),
    taskPrompt: () => ((onConsole || onToday) && signedIn() ? TASKS.live : TASKS[path] || "Help me get started on this page."),
    facts: F,
  });
})();
