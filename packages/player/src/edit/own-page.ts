// The template an offline file was filled from, rebuilt from the page itself, so that an
// editable file saves a new copy of itself (design 28). It is built from strings, never by
// serializing the page: a serializer writes the text of a script raw, so text set by the
// editor could end its element in the copy, and an extension of the browser may have added
// nodes to the page. Only the script and the style sheet whose hashes the page's policy
// allows are taken, so the copy runs exactly the code the original was allowed to run.
import { offlineTemplate } from "../offline.ts";

/** The SHA-256 of a text's UTF-8 bytes, in base 64, as a policy names a script or a style sheet. */
export async function sha256(text: string): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
  return btoa(String.fromCharCode(...digest));
}

/** The text of the first element among `elements` whose hash is `hash`, or null. */
async function matching(elements: Iterable<Element>, hash: string): Promise<string | null> {
  for (const element of elements) {
    const text = element.textContent ?? "";
    if ((await sha256(text)) === hash) return text;
  }
  return null;
}

/**
 * The template of the offline file `document` is, as `pnpm offline` wrote it: its script and
 * style sheet, chosen by the hashes its policy names, and the notices of the comment that
 * follows its body.
 *
 * @example
 * fillPage(await ownTemplate(document), parts); // the page, as `build --html` writes it for those parts
 *
 * @throws Error when the page has no policy naming a script and a style sheet by hash, or no
 *   element whose text has that hash: such a page is not an offline file of lonely-chart.
 */
export async function ownTemplate(document: Document): Promise<string> {
  const policy = document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.getAttribute("content") ?? "";
  const scriptHash = /script-src 'sha256-([^']+)'/.exec(policy)?.[1];
  const styleHash = /style-src 'sha256-([^']+)'/.exec(policy)?.[1];
  if (!scriptHash || !styleHash) throw new Error("This page is not an offline file of lonely-chart: its policy names no script and no style sheet by hash.");
  const script = await matching(document.querySelectorAll('script[type="module"]'), scriptHash);
  const style = await matching(document.querySelectorAll("style"), styleHash);
  if (script === null || style === null) throw new Error("This page no longer holds the script and the style sheet its policy allows, so it cannot save a copy of itself.");
  const comment = [...document.documentElement.childNodes].find((node): node is Comment => node.nodeType === 8 && (node as Comment).data.startsWith("\n"));
  const notices = comment ? comment.data.slice(1, -1) : undefined;
  return offlineTemplate({ script, style, scriptHash, styleHash, ...(notices ? { notices } : {}) });
}
