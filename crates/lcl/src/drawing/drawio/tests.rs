use super::*;

/// A page of cells, in the frame Draw.io writes them in: a root, a layer, then `cells`.
fn page(cells: &str) -> String {
    format!(
        r#"<mxfile host="test"><diagram name="Page-1" id="p1"><mxGraphModel><root>
<mxCell id="0"/><mxCell id="1" parent="0"/>
{cells}
</root></mxGraphModel></diagram></mxfile>"#
    )
}

fn vertex(id: &str, value: &str, style: &str, x: i32, y: i32) -> String {
    format!(
        r#"<mxCell id="{id}" value="{value}" style="{style}" vertex="1" parent="1"><mxGeometry x="{x}" y="{y}" width="100" height="50" as="geometry"/></mxCell>"#
    )
}

fn placed(text: &str) -> Placed {
    let reading = read(text, None);
    assert!(
        !reading.findings.iter().any(|f| f.problem.is_error()),
        "{:?}",
        reading.findings
    );
    reading.placed.expect("a page")
}

fn errors(text: &str) -> Vec<String> {
    read(text, None)
        .findings
        .into_iter()
        .filter(|f| f.problem.is_error())
        .map(|f| format!("{:?}", f.problem))
        .collect()
}

fn dropped(text: &str) -> Vec<&'static str> {
    read(text, None)
        .findings
        .into_iter()
        .filter_map(|f| match f.problem {
            Problem::Dropped(what, _) => Some(what),
            _ => None,
        })
        .collect()
}

#[test]
fn every_shape_of_the_table_is_drawn() {
    let cells = [
        vertex("r", "R", "whiteSpace=wrap;html=1;", 0, 0),
        vertex("o", "O", "rounded=1;whiteSpace=wrap;html=1;", 200, 0),
        vertex("e", "E", "ellipse;whiteSpace=wrap;html=1;", 400, 0),
        vertex("d", "D", "rhombus;whiteSpace=wrap;html=1;", 600, 0),
        vertex("t", "T", "text;html=1;", 800, 0),
        vertex("n", "N", "shape=note;whiteSpace=wrap;", 0, 200),
        vertex("c", "C", "shape=cylinder3;whiteSpace=wrap;", 200, 200),
        vertex("s", "S", "swimlane;", 400, 200),
        vertex("k", "K", "container=1;", 600, 200),
        vertex("x", "X", "shape=mxgraph.aws4.lambda;", 800, 200),
    ]
    .concat();
    let parts = placed(&page(&cells)).parts;
    let shapes: Vec<&str> = parts
        .iter()
        .map(|p| p.shape.expect("a box").word())
        .collect();
    assert_eq!(
        shapes,
        [
            "rectangle",
            "rounded",
            "ellipse",
            "diamond",
            "text",
            "note",
            "cylinder",
            "frame",
            "frame",
            "rectangle"
        ]
    );
    assert_eq!(
        dropped(&page(&cells)),
        ["a shape this reader does not draw"]
    );
}

#[test]
fn a_user_object_gives_its_id_label_and_tags() {
    let cells = r#"<UserObject label="Ledger" tags="ledger Data" id="ledger-db">
  <mxCell style="shape=cylinder3;" vertex="1" parent="1"><mxGeometry x="0" y="0" width="60" height="80" as="geometry"/></mxCell>
</UserObject>"#;
    let part = &placed(&page(cells)).parts[0];
    assert_eq!(part.address, "ledger-db");
    assert_eq!(part.text, "Ledger");
    assert_eq!(part.tags, ["ledger", "data"]);
}

#[test]
fn a_tag_that_is_no_identifier_is_named_in_a_warning() {
    let cells = r#"<UserObject label="A" tags="ok Payment_Page" id="a">
  <mxCell vertex="1" parent="1"><mxGeometry width="60" height="60" as="geometry"/></mxCell></UserObject>"#;
    let reading = read(&page(cells), None);
    assert_eq!(reading.placed.expect("read").parts[0].tags, ["ok"]);
    assert!(
        matches!(&reading.findings[0].problem, Problem::Name(why) if why.contains("Payment_Page"))
    );
}

#[test]
fn the_properties_and_links_of_a_user_object_are_dropped() {
    let cells = r#"<UserObject label="A" link="javascript:alert(1)" owner="me" id="a">
  <mxCell vertex="1" parent="1"><mxGeometry width="60" height="60" as="geometry"/></mxCell></UserObject>"#;
    assert_eq!(dropped(&page(cells)), ["a link", "properties of its own"]);
}

