//! Automatic layout as lowering writes it into the plan (design 8): the boxes of a canvas
//! view that write no `at` take a place, the others keep theirs, and the places do not
//! depend on anything but the view.

use std::fmt::Write as _;
use std::path::{Path, PathBuf};

use lcl::lowering::{Appearance, Placed, Plan};

fn repository() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../..")
}

/// The text of a fixture's document: `document.lcl.xml`, or `document.lcl` for a fixture
/// kept in YAML (`tests/fixtures/README.md`).
fn document_in(folder: &Path) -> std::io::Result<String> {
    std::fs::read_to_string(folder.join("document.lcl"))
        .or_else(|_| std::fs::read_to_string(folder.join("document.lcl.xml")))
}

/// A valid fixture in YAML, the spelling the edits of these tests are written in: a fixture
/// written in XML is converted first.
fn fixture(name: &str) -> String {
    let source = document_in(&repository().join("tests/fixtures/valid").join(name))
        .expect("the fixture reads");
    match lcl::Syntax::of_text(&source) {
        lcl::Syntax::Yaml => source,
        lcl::Syntax::Xml => lcl::convert::convert(&source, lcl::Syntax::Xml, lcl::Syntax::Yaml)
            .expect("the fixture is written in YAML"),
    }
}

fn plan(source: &str) -> Plan {
    lcl::compile(source).plan.expect("the document has a plan")
}

fn appearance<'p>(plan: &'p Plan, name: &str) -> &'p Appearance {
    plan.views[0]
        .appearances
        .iter()
        .find(|appearance| appearance.name == name)
        .expect("the appearance is in the first view")
}

fn placed(plan: &Plan, name: &str) -> Placed {
    appearance(plan, name)
        .placed
        .clone()
        .expect("the box is placed")
}

#[test]
fn a_control_loop_stands_in_one_column_with_the_scheduler_beside_it() {
    let plan = plan(&fixture("55-automatic-layout"));
    let x = |name| placed(&plan, name).at[0];
    let y = |name| placed(&plan, name).at[1];
    // Desired, then Compare, Act and Observe, one column top down: the loop reads as written.
    assert_eq!(x("desired"), x("compare"));
    assert_eq!(x("compare"), x("act"));
    assert_eq!(x("act"), x("observe"));
    assert!(y("desired") < y("compare") && y("compare") < y("act") && y("act") < y("observe"));
    // The scheduler and its node are a part of their own, to the right, then the legend.
    assert!(x("scheduler") > x("desired"));
    assert!(y("scheduler") < y("node"));
    assert!(x("legend") > x("scheduler"));
    // Its own size is kept; a box without one gets the default.
    assert_eq!(placed(&plan, "scheduler").size, [240, 80]);
    assert_eq!(placed(&plan, "desired").size, lcl::lowering::DEFAULT_SIZE);
    // A relation is not a box.
    assert!(appearance(&plan, "reads").placed.is_none());
    // The drawing stands in the middle of the view of 1920 by 1080.
    assert_eq!(placed(&plan, "desired").at, [600, 260]);
}

#[test]
fn a_view_laid_out_to_the_right_keeps_the_box_its_author_placed() {
    let plan = plan(&fixture("56-layout-to-the-right"));
    let at = |name| placed(&plan, name).at;
    assert_eq!(at("source")[1], at("release")[1]);
    assert!(at("source")[0] < at("build")[0] && at("build")[0] < at("test")[0]);
    let note = appearance(&plan, "note");
    assert!(note.placed.is_none(), "a box that writes `at` keeps it");
}

#[test]
fn giving_one_box_a_place_moves_none_of_the_others() {
    let source = fixture("55-automatic-layout");
    let before = plan(&source);
    let pinned = source.replace(
        "      - {entity: act, shape: rectangle}",
        "      - {entity: act, shape: rectangle, at: [100, 100]}",
    );
    assert_ne!(pinned, source);
    let after = plan(&pinned);
    assert!(appearance(&after, "act").placed.is_none());
    for name in [
        "desired",
        "observe",
        "compare",
        "scheduler",
        "node",
        "legend",
    ] {
        assert_eq!(placed(&before, name), placed(&after, name), "{name}");
    }
}

#[test]
fn a_view_whose_boxes_all_write_at_is_not_laid_out() {
    let source =
        std::fs::read_to_string(repository().join("examples/golden/osi-model/document.lcl.xml"))
            .expect("the golden presentation reads");
    let plan = plan(&source);
    for view in &plan.views {
        assert!(
            view.appearances
                .iter()
                .all(|appearance| appearance.placed.is_none())
        );
    }
}

#[test]
fn past_the_limit_the_boxes_go_on_a_grid_with_a_warning() {
    let count = lcl::layout::MOST_BOXES + 1;
    let mut source =
        String::from("lcl: 1.0\ndocument: {id: many, title: Many}\nmodel:\n  entities:\n");
    for i in 0..count {
        let _ = writeln!(source, "    - {{id: e{i}}}");
    }
    source.push_str("views:\n  - id: all\n    kind: canvas\n    appearances:\n");
    for i in 0..count {
        let _ = writeln!(source, "      - {{entity: e{i}}}");
    }
    let compiled = lcl::compile(&source);
    let warnings: Vec<_> = compiled
        .diagnostics
        .iter()
        .filter(|diagnostic| diagnostic.code == "LCL-L004")
        .collect();
    assert_eq!(warnings.len(), 1);
    assert_eq!(
        warnings[0].message,
        "This view has 501 boxes to lay out, more than the 500 that automatic layout arranges as a graph, so they are placed on a grid in the order written. Give some of them `at`, or split the view."
    );
    let plan = compiled.plan.expect("a warning leaves the plan");
    assert_eq!(placed(&plan, "e0").at, [40, 40]);
    assert_eq!(placed(&plan, "e1").at, [280, 40]);
}

#[test]
fn the_same_document_gives_the_same_plan_every_time() {
    let source = fixture("55-automatic-layout");
    let first = plan(&source).to_json();
    for _ in 0..50 {
        assert_eq!(plan(&source).to_json(), first);
    }
}
