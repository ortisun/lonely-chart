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

fn osi() -> (String, Value) {
    let source =
        std::fs::read_to_string(repository().join("examples/golden/osi-model/document.lcl"))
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

    // The first reveal names no duration and no easing: both are written in.
    let first = &plan["stories"][0]["scenes"][0]["steps"][0];
    assert_eq!(
        first,
        &serde_json::json!({
            "startMs": 0, "durationMs": 500, "easing": "ease-out",
            "action": "reveal", "targets": ["stack-title"]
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
