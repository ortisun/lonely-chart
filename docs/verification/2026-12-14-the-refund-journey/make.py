"""Write the drawings and the picture of the golden presentation "A refund, from the sketch to
the process", examples/golden/refund-journey: the Excalidraw sketch of the journey, the
Draw.io drawing of the services, and the refund page as a PNG picture.

Every file is written here, from shapes: none was saved by Excalidraw or Draw.io, and the
picture is drawn by Pillow, not a screenshot of a real shop. The BPMN process is the file of
the language fixture 139, written by hand. Open each file in its tool to change it.

    uv run --with pillow==11.3.0 python3 -I make.py <repository>
"""

import json
import sys
from pathlib import Path
from xml.sax.saxutils import quoteattr

from PIL import Image, ImageDraw, ImageFont

folder = Path(sys.argv[1]) / "examples" / "golden" / "refund-journey"

# The sketch: the journey of a refund, one tag on each part a story names.
INK = "#1e1e1e"
UPDATED = 1765670400000
seed = 1000


def base(id_: str, kind: str, x: float, y: float, width: float, height: float, **extra) -> dict:
    """An element with the keys Excalidraw writes for every element."""
    global seed
    seed += 7919
    element = {
        "id": id_, "type": kind, "x": x, "y": y, "width": width, "height": height, "angle": 0,
        "strokeColor": INK, "backgroundColor": "transparent", "fillStyle": "solid", "strokeWidth": 2,
        "strokeStyle": "solid", "roughness": 1, "opacity": 100, "groupIds": [], "frameId": None,
        "index": f"a{len(elements)}", "roundness": None, "seed": seed, "version": 3, "versionNonce": seed * 3,
        "isDeleted": False, "boundElements": [], "updated": UPDATED, "link": None, "locked": False,
    }
    element.update(extra)
    return element


def label(owner: dict, text: str, size: int = 20) -> dict:
    """A text bound to its container, centered, as Excalidraw writes a label."""
    lines = text.split("\n")
    width = max(len(line) for line in lines) * size * 0.55
    height = len(lines) * size * 1.25
    owner["boundElements"].append({"type": "text", "id": f"{owner['id']}-label"})
    return base(
        f"{owner['id']}-label", "text",
        owner["x"] + (owner["width"] - width) / 2, owner["y"] + (owner["height"] - height) / 2, width, height,
        text=text, fontSize=size, fontFamily=5, textAlign="center", verticalAlign="middle",
        containerId=owner["id"], originalText=text, autoResize=True, lineHeight=1.25,
    )


def box(id_: str, kind: str, x: float, y: float, width: float, height: float, text: str, tags: str, **extra) -> None:
    element = base(id_, kind, x, y, width, height, link=tags, **extra)
    if kind == "rectangle":
        element["roundness"] = {"type": 3}
    elements.append(element)
    elements.append(label(element, text))


