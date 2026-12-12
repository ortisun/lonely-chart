// What the home page reads and writes through `lonely-chart serve`: the list of the documents
// of the folder, the most recently changed first, and a new document made from a template
// (design 10, build step 11). A new document is written only where no file is: `serve` refuses
// a name that is taken, and the home page then tries the next one. A bundle, `.lcpkg`, comes in
// as a new folder that `serve` makes, with a report of what came in (design 2, contract 1).
import { documentAddress, encodePath } from "./address.ts";
import { nameOf, nextFileName } from "./templates.ts";

/** A document of the list. */
export interface Listed {
  readonly path: string;
  /** Its title, or null when it does not compile. */
  readonly title: string | null;
  readonly errors: number;
  readonly readable: boolean;
  /** When its file last changed, in milliseconds since 1970, or null when unknown. */
  readonly modified: number | null;
}

/** What a read of the list gives. */
export type DocumentList =
  | {
      readonly kind: "list";
      /** The name of the folder `serve` serves. */
      readonly folder: string;
      /** Whether a new document can be made: `serve` serves a folder, not one file. */
      readonly creates: boolean;
      /** How many documents the folder holds, of which the list gives at most 500. */
      readonly total: number;
      readonly documents: readonly Listed[];
    }
  | { readonly kind: "failed"; readonly message: string };

const UNREACHABLE = "The studio cannot reach lonely-chart serve. Start it again, then reload this page.";

/**
 * Read the list of the documents of the folder.
 *
 * @example
 * await readList(fetch, "/abc/");
 * // { kind: "list", folder: "stories", creates: true, total: 1, documents: [{ path: "payments.lcl", title: "Payments", errors: 0, readable: true, modified: 1797… }] }
 */
export async function readList(fetcher: typeof fetch, root: string): Promise<DocumentList> {
  let response: Response;
  try {
    response = await fetcher(`${root}api/documents/`, { headers: { "X-Lonely-Chart": "1" }, cache: "no-store" });
  } catch {
    return { kind: "failed", message: UNREACHABLE };
  }
  if (!response.ok) {
    const said = (await response.text()).trim();
    return { kind: "failed", message: said || `lonely-chart serve answered ${response.status}.` };
  }
  const read = (await response.json()) as Omit<Extract<DocumentList, { kind: "list" }>, "kind">;
  return { kind: "list", folder: read.folder, creates: read.creates, total: read.total, documents: read.documents };
}

/** What writing a new document gave. */
export type Created = { readonly kind: "created"; readonly path: string } | { readonly kind: "failed"; readonly message: string };

/** How many taken names the home page passes before it gives up. */
export const CREATE_TRIES = 20;

/**
 * Write a new document at `path`, or at the next free name when a file is already there,
 * with `If-None-Match: *` so that `serve` never replaces a file.
 *
 * @example
 * await createDocument(fetch, "/abc/", "payments.lcl", "lcl: 1.0\n…");
 * // { kind: "created", path: "payments-2.lcl" } when payments.lcl appeared meanwhile
 */
export async function createDocument(fetcher: typeof fetch, root: string, path: string, text: string): Promise<Created> {
  let wanted = path;
  for (let tries = 0; tries < CREATE_TRIES; tries += 1) {
    let response: Response;
    try {
      response = await fetcher(documentAddress(root, wanted), {
        method: "PUT",
        headers: { "X-Lonely-Chart": "1", "Content-Type": "application/json", "If-None-Match": "*" },
        body: JSON.stringify({ text }),
        cache: "no-store",
      });
    } catch {
      return { kind: "failed", message: "The studio cannot reach lonely-chart serve, so the story was not made. Start it again, then press Create." };
    }
    if (response.ok) return { kind: "created", path: wanted };
    if (response.status !== 412) {
      const said = (await response.text()).trim();
      const message =
        response.status === 404
          ? `lonely-chart serve does not make ${wanted} in this folder. Serve a folder you can write in, then press Create.`
          : said || `lonely-chart serve answered ${response.status}, so the story was not made.`;
      return { kind: "failed", message };
    }
    wanted = nextFileName(wanted);
  }
  return { kind: "failed", message: `Every name from ${path} on is taken. Choose another title.` };
}

