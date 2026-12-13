"""Write a story over a Draw.io page of 1,999 parts: 1,000 tagged boxes and 999 lines.

    python3 large.py <folder>
    lonely-chart validate <folder>
"""

import sys
from pathlib import Path

folder = Path(sys.argv[1])
(folder / "drawings").mkdir(parents=True, exist_ok=True)
cells = []
for i in range(1000):
    x, y = (i % 40) * 150, (i // 40) * 120
    cells.append(
        f'<UserObject label="Box {i}" tags="box-{i}" id="b{i}"><mxCell style="rounded=1;whiteSpace=wrap;html=1;" '
        f'vertex="1" parent="1"><mxGeometry x="{x}" y="{y}" width="120" height="60" as="geometry"/></mxCell></UserObject>'
    )
for i in range(999):
    cells.append(
        f'<mxCell id="e{i}" style="edgeStyle=orthogonalEdgeStyle;html=1;" edge="1" parent="1" source="b{i}" '
        f'target="b{i + 1}"><mxGeometry relative="1" as="geometry"/></mxCell>'
    )
(folder / "drawings" / "large.drawio").write_text(
    '<mxfile><diagram name="Large" id="large"><mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/>'
    + "".join(cells)
    + "</root></mxGraphModel></diagram></mxfile>"
)
appearances = "".join(f'<appearance id="box-{i}" tag="box-{i}"/>' for i in range(0, 1000, 10))
(folder / "document.lcl.xml").write_text(
    f"""<?xml version="1.0" encoding="UTF-8"?>
<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">
  <document id="large" title="A large drawing" language="en"/>
  <views><drawio id="large" source="drawings/large.drawio"><appearances>{appearances}</appearances></drawio></views>
  <stories><story id="main" audience="tester"><objectives><objective id="see"><statement>See it.</statement></objective></objectives>
  <scenes><scene id="one" view="large" covers="see"><actions><reveal target="box-0"/></actions></scene></scenes></story></stories>
</lcl>
"""
)
