//! The semantic pass on its own: states along a story, cycles of signals, reachable scenes.

const HEAD: &str = "lcl: 1.0\ndocument:\n  id: example\n  title: An example\n";
const PACKET: &str = "components:\n  - id: packet\n    initial: data\n    states:\n      - {name: data}\n      - {name: segment}\n      - {name: frame}\n    transitions:\n      - {from: data, to: segment}\n      - {from: segment, to: frame}\nmodel:\n  entities:\n    - {id: message, component: packet}\n";

/// The codes of the semantic pass and those before it. These documents act on entities that
/// no view shows, which the didactic pass reports and this test does not look at.
fn codes(source: &str) -> Vec<&'static str> {
    lcl::check(source)
        .iter()
        .map(|diagnostic| diagnostic.code)
        .filter(|code| !code.starts_with("LCL-D"))
        .collect()
}

fn story(scenes: &str) -> String {
    format!("{HEAD}{PACKET}stories:\n  - id: main\n    scenes:\n{scenes}")
}

#[test]
fn a_state_is_carried_from_one_scene_to_the_next() {
    let allowed = story(
        "      - id: one\n        actions:\n          - set-state: {target: message, state: segment}\n      - id: two\n        actions:\n          - set-state: {target: message, state: frame}\n",
    );
    assert!(codes(&allowed).is_empty());
    let skipped = allowed.replace("state: segment}", "state: data}");
    assert_eq!(codes(&skipped), ["LCL-V001"]);
}

#[test]
fn a_state_that_depends_on_a_choice_is_not_checked() {
    let source = story(
        "      - id: start\n        choices:\n          - {label: Go on, scene: ahead}\n          - {label: Stay, scene: end}\n      - id: ahead\n        actions:\n          - set-state: {target: message, state: segment}\n        next: end\n      - id: end\n        actions:\n          - set-state: {target: message, state: frame}\n",
    );
    // At `end`, the message is `data` after one choice and `segment` after the other.
    assert!(codes(&source).is_empty());
}

#[test]
fn a_scene_from_a_checkpoint_starts_where_that_scene_ended() {
    let source = story(
        "      - id: one\n        actions:\n          - set-state: {target: message, state: segment}\n        next: three\n      - id: two\n      - id: three\n        from-checkpoint: one\n        actions:\n          - set-state: {target: message, state: frame}\n",
    );
    assert_eq!(
        codes(&source),
        ["LCL-V003"],
        "only `two` is unreachable; `three` starts at `segment`"
    );
}

#[test]
fn a_longer_cycle_and_a_signal_that_reads_itself_are_refused() {
    let three = format!(
        "{HEAD}model:\n  signals:\n    - {{id: a, value: =b + 1}}\n    - {{id: b, value: =c + 1}}\n    - {{id: c, value: =a + 1}}\n    - {{id: d, value: =d * 2}}\n    - {{id: e, value: =a + 1}}\n"
    );
    let diagnostics = lcl::check(&three);
    assert_eq!(diagnostics.len(), 2);
    assert_eq!(
        diagnostics[0].message,
        "`a`, `b` and `c` read each other in a circle. Give one of them a value that does not read the next."
    );
    assert_eq!(diagnostics[0].related.len(), 2);
    assert_eq!(
        diagnostics[1].message,
        "`d` is defined by itself. Give `d` a value that does not read it."
    );
}

#[test]
fn a_story_reaches_its_scenes_through_next_choices_and_order() {
    let source = format!(
        "{HEAD}stories:\n  - id: main\n    scenes:\n      - id: one\n        choices:\n          - {{label: A, scene: three}}\n      - id: two\n      - id: three\n"
    );
    let diagnostics = lcl::check(&source);
    assert_eq!(diagnostics.len(), 1);
    assert!(diagnostics[0].message.contains("`two`"));
}
