"""Write the BPMN file of the gallery's reference `bpmn`.

    python3 order.py libraries/diagrams/bpmn/diagrams/order.bpmn
"""
import sys

model, shapes, edges = [], [], []

def doc(tags):
    return f"<bpmn:documentation>{tags}</bpmn:documentation>" if tags else ""

def node(kind, eid, name, bounds, tags="", inner="", attrs="", di="", label=None):
    n = f' name="{name}"' if name else ""
    model.append(f'      <bpmn:{kind} id="{eid}"{n}{attrs}>{doc(tags)}{inner}</bpmn:{kind}>')
    x, y, w, h = bounds
    lab = ""
    if label:
        lx, ly, lw, lh = label
        lab = f'\n        <bpmndi:BPMNLabel>\n          <dc:Bounds x="{lx}" y="{ly}" width="{lw}" height="{lh}" />\n        </bpmndi:BPMNLabel>'
    shapes.append(f'      <bpmndi:BPMNShape id="{eid}_di" bpmnElement="{eid}"{di}>\n        <dc:Bounds x="{x}" y="{y}" width="{w}" height="{h}" />{lab}\n      </bpmndi:BPMNShape>')

def flow(eid, source, target, points, name="", label=None, kind="sequenceFlow"):
    n = f' name="{name}"' if name else ""
    if kind == "sequenceFlow":
        model.append(f'      <bpmn:sequenceFlow id="{eid}"{n} sourceRef="{source}" targetRef="{target}" />')
    draw(eid, points, label)

def draw(eid, points, label=None):
    pts = "".join(f'\n        <di:waypoint x="{x}" y="{y}" />' for x, y in points)
    lab = ""
    if label:
        lx, ly, lw, lh = label
        lab = f'\n        <bpmndi:BPMNLabel>\n          <dc:Bounds x="{lx}" y="{ly}" width="{lw}" height="{lh}" />\n        </bpmndi:BPMNLabel>'
    edges.append(f'      <bpmndi:BPMNEdge id="{eid}_di" bpmnElement="{eid}">{pts}{lab}\n      </bpmndi:BPMNEdge>')

# Sales, centered on y = 240.
node("startEvent", "Start_order", "Order received", (222, 222, 36, 36), "#order", "<bpmn:messageEventDefinition id=\"Message_def\" />", label=(202, 265, 76, 14))
node("userTask", "Task_check", "Check the order", (300, 200, 100, 80), "#check",
     '<bpmn:dataInputAssociation id="Input_order"><bpmn:sourceRef>Data_order</bpmn:sourceRef></bpmn:dataInputAssociation>')
node("exclusiveGateway", "Gateway_stock", "In stock?", (455, 215, 50, 50), "#stock", attrs=' default="Flow_no"', di=' isMarkerVisible="true"', label=(456, 191, 48, 14))
node("endEvent", "End_sorry", "Out of stock", (462, 292, 36, 36), "", "<bpmn:messageEventDefinition id=\"Message_sorry\" />", label=(510, 303, 62, 14))
node("parallelGateway", "Gateway_split", "", (555, 215, 50, 50))
node("serviceTask", "Task_charge", "Charge the card", (650, 200, 100, 80), "#payment")
node("parallelGateway", "Gateway_join", "", (805, 215, 50, 50))
node("callActivity", "Call_bill", "Send the invoice", (900, 200, 100, 80), "#billing", attrs=' calledElement="invoicing"')
node("sendTask", "Task_ship", "Ship the parcel", (1050, 200, 100, 80), "#shipping")
node("endEvent", "End_delivered", "Delivered", (1222, 222, 36, 36), "#delivered", label=(1215, 265, 50, 14))
node("textAnnotation", "Note_both", "", (560, 148, 160, 30), "", "<bpmn:text>Both happen at once</bpmn:text>")
# Warehouse, centered on y = 440.
node("manualTask", "Task_pack", "Pack the parcel", (650, 400, 100, 80), "#packing",
     '<bpmn:dataOutputAssociation id="Output_stock"><bpmn:targetRef>Store_stock</bpmn:targetRef></bpmn:dataOutputAssociation>')
node("boundaryEvent", "Timer_day", "1 day", (712, 462, 36, 36), "", "<bpmn:timerEventDefinition id=\"Timer_def\"><bpmn:timeDuration>P1D</bpmn:timeDuration></bpmn:timerEventDefinition>", attrs=' attachedToRef="Task_pack"', label=(716, 505, 28, 14))
node("endEvent", "End_late", "Escalated", (800, 462, 36, 36), "", "<bpmn:escalationEventDefinition id=\"Escalation_def\" />", label=(845, 473, 50, 14))
node("dataStoreReference", "Store_stock", "Stock", (560, 470, 50, 50), label=(570, 525, 30, 14))
node("dataObjectReference", "Data_order", "Order", (332, 380, 36, 50), attrs=' dataObjectRef="DataObject_order"', label=(335, 435, 30, 14))
model.append('      <bpmn:dataObject id="DataObject_order" />')
model.append('      <bpmn:association id="Association_both" sourceRef="Gateway_split" targetRef="Note_both" />')

