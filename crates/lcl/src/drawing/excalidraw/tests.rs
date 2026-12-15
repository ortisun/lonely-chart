use super::*;
use crate::drawing::Problem;

/// A file of Excalidraw holding `elements`, written as Excalidraw writes it.
fn file(elements: &str) -> String {
    format!(
        "{{\n  \"type\": \"excalidraw\",\n  \"version\": 2,\n  \"source\": \"https://excalidraw.com\",\n  \"elements\": [\n{elements}\n  ],\n  \"appState\": {{\"gridSize\": 20}},\n  \"files\": {{}}\n}}\n"
    )
}

fn placed(elements: &str) -> Placed {
    let reading = read(&file(elements));
    assert!(
        reading.findings.iter().all(|f| !f.problem.is_error()),
        "{:?}",
        reading.findings
    );
    reading.placed.expect("a drawing")
}

fn findings(elements: &str) -> Vec<Finding> {
    read(&file(elements)).findings
}

const BOX: &str =
    r#"    {"id": "a", "type": "rectangle", "x": 0, "y": 0, "width": 100, "height": 50}"#;

#[test]
fn a_box_keeps_its_place_and_the_drawing_starts_at_zero() {
    let placed = placed(
        r#"    {"id": "a", "type": "rectangle", "x": 100, "y": 60, "width": 100, "height": 50},
    {"id": "b", "type": "ellipse", "x": 300, "y": 160, "width": 80, "height": 80}"#,
    );
    assert_eq!(placed.parts[0].at, [0, 0]);
    assert_eq!(placed.parts[1].at, [200, 100]);
    assert_eq!(placed.parts[1].shape, Some(Shape::Ellipse));
    assert_eq!(placed.extent, [280, 180]);
}

#[test]
fn a_rounded_rectangle_a_diamond_a_text_and_a_frame() {
    let placed = placed(
        r#"    {"id": "r", "type": "rectangle", "x": 0, "y": 0, "width": 100, "height": 50, "roundness": {"type": 3}},
    {"id": "d", "type": "diamond", "x": 200, "y": 0, "width": 100, "height": 50},
    {"id": "t", "type": "text", "x": 400, "y": 0, "width": 100, "height": 25, "text": "A note", "originalText": "A note"},
    {"id": "f", "type": "frame", "x": -20, "y": -20, "width": 600, "height": 120, "name": "Checkout #checkout"}"#,
    );
    let shapes: Vec<_> = placed
        .parts
        .iter()
        .map(|p| p.shape.map(Shape::word))
        .collect();
    assert_eq!(
        shapes,
        [
            Some("rounded"),
            Some("diamond"),
            Some("text"),
            Some("frame")
        ]
    );
    assert_eq!(placed.parts[2].text, "A note");
    // A frame's tags come from its name, which its title leaves out, and it grows upward by
    // a band for its title, as Excalidraw writes the name above the frame.
    assert_eq!(placed.parts[3].text, "Checkout");
    assert_eq!(placed.parts[3].at, [0, 0]);
    assert_eq!(placed.parts[3].size, [600, 120 + FRAME_TITLE]);
    assert_eq!(placed.parts[3].tags, ["checkout"]);
}

#[test]
fn a_text_bound_to_a_box_is_its_label_as_the_author_wrote_it() {
    let placed = placed(
        r##"    {"id": "a", "type": "rectangle", "x": 0, "y": 0, "width": 100, "height": 50, "boundElements": [{"id": "a-text", "type": "text"}]},
    {"id": "a-text", "type": "text", "x": 10, "y": 12, "width": 80, "height": 50, "containerId": "a", "text": "Refund\nthe\norder", "originalText": "Refund the order", "link": "#refund"}"##,
    );
    assert_eq!(placed.parts.len(), 1);
    assert_eq!(placed.parts[0].text, "Refund the order");
    // A link on the label counts for the box.
    assert_eq!(placed.parts[0].tags, ["refund"]);
}

#[test]
fn an_arrow_joins_the_boxes_it_is_bound_to_through_its_points() {
    let placed = placed(
        r#"    {"id": "a", "type": "rectangle", "x": 0, "y": 0, "width": 100, "height": 50},
    {"id": "b", "type": "rectangle", "x": 300, "y": 200, "width": 100, "height": 50},
    {"id": "go", "type": "arrow", "x": 105, "y": 25, "width": 245, "height": 170, "points": [[0, 0], [245, 0], [245, 170]],
     "startBinding": {"elementId": "a", "focus": 0, "gap": 5}, "endBinding": {"elementId": "b", "focus": 0, "gap": 5},
     "startArrowhead": null, "endArrowhead": "arrow", "strokeStyle": "dashed", "elbowed": true}"#,
    );
    let arrow = &placed.parts[2];
    assert_eq!(arrow.kind, PartKind::Edge);
    assert_eq!(arrow.joins, Some(["a".to_owned(), "b".to_owned()]));
    assert_eq!(arrow.route, [[105, 25], [350, 25], [350, 195]]);
    assert_eq!(arrow.line, Line::Dashed);
    assert_eq!(arrow.head, Head::Open);
    assert_eq!(arrow.tail, Head::None);
}

