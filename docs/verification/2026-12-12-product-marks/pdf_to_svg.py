"""Write the filled paths of page 1 of a PDF as one SVG in currentColor, with M, L, C and Z only.

Usage: uv run --with pymupdf python pdf_to_svg.py <logo.pdf> <title> <target.svg>
"""
import sys
import pymupdf

source, title, target = sys.argv[1], sys.argv[2], sys.argv[3]
page = pymupdf.open(source)[0]
def n(v):
    text = f"{v:.3f}".rstrip("0").rstrip(".")
    return "0" if text in ("-0", "") else text
def pt(p):
    return f"{n(p.x)} {n(p.y)}"
paths = []
for drawing in page.get_drawings():
    assert drawing["type"] == "f" and not drawing.get("even_odd"), drawing["type"]
    d, current = [], None
    for item in drawing["items"]:
        start = item[1]
        if current is None or abs(start.x - current.x) > 1e-6 or abs(start.y - current.y) > 1e-6:
            if d:
                d.append("Z")
            d.append(f"M{pt(start)}")
        if item[0] == "l":
            d.append(f"L{pt(item[2])}")
            current = item[2]
        elif item[0] == "c":
            d.append(f"C{pt(item[2])} {pt(item[3])} {pt(item[4])}")
            current = item[4]
        else:
            raise SystemExit(f"unexpected item {item[0]}")
    d.append("Z")
    paths.append("".join(d))
r = page.rect
body = "".join(f'<path d="{d}"/>' for d in paths)
with open(target, "w", encoding="utf-8") as out:
    out.write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {n(r.width)} {n(r.height)}" fill="currentColor"><title>{title}</title>{body}</svg>\n')
