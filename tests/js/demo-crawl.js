// Loads each public demo page in a real browser (3.58.0), opens every
// collapsible section, and prints every a[href] in the live DOM with the
// ids the page has once its scripts have run. A link the page's script
// builds from its data ("Print the log for these days") is only there.
// Used by tests/test_public_demo_links.py.
"use strict";
const path = require("node:path");
const fs = require("node:fs");
const { chromium } = require("playwright");

(async () => {
  const docs = process.argv[2];
  const pages = fs.readdirSync(docs).filter((f) => f.endsWith(".html")).sort();
  const browser = await chromium.launch(process.env.KRYOZYN_CHROMIUM ? { executablePath: process.env.KRYOZYN_CHROMIUM } : {});
  const out = {};
  try {
    for (const name of pages) {
      const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
      const errors = [];
      page.on("pageerror", (e) => errors.push(String(e && e.message || e)));
      // Nothing leaves the machine: the demo answers from its own data.
      await page.route(/^https?:\/\//, (route) => route.abort());
      await page.goto("file://" + path.join(docs, name), { waitUntil: "load" });
      await page.waitForTimeout(1200);
      // Every collapsible section open, hidden ones too, then the script's links once more.
      for (let round = 0; round < 3; round += 1) {
        await page.evaluate(() => {
          document.querySelectorAll("details").forEach((d) => { d.hidden = false; d.open = true; });
          document.querySelectorAll('[aria-expanded="false"][aria-controls]').forEach((b) => {
            const panel = document.getElementById(b.getAttribute("aria-controls"));
            if (panel) { panel.hidden = false; b.setAttribute("aria-expanded", "true"); }
          });
        });
        await page.waitForTimeout(300);
      }
      const got = await page.evaluate(() => ({
        hrefs: Array.from(document.querySelectorAll("a[href]")).map((a) => a.getAttribute("href")),
        ids: Array.from(document.querySelectorAll("[id]")).map((e) => e.id),
        details: document.querySelectorAll("details").length,
      }));
      out[name] = { ...got, errors };
      await page.close();
    }
  } finally {
    await browser.close();
  }
  process.stdout.write(JSON.stringify(out));
})().catch((err) => { process.stderr.write(String(err && err.stack || err)); process.exit(2); });
