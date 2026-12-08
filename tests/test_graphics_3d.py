"""The graphics (3.70.0): the glass fridge, the device frames, the console's
light motion.

The front page's hero is a 3D scene (static/kryo-hero.js, hand-written
WebGL, no library) beside the real Today screen on a phone. These hold it
to its rules: a still picture of the scene (the poster) is in the page
from the first paint in the box the canvas takes, and stays for reduced
motion, Save-Data, a small device or no WebGL; the scene is fetched only
after the page has loaded and only when the hero is near the screen; it
comes from this server alone; its script stays far inside the budget; and
no page scrolls sideways at a phone's width. The /for pages and /pricing
show the poster with no 3D at all, and the console moves only with CSS
and SVG, never for reduced motion.

The last few run a real browser (Playwright, headless Chromium) against a
real server, skipped where either is missing unless
KRYOZYN_BROWSER_TESTS=required.
"""

from __future__ import annotations

import gzip
import os
import re
import socket
import subprocess
import sys
import time
from pathlib import Path

import httpx
import pytest
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
STATIC = ROOT / "static"
REQUIRED = os.environ.get("KRYOZYN_BROWSER_TESTS") == "required"

NEW_SCRIPTS = ("kryo-hero.js", "kryo-stage.js", "gx-pages.js", "console-fx.js")
NEW_STYLES = ("gx.css", "console-fx.css")


def _read(name: str) -> str:
    return (STATIC / name).read_text(encoding="utf-8")


def _gz(name: str) -> int:
    return len(gzip.compress((STATIC / name).read_bytes(), 9))


# --- the poster, and the box it holds -------------------------------------------

def test_the_posters_exist_and_are_the_shape_of_the_box():
    for name, width in (("kryo-poster-1000.webp", 1000), ("kryo-poster-560.webp", 560),
                        ("kryo-stage-560.webp", 560), ("kryo-stage-280.webp", 280)):
        picture = Image.open(STATIC / "gx" / name)
        assert picture.format == "WEBP" and picture.width == width, name
        # 560 x 627: the box's own aspect-ratio (gx.css), so no shift when the canvas arrives
        assert abs(picture.height / picture.width - 627 / 560) < 0.01, name
        # transparent around the fridge, so the page's background shows through
        assert picture.mode == "RGBA" and picture.getpixel((2, 2))[3] == 0, name
    assert "aspect-ratio: 560 / 627" in _read("gx.css")


def test_the_landing_page_paints_the_poster_and_loads_the_scene_lazily(api):
    page = api.get("/").text
    stage = page[page.index('<figure class="hero-shot kryo-stage"'):]
    stage = stage[:stage.index("</figure>")]
    # the poster first, in the stage's box, decorative
    poster = re.search(r'<img class="kryo-poster" [^>]*>', stage).group(0)
    assert 'src="/static/gx/kryo-poster-560.webp' in poster and 'alt=""' in poster
    assert 'aria-hidden="true"' in poster
    # the scene is named on the stage, never loaded by a tag of its own
    assert re.search(r'data-module="/static/kryo-hero\.js\?v=[0-9a-f]+"', stage)
    assert "kryo-hero.js" not in re.sub(r'data-module="[^"]*"', "", page)
    assert '<script src="/static/kryo-stage.js?v=' in page
    # the real Today screen on the phone, with words that say what it shows
    assert re.search(r'<img src="/static/hero-today\.webp"[^>]*alt="Example of the Today screen', stage)
    # the headline and the buttons as they were
    assert "A freezer fails at two." in page and 'href="/signup">Start a free trial</a>' in page


def test_the_stage_script_keeps_the_poster_when_it_should():
    boot = _read("kryo-stage.js")
    for condition in ("prefers-reduced-motion: reduce", "saveData", "deviceMemory < 4",
                      "IntersectionObserver"):
        assert condition in boot, condition
    # after the page has loaded and painted, when the hero is near the screen
    assert 'addEventListener("load"' in boot and "requestAnimationFrame" in boot
    assert "import(stage.dataset.module)" in boot
    # no WebGL, or a shader that will not build: the module says so and the picture stays
    hero = _read("kryo-hero.js")
    assert "if (!made.gl) return null;" in hero and "canvas.remove();" in hero
    assert 'classList.add("is-still")' in boot


def test_the_scene_is_decorative_paused_off_screen_and_let_go_of():
    hero = _read("kryo-hero.js")
    assert 'setAttribute("aria-hidden", "true")' in hero
    assert "new IntersectionObserver" in hero and "visibilitychange" in hero
    assert '"pagehide"' in hero and "loseContext" in hero
    # a phone at 1.5, a laptop at 2, a software renderer at 1
    assert "software ? 1 : phoneLike ? 1.5 : 2" in hero
    # the canvas never takes a touch: the page scrolls under a finger
    canvas_rule = re.search(r"(?m)^\.kryo-canvas \{[^}]*\}", _read("gx.css")).group(0)
    assert "pointer-events: none" in canvas_rule
    assert "touchstart" not in hero and "preventDefault" not in hero


