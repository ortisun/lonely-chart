//! The JSON Schema of what discovery writes beside a layer, kept in
//! `packages/contracts/discovery.schema.json`.
//!
//! After a change to the inventory, write the schema again and review it with the change:
//! `LCL_WRITE_SCHEMA=1 cargo test -p lcl-discover --test schema`.

use std::path::Path;

#[test]
fn the_committed_schema_is_the_generated_one() {
    let file = Path::new(env!("CARGO_MANIFEST_DIR"))
        .join("../../packages/contracts/discovery.schema.json");
    let generated = lcl_discover::schema();
    if std::env::var_os("LCL_WRITE_SCHEMA").is_some() {
        std::fs::write(&file, &generated).expect("the schema is written");
    }
    let committed = std::fs::read_to_string(&file).unwrap_or_default();
    assert!(
        committed == generated,
        "packages/contracts/discovery.schema.json differs from the types. Write it again with \
         LCL_WRITE_SCHEMA=1 cargo test -p lcl-discover --test schema, and review the change."
    );
}
