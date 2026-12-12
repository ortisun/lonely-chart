// The code editor as React shows it: an element React does not render into, where the code
// editor is mounted over the editor's core once, and taken down with it.
import type { Editor } from "@lonely-chart/editor";
import { useEffect, useRef } from "react";

import { type CodeController, type CodeOptions, mountCode } from "./code.ts";

/** What the panel takes: the editor, the keys run from inside the code, and where to give its controller. */
export interface CodePanelProps {
  readonly editor: Editor;
  readonly keys: NonNullable<CodeOptions["keys"]>;
  readonly onMount: (code: CodeController | null) => void;
  /** Told where the person puts the cursor, in UTF-16 units. */
  readonly onCursor?: (index: number) => void;
}

/** The code editor, mounted over `editor`. */
export function CodePanel({ editor, keys, onMount, onCursor }: CodePanelProps) {
  const element = useRef<HTMLDivElement>(null);
  // The keys and the callback change with each render; the code editor reads the latest.
  const latest = useRef({ keys, onMount, onCursor });
  latest.current = { keys, onMount, onCursor };
  useEffect(() => {
    if (!element.current) return undefined;
    const code = mountCode(element.current, editor, {
      label: "Code",
      keys: {
        undo: () => latest.current.keys.undo(),
        redo: () => latest.current.keys.redo(),
        save: () => latest.current.keys.save(),
      },
      onCursor: (index) => latest.current.onCursor?.(index),
    });
    latest.current.onMount(code);
    return () => {
      latest.current.onMount(null);
      code.destroy();
    };
  }, [editor]);
  return <div ref={element} className="studio-code-mount" />;
}
