"""Seek the built offline file of fixture 134 to each moment of its hooks in Chrome and take
a picture: the callout open, the middle of the dive, the process, a callout in the process,
the middle of the rise, and the sketch after it.

    lonely-chart build --html <folder>
    uv run --with playwright==1.58.0 python3 -I hooks.py <folder>
"""

import asyncio
import sys
from pathlib import Path

from playwright.async_api import async_playwright

# (scene button, time in the scene in ms, name of the picture)
MOMENTS = [
    ("The policy", 900, "callout-growing"),
    ("The policy", 1300, "callout"),
    ("The payment", 700, "dive-start"),
    ("The payment", 1100, "dive"),
    ("The payment", 2700, "process"),
    ("Back to the sketch", 800, "callout-in-process"),
    ("Back to the sketch", 2200, "rise"),
    ("Back to the sketch", 2800, "sketch"),
]

SEEK = """t => {
  const slider = document.querySelector('input[type=range]');
  slider.value = String(t);
  slider.dispatchEvent(new Event('input', { bubbles: true }));
  slider.dispatchEvent(new Event('change', { bubbles: true }));
}"""


async def main(folder: Path) -> None:
    async with async_playwright() as p:
        browser = await p.chromium.launch(channel="chrome")
        page = await browser.new_page(viewport={"width": 1600, "height": 900})
        errors: list[str] = []
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(str(e)))
        await page.goto((folder / "document.html").resolve().as_uri())
        await page.wait_for_timeout(800)
        for scene, time, name in MOMENTS:
            await page.get_by_role("button", name=scene, exact=True).click()
            await page.wait_for_timeout(200)
            await page.evaluate(SEEK, time)
            await page.wait_for_timeout(300)
            await page.screenshot(path=f"{folder}-{name}.png")
        print("errors", errors)
        await browser.close()


asyncio.run(main(Path(sys.argv[1])))
