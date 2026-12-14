"""Play the golden presentation "A refund, from the sketch to the process" in Chrome, in its
offline file: a picture at the end of each scene and in the middle of each dive and rise, in
the light theme, then the dark theme with reduced motion, then its hooks opened by hand on a
touch screen 375 pixels wide; the outline of each scene and the errors of the page.

    lonely-chart build --html examples/golden/refund-journey
    uv run --with playwright==1.58.0 python3 -I capture.py <folder> <folder of pictures>
"""

import asyncio
import sys
from pathlib import Path

from playwright.async_api import Page, async_playwright

SCENES = [
    "The journey, in one sketch",
    "Two endings",
    "The page the customer sees",
    "Behind the page",
    "Into the process",
    "Inside the check",
    "The payment back",
    "Back to the sketch",
]
# Moments in the middle of a motion: (scene, time in ms, name).
MOMENTS = [("Into the process", 600, "diving"), ("Inside the check", 1500, "diving-deeper"), ("Back to the sketch", 600, "rising")]

SEEK = """t => {
  const slider = document.querySelector('input[type=range]');
  slider.value = String(t === 'end' ? slider.max : t);
  slider.dispatchEvent(new Event('input', { bubbles: true }));
}"""
OUTLINE = "() => [...document.querySelectorAll('.lc-outline ol li')].map(li => li.textContent.trim())"
STATE = """() => ({ status: document.querySelector('.lc-stage [aria-live]').textContent,
  crumbs: [...document.querySelectorAll('.lc-breadcrumb li')].map(li => li.textContent),
  marks: [...document.querySelectorAll('.lc-mark')].filter(m => !m.closest('[hidden]')).map(m => m.getAttribute('aria-label')) })"""


async def scene(page: Page, title: str, time) -> None:
    await page.get_by_role("button", name=title, exact=True).click()
    await page.wait_for_timeout(150)
    await page.evaluate(SEEK, time)
    await page.wait_for_timeout(250)


async def main(folder: Path, out: Path) -> None:
    errors: list[str] = []
    async with async_playwright() as p:
        browser = await p.chromium.launch(channel="chrome")
        for theme, motion in [("light", "no-preference"), ("dark", "reduce")]:
            context = await browser.new_context(viewport={"width": 1600, "height": 900}, color_scheme=theme, reduced_motion=motion)
            page = await context.new_page()
            page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
            page.on("pageerror", lambda e: errors.append(str(e)))
            await page.goto((folder / "document.html").resolve().as_uri())
            await page.wait_for_timeout(800)
            for number, title in enumerate(SCENES, start=1):
                await scene(page, title, "end")
                await page.screenshot(path=out / f"{theme}-{number}.png")
                if theme == "light":
                    print(number, title, "|", await page.evaluate(OUTLINE), "|", await page.evaluate(STATE))
            if theme == "light":
                for title, time, name in MOMENTS:
                    await scene(page, title, time)
                    await page.screenshot(path=out / f"{theme}-{name}.png")
            await context.close()
        context = await browser.new_context(viewport={"width": 375, "height": 740}, has_touch=True, is_mobile=True, device_scale_factor=2)
        page = await context.new_page()
        page.on("pageerror", lambda e: errors.append(str(e)))
        await page.goto((folder / "document.html").resolve().as_uri())
        await page.wait_for_timeout(800)
        await scene(page, "Two endings", "end")
        # The list of scenes is below the stage on a phone: scroll back up to the stage.
        await page.evaluate("() => { document.querySelector('.lc-main').scrollTop = 0; }")
        await page.wait_for_timeout(200)
        await page.screenshot(path=out / "phone-marks.png")
        print("phone", await page.evaluate(STATE))
        await page.tap('.lc-mark[data-hook="the-page"]')
        await page.wait_for_timeout(1100)
        await page.screenshot(path=out / "phone-page.png")
        print("phone page", await page.evaluate(STATE))
        # A second tap on its mark closes the sheet; the zoom's mark is in sight again.
        await page.tap('.lc-mark[data-hook="the-page"]')
        await page.wait_for_timeout(1100)
        await page.tap('.lc-mark[data-hook="into-the-process"]')
        await page.wait_for_timeout(1500)
        await page.tap('.lc-mark[data-hook="SubProcess_return"]')
        await page.wait_for_timeout(1500)
        print("phone dived", await page.evaluate(STATE))
        await page.screenshot(path=out / "phone-dived.png")
        await browser.close()
    print("errors", errors)


asyncio.run(main(Path(sys.argv[1]), Path(sys.argv[2])))