/** A refusal or a warning about a bundle, as `serve` reports it. */
export interface BundleProblem {
  /** The stable code, such as `LCL-R024`, or null for a bundle the home page cannot use. */
  readonly code: string | null;
  readonly severity: "error" | "warning";
  /** The entry of the archive it is about, or null for the whole bundle. */
  readonly entry: string | null;
  readonly message: string;
}

/** What importing a bundle gave: the report of what came in, or why nothing did. */
export type Imported =
  | {
      readonly kind: "imported";
      /** The new folder of the served folder that holds the story. */
      readonly folder: string;
      /** The document to open. */
      readonly path: string;
      /** Every file written, the document included, by its path in the folder. */
      readonly files: readonly string[];
      /** The title of the document, or null when it does not compile here. */
      readonly title: string | null;
      /** Its count of errors as this version of the compiler reads it. */
      readonly errors: number;
      readonly warnings: readonly BundleProblem[];
      /** The program that wrote the bundle, such as `lonely-chart 0.1.0`. */
      readonly writtenBy: string;
    }
  | { readonly kind: "refused"; readonly refusals: readonly BundleProblem[] }
  | { readonly kind: "failed"; readonly message: string };

/** The largest bundle the studio imports, in bytes: the limit of a body of `serve`. */
export const IMPORT_MAX_BYTES = 8 * 1024 * 1024;

/**
 * Import a bundle into a new folder of the served folder, named after the file: `serve`
 * checks it whole before it writes a byte, and never writes into a folder that exists.
 *
 * @example
 * await importBundle(fetch, "/abc/", file); // file is payments.lcpkg
 * // { kind: "imported", folder: "payments", path: "payments/document.lcl", files: ["document.lcl"], title: "Payments", errors: 0, warnings: [], writtenBy: "lonely-chart 0.0.0" }
 */
export async function importBundle(fetcher: typeof fetch, root: string, file: Pick<File, "name" | "size" | "arrayBuffer">): Promise<Imported> {
  if (file.size > IMPORT_MAX_BYTES) {
    return { kind: "failed", message: `${file.name} has more than 8 MiB, the most the studio imports. Unpack it with lonely-chart unpack.` };
  }
  const name = nameOf(file.name.replace(/\.lcpkg$/i, ""));
  let response: Response;
  try {
    response = await fetcher(`${root}api/bundles/?name=${encodeURIComponent(name)}`, {
      method: "POST",
      headers: { "X-Lonely-Chart": "1", "Content-Type": "application/zip" },
      body: await file.arrayBuffer(),
      cache: "no-store",
    });
  } catch {
    return { kind: "failed", message: "The studio cannot reach lonely-chart serve, so nothing was imported. Start it again, then open the bundle again." };
  }
  if (response.status === 201) return { kind: "imported", ...((await response.json()) as Omit<Extract<Imported, { kind: "imported" }>, "kind">) };
  if (response.status === 422) return { kind: "refused", refusals: ((await response.json()) as { refusals: BundleProblem[] }).refusals };
  const said = (await response.text()).trim();
  return { kind: "failed", message: said || `lonely-chart serve answered ${response.status}, so nothing was imported.` };
}

/** The address of the home page. */
export const homeAddress = (root: string): string => `${root}studio/`;

/** The address of the studio over a document. */
export const studioAddressOf = (root: string, path: string): string => `${root}studio/?path=${encodePath(path)}`;

const RELATIVE = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

/** The steps of time a change is said in, each with its length in milliseconds. */
const STEPS: readonly [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 365 * 24 * 3600 * 1000],
  ["month", 30 * 24 * 3600 * 1000],
  ["week", 7 * 24 * 3600 * 1000],
  ["day", 24 * 3600 * 1000],
  ["hour", 3600 * 1000],
  ["minute", 60 * 1000],
];

/**
 * When a document changed, in words, from `now`: "changed just now" under a minute, then
 * "changed 5 minutes ago", "changed yesterday", "changed last week".
 *
 * @example
 * changedWords(now - 5 * 60_000, now); // "changed 5 minutes ago"
 * changedWords(null, now); // "changed at an unknown time"
 */
export function changedWords(modified: number | null, now: number): string {
  if (modified === null) return "changed at an unknown time";
  const ago = now - modified;
  for (const [unit, length] of STEPS) {
    if (ago >= length) return `changed ${RELATIVE.format(-Math.floor(ago / length), unit)}`;
  }
  return "changed just now";
}
