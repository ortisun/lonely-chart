"""Write a story over an Excalidraw sketch of 1,999 elements: 1,000 tagged rectangles and 999
arrows bound to them.

    python3 large.py <folder>
    lonely-chart validate <folder>
"""

import json
import sys
from pathlib import Path

folder = Path(sys.argv[1])
(folder / "drawings").mkdir(parents=True, exist_ok=True)
elements = []
for i in range(1000):
    x, y = (i % 40) * 150, (i // 40) * 120
    elements.append({"id": f"b{i}", "type": "rectangle", "x": x, "y": y, "width": 120, "height": 60, "link": f"#box-{i}"})
for i in range(999):
    a, b = elements[i], elements[i + 1]
    x0, y0 = a["x"] + 120, a["y"] + 30
    x1, y1 = b["x"], b["y"] + 30
    elements.append({
        "id": f"e{i}", "type": "arrow", "x": x0, "y": y0, "width": abs(x1 - x0), "height": abs(y1 - y0),
        "points": [[0, 0], [x1 - x0, y1 - y0]], "endArrowhead": "arrow",
        "startBinding": {"elementId": f"b{i}"}, "endBinding": {"elementId": f"b{i + 1}"},
    })
(folder / "drawings" / "large.excalidraw").write_text(
    json.dumps({"type": "excalidraw", "version": 2, "elements": elements, "appState": {}, "files": {}}, indent=2)
)
appearances = "".join(f'<appearance id="box-{i}" tag="box-{i}"/>' for i in range(0, 1000, 10))
(folder / "document.lcl.xml").write_text(
    f"""<?xml version="1.0" encoding="UTF-8"?>
<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">
  <document id="large" title="A large sketch" language="en"/>
  <views><excalidraw id="large" source="drawings/large.excalidraw"><appearances>{appearances}</appearances></excalidraw></views>
  <stories><story id="main" audience="tester"><objectives><objective id="see"><statement>See it.</statement></objective></objectives>
  <scenes><scene id="one" view="large" covers="see"><actions><reveal target="box-0"/></actions></scene></scenes></story></stories>
</lcl>
"""
)
