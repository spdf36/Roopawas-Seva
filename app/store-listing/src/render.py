"""Renders the Play Store graphics from the HTML files next to this script (needs Playwright + Google Chrome).

    python app/store-listing/src/render.py            # icon + feature graphic
    python app/store-listing/src/render.py shots      # also frames the raw captures in raw/ as screenshots
"""
import json
import sys
from pathlib import Path
from urllib.parse import urlencode

from PIL import Image
from playwright.sync_api import sync_playwright

SRC = Path(__file__).resolve().parent
OUT = SRC.parent


def render(page, html: Path, out: Path, w: int, h: int, mode: str = 'RGB'):
    page.set_viewport_size({'width': w, 'height': h})
    page.goto(html.as_uri())
    page.evaluate('document.fonts.ready')
    page.wait_for_timeout(300)
    page.screenshot(path=str(out), clip={'x': 0, 'y': 0, 'width': w, 'height': h})
    # Play wants a 32-bit PNG for the icon, and 24-bit PNGs (no transparency) for the feature graphic and screenshots.
    Image.open(out).convert(mode).save(out)
    print('wrote', out.relative_to(OUT.parent.parent))


with sync_playwright() as p:
    browser = p.chromium.launch(channel='chrome')
    page = browser.new_page(device_scale_factor=1)
    render(page, SRC / 'icon.html', OUT / 'icon-512.png', 512, 512, 'RGBA')
    render(page, SRC / 'feature-graphic.html', OUT / 'feature-graphic-1024x500.png', 1024, 500)
    if 'shots' in sys.argv:
        shots = json.loads((SRC / 'screenshots.json').read_text(encoding='utf-8'))
        for i, s in enumerate(shots, 1):
            url = (SRC / 'screenshot.html').as_uri() + '?' + urlencode(
                {'img': (SRC / 'raw' / s['raw']).as_uri(), 'hi': s['hi'], 'en': s['en'], 'bg': s['bg']}
            )
            page.set_viewport_size({'width': 1080, 'height': 1920})
            page.goto(url)
            page.evaluate('document.fonts.ready')
            page.wait_for_function('document.querySelector("img").complete')
            page.wait_for_timeout(300)
            out = OUT / 'screenshots' / f'{i}-{Path(s["raw"]).stem}.png'
            page.screenshot(path=str(out), clip={'x': 0, 'y': 0, 'width': 1080, 'height': 1920})
            Image.open(out).convert('RGB').save(out)
            print('wrote', out.relative_to(OUT.parent.parent))
    browser.close()
