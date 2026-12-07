"""The front page's device-framed pictures of the real product (3.70.0):

  static/gx/shot-console.webp   the console, the demo's alert open
  static/gx/shot-pack.webp      the insurance pack of the demo's handled breach
  static/gx/shot-proof.webp     a proof of monitoring report for this month

Taken from a running server signed in to the demo business
(demo_account.py), on a 1120 x 700 screen at 2x, made 1120 wide (2x for
the frames' 560 px), as WebP. Pretend data only; Pilot is left out.

    python demo_account.py --db /tmp/demo.db --password <password>
    CYBERLOGIX_SWEEP_SECONDS=0 CYBERLOGIX_DB_PATH=/tmp/demo.db python main.py
    BASE_URL=http://127.0.0.1:8080 DEMO_PASSWORD=<password> python tools/product_shots.py

The phone's pictures are tools/hero_shot.js's. Making the report adds one
to the demo, nothing else is changed.
"""

from __future__ import annotations

import io
import os
from datetime import date
from pathlib import Path

import httpx
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "static" / "gx"
BASE = os.environ.get("BASE_URL", "http://127.0.0.1:8080").rstrip("/")
EMAIL = os.environ.get("DEMO_EMAIL", "morgan@juniper-vine.example")


def _save(png: bytes, name: str) -> None:
    picture = Image.open(io.BytesIO(png)).convert("RGB")
    picture = picture.resize((1120, round(1120 * picture.height / picture.width)), Image.LANCZOS)
    picture.save(OUT / name, "WEBP", quality=78, method=6)
    print(f"{OUT / name}: {picture.width}x{picture.height}, {(OUT / name).stat().st_size:,} bytes")


def main() -> None:
    login = httpx.post(BASE + "/api/accounts/login", json={
        "email": EMAIL, "password": os.environ.get("DEMO_PASSWORD", "")}, timeout=20)
    login.raise_for_status()
    token = login.json()["token"]
    report = httpx.post(BASE + "/api/proof-reports", json={"month": date.today().strftime("%Y-%m")},
                        headers={"Authorization": "Bearer " + token}, timeout=60)
    report.raise_for_status()
    OUT.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get("KRYOZYN_CHROMIUM") or None)
        context = browser.new_context(viewport={"width": 1120, "height": 700}, device_scale_factor=2,
                                      color_scheme="dark")
        context.add_init_script(f"localStorage.setItem('cyberlogix.session', {token!r})")
        context.route("**/static/pilot*/**", lambda r: r.abort())
        context.route("**/static/pilot-*", lambda r: r.abort())
        page = context.new_page()
        page.goto(BASE + "/console", wait_until="networkidle")
        page.wait_for_timeout(2500)
        _save(page.screenshot(), "shot-console.webp")
        # the pack of the breach that was handled: the last "Insurance pack" button
        page.evaluate("() => { const b = [...document.querySelectorAll('[data-packet]')]; b[b.length - 1].click(); }")
        page.wait_for_timeout(2500)
        _save(page.screenshot(), "shot-pack.webp")
        page.goto(BASE + "/proof-report/" + report.json()["report_id"], wait_until="networkidle")
        page.wait_for_timeout(2000)
        _save(page.screenshot(), "shot-proof.webp")
        browser.close()


if __name__ == "__main__":
    main()
