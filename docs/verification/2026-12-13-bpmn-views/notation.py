"""Write the BPMN file of fixture 131: every marker of the notation, in a grid.

    python3 notation.py tests/fixtures/valid/131-bpmn-notation-and-dropped-parts/diagrams/notation.bpmn
"""
import sys

model, shapes, edges = [], [], []

def shape(element_id, bounds, extra="", label=None):
    x, y, w, h = bounds
    lab = ""
    if label:
        lx, ly, lw, lh = label
        lab = f'\n        <bpmndi:BPMNLabel><dc:Bounds x="{lx}" y="{ly}" width="{lw}" height="{lh}" /></bpmndi:BPMNLabel>'
    shapes.append(f'      <bpmndi:BPMNShape id="{element_id}_di" bpmnElement="{element_id}"{extra}>\n        <dc:Bounds x="{x}" y="{y}" width="{w}" height="{h}" />{lab}\n      </bpmndi:BPMNShape>')

def edge(element_id, points):
    pts = "".join(f'\n        <di:waypoint x="{x}" y="{y}" />' for x, y in points)
    edges.append(f'      <bpmndi:BPMNEdge id="{element_id}_di" bpmnElement="{element_id}">{pts}\n      </bpmndi:BPMNEdge>')

# Row 1: events, 36 wide, every 80.
events = [
    ("Start_plain", "startEvent", "", "Start"),
    ("Start_timer", "startEvent", "<timerEventDefinition />", "Every day"),
    ("Catch_message", "intermediateCatchEvent", "<messageEventDefinition />", "Message"),
    ("Throw_signal", "intermediateThrowEvent", "<signalEventDefinition />", "Signal"),
    ("Catch_conditional", "intermediateCatchEvent", "<conditionalEventDefinition><condition>${late}</condition></conditionalEventDefinition>", "Late"),
    ("Throw_link", "intermediateThrowEvent", "<linkEventDefinition name=\"A\" />", "Go to A"),
    ("Catch_link", "intermediateCatchEvent", "<linkEventDefinition name=\"A\" />", "From A"),
    ("Catch_multiple", "intermediateCatchEvent", "<messageEventDefinition /><timerEventDefinition />", "Either"),
    ("Catch_parallel", "intermediateCatchEvent", "<messageEventDefinition /><signalEventDefinition />", "Both"),
    ("Catch_escalation", "intermediateCatchEvent", "<escalationEventDefinition />", "Escalated"),
    ("End_error", "endEvent", "<errorEventDefinition />", "Failed"),
    ("End_terminate", "endEvent", "<terminateEventDefinition />", "Stop all"),
    ("End_escalation", "endEvent", "<escalationEventDefinition />", "Escalate"),
    ("End_compensate", "endEvent", "<compensateEventDefinition />", "Undo"),
    ("End_message", "endEvent", "<messageEventDefinition />", "Reply"),
]
for i, (eid, kind, defs, name) in enumerate(events):
    attrs = ' parallelMultiple="true"' if eid == "Catch_parallel" else ""
    model.append(f'    <{kind} id="{eid}" name="{name}"{attrs}>{defs}</{kind}>')
    shape(eid, (40 + i * 80, 40, 36, 36))

# Row 2: gateways.
gateways = [("Gateway_xor", "exclusiveGateway", ""), ("Gateway_and", "parallelGateway", ""),
            ("Gateway_or", "inclusiveGateway", ""), ("Gateway_event", "eventBasedGateway", ""),
            ("Gateway_complex", "complexGateway", ""), ("Gateway_hidden", "exclusiveGateway", "")]
for i, (gid, kind, _) in enumerate(gateways):
    model.append(f'    <{kind} id="{gid}" name="{kind[:-7]}" />')
    shape(gid, (40 + i * 100, 140, 50, 50), ' isMarkerVisible="true"' if gid == "Gateway_xor" else "")

# Row 3: tasks, 100 by 80.
tasks = [
    ("Task_loop", "task", "<standardLoopCharacteristics />", "Try again", ""),
    ("Task_manual", "manualTask", "", "Pack by hand", ""),
    ("Task_rule", "businessRuleTask", "", "Score the risk", ""),
    ("Task_script", "scriptTask", "<script>refund()</script>", "Compute it", ' scriptFormat="javascript"'),
    ("Task_receive", "receiveTask", "", "Wait for the parcel", ""),
    ("Task_send", "sendTask", "", "Send the label", ""),
    ("Task_sequential", "task", '<multiInstanceLoopCharacteristics isSequential="true" />', "Each item in turn", ""),
    ("Task_parallel", "task", "<multiInstanceLoopCharacteristics />", "Each item at once", ""),
    ("Task_undo", "task", "", "Cancel the label", ' isForCompensation="true"'),
    ("Call_billing", "callActivity", "", "Billing", ' calledElement="billing"'),
]
for i, (tid, kind, inner, name, attrs) in enumerate(tasks):
    model.append(f'    <{kind} id="{tid}" name="{name}"{attrs}>{inner}</{kind}>')
    shape(tid, (40 + i * 130, 240, 100, 80))

