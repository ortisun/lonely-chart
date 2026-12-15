"""Write a BPMN process at the reader's limit of parts, and a document that binds 100 of them.

    python3 large.py <folder>

writes <folder>/diagrams/large.bpmn, 1,000 tasks in rows of 25, each tagged `#task-<n>` in its
documentation, and 999 sequence flows between them: 1,999 parts of the 2,000 a diagram may
have. <folder>/document.lcl.xml binds the first 100 tasks by tag and reveals them in one scene.
"""
import pathlib
import sys

folder = pathlib.Path(sys.argv[1])
(folder / "diagrams").mkdir(parents=True, exist_ok=True)

TASKS = 1000
model, shapes, edges = [], [], []


def at(n):
    return 100 + (n % 25) * 160, 100 + (n // 25) * 140


for n in range(TASKS):
    x, y = at(n)
    model.append(f'    <bpmn:task id="Task_{n}" name="Task {n}"><bpmn:documentation>#task-{n}</bpmn:documentation></bpmn:task>')
    shapes.append(f'      <bpmndi:BPMNShape id="Task_{n}_di" bpmnElement="Task_{n}"><dc:Bounds x="{x}" y="{y}" width="100" height="80" /></bpmndi:BPMNShape>')
for n in range(TASKS - 1):
    (x1, y1), (x2, y2) = at(n), at(n + 1)
    model.append(f'    <bpmn:sequenceFlow id="Flow_{n}" sourceRef="Task_{n}" targetRef="Task_{n + 1}" />')
    edges.append(
        f'      <bpmndi:BPMNEdge id="Flow_{n}_di" bpmnElement="Flow_{n}"><di:waypoint x="{x1 + 100}" y="{y1 + 40}" />'
        f'<di:waypoint x="{x2}" y="{y2 + 40}" /></bpmndi:BPMNEdge>'
    )

newline = "\n"
(folder / "diagrams" / "large.bpmn").write_text(f'''<?xml version="1.0" encoding="UTF-8"?>
<bpmn:definitions xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL" xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI" xmlns:dc="http://www.omg.org/spec/DD/20100524/DC" xmlns:di="http://www.omg.org/spec/DD/20100524/DI" id="Definitions_large">
  <bpmn:process id="Process_large">
{newline.join(model)}
  </bpmn:process>
  <bpmndi:BPMNDiagram id="Diagram_large">
    <bpmndi:BPMNPlane id="Plane_large" bpmnElement="Process_large">
{newline.join(shapes)}
{newline.join(edges)}
    </bpmndi:BPMNPlane>
  </bpmndi:BPMNDiagram>
</bpmn:definitions>
''')

entities = newline.join(f'      <entity id="task-{n}" title="Task {n}"/>' for n in range(100))
appearances = newline.join(f'        <appearance entity="task-{n}" tag="task-{n}"/>' for n in range(100))
(folder / "document.lcl.xml").write_text(f'''<?xml version="1.0" encoding="UTF-8"?>
<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">
  <document id="large" title="A process at the limit of parts" language="en"/>
  <model>
    <entities>
{entities}
    </entities>
  </model>
  <views>
    <bpmn id="process" source="diagrams/large.bpmn">
      <appearances>
{appearances}
      </appearances>
    </bpmn>
  </views>
  <stories>
    <story id="main" audience="anyone">
      <objectives>
        <objective id="see-it"><statement>See the first hundred tasks.</statement></objective>
      </objectives>
      <scenes>
        <scene id="all" view="process" covers="see-it">
          <actions>
            <reveal target="{" ".join(f"task-{n}" for n in range(100))}"/>
          </actions>
        </scene>
      </scenes>
    </story>
  </stories>
</lcl>
''')
