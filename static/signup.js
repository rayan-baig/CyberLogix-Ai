"use strict";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[c]));

const $ = (id) => document.getElementById(id);
const errorEl = $("error");

function fail(message) {
  errorEl.hidden = false;
  errorEl.textContent = message;
  errorEl.scrollIntoView({ block: "nearest", behavior: "smooth" });
}

async function boot() {
  try {
    const resp = await fetch("/api/signup/sectors");
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const info = await resp.json();

    // A link from a friend carries their code: fill it in, and say the
    // longer trial it brings. The server checks the code either way.
    const ref = new URLSearchParams(location.search).get("ref") || "";
    if (ref) {
      $("referral_code").value = ref.slice(0, 40);
      $("code-box").open = true;
    }
    const days = ref ? info.referral_trial_days : info.trial_days;
    $("sub").textContent =
      `${days} days, up to ${info.max_sensors} sensors, no card.`;
    $("ref-hint").textContent =
      `A friend's or a partner's code makes the trial ${info.referral_trial_days} days.`;
    // The founding member code, only while there is one. Off, nothing is
    // said about it.
    if (info.founder) {
      $("ref-label").textContent =
        "Code from a friend or a partner, or a founding member code";
      $("ref-hint").textContent +=
        ` A founding member code gives ${info.founder.words.replace(/^Founding member: /, "")}.`
        + (info.founder.until_words ? ` ${info.founder.until_words}` : "");
    }
    if (info.starter) {
      $("after-trial").textContent =
        `After the trial, a small café or shop can stay on Starter: `
        + `${info.starter.monthly_label} a month for one location and up to `
        + `${info.starter.max_units} fridges or freezers, texts and the `
        + `site-wide alert included. Bigger estates use the rate card.`;
    }
    if (info.yearly) {
      // Said before anyone pays: the yearly offer, the chain discounts and
      // what cancelling does, all as pricing.py words them.
      $("pay-options").textContent =
        `${info.yearly.headline}. ${info.chain_discounts || ""} `
        + `If you cancel: ${info.yearly.cancellation}`;
    }
    phonePicker(info.phones);
    $("pw-hint").textContent =
      `At least ${info.min_password_length} characters.`;
    $("password").minLength = info.min_password_length;

    const select = $("industry_vertical");
    // The four plain choices most people run, and "Something else" for the
    // rest. Superyachts, hangars, cannabis and country clubs were listed
    // under a restaurant's choice, which read as a product for somebody
    // else; they wait behind "Something else" now, in a second list.
    const common = info.common || [];
    const listed = new Set(common.map((kind) => kind.sector || kind.key));
    for (const kind of common) {
      const option = document.createElement("option");
      // textContent, not innerHTML: an <option> is still a place a tag
      // would be parsed.
      option.value = kind.key;
      option.textContent = kind.name;
      select.appendChild(option);
    }
    // The detail of each choice (3.48.0), under the picker: the names are
    // kept short enough for a 320px phone.
    for (const kind of common) KIND_HINTS[kind.key] = kind.hint || "";
    if (info.other) KIND_HINTS[OTHER] = "Any other kind of business: pick it in the next list.";
    const rest = info.sectors.filter((sector) => !listed.has(sector.key));
    // "Other / not listed", last, for florists, caterers and the like.
    if (info.other) rest.push(info.other);
    const other = $("industry_other");
    if (rest.length) {
      const more = document.createElement("option");
      more.value = OTHER;
      more.textContent = "Something else";
      select.appendChild(more);
      for (const sector of rest) {
        const option = document.createElement("option");
        option.value = sector.key;
        option.textContent = sector.name;
        other.appendChild(option);
      }
    }
    select.addEventListener("change", showOther);
    // Arriving from the demo or a trade page, the kind of business is
    // already known: chosen for them, and still changeable.
    const wanted = new URLSearchParams(location.search).get("sector") || "";
    if (wanted && common.some((kind) => kind.key === wanted)) {
      select.value = wanted;
    } else if (wanted && rest.some((sector) => sector.key === wanted)) {
      select.value = OTHER;
      other.value = wanted;
    }
    showOther();
  } catch (err) {
    $("sub").textContent = "";
    fail(`The sector list could not be loaded (${err.message}). The form `
       + "still works — leave the sector blank and set it later.");
  }
}

