//! The golden presentations of `examples/golden/` compile without an error or a warning,
//! give only the infos each one names, and their plans hold what each story is for. Each is
//! compiled in its folder, so the files its views name are read, as `lonely-chart` reads them.

use std::path::Path;

use lcl::lowering::{Action, Effect, HookKind, Plan};

/// Compile a golden presentation, which gives no error, no warning, and only the `infos`
/// named, each with the reason the story accepts it.
fn golden(name: &str, infos: &[&str]) -> Plan {
    let file = Path::new(env!("CARGO_MANIFEST_DIR"))
        .join("../../examples/golden")
        .join(name)
        .join("document.lcl.xml");
    let source = std::fs::read_to_string(&file).expect("the golden presentation reads");
    let folder = lcl::resolution::Folder(file.parent().expect("a folder").to_path_buf());
    let compilation = lcl::compile_in(&source, &folder);
    let codes: Vec<&str> = compilation
        .diagnostics
        .iter()
        .map(|diagnostic| diagnostic.code)
        .collect();
    assert_eq!(codes, infos, "{name}: {:?}", compilation.diagnostics);
    assert!(
        compilation
            .diagnostics
            .iter()
            .all(|diagnostic| diagnostic.severity == lcl::diagnostic::Severity::Info),
        "{name}"
    );
    compilation
        .plan
        .expect("a document without diagnostics has a plan")
}

