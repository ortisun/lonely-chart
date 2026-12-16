//! The lowering pass: the scene description and the execution plan of a checked document.

use std::path::Path;

use lcl::lowering::{Action, DEFAULT_DURATION_MS, Easing, Effect, Plan, PropertyValue};

const HEAD: &str = "lcl: 1.0\ndocument:\n  id: example\n  title: An example\n";

/// The text of a fixture's document: `document.lcl.xml`, or `document.lcl` for a fixture
/// kept in YAML (`tests/fixtures/README.md`).
fn document_in(folder: &Path) -> std::io::Result<String> {
    std::fs::read_to_string(folder.join("document.lcl"))
        .or_else(|_| std::fs::read_to_string(folder.join("document.lcl.xml")))
}

fn fixture(name: &str) -> Plan {
    let folder = Path::new(env!("CARGO_MANIFEST_DIR"))
        .join("../../tests/fixtures/valid")
        .join(name);
    let source = document_in(&folder).expect("the fixture exists");
    let compilation = lcl::compile_in(&source, &lcl::resolution::Folder(folder));
    compilation.plan.expect("a valid fixture has a plan")
}

fn plan(source: &str) -> Plan {
    let compilation = lcl::compile(source);
    assert!(
        !compilation
            .diagnostics
            .iter()
            .any(|diagnostic| diagnostic.severity == lcl::Severity::Error),
        "{:?}",
        compilation.diagnostics
    );
    compilation.plan.expect("no error, so a plan")
}

#[test]
fn every_valid_fixture_has_a_plan_and_every_invalid_one_has_none() {
    let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../tests/fixtures");
    for (kind, has_plan) in [("valid", true), ("invalid", false)] {
        for folder in std::fs::read_dir(root.join(kind)).expect("the folder exists") {
            let folder = folder.expect("an entry").path();
            let Ok(source) = document_in(&folder) else {
                continue;
            };
            let compilation = lcl::compile_in(&source, &lcl::resolution::Folder(folder.clone()));
            assert_eq!(compilation.plan.is_some(), has_plan, "{}", folder.display());
        }
    }
}

#[test]
fn properties_take_the_order_of_the_schema_so_formatting_never_changes_a_plan() {
    // Found by the fuzzer: the same appearance with `shape` last gave other bytes than its
    // canonical form, where `shape` comes after `entity`.
    let written = format!(
        "{HEAD}model:\n  entities:\n    - id: wheel\nviews:\n  - id: main\n    kind: canvas\n    \
         background: \"#FAFAF7\"\n    size: [1920, 1080]\n    appearances:\n      - entity: wheel\n        \
         rotate: 45deg\n        at: [460, 440]\n        shape: ellipse\n"
    );
    let canonical = lcl::format::format(&written).expect("it formats");
    assert_ne!(written, canonical, "the test needs a text out of order");
    let json = |source: &str| serde_json::to_string(&plan(source)).expect("it is written");
    assert_eq!(json(&written), json(&canonical));
    let view = &plan(&written).views[0];
    let names = |properties: &[(String, PropertyValue)]| {
        properties
            .iter()
            .map(|(name, _)| name.clone())
            .collect::<Vec<_>>()
    };
    assert_eq!(names(&view.properties), ["size", "background"]);
    assert_eq!(
        names(&view.appearances[0].properties),
        ["shape", "at", "rotate"]
    );
}

#[test]
fn a_scene_that_names_its_view_starts_in_it() {
    // The first scene has no scene before it: only its own `view` says where it starts.
    let plan = fixture("05-morph-between-views");
    assert_eq!(plan.stories[0].scenes[0].view.as_deref(), Some("osi"));
    let plan = fixture("09-checkpoints-and-choices");
    assert_eq!(plan.stories[0].scenes[0].view.as_deref(), Some("cluster"));
}

#[test]
fn a_morph_matches_the_entities_both_views_show_and_otherwise_crossfades() {
    let plan = fixture("05-morph-between-views");
    let scenes = &plan.stories[0].scenes;
    assert_eq!(
        scenes[1].view.as_deref(),
        Some("osi"),
        "the view is carried from the scene before"
    );
    let Action::Transition {
        from,
        effect,
        matched,
        ..
    } = &scenes[1].steps[0].action
    else {
        panic!()
    };
    assert_eq!(
        (from.as_deref(), *effect, matched.len()),
        (Some("osi"), Effect::Morph, 7)
    );
    let Action::Transition {
        effect, matched, ..
    } = &scenes[2].steps[0].action
    else {
        panic!()
    };
    assert_eq!((*effect, matched.len()), (Effect::Crossfade, 0));
    assert_eq!(scenes[2].view.as_deref(), Some("tcp-ip"));
}

