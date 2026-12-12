// Build the player into the template of the offline file, which the command line carries and
// fills with a plan (`lonely-chart build --html`). With --check, write nothing and fail when
// the committed template differs from the player built now.
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

import { build } from "vite";

import { assetNotices, bundledPackages, compilerNotices, embeddedNotices, noticesComment, readNotice } from "../src/notices.ts";

import { offlineTemplate, scriptText } from "../src/offline.ts";

const player = resolve(import.meta.dirname, "..");
const target = resolve(player, "../../apps/cli/assets/offline-player.html");
const shown = "apps/cli/assets/offline-player.html";

const output = await build({
  root: player,
  configFile: false,
  logLevel: "silent",
  build: { write: false, modulePreload: false, cssCodeSplit: false, assetsInlineLimit: 0, rollupOptions: { input: resolve(player, "play.html") } },
});
const files = (Array.isArray(output) ? output : [output]).flatMap((result) => result.output);
const scripts = files.filter((file) => file.type === "chunk");
const styles = files.filter((file) => file.type === "asset" && file.fileName.endsWith(".css"));
const others = files.filter(
  (file) => file.type === "asset" && !file.fileName.endsWith(".css") && !file.fileName.endsWith(".html"),
);
if (scripts.length !== 1 || styles.length !== 1 || others.length !== 0) {
  console.error(
    `The player must build into one script and one style sheet, and it built ${files.map((file) => file.fileName).join(", ")}.`,
  );
  process.exit(1);
}

const sha256 = (text) => createHash("sha256").update(text, "utf8").digest("base64");
// Each `<!--`, `<script` and `</script` written with `\\x3C`, so the element ends where it should.
const script = scriptText(scripts[0].code.trimEnd());
const style = String(styles[0].source).trimEnd();
// The notices of the product, of every package the player bundles, and of the crates inside
// the compiler an editable file carries, and of the asset sets whose drawings a plan or the
// compiler holds (decision record 9).
const repository = resolve(player, "../..");
const folders = bundledPackages(scripts[0].moduleIds);
const notices = noticesComment(readNotice(repository), [
  ...folders.map((folder) => readNotice(folder, folders)),
  ...embeddedNotices(repository),
  ...compilerNotices(repository),
  ...assetNotices(repository),
]);
const template = offlineTemplate({ script, style, scriptHash: sha256(script), styleHash: sha256(style), notices });

if (process.argv.includes("--check")) {
  const committed = await readFile(target, "utf8").catch(() => "");
  if (committed !== template) {
    console.error(`${shown} differs from the player. Run \`pnpm offline\` and review the change.`);
    process.exit(1);
  }
  console.log(`${shown} matches the player.`);
} else {
  await writeFile(target, template);
  console.log(`Wrote ${shown}: ${Buffer.byteLength(template)} bytes.`);
}
