// The offline file: one HTML page that holds the player and one plan, and plays with no
// network. `scripts/offline.mjs` builds the player into the template this module writes, and
// the command line fills the template with the title and the plan of a document
// (`lonely-chart build --html`).

/** The id of the element that holds the plan in the page, as JSON. */
export const EMBEDDED_PLAN = "lc-plan";

/** The marker that the command line replaces with the title of the document, escaped. */
export const TITLE_MARKER = "<!--lonely-chart:title-->";

/** The marker that the command line replaces with the plan, as JSON with every `<` escaped. */
export const PLAN_MARKER = "<!--lonely-chart:plan-->";

/** The built player: its script and its style sheet, each with its SHA-256 in base 64. */
export interface BuiltPlayer {
  script: string;
  style: string;
  scriptHash: string;
  styleHash: string;
  /** The notices of the product and of what the player bundles, carried in an HTML comment. */
  notices?: string;
}

/**
 * The template of the offline file, around a built player.
 *
 * The content security policy allows that script and that style sheet by their hash, and
 * nothing else: no request leaves the page, so the file plays without a network and a plan
 * cannot make it load anything. The plan sits in a `<script type="application/json">`
 * element, which the browser never runs.
 *
 * @example
 * const page = offlineTemplate({ script: "run()", style: "p{}", scriptHash: "a", styleHash: "b" });
 * page.includes(PLAN_MARKER); // true, once
 *
 * @throws Error when the script or the style sheet would end its element early or holds a
 *   marker, since the command line would then fill the wrong place.
 */
export function offlineTemplate(player: BuiltPlayer): string {
  for (const [name, text] of [
    ["script", player.script],
    ["style sheet", player.style],
  ] as const) {
    const closing = name === "script" ? "</script" : "</style";
    if (text.toLowerCase().includes(closing)) {
      throw new Error(`The built ${name} holds \`${closing}\`, which would end its element early.`);
    }
    if (text.includes(TITLE_MARKER) || text.includes(PLAN_MARKER)) {
      throw new Error(`The built ${name} holds a marker of the template.`);
    }
  }
  const policy = [
    "default-src 'none'",
    `script-src 'sha256-${player.scriptHash}'`,
    `style-src 'sha256-${player.styleHash}'`,
    "base-uri 'none'",
    "form-action 'none'",
  ].join("; ");
  return [
    "<!doctype html>",
    '<html lang="en">',
    "<head>",
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<meta http-equiv="Content-Security-Policy" content="${policy}">`,
    '<meta name="generator" content="lonely-chart">',
    `<title>${TITLE_MARKER}</title>`,
    `<style>${player.style}</style>`,
    "</head>",
    "<body>",
    '<div id="app"></div>',
    `<script id="${EMBEDDED_PLAN}" type="application/json">${PLAN_MARKER}</script>`,
    `<script type="module">${player.script}</script>`,
    "</body>",
    ...(player.notices ? [`<!--\n${player.notices}\n-->`] : []),
    "</html>",
    "",
  ].join("\n");
}