# --- self-hosted, inside the budget ------------------------------------------------

def test_nothing_new_comes_from_another_origin():
    for name in NEW_SCRIPTS + NEW_STYLES:
        text = _read(name)
        assert not re.search(r"https?://|//cdn|@import", text), name
        assert not re.search(r"\beval\(|new Function\(", text), name


def test_the_extra_script_on_each_page_is_far_inside_200_kb():
    landing = _gz("kryo-hero.js") + _gz("kryo-stage.js") + _gz("gx-pages.js")
    assert landing < 200_000
    assert landing < 25_000, f"{landing} bytes gzipped: the scene was meant to be small"
    assert _gz("gx-pages.js") < 5_000 and _gz("console-fx.js") < 5_000


def test_the_pictures_are_lazy_where_they_are_below_the_first_screen(api):
    page = api.get("/").text
    for shot in ("shot-console", "shot-pack", "shot-proof"):
        tag = re.search(r'<img src="/static/gx/%s\.webp"[^>]*>' % shot, page).group(0)
        assert 'loading="lazy"' in tag and 'alt="Example of' in tag, shot
        assert (STATIC / "gx" / f"{shot}.webp").stat().st_size < 80_000, shot
    # each device frame is captioned as an example with pretend data
    assert page.count("with pretend data.</figcaption>") >= 3


# --- /for, the trades and /pricing: the poster, no 3D -------------------------------

@pytest.mark.parametrize("path", ["/for", "/for/restaurant", "/for/pharmacy", "/pricing"])
def test_the_for_pages_and_pricing_show_the_poster_and_no_scene(api, path):
    page = api.get(path).text
    assert '<figure class="gx-poster' in page and "/static/gx/kryo-stage-280.webp" in page
    assert "kryo-hero.js" not in page and "kryo-stage.js" not in page
    assert '<script src="/static/gx-pages.js?v=' in page


def test_a_trade_page_shows_the_poster_too(api):
    from trades import TRADES

    page = api.get(f"/for/{sorted(TRADES)[0]}").text
    assert '<figure class="gx-poster gx-side"' in page


def test_pricing_keeps_every_figure(api):
    page = api.get("/pricing").text
    assert "Small caf&eacute;? Starter is" in page or "Small café? Starter is" in page
    assert page.count('class="plan-pick-card') == 3


# --- the console: light, and still for reduced motion -------------------------------

def test_the_console_moves_only_with_css_and_svg_and_never_for_reduced_motion():
    fx = _read("console-fx.js")
    assert "prefers-reduced-motion: reduce" in fx and 'classList.add("fx")' in fx
    assert "webgl" not in fx.lower() and "canvas" not in fx.lower()
    css = re.sub(r"/\*.*?\*/", "", _read("console-fx.css"), flags=re.S)
    # every rule that moves is under html.fx
    for rule in re.findall(r"([^{}]+)\{[^{}]*(?:animation|transition)\s*:", css):
        selectors = [s.strip() for s in rule.split(",") if s.strip()]
        assert all(s.startswith(".fx ") or s.startswith("@") for s in selectors), rule
    for page in ("console.html", "simple.html"):
        assert '<script src="/static/console-fx.js" defer></script>' in _read(page)


def test_a_figure_counts_up_once_not_on_every_poll():
    console = _read("console.js")
    body = console[console.index("function animateFigures"):]
    body = body[:body.index("\n}\n")]
    assert "shownFigures" in body and "before === raw" in body
    # the rings: decorative, the share written into the markup
    assert 'class="tile-ring"' in console and 'aria-hidden="true"' in console.split("function tileRing")[1][:600]


# --- a real browser ------------------------------------------------------------------

try:  # pragma: no cover - depends on the machine
    from playwright.sync_api import sync_playwright
except Exception:  # noqa: BLE001
    sync_playwright = None


def _skip(why: str):
    if REQUIRED:
        pytest.fail(why)
    pytest.skip(why)


@pytest.fixture(scope="module")
def server(tmp_path_factory):
    if sync_playwright is None:
        _skip("Playwright is not installed")
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        port = s.getsockname()[1]
    folder = tmp_path_factory.mktemp("gx-db")
    env = {**os.environ, "CYBERLOGIX_DB_PATH": str(folder / "app.db"),
           "CYBERLOGIX_SWEEP_SECONDS": "0", "CYBERLOGIX_ALARM_WATCH_SECONDS": "0"}
    log = open(folder / "server.log", "w")
    proc = subprocess.Popen([sys.executable, "-m", "uvicorn", "main:app", "--port", str(port),
                             "--log-level", "warning"], cwd=ROOT, env=env, stdout=log,
                            stderr=subprocess.STDOUT)
    base = f"http://127.0.0.1:{port}"
    try:
        for _ in range(160):
            try:
                if httpx.get(base + "/api/health", timeout=1).status_code == 200:
                    break
            except httpx.HTTPError:
                pass
            if proc.poll() is not None:
                pytest.fail("the server stopped: " + (folder / "server.log").read_text()[-2000:])
            time.sleep(0.25)
        else:
            pytest.fail("the server did not start")
        yield base
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=10)
        except subprocess.TimeoutExpired:
            proc.kill()
        log.close()