#[test]
fn actions_run_one_after_another_and_together_at_once() {
    let source = format!(
        "{HEAD}model:\n  entities:\n    - id: a\n    - id: b\nstories:\n  - id: main\n    scenes:\n      - id: one\n        actions:\n          - reveal: a\n          - together:\n              - hide: {{target: a, duration: 1s}}\n              - then:\n                  - wait: 200ms\n                  - reveal: {{target: b, duration: 300ms, easing: linear}}\n          - checkpoint: middle\n          - spotlight: b\n"
    );
    let scene = &plan(&source).stories[0].scenes[0];
    let timing: Vec<(u32, u32)> = scene
        .steps
        .iter()
        .map(|step| (step.start_ms, step.duration_ms))
        .collect();
    assert_eq!(
        timing,
        [
            (0, DEFAULT_DURATION_MS),
            (500, 1_000),
            (700, 300),
            (1_500, 500)
        ]
    );
    let easings: Vec<Easing> = scene.steps.iter().map(|step| step.easing).collect();
    assert_eq!(
        easings,
        [
            Easing::EaseOut,
            Easing::EaseIn,
            Easing::Linear,
            Easing::EaseInOut
        ]
    );
    assert_eq!(
        (scene.checkpoints[0].id.as_str(), scene.checkpoints[0].at_ms),
        ("middle", 1_500)
    );
    assert_eq!(scene.duration_ms, 2_000);
    // Each step names the action of the text that wrote it, a `wait` writing none.
    let sources: Vec<&str> = scene
        .steps
        .iter()
        .filter_map(|step| step.source.as_deref())
        .collect();
    assert_eq!(
        sources,
        [
            "stories/main/scenes/one/actions/#1",
            "stories/main/scenes/one/actions/#2/together/#1",
            "stories/main/scenes/one/actions/#2/together/#2/then/#2",
            "stories/main/scenes/one/actions/#4",
        ]
    );
}

#[test]
fn the_source_of_every_step_of_every_valid_fixture_and_golden_presentation_locates_its_action() {
    let repository = Path::new(env!("CARGO_MANIFEST_DIR")).join("../..");
    let folders = ["tests/fixtures/valid", "examples/golden"]
        .iter()
        .flat_map(|root| std::fs::read_dir(repository.join(root)).expect("the folder exists"));
    let mut steps = 0;
    for folder in folders {
        let folder = folder.expect("an entry").path();
        let Ok(source) = document_in(&folder) else {
            continue;
        };
        let Some(plan) = lcl::compile_in(&source, &lcl::resolution::Folder(folder.clone())).plan
        else {
            continue;
        };
        let session = lcl::transaction::Session::open(&source, None);
        // A story of a generated layer is not written in the author's document, so its steps
        // have no source there (decision record 34).
        let tree = lcl::parse(&source);
        let written_here = |story: &str| {
            tree.root
                .get("stories")
                .and_then(lcl::syntax::Node::items)
                .unwrap_or_default()
                .iter()
                .any(|item| {
                    item.get("id")
                        .and_then(lcl::syntax::Node::scalar)
                        .is_some_and(|id| id.value == story)
                })
        };
        for story in &plan.stories {
            if !written_here(&story.id) {
                assert!(
                    story
                        .scenes
                        .iter()
                        .flat_map(|scene| &scene.steps)
                        .all(|step| step.source.is_none()),
                    "{}: a step of the generated story `{}` names a source",
                    folder.display(),
                    story.id
                );
            }
        }
        for scene in plan
            .stories
            .iter()
            .filter(|story| written_here(&story.id))
            .flat_map(|story| &story.scenes)
        {
            for step in &scene.steps {
                let path = step
                    .source
                    .as_deref()
                    .expect("the compiler names every source");
                let span = session
                    .locate(path)
                    .unwrap_or_else(|| panic!("{}: {path} locates nothing", folder.display()));
                let written = &source[span.start..span.end];
                let json = serde_json::to_value(step).expect("a step is JSON");
                let name = json["action"]
                    .as_str()
                    .expect("an action has a name")
                    .to_owned();
                // A callout and a dive are written `open`, and their ends `close` (design 30,
                // decision 13).
                let hooked = match (name.as_str(), json["effect"].as_str()) {
                    ("open-hook", _) | (_, Some("dive")) => written.contains("<open"),
                    ("close-hook", _) | (_, Some("rise")) => written.contains("<close"),
                    _ => false,
                };
                assert!(
                    written.contains(&name) || written.contains("transition") || hooked,
                    "{}: {path} is `{written}`, not a `{name}`",
                    folder.display()
                );
                steps += 1;
            }
        }
    }
    assert!(steps > 200, "only {steps} steps were checked");
}

