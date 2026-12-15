"""Seek the built offline file of fixture 139 to each moment of its drill-downs in Chrome and
take a picture: the dive into the subprocess, its diagram, the dive one level deeper, and the
rise back to the process.

    lonely-chart build --html <folder>
    uv run --with playwright==1.58.0 python3 -I capture.py <folder>
"""

import asyncio
import sys
from pathlib import Path

from playwright.async_api import async_playwright

# (scene button, time in the scene in ms, name of the picture)
MOMENTS = [
    ("The request", 500, "process"),
    ("Inside the check", 600, "diving"),
    ("Inside the check", 1200, "check-the-return"),
    ("Inside the check", 1700, "diving-deeper"),
    ("Inside the check", 2200, "compare-the-photos"),
    ("The payment", 1800, "rising"),
    ("The payment", 2900, "back"),
]

SEEK = """t => {
  const slider = document.querySelector('input[type=range]');
  slider.value = String(t);
  slider.dispatchEvent(new Event('input', { bubbles: true }));
  slider.dispatchEvent(new Event('change', { bubbles: true }));
}"""

OUTLINE = """() => [...document.querySelectorAll('li')].map(li => li.textContent.trim())
  .filter(text => text.startsWith('Dives') || text.startsWith('Rises'))"""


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
        print("outline", await page.evaluate(OUTLINE))
        print("errors", errors)
        await browser.close()


asyncio.run(main(Path(sys.argv[1])))