# Row 4: a transaction with a task and a cancel end, an event subprocess with a start that does
# not interrupt, an ad hoc subprocess drawn collapsed, a group, data and an annotation.
model.append('''    <transaction id="Transaction_pay" name="Pay safely">
      <task id="Task_charge" name="Charge" />
      <endEvent id="End_cancel" name="Cancelled"><cancelEventDefinition /></endEvent>
      <sequenceFlow id="Flow_charge" sourceRef="Task_charge" targetRef="End_cancel" />
    </transaction>
    <subProcess id="Event_sub" name="When asked to stop" triggeredByEvent="true">
      <startEvent id="Start_stop" name="Stop asked" isInterrupting="false"><messageEventDefinition /></startEvent>
    </subProcess>
    <adHocSubProcess id="AdHoc_checks" name="Checks in any order" />
    <dataObjectReference id="Data_receipt" name="Receipt" dataObjectRef="DataObject_receipt" />
    <dataObject id="DataObject_receipt" />
    <dataStoreReference id="Store_orders" name="Orders" />
    <textAnnotation id="Note_why"><text>Charged once, or not at all</text></textAnnotation>
    <association id="Association_why" associationDirection="One" sourceRef="Transaction_pay" targetRef="Note_why" />
    <group id="Group_money" categoryValueRef="Value_money" />
    <task id="Tâche_1" name="Named in French" />
    <task id="Task_long" name="A long tag">
      <documentation>#a-tag-much-longer-than-sixty-four-letters-which-no-document-could-ever-write</documentation>
    </task>
    <sequenceFlow id="Flow_condition" sourceRef="Task_rule" targetRef="Task_script">
      <conditionExpression>${risk &lt; 3}</conditionExpression>
    </sequenceFlow>
    <sequenceFlow id="Flow_default" sourceRef="Task_script" targetRef="Task_receive" />''')
model = [m.replace('<task id="Task_loop"', '<task id="Task_loop"') for m in model]
shape("Transaction_pay", (40, 380, 300, 140), ' isExpanded="true"')
shape("Task_charge", (70, 410, 100, 80))
shape("End_cancel", (240, 432, 36, 36))
edge("Flow_charge", [(170, 450), (240, 450)])
shape("Event_sub", (380, 380, 220, 140), ' isExpanded="true"')
shape("Start_stop", (420, 432, 36, 36))
shape("AdHoc_checks", (640, 410, 100, 80), ' isExpanded="false"')
shape("Data_receipt", (780, 420, 36, 50))
shape("Store_orders", (860, 420, 50, 50))
shape("Store_orders", (940, 420, 50, 50))
shape("Note_why", (40, 560, 200, 40))
edge("Association_why", [(140, 520), (140, 560)])
shape("Group_money", (20, 340, 760, 200))
shape("Tâche_1", (1040, 410, 100, 80), ' bioc:stroke="#e53935" bioc:fill="#ffcdd2"')
shape("Task_long", (1180, 410, 100, 80))
edge("Flow_condition", [(400, 280), (430, 280)])
edge("Flow_default", [(530, 280), (560, 280)])

xml = f'''<?xml version="1.0" encoding="UTF-8"?>
<definitions xmlns="http://www.omg.org/spec/BPMN/20100524/MODEL" xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI" xmlns:dc="http://www.omg.org/spec/DD/20100524/DC" xmlns:di="http://www.omg.org/spec/DD/20100524/DI" xmlns:bioc="http://bpmn.io/schema/bpmn/biocolor/1.0" xmlns:camunda="http://camunda.org/schema/1.0/bpmn" id="Definitions_notation" targetNamespace="http://bpmn.io/schema/bpmn">
  <category id="Category_money">
    <categoryValue id="Value_money" value="Money moves" />
  </category>
  <process id="Process_notation" isExecutable="false">
    <extensionElements>
      <camunda:properties><camunda:property name="owner" value="finance" /></camunda:properties>
    </extensionElements>
{chr(10).join(model)}
  </process>
  <bpmndi:BPMNDiagram id="BPMNDiagram_notation">
    <bpmndi:BPMNPlane id="BPMNPlane_notation" bpmnElement="Process_notation">
{chr(10).join(shapes)}
{chr(10).join(edges)}
    </bpmndi:BPMNPlane>
  </bpmndi:BPMNDiagram>
</definitions>
'''
open(sys.argv[1], "w", encoding="utf-8").write(xml)
