"""Every link in the public demo goes somewhere real (3.57.0).

The demo in docs/ is public and made to be forwarded. "All the detail"
and "Open the full console" went to /console?view=full, "Forgotten your
password?" to /reset and two sensor-guide links to help.html/sensors:
each an error page on a static copy. build_public_demo.relink_pages now
points every link at a page and anchor the demo has, or shows its words
marked as not in this demo. This crawls every href in docs/*.html, in the
markup and as literal strings in the inlined scripts, and holds each one
to a file and anchor that exist, or an external https address. It also
scans the pages for anything that must never be published.
"""

import os
import re
from pathlib import Path

import pytest

import build_public_demo

ROOT = Path(__file__).resolve().parent.parent
DOCS = ROOT / "docs"
PAGES = sorted(DOCS.glob("*.html"))


def _ids(text):
    return set(re.findall(r'\bid="([^"]+)"', text))


def _hrefs(text):
    """(href, where) for every link: markup attributes, then literal script strings."""
    scripts = re.findall(r"<script\b[^>]*>(.*?)</script>", text, flags=re.S)
    markup = re.sub(r"<script\b[^>]*>.*?</script>", "", text, flags=re.S)
    out = [(h, "markup") for h in re.findall(r'\bhref="([^"]*)"', markup)]
    for js in scripts:
        # A link the script writes with a literal address; one built from a
        # variable (${...}) is not a fixed address and is the script's own.
        out += [(h, "script") for h in re.findall(r'\bhref=\\?"([^"\\$]*)\\?"', js)]
    return out


def test_the_demo_has_its_pages():
    names = {p.name for p in PAGES}
    assert {"index.html", "console.html", "help.html", "sensors.html", "demo.html"} <= names


@pytest.mark.parametrize("page", PAGES, ids=lambda p: p.name)
def test_every_link_in_the_demo_resolves(page):
    text = page.read_text()
    files = {p.name: _ids(p.read_text()) for p in PAGES}
    bad = []
    for href, where in _hrefs(text):
        if href.startswith("https://"):
            continue
        if href.startswith("data:"):
            continue
        # The About card's support address: filled in by the script from the
        # demo's own data, an address at an .example domain or none.
        if href.startswith("mailto:"):
            if href != "mailto:" and not re.fullmatch(r"mailto:[^@\s]+@[a-z0-9.-]+\.example(?:\?.*)?", href):
                bad.append(f"{where}: {href}")
            continue
        path, _, anchor = href.partition("#")
        name = path or page.name
        if name not in files:
            bad.append(f"{where}: {href} (no such file in docs/)")
            continue
        if anchor and anchor not in files[name]:
            bad.append(f"{where}: {href} (no id {anchor!r} in {name})")
    assert not bad, f"{page.name}:\n" + "\n".join(bad)


def _resolves(href, page, files, live_ids):
    """None when a link goes somewhere real, else why not."""
    if href.startswith("https://") or href.startswith("data:"):
        return None
    if href.startswith("mailto:"):
        if href == "mailto:" or re.fullmatch(r"mailto:[^@\s]+@[a-z0-9.-]+\.example(?:\?.*)?", href):
            return None
        return "not an .example address"
    if href.startswith("/") or href.startswith("http:") or href.startswith("javascript:"):
        return "not a file in docs/"
    path, _, anchor = href.partition("#")
    name = path or page
    if name not in files:
        return f"no such file in docs/: {name}"
    ids = live_ids if name == page else files[name]
    if anchor and anchor not in ids:
        return f"no id {anchor!r} in {name}"
    return None


REQUIRED = os.environ.get("KRYOZYN_BROWSER_TESTS") == "required"

try:  # pragma: no cover - depends on the machine
    from playwright.sync_api import sync_playwright
except Exception:  # noqa: BLE001
    sync_playwright = None

# Every collapsible section open, hidden ones too.
_OPEN_ALL = """() => {
  document.querySelectorAll("details").forEach((d) => { d.hidden = false; d.open = true; });
  document.querySelectorAll('[aria-expanded="false"][aria-controls]').forEach((b) => {
    const panel = document.getElementById(b.getAttribute("aria-controls"));
    if (panel) { panel.hidden = false; b.setAttribute("aria-expanded", "true"); }
  });
}"""
_COLLECT = """() => ({
  hrefs: Array.from(document.querySelectorAll("a[href]")).map((a) => a.getAttribute("href")),
  ids: Array.from(document.querySelectorAll("[id]")).map((e) => e.id),
  details: document.querySelectorAll("details").length,
})"""


def _skip(why: str):
    if REQUIRED:
        pytest.fail(why)
    pytest.skip(why)


def _crawl() -> dict:
    """Load each demo page in a real browser, open every section, and return
    every a[href] in the live DOM with the ids the page has once its scripts ran."""
    live = {}
    with sync_playwright() as p:
        try:
            # KRYOZYN_CHROMIUM: a Chromium already on the machine, where
            # Playwright's own build of it is not installed.
            browser = p.chromium.launch(executable_path=os.environ.get("KRYOZYN_CHROMIUM") or None)
        except Exception as err:  # noqa: BLE001 - no browser on this machine
            _skip(f"no Chromium for Playwright: {err}")
        try:
            for path in PAGES:
                page = browser.new_page(viewport={"width": 1280, "height": 900})
                errors = []
                page.on("pageerror", lambda e, errors=errors: errors.append(str(e)))
                # Nothing leaves the machine: the demo answers from its own data.
                page.route(re.compile(r"^https?://"), lambda route: route.abort())
                page.goto(path.resolve().as_uri(), wait_until="load")
                page.wait_for_timeout(1200)
                for _ in range(3):
                    page.evaluate(_OPEN_ALL)
                    page.wait_for_timeout(300)
                got = page.evaluate(_COLLECT)
                got["errors"] = errors
                live[path.name] = got
                page.close()
        finally:
            browser.close()
    return live


