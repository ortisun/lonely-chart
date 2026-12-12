// The studio's state: the document read through `serve`, opened in the editor's core over the
// compiler's worker, and followed on disk every 1.5 seconds (design 10, decisions 4 and 7).
// Editing and saving arrive with the code editor of build step 6; until then the studio shows
// the document as the file holds it, and changes when the file changes.
import type { Reported } from "@lonely-chart/contracts";
import { type CompilerSession, createEditor } from "@lonely-chart/editor";
import { Banner } from "@lonely-chart/design-system";
import { useEffect, useState } from "react";

import { type StudioAddress, listAddress, playAddress } from "./address.ts";
import { POLL_MS, readDocument } from "./disk.ts";
import { Shell, type Surface } from "./shell.tsx";

/** How long the studio waits before it says that it is opening a document. */
export const LOADING_DELAY_MS = 300;

/** What the studio needs from outside: the address, the network and the compiler. */
export interface StudioProps {
  readonly address: StudioAddress;
  readonly fetcher: typeof fetch;
  readonly session: () => CompilerSession;
  readonly tokens: unknown;
}

/** The studio: the shell over a document followed on disk. */
export function Studio({ address, fetcher, session, tokens }: StudioProps) {
  const { root, path } = address;
  const [surface, setSurface] = useState<Surface>(path ? { kind: "waiting" } : { kind: "no-document" });
  const [diagnostics, setDiagnostics] = useState<readonly Reported[]>([]);
  const [lost, setLost] = useState(false);

  useEffect(() => {
    if (!path) return undefined;
    let stopped = false;
    let version: string | undefined;
    let texts = "{}";
    let timer: ReturnType<typeof setTimeout> | undefined;
    const editor = createEditor(session());
    const show = () => {
      if (stopped) return;
      const state = editor.getState();
      setSurface({ kind: "document", plan: state.plan, parses: state.parses });
      setDiagnostics(state.diagnostics);
    };
    const fail = (message: string) => {
      if (!stopped) setSurface({ kind: "failed", message });
    };
    const slow = setTimeout(() => setSurface((now) => (now.kind === "waiting" ? { kind: "loading", path } : now)), LOADING_DELAY_MS);
    const unsubscribe = editor.subscribe(show);
    const poll = () => {
      timer = setTimeout(async () => {
        const read = await readDocument(fetcher, root, path, version);
        if (stopped) return;
        setLost(read.kind === "unreachable");
        if (read.kind === "document") {
          version = read.version;
          // A file the document reads changed, such as the Mermaid file of a view: the
          // compiler takes texts only when it opens, so the document is opened again with them.
          const now = JSON.stringify(read.texts);
          if (now === texts) await editor.takeFromDisk(read.text);
          else await editor.open(read.text, read.files, read.texts);
          texts = now;
        }
        poll();
      }, POLL_MS);
    };
    void (async () => {
      const read = await readDocument(fetcher, root, path);
      clearTimeout(slow);
      if (stopped) return;
      if (read.kind !== "document") {
        fail(read.kind === "unchanged" ? "lonely-chart serve gave no text." : read.message);
        return;
      }
      version = read.version;
      texts = JSON.stringify(read.texts);
      await editor.open(read.text, read.files, read.texts);
      show();
      poll();
    })().catch((error: unknown) => fail(error instanceof Error ? error.message : String(error)));
    return () => {
      stopped = true;
      clearTimeout(slow);
      clearTimeout(timer);
      unsubscribe();
    };
  }, [root, path, fetcher, session]);

  return (
    <>
      {lost ? <Banner tone="danger">lonely-chart serve does not answer. Start it again; the studio reads the file as soon as it answers.</Banner> : null}
      <Shell path={path} diagnostics={diagnostics} surface={surface} tokens={tokens} listHref={listAddress(root)} playHref={path ? playAddress(root, path) : null} />
    </>
  );
}
