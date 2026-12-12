// The document on disk, read through `lonely-chart serve` (design 10, contract 3). A read
// names the version the studio last saw, so the polling of every 1.5 seconds costs nothing when
// neither the file nor a file it reads, such as the Mermaid file of a view, has changed.
import { documentAddress } from "./address.ts";

/** What a read of the document gives. */
export type Read =
  | {
      readonly kind: "document";
      readonly text: string;
      /** The digest of the document's own bytes, which a save names. */
      readonly digest: string;
      /** The digest with those of the texts it reads, which the next read names. */
      readonly version: string;
      readonly files: readonly string[];
      /** The texts of the files the document reads, by path. */
      readonly texts: Readonly<Record<string, string>>;
    }
  | { readonly kind: "unchanged" }
  | { readonly kind: "refused"; readonly status: number; readonly message: string }
  | { readonly kind: "unreachable"; readonly message: string };

/** How often the studio asks whether the file changed, in milliseconds. */
export const POLL_MS = 1500;

/**
 * Read the document at `path`, or learn that neither it nor a file it reads changed since
 * `version`.
 *
 * @example
 * await readDocument(fetch, "/abc/", "payment.lcl"); // { kind: "document", text: "lcl: 1.0\n…", digest: "43-…", version: "43-…", files: [], texts: {} }
 */
export async function readDocument(fetcher: typeof fetch, root: string, path: string, version?: string): Promise<Read> {
  let response: Response;
  try {
    response = await fetcher(documentAddress(root, path), {
      headers: { "X-Lonely-Chart": "1", ...(version ? { "If-None-Match": version } : {}) },
      cache: "no-store",
    });
  } catch {
    return { kind: "unreachable", message: "The studio cannot reach lonely-chart serve. Start it again, then reload this page." };
  }
  if (response.status === 304) return { kind: "unchanged" };
  if (!response.ok) {
    const said = (await response.text()).trim();
    const message = response.status === 404 ? `There is no document ${path} in the folder that lonely-chart serve serves.` : said || `lonely-chart serve answered ${response.status}.`;
    return { kind: "refused", status: response.status, message };
  }
  const read = (await response.json()) as { text: string; digest: string; version?: string; files?: string[]; texts?: Record<string, string> };
  return { kind: "document", text: read.text, digest: read.digest, version: read.version ?? read.digest, files: read.files ?? [], texts: read.texts ?? {} };
}
