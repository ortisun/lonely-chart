//! The written plan of decision record 10: its JSON, and its schema kept in
//! `packages/contracts/plan.schema.json`.
//!
//! After a change to the form, write the schema again and review it with the change:
//! `LCL_WRITE_SCHEMA=1 cargo test -p lcl --test plan_json`.

use std::path::{Path, PathBuf};

use serde_json::Value;

fn repository() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../..")
}

#[test]
fn the_committed_schema_is_the_generated_one() {
    let file = repository().join("packages/contracts/plan.schema.json");
    let generated = lcl::lowering::plan_schema();
    if std::env::var_os("LCL_WRITE_SCHEMA").is_some() {
        std::fs::write(&file, &generated).expect("the schema is written");
    }
    let committed = std::fs::read_to_string(&file).unwrap_or_default();
    assert!(
        committed == generated,
        "packages/contracts/plan.schema.json differs from the types. Write it again with \
         LCL_WRITE_SCHEMA=1 cargo test -p lcl --test plan_json, and review the change."
    );
}

/// The form of a proposal, which the studio reads to accept one (decision record 49).
#[test]
fn the_committed_proposal_schema_is_the_generated_one() {
    let file = repository().join("packages/contracts/proposal.schema.json");
    let generated = lcl::transaction::proposal::schema();
    if std::env::var_os("LCL_WRITE_SCHEMA").is_some() {
        std::fs::write(&file, &generated).expect("the schema is written");
    }
    let committed = std::fs::read_to_string(&file).unwrap_or_default();
    assert!(
        committed == generated,
        "packages/contracts/proposal.schema.json differs from the types. Write it again with \
         LCL_WRITE_SCHEMA=1 cargo test -p lcl --test plan_json, and review the change."
    );
}

fn osi() -> (String, Value) {
    let source =
        std::fs::read_to_string(repository().join("examples/golden/osi-model/document.lcl.xml"))
            .expect("the golden presentation reads");
    let json = lcl::compile(&source)
        .plan
        .expect("the golden presentation has a plan")
        .to_json();
    let value = serde_json::from_str(&json).expect("the plan is JSON");
    (json, value)
}

#[test]
fn the_osi_plan_is_versioned_json_with_typed_values_and_its_defaults_written() {
    let (json, plan) = osi();
    assert_eq!(plan["plan"], 0);

    let hosts = &plan["views"][1];
    assert_eq!(hosts["id"], "hosts");
    assert_eq!(hosts["properties"]["size"], serde_json::json!([1920, 1080]));
    let message = hosts["appearances"]
        .as_array()
        .unwrap()
        .iter()
        .find(|appearance| appearance["name"] == "message")
        .expect("the message appears in hosts");
    assert_eq!(message["entity"], "message");
    assert_eq!(message["relation"], Value::Null);
    assert_eq!(message["properties"]["at"], serde_json::json!([560, 160]));

    // The first reveal names no duration and no easing: both are written in, with the path
    // of the action that wrote the step.
    let first = &plan["stories"][0]["scenes"][0]["steps"][0];
    assert_eq!(
        first,
        &serde_json::json!({
            "startMs": 0, "durationMs": 500, "easing": "ease-out",
            "action": "reveal", "targets": ["stack-title"],
            "source": "stories/main/scenes/seven-layers/actions/#1"
        })
    );

    // A morph carries what it matches and its form under reduced motion.
    let morph = &plan["stories"][0]["scenes"][1]["steps"][0];
    assert_eq!(morph["action"], "transition");
    assert_eq!(morph["effect"], "morph");
    assert_eq!(morph["matched"].as_array().unwrap().len(), 7);
    assert_eq!(
        morph["reduced"],
        serde_json::json!({"effect": "crossfade", "durationMs": 200, "highlight": morph["matched"]})
    );

    // A checkpoint inside a scene: after a reveal, a spotlight and two moves of 500 ms
    // each, then a `together` of 600 ms.
    let down = &plan["stories"][0]["scenes"][2];
    assert_eq!(
        down["checkpoints"],
        serde_json::json!([{"id": "segment-built", "atMs": 2600}])
    );

    // The same plan gives the same bytes.
    assert_eq!(json, osi().0);
    println!("the OSI plan is {} bytes of JSON", json.len());
}

#[test]
fn the_plan_carries_the_document_the_model_and_the_choices_the_player_needs() {
    let (_, plan) = osi();
    assert_eq!(plan["document"]["id"], "osi-model");
    assert_eq!(plan["document"]["language"], "en");
    assert_eq!(plan["model"]["entities"].as_array().unwrap().len(), 13);
    assert_eq!(plan["model"]["entities"][0]["title"], "Application");
    assert_eq!(plan["model"]["relations"][0]["from"], "tcp-ip-application");
    let packet = &plan["model"]["components"][0];
    assert_eq!(packet["initial"], "data");
    assert_eq!(
        packet["states"][1],
        serde_json::json!({"name": "segment", "text": "TCP | DATA"})
    );

    let source = std::fs::read_to_string(
        repository().join("tests/fixtures/valid/09-checkpoints-and-choices/document.lcl.xml"),
    )
    .unwrap();
    let plan: Value = serde_json::from_str(&lcl::compile(&source).plan.unwrap().to_json()).unwrap();
    let scenes = &plan["stories"][0]["scenes"];
    assert_eq!(
        scenes[0]["choices"],
        serde_json::json!([
            {"label": "What if the Pod fails?", "scene": "failure"},
            {"label": "Continue", "scene": "summary"}
        ])
    );
    assert_eq!(scenes[2]["fromCheckpoint"], "scheduling");
    assert_eq!(scenes[0]["fromCheckpoint"], Value::Null);
}
