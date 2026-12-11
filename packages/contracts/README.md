# Contracts

The forms that cross a boundary between the compiler and the parts written in TypeScript.
Every file here is generated: never edit one by hand
([the monorepo, rule 7](../../docs/architecture/monorepo.md#the-rules)).

| File | What it is | How it is made |
|---|---|---|
| `plan.schema.json` | The JSON Schema of the written plan, version 0 of the form ([decision record 10](../../docs/architecture/decisions/0010-the-compiled-plan-is-versioned-json-generated-from-the-rust-types.md)) | Generated from the Rust types of `crates/lcl/src/lowering/` by `lcl::lowering::plan_schema` |

After a change to the types of the plan, write the schema again and review it with the
change:

```bash
LCL_WRITE_SCHEMA=1 cargo test -p lcl --test plan_json
```

Without the variable, the same test fails when the file differs from the types.

The TypeScript types, generated from this schema, arrive with the player of milestone 1.
[The plan](../../docs/reference/plan.md) explains every key.
