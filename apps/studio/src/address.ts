// The addresses the studio uses. `lonely-chart serve` serves it at `/<secret>/studio/`, with
// the document in the query, `?path=stories/payment.lcl`; the documents, the player and the
// list of documents are beside it under the same secret, so every address is made from the
// root the studio was served under and needs no other knowledge of the server.

/** Where the studio was opened: the root under the secret, and the document it names. */
export interface StudioAddress {
  /** The root of the session, such as `/0123…/`, ending with a slash. */
  readonly root: string;
  /** The path of the document from the served folder, or null when the address names none. */
  readonly path: string | null;
}

/**
 * Read the address of the page.
 *
 * @example
 * studioAddress({ pathname: "/abc/studio/", search: "?path=stories%2Fpayment.lcl" });
 * // { root: "/abc/", path: "stories/payment.lcl" }
 */
export function studioAddress(location: { readonly pathname: string; readonly search: string }): StudioAddress {
  const root = location.pathname.replace(/studio\/(index\.html)?$/, "");
  const path = new URLSearchParams(location.search).get("path");
  return { root, path: path === null || path === "" ? null : path };
}

/**
 * A path written into an address: each byte that is not a letter, a digit or one of `-._~/`
 * percent-encoded, as `serve` writes the links of its list.
 *
 * @example
 * encodePath("drafts/the payment.lcl"); // "drafts/the%20payment.lcl"
 */
export function encodePath(path: string): string {
  return [...new TextEncoder().encode(path)]
    .map((byte) => {
      const character = String.fromCharCode(byte);
      return /[A-Za-z0-9\-._~/]/.test(character) ? character : `%${byte.toString(16).toUpperCase().padStart(2, "0")}`;
    })
    .join("");
}

/** The address of a document's text, where the studio reads and saves it. */
export const documentAddress = (root: string, path: string): string => `${root}api/documents/${encodePath(path)}`;

/** The address of the player of a document. */
export const playAddress = (root: string, path: string): string => `${root}play/${encodePath(path)}`;

/** The address of the home page, which lists the documents and starts a story. */
export const listAddress = (root: string): string => `${root}studio/`;