flow("Flow_start", "Start_order", "Task_check", [(258, 240), (300, 240)])
flow("Flow_checked", "Task_check", "Gateway_stock", [(400, 240), (455, 240)])
flow("Flow_yes", "Gateway_stock", "Gateway_split", [(505, 240), (555, 240)], "yes", (521, 222, 18, 14))
flow("Flow_no", "Gateway_stock", "End_sorry", [(480, 265), (480, 292)], "no", (486, 270, 14, 14))
flow("Flow_to_charge", "Gateway_split", "Task_charge", [(605, 240), (650, 240)])
flow("Flow_to_pack", "Gateway_split", "Task_pack", [(580, 265), (580, 440), (650, 440)])
flow("Flow_charged", "Task_charge", "Gateway_join", [(750, 240), (805, 240)])
flow("Flow_packed", "Task_pack", "Gateway_join", [(750, 430), (830, 430), (830, 265)])
flow("Flow_late", "Timer_day", "End_late", [(748, 480), (800, 480)])
flow("Flow_bill", "Gateway_join", "Call_bill", [(855, 240), (900, 240)])
flow("Flow_ship", "Call_bill", "Task_ship", [(1000, 240), (1050, 240)])
flow("Flow_done", "Task_ship", "End_delivered", [(1150, 240), (1222, 240)])
draw("Input_order", [(350, 380), (350, 280)])
draw("Output_stock", [(650, 470), (610, 488)])
draw("Association_both", [(588, 217), (600, 178)])
draw("Message_order", [(240, 100), (240, 222)], (246, 150, 30, 14))
draw("Message_parcel", [(1100, 200), (1100, 100)], (1106, 150, 40, 14))

lanes = '''        <bpmn:lane id="Lane_sales" name="Sales">
{}
        </bpmn:lane>
        <bpmn:lane id="Lane_warehouse" name="Warehouse">
{}
        </bpmn:lane>'''.format(
    "\n".join(f"          <bpmn:flowNodeRef>{i}</bpmn:flowNodeRef>" for i in ["Start_order", "Task_check", "Gateway_stock", "End_sorry", "Gateway_split", "Task_charge", "Gateway_join", "Call_bill", "Task_ship", "End_delivered"]),
    "\n".join(f"          <bpmn:flowNodeRef>{i}</bpmn:flowNodeRef>" for i in ["Task_pack", "Timer_day", "End_late"]),
)

pools = '''      <bpmndi:BPMNShape id="Participant_customer_di" bpmnElement="Participant_customer" isHorizontal="true">
        <dc:Bounds x="150" y="40" width="1200" height="60" />
      </bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="Participant_shop_di" bpmnElement="Participant_shop" isHorizontal="true">
        <dc:Bounds x="150" y="140" width="1200" height="400" />
      </bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="Lane_sales_di" bpmnElement="Lane_sales" isHorizontal="true">
        <dc:Bounds x="180" y="140" width="1170" height="200" />
      </bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="Lane_warehouse_di" bpmnElement="Lane_warehouse" isHorizontal="true">
        <dc:Bounds x="180" y="340" width="1170" height="200" />
      </bpmndi:BPMNShape>'''

xml = f'''<?xml version="1.0" encoding="UTF-8"?>
<bpmn:definitions xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL" xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI" xmlns:dc="http://www.omg.org/spec/DD/20100524/DC" xmlns:di="http://www.omg.org/spec/DD/20100524/DI" id="Definitions_order" targetNamespace="http://bpmn.io/schema/bpmn">
  <bpmn:collaboration id="Collaboration_order">
    <bpmn:participant id="Participant_customer" name="Customer" />
    <bpmn:participant id="Participant_shop" name="Shop" processRef="Process_order" />
    <bpmn:messageFlow id="Message_order" name="order" sourceRef="Participant_customer" targetRef="Start_order" />
    <bpmn:messageFlow id="Message_parcel" name="parcel" sourceRef="Task_ship" targetRef="Participant_customer" />
  </bpmn:collaboration>
  <bpmn:process id="Process_order" isExecutable="false">
    <bpmn:laneSet id="LaneSet_order">
{lanes}
    </bpmn:laneSet>
{chr(10).join(model)}
  </bpmn:process>
  <bpmndi:BPMNDiagram id="Diagram_order">
    <bpmndi:BPMNPlane id="Plane_order" bpmnElement="Collaboration_order">
{pools}
{chr(10).join(shapes)}
{chr(10).join(edges)}
    </bpmndi:BPMNPlane>
  </bpmndi:BPMNDiagram>
</bpmn:definitions>
'''
open(sys.argv[1], "w").write(xml)
