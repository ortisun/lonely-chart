// What the home page reads and writes through `lonely-chart serve`: the list of the documents
// of the folder, the most recently changed first, and a new document made from a template
// (design 10, build step 11). A new document is written only where no file is: `serve` refuses
// a name that is taken, and the home page then tries the next one.
import { documentAddress, encodePath } from "./address.ts";
import { nextFileName } from "./templates.ts";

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