#[test]
fn every_arrowhead_excalidraw_writes_has_its_end() {
    let heads = [
        ("triangle", Head::Triangle),
        ("triangle_outline", Head::HollowTriangle),
        ("circle", Head::Circle),
        ("circle_outline", Head::HollowCircle),
        ("diamond", Head::Diamond),
        ("diamond_outline", Head::HollowDiamond),
        ("bar", Head::Bar),
        ("dot", Head::Circle),
    ];
    for (name, head) in heads {
        let placed = placed(&format!(
            r#"    {{"id": "l", "type": "line", "x": 0, "y": 0, "width": 100, "height": 0, "points": [[0, 0], [100, 0]], "startArrowhead": "{name}", "endArrowhead": "{name}"}}"#
        ));
        assert_eq!(
            (placed.parts[0].head, placed.parts[0].tail),
            (head, head),
            "{name}"
        );
    }
}

#[test]
fn a_line_with_a_free_end_joins_nothing_and_a_label_stands_where_the_file_puts_it() {
    let placed = placed(
        r#"    {"id": "a", "type": "rectangle", "x": 0, "y": 0, "width": 100, "height": 50},
    {"id": "go", "type": "arrow", "x": 100, "y": 25, "width": 200, "height": 0, "points": [[0, 0], [200, 0]],
     "startBinding": {"elementId": "a"}, "endBinding": null, "endArrowhead": "triangle", "strokeWidth": 4},
    {"id": "go-text", "type": "text", "x": 180, "y": 13, "width": 40, "height": 25, "containerId": "go", "text": "yes", "originalText": "yes"}"#,
    );
    let arrow = &placed.parts[1];
    assert_eq!(arrow.joins, None);
    assert_eq!(arrow.text, "yes");
    assert_eq!(arrow.label, Some(([180, 13], [40, 25])));
    assert_eq!(arrow.line, Line::Thick);
}

#[test]
fn a_stroke_drawn_by_hand_is_thinned_to_the_points_a_line_may_have() {
    let points: Vec<String> = (0..2_000).map(|i| format!("[{i}, {}]", i % 7)).collect();
    let placed = placed(&format!(
        r#"    {{"id": "s", "type": "freedraw", "x": 0, "y": 0, "width": 2000, "height": 7, "points": [{}]}}"#,
        points.join(", ")
    ));
    let stroke = &placed.parts[0];
    assert!(stroke.route.len() <= MAX_LINE_POINTS);
    assert_eq!(stroke.route[0], [0, 0]);
    assert_eq!(stroke.route.last(), Some(&[1999, 4]));
    assert_eq!(stroke.joins, None);
}

#[test]
fn a_deleted_element_is_skipped_without_a_word() {
    let placed = placed(&format!(
        "{BOX},\n    {{\"id\": \"gone\", \"type\": \"ellipse\", \"x\": 0, \"y\": 0, \"width\": 1, \"height\": 1, \"isDeleted\": true}}"
    ));
    assert_eq!(placed.parts.len(), 1);
}

#[test]
fn colors_a_rotation_a_curve_and_an_image_are_dropped_with_a_warning_each() {
    let found = findings(
        r##"    {"id": "a", "type": "rectangle", "x": 0, "y": 0, "width": 100, "height": 50, "strokeColor": "#e03131", "backgroundColor": "transparent", "angle": 0.3},
    {"id": "c", "type": "arrow", "x": 0, "y": 0, "width": 100, "height": 50, "points": [[0, 0], [50, 50], [100, 0]], "roundness": {"type": 2}},
    {"id": "i", "type": "image", "x": 0, "y": 100, "width": 100, "height": 50, "fileId": "f1"}"##,
    );
    let dropped: Vec<&str> = found
        .iter()
        .filter_map(|f| match f.problem {
            Problem::Dropped(what, _) => Some(what),
            _ => None,
        })
        .collect();
    assert_eq!(
        dropped,
        [
            "colors written in the file",
            "a rotation",
            "a curved line",
            "an image"
        ]
    );
}

#[test]
fn the_default_colors_and_the_hand_drawn_look_are_not_reported() {
    let found = findings(
        r##"    {"id": "a", "type": "rectangle", "x": 0, "y": 0, "width": 100, "height": 50, "strokeColor": "#1e1e1e", "backgroundColor": "transparent", "fillStyle": "hachure", "roughness": 2, "opacity": 100}"##,
    );
    assert!(found.is_empty(), "{found:?}");
}

