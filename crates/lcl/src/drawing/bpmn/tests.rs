use super::*;
use std::fmt::Write as _;

const NAMESPACES: &str = r#"xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL" xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI" xmlns:dc="http://www.omg.org/spec/DD/20100524/DC" xmlns:di="http://www.omg.org/spec/DD/20100524/DI""#;

/// A file of one process and one diagram, with `model` inside the process and `plane`
/// inside the diagram's plane.
fn file(model: &str, plane: &str) -> String {
    format!(
        r#"<?xml version="1.0" encoding="UTF-8"?>
<bpmn:definitions {NAMESPACES} id="D">
  <bpmn:process id="P">
{model}
  </bpmn:process>
  <bpmndi:BPMNDiagram id="Diagram">
    <bpmndi:BPMNPlane id="Plane" bpmnElement="P">
{plane}
    </bpmndi:BPMNPlane>
  </bpmndi:BPMNDiagram>
</bpmn:definitions>"#
    )
}

/// A shape of `id` at `x`, `y`, of `w` by `h`, with `extra` attributes.
fn shape(id: &str, [x, y, w, h]: [i32; 4], extra: &str) -> String {
    format!(
        r#"<bpmndi:BPMNShape id="{id}_di" bpmnElement="{id}"{extra}><dc:Bounds x="{x}" y="{y}" width="{w}" height="{h}"/></bpmndi:BPMNShape>"#
    )
}

/// An edge of `id` through `points`.
fn edge(id: &str, points: &[[i32; 2]]) -> String {
    let points = points.iter().fold(String::new(), |mut all, [x, y]| {
        let _ = write!(all, r#"<di:waypoint x="{x}" y="{y}"/>"#);
        all
    });
    format!(r#"<bpmndi:BPMNEdge id="{id}_di" bpmnElement="{id}">{points}</bpmndi:BPMNEdge>"#)
}

fn placed(text: &str) -> Placed {
    let reading = read(text, None);
    assert!(
        reading.findings.iter().all(|f| !f.problem.is_error()),
        "{:?}",
        reading.findings
    );
    reading.placed.expect("a diagram")
}

fn part<'p>(placed: &'p Placed, address: &str) -> &'p Part {
    placed
        .parts
        .iter()
        .find(|part| part.address == address)
        .unwrap_or_else(|| panic!("no part {address}"))
}

fn problems(text: &str) -> Vec<Problem> {
    read(text, None)
        .findings
        .into_iter()
        .map(|finding| finding.problem)
        .collect()
}

#[test]
fn events_are_circles_whose_outline_and_marker_say_which() {
    let model = r#"
    <bpmn:startEvent id="S"/>
    <bpmn:startEvent id="SI" isInterrupting="false"><bpmn:messageEventDefinition/></bpmn:startEvent>
    <bpmn:intermediateCatchEvent id="C"><bpmn:timerEventDefinition/></bpmn:intermediateCatchEvent>
    <bpmn:intermediateThrowEvent id="T"><bpmn:signalEventDefinition/></bpmn:intermediateThrowEvent>
    <bpmn:boundaryEvent id="B" cancelActivity="false" attachedToRef="X"><bpmn:escalationEventDefinition/></bpmn:boundaryEvent>
    <bpmn:intermediateCatchEvent id="M"><bpmn:messageEventDefinition/><bpmn:timerEventDefinition/></bpmn:intermediateCatchEvent>
    <bpmn:intermediateCatchEvent id="PM" parallelMultiple="true"><bpmn:messageEventDefinition/><bpmn:signalEventDefinition/></bpmn:intermediateCatchEvent>
    <bpmn:endEvent id="E"><bpmn:terminateEventDefinition/></bpmn:endEvent>"#;
    let plane: String = ["S", "SI", "C", "T", "B", "M", "PM", "E"]
        .iter()
        .enumerate()
        .map(|(i, id)| shape(id, [i32::try_from(i).unwrap() * 80, 0, 36, 36], ""))
        .collect();
    let placed = placed(&file(model, &plane));
    let look = |id: &str| {
        let part = part(&placed, id);
        assert_eq!(part.shape, Some(Shape::Circle));
        (part.border.map(Border::word), part.markers.clone())
    };
    assert_eq!(look("S"), (Some("thin"), vec![]));
    assert_eq!(look("SI"), (Some("dashed"), vec!["message-catch"]));
    assert_eq!(look("C"), (Some("double"), vec!["timer-catch"]));
    assert_eq!(look("T"), (Some("double"), vec!["signal-throw"]));
    assert_eq!(look("B"), (Some("dashed-double"), vec!["escalation-catch"]));
    assert_eq!(look("M"), (Some("double"), vec!["multiple-catch"]));
    assert_eq!(
        look("PM"),
        (Some("double"), vec!["parallel-multiple-catch"])
    );
    assert_eq!(look("E"), (Some("thick"), vec!["terminate-throw"]));
}

