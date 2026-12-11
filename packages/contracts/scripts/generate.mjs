// Generate the TypeScript types of the written plan from its JSON Schema, which the Rust
// types generate (decision record 10). With --check, write nothing and fail when the
// committed types differ from the schema.
import { readFile, writeFile } from "node:fs/promises";
import { compile } from "json-schema-to-typescript";

const schemaFile = new URL("../plan.schema.json", import.meta.url);
const typesFile = new URL("../src/plan.ts", import.meta.url);

const schema = JSON.parse(await readFile(schemaFile, "utf8"));
const types = await compile(schema, "Plan", {
  bannerComment:
    "// Generated from packages/contracts/plan.schema.json by scripts/generate.mjs.\n// Do not edit: change the Rust types of crates/lcl/src/lowering/ and run `pnpm contracts`.",
  additionalProperties: false,
  unreachableDefinitions: true,
  style: { printWidth: 100 },
});

if (process.argv.includes("--check")) {
  const committed = await readFile(typesFile, "utf8").catch(() => "");
  if (committed !== types) {
    console.error(
      "packages/contracts/src/plan.ts differs from plan.schema.json. Run `pnpm contracts` and review the change.",
    );
    process.exit(1);
  }
  console.log("packages/contracts/src/plan.ts matches plan.schema.json.");
} else {
  await writeFile(typesFile, types);
  console.log("Wrote packages/contracts/src/plan.ts.");
}