const OTHER = "__other";
// Each plain choice's detail, from /api/signup/sectors (3.48.0).
const KIND_HINTS = {};

/* "Something else" opens the second list; anything else folds it. The
   hint under the picker says what the choice covers. */
function showOther() {
  const value = $("industry_vertical").value;
  const open = value === OTHER;
  $("other-field").hidden = !open;
  $("industry_other").required = open;
  $("industry-hint").textContent = KIND_HINTS[value] || "";
}

function stepsHtml(next) {
  return (next.steps || []).map((step, i) => `
    <div class="step">
      <div class="n">STEP ${i + 1}</div>
      <h3>${esc(step.title)}</h3>
      <p>${esc(step.detail)}</p>
      <pre>${esc(step.command)}</pre>
    </div>`).join("");
}

// The console's own storage keys, spelled identically. A test ties these to
// TOKEN_STORAGE and EMAIL_STORAGE in console.html, because a one-letter
// drift here would bring the original bug back without an error anywhere.
const SESSION_KEY = "cyberlogix.session";
const EMAIL_KEY = "cyberlogix.email";
// Where the console looks, once, for the business key it should show.
// sessionStorage, so it dies with the tab; the console deletes it on read.
const NEW_KEY = "cyberlogix.newkey";

function showDone(body) {
  // The response says "You are signed in", and it was not true in the
  // browser: the session came back and was dropped, so "Open the console"
  // landed on the sign-in form. Kept now, the way the console keeps its
  // own. Storage can be refused (a private window, blocked site data); if
  // it is, the console simply asks for the password they just chose, and
  // the email is at least filled in if that part was allowed.
  let kept = false;
  try {
    if (body.token) { localStorage.setItem(SESSION_KEY, body.token); kept = true; }
  } catch (_) {}
  try {
    if (body.user && body.user.email) localStorage.setItem(EMAIL_KEY, body.user.email);
  } catch (_) {}

  // Straight into the console, signed in. This page used to stop here on
  // a panel of four curl commands and an "Open the console" button: a
  // page and a click between signing up and the first thing to do, for
  // instructions a restaurant cannot run. The console shows the business
  // key, once, in the same box it shows every other new key, and its
  // checklist says what to do next. Only when the browser refuses
  // storage -- and so would arrive at a sign-in form, without the key --
  // does the old panel stay, so the key is never lost.
  let handed = false;
  try { sessionStorage.setItem(NEW_KEY, body.api_key); handed = true; } catch (_) {}
  if (kept && handed) {
    location.replace("/console");
    return;
  }

  const next = body.next_steps || {};
  $("panel").classList.add("done");
  $("panel").innerHTML = `
    <h2>${esc(body.tenant.company_name)} is live</h2>
    <p class="sub">${esc(body.message)} ${esc(body.phone_words || "")}</p>

    <div class="keybox">
      <p class="lbl">Your API key — shown once, and never again. Copy it now.</p>
      <code id="apikey">${esc(body.api_key)}</code>
      <button class="go" type="button" id="copy">Copy the key</button>
    </div>

    <p class="sub">${esc(next.summary || "")}</p>
    ${stepsHtml(next)}
    <p class="small">${esc(next.then || "")}</p>
    <button class="go" type="button" id="open-console">Open the console</button>`;

  $("copy").addEventListener("click", async () => {
    const key = $("apikey").textContent;
    try {
      await navigator.clipboard.writeText(key);
      $("copy").textContent = "Copied";
    } catch (err) {
      // Clipboard access is refused in plenty of ordinary situations —
      // an insecure origin, a browser setting. Select it so the key is
      // still one keystroke away rather than telling them it failed.
      const range = document.createRange();
      range.selectNodeContents($("apikey"));
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      $("copy").textContent = "Selected — press Ctrl/Cmd+C";
    }
  });

  $("open-console").addEventListener("click", () => {
    location.href = "/console";
  });
}

