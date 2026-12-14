# Contracts

The forms that cross a boundary between the compiler and the parts written in TypeScript.
Every file here is generated: never edit one by hand
([the monorepo, rule 7](../../docs/architecture/monorepo.md#the-rules)).

| File | What it is | How it is made |
|---|---|---|
| `plan.schema.json` | The JSON Schema of the written plan, version 0 of the form ([decision record 10](../../docs/architecture/decisions/0010-the-compiled-plan-is-versioned-json-generated-from-the-rust-types.md)) | Generated from the Rust types of `crates/lcl/src/lowering/` by `lcl::lowering::plan_schema` |
| `src/plan.ts` | The TypeScript types of the plan, exported by `@lonely-chart/contracts` | Generated from `plan.schema.json` by `scripts/generate.mjs`, with json-schema-to-typescript 16.0.0 (MIT) |
| `proposal.schema.json` | The JSON Schema of a proposal that an agent writes through `lonely-chart mcp` and a person accepts with `lonely-chart apply`, version 1 of the form ([decision record 49](../../docs/architecture/decisions/0049-an-agent-proposes-a-change-as-a-file-that-only-a-person-applies.md), [the tools for agents](../../docs/reference/agent-tools.md#the-form-of-a-proposal)) | Generated from the Rust type of `crates/lcl/src/transaction/proposal.rs` by `lcl::transaction::proposal::schema`; `LCL_WRITE_SCHEMA=1 cargo test -p lcl --test plan_json` writes it again |
| `src/proposal.ts` | The TypeScript type `Proposal`, exported by `@lonely-chart/contracts`, for **Accept** in the studio | Generated from `proposal.schema.json` by `scripts/generate.mjs` |
| `discovery.schema.json` | The JSON Schema of the inventory that `lonely-chart discover` writes beside a document, version 1 of the form ([the inventory](../../docs/reference/inventory.md), [design 29](../../docs/architecture/designs/29-presentations-of-the-flows.md)) | Generated from the Rust types of `crates/lcl-discover/src/sweep.rs` by `lcl_discover::schema`; `LCL_WRITE_SCHEMA=1 cargo test -p lcl-discover --test schema` writes it again |
| `lcl-1.0.xsd` | The XSD of LCL 1.0: the normative contract of a document in XML, which editors and `xmllint` read through `xsi:schemaLocation` ([decision record 39](../../docs/architecture/decisions/0039-xml-is-the-primary-syntax-of-lcl-and-its-xsd-the-normative-contract.md), [the XML spelling](../../docs/reference/xml.md)) | Generated from the schema of `crates/lcl/src/schema/definition.rs` by `lcl::xml::xsd` |
| `asset-manifest-1.0.xsd` | The XSD of the manifest of an asset set, `manifest.xml`, format 1.0, in a namespace of its own; every manifest of `libraries/assets/` names it through `xsi:schemaLocation` ([decision record 45](../../docs/architecture/decisions/0045-the-manifest-of-an-asset-set-is-xml-checked-by-an-xsd-of-its-own.md), [the manifest of an asset set](../../docs/reference/asset-manifest.md)) | Generated from the definition of `crates/lcl/src/assets/manifest.rs` by `lcl::assets::manifest::xsd` |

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

After a change to the schema of LCL, or to the definition of a manifest, write the XSDs again
the same way; the test fails when a file differs from its definition, and `make xml` validates
every document of XML and every manifest of the repository against them:

```bash
LCL_WRITE_SCHEMA=1 cargo test -p lcl --test xml
```