#[test]
fn a_child_is_placed_from_its_parents_corner() {
    let cells = r#"<mxCell id="lane" value="Lane" style="swimlane;" vertex="1" parent="1"><mxGeometry x="100" y="100" width="400" height="300" as="geometry"/></mxCell>
<mxCell id="in" value="In" style="" vertex="1" parent="lane"><mxGeometry x="20" y="40" width="100" height="50" as="geometry"/></mxCell>
<mxCell id="rel" value="Rel" style="" vertex="1" parent="lane"><mxGeometry x="0.5" y="0.5" width="10" height="10" relative="1" as="geometry"/></mxCell>"#;
    let parts = placed(&page(cells)).parts;
    // The lane starts the drawing, so its corner is the origin; places are at twice the
    // size of the file.
    assert_eq!(parts[0].at, [0, 0]);
    assert_eq!(parts[1].at, [40, 80]);
    assert_eq!(parts[2].at, [400, 300]);
}

#[test]
fn a_group_is_no_part_but_places_its_children() {
    let cells = r#"<mxCell id="g" value="" style="group" vertex="1" connectable="0" parent="1"><mxGeometry x="50" y="50" width="200" height="100" as="geometry"/></mxCell>
<mxCell id="a" value="A" style="" vertex="1" parent="g"><mxGeometry x="0" y="0" width="100" height="50" as="geometry"/></mxCell>
<mxCell id="b" value="B" style="" vertex="1" parent="1"><mxGeometry x="0" y="0" width="10" height="10" as="geometry"/></mxCell>"#;
    let parts = placed(&page(cells)).parts;
    let addresses: Vec<&str> = parts.iter().map(|p| p.address.as_str()).collect();
    assert_eq!(addresses, ["a", "b"]);
    assert_eq!(parts[0].at, [100, 100]);
}

#[test]
fn hidden_and_collapsed_cells_hide_what_they_hold() {
    let cells = r#"<mxCell id="2" parent="0" visible="0"/>
<mxCell id="h" value="H" style="" vertex="1" parent="2"><mxGeometry width="10" height="10" as="geometry"/></mxCell>
<mxCell id="box" value="Box" style="container=1;" vertex="1" parent="1" collapsed="1"><mxGeometry width="80" height="30" as="geometry"/></mxCell>
<mxCell id="inner" value="Inner" style="" vertex="1" parent="box"><mxGeometry width="10" height="10" as="geometry"/></mxCell>"#;
    let parts = placed(&page(cells)).parts;
    let addresses: Vec<&str> = parts.iter().map(|p| p.address.as_str()).collect();
    assert_eq!(addresses, ["box"]);
    assert_eq!(parts[0].size, [160, 60]);
}

#[test]
fn an_orthogonal_connector_is_routed_at_right_angles() {
    let cells = [
        vertex("a", "A", "", 0, 0),
        vertex("b", "B", "", 400, 200),
        r#"<mxCell id="ab" style="edgeStyle=orthogonalEdgeStyle;rounded=0;html=1;" edge="1" parent="1" source="a" target="b"><mxGeometry relative="1" as="geometry"/></mxCell>"#.to_owned(),
    ]
    .concat();
    let parts = placed(&page(&cells)).parts;
    let route = &parts[2].route;
    assert_eq!(route.first(), Some(&[200, 50]));
    assert_eq!(route.last(), Some(&[800, 450]));
    assert!(
        route
            .windows(2)
            .all(|p| p[0][0] == p[1][0] || p[0][1] == p[1][1])
    );
    assert_eq!(parts[2].head, Head::Arrow);
    assert_eq!(parts[2].tail, Head::None);
}

#[test]
fn an_exit_constraint_fixes_where_the_line_leaves() {
    let cells = [
        vertex("a", "A", "", 0, 0),
        vertex("b", "B", "", 400, 0),
        r#"<mxCell id="ab" style="exitX=0.5;exitY=1;entryX=0.5;entryY=1;" edge="1" parent="1" source="a" target="b"><mxGeometry relative="1" as="geometry"/></mxCell>"#.to_owned(),
    ]
    .concat();
    let parts = placed(&page(&cells)).parts;
    assert_eq!(parts[2].route, [[100, 100], [900, 100]]);
}