@pytest.fixture(scope="module")
def browser(server):
    with sync_playwright() as p:
        try:
            b = p.chromium.launch(executable_path=os.environ.get("KRYOZYN_CHROMIUM") or None,
                                  args=["--enable-unsafe-swiftshader"])
        except Exception as err:  # noqa: BLE001 - no browser on this machine
            _skip(f"no Chromium for Playwright: {err}")
        yield b
        b.close()


def test_the_scene_arrives_after_the_load_from_this_server_and_plays_its_moment(server, browser):
    ctx = browser.new_context(viewport={"width": 1440, "height": 900})
    ctx.route("**/static/pilot*/**", lambda r: r.abort())
    page = ctx.new_page()
    seen, errors = [], []
    page.on("request", lambda r: seen.append((r.url, time.monotonic())))
    page.on("pageerror", lambda e: errors.append(str(e)))
    loaded = {}
    page.on("load", lambda: loaded.setdefault("at", time.monotonic()))
    page.goto(server + "/")
    page.wait_for_selector("#kryo-stage.is-live", timeout=20000)
    # the moment: the phone buzzes, "I'm on it" is tapped, the alert is being dealt with
    page.wait_for_selector("#kryo-stage.is-ack", timeout=8000)
    hero = [at for url, at in seen if "/static/kryo-hero.js" in url]
    assert hero and hero[0] >= loaded["at"], "the scene is fetched after the page has loaded"
    # this server, and the type faces the policy already names: nothing new
    from main import _FONT_CSS, _FONT_FILES

    allowed = (server, "data:", _FONT_CSS, _FONT_FILES)
    assert all(url.startswith(allowed) for url, _ in seen), \
        [u for u, _ in seen if not u.startswith(allowed)][:3]
    assert page.evaluate("document.querySelector('.kryo-canvas').getAttribute('aria-hidden')") == "true"
    assert not errors, errors
    ctx.close()


def test_reduced_motion_keeps_the_poster_and_fetches_no_scene(server, browser):
    ctx = browser.new_context(viewport={"width": 1440, "height": 900}, reduced_motion="reduce")
    page = ctx.new_page()
    urls = []
    page.on("request", lambda r: urls.append(r.url))
    page.goto(server + "/", wait_until="networkidle")
    page.wait_for_timeout(800)
    assert not any("kryo-hero.js" in u for u in urls)
    assert page.locator(".kryo-canvas").count() == 0
    assert page.evaluate("document.querySelector('.kryo-poster').complete "
                         "&& document.querySelector('.kryo-poster').naturalWidth > 0")
    assert page.evaluate("getComputedStyle(document.querySelector('.kryo-poster')).opacity") == "1"
    assert not page.evaluate("document.documentElement.classList.contains('gx-motion')")
    ctx.close()


def test_save_data_keeps_the_poster(server, browser):
    ctx = browser.new_context(viewport={"width": 1440, "height": 900})
    ctx.add_init_script("Object.defineProperty(navigator, 'connection', {get: () => ({saveData: true})})")
    page = ctx.new_page()
    page.goto(server + "/", wait_until="networkidle")
    page.wait_for_timeout(800)
    assert page.locator(".kryo-canvas").count() == 0
    assert page.evaluate("document.getElementById('kryo-stage').classList.contains('is-still')")
    ctx.close()


@pytest.mark.parametrize("width", [320, 375])
def test_no_page_scrolls_sideways_on_a_phone(server, browser, width):
    ctx = browser.new_context(viewport={"width": width, "height": 700}, is_mobile=True, has_touch=True)
    page = ctx.new_page()
    for path in ("/", "/for", "/for/restaurant", "/pricing"):
        page.goto(server + path, wait_until="networkidle")
        page.wait_for_timeout(300)
        over = page.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
        assert over <= 0, (path, width, over)
        # the poster never sits over the headline's words
        if path != "/":
            boxes = page.evaluate("""() => {
              const p = document.querySelector('.gx-poster'), h = document.querySelector('h1');
              if (!p || !h) return null;
              const a = p.getBoundingClientRect(), r = document.createRange();
              r.selectNodeContents(h);
              return [a.left, a.right, a.top, a.bottom, [...r.getClientRects()].map((b) => [b.left, b.right, b.top, b.bottom])];
            }""")
            if boxes:
                left, right, top, bottom, lines = boxes
                for l, rgt, t, b in lines:
                    assert rgt <= left + 1 or l >= right - 1 or b <= top + 1 or t >= bottom - 1, (path, width)
    ctx.close()


def test_the_version_is_3_70_0():
    assert (ROOT / "VERSION").read_text().strip() == "3.70.0"
    assert "## 3.70.0 — 2026-12-07" in (ROOT / "CHANGELOG.md").read_text(encoding="utf-8")
