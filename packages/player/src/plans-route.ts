// The rule of the development server for plans, apart from the server so that a test can
// prove each refusal. It runs in Node, never in the page.
import { realpath, stat } from "node:fs/promises";
import { resolve, sep } from "node:path";

/**
 * The file that `/plans/<wanted>` may give, or `undefined` when the request must be refused.
 * Only a regular file named `*.plan.json` whose real path, links resolved, lies inside
 * `repository` is given: `planFile(root, "/../../etc/passwd")` is `undefined`.
 */
export async function planFile(repository: string, wanted: string): Promise<string | undefined> {
  let path: string;
  try {
    path = decodeURIComponent(wanted.split("?")[0] ?? "");
  } catch {
    return undefined;
  }
  try {
    const root = await realpath(repository);
    const file = await realpath(resolve(root, `.${sep}${path}`));
    if (!file.startsWith(root + sep) || !file.endsWith(".plan.json")) return undefined;
    return (await stat(file)).isFile() ? file : undefined;
  } catch {
    return undefined;
  }
}