def arrow(id_: str, start: str, end: str, points: list[tuple[float, float]], text: str | None = None, tags: str | None = None) -> None:
    x0, y0 = points[0]
    relative = [[x - x0, y - y0] for x, y in points]
    xs = [p[0] for p in relative]
    ys = [p[1] for p in relative]
    element = base(
        id_, "arrow", x0, y0, max(xs) - min(xs), max(ys) - min(ys), link=tags,
        points=relative, startBinding={"elementId": start, "focus": 0, "gap": 4},
        endBinding={"elementId": end, "focus": 0, "gap": 4}, startArrowhead=None, endArrowhead="arrow",
        roundness={"type": 2}, elbowed=False, lastCommittedPoint=None,
    )
    for owner in (start, end):
        next(e for e in elements if e["id"] == owner)["boundElements"].append({"type": "arrow", "id": id_})
    elements.append(element)
    if text:
        middle = points[len(points) // 2] if len(points) > 2 else ((points[0][0] + points[-1][0]) / 2, (points[0][1] + points[-1][1]) / 2)
        element["boundElements"].append({"type": "text", "id": f"{id_}-label"})
        width = len(text) * 16 * 0.55
        elements.append(base(
            f"{id_}-label", "text", middle[0] - width / 2, middle[1] - 10, width, 20,
            text=text, fontSize=16, fontFamily=5, textAlign="center", verticalAlign="middle",
            containerId=id_, originalText=text, autoResize=True, lineHeight=1.25,
        ))


elements: list[dict] = []
title = base("title", "text", 40, 30, 520, 45, text="How a refund moves through the shop", fontSize=36, fontFamily=5,
             textAlign="left", verticalAlign="top", containerId=None, originalText="How a refund moves through the shop",
             autoResize=True, lineHeight=1.25)
elements.append(title)
box("customer", "ellipse", 40, 220, 170, 100, "Customer", "#customer")
box("page", "rectangle", 290, 220, 190, 100, "Refund page", "#page")
box("services", "rectangle", 560, 220, 190, 100, "Shop services", "#services", strokeStyle="dashed")
box("check", "diamond", 830, 195, 210, 150, "Return\nchecked?", "#check")
box("pay", "rectangle", 1120, 220, 190, 100, "Pay back", "#refund")
box("money", "ellipse", 1390, 220, 180, 100, "Money back", "#money")
box("why-not", "rectangle", 840, 430, 190, 100, "Explain\nwhy not", "#refusal")
arrow("fills", "customer", "page", [(214, 270), (286, 270)], tags="#fills")
arrow("sends", "page", "services", [(484, 270), (556, 270)], tags="#sends")
arrow("checks", "services", "check", [(754, 270), (826, 270)], tags="#checks")
arrow("approves", "check", "pay", [(1044, 270), (1116, 270)], "yes", "#approves")
arrow("refuses", "check", "why-not", [(935, 349), (935, 426)], "no", "#refuses")
arrow("pays", "pay", "money", [(1314, 270), (1386, 270)], tags="#pays")
note = base("note", "text", 1120, 360, 420, 50, text="Within 30 days of delivery,\nwith the item back", fontSize=16,
            fontFamily=5, textAlign="left", verticalAlign="top", containerId=None,
            originalText="Within 30 days of delivery,\nwith the item back", autoResize=True, lineHeight=1.25)
elements.append(note)
(folder / "drawings").mkdir(parents=True, exist_ok=True)
(folder / "drawings" / "journey.excalidraw").write_text(
    json.dumps({"type": "excalidraw", "version": 2, "elements": elements,
                "appState": {"gridSize": 20, "gridStep": 5, "gridModeEnabled": False, "viewBackgroundColor": "#ffffff"},
                "files": {}}, indent=2) + "\n"
)

# The services: who handles a refund behind the page, one tag on each the story names.
cells = []


def vertex(id_: str, text: str, style: str, x: int, y: int, width: int, height: int, tags: str | None = None) -> None:
    geometry = f'<mxGeometry x="{x}" y="{y}" width="{width}" height="{height}" as="geometry" />'
    cell = f'<mxCell style={quoteattr(style)} vertex="1" parent="1">{geometry}</mxCell>'
    if tags:
        cells.append(f'<UserObject label={quoteattr(text)} tags={quoteattr(tags)} id="{id_}">{cell}</UserObject>')
    else:
        cells.append(f'<mxCell id="{id_}" value={quoteattr(text)} style={quoteattr(style)} vertex="1" parent="1">{geometry}</mxCell>')


def edge(id_: str, source: str, target: str, text: str = "") -> None:
    style = "edgeStyle=orthogonalEdgeStyle;rounded=0;html=1;endArrow=block;endFill=1;"
    cells.append(
        f'<mxCell id="{id_}" value={quoteattr(text)} style={quoteattr(style)} edge="1" parent="1" source="{source}" target="{target}">'
        '<mxGeometry relative="1" as="geometry" /></mxCell>'
    )


BOX = "rounded=1;whiteSpace=wrap;html=1;"
vertex("storefront", "Storefront", BOX, 40, 140, 160, 70, "storefront")
vertex("returns", "Returns service", BOX, 280, 140, 160, 70, "returns")
vertex("warehouse", "Warehouse", "rounded=1;whiteSpace=wrap;html=1;", 280, 300, 160, 70)
vertex("payments", "Payments service", BOX, 520, 140, 160, 70, "payments")
vertex("ledger", "Ledger", "shape=cylinder3;whiteSpace=wrap;html=1;boundedLbl=1;size=12;", 540, 300, 120, 80, "ledger")
vertex("email", "Email", "rounded=1;whiteSpace=wrap;html=1;dashed=1;", 760, 140, 140, 70)
edge("asks-returns", "storefront", "returns", "request")
edge("asks-warehouse", "returns", "warehouse", "parcel?")
edge("asks-payments", "returns", "payments", "refund")
edge("writes-ledger", "payments", "ledger")
edge("tells", "payments", "email", "receipt")
drawio = (
    '<mxfile>\n  <diagram name="Services" id="services">\n'
    '    <mxGraphModel dx="1000" dy="600" grid="1" gridSize="10" page="1" pageWidth="960" pageHeight="440">\n'
    '      <root>\n        <mxCell id="0" />\n        <mxCell id="1" parent="0" />\n'
    + "".join(f"        {cell}\n" for cell in cells)
    + "      </root>\n    </mxGraphModel>\n  </diagram>\n</mxfile>\n"
)
(folder / "drawings" / "services.drawio").write_text(drawio)

# The refund page: a form drawn from shapes and words, in the colors of a plain shop.
WIDTH, HEIGHT = 960, 600
PAPER, FIELD, LINE, TEXT, MUTED, ACCENT = (255, 255, 255), (249, 250, 251), (209, 213, 219), (17, 24, 39), (75, 85, 99), (37, 99, 235)
picture = Image.new("RGB", (WIDTH, HEIGHT), PAPER)
draw = ImageDraw.Draw(picture)
font = lambda size: ImageFont.load_default(size=size)  # noqa: E731
draw.rectangle((0, 0, WIDTH, 64), fill=(243, 244, 246))
draw.text((32, 18), "Your orders", font=font(24), fill=TEXT)
draw.text((32, 92), "Return an item", font=font(36), fill=TEXT)
draw.text((32, 142), "Order 1042, delivered 12 days ago: a blue wool scarf", font=font(20), fill=MUTED)
for top, name, value in [(190, "Why are you returning it?", "It does not look as in the photos"), (290, "How should we pay you back?", "To the card you paid with")]:
    draw.text((32, top), name, font=font(20), fill=TEXT)
    draw.rounded_rectangle((32, top + 32, WIDTH - 32, top + 80), radius=8, fill=FIELD, outline=LINE, width=2)
    draw.text((48, top + 44), value, font=font(20), fill=TEXT)
draw.text((32, 392), "Send the item back within 30 days of delivery. We pay once it arrives.", font=font(18), fill=MUTED)
draw.rounded_rectangle((32, 440, 292, 496), radius=10, fill=ACCENT)
draw.text((60, 454), "Ask for a refund", font=font(22), fill=PAPER)
(folder / "screens").mkdir(exist_ok=True)
picture.save(folder / "screens" / "refund-page.png", optimize=True)
print("wrote", folder)
