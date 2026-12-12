//! The didactic pass on its own: objectives, new things in a scene, and what is shown before
//! it is used, along every path of a story.

use std::fmt::Write as _;

use lcl::diagnostic::Severity;

const HEAD: &str = "lcl: 1.0\ndocument:\n  id: example\n  title: An example\n";

/// A model of `count` entities `e1`, `e2`, ..., each drawn in the view `main`, with the
/// entities and the story given.
fn document(count: usize, extra: &str, story: &str) -> String {
    let (mut entities, mut appearances) = (String::new(), String::new());
    for n in 1..=count {
        let _ = writeln!(entities, "    - {{id: e{n}}}");
        let _ = writeln!(appearances, "      - {{entity: e{n}, shape: rectangle}}");
    }
    format!(
        "{HEAD}model:\n  entities:\n{entities}{extra}views:\n  - id: main\n    kind: canvas\n    layout: down\n    appearances:\n{appearances}stories:\n  - id: story\n    scenes:\n{story}"
    )
}

fn codes(source: &str) -> Vec<&'static str> {
    lcl::check(source).iter().map(|d| d.code).collect()
}

fn reveal_all(count: usize) -> String {
    let names: Vec<String> = (1..=count).map(|n| format!("e{n}")).collect();
    format!(
        "      - id: one\n        view: main\n        actions:\n          - reveal: [{}]\n",
        names.join(", ")
    )
}

#[test]
fn a_scene_may_show_seven_new_things_and_not_eight() {
    assert!(codes(&document(7, "", &reveal_all(7))).is_empty());
    assert_eq!(codes(&document(8, "", &reveal_all(8))), ["LCL-D004"]);
}

#[test]
fn what_was_met_before_is_not_new_again_after_a_hide() {
    let story = format!(
        "{}          - hide: [e1, e2, e3, e4]\n      - id: two\n        actions:\n          - reveal: [e1, e2, e3, e4, e8, e9]\n",
        reveal_all(7)
    );
    // `two` shows six things again, of which only e8 and e9 are new.
    assert!(codes(&document(9, "", &story)).is_empty());
}

#[test]
fn entities_of_one_component_revealed_together_count_once() {
    let components =
        "components:\n  - id: pod\n    initial: running\n    states:\n      - {name: running}\n";
    let mut source = document(
        6,
        "    - {id: p1, component: pod}\n    - {id: p2, component: pod}\n    - {id: p3, component: pod}\n",
        "      - id: one\n        view: main\n        actions:\n          - reveal: [e1, e2, e3, e4, e5, e6, p1, p2, p3]\n",
    );
    source = source.replace("model:\n", &format!("{components}model:\n"));
    source = source.replace(
        "stories:",
        "      - {entity: p1, shape: rectangle}\n      - {entity: p2, shape: rectangle}\n      - {entity: p3, shape: rectangle}\nstories:",
    );
    // Six entities and one kind of Pod make seven.
    assert!(codes(&source).is_empty(), "{:?}", lcl::check(&source));
}

#[test]
fn an_action_on_something_hidden_or_faded_out_is_reported() {
    let story = "      - id: one\n        view: main\n        actions:\n          - reveal: [e1, e2]\n          - hide: e1\n          - spotlight: e1\n          - fade: {target: e2, to: 0}\n          - move: {target: e2, to: [10, 10]}\n";
    let diagnostics = lcl::check(&document(2, "", story));
    let codes: Vec<&str> = diagnostics.iter().map(|d| d.code).collect();
    assert_eq!(codes, ["LCL-D005", "LCL-D005"]);
    assert!(diagnostics[0].message.starts_with("The spotlight on `e1`"));
    assert!(diagnostics[1].message.starts_with("The move of `e2`"));
}

#[test]
fn a_target_qualified_by_its_view_is_the_same_appearance() {
    let story = "      - id: one\n        view: main\n        actions:\n          - reveal: main/e1\n          - spotlight: [e1, main/e1]\n          - zoom: {target: main/e2}\n";
    assert_eq!(codes(&document(2, "", story)), ["LCL-D006"]);
}

#[test]
fn a_scene_from_a_checkpoint_sees_what_that_scene_showed() {
    // The branch `two` hides e1, and `three` starts from the end of `one`, where e1 is shown,
    // whichever way the viewer came.
    let story = "      - id: one\n        view: main\n        actions:\n          - reveal: e1\n        choices:\n          - {label: Branch, scene: two}\n          - {label: Go on, scene: three}\n      - id: two\n        actions:\n          - hide: e1\n        next: three\n      - id: three\n        from-checkpoint: one\n        actions:\n          - spotlight: e1\n";
    assert!(codes(&document(1, "", story)).is_empty());
    // Without the checkpoint, e1 is hidden on the path through `two`.
    let diagnostics = lcl::check(&document(
        1,
        "",
        &story.replace("        from-checkpoint: one\n", ""),
    ));
    assert_eq!(diagnostics.len(), 1);
    assert!(
        diagnostics[0]
            .message
            .contains("on some of the paths that lead here"),
        "{}",
        diagnostics[0].message
    );
}

#[test]
fn a_story_without_objectives_gets_no_finding_about_them() {
    let story = "      - id: one\n        view: main\n        actions:\n          - reveal: e1\n";
    assert!(codes(&document(1, "", story)).is_empty());
}

#[test]
fn every_didactic_finding_is_a_warning_or_an_info() {
    let story = "    objectives:\n      - {id: never, statement: Never met}\n    scenes:\n      - id: one\n        view: main\n        actions:\n          - spotlight: e1\n";
    let source = document(1, "", "").replace("    scenes:\n", story);
    let diagnostics = lcl::check(&source);
    assert!(!diagnostics.is_empty());
    for diagnostic in &diagnostics {
        assert!(diagnostic.code.starts_with("LCL-D"), "{diagnostic:?}");
        assert_ne!(diagnostic.severity, Severity::Error, "{diagnostic:?}");
    }
    // The plan is still given: a story that teaches badly plays.
    assert!(lcl::compile(&source).plan.is_some());
}
