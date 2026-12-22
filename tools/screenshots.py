"""Screenshots of the homepage at desktop and phone widths into _preview/.

Usage: python3 tools/screenshots.py [light|dark]   (needs Python Playwright and Google Chrome)
"""
import sys, pathlib
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = (ROOT / 'index.html').as_uri()
OUT = ROOT / '_preview'
scheme = sys.argv[1] if len(sys.argv) > 1 else 'light'

def settle(page):
    page.wait_for_load_state('networkidle')
    page.evaluate("document.fonts.ready")
    # load lazy images by scrolling through the page
    h = page.evaluate("document.documentElement.scrollHeight")
    y = 0
    while y < h:
        page.evaluate(f"window.scrollTo(0, {y})"); page.wait_for_timeout(60); y += 700
    page.evaluate("window.scrollTo(0, 0)")
    page.locator('.specimen-dots button').first.click()
    page.mouse.move(2, 2)
    page.evaluate("window.scrollTo({top: 0, behavior: 'instant'})")
    page.wait_for_timeout(900)

with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome')
    suffix = '' if scheme == 'light' else '-dark'
    # desktop
    ctx = b.new_context(viewport={'width': 1440, 'height': 900}, device_scale_factor=1, color_scheme=scheme)
    page = ctx.new_page()
    msgs = []
    page.on('console', lambda m: msgs.append(f'{m.type}: {m.text}'))
    page.on('pageerror', lambda e: msgs.append(f'pageerror: {e}'))
    page.goto(URL); settle(page)
    page.screenshot(path=str(OUT / f'desktop-full{suffix}.png'), full_page=True)
    if scheme == 'light':
        # viewport shots first (element shots of tall elements resize the viewport)
        page.evaluate("document.querySelector('.nb-row[data-round=\"9\"]').scrollIntoView({block: 'center', behavior: 'instant'})")
        page.wait_for_timeout(700)
        page.screenshot(path=str(OUT / 'desktop-step2-scrolled.png'))
        page.evaluate("document.querySelector('#step-3').scrollIntoView({block: 'start', behavior: 'instant'})")
        page.wait_for_timeout(400)
        page.locator('.hc .pt-alien').hover(); page.wait_for_timeout(300)
        page.screenshot(path=str(OUT / 'desktop-step3-hover.png'))
        page.mouse.move(5, 5)
        row = page.locator('.lb-row').nth(6)
        page.evaluate("document.querySelector('.lb-frame').scrollIntoView({block: 'start', behavior: 'instant'})")
        page.wait_for_timeout(300)
        row.hover(); page.wait_for_timeout(300)
        page.screenshot(path=str(OUT / 'desktop-leaderboard-tooltip.png'))
        page.mouse.move(5, 5)
        # element close-ups
        page.add_style_tag(content='.topbar{position:relative !important}')
        for sel, name in [('.hero', 'desktop-hero'), ('#overview', 'desktop-overview'), ('#step-1', 'desktop-step1'),
                          ('#step-2', 'desktop-step2'), ('#step-3', 'desktop-step3'), ('#laboratories', 'desktop-labs'),
                          ('#leaderboard', 'desktop-leaderboard'), ('#findings', 'desktop-findings')]:
            page.locator(sel).first.screenshot(path=str(OUT / f'{name}.png'))
        page.locator('[data-metric="false_claim"]').click(); page.wait_for_timeout(900)
        page.locator('.lb-frame').screenshot(path=str(OUT / 'desktop-leaderboard-falseclaim.png'))
        page.locator('[data-slice="law3"]').click(); page.wait_for_timeout(900)
        page.locator('.lb-frame').screenshot(path=str(OUT / 'desktop-leaderboard-3law.png'))
    print('\n'.join(msgs) or 'no console messages')
    ctx.close()
    # phone
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, color_scheme=scheme, is_mobile=True, has_touch=True)
    page = ctx.new_page()
    page.goto(URL); settle(page)
    page.screenshot(path=str(OUT / f'mobile-full{suffix}.png'), full_page=True)
    if scheme == 'light':
        page.evaluate("document.querySelector('.nb-row[data-round=\"9\"]').scrollIntoView({block: 'center', behavior: 'instant'})")
        page.wait_for_timeout(700)
        page.screenshot(path=str(OUT / 'mobile-step2-scrolled.png'))
        page.add_style_tag(content='.topbar{position:relative !important}')
        page.locator('#leaderboard').screenshot(path=str(OUT / 'mobile-leaderboard.png'))
        for sel, name in [('#step-1', 'mobile-step1'), ('#step-2', 'mobile-step2'), ('#step-3', 'mobile-step3')]:
            page.locator(sel).screenshot(path=str(OUT / f'{name}.png'))
    ctx.close()
    b.close()