#[test]
fn the_ends_of_lines_keep_their_shapes_and_fills() {
    let line = |id: &str, style: &str| {
        format!(
            r#"<mxCell id="{id}" style="{style}" edge="1" parent="1" source="a" target="b"><mxGeometry relative="1" as="geometry"/></mxCell>"#
        )
    };
    let cells = [
        vertex("a", "A", "", 0, 0),
        vertex("b", "B", "", 400, 0),
        line("l1", "endArrow=block;endFill=0;"),
        line(
            "l2",
            "endArrow=diamondThin;endFill=1;startArrow=oval;startFill=0;",
        ),
        line("l3", "endArrow=open;dashed=1;"),
        line("l4", "endArrow=none;dashed=1;dashPattern=1 4;"),
        line("l5", "endArrow=ERmany;strokeWidth=3;"),
    ]
    .concat();
    let parts = placed(&page(&cells)).parts;
    let ends: Vec<(&str, &str, &str)> = parts[2..]
        .iter()
        .map(|p| (p.tail.word(), p.head.word(), p.line.word()))
        .collect();
    assert_eq!(
        ends,
        [
            ("none", "hollow-triangle", "solid"),
            ("hollow-circle", "diamond", "solid"),
            ("none", "open", "dashed"),
            ("none", "none", "dotted"),
            ("none", "none", "thick"),
        ]
    );
    assert_eq!(dropped(&page(&cells)), ["an end this reader does not draw"]);
}

#[test]
fn a_label_of_a_line_stands_along_its_route() {
    let cells = [
        vertex("a", "A", "", 0, 0),
        vertex("b", "B", "", 400, 0),
        r#"<mxCell id="ab" value="pays" style="" edge="1" parent="1" source="a" target="b"><mxGeometry relative="1" as="geometry"/></mxCell>"#.to_owned(),
        r#"<mxCell id="ba" style="" edge="1" parent="1" source="b" target="a"><mxGeometry relative="1" as="geometry"/></mxCell>"#.to_owned(),
        r#"<mxCell id="lbl" value="refunds" style="edgeLabel;html=1;" vertex="1" connectable="0" parent="ba"><mxGeometry x="-0.5" y="10" relative="1" as="geometry"><mxPoint as="offset"/></mxGeometry></mxCell>"#.to_owned(),
    ]
    .concat();
    let parts = placed(&page(&cells)).parts;
    assert_eq!(parts.len(), 4, "the label is no part of its own");
    let (at, size) = parts[2].label.expect("a label");
    // At the middle of the line from x 100 to x 400, at y 25, at twice the size.
    assert_eq!(at[0] + size[0] / 2, 500);
    assert_eq!(at[1] + size[1] / 2, 50);
    assert_eq!(parts[3].text, "refunds");
    let (at, size) = parts[3].label.expect("a label");
    // A quarter along the line from b to a, ten across it.
    assert_eq!(at[0] + size[0] / 2, 650);
    assert_eq!(at[1] + size[1] / 2, 30);
}

#[test]
fn a_label_of_html_becomes_text() {
    let cells = vertex(
        "a",
        "&lt;b&gt;Check&lt;/b&gt;&lt;br&gt;the&amp;nbsp;return&lt;script&gt;x()&lt;/script&gt;&#x202E;",
        "html=1;",
        0,
        0,
    );
    assert_eq!(placed(&page(&cells)).parts[0].text, "Check\nthe returnx()");
}

#[test]
fn the_colors_fonts_and_rotation_of_a_part_are_dropped_once_each() {
    let cells = vertex(
        "a",
        "A",
        "fillColor=#dae8fc;strokeColor=#6c8ebf;fontSize=14;rotation=30;shadow=1;",
        0,
        0,
    );
    assert_eq!(
        dropped(&page(&cells)),
        [
            "colors written in the file",
            "fonts written in the file",
            "a shadow or a glass effect",
            "a rotation or a flip",
        ]
    );
}

#[test]
fn a_page_is_chosen_by_its_name_or_its_id() {
    let file = r#"<mxfile><diagram name="Overview" id="o"><mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/>
<mxCell id="a" value="A" vertex="1" parent="1"><mxGeometry width="10" height="10" as="geometry"/></mxCell></root></mxGraphModel></diagram>
<diagram name="Detail" id="d"><mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/>
<mxCell id="b" value="B" vertex="1" parent="1"><mxGeometry width="10" height="10" as="geometry"/></mxCell></root></mxGraphModel></diagram>
<diagram name="Detail" id="d2"><mxGraphModel><root><mxCell id="0"/></root></mxGraphModel></diagram></mxfile>"#;
    assert_eq!(
        read(file, None).placed.expect("first").parts[0].address,
        "a"
    );
    assert_eq!(
        read(file, Some("d")).placed.expect("by id").parts[0].address,
        "b"
    );
    assert_eq!(
        read(file, Some("Overview")).placed.expect("by name").parts[0].address,
        "a"
    );
    let twice = read(file, Some("Detail"));
    assert!(
        matches!(&twice.findings[0].problem, Problem::Unreadable(why) if why.contains("2 pages are named `Detail`") && why.contains("`d` or `d2`"))
    );
    let none = read(file, Some("Nope"));
    assert!(
        matches!(&none.findings[0].problem, Problem::Unreadable(why) if why.contains("`Overview`, `Detail` (id `d`) and `Detail` (id `d2`)"))
    );
    assert_eq!(pages(file), ["Overview", "Detail", "Detail"]);
}

