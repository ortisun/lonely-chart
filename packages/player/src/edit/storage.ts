// Where the editor of a presentation reads its document and saves it (design 28): the folder
// that `lonely-chart serve` serves, through the address of its documents, or the offline file
// itself, which saves a new copy of the whole page. Each gives the compiler's module too: the
// server from the studio's address, the file from the element that carries it, and the bundles
// of the asset sets a document imports, which the module does not carry (decision record 42).
import { setFile } from "@lonely-chart/compiler";

import { EMBEDDED_PICTURES, type FileSource, fillPage } from "../offline.ts";
import { ownTemplate } from "./own-page.ts";

/** The document as the editor opens it. */
export interface Opened {
  /** The name of the document's file, such as `document.lcl`. */
  readonly path: string;
  readonly text: string;
  /** The files the document may name, by their path from its folder. */
  readonly files: readonly string[];
  /** The texts of the files it reads, by path. */
  readonly texts: Readonly<Record<string, string>>;
}

/** What a save gives. */
export type Saved =
  | { readonly kind: "saved"; readonly message: string }
  /** The file changed on disk since the editor read it, and nothing was written. */
  | { readonly kind: "conflict"; readonly message: string }
  | { readonly kind: "failed"; readonly message: string }
  /** The person closed the browser's dialog without choosing a file. */
  | { readonly kind: "cancelled" };

/** Where the document is read and saved. */
export interface Storage {
  /** "served" saves into the folder of `serve`, "file" saves a copy of the offline file. */
  readonly kind: "served" | "file";
  /** The words of the button that saves, which in a file depend on what the browser offers. */
  saveLabel(): string;
  /** The bytes of the compiler's WebAssembly module. */
  compiler(): Promise<BufferSource>;
  /**
   * The bundles of the asset sets of these names, by name: what the server gives, or what the
   * file carries. A set that does not arrive is left out, and the document says so (`LCL-R063`).
   */
  sets(names: readonly string[]): Promise<Record<string, string>>;
  /** Read the document. */
  open(): Promise<Opened>;
  /**
   * Save `text`. A file also writes `plan`, the JSON of the last plan that compiled, which is
   * what the copy plays; the server compiles the text it is given when the page is reloaded.
   */
  save(text: string, plan: string): Promise<Saved>;
  /** After a conflict, write the editor's text over the file on disk. */
  overwrite?(text: string): Promise<Saved>;
}

/** The root of the session and the document a page of `serve` plays, read from its address. */
export interface ServedAddress {
  /** Such as `/0123…/`, ending with a slash. */
  readonly root: string;
  /** The path of the document from the served folder. */
  readonly path: string;
}

/**
 * Read the address of the page `serve` sends for a document, `/<secret>/play/<path>`. The
 * secret is never written into the page: it is only in the address the person opened.
 *
 * @example
 * servedAddress("/abc/play/drafts/the%20payment.lcl"); // { root: "/abc/", path: "drafts/the payment.lcl" }
 * servedAddress("/document.html"); // null
 */
