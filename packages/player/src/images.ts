// The images of a page: the pictures the hooks of a plan show (design 30, decision 18). The
// command line carries each, with its metadata removed, as a `data:` address: in the element
// `lc-images` of a page that only plays or that `serve` sends, and among the texts of an
// editable file. The player trusts neither the address nor the plan: it reads the first bytes
// of each picture again, takes its type only from them, and writes the address itself.

import { EMBEDDED_EDIT, EMBEDDED_IMAGES } from "./offline.ts";

/** The types of picture a hook shows, by the first bytes of their files. */
const SIGNATURES: ReadonlyArray<readonly [type: string, test: (bytes: Uint8Array) => boolean]> = [
  ["image/png", (bytes) => [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((byte, at) => bytes[at] === byte)],
  ["image/jpeg", (bytes) => bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff],
  ["image/webp", (bytes) => text(bytes, 0, 4) === "RIFF" && text(bytes, 8, 12) === "WEBP"],
];

function text(bytes: Uint8Array, from: number, to: number): string {
  return String.fromCharCode(...bytes.subarray(from, to));
}

/** The base 64 of a `data:` address, when it is one in base 64. */
const DATA = /^data:[a-z/+.-]*;base64,([A-Za-z0-9+/]*={0,2})$/;

/**
 * The address the renderer draws a picture from, made from a `data:` address the page
 * carries: the same bytes, with the type its first bytes say, or undefined for anything that
 * is not a PNG, a JPEG or a WebP picture in base 64.
 *
 * @example
 * imageAddressOf("data:text/html;base64,iVBORw0KGgoAAAA="); // "data:image/png;base64,iVBORw0KGgoAAAA="
 * imageAddressOf("data:image/png;base64,PHN2Zz4="); // undefined: the bytes are "<svg>"
 */
export function imageAddressOf(address: string): string | undefined {
  const payload = DATA.exec(address)?.[1];
  if (payload === undefined) return undefined;
  let head: Uint8Array;
  try {
    head = Uint8Array.from(atob(payload.slice(0, 16)), (character) => character.charCodeAt(0));
  } catch {
    return undefined;
  }
  const type = SIGNATURES.find(([, test]) => test(head))?.[0];
  return type === undefined ? undefined : `data:${type};base64,${payload}`;
}

/**
 * The images a page carries, by path: from its element `lc-images`, and from the texts of the
 * editable file it is, each checked by {@link imageAddressOf}. An address that is not a
 * picture is left out, and its callout says the image is not with the plan.
 */
export function pageImages(page: Document): Map<string, string> {
  const images = new Map<string, string>();
  const read = (id: string, pick: (json: unknown) => unknown): void => {
    let json: unknown;
    try {
      json = JSON.parse(page.getElementById(id)?.textContent ?? "null");
    } catch {
      return;
    }
    const found = pick(json);
    if (typeof found !== "object" || found === null) return;
    for (const [path, address] of Object.entries(found)) {
      if (typeof address !== "string" || !address.startsWith("data:image/")) continue;
      const checked = imageAddressOf(address);
      if (checked !== undefined) images.set(path, checked);
    }
  };
  read(EMBEDDED_IMAGES, (json) => json);
  read(EMBEDDED_EDIT, (json) => (json as { texts?: unknown } | null)?.texts);
  return images;
}
