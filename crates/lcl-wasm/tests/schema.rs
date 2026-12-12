//! The JSON Schema of the compiler's answers, kept in `packages/contracts/compiler.schema.json`.
//!
//! After a change to the answers, write the schema again and review it with the change:
//! `LCL_WRITE_SCHEMA=1 cargo test -p lcl-wasm --test schema`.

use std::path::Path;

#[test]
fn the_committed_schema_is_the_generated_one() {
    let file =
        Path::new(env!("CARGO_MANIFEST_DIR")).join("../../packages/contracts/compiler.schema.json");
    let generated = lcl_wasm::compiler_schema();
    if std::env::var_os("LCL_WRITE_SCHEMA").is_some() {
        std::fs::write(&file, &generated).expect("the schema is written");
    }
    let committed = std::fs::read_to_string(&file).unwrap_or_default();
    assert!(
        committed == generated,
        "packages/contracts/compiler.schema.json differs from the types. Write it again with \
         LCL_WRITE_SCHEMA=1 cargo test -p lcl-wasm --test schema, and review the change."
    );
}

/// The drawer's drawing has a schema of its own name; its form is the plan's.
#[test]
fn the_offered_drawing_has_the_form_of_the_plans() {
    let plan: serde_json::Value =
        serde_json::from_str(&lcl::lowering::plan_schema()).expect("JSON");
    let answers: serde_json::Value =
        serde_json::from_str(&lcl_wasm::compiler_schema()).expect("JSON");
    let properties = |schema: &serde_json::Value, name: &str| {
        let mut keys: Vec<String> = schema["$defs"][name]["properties"]
            .as_object()
            .unwrap_or_else(|| panic!("the schema defines {name}"))
            .keys()
            .cloned()
            .collect();
        keys.sort();
        keys
    };
    assert_eq!(
        properties(&plan, "Drawing"),
        properties(&answers, "OfferedDrawing")
    );
    assert_eq!(
        properties(&plan, "AssetPath"),
        properties(&answers, "OfferedPath")
    );
    assert_eq!(
        properties(&plan, "Mark"),
        properties(&answers, "OfferedMark")
    );
    assert_eq!(
        properties(&plan, "Badge"),
        properties(&answers, "OfferedBadge")
    );
}
