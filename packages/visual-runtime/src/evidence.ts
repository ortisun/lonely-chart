// What a claim rests on, as the player shows it (design 26, Build step 4): each record of
// evidence that an entity cites, in words, with a link to its place only on a host whose form
// of link the player knows. Every text of a record is a string the player shows as text,
// never as markup, since a record comes from a repository the author does not control. A
// capture also gives what the browser saw, which the player draws over its picture.
import type { Claim, Evidence, EvidenceKind, Repository } from "@lonely-chart/contracts";

import type { PlanIndex } from "./plan.ts";

/** A link to the place a record points at, on its host. */
export interface SourceLink {
  /** The address, with each part of the path percent-encoded. */
  readonly href: string;
  /** The host the address leads to, such as `github.com`, which the player shows beside the link. */
  readonly host: string;
}

/**
 * What a capture of the running application saw (decision record 48): the page, the element,
 * where it is in the picture, and the operations acting on it sent.
 */
export interface CaptureLine {
  /** The picture, by its path from the story's folder: the key of the page's pictures. */
  readonly image: string;
  /** The page, such as `GET /`. */
  readonly route: string;
  /** The element, such as `[data-test="pay"]`, or null for the page itself. */
  readonly selector: string | null;
  /** Where the element is in the picture, `[x, y, width, height]` in its pixels, or null. */
  readonly region: readonly [number, number, number, number] | null;
  /** The operations acting on it sent, in order. */
  readonly requests: readonly string[];
  /** What the picture shows, for a person who does not see it. */
  readonly description: string;
}

/** A record of evidence that an entity cites, in the words of the player. */
export interface EvidenceLine {
  /** The identifier of the record. */
  readonly id: string;
  readonly kind: EvidenceKind;
  readonly claim: Claim;
  /** The class in words: "Cited as source-backed". Never "verified": the compiler checks the form of a record, not its truth. */
  readonly cited: string;
  /** What the record points at: "capturePayment, lines 58 to 65", an operation, or the names of a test. */
  readonly what: string;
  /** The file, relative to the repository's root, as the record writes it. */
  readonly path: string;
  /** The repository, by its title or its identifier. */
  readonly repository: string;
  /** The first seven characters of the revision the record was read at. */
  readonly revision: string;
  /** The record's note, or null. */
  readonly note: string | null;
  /** "Held last at 1a2b3c4" when the record no longer holds, or null. */
  readonly stale: string | null;
  /** A link to the place, or null when the repository has no address or its host is not one the player knows. */
  readonly link: SourceLink | null;
  /** What a capture saw, or null for a record of another kind. */
  readonly capture: CaptureLine | null;
}

/** The words of a test's names, from the outermost group to the test. */
const TEST_SEPARATOR = " › ";

/** A revision the player links to: the full hash of a commit, which the compiler requires. */
const REVISION = /^[0-9a-f]{40}$/;

/** A name of an owner, a group or a project in an address: letters, digits, `.`, `_` and `-`. */
const NAME = /^[A-Za-z0-9._-]+$/;

/**
 * The hosts whose form of link the player knows: how many parts of the address name the
 * project, and how a path at a revision and its lines are written there.
 */
const HOSTS: Readonly<Record<string, { readonly parts: (count: number) => boolean; readonly blob: string; readonly lines: (first: number, last: number) => string }>> = {
  "github.com": {
    parts: (count) => count === 2,
    blob: "blob",
    lines: (first, last) => (first === last ? `#L${first}` : `#L${first}-L${last}`),
  },
  "gitlab.com": {
    parts: (count) => count >= 2,
    blob: "-/blob",
    lines: (first, last) => (first === last ? `#L${first}` : `#L${first}-${last}`),
  },
  "codeberg.org": {
    parts: (count) => count === 2,
    blob: "src/commit",
    lines: (first, last) => (first === last ? `#L${first}` : `#L${first}-L${last}`),
  },
};

/**
 * The link to the place a record points at, or null. A link is made only for an `https`
 * address on a host the player knows, with no user, port, query or fragment, whose path names
 * a project in the form of that host; each part of the root and of the path is
 * percent-encoded, and a part that is empty, `.` or `..` gives no link.
 *
 * @example
 * sourceLink(
 *   { id: "shop", revision: "076d833c88aebe2da6ed245dddd7b36daf2badcd", url: "https://github.com/acme/shop" },
 *   { id: "pay", kind: "source", claim: "source-backed", repository: "shop", path: "src/pay.ts", lines: [3, 9] },
 * )?.href; // "https://github.com/acme/shop/blob/076d833c88aebe2da6ed245dddd7b36daf2badcd/src/pay.ts#L3-L9"
 */
