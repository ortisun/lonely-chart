"""Write a BPMN file at the limit of diagrams: 63 collapsed subprocesses in the first diagram,
each with a diagram of its own of 30 tasks joined by 29 flows, so the reader follows 63
drill-downs; and a document whose view draws it.

    python3 -I large.py <folder>
"""

import sys
from pathlib import Path

SUBPROCESSES = 63
TASKS = 30
NAMESPACES = (
    'xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL" '
    'xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI" '
    'xmlns:dc="http://www.omg.org/spec/DD/20100524/DC" '
    'xmlns:di="http://www.omg.org/spec/DD/20100524/DI"'
)


def shape(element: str, x: int, y: int, extra: str = "") -> str:
    return (
        f'<bpmndi:BPMNShape id="{element}_di" bpmnElement="{element}"{extra}>'
        f'<dc:Bounds x="{x}" y="{y}" width="100" height="80"/></bpmndi:BPMNShape>'
    )


def edge(flow: str, x: int, y: int) -> str:
    return (
        f'<bpmndi:BPMNEdge id="{flow}_di" bpmnElement="{flow}">'
        f'<di:waypoint x="{x}" y="{y}"/><di:waypoint x="{x + 50}" y="{y}"/></bpmndi:BPMNEdge>'
    )


def main(folder: Path) -> None:
    model, top, inside = [], [], []
    for s in range(SUBPROCESSES):
        tasks = "".join(f'<bpmn:task id="T{s}_{t}" name="Step {t} of {s}"/>' for t in range(TASKS))
        flows = "".join(
            f'<bpmn:sequenceFlow id="F{s}_{t}" sourceRef="T{s}_{t}" targetRef="T{s}_{t + 1}"/>'
            for t in range(TASKS - 1)
        )
        model.append(f'<bpmn:subProcess id="S{s}" name="Part {s}">{tasks}{flows}</bpmn:subProcess>')
        top.append(shape(f"S{s}", 150 * (s % 9), 120 * (s // 9), ' isExpanded="false"'))
        shapes = "".join(shape(f"T{s}_{t}", 150 * (t % 6), 120 * (t // 6)) for t in range(TASKS))
        edges = "".join(edge(f"F{s}_{t}", 150 * (t % 6) + 100, 120 * (t // 6) + 40) for t in range(TASKS - 1))
        inside.append(
            f'<bpmndi:BPMNDiagram id="D{s}"><bpmndi:BPMNPlane id="P{s}" bpmnElement="S{s}">'
            f"{shapes}{edges}</bpmndi:BPMNPlane></bpmndi:BPMNDiagram>"
        )
    text = (
        f'<?xml version="1.0" encoding="UTF-8"?>\n<bpmn:definitions {NAMESPACES} id="Large">\n'
        f'<bpmn:process id="Process">{"".join(model)}</bpmn:process>\n'
        f'<bpmndi:BPMNDiagram id="Top"><bpmndi:BPMNPlane id="Top_plane" bpmnElement="Process">'
        f'{"".join(top)}</bpmndi:BPMNPlane></bpmndi:BPMNDiagram>\n'
        + "\n".join(inside)
        + "\n</bpmn:definitions>\n"
    )
    (folder / "diagrams").mkdir(parents=True, exist_ok=True)
    (folder / "diagrams" / "large.bpmn").write_text(text, encoding="utf-8")
    (folder / "document.lcl.xml").write_text(
        """<?xml version="1.0" encoding="UTF-8"?>
<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">
  <document id="large" title="Sixty-three drill-downs" language="en"/>
  <model>
    <entities>
      <entity id="first" title="The first part"/>
    </entities>
  </model>
  <views>
    <bpmn id="process" source="diagrams/large.bpmn">
      <appearances>
        <appearance entity="first" part="S0"/>
      </appearances>
    </bpmn>
  </views>
</lcl>
""",
        encoding="utf-8",
    )


main(Path(sys.argv[1]))