def test_every_link_in_the_live_page_resolves_with_every_section_open():
    """3.58.0: in a real browser, every collapsible section open, every a[href]
    in the live DOM, including links a script builds from the demo's data
    ("Print the log for these days" pointed at /console?view=full#inspector-log)."""
    if sync_playwright is None:
        _skip("Playwright is not installed")
    live = _crawl()
    files = {p.name: _ids(p.read_text()) for p in PAGES}
    assert set(live) == set(files)
    bad = []
    for page, got in live.items():
        assert not got["errors"], (page, got["errors"])
        for href in got["hrefs"]:
            why = _resolves(href, page, files, set(got["ids"]) | files[page])
            if why:
                bad.append(f"{page}: {href} ({why})")
    assert not bad, "\n".join(bad)
    # The script-built link is there, and goes to the demo's console.
    assert any(h.startswith("console.html") for h in live["index.html"]["hrefs"])
    assert live["index.html"]["details"] >= 1 and live["help.html"]["details"] >= 1


def test_a_link_built_from_the_demos_data_goes_to_a_demo_file():
    pages = {"index.html": '<script>const DEMO = {"/api/console/did-for-you": {"body": {"log_link": "/console?view=full#inspector-log?from=2026-11-22&to=2026-11-29&open=1", "pay_url": "/nowhere"}}};</script>',
             "console.html": '<section id="find-inspector-log"></section>'}
    out = build_public_demo.relink_pages(pages)["index.html"]
    assert '"log_link": "console.html#find-inspector-log"' in out
    assert '"pay_url": ""' in out and "/console?view=full" not in out
    for page in ("index.html", "console.html"):
        text = (DOCS / page).read_text()
        assert "/console?view=full#inspector-log" not in text, page
    simple = (ROOT / "static" / "simple.js").read_text()
    assert "(not in this demo)" in simple


def test_the_four_dead_links_are_gone():
    index = (DOCS / "index.html").read_text()
    console = (DOCS / "console.html").read_text()
    assert "/console?view=full" not in re.sub(r"<script\b[^>]*>.*?</script>", "", index, flags=re.S)
    assert 'href="console.html">All the detail</a>' in index
    assert 'href="console.html">Open the full console</a>' in index
    assert 'href="/reset"' not in console
    assert "Forgotten your password? <span" in console and "(not in this demo)" in console
    assert "help.html/sensors" not in console
    assert 'href="sensors.html">Every guide, at length</a>' in console


def test_relinking_maps_routes_and_marks_the_rest():
    pages = {"index.html": '<a class="btn" href="/console?view=full#inspector-log?open=1">Log</a>'
                           '<a href="/reset">Forgot</a><a href="/help/sensors#what">Guides</a>'
                           '<script>x = `<a href="/console">Go</a>`;</script>',
             "console.html": '<div id="fleet-card"></div><a href="/console#fleet-card">Fleet</a>',
             "sensors.html": '<h2 id="what">What</h2>'}
    out = build_public_demo.relink_pages(pages)
    assert 'href="console.html">Log</a>' in out["index.html"]
    assert "Forgot <span" in out["index.html"] and 'href="/reset"' not in out["index.html"]
    assert 'href="sensors.html#what">Guides</a>' in out["index.html"]
    assert 'href="console.html">Go</a>' in out["index.html"]
    assert 'href="console.html#fleet-card">Fleet</a>' in out["console.html"]


# ---------------------------------------------------------------- nothing that must not be published

EMAIL = re.compile(r"[A-Za-z0-9._%+-]+@([A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+)")
SECRETS = re.compile(r"\bsk_(?:live|test)_[A-Za-z0-9]{8,}|\bAKIA[0-9A-Z]{16}\b|\bAIza[0-9A-Za-z_-]{30,}|\bghp_[A-Za-z0-9]{20,}|\bxox[abp]-[A-Za-z0-9-]{10,}"
                     r"|-----BEGIN (?:RSA |EC )?PRIVATE KEY-----|\bsk-ant-[A-Za-z0-9-]{10,}|\bsk-[A-Za-z0-9]{32,}")
MODEL_IDS = re.compile(r"\bclaude-(?:\d|opus|sonnet|haiku|instant)[\w.-]*|\bgpt-\d[\w.-]*|\bgemini-\d[\w.-]*|\bgemini-(?:pro|flash|ultra)[\w.-]*", re.I)


@pytest.mark.parametrize("page", PAGES, ids=lambda p: p.name)
def test_the_demo_publishes_no_personal_address_secret_or_model_id(page):
    text = page.read_text()
    emails = {m.group(0) for m in EMAIL.finditer(text)}
    # Only addresses at a reserved .example domain; a font or image file
    # name with an @ (logo@2x.png) is not an address.
    real = sorted(e for e in emails if not e.lower().endswith(".example") and not re.search(r"\.(?:png|jpe?g|svg|webp|woff2?|css|js)$", e, re.I))
    assert not real, real
    assert not SECRETS.search(text), SECRETS.search(text).group(0)
    assert not MODEL_IDS.search(text), MODEL_IDS.search(text).group(0)
