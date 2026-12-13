"""Play each built offline file to the end of its story in Chrome and take a picture of it.

    lonely-chart build --html <folder>        # for each folder given below
    uv run --with playwright==1.58.0 python3 -I play.py <folder> [<folder> ...]

Writes <folder>.png beside each folder, and prints the count of shapes drawn and any error
of the page.
"""

import asyncio
import sys
from pathlib import Path

from playwright.async_api import async_playwright


async def main(folders: list[str]) -> None:
    async with async_playwright() as p:
        browser = await p.chromium.launch(channel="chrome")
        page = await browser.new_page(viewport={"width": 1600, "height": 900})
        errors: list[str] = []
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(str(e)))
        for folder in map(Path, folders):
            await page.goto((folder / "document.html").resolve().as_uri())
            await page.wait_for_timeout(800)
            # Next until the last scene, then wait for its actions to end.
            for _ in range(4):
                await page.get_by_role("button", name="Next", exact=True).click()
                await page.wait_for_timeout(1500)
            await page.wait_for_timeout(2500)
            await page.screenshot(path=f"{folder}.png")
            shapes = await page.evaluate("document.querySelectorAll('svg polyline, svg path, svg rect, svg ellipse').length")
            print(folder.name, "shapes", shapes)
        print("errors", errors)
        await browser.close()


asyncio.run(main(sys.argv[1:]))