export function servedAddress(pathname: string): ServedAddress | null {
  const match = /^(\/[^/]+\/)play\/(.+)$/.exec(pathname);
  if (!match) return null;
  try {
    return { root: match[1] as string, path: decodeURIComponent(match[2] as string) };
  } catch {
    return null;
  }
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

const UNREACHABLE = "The page cannot reach lonely-chart serve. Start it again, then save again.";

/**
 * The document of a page of `serve`, read and saved through `/<secret>/api/documents/<path>`
 * with the header the server asks for and the digest it was read with, so that a save never
 * overwrites what changed on disk since (a 412 is a conflict, never retried by itself).
 */
export function servedStorage(fetcher: typeof fetch, address: ServedAddress): Storage {
  const documentUrl = `${address.root}api/documents/${encodePath(address.path)}`;
  /** The digest of the text the editor last read or wrote. */
  let digest = "";
  /** The digest the file had on disk when a save found it changed. */
  let diskDigest = "";
  const write = async (text: string, against: string): Promise<Saved> => {
    let response: Response;
    try {
      response = await fetcher(documentUrl, {
        method: "PUT",
        headers: { "X-Lonely-Chart": "1", "Content-Type": "application/json", "If-Match": against },
        body: JSON.stringify({ text }),
        cache: "no-store",
      });
    } catch {
      return { kind: "failed", message: UNREACHABLE };
    }
    if (response.ok) {
      digest = ((await response.json()) as { digest: string }).digest;
      return { kind: "saved", message: `Saved to ${address.path}.` };
    }
    const said = (await response.text()).trim();
    if (response.status === 412) {
      const stale = JSON.parse(said) as { message: string; digest: string };
      diskDigest = stale.digest;
      return { kind: "conflict", message: "The file changed on disk since this page read it. Keep your version, or take the file's." };
    }
    return { kind: "failed", message: said || `lonely-chart serve answered ${response.status}.` };
  };
  return {
    kind: "served",
    saveLabel: () => "Save",
    async compiler() {
      const response = await fetcher(`${address.root}studio/lcl_wasm.wasm`);
      if (!response.ok) throw new Error(`The compiler could not be loaded: lonely-chart serve answered ${response.status}.`);
      return response.arrayBuffer();
    },
    async sets(names) {
      const given: Record<string, string> = {};
      await Promise.all(
        names.map(async (name) => {
          try {
            const response = await fetcher(`${address.root}studio/sets/${setFile(name)}`);
            if (response.ok) given[name] = await response.text();
          } catch {
            // Left out: the document says the set did not arrive.
          }
        }),
      );
      return given;
    },
    async open() {
      let response: Response;
      try {
        response = await fetcher(documentUrl, { headers: { "X-Lonely-Chart": "1" }, cache: "no-store" });
      } catch {
        throw new Error("The page cannot reach lonely-chart serve. Start it again, then reload this page.");
      }
      if (!response.ok) throw new Error((await response.text()).trim() || `lonely-chart serve answered ${response.status}.`);
      const read = (await response.json()) as { text: string; digest: string; files?: string[]; texts?: Record<string, string> };
      digest = read.digest;
      return { path: address.path, text: read.text, files: read.files ?? [], texts: read.texts ?? {} };
    },
    save: (text) => write(text, digest),
    overwrite: (text) => write(text, diskDigest || digest),
  };
}

/** What the file storage needs of the browser: the page, and the file picker where there is one. */
export interface FileHost {
  readonly document: Document;
  /** The name of the open file, such as `osi-model.html`, from its address. */
  readonly fileName: string;
  /** `showSaveFilePicker` of the File System Access API, absent in browsers without it. */
  readonly pick?: (options: { suggestedName: string; types: Array<{ description: string; accept: Record<string, string[]> }> }) => Promise<{
    readonly name: string;
    createWritable(): Promise<{ write(data: Blob): Promise<void>; close(): Promise<void> }>;
  }>;
  /** Hand a file to the browser to download. */
  readonly download: (blob: Blob, name: string) => void;
}

/**
 * The document an editable offline file carries, saved as a new copy of the whole page:
 * the template the page was filled from, rebuilt from its own script, style sheet and notices
 * once their hashes match its policy, filled again with the new text and plan. The first save
 * asks where, through the browser's file picker, and later ones write to the same file; a
 * browser without the picker downloads a copy instead. Nothing is kept in the browser's
 * storage: the chosen file is remembered only while the page is open.
 */
export function fileStorage(source: FileSource, host: FileHost): Storage {
  let handle: Awaited<ReturnType<NonNullable<FileHost["pick"]>>> | null = null;
  const compilerText = () => host.document.getElementById("lc-compiler")?.textContent ?? "";
  return {
    kind: "file",
    saveLabel: () => (handle ? "Save" : host.pick ? "Save a copy…" : "Download a copy"),
    async compiler() {
      const text = compilerText();
      if (text === "") throw new Error("This file does not carry the compiler, so it cannot be edited.");
      return Uint8Array.from(atob(text), (character) => character.charCodeAt(0));
    },
    async sets(names) {
      const carried = new Map((source.sets ?? []).map((bundle) => [bundle.set, JSON.stringify(bundle)]));
      return Object.fromEntries(names.flatMap((name) => (carried.has(name) ? [[name, carried.get(name) as string]] : [])));
    },
    async open() {
      return { path: source.path, text: source.text, files: source.files, texts: source.texts };
    },
    async save(text, plan) {
      let template: string;
      try {
        template = await ownTemplate(host.document);
      } catch (error) {
        return { kind: "failed", message: error instanceof Error ? error.message : String(error) };
      }
      const title = (JSON.parse(plan) as { document: { title: string } }).document.title;
      // The copy carries the pictures of the captures this page carries.
      const pictures = host.document.getElementById(EMBEDDED_PICTURES)?.textContent || "{}";
      const page = fillPage(template, { title, plan, source: { ...source, text }, pictures, compiler: compilerText() });
      const blob = new Blob([page], { type: "text/html" });
      if (!host.pick) {
        host.download(blob, host.fileName);
        return { kind: "saved", message: `Downloaded a copy, ${host.fileName}. This page is unchanged: open the new file to keep editing it.` };
      }
      try {
        handle ??= await host.pick({ suggestedName: host.fileName, types: [{ description: "A story of lonely-chart", accept: { "text/html": [".html"] } }] });
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return { kind: "cancelled" };
        return { kind: "failed", message: `The copy could not be saved: ${error instanceof Error ? error.message : String(error)}` };
      }
      try {
        const writable = await handle.createWritable();
        await writable.write(blob);
        await writable.close();
      } catch (error) {
        return { kind: "failed", message: `The copy could not be written to ${handle.name}: ${error instanceof Error ? error.message : String(error)}` };
      }
      return { kind: "saved", message: `Saved to ${handle.name}.` };
    },
  };
}
