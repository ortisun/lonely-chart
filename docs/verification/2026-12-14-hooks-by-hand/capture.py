"""Open the hooks of fixture 134 and of fixture 139 by hand in Chrome, in the built offline
file, and take a picture at each moment: the marks of a paused story, a callout opened by a
click, a dive by a click and its breadcrumb, the keyboard alone, the rise by Escape, a button
of the breadcrumb, the dark theme, reduced motion, and a touch screen 375 pixels wide.

    lonely-chart build --html <folder of 134>
    lonely-chart build --html <folder of 139>
    uv run --with playwright==1.58.0 python3 -I capture.py <folder of 134> <folder of 139> <folder of pictures>
"""

import asyncio
import sys
from pathlib import Path

from playwright.async_api import Page, async_playwright

STATUS = "() => document.querySelector('.lc-stage [aria-live]').textContent"
CRUMBS = "() => [...document.querySelectorAll('.lc-breadcrumb li')].map(li => li.textContent)"
MARKS = """() => [...document.querySelectorAll('.lc-mark')].filter(m => !m.hidden && !m.closest('[hidden]'))
  .map(m => { const b = m.getBoundingClientRect(); return [m.getAttribute('aria-label'), Math.round(b.width), Math.round(b.height)]; })"""
IN_THIS_VIEW = "() => [...document.querySelectorAll('.lc-outline button[data-hook]')].map(b => b.textContent)"


async def open_page(browser, folder: Path, errors: list[str], **context) -> Page:
    ctx = await browser.new_context(**context)
    page = await ctx.new_page()
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: errors.append(str(e)))
    await page.goto((folder / "document.html").resolve().as_uri())
    await page.wait_for_timeout(800)
    return page


async def say(page: Page, what: str) -> None:
    print(what, "|", await page.evaluate(STATUS), "|", await page.evaluate(CRUMBS))


async def main(hooks: Path, drills: Path, out: Path) -> None:
    errors: list[str] = []
    async with async_playwright() as p:
        browser = await p.chromium.launch(channel="chrome")
        desktop = {"viewport": {"width": 1600, "height": 900}}

        page = await open_page(browser, hooks, errors, **desktop)
        print("marks", await page.evaluate(MARKS))
        print("in this view", await page.evaluate(IN_THIS_VIEW))
        await page.screenshot(path=out / "marks.png")
        await page.click('.lc-mark[data-hook="check"]')
        await page.wait_for_timeout(1100)
        await say(page, "callout")
        await page.screenshot(path=out / "callout.png")
        await page.click('.lc-mark[data-hook="into-the-process"]')
        await page.wait_for_timeout(500)
        await page.screenshot(path=out / "diving.png")
        await page.wait_for_timeout(1000)
        await say(page, "dive")
        await page.screenshot(path=out / "dived.png")
        await page.click('.lc-mark[data-hook="SubProcess_return"]')
        await page.wait_for_timeout(1500)
        await say(page, "deeper")
        await page.screenshot(path=out / "two-levels.png")
        await page.click('.lc-breadcrumb button[data-level="0"]')
        await page.wait_for_timeout(1500)
        await say(page, "breadcrumb")
        print("cursor ring", await page.evaluate("() => document.querySelector('.lc-mark.lc-cursor')?.dataset.hook ?? null"))

        # The keyboard alone: Tab to the canvas, the arrows to a mark, Enter, Escape.
        page = await open_page(browser, hooks, errors, **desktop)
        await page.focus(".lc-stage svg")
        for key in ["ArrowRight", "ArrowRight"]:
            await page.keyboard.press(key)
        await say(page, "cursor")
        await page.screenshot(path=out / "keyboard-cursor.png")
        await page.keyboard.press("ArrowRight")
        await say(page, "cursor")
        await page.keyboard.press("Enter")
        await page.wait_for_timeout(1500)
        await say(page, "enter")
        await page.screenshot(path=out / "keyboard-dived.png")
        await page.keyboard.press("Escape")
        await page.wait_for_timeout(1500)
        await say(page, "escape")
        await page.keyboard.press("Escape")
        await say(page, "escape again")

        # The story's own dives, in the breadcrumb of fixture 139.
        page = await open_page(browser, drills, errors, **desktop)
        await page.get_by_role("button", name="Inside the check", exact=True).click()
        await page.evaluate("""() => { const s = document.querySelector('input[type=range]'); s.value = s.max; s.dispatchEvent(new Event('input', { bubbles: true })); }""")
        await page.wait_for_timeout(300)
        await say(page, "story dives")
        await page.screenshot(path=out / "story-breadcrumb.png")

        # The dark theme, with reduced motion.
        page = await open_page(browser, hooks, errors, color_scheme="dark", reduced_motion="reduce", **desktop)
        await page.click('.lc-mark[data-hook="check"]')
        await page.wait_for_timeout(400)
        await page.screenshot(path=out / "dark-callout.png")
        await page.click('.lc-mark[data-hook="into-the-process"]')
        await page.wait_for_timeout(400)
        await say(page, "dark dive")
        await page.screenshot(path=out / "dark-dived.png")

        # A touch screen 375 pixels wide: marks of 44 pixels, and a callout as a sheet.
        page = await open_page(browser, hooks, errors, viewport={"width": 375, "height": 740}, has_touch=True, is_mobile=True, device_scale_factor=2)
        print("touch marks", await page.evaluate(MARKS))
        await page.screenshot(path=out / "small-marks.png")
        await page.tap('.lc-mark[data-hook="check"]')
        await page.wait_for_timeout(1100)
        await say(page, "small callout")
        await page.screenshot(path=out / "small-sheet.png")
        await browser.close()
    print("errors", errors)


asyncio.run(main(Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3])))
