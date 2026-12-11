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
