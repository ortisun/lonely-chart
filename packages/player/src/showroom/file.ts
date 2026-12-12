// The template of the offline showroom: the whole showroom, its script and its style sheet,
// in one HTML file that opens with no server and no network. Its content security policy
// lets in only the script and the style sheet it carries, by their hashes, and the pictures it
// carries as data addresses.

import { unsafeInScript } from "../offline.ts";

/** The showroom as the build gives it: one script, one style sheet, and their SHA-256 hashes in base64. */
export interface BuiltShowroom {
  readonly script: string;
  readonly style: string;
  readonly scriptHash: string;
  readonly styleHash: string;
  /** The notices of the product and of what the showroom bundles, carried in an HTML comment. */
  readonly notices?: string;
}

/**
 * The offline showroom: one HTML file that holds the built script and style sheet.
 *
 * The policy allows the style attributes the page sets, such as the color of a swatch, with
 * `style-src-attr 'unsafe-inline'`; a style element is allowed only by its hash.
 *
 * @example
 * showroomFile({ script: "console.log(1)", style: "body{}", scriptHash: "...", styleHash: "..." });
 * // "<!doctype html>\n<html lang=\"en\">..."
 *
 * @throws Error when the style sheet holds the closing tag of its element, or the script holds
 * `<!--`, `<script` or `</script`, which {@link scriptText} writes otherwise.
 */
export function showroomFile(built: BuiltShowroom): string {
  const unsafe = unsafeInScript(built.script);
  if (unsafe !== undefined) throw new Error(`The built script holds \`${unsafe}\`, which could end its element early: pass it through scriptText.`);
  if (built.style.toLowerCase().includes("</style")) throw new Error("The built style sheet holds `</style`, which would end its element early.");
  const policy = [
    "default-src 'none'",
    `script-src 'sha256-${built.scriptHash}'`,
    `style-src-elem 'sha256-${built.styleHash}'`,
    "style-src-attr 'unsafe-inline'",
    // data: for the images of the asset bank, blob: for the PNG of "Export frame".
    "img-src data: blob:",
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
    "<title>lonely-chart showroom</title>",
    `<style>${built.style}</style>`,
    "</head>",
    "<body>",
    '<div id="app" class="sr-page"></div>',
    `<script type="module">${built.script}</script>`,
    "</body>",
    ...(built.notices ? [`<!--\n${built.notices}\n-->`] : []),
    "</html>",
    "",
  ].join("\n");
}