#[test]
fn a_link_that_is_not_a_tag_is_dropped_and_a_word_that_is_not_a_tag_reported() {
    let found = findings(
        r##"    {"id": "a", "type": "rectangle", "x": 0, "y": 0, "width": 100, "height": 50, "link": "https://example.com"},
    {"id": "b", "type": "rectangle", "x": 0, "y": 100, "width": 100, "height": 50, "link": "#Ledger_Book"}"##,
    );
    assert!(matches!(found[0].problem, Problem::Dropped("a link", _)));
    assert_eq!(found[0].line, 6);
    // `#Ledger_Book` holds no tag, and is no link either.
    assert!(matches!(found[1].problem, Problem::Dropped("a link", _)));
}

#[test]
fn a_tag_is_read_in_lowercase() {
    let placed = placed(
        r##"    {"id": "a", "type": "rectangle", "x": 0, "y": 0, "width": 100, "height": 50, "link": "#Payment #money"}"##,
    );
    assert_eq!(placed.parts[0].tags, ["payment", "money"]);
}

#[test]
fn two_elements_of_one_id_are_drawn_and_cannot_be_named() {
    let reading = read(&file(&format!(
        "{BOX},\n{}\n,    {{\"id\": \"t\", \"type\": \"text\", \"x\": 10, \"y\": 210, \"width\": 80, \"height\": 25, \"containerId\": \"a\", \"text\": \"Second\"}}",
        BOX.replace("\"y\": 0", "\"y\": 200")
    )));
    assert_eq!(reading.shared, ["a"]);
    let placed = reading.placed.expect("drawn");
    assert_eq!(placed.parts[1].address, "a~2");
    // The text names the shared id, and labels the shape that holds it.
    assert_eq!(placed.parts[0].text, "");
    assert_eq!(placed.parts[1].text, "Second");
    assert!(matches!(reading.findings[0].problem, Problem::Name(_)));
    assert_eq!(reading.findings[0].line, 6);
}

#[test]
fn a_file_that_is_not_a_drawing_of_version_2_is_refused() {
    let library = read(r#"{"type": "excalidrawlib", "version": 2, "libraryItems": []}"#);
    assert!(
        matches!(&library.findings[0].problem, Problem::Unsupported(w) if w.contains("library"))
    );
    let other = read(r#"{"type": "tldraw", "version": 2}"#);
    assert!(matches!(&other.findings[0].problem, Problem::Unreadable(w) if w.contains("`tldraw`")));
    let old = read(r#"{"type": "excalidraw", "version": 1, "elements": []}"#);
    assert!(matches!(&old.findings[0].problem, Problem::Unsupported(w) if w.contains("version 1")));
    assert!(old.placed.is_none());
}

#[test]
fn broken_json_and_a_key_written_twice_are_refused_at_their_line() {
    let broken = read("{\n  \"type\": \"excalidraw\",\n  \"version\": 2,\n  \"elements\": [\n");
    assert!(
        matches!(&broken.findings[0].problem, Problem::Unreadable(w) if w.starts_with("its JSON is broken"))
    );
    let twice = read(&file(
        r#"    {"id": "a", "type": "rectangle", "x": 0, "x": 5, "y": 0, "width": 100, "height": 50}"#,
    ));
    assert_eq!(twice.findings[0].line, 6);
    assert!(
        matches!(&twice.findings[0].problem, Problem::Unreadable(w) if w == "it writes the key `x` twice in one object")
    );
}

#[test]
fn an_element_of_an_unknown_type_is_refused_with_its_line() {
    let found = findings(&format!(
        "{BOX},\n    {{\"id\": \"s\", \"type\": \"selection\", \"x\": 0, \"y\": 0, \"width\": 1, \"height\": 1}}"
    ));
    assert_eq!(found[0].line, 7);
    assert!(matches!(&found[0].problem, Problem::Unsupported(w) if w.contains("`selection`")));
}

#[test]
fn the_limits_are_errors() {
    let far = findings(
        r#"    {"id": "a", "type": "rectangle", "x": 2000000, "y": 0, "width": 100, "height": 50}"#,
    );
    assert!(matches!(far[0].problem, Problem::Limit(_)));
    let long = "x".repeat(501);
    let label = findings(&format!(
        r#"    {{"id": "t", "type": "text", "x": 0, "y": 0, "width": 100, "height": 50, "text": "{long}"}}"#
    ));
    assert!(matches!(&label[0].problem, Problem::Limit(w) if w.contains("501 characters")));
    let points: Vec<String> = (0..501).map(|i| format!("[{i}, 0]")).collect();
    let line = findings(&format!(
        r#"    {{"id": "l", "type": "line", "x": 0, "y": 0, "width": 500, "height": 0, "points": [{}]}}"#,
        points.join(", ")
    ));
    assert!(matches!(&line[0].problem, Problem::Limit(w) if w.contains("501 points")));
}

#[test]
fn the_scan_finds_the_line_of_each_element_past_strings_and_nesting() {
    let text = "{\n \"note\": \"a [ { \\\" ]\",\n \"elements\": [\n  {\"id\": \"a\", \"points\": [[0, 0]]},\n\n  {\"id\": \"b\"}\n ],\n \"files\": {\"x\": [{}]}\n}";
    assert_eq!(element_lines(text), [4, 6]);
}
