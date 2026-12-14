// Generate the TypeScript types of the forms that cross from Rust to TypeScript, from their
// JSON Schemas, which the Rust types generate (decision record 10): the written plan, the
// answers of the compiler in the browser, and the proposal of an agent. With --check, write
// nothing and fail when the committed types differ from a schema.
import { readFile, writeFile } from "node:fs/promises";
import { compile } from "json-schema-to-typescript";

const FORMS = [
  {
    schema: "plan.schema.json",
    types: "src/plan.ts",
    name: "Plan",
    change: "change the Rust types of crates/lcl/src/lowering/",
  },
  {
    schema: "compiler.schema.json",
    types: "src/compiler.ts",
    name: "Compiled",
    change: "change the Rust types of crates/lcl-wasm/src/lib.rs",
  },
  {
    schema: "proposal.schema.json",
    types: "src/proposal.ts",
    name: "Proposal",
    change: "change the Rust type of crates/lcl/src/transaction/proposal.rs",
  },
];

const check = process.argv.includes("--check");
let differs = false;
for (const form of FORMS) {
  const schema = JSON.parse(await readFile(new URL(`../${form.schema}`, import.meta.url), "utf8"));
  const types = await compile(schema, form.name, {
    bannerComment: `// Generated from packages/contracts/${form.schema} by scripts/generate.mjs.\n// Do not edit: ${form.change} and run \`pnpm contracts\`.`,
    additionalProperties: false,
    unreachableDefinitions: true,
    style: { printWidth: 100 },
  });
  const file = new URL(`../${form.types}`, import.meta.url);
  const shown = `packages/contracts/${form.types}`;
  if (check) {
    const committed = await readFile(file, "utf8").catch(() => "");
    if (committed !== types) {
      console.error(`${shown} differs from ${form.schema}. Run \`pnpm contracts\` and review the change.`);
      differs = true;
    } else {
      console.log(`${shown} matches ${form.schema}.`);
    }
  } else {
    await writeFile(file, types);
    console.log(`Wrote ${shown}.`);
  }
}
if (differs) process.exit(1);
