// The offline file: one HTML page that holds the player and one plan, and plays with no
// network. `scripts/offline.mjs` builds the player into the template this module writes, and
// the command line fills the template with the title and the plan of a document
// (`lonely-chart build --html`), what the editor of the page edits, and in an editable file the
// compiler. `serve` sends the same template for each document. An editable file fills it again
// itself, with fillPage, to save a new copy of itself (design 28).

/** The id of the element that holds the plan in the page, as JSON. */
export const EMBEDDED_PLAN = "lc-plan";

/**
 * The id of the element that holds the images of the plan, as JSON: an object from each path
 * to a `data:` address of its bytes, with their metadata removed (design 30, decision 18).
 */
export const EMBEDDED_IMAGES = "lc-images";

/** The id of the element that holds what the editor of the page edits, as JSON. */
export const EMBEDDED_EDIT = "lc-edit";

/**
 * The id of the element that holds the pictures the plan's captures name, as JSON: each path
 * from the story's folder with its `data:image/png` address (decision record 48).
 */
export const EMBEDDED_PICTURES = "lc-pictures";

/** The id of the element that holds the compiler's WebAssembly in base 64, in an editable file. */
export const EMBEDDED_COMPILER = "lc-compiler";

/** The marker inside the `script-src` of the policy, which the command line fills with one of {@link POLICIES}. */
export const POLICY_MARKER = "<!--lonely-chart:policy-->";

/** The marker that the command line replaces with the title of the document, escaped. */
export const TITLE_MARKER = "<!--lonely-chart:title-->";

/** The marker that the command line replaces with the plan, as JSON with every `<` escaped. */
export const PLAN_MARKER = "<!--lonely-chart:plan-->";

/** The marker of the images of the plan, `{}` in an editable file, which carries them among its texts. */
export const IMAGES_MARKER = "<!--lonely-chart:images-->";

/** The marker of what the editor edits: `{"mode":"served"}`, the source of an editable file, or `null`. */
export const EDIT_MARKER = "<!--lonely-chart:edit-->";

/** The marker of the pictures of the plan's captures, as JSON: `{}` when it names none. */
export const PICTURES_MARKER = "<!--lonely-chart:pictures-->";

/** The marker of the compiler in base 64, empty unless the file is editable. */
export const COMPILER_MARKER = "<!--lonely-chart:compiler-->";

/**
 * What each kind of page adds to the `script-src` of its policy, as `apps/cli/src/offline.rs`
 * writes it: the page of `serve` runs the compiler and reaches its server; an editable file
 * runs the compiler and reaches nothing; a file of `--play-only` reaches nothing.
 */
export const POLICIES = {
  served: " 'wasm-unsafe-eval'; connect-src 'self'",
  file: " 'wasm-unsafe-eval'; connect-src 'none'",
  playOnly: "; connect-src 'none'",
} as const;

/** What an editable offline file carries of its document, as the element {@link EMBEDDED_EDIT} holds it. */
export interface FileSource {
  readonly mode: "file";
  /** The name of the document's file, such as `document.lcl`. */
  readonly path: string;
  /** The text of the document, comments included. */
  readonly text: string;
  /** The files the document names that exist, by their path from its folder. */
  readonly files: readonly string[];
  /** The texts of the files it reads, such as the Mermaid file of a view, by path. */
  readonly texts: Readonly<Record<string, string>>;
  /**
   * The bundles of the asset sets the document imported when the file was built, each as
   * `lonely-chart serve` gives it: the compiler the file carries holds no drawing, and the file
   * makes no request (decision record 42). Absent in a file built before the sets were bundles.
   */
  readonly sets?: readonly SetBundle[];
}

/** The bundle of one asset set: its name and version, its manifest, and its SVG files by name. */
export interface SetBundle {
  readonly files: Readonly<Record<string, string>>;
  readonly manifest: string;
  readonly set: string;
  readonly version: string;
}

/** What the editor of a page edits: the document `serve` serves, an editable file's own source, or nothing. */
export type EditSource = { readonly mode: "served" } | FileSource | null;

/** What fillPage puts in the template. */
export interface PageParts {
  readonly title: string;
  /** The plan as JSON text. */
  readonly plan: string;
  readonly source: FileSource;
  /** The pictures of the captures as JSON text, as the page carries them. */
  readonly pictures: string;
  /** The compiler's module in base 64. */
  readonly compiler: string;
}

/**
 * The JSON of an editable file's source with its keys in the order the command line writes
 * them, so that a copy saved by the page holds what `build --html` would write.
 *
 * @example
 * sourceJson({ mode: "file", path: "a.lcl", text: "lcl: 1.0\n", files: [], texts: {} });
 * // '{"files":[],"mode":"file","path":"a.lcl","sets":[],"text":"lcl: 1.0\\n","texts":{}}'
 */
export function sourceJson(source: FileSource): string {
  const texts = Object.fromEntries(Object.keys(source.texts).sort().map((path) => [path, source.texts[path]]));
  return JSON.stringify({ files: source.files, mode: "file", path: source.path, sets: source.sets ?? [], text: source.text, texts });
}

