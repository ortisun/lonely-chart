"""Seek the built offline file of fixture 137 to each moment of its hooks in Chrome and take
a picture: each image callout of fixture 137.

    lonely-chart build --html <folder>
    uv run --with playwright==1.58.0 python3 -I capture.py <folder> [page.html]
"""

import asyncio
import sys
from pathlib import Path

from playwright.async_api import async_playwright

# (scene button, time in the scene in ms, name of the picture)
MOMENTS = [
    ("The request", 900, "form-growing"),
    ("The request", 1300, "form"),
    ("The check", 1300, "receipt"),
    ("The check", 1700, "receipt-closing"),
    ("The payment", 1500, "ledger"),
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
        await page.goto((folder / (sys.argv[2] if len(sys.argv) > 2 else "document.html")).resolve().as_uri())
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
