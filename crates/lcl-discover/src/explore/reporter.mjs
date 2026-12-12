// The reporter of `lonely-chart explore`, given to `node --test`: one line of JSON for each
// test that ends, with its file, its names from the outermost suite to the test, and how it
// ended. Suites are left out: a record of evidence names a test.
export default async function* report(source) {
  const stacks = new Map();
  for await (const event of source) {
    const data = event.data ?? {};
    const file = data.file ?? "";
    if (!stacks.has(file)) stacks.set(file, []);
    const names = stacks.get(file);
    if (event.type === "test:start") {
      names.length = data.nesting;
      names.push(data.name);
    } else if ((event.type === "test:pass" || event.type === "test:fail") && data.details?.type !== "suite") {
      const path = names.slice(0, data.nesting);
      path.push(data.name);
      const skipped = data.skip !== undefined && data.skip !== false;
      const todo = data.todo !== undefined && data.todo !== false;
      const outcome = skipped ? "skip" : todo ? "todo" : event.type === "test:pass" ? "pass" : "fail";
      yield `${JSON.stringify({ file: data.file ?? null, names: path, outcome })}\n`;
    }
  }
}