/* The country beside the mobile number (3.49.0), starting on the browser's
   own time zone, and the number as it will be texted, said under the box
   while it is typed: "We'll text +44 7700 900123", or why it can't be.
   The server reads it again when the trial starts; this only shows it. */
function phonePicker(phones) {
  const pick = $("phone_country");
  if (!phones || !Array.isArray(phones.countries) || !pick) return;
  pick.innerHTML = phones.countries.map((c) =>
    `<option value="${esc(c.code)}">${esc(c.dial)} ${esc(c.name)}</option>`).join("");
  let zone = "";
  try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (_) { zone = ""; }
  const zones = phones.zones || {};
  const first = zones[zone] || (/^Australia\//.test(zone) ? "AU" : /^(?:America|US)\//.test(zone) ? "US" : "")
    || phones.default || "US";
  pick.value = first;
  let timer = null;
  let asked = 0;
  const check = () => {
    const box = $("contact_phone");
    const hint = $("phone-hint");
    const number = box.value.trim();
    if (!number) { hint.textContent = ""; hint.className = "hint"; return; }
    const mine = ++asked;
    fetch(`/api/signup/phone-check?phone=${encodeURIComponent(number)}&country=${encodeURIComponent(pick.value)}`)
      .then((r) => r.json()).then((out) => {
        if (mine !== asked) return;
        // 3.58.0: a landline is accepted (calls ring it), but never "We'll text": texts won't arrive.
        hint.textContent = out.ok ? (out.landline ? `${out.words} A mobile number gets the texts too.` : `${out.words} After this, Send a test alert in the console checks it arrives.`) : out.error;
        hint.className = `hint ${out.ok && !out.landline ? "is-good" : "is-bad"}`;
      }).catch(() => {});
  };
  const later = () => { clearTimeout(timer); timer = setTimeout(check, 350); };
  $("contact_phone").addEventListener("input", later);
  $("contact_phone").addEventListener("blur", check);
  pick.addEventListener("change", check);
}

// The server's own check of a field, in plain words (3.51.0): "value is
// not a valid email address: The part after the @-sign is a special-use
// or reserved name that cannot be used with email." was shown as it came.
function plainProblem(detail) {
  if (!Array.isArray(detail) || !detail[0]) return "";
  const first = detail[0];
  const field = Array.isArray(first.loc) ? first.loc[first.loc.length - 1] : "";
  if (field === "email") return "Please use a real email address you can get mail at.";
  return first.msg || "";
}

$("form").addEventListener("submit", async (event) => {
  event.preventDefault();
  errorEl.hidden = true;
  $("go").disabled = true;
  $("go").textContent = "Starting…";

  const form = new FormData(event.target);
  const payload = Object.fromEntries(form.entries());
  if (payload.industry_vertical === OTHER) payload.industry_vertical = payload.industry_other || "";
  delete payload.industry_other;
  if (!payload.industry_vertical) delete payload.industry_vertical;
  if (!String(payload.referral_code || "").trim()) delete payload.referral_code;
  // The browser's clock (3.50.0): outside the US it becomes the business's
  // own, and readings start in °C.
  try { payload.time_zone = Intl.DateTimeFormat().resolvedOptions().timeZone || undefined; } catch (_) { /* none */ }

  try {
    const resp = await fetch("/api/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const body = await resp.json();
    if (!resp.ok) {
      const detail = body.detail;
      throw new Error(
        typeof detail === "string"
          ? detail
          : plainProblem(detail) || `Sign-up failed (HTTP ${resp.status}).`
      );
    }
    showDone(body);
  } catch (err) {
    fail(err.message);
    $("go").disabled = false;
    $("go").textContent = "Start my free trial";
  }
});

boot();