export function sourceLink(repository: Repository, record: Evidence): SourceLink | null {
  if (!repository.url) return null;
  let address: URL;
  try {
    address = new URL(repository.url);
  } catch {
    return null;
  }
  const host = HOSTS[address.hostname];
  if (address.protocol !== "https:" || !host || address.username || address.password || address.port || address.search || address.hash) return null;
  const project = address.pathname.replace(/\/$/, "").replace(/\.git$/, "").split("/").slice(1);
  if (!host.parts(project.length) || project.some((part) => !NAME.test(part) || part === "." || part === "..")) return null;
  const revision = record.revision ?? repository.revision;
  if (!REVISION.test(revision)) return null;
  const parts = [...(repository.root ? repository.root.split("/") : []), ...record.path.split("/")];
  if (parts.some((part) => part === "" || part === "." || part === "..")) return null;
  const path = parts.map(encodeURIComponent).join("/");
  const lines = record.lines ? host.lines(record.lines[0], record.lines[1]) : "";
  return { href: `https://${address.hostname}/${project.join("/")}/${host.blob}/${revision}/${path}${lines}`, host: address.hostname };
}

/** What a record points at, in words. */
function whatOf(record: Evidence): string {
  const lines = record.lines ? (record.lines[0] === record.lines[1] ? `line ${record.lines[0]}` : `lines ${record.lines[0]} to ${record.lines[1]}`) : null;
  switch (record.kind) {
    case "source":
      return [record.symbol, lines].filter((part) => part).join(", ") || record.path;
    case "interface":
      return record.operation ?? record.path;
    case "test":
      return record.test && record.test.length > 0 ? record.test.join(TEST_SEPARATOR) : record.path;
    case "document":
      return lines ?? record.path;
    case "capture": {
      const route = record.route ?? record.path;
      const sent = record.requests && record.requests.length > 0 ? `, which sent ${record.requests.join(", then ")}` : "";
      return record.selector ? `${record.selector} on ${route}${sent}` : `The page ${route}`;
    }
  }
}

/**
 * What a capture saw, or null for a record of another kind or one without its picture or page.
 *
 * @example
 * captureOf({ id: "seen", kind: "capture", claim: "observed", repository: "shop", path: "src/page.ts",
 *   image: "generated/captures/root.png", route: "GET /", selector: '[data-test="pay"]',
 *   region: [864, 859, 832, 81], requests: ["POST /payments"] })?.description;
 * // 'The page GET / as a browser saw it, with the element [data-test="pay"] outlined.'
 */
export function captureOf(record: Evidence): CaptureLine | null {
  if (record.kind !== "capture" || !record.image || !record.route) return null;
  const region = record.region && record.region.length === 4 ? ([...record.region] as [number, number, number, number]) : null;
  const selector = record.selector ?? null;
  return {
    image: record.image,
    route: record.route,
    selector,
    region: selector ? region : null,
    requests: record.requests ?? [],
    description: selector ? `The page ${record.route} as a browser saw it, with the element ${selector} outlined.` : `The page ${record.route} as a browser saw it.`,
  };
}

/**
 * The records of evidence with the given identifiers, in that order, in the words of the
 * player; an identifier the plan has no record for is left out.
 *
 * @example
 * evidenceOf(index, ["capture-source"])[0]?.cited; // "Cited as source-backed"
 */
export function evidenceOf(index: PlanIndex, ids: readonly string[]): EvidenceLine[] {
  const records = new Map(index.plan.evidence.map((record) => [record.id, record]));
  const repositories = new Map(index.plan.repositories.map((repository) => [repository.id, repository]));
  return ids.flatMap((id) => {
    const record = records.get(id);
    const repository = record ? repositories.get(record.repository) : undefined;
    if (!record || !repository) return [];
    return [
      {
        id,
        kind: record.kind,
        claim: record.claim,
        cited: `Cited as ${record.claim}`,
        what: whatOf(record),
        path: record.path,
        repository: repository.title ?? repository.id,
        revision: (record.revision ?? repository.revision).slice(0, 7),
        note: record.note ? record.note : null,
        stale: record.stale ? `Held last at ${record.stale.slice(0, 7)}` : null,
        link: record.kind === "capture" ? null : sourceLink(repository, record),
        capture: captureOf(record),
      },
    ];
  });
}