#[test]
fn a_compressed_page_is_refused_with_how_to_save_it() {
    let file = r#"<mxfile><diagram name="Page-1" id="p">7VZNb5tAEP01HC2BwSE5Nk7SHhKpUg5tjitYw7awi5a1jfvrO8MuGLCdtpJ7qhDy7syb3fl482zP&gt;</diagram></mxfile>"#;
    let errors = errors(file);
    assert_eq!(errors.len(), 1);
    assert!(
        errors[0].contains("compressed page") && errors[0].contains("choose File, then Properties")
    );
}

#[test]
fn a_hostile_file_is_refused_before_it_is_read() {
    let doctype =
        r#"<?xml version="1.0"?><!DOCTYPE x [<!ENTITY e SYSTEM "file:///etc/passwd">]><mxfile/>"#;
    assert!(errors(doctype)[0].contains("declares a document type"));
    let many = format!("<mxfile>{}</mxfile>", "<a/>".repeat(MAX_ELEMENTS + 1));
    assert!(errors(&many)[0].contains("more than 50000 elements"));
}

#[test]
fn a_parent_that_does_not_exist_or_a_cycle_is_refused() {
    let orphan = r#"<mxCell id="a" vertex="1" parent="nowhere"><mxGeometry width="10" height="10" as="geometry"/></mxCell>"#;
    assert!(errors(&page(orphan))[0].contains("names the parent `nowhere`, which does not exist"));
    let cycle = r#"<mxCell id="a" vertex="1" parent="b"><mxGeometry width="10" height="10" as="geometry"/></mxCell>
<mxCell id="b" vertex="1" parent="a"><mxGeometry width="10" height="10" as="geometry"/></mxCell>"#;
    assert!(errors(&page(cycle))[0].contains("parents form a cycle"));
}

#[test]
fn numbers_past_the_limit_are_refused() {
    let far = r#"<mxCell id="a" vertex="1" parent="1"><mxGeometry x="2000000" width="10" height="10" as="geometry"/></mxCell>"#;
    assert!(errors(&page(far))[0].contains("not a number within"));
    let nan = r#"<mxCell id="a" vertex="1" parent="1"><mxGeometry x="NaN" width="10" height="10" as="geometry"/></mxCell>"#;
    assert!(errors(&page(nan))[0].contains("NaN"));
    let many: String = (0..=MAX_PARTS)
        .map(|i| vertex(&format!("v{i}"), "", "", 0, 0))
        .collect();
    assert!(errors(&page(&many))[0].contains("2001 shapes and lines"));
}

#[test]
fn an_id_shared_or_not_nameable_is_drawn_and_reported() {
    let cells = [
        vertex("a", "First", "", 0, 0),
        vertex("a", "Second", "", 200, 0),
        vertex("a b", "Spaced", "", 400, 0),
    ]
    .concat();
    let reading = read(&page(&cells), None);
    let parts = reading.placed.expect("drawn").parts;
    let addresses: Vec<&str> = parts.iter().map(|p| p.address.as_str()).collect();
    assert_eq!(addresses, ["a", "a~2", "cell~4"]);
    assert_eq!(reading.shared, ["a"]);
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
fn a_line_with_an_end_at_no_place_is_dropped() {
    let cells = [
        vertex("a", "A", "", 0, 0),
        r#"<mxCell id="ab" style="" edge="1" parent="1" source="a"><mxGeometry relative="1" as="geometry"/></mxCell>"#.to_owned(),
        r#"<mxCell id="ap" style="" edge="1" parent="1" source="a"><mxGeometry relative="1" as="geometry"><mxPoint x="300" y="25" as="targetPoint"/></mxGeometry></mxCell>"#.to_owned(),
    ]
    .concat();
    let parts = placed(&page(&cells)).parts;
    assert_eq!(parts.len(), 2);
    assert_eq!(parts[1].address, "ap");
    assert_eq!(parts[1].joins, None);
    assert_eq!(parts[1].route, [[200, 50], [600, 50]]);
    assert_eq!(
        dropped(&page(&cells)),
        ["an end that joins no shape and no point"]
    );
}

#[test]
fn the_same_file_gives_the_same_parts() {
    let cells = [
        vertex("a", "A", "ellipse;", 13, 7),
        vertex("b", "B", "rhombus;", 333, 211),
        r#"<mxCell id="ab" style="edgeStyle=orthogonalEdgeStyle;" edge="1" parent="1" source="a" target="b"><mxGeometry relative="1" as="geometry"><Array as="points"><mxPoint x="200" y="100"/></Array></mxGeometry></mxCell>"#.to_owned(),
    ]
    .concat();
    assert_eq!(read(&page(&cells), None), read(&page(&cells), None));
}