/** JSON with every `<` written `\u003c`, which JSON reads as the same character. */
function safeJson(json: string): string {
  return json.replaceAll("<", "\\u003c");
}

/** Text escaped for the content of an element, as the command line escapes the title. */
function escapeText(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

/**
 * Fill the template as `lonely-chart build --html` fills it for an editable file: the policy
 * of an editable file, the title escaped, the plan and the source as JSON with every `<`
 * escaped, and the compiler in base 64. The page saves a new copy of itself with it.
 *
 * @example
 * fillPage(template, { title: "A & B", plan: "{}", source, pictures: "{}", compiler: "AGFzbQ==" }).includes("<title>A &amp; B</title>"); // true
 *
 * @throws Error when the template lacks a marker, or holds one twice.
 */
export function fillPage(template: string, parts: PageParts): string {
  const fills: Array<[string, string]> = [
    [POLICY_MARKER, POLICIES.file],
    [TITLE_MARKER, escapeText(parts.title)],
    [PLAN_MARKER, safeJson(parts.plan)],
    [IMAGES_MARKER, "{}"],
    [EDIT_MARKER, safeJson(sourceJson(parts.source))],
    [PICTURES_MARKER, safeJson(parts.pictures)],
    [COMPILER_MARKER, parts.compiler],
  ];
  let rest = template;
  let page = "";
  for (const [marker, fill] of fills) {
    const at = rest.indexOf(marker);
    if (at === -1 || rest.indexOf(marker, at + marker.length) !== -1) throw new Error(`The template must hold ${marker} once, after the markers before it.`);
    page += rest.slice(0, at) + fill;
    rest = rest.slice(at + marker.length);
  }
  return page + rest;
}

/**
 * The text of a built script, made safe to sit inside a `<script>` element: each `<!--`,
 * `<script` and `</script` is written with `\x3C` for its `<`. An HTML parser reads a script
 * element's text until `</script`, and `<!--` followed by `<script` makes it miss that end, so
 * a plan whose text holds them could end the element early or swallow the page after it. In
 * a minified module these sequences occur only inside a string, a template or a regular
 * expression, where `\x3C` is the same character. Hash the text this gives, not the build's.
 *
 * @example
 * scriptText('const t = "</script>";'); // 'const t = "\\x3C/script>";'
 */
export function scriptText(code: string): string {
  return code.replace(/<(!--|\/?script)/gi, "\\x3C$1");
}

/** A sequence of a script's text that scriptText would have written otherwise, if any. */
export function unsafeInScript(text: string): string | undefined {
  return /<!--|<\/?script/i.exec(text)?.[0];
}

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
 * what the command line adds for each kind of page ({@link POLICIES}): an offline file makes no
 * request, so it plays without a network and a plan cannot make it load anything. The plan
 * what the editor edits and the pictures of the captures sit in `<script type="application/json">` elements, and the
 * compiler in a `<script type="application/wasm">` element, which the browser never runs.
 *
 * @example
 * const page = offlineTemplate({ script: "run()", style: "p{}", scriptHash: "a", styleHash: "b" });
 * page.includes(PLAN_MARKER); // true, once
 *
 * @throws Error when the script or the style sheet could end its element early (a script not
 *   passed through {@link scriptText}) or holds a marker, since the command line would then
 *   fill the wrong place.
 */
export function offlineTemplate(player: BuiltPlayer): string {
  for (const [name, text] of [
    ["script", player.script],
    ["style sheet", player.style],
  ] as const) {
    if ([POLICY_MARKER, TITLE_MARKER, PLAN_MARKER, IMAGES_MARKER, EDIT_MARKER, PICTURES_MARKER, COMPILER_MARKER].some((marker) => text.includes(marker))) {
      throw new Error(`The built ${name} holds a marker of the template.`);
    }
    const closing = name === "script" ? unsafeInScript(text) : text.toLowerCase().includes("</style") ? "</style" : undefined;
    if (closing !== undefined) {
      throw new Error(`The built ${name} holds \`${closing}\`, which could end its element early: pass the script through scriptText.`);
    }
  }
  const policy = [
    "default-src 'none'",
    // The command line adds the compiler's WebAssembly and the requests of each kind of page.
    `script-src 'sha256-${player.scriptHash}'${POLICY_MARKER}`,
    `style-src 'sha256-${player.styleHash}'`,
    // The PNG of "Export frame" is drawn from an image of the exported SVG at a blob: address,
    // the picture of a capture is a data: address the page carries (decision record 48), and so
    // is the image of a hook.
    "img-src blob: data:",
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
    `<script id="${EMBEDDED_IMAGES}" type="application/json">${IMAGES_MARKER}</script>`,
    `<script id="${EMBEDDED_EDIT}" type="application/json">${EDIT_MARKER}</script>`,
    `<script id="${EMBEDDED_PICTURES}" type="application/json">${PICTURES_MARKER}</script>`,
    `<script id="${EMBEDDED_COMPILER}" type="application/wasm">${COMPILER_MARKER}</script>`,
    `<script type="module">${player.script}</script>`,
    "</body>",
    ...(player.notices ? [`<!--\n${player.notices}\n-->`] : []),
    "</html>",
    "",
  ].join("\n");
}
