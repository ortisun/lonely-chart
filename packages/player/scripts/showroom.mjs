// Build the offline showroom: every example and capability in one HTML file, `showroom.html`
// at the root of the repository, which opens with a double click, with no server and no
// network. The golden presentations are compiled by the command line first, so it needs cargo.
import { createHash } from "node:crypto";
import { writeFile } from "node:fs/promises";
import { resolve } from "node:path";

import { build } from "vite";

import { assetNotices, bundledPackages, embeddedNotices, noticesComment, readNotice } from "../src/notices.ts";

import { goldenStories } from "../src/golden-stories.ts";
import { scriptText } from "../src/offline.ts";
import { showroomFile } from "../src/showroom/file.ts";
import { studioControls } from "../src/studio-controls.ts";

const player = resolve(import.meta.dirname, "..");
const repository = resolve(player, "../..");
const target = resolve(repository, "showroom.html");

const output = await build({
  root: player,
  configFile: false,
  logLevel: "silent",
  plugins: [goldenStories(repository), studioControls(repository)],
  build: {
    write: false,
    modulePreload: false,
    cssCodeSplit: false,
    // Every picture as a data address, and MathJax and its fonts in the one script.
    assetsInlineLimit: () => true,
    rolldownOptions: { input: resolve(player, "index.html"), output: { codeSplitting: false } },
  },
});
const files = (Array.isArray(output) ? output : [output]).flatMap((result) => result.output);
const scripts = files.filter((file) => file.type === "chunk");
const styles = files.filter((file) => file.type === "asset" && file.fileName.endsWith(".css"));
const others = files.filter((file) => file.type === "asset" && !file.fileName.endsWith(".css") && !file.fileName.endsWith(".html"));
if (scripts.length !== 1 || styles.length !== 1 || others.length !== 0) {
  console.error(`The showroom must build into one script and one style sheet, and it built ${files.map((file) => file.fileName).join(", ")}.`);
  process.exit(1);
}

const sha256 = (text) => createHash("sha256").update(text, "utf8").digest("base64");
// Each `<!--`, `<script` and `</script` written with `\\x3C`, so the element ends where it should.
const script = scriptText(scripts[0].code.trimEnd());
const style = String(styles[0].source).trimEnd();
// The notices of the product and of every package the showroom bundles, MathJax and its
// fonts included, and of the asset sets it shows (decision record 9).
const folders = bundledPackages(scripts[0].moduleIds);
const notices = noticesComment(readNotice(repository), [
  ...folders.map((folder) => readNotice(folder, folders)),
  ...embeddedNotices(repository),
  ...assetNotices(repository),
]);
// The showroom is built after the tests, so it checks its own notices of the asset sets.
for (const notice of assetNotices(repository)) {
  if (!notices.includes(`${notice.name} ${notice.version} (${notice.license})\n\n${notice.text}`)) throw new Error(`The showroom does not carry the license of ${notice.name}.`);
}
const page = showroomFile({ script, style, scriptHash: sha256(script), styleHash: sha256(style), notices });
await writeFile(target, page);
console.log(`Wrote showroom.html: ${(Buffer.byteLength(page) / 1048576).toFixed(1)} MiB. Open it in a browser.`);
