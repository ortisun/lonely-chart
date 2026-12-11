//! The golden presentations of `examples/golden/` compile without a diagnostic, and their
//! plans hold what each story is for.

use std::path::Path;

use lcl::lowering::{Action, Effect, Plan};

fn golden(name: &str) -> Plan {
    let file = Path::new(env!("CARGO_MANIFEST_DIR"))
        .join("../../examples/golden")
        .join(name)
        .join("document.lcl");
    let source = std::fs::read_to_string(&file).expect("the golden presentation reads");
    let compilation = lcl::compile(&source);
    assert!(
        compilation.diagnostics.is_empty(),
        "{name}: {:?}",
        compilation.diagnostics
    );
    compilation
        .plan
        .expect("a document without diagnostics has a plan")
}

#[test]
fn the_osi_model_plays_its_three_objectives() {
    let plan = golden("osi-model");
    let story = &plan.stories[0];
    let scenes: Vec<&str> = story.scenes.iter().map(|scene| scene.id.as_str()).collect();
    assert_eq!(
        scenes,
        [
            "seven-layers",
            "two-hosts",
            "down-the-sender",
            "across-the-cable",
            "up-the-receiver",
            "what-tcp-ip-implements"
        ]
    );

    // Both transitions morph the seven layers, the one model behind every view.
    let layers = [
        "application",
        "presentation",
        "session",
        "transport",
        "network",
        "data-link",
        "physical",
    ];
    let morphs: Vec<&Vec<String>> = story
        .scenes
        .iter()
        .flat_map(|scene| &scene.steps)
        .filter_map(|step| match &step.action {
            Action::Transition {
                effect: Effect::Morph,
                matched,
                ..
            } => Some(matched),
            _ => None,
        })
        .collect();
    assert_eq!(morphs.len(), 2);
    for matched in morphs {
        assert_eq!(matched, &layers.map(str::to_owned));
    }

    // The packet is the component of the library `networking`, the only one in the plan.
    let components: Vec<&str> = plan
        .model
        .components
        .iter()
        .map(|c| c.id.as_str())
        .collect();
    assert_eq!(components, ["networking.packet"]);
    let message = plan.model.entities.iter().find(|e| e.id == "message");
    assert_eq!(
        message.and_then(|e| e.component.as_deref()),
        Some("networking.packet")
    );

    // The packet gains a header at each layer on the way down and loses it on the way up.
    let states: Vec<&str> = story
        .scenes
        .iter()
        .flat_map(|scene| &scene.steps)
        .filter_map(|step| match &step.action {
            Action::SetState { state, .. } => Some(state.as_str()),
            _ => None,
        })
        .collect();
    assert_eq!(
        states,
        [
            "segment", "datagram", "frame", "bits", "frame", "datagram", "segment", "data"
        ]
    );

    let lengths: Vec<u32> = story.scenes.iter().map(|scene| scene.duration_ms).collect();
    println!(
        "scene lengths in milliseconds: {lengths:?}, in all {}",
        lengths.iter().sum::<u32>()
    );
}
