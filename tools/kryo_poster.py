"""The still pictures of the front page's glass fridge (3.70.0), rendered
from the real scene (static/kryo-hero.js) in a browser:

  static/gx/kryo-poster-1000.webp, -560.webp
      the canvas alone, idle and green, at its first frame's look: the
      front page shows it until the scene takes over, and keeps it for
      reduced motion, Save-Data, a small device or no WebGL.
  static/gx/kryo-stage-560.webp, -280.webp
      the fridge and the phone together, at the moment the pulse is on its
      way to the phone with the alert open: the poster on /for and
      /pricing, which have no 3D.

    CYBERLOGIX_SWEEP_SECONDS=0 CYBERLOGIX_DB_PATH=/tmp/demo.db python main.py
    BASE_URL=http://127.0.0.1:8080 KRYOZYN_CHROMIUM=/path/to/chrome python tools/kryo_poster.py

The phone's screen is static/hero-today.webp (tools/hero_shot.js), so the
pictures need no sign-in. Transparent where the scene is, so the page's
own background shows through.
"""

from __future__ import annotations

import base64
import io
import os
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "static" / "gx"
BASE = os.environ.get("BASE_URL", "http://127.0.0.1:8080").rstrip("/")


def _save(image: Image.Image, name: str, width: int, quality: int = 74) -> None:
    height = round(width * image.height / image.width)
    image.resize((width, height), Image.LANCZOS).save(OUT / name, "WEBP", quality=quality, alpha_quality=70, method=6)
    print(f"{OUT / name}: {width}x{height}, {(OUT / name).stat().st_size:,} bytes")


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    chrome = os.environ.get("KRYOZYN_CHROMIUM") or None
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=chrome, args=["--enable-unsafe-swiftshader"])
        context = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=2)
        context.route("**/static/pilot*/**", lambda r: r.abort())
        context.route("**/static/pilot-*", lambda r: r.abort())
        page = context.new_page()
        page.goto(BASE + "/", wait_until="networkidle")
        page.wait_for_function("() => document.getElementById('kryo-stage').kryo", timeout=30000)
        page.wait_for_timeout(500)

        # 1. the canvas alone, idle (the moment is long over at 6 s)
        url = page.evaluate("() => document.getElementById('kryo-stage').kryo.snapshot(6, 'image/png', 1120)")
        idle = Image.open(io.BytesIO(base64.b64decode(url.split(",")[1]))).convert("RGBA")
        _save(idle, "kryo-poster-1000.webp", 1000)
        _save(idle, "kryo-poster-560.webp", 560)

        # 2. the fridge and the phone, the alert on its way: the page's own
        # background taken away so the picture keeps its transparency
        page.evaluate("""() => {
          const s = document.getElementById('kryo-stage');
          s.classList.remove('is-ack', 'is-tap', 'is-buzz');
          for (const el of document.querySelectorAll('#circuit, .circuit-veil')) el.remove();
          document.documentElement.style.background = 'transparent';
          document.body.style.background = 'transparent';
          s.kryo.snapshot(1.2, null, 1120);
        }""")
        page.wait_for_timeout(400)
        png = page.locator("#kryo-stage .kryo-box").screenshot(omit_background=True)
        stage = Image.open(io.BytesIO(png)).convert("RGBA")
        _save(stage, "kryo-stage-560.webp", 560)
        _save(stage, "kryo-stage-280.webp", 280)
        browser.close()


if __name__ == "__main__":
    main()
