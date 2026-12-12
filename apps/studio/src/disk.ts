// The document on disk, read through `lonely-chart serve` (design 10, contract 3). A read
// names the digest the studio last saw, so the polling of every 1.5 seconds costs nothing when
// the file has not changed.
import { documentAddress } from "./address.ts";

/** What a read of the document gives. */
export type Read =
  | { readonly kind: "document"; readonly text: string; readonly digest: string; readonly files: readonly string[] }
  | { readonly kind: "unchanged" }
  | { readonly kind: "refused"; readonly status: number; readonly message: string }
  | { readonly kind: "unreachable"; readonly message: string };

/** How often the studio asks whether the file changed, in milliseconds. */
export const POLL_MS = 1500;

/**
 * Read the document at `path`, or learn that it is unchanged since `digest`.
 *
 * @example
 * await readDocument(fetch, "/abc/", "payment.lcl"); // { kind: "document", text: "lcl: 1.0\n…", digest: "43-…", files: [] }
 */
export async function readDocument(fetcher: typeof fetch, root: string, path: string, digest?: string): Promise<Read> {
  let response: Response;
  try {
    response = await fetcher(documentAddress(root, path), {
      headers: { "X-Lonely-Chart": "1", ...(digest ? { "If-None-Match": digest } : {}) },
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
  const read = (await response.json()) as { text: string; digest: string; files?: string[] };
  return { kind: "document", text: read.text, digest: read.digest, files: read.files ?? [] };
}
