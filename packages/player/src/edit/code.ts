// The code of the editor of a presentation (design 28): CodeMirror 6 over the text of the
// document, with its own history, the highlighting of its spelling, XML or YAML, line numbers, and the diagnostics of
// the compiler underlined where they are. It reads only the tokens of the page's theme. The
// studio's code editor shares one history with its canvas; this one edits the text alone,
// so it is a small module of the player rather than the studio's, which the player may not
// import (decision record 16).
import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { xml } from "@codemirror/lang-xml";
import { yaml } from "@codemirror/lang-yaml";
import { syntaxHighlighting } from "@codemirror/language";
import { type Diagnostic, lintGutter, setDiagnostics } from "@codemirror/lint";
import { Compartment, EditorSelection, EditorState } from "@codemirror/state";
import { EditorView, drawSelection, highlightActiveLine, keymap, lineNumbers } from "@codemirror/view";
import type { Reported } from "@lonely-chart/contracts";
import { classHighlighter } from "@lezer/highlight";

import "./adopted-styles.ts";

/**
 * The highlighting of a document in its spelling: XML when its first character, after a byte
 * order mark and white space, is `<`, as the compiler reads a text with no name; YAML otherwise
 * (decision record 39).
 *
 * @example
 * spellingOfText('<?xml version="1.0"?>'); // "xml"
 */
export function spellingOfText(text: string): "xml" | "yaml" {
  return text.replace(/^\uFEFF/, "").trimStart().startsWith("<") ? "xml" : "yaml";
}

const languageOf = (text: string) => (spellingOfText(text) === "xml" ? xml() : yaml());

/**
 * The diagnostics of the compiler as CodeMirror underlines them, placed by their offsets in
 * UTF-16 and kept inside a text of `length` units.
 *
 * @example
 * lintOf(compiler.compile(text).diagnostics, text.length)[0]; // { from: 34, to: 34, severity: "error", source: "LCL-P010", message: "…" }
 */
export function lintOf(diagnostics: readonly Reported[], length: number): Diagnostic[] {
  return diagnostics.map((diagnostic) => {
    const from = Math.min(Math.max(diagnostic.start.index, 0), length);
    const to = Math.min(Math.max(diagnostic.end.index, from), length);
    return { from, to, severity: diagnostic.severity, source: diagnostic.code, message: diagnostic.message };
  });
}

/** CodeMirror's look, from the tokens of the page; the marks of the diagnostics take the status colors, with the gutter's icon beside them. */
const theme = EditorView.theme({
  "&": { flex: "1", minWidth: "0", minHeight: "0", height: "100%", backgroundColor: "var(--lc-panel)", color: "var(--lc-text)", fontSize: "14px" },
  "&.cm-focused": { outline: "2px solid var(--lc-focus)", outlineOffset: "-2px" },
  ".cm-scroller": { fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace", lineHeight: "1.5" },
  ".cm-content": { caretColor: "var(--lc-text)" },
  ".cm-cursor, .cm-dropCursor": { borderLeftColor: "var(--lc-text)" },
  ".cm-gutters": { borderRight: "1px solid var(--lc-border)", backgroundColor: "var(--lc-panel)", color: "var(--lc-muted)" },
  ".cm-activeLine": { backgroundColor: "color-mix(in srgb, var(--lc-hover) 55%, transparent)" },
  ".cm-activeLineGutter": { backgroundColor: "var(--lc-hover)" },
  ".cm-selectionBackground, &.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-content ::selection": { backgroundColor: "var(--lc-selected)" },
  ".cm-lintRange-error": { backgroundImage: "none", textDecoration: "underline wavy var(--lc-danger)", textDecorationSkipInk: "none" },
  ".cm-lintRange-warning": { backgroundImage: "none", textDecoration: "underline wavy var(--lc-warning)", textDecorationSkipInk: "none" },
  ".cm-lintRange-info": { backgroundImage: "none", textDecoration: "underline dotted var(--lc-muted)" },
  ".cm-tooltip": { border: "1px solid var(--lc-border)", borderRadius: "8px", backgroundColor: "var(--lc-panel)", color: "var(--lc-text)" },
});

/** What the code view takes. */
export interface CodeOptions {
  readonly text: string;
  /** The name a screen reader gives the text. */
  readonly label: string;
  /** Told after each change of the text, typed or undone. */
  readonly onChange: (text: string) => void;
  /** Ctrl or Cmd S. */
  readonly save: () => void;
  /** Ctrl or Cmd Enter: play the scene on screen from its start. */
  readonly playScene: () => void;
  /** Show the text without letting it be edited, as the showroom draws a state of the editor. */
  readonly readOnly?: boolean;
  /** The number of the first line, when the text is a part of a document. */
  readonly firstLine?: number;
}

/** The code view, once mounted. */
export interface CodeView {
  text(): string;
  /** Replace the whole text, as taking the file's version does; it can be undone. */
  setText(text: string): void;
  setDiagnostics(diagnostics: readonly Reported[]): void;
  focus(): void;
  /** Put the cursor at `index`, in UTF-16 units, and scroll it to the middle. */
  placeCursor(index: number): void;
  destroy(): void;
}

/** Mount the code view into `parent`. */
export function mountCode(parent: HTMLElement, options: CodeOptions): CodeView {
  const run = (action: () => void) => () => {
    action();
    return true;
  };
  const language = new Compartment();
  const view = new EditorView({
    parent,
    state: EditorState.create({
      doc: options.text,
      extensions: [
        history(),
        keymap.of([{ key: "Mod-s", preventDefault: true, run: run(options.save) }, { key: "Mod-Enter", run: run(options.playScene) }, ...historyKeymap, ...defaultKeymap]),
        theme,
        lineNumbers({ formatNumber: (line) => String(line + (options.firstLine ?? 1) - 1) }),
        ...(options.readOnly ? [EditorState.readOnly.of(true), EditorView.editable.of(false)] : []),
        drawSelection(),
        highlightActiveLine(),
        language.of(languageOf(options.text)),
        // A text that changes its spelling is highlighted in the new one, in the same change.
        EditorState.transactionExtender.of((transaction) => {
          if (!transaction.docChanged) return null;
          const is = transaction.newDoc.sliceString(0, 1024);
          if (spellingOfText(transaction.startState.doc.sliceString(0, 1024)) === spellingOfText(is)) return null;
          return { effects: language.reconfigure(languageOf(is)) };
        }),
        syntaxHighlighting(classHighlighter),
        lintGutter(),
        EditorView.lineWrapping,
        EditorView.contentAttributes.of({ "aria-label": options.label }),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) options.onChange(update.state.doc.toString());
        }),
      ],
    }),
  });
  return {
    text: () => view.state.doc.toString(),
    setText(text) {
      view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: text } });
    },
    setDiagnostics(diagnostics) {
      view.dispatch(setDiagnostics(view.state, lintOf(diagnostics, view.state.doc.length)));
    },
    focus: () => view.focus(),
    placeCursor(index) {
      const at = Math.min(Math.max(index, 0), view.state.doc.length);
      view.dispatch({ selection: EditorSelection.cursor(at), effects: EditorView.scrollIntoView(at, { y: "center" }) });
    },
    destroy: () => view.destroy(),
  };
}