#[test]
fn the_osi_model_plays_its_three_objectives() {
    let plan = golden("osi-model", &[]);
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

#[test]
#[allow(clippy::too_many_lines)]
fn kubernetes_internals_drills_down_and_returns_from_its_branches() {
    let plan = golden(
        "kubernetes-internals",
        // The objective `recovery` is met on the branches, which a viewer may skip with
        // "Continue": the story makes failure a choice, and the didactic pass says so.
        &["LCL-D002"],
    );
    let story = &plan.stories[0];
    let scenes: Vec<&str> = story.scenes.iter().map(|scene| scene.id.as_str()).collect();
    assert_eq!(
        scenes,
        [
            "the-control-plane",
            "the-nodes",
            "you-ask",
            "the-control-loop",
            "scheduling",
            "how-the-scheduler-chooses",
            "into-a-node",
            "into-a-pod",
            "a-container-crashes",
            "a-node-is-lost",
            "every-part-is-a-loop",
            "the-whole-path"
        ]
    );

    // The drill-down: from the cluster to one node, then to one of its Pods, each a morph
    // that keeps the Pod web-2.
    let views: Vec<(&str, &[String])> = story
        .scenes
        .iter()
        .flat_map(|scene| &scene.steps)
        .filter_map(|step| match &step.action {
            Action::Transition {
                to,
                effect: Effect::Morph,
                matched,
                ..
            } => Some((to.as_str(), matched.as_slice())),
            _ => None,
        })
        .collect();
    let order: Vec<&str> = views.iter().map(|(to, _)| *to).collect();
    assert_eq!(
        order,
        [
            "loop", "cluster", "choosing", "cluster", "node", "pod", "cluster", "loop"
        ]
    );
    for (to, matched) in &views[4..6] {
        assert!(matched.iter().any(|entity| entity == "web-2"), "{to}");
    }
    // The Pod web-1 morphs from the cluster into the Mermaid flowchart, and back.
    assert_eq!(views[2].1, ["web-1".to_owned()]);
    assert_eq!(views[3].1, ["web-1".to_owned()]);

    // The two Mermaid views are drawn from their files: every part is an appearance, the
    // parts the document names start hidden, and the others are the backdrop.
    let view = |id: &str| {
        plan.views
            .iter()
            .find(|view| view.id == id)
            .expect("the view exists")
    };
    let parts = |id: &str| -> Vec<(String, bool)> {
        view(id)
            .appearances
            .iter()
            .map(|a| {
                let part = a.part.as_ref().expect("a part of the file");
                (format!("{} {}", part.kind, part.address), part.backdrop)
            })
            .collect()
    };
    let choosing = parts("choosing");
    assert_eq!(choosing.len(), 11);
    assert_eq!(choosing.iter().filter(|(_, backdrop)| *backdrop).count(), 5);
    assert_eq!(choosing[2], ("node left".to_owned(), false));
    let apply = parts("apply");
    assert_eq!(apply.len(), 16);
    assert!(apply.iter().all(|(_, backdrop)| !backdrop));
    let stores = view("apply")
        .appearances
        .iter()
        .find(|a| a.relation.as_deref() == Some("stores"))
        .and_then(|a| a.part.as_ref())
        .expect("the relation stores is a message");
    assert_eq!(stores.address, "api>etcd");
    assert_eq!(stores.text.as_deref(), Some("store the Deployment"));

    // A branch for a failure and a return to the checkpoint at the end of "Into a Pod".
    let scene = |id: &str| {
        story
            .scenes
            .iter()
            .find(|scene| scene.id == id)
            .expect("the scene exists")
    };
    let into = scene("into-a-pod");
    let offered: Vec<&str> = into.choices.iter().map(|c| c.scene.as_str()).collect();
    assert_eq!(
        offered,
        [
            "a-container-crashes",
            "a-node-is-lost",
            "every-part-is-a-loop"
        ]
    );
    for branch in [scene("a-container-crashes"), scene("a-node-is-lost")] {
        assert_eq!(branch.next, ["every-part-is-a-loop"]);
    }
    assert_eq!(
        scene("every-part-is-a-loop").from_checkpoint.as_deref(),
        Some("into-a-pod")
    );

    // The Pods and their containers are components of the library `kubernetes`.
    let components: Vec<&str> = plan
        .model
        .components
        .iter()
        .map(|c| c.id.as_str())
        .collect();
    assert_eq!(components, ["kubernetes.pod", "kubernetes.container"]);

    // The crashed container goes through the states the kubelet reports.
    let crash: Vec<&str> = scene("a-container-crashes")
        .steps
        .iter()
        .filter_map(|step| match &step.action {
            Action::SetState { state, .. } => Some(state.as_str()),
            _ => None,
        })
        .collect();
    assert_eq!(crash, ["terminated", "waiting", "running"]);

    let lengths: Vec<u32> = story.scenes.iter().map(|scene| scene.duration_ms).collect();
    println!(
        "scene lengths in milliseconds: {lengths:?}, in all {}",
        lengths.iter().sum::<u32>()
    );
}

#[test]
fn the_refund_journey_dives_from_a_sketch_into_its_process_and_rises_back() {
    let plan = golden("refund-journey", &[]);
    let story = &plan.stories[0];
    let scenes: Vec<&str> = story.scenes.iter().map(|scene| scene.id.as_str()).collect();
    assert_eq!(
        scenes,
        [
            "the-journey",
            "two-endings",
            "the-refund-page",
            "the-services",
            "into-the-process",
            "inside-the-check",
            "the-payment",
            "back-to-the-sketch"
        ]
    );

    // One drawing of each tool: the sketch in Excalidraw, the services in Draw.io, the
    // process in BPMN with the diagrams of its two collapsed subprocesses.
    let kinds: Vec<(&str, &str)> = plan
        .views
        .iter()
        .map(|view| (view.id.as_str(), view.kind.as_str()))
        .collect();
    assert_eq!(
        &kinds[..3],
        [
            ("journey", "excalidraw"),
            ("behind-the-page", "drawio"),
            ("process", "bpmn")
        ]
    );

    // The sketch's tags open a picture, a drawing and a dive.
    let journey = plan
        .views
        .iter()
        .find(|view| view.id == "journey")
        .expect("the sketch");
    let hooks: Vec<(&str, HookKind, &str)> = journey
        .hooks
        .iter()
        .map(|hook| (hook.id.as_str(), hook.kind, hook.target.as_str()))
        .collect();
    assert_eq!(
        hooks,
        [
            ("the-page", HookKind::Image, "screens/refund-page.png"),
            ("the-services", HookKind::View, "behind-the-page"),
            ("into-the-process", HookKind::Dive, "process")
        ]
    );

    // The dives go two levels under the process, by the subprocesses' own diagrams, and the
    // rises come back the same way to the sketch.
    let moves: Vec<(Effect, &str)> = story
        .scenes
        .iter()
        .flat_map(|scene| &scene.steps)
        .filter_map(|step| match &step.action {
            Action::Transition { to, effect, .. } => Some((*effect, to.as_str())),
            _ => None,
        })
        .collect();
    let process = |name: &str| format!("process.{name}");
    let (check, photos) = (process("SubProcess_return"), process("SubProcess_photos"));
    assert_eq!(
        moves,
        [
            (Effect::Dive, "process"),
            (Effect::Dive, check.as_str()),
            (Effect::Dive, photos.as_str()),
            (Effect::Rise, check.as_str()),
            (Effect::Rise, "process"),
            (Effect::Rise, "journey")
        ]
    );

    // The callouts opened in the sketch: the picture of the page, then the services.
    let opened: Vec<&str> = story
        .scenes
        .iter()
        .flat_map(|scene| &scene.steps)
        .filter_map(|step| match &step.action {
            Action::OpenHook { hook, .. } => Some(hook.as_str()),
            _ => None,
        })
        .collect();
    assert_eq!(opened, ["the-page", "the-services"]);

    let lengths: Vec<u32> = story.scenes.iter().map(|scene| scene.duration_ms).collect();
    println!(
        "scene lengths in milliseconds: {lengths:?}, in all {}",
        lengths.iter().sum::<u32>()
    );
}
