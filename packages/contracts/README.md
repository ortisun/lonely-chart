# Contracts

The forms that cross a boundary between the compiler and the parts written in TypeScript.
Every file here is generated: never edit one by hand
([the monorepo, rule 7](../../docs/architecture/monorepo.md#the-rules)).

| File | What it is | How it is made |
|---|---|---|
| `plan.schema.json` | The JSON Schema of the written plan, version 0 of the form ([decision record 10](../../docs/architecture/decisions/0010-the-compiled-plan-is-versioned-json-generated-from-the-rust-types.md)) | Generated from the Rust types of `crates/lcl/src/lowering/` by `lcl::lowering::plan_schema` |
| `src/plan.ts` | The TypeScript types of the plan, exported by `@lonely-chart/contracts` | Generated from `plan.schema.json` by `scripts/generate.mjs`, with json-schema-to-typescript 16.0.0 (MIT) |
| `lcl-1.0.xsd` | The XSD of LCL 1.0: the normative contract of a document in XML, which editors and `xmllint` read through `xsi:schemaLocation` ([decision record 37](../../docs/architecture/decisions/0037-xml-is-the-primary-syntax-of-lcl-and-its-xsd-the-normative-contract.md), [the XML spelling](../../docs/reference/xml.md)) | Generated from the schema of `crates/lcl/src/schema/definition.rs` by `lcl::xml::xsd` |

After a change to the types of the plan, write the schema again and review it with the
change:

```bash
LCL_WRITE_SCHEMA=1 cargo test -p lcl --test plan_json
```

Without the variable, the same test fails when the file differs from the types. Then write
the TypeScript types again from the schema:

```bash
pnpm contracts
```

`pnpm contracts:check`, which `make check` runs, fails when `src/plan.ts` differs from what
the schema gives. The generator writes the actions of a step as a second type, `Step1`,
which `Step` includes, and repeats a few types with a final `1` (`Document1`, `Model1`,
`Reduced1`); the packages import `Step` and the names without the `1`.
[The plan](../../docs/reference/plan.md) explains every key.

After a change to the schema of LCL, write the XSD again the same way; the test fails when the
file differs from the schema, and `make xml` validates every document of XML of the
repository against it:

```bash
LCL_WRITE_SCHEMA=1 cargo test -p lcl --test xml
```