#[test]
fn a_label_stands_under_an_event_where_the_diagram_puts_it_or_centered_under_it() {
    let model = r#"<bpmn:startEvent id="A" name="Asked"/><bpmn:endEvent id="B" name="Done"/>
    <bpmn:startEvent id="C"/>"#;
    let plane = format!(
        r#"{}<bpmndi:BPMNShape id="B_di" bpmnElement="B"><dc:Bounds x="200" y="0" width="36" height="36"/><bpmndi:BPMNLabel><dc:Bounds x="190" y="50" width="40" height="14"/></bpmndi:BPMNLabel></bpmndi:BPMNShape>{}"#,
        shape("A", [0, 0, 36, 36], ""),
        shape("C", [400, 0, 36, 36], ""),
    );
    let placed = placed(&file(model, &plane));
    // The default box is 90 by 20, its middle under the event's, at (18, 46) in the file;
    // the drawing starts at its left edge, -27, and is drawn at twice its size. A label keeps
    // its size, and its middle moves.
    assert_eq!(part(&placed, "A").label, Some(([45, 82], [90, 20])));
    // The diagram's box, from (190, 50), 40 by 14: its middle at (210, 57) in the file.
    assert_eq!(part(&placed, "B").label, Some(([454, 107], [40, 14])));
    // A part with no name has no label.
    assert_eq!(part(&placed, "C").label, None);
}

#[test]
fn tasks_carry_their_kind_at_a_corner_and_their_loop_at_the_bottom() {
    let model = r#"
    <bpmn:userTask id="U"/><bpmn:serviceTask id="V"/><bpmn:sendTask id="W"/>
    <bpmn:receiveTask id="R"/><bpmn:manualTask id="H"/><bpmn:businessRuleTask id="BR"/>
    <bpmn:scriptTask id="SC"><bpmn:script>launch()</bpmn:script></bpmn:scriptTask>
    <bpmn:task id="L"><bpmn:standardLoopCharacteristics/></bpmn:task>
    <bpmn:task id="SQ" isForCompensation="true"><bpmn:multiInstanceLoopCharacteristics isSequential="true"/></bpmn:task>
    <bpmn:task id="PA"><bpmn:multiInstanceLoopCharacteristics/></bpmn:task>
    <bpmn:callActivity id="CA"/>"#;
    let ids = ["U", "V", "W", "R", "H", "BR", "SC", "L", "SQ", "PA", "CA"];
    let plane: String = ids
        .iter()
        .enumerate()
        .map(|(i, id)| shape(id, [i32::try_from(i).unwrap() * 120, 0, 100, 80], ""))
        .collect();
    let placed = placed(&file(model, &plane));
    let markers = |id: &str| part(&placed, id).markers.clone();
    assert_eq!(markers("U"), ["user-task"]);
    assert_eq!(markers("V"), ["service-task"]);
    assert_eq!(markers("W"), ["send-task"]);
    assert_eq!(markers("R"), ["receive-task"]);
    assert_eq!(markers("H"), ["manual-task"]);
    assert_eq!(markers("BR"), ["business-rule-task"]);
    assert_eq!(markers("SC"), ["script-task"]);
    assert_eq!(markers("L"), ["loop"]);
    assert_eq!(markers("SQ"), ["sequential-instances", "compensation"]);
    assert_eq!(markers("PA"), ["parallel-instances"]);
    assert_eq!(part(&placed, "CA").border, Some(Border::Thick));
    assert!(
        ids.iter()
            .all(|id| part(&placed, id).shape == Some(Shape::Rounded))
    );
    // The script a process engine would run is never read into the drawing.
    assert!(
        placed
            .parts
            .iter()
            .all(|part| !part.text.contains("launch"))
    );
}