#[test]
fn a_scene_leads_to_its_choices_or_its_next_and_a_checkpoint_has_its_time() {
    let plan = fixture("09-checkpoints-and-choices");
    let next: Vec<(&str, Vec<&str>)> = plan.stories[0]
        .scenes
        .iter()
        .map(|scene| {
            (
                scene.id.as_str(),
                scene.next.iter().map(String::as_str).collect(),
            )
        })
        .collect();
    assert_eq!(
        next,
        [
            ("scheduling", vec!["failure", "summary"]),
            ("failure", vec!["summary"]),
            ("summary", vec![]),
        ]
    );
    let scheduling = &plan.stories[0].scenes[0];
    assert_eq!(scheduling.checkpoints[0].id, "pod-created");
    assert!(scheduling.checkpoints[0].at_ms <= scheduling.duration_ms);
}

#[test]
fn the_scene_description_keeps_each_appearance_by_its_name() {
    let plan = fixture("05-morph-between-views");
    let tcp_ip = &plan.views[1];
    let names: Vec<&str> = tcp_ip
        .appearances
        .iter()
        .map(|appearance| appearance.name.as_str())
        .collect();
    assert_eq!(
        names[..3],
        ["tcp-ip-application", "application", "presentation"]
    );
    assert_eq!(tcp_ip.appearances[0].entity, None);
    assert!(tcp_ip.appearances[1].properties.contains(&(
        "at".to_owned(),
        PropertyValue::List(vec![
            PropertyValue::Number(760.0),
            PropertyValue::Number(120.0)
        ])
    )));
}

#[test]
fn a_morph_taken_by_default_is_not_reported_and_an_unknown_view_is_left_to_the_player() {
    let source = format!(
        "{HEAD}views:\n  - id: first\n    kind: canvas\n  - id: second\n    kind: canvas\nstories:\n  - id: main\n    scenes:\n      - id: one\n        actions:\n          - transition: {{to: first}}\n          - transition: {{to: second}}\n"
    );
    let compilation = lcl::compile(&source);
    assert!(compilation.diagnostics.is_empty());
    let scene = &compilation.plan.expect("a plan").stories[0].scenes[0];
    let effects: Vec<(Option<&str>, Effect)> = scene
        .steps
        .iter()
        .map(|step| match &step.action {
            Action::Transition { from, effect, .. } => (from.as_deref(), *effect),
            other => panic!("{other:?}"),
        })
        .collect();
    assert_eq!(
        effects,
        [(None, Effect::Morph), (Some("first"), Effect::Crossfade)]
    );
}

#[test]
fn every_transition_has_a_reduced_form_in_which_nothing_moves() {
    use lcl::lowering::{REDUCED_DURATION_MS, Reduced};

    let osi = fixture("05-morph-between-views");
    let Action::Transition {
        matched, reduced, ..
    } = &osi.stories[0].scenes[1].steps[0].action
    else {
        panic!()
    };
    assert_eq!(
        reduced,
        &Reduced {
            effect: Effect::Crossfade,
            duration_ms: REDUCED_DURATION_MS,
            highlight: matched.clone()
        }
    );
    assert_eq!(
        reduced.highlight.len(),
        7,
        "the entities the morph moves are highlighted"
    );

    let cut = format!(
        "{HEAD}views:\n  - id: first\n    kind: canvas\n  - id: second\n    kind: canvas\nstories:\n  - id: main\n    scenes:\n      - id: one\n        view: first\n        actions:\n          - transition: {{to: second, effect: cut}}\n          - transition: {{to: first, effect: zoom}}\n"
    );
    let steps = &plan(&cut).stories[0].scenes[0].steps;
    let reduced: Vec<(Effect, u32)> = steps
        .iter()
        .map(|step| match &step.action {
            Action::Transition { reduced, .. } => (reduced.effect, reduced.duration_ms),
            other => panic!("{other:?}"),
        })
        .collect();
    assert_eq!(
        reduced,
        [(Effect::Cut, 0), (Effect::Crossfade, REDUCED_DURATION_MS)]
    );
}