#[test]
fn a_subprocess_is_a_frame_when_expanded_and_a_box_with_a_plus_when_collapsed() {
    let model = r#"
    <bpmn:subProcess id="Open" name="Open"/>
    <bpmn:subProcess id="Shut" name="Shut"/>
    <bpmn:transaction id="Tx"/>
    <bpmn:subProcess id="Ev" triggeredByEvent="true"/>
    <bpmn:adHocSubProcess id="Ad"/>"#;
    let plane = [
        shape("Open", [0, 0, 300, 200], r#" isExpanded="true""#),
        shape("Shut", [400, 0, 100, 80], ""),
        shape("Tx", [0, 300, 300, 200], r#" isExpanded="true""#),
        shape("Ev", [400, 300, 300, 200], r#" isExpanded="true""#),
        shape("Ad", [800, 300, 100, 80], r#" isExpanded="false""#),
    ]
    .concat();
    let placed = placed(&file(model, &plane));
    let open = part(&placed, "Open");
    assert_eq!(
        (open.shape, open.title),
        (Some(Shape::Frame), Some(Side::Top))
    );
    let shut = part(&placed, "Shut");
    assert_eq!(
        (shut.shape, shut.markers.clone()),
        (Some(Shape::Rounded), vec!["collapsed"])
    );
    assert_eq!(part(&placed, "Tx").border, Some(Border::Double));
    assert_eq!(part(&placed, "Ev").border, Some(Border::Dotted));
    assert_eq!(part(&placed, "Ad").markers, ["collapsed", "ad-hoc"]);
}

#[test]
fn a_gateway_shows_the_exclusive_marker_only_when_its_shape_asks() {
    let model = r#"<bpmn:exclusiveGateway id="X"/><bpmn:exclusiveGateway id="Y"/>
    <bpmn:parallelGateway id="Par"/><bpmn:inclusiveGateway id="I"/>
    <bpmn:eventBasedGateway id="E"/><bpmn:complexGateway id="C"/>"#;
    let plane = [
        shape("X", [0, 0, 50, 50], r#" isMarkerVisible="true""#),
        shape("Y", [100, 0, 50, 50], ""),
        shape("Par", [200, 0, 50, 50], ""),
        shape("I", [300, 0, 50, 50], ""),
        shape("E", [400, 0, 50, 50], ""),
        shape("C", [500, 0, 50, 50], ""),
    ]
    .concat();
    let placed = placed(&file(model, &plane));
    let markers = |id: &str| part(&placed, id).markers.clone();
    assert_eq!(markers("X"), ["exclusive"]);
    assert!(markers("Y").is_empty());
    assert_eq!(markers("Par"), ["parallel"]);
    assert_eq!(markers("I"), ["inclusive"]);
    assert_eq!(markers("E"), ["event-based"]);
    assert_eq!(markers("C"), ["complex"]);
    assert_eq!(part(&placed, "X").shape, Some(Shape::Diamond));
}

#[test]
fn flows_are_drawn_with_the_ends_of_their_kind() {
    let model = r#"
    <bpmn:task id="A" default="Otherwise"/><bpmn:task id="B"/><bpmn:task id="C"/>
    <bpmn:exclusiveGateway id="G"/>
    <bpmn:sequenceFlow id="Plain" sourceRef="A" targetRef="B"/>
    <bpmn:sequenceFlow id="Otherwise" sourceRef="A" targetRef="C"/>
    <bpmn:sequenceFlow id="When" sourceRef="B" targetRef="C"><bpmn:conditionExpression>${x &gt; 1}</bpmn:conditionExpression></bpmn:sequenceFlow>
    <bpmn:sequenceFlow id="FromGateway" sourceRef="G" targetRef="A"><bpmn:conditionExpression>${y}</bpmn:conditionExpression></bpmn:sequenceFlow>
    <bpmn:textAnnotation id="N"><bpmn:text>Why</bpmn:text></bpmn:textAnnotation>
    <bpmn:association id="Note" associationDirection="One" sourceRef="A" targetRef="N"/>"#;
    let plane = [
        shape("A", [0, 0, 100, 80], ""),
        shape("B", [200, 0, 100, 80], ""),
        shape("C", [200, 200, 100, 80], ""),
        shape("G", [0, 200, 50, 50], ""),
        shape("N", [0, 400, 100, 30], ""),
        edge("Plain", &[[100, 40], [200, 40]]),
        edge("Otherwise", &[[50, 80], [50, 240], [200, 240]]),
        edge("When", &[[250, 80], [250, 200]]),
        edge("FromGateway", &[[25, 200], [25, 80]]),
        edge("Note", &[[50, 80], [50, 400]]),
    ]
    .concat();
    let placed = placed(&file(model, &plane));
    let ends = |id: &str| {
        let part = part(&placed, id);
        (part.line, part.head, part.tail)
    };
    assert_eq!(ends("Plain"), (Line::Solid, Head::Arrow, Head::None));
    assert_eq!(ends("Otherwise"), (Line::Solid, Head::Arrow, Head::Slash));
    assert_eq!(
        ends("When"),
        (Line::Solid, Head::Arrow, Head::HollowDiamond)
    );
    // A condition out of a gateway is the gateway's, and has no diamond.
    assert_eq!(ends("FromGateway"), (Line::Solid, Head::Arrow, Head::None));
    assert_eq!(ends("Note"), (Line::Dotted, Head::Open, Head::None));
    assert_eq!(
        part(&placed, "Otherwise").route,
        [[100, 160], [100, 480], [400, 480]]
    );
    assert_eq!(part(&placed, "N").shape, Some(Shape::Bracket));
    assert_eq!(part(&placed, "N").text, "Why");
    // The condition a process engine would evaluate is never read.
    assert!(placed.parts.iter().all(|part| !part.text.contains('$')));
}

#[test]
fn pools_and_lanes_are_frames_titled_along_their_side_and_a_closed_pool_a_box() {
    let text = format!(
        r#"<?xml version="1.0" encoding="UTF-8"?>
<bpmn:definitions {NAMESPACES} id="D">
  <bpmn:collaboration id="Co">
    <bpmn:participant id="Shop" name="Shop" processRef="P"/>
    <bpmn:participant id="Bank" name="Bank"/>
    <bpmn:participant id="Up" name="Upright" processRef="Q"/>
    <bpmn:messageFlow id="Pay" sourceRef="T" targetRef="Bank"/>
  </bpmn:collaboration>
  <bpmn:process id="P">
    <bpmn:laneSet><bpmn:lane id="Desk" name="Desk"/></bpmn:laneSet>
    <bpmn:task id="T"/>
  </bpmn:process>
  <bpmn:process id="Q"/>
  <bpmndi:BPMNDiagram id="Diagram">
    <bpmndi:BPMNPlane id="Plane" bpmnElement="Co">
      {}{}{}{}{}{}
    </bpmndi:BPMNPlane>
  </bpmndi:BPMNDiagram>
</bpmn:definitions>"#,
        shape("Shop", [0, 0, 600, 200], r#" isHorizontal="true""#),
        shape("Desk", [30, 0, 570, 200], r#" isHorizontal="true""#),
        shape("Bank", [0, 300, 600, 60], r#" isHorizontal="true""#),
        shape("Up", [700, 0, 200, 400], r#" isHorizontal="false""#),
        shape("T", [100, 60, 100, 80], ""),
        edge("Pay", &[[150, 140], [150, 300]]),
    );
    let placed = placed(&text);
    let shop = part(&placed, "Shop");
    assert_eq!(
        (shop.shape, shop.title),
        (Some(Shape::Frame), Some(Side::Left))
    );
    assert_eq!(part(&placed, "Desk").title, Some(Side::Left));
    assert_eq!(part(&placed, "Up").title, Some(Side::Top));
    assert_eq!(part(&placed, "Bank").shape, Some(Shape::Rectangle));
    let pay = part(&placed, "Pay");
    assert_eq!(
        (pay.line, pay.head, pay.tail),
        (Line::Dashed, Head::HollowTriangle, Head::HollowCircle)
    );
    assert_eq!(pay.joins, Some(["T".to_owned(), "Bank".to_owned()]));
}

#[test]
fn data_associations_join_the_activity_that_holds_them() {
    let model = r#"
    <bpmn:task id="Use">
      <bpmn:dataInputAssociation id="In"><bpmn:sourceRef>Doc</bpmn:sourceRef></bpmn:dataInputAssociation>
      <bpmn:dataOutputAssociation id="Out"><bpmn:targetRef>Store</bpmn:targetRef></bpmn:dataOutputAssociation>
    </bpmn:task>
    <bpmn:dataObjectReference id="Doc" name="Order"/>
    <bpmn:dataStoreReference id="Store" name="Orders"/>"#;
    let plane = [
        shape("Use", [200, 0, 100, 80], ""),
        shape("Doc", [0, 0, 36, 50], ""),
        shape("Store", [400, 0, 50, 50], ""),
        edge("In", &[[36, 25], [200, 25]]),
        edge("Out", &[[300, 25], [400, 25]]),
    ]
    .concat();
    let placed = placed(&file(model, &plane));
    assert_eq!(
        part(&placed, "In").joins,
        Some(["Doc".to_owned(), "Use".to_owned()])
    );
    assert_eq!(
        part(&placed, "Out").joins,
        Some(["Use".to_owned(), "Store".to_owned()])
    );
    assert_eq!(part(&placed, "In").line, Line::Dotted);
    assert_eq!(part(&placed, "Doc").shape, Some(Shape::Page));
    assert_eq!(part(&placed, "Store").shape, Some(Shape::Cylinder));
}

#[test]
fn names_are_matched_by_namespace_whatever_the_prefix() {
    let with = |prefix: &str| {
        let (open, colon) = if prefix.is_empty() {
            ("xmlns", String::new())
        } else {
            ("", format!("{prefix}:"))
        };
        let declare = if prefix.is_empty() {
            format!(r#"{open}="http://www.omg.org/spec/BPMN/20100524/MODEL""#)
        } else {
            format!(r#"xmlns:{prefix}="http://www.omg.org/spec/BPMN/20100524/MODEL""#)
        };
        format!(
            r#"<{colon}definitions {declare} xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI" xmlns:dc="http://www.omg.org/spec/DD/20100524/DC" id="D">
  <{colon}process id="P"><{colon}userTask id="T" name="Do it"/></{colon}process>
  <bpmndi:BPMNDiagram id="Diagram"><bpmndi:BPMNPlane id="Plane" bpmnElement="P">{}</bpmndi:BPMNPlane></bpmndi:BPMNDiagram>
</{colon}definitions>"#,
            shape("T", [0, 0, 100, 80], "")
        )
    };
    let reference = placed(&with("bpmn"));
    for prefix in ["bpmn2", "semantic", ""] {
        assert_eq!(placed(&with(prefix)), reference, "{prefix}");
    }
}

#[test]
fn what_another_namespace_writes_is_skipped_and_colors_are_reported() {
    let text = format!(
        r#"<?xml version="1.0" encoding="UTF-8"?>
<bpmn:definitions {NAMESPACES} xmlns:camunda="http://camunda.org/schema/1.0/bpmn" xmlns:bioc="http://bpmn.io/schema/bpmn/biocolor/1.0" id="D">
  <bpmn:process id="P" camunda:historyTimeToLive="180">
    <bpmn:extensionElements><camunda:properties><camunda:property name="secret" value="x"/></camunda:properties></bpmn:extensionElements>
    <bpmn:serviceTask id="T" name="Pay" camunda:class="com.example.Pay"/>
  </bpmn:process>
  <bpmndi:BPMNDiagram id="Diagram"><bpmndi:BPMNPlane id="Plane" bpmnElement="P">{}</bpmndi:BPMNPlane></bpmndi:BPMNDiagram>
</bpmn:definitions>"#,
        shape("T", [0, 0, 100, 80], r##" bioc:stroke="#e53935""##)
    );
    assert_eq!(
        problems(&text),
        [Problem::Dropped(
            "colors written in the file",
            "drawn in the theme's colors"
        )]
    );
}

#[test]
fn tags_are_words_of_the_documentation() {
    let model = r#"<bpmn:task id="T"><bpmn:documentation>Pays back. #Payment #money, written in C# for the #1 customer</bpmn:documentation></bpmn:task>"#;
    let placed = placed(&file(model, &shape("T", [0, 0, 100, 80], "")));
    assert_eq!(part(&placed, "T").tags, ["payment", "money"]);
}

#[test]
fn a_view_names_a_diagram_by_its_id_or_by_what_its_plane_draws() {
    let text = format!(
        r#"<bpmn:definitions {NAMESPACES} id="D">
  <bpmn:process id="P"><bpmn:subProcess id="Sub"><bpmn:task id="Inner"/></bpmn:subProcess></bpmn:process>
  <bpmndi:BPMNDiagram id="Top"><bpmndi:BPMNPlane id="P1" bpmnElement="P">{}</bpmndi:BPMNPlane></bpmndi:BPMNDiagram>
  <bpmndi:BPMNDiagram id="Drill"><bpmndi:BPMNPlane id="P2" bpmnElement="Sub">{}</bpmndi:BPMNPlane></bpmndi:BPMNDiagram>
</bpmn:definitions>"#,
        shape("Sub", [0, 0, 100, 80], ""),
        shape("Inner", [0, 0, 100, 80], "")
    );
    let first = read(&text, None).placed.expect("the first diagram");
    assert_eq!(first.parts[0].address, "Sub");
    for name in ["Drill", "Sub"] {
        let drill = read(&text, Some(name)).placed.expect("the drill-down");
        assert_eq!(drill.parts[0].address, "Inner");
    }
    let missing = read(&text, Some("Nope"));
    assert!(missing.placed.is_none());
    assert!(matches!(
        &missing.findings[0].problem,
        Problem::Unreadable(why) if why.contains("no diagram `Nope`") && why.contains("`Drill`, of `Sub`")
    ));
}

#[test]
fn a_file_is_refused_with_no_diagram_a_choreography_or_a_shape_of_nothing() {
    let placeless = format!(
        r#"<bpmn:definitions {NAMESPACES} id="D"><bpmn:process id="P"/></bpmn:definitions>"#
    );
    assert!(
        matches!(&problems(&placeless)[..], [Problem::Unsupported(why)] if why.contains("no diagram"))
    );
    let choreography = format!(
        r#"<bpmn:definitions {NAMESPACES} id="D"><bpmn:choreography id="C"/><bpmndi:BPMNDiagram id="X"><bpmndi:BPMNPlane id="Y" bpmnElement="C"/></bpmndi:BPMNDiagram></bpmn:definitions>"#
    );
    assert!(
        matches!(&problems(&choreography)[..], [Problem::Unsupported(why)] if why.contains("choreography"))
    );
    let ghost = file("", &shape("Ghost", [0, 0, 10, 10], ""));
    assert!(matches!(&problems(&ghost)[..], [Problem::Unreadable(why)] if why.contains("`Ghost`")));
    let other = file("", "").replace(
        "http://www.omg.org/spec/BPMN/20100524/MODEL",
        "http://example.com/not-bpmn",
    );
    assert!(
        matches!(&problems(&other)[..], [Problem::Unreadable(why)] if why.contains("not a BPMN 2.0 file"))
    );
    let doctype = format!(
        "<!DOCTYPE d [<!ENTITY a \"aaaa\">]>{}",
        file("", "").trim_start_matches(r#"<?xml version="1.0" encoding="UTF-8"?>"#)
    );
    assert!(
        matches!(&problems(&doctype)[..], [Problem::Unreadable(why)] if why.contains("document type"))
    );
}

#[test]
fn every_limit_is_an_error() {
    let limit = |text: &str| {
        let found = problems(text);
        assert!(matches!(&found[..], [Problem::Limit(_)]), "{found:?}");
    };
    for value in ["NaN", "INF", "-INF", "1000001", "abc"] {
        limit(&file(
            r#"<bpmn:task id="T"/>"#,
            &shape("T", [0, 0, 100, 80], "").replace(r#"x="0""#, &format!(r#"x="{value}""#)),
        ));
    }
    let many: String = (0..=MAX_PARTS)
        .map(|i| shape("T", [i32::try_from(i).unwrap(), 0, 10, 10], ""))
        .collect();
    limit(&file(r#"<bpmn:task id="T"/>"#, &many));
    let points: Vec<[i32; 2]> = (0..=i32::try_from(MAX_LINE_POINTS).unwrap())
        .map(|i| [i, 0])
        .collect();
    limit(&file(
        r#"<bpmn:task id="A"/><bpmn:task id="B"/><bpmn:sequenceFlow id="F" sourceRef="A" targetRef="B"/>"#,
        &edge("F", &points),
    ));
    let long = "a".repeat(MAX_LABEL_CHARS + 1);
    limit(&file(
        &format!(r#"<bpmn:task id="T" name="{long}"/>"#),
        &shape("T", [0, 0, 100, 80], ""),
    ));
    let nested = format!(
        "{}<bpmn:task id=\"T\"/>{}",
        r#"<bpmn:subProcess id="S">"#.repeat(MAX_NESTING + 1),
        "</bpmn:subProcess>".repeat(MAX_NESTING + 1)
    );
    limit(&file(&nested, &shape("T", [0, 0, 100, 80], "")));
    let diagrams = format!(
        r#"<bpmn:definitions {NAMESPACES} id="D"><bpmn:process id="P"/>{}</bpmn:definitions>"#,
        r#"<bpmndi:BPMNDiagram><bpmndi:BPMNPlane bpmnElement="P"/></bpmndi:BPMNDiagram>"#
            .repeat(MAX_PAGES + 1)
    );
    limit(&diagrams);
}

#[test]
fn an_annotation_may_be_longer_than_a_label() {
    let text = "a".repeat(MAX_ANNOTATION_CHARS);
    let placed = placed(&file(
        &format!(
            r#"<bpmn:textAnnotation id="N"><bpmn:text>{text}</bpmn:text></bpmn:textAnnotation>"#
        ),
        &shape("N", [0, 0, 100, 30], ""),
    ));
    assert_eq!(part(&placed, "N").text.len(), MAX_ANNOTATION_CHARS);
}

#[test]
fn a_part_drawn_twice_or_with_an_id_no_document_writes_is_drawn_and_reported() {
    let reading = read(
        &file(
            r#"<bpmn:task id="Twice"/><bpmn:task id="Tâche"/>"#,
            &[
                shape("Twice", [0, 0, 100, 80], ""),
                shape("Twice", [200, 0, 100, 80], ""),
                shape("Tâche", [400, 0, 100, 80], ""),
            ]
            .concat(),
        ),
        None,
    );
    let placed = reading.placed.expect("drawn");
    let addresses: Vec<&str> = placed.parts.iter().map(|p| p.address.as_str()).collect();
    assert_eq!(addresses, ["Twice", "Twice~2", "element~2"]);
    assert_eq!(reading.shared, ["Twice"]);
    assert_eq!(
        reading
            .findings
            .iter()
            .filter(|f| matches!(f.problem, Problem::Name(_)))
            .count(),
        2
    );
}

#[test]
fn the_same_file_reads_to_the_same_parts() {
    let text = std::fs::read_to_string(concat!(
        env!("CARGO_MANIFEST_DIR"),
        "/../../tests/fixtures/valid/130-bpmn-view/diagrams/refund.bpmn"
    ))
    .expect("the fixture reads");
    assert_eq!(read(&text, None), read(&text, None));
    let placed = read(&text, None).placed.expect("a diagram");
    assert_eq!(placed.parts.len(), 25);
}

/// A file of one process and a diagram for each of `planes`: the element its plane draws,
/// and what the plane holds.
fn diagrams(model: &str, planes: &[(&str, String)]) -> String {
    let drawn = planes
        .iter()
        .enumerate()
        .fold(String::new(), |mut all, (n, (element, plane))| {
            let _ = write!(
                all,
                r#"  <bpmndi:BPMNDiagram id="Diagram_{n}">
    <bpmndi:BPMNPlane id="Plane_{n}" bpmnElement="{element}">
{plane}
    </bpmndi:BPMNPlane>
  </bpmndi:BPMNDiagram>
"#
            );
            all
        });
    format!(
        r#"<?xml version="1.0" encoding="UTF-8"?>
<bpmn:definitions {NAMESPACES} id="D">
  <bpmn:process id="P">
{model}
  </bpmn:process>
{drawn}</bpmn:definitions>"#
    )
}

/// The addresses of the drill-downs of a reading, and of theirs, by depth.
fn drilled(drill_downs: &[DrillDown]) -> Vec<String> {
    drill_downs
        .iter()
        .flat_map(|drill| {
            std::iter::once(drill.address.clone()).chain(
                drilled(&drill.reading.drill_downs)
                    .into_iter()
                    .map(|inner| format!("{} > {inner}", drill.address)),
            )
        })
        .collect()
}

#[test]
fn a_collapsed_subprocess_with_a_diagram_of_its_own_is_a_drill_down() {
    let model = r#"
    <bpmn:subProcess id="Check" name="Check the return">
      <bpmn:task id="Inspect" name="Inspect"/>
    </bpmn:subProcess>
    <bpmn:subProcess id="Alone" name="No diagram of its own"/>
    <bpmn:subProcess id="Open" name="Expanded">
      <bpmn:task id="Inside" name="Inside"/>
    </bpmn:subProcess>
    <bpmn:callActivity id="Call" name="Calls another process"/>"#;
    let top = [
        shape("Check", [0, 0, 100, 80], r#" isExpanded="false""#),
        shape("Alone", [200, 0, 100, 80], ""),
        shape("Open", [400, 0, 300, 200], r#" isExpanded="true""#),
        shape("Call", [800, 0, 100, 80], ""),
    ]
    .concat();
    let file = diagrams(
        model,
        &[
            ("P", top),
            ("Check", shape("Inspect", [100, 100, 100, 80], "")),
            ("Open", shape("Inside", [100, 100, 100, 80], "")),
            ("Call", shape("Inside", [100, 100, 100, 80], "")),
        ],
    );
    let reading = read(&file, None);
    assert_eq!(drilled(&reading.drill_downs), ["Check"]);
    let inner = reading.drill_downs[0]
        .reading
        .placed
        .as_ref()
        .expect("its diagram");
    assert_eq!(inner.parts[0].address, "Inspect");
    assert_eq!(inner.parts[0].text, "Inspect");
    // A view of the subprocess's own diagram drills no further.
    assert!(read(&file, Some("Check")).drill_downs.is_empty());
}

#[test]
fn drill_downs_past_three_levels_are_drawn_collapsed_and_reported() {
    // Each subprocess holds the next, and each has a diagram that shows the next collapsed.
    let names = ["One", "Two", "Three", "Four"];
    let mut model = String::new();
    for name in names {
        let _ = write!(model, r#"<bpmn:subProcess id="{name}" name="{name}">"#);
    }
    model.push_str(&"</bpmn:subProcess>".repeat(names.len()));
    let mut planes = vec![("P", shape("One", [0, 0, 100, 80], ""))];
    for pair in names.windows(2) {
        planes.push((pair[0], shape(pair[1], [0, 0, 100, 80], "")));
    }
    planes.push(("Four", String::new()));
    let reading = read(&diagrams(&model, &planes), None);
    assert_eq!(
        drilled(&reading.drill_downs),
        ["One", "One > Two", "One > Two > Three"]
    );
    let three = &reading.drill_downs[0].reading.drill_downs[0]
        .reading
        .drill_downs[0];
    let finding = &three.reading.findings[0];
    assert_eq!(finding.address.as_deref(), Some("Four"));
    assert!(
        matches!(finding.problem, Problem::Dropped(what, _) if what.contains("three levels")),
        "{finding:?}"
    );
}

#[test]
fn diagrams_that_draw_each_other_are_followed_once() {
    // Written by hand: the diagram of A shows B collapsed, and the diagram of B shows A.
    let model = r#"
    <bpmn:subProcess id="A" name="A"/>
    <bpmn:subProcess id="B" name="B"/>"#;
    let file = diagrams(
        model,
        &[
            ("P", shape("A", [0, 0, 100, 80], "")),
            ("A", shape("B", [0, 0, 100, 80], "")),
            ("B", shape("A", [0, 0, 100, 80], "")),
        ],
    );
    assert_eq!(drilled(&read(&file, None).drill_downs), ["A", "A > B"]);
}
