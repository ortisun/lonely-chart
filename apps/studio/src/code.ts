// The code editor of the studio (design 10, decision 5): CodeMirror 6 over the text of the
// editor's core, without CodeMirror's own history. Each change typed becomes a splice of the
// studio's one history; the splices of every other origin, the canvas, the inspector, the disk,
// undo and redo, are replayed in it, marked so they do not go back. The diagnostics are
// underlined where they are. It is plain TypeScript, mounted into an element React does not
// render into, like the canvas.
import { defaultKeymap } from "@codemirror/commands";
import { xml } from "@codemirror/lang-xml";
import { yaml } from "@codemirror/lang-yaml";
import { syntaxHighlighting } from "@codemirror/language";
import { type Diagnostic, lintGutter, setDiagnostics } from "@codemirror/lint";
import { Annotation, ChangeSet, Compartment, EditorState, RangeSetBuilder } from "@codemirror/state";
import {
  Decoration,
  type DecorationSet,
  EditorView,
  ViewPlugin,
  type ViewUpdate,
  drawSelection,
  highlightActiveLine,
  keymap,
  lineNumbers,
} from "@codemirror/view";
import type { Reported } from "@lonely-chart/contracts";
import { type Editor, type Splice, difference } from "@lonely-chart/editor";
import { classHighlighter } from "@lezer/highlight";

import "./adopted-styles.ts";
import { spellingOf } from "./group.ts";

/** Marks a change of CodeMirror's text that came from the editor's core, not from typing. */
const fromStudio = Annotation.define<boolean>();

/**
 * The splices of a change of CodeMirror, each applying to the text the one before it left, as
 * the editor's `type` takes them.
 *
 * @example
 * splicesOf(ChangeSet.of([{ from: 0, to: 3, insert: "1" }], 13)); // [{ start: 0, end: 3, text: "1" }]
 */
export function splicesOf(changes: ChangeSet): Splice[] {
  const splices: Splice[] = [];
  // `fromB` is where a change starts in the text after it, which is where it starts once the
  // changes before it are applied, since they are in order and do not overlap.
  changes.iterChanges((fromA, toA, fromB, _toB, inserted) => {
    splices.push({ start: fromB, end: fromB + (toA - fromA), text: inserted.toString() });
  });
  return splices;
}

/**
 * One change of CodeMirror made of splices, each applying to the text the one before it left,
 * on a text of `length` units of UTF-16.
 *
 * @example
 * changesOf([{ start: 1, end: 3, text: "x" }], 4).apply(Text.of(["a😀b"])).toString(); // "axb"
 */
export function changesOf(splices: readonly Splice[], length: number): ChangeSet {
  let changes = ChangeSet.empty(length);
  for (const splice of splices) {
    changes = changes.compose(ChangeSet.of({ from: splice.start, to: splice.end, insert: splice.text }, changes.newLength));
  }
  return changes;
}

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

/**
 * CodeMirror's look, from the tokens of the theme of the page. Every value is a variable of
 * the design system, so the light and the dark theme need one CodeMirror theme. The marks of
 * the diagnostics take the status colors, with the icon of the gutter beside them, so they do
 * not rest on color alone.
 */
const studioTheme = EditorView.theme({
  "&": {
    flex: "1",
    minWidth: "0",
    height: "100%",
    backgroundColor: "var(--lc-color-panel)",
    color: "var(--lc-color-text-default)",
    font: "var(--lc-font-size-sm) / var(--lc-font-line-height-normal) var(--lc-font-family-mono)",
  },
  "&.cm-focused": { outline: "var(--lc-stroke-ring) solid var(--lc-color-focus)", outlineOffset: "calc(var(--lc-stroke-ring) * -1)" },
  ".cm-scroller": { fontFamily: "var(--lc-font-family-mono)", lineHeight: "var(--lc-font-line-height-normal)" },
  ".cm-content": { caretColor: "var(--lc-color-text-default)" },
  ".cm-cursor, .cm-dropCursor": { borderLeftColor: "var(--lc-color-text-default)" },
  ".cm-gutters": {
    borderRight: "var(--lc-stroke-divider) solid var(--lc-color-divider)",
    backgroundColor: "var(--lc-color-panel)",
    color: "var(--lc-color-text-muted)",
  },
  // CodeMirror draws the selection in a layer under the lines, so the active line lets it show
  // through rather than covering it.
  ".cm-activeLine": { backgroundColor: "color-mix(in srgb, var(--lc-color-hover) 55%, transparent)" },
  ".cm-activeLineGutter": { backgroundColor: "var(--lc-color-hover)" },
  ".cm-selectionBackground, &.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-content ::selection": {
    backgroundColor: "var(--lc-color-selected)",
  },
  ".cm-lintRange-error": { backgroundImage: "none", textDecoration: "underline wavy var(--lc-color-status-danger)", textDecorationSkipInk: "none" },
  ".cm-lintRange-warning": { backgroundImage: "none", textDecoration: "underline wavy var(--lc-color-status-warning)", textDecorationSkipInk: "none" },
  ".cm-lintRange-info": { backgroundImage: "none", textDecoration: "underline dotted var(--lc-color-text-muted)" },
  ".cm-tooltip": {
    border: "var(--lc-stroke-divider) solid var(--lc-color-border)",
    borderRadius: "var(--lc-radius-floating)",
    backgroundColor: "var(--lc-color-floating)",
    color: "var(--lc-color-text-default)",
    boxShadow: "var(--lc-shadow-floating)",
    font: "var(--lc-font-size-sm) / var(--lc-font-line-height-normal) var(--lc-font-family-sans)",
  },
});

/** The deepest hanging indent, in characters; a deeper line wraps under this column. */
export const HANG_MAX = 40;

/**
 * The column where the wrapped part of a line goes: under the first character after the
 * indentation, and after `- ` when the line is an item of a block, so a wrapped line of YAML
 * keeps its place in the tree.
 *
 * @example
 * hangOf("    - {id: application, title: Application}"); // 6
 */
export function hangOf(line: string): number {
  const match = /^( *)(- )?/.exec(line);
  return Math.min(HANG_MAX, (match?.[1]?.length ?? 0) + (match?.[2] ? 2 : 0));
}

/** A class a line, `cm-hang-<n>`, for the lines on screen; the theme gives each its indent. */
const hanging = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet;
    constructor(view: EditorView) {
      this.decorations = this.build(view);
    }
    update(update: ViewUpdate) {
      if (update.docChanged || update.viewportChanged) this.decorations = this.build(update.view);
    }
    build(view: EditorView): DecorationSet {
      const builder = new RangeSetBuilder<Decoration>();
      for (const { from, to } of view.visibleRanges) {
        for (let at = from; at <= to; ) {
          const line = view.state.doc.lineAt(at);
          const hang = hangOf(line.text);
          if (hang > 0) builder.add(line.from, line.from, Decoration.line({ class: `cm-hang-${hang}` }));
          at = line.to + 1;
        }
      }
      return builder.finish();
    }
  },
  { decorations: (plugin) => plugin.decorations },
);

// The indent of each class: the line moves right by its hang and its first row moves back, so
// only the rows after the first are indented. Classes, not inline styles, which the policy of
// the page refuses.
const hangingTheme = EditorView.theme(
  Object.fromEntries(
    Array.from({ length: HANG_MAX }, (_, index) => [
      `.cm-line.cm-hang-${index + 1}`,
      { paddingLeft: `calc(${index + 1}ch + 6px)`, textIndent: `-${index + 1}ch` },
    ]),
  ),
);

/**
 * The highlighting of a text in its spelling: XML when its first character is `<`, as the
 * compiler reads a text with no name, YAML otherwise.
 *
 * @example
 * languageOf('<?xml version="1.0"?>'); // the language of XML
 */
export function languageOf(text: string) {
  return spellingOf(text) === "xml" ? xml() : yaml();
}

/** What the code editor and the code view share: the theme, the gutter, the marks, and the highlighting of `text`'s spelling in `language`. */
function looks(label: string, text: string, language = new Compartment()) {
  return [
    studioTheme,
    lineNumbers(),
    drawSelection(),
    highlightActiveLine(),
    language.of(languageOf(text)),
    syntaxHighlighting(classHighlighter),
    lintGutter(),
    // The code shares the width with the canvas, so a long line wraps rather than scrolls.
    EditorView.lineWrapping,
    hanging,
    hangingTheme,
    EditorView.contentAttributes.of({ "aria-label": label }),
  ];
}

/**
 * Show `text` read only, with its diagnostics underlined, as the code editor shows it: the
 * code region of a state of the shell in the showroom.
 *
 * @example
 * drawCode(element, "lcl: 1.0\n", []).state.doc.toString(); // "lcl: 1.0\n"
 */
export function drawCode(parent: HTMLElement, text: string, diagnostics: readonly Reported[], label = "Code"): EditorView {
  const view = new EditorView({
    parent,
    state: EditorState.create({ doc: text, extensions: [looks(label, text), EditorState.readOnly.of(true), EditorView.editable.of(false)] }),
  });
  view.dispatch(setDiagnostics(view.state, lintOf(diagnostics, text.length)));
  return view;
}

/** What the studio gives the code editor. */
export interface CodeOptions {
  /** The accessible name of the text. */
  readonly label: string;
  /** Undo, redo and save, run by their keys from inside the code. */
  readonly keys?: { readonly undo: () => void; readonly redo: () => void; readonly save: () => void };
  /**
   * Told the index of the cursor, in UTF-16 units, each time the person moves it or types; not
   * when the studio moves it, so showing a selection made elsewhere does not come back.
   */
  readonly onCursor?: (index: number) => void;
}

/** The code editor, mounted. */
export interface CodeController {
  readonly view: EditorView;
  /**
   * Run a command of the editor's core that changes the text from elsewhere, such as undo:
   * after everything typed has entered the history, with the code read only until it answers,
   * so a key typed meanwhile cannot land in a text that is about to change.
   */
  run<T>(command: () => Promise<T>): Promise<T>;
  /** Select a span of the text, scroll to it and give the code the focus. */
  reveal(start: number, end: number): void;
  /**
   * Select a span of the text and scroll to it, leaving the focus where it is, as the code
   * shows what was selected on the canvas. It is not told back through `onCursor`.
   */
  show(start: number, end: number): void;
  destroy(): void;
}

/**
 * Mount the code editor into `parent`, over the text of `editor`.
 *
 * @example
 * const code = mountCode(element, editor, { label: "Code" });
 * await code.run(() => editor.undo());
 */
export function mountCode(parent: HTMLElement, editor: Editor, options: CodeOptions): CodeController {
  const readOnly = new Compartment();
  const language = new Compartment();
  let pending = 0;
  let drained: Array<() => void> = [];
  let shownDiagnostics: readonly Reported[] | null = null;

  const keys = options.keys;
  const studioKeys = keys
    ? keymap.of([
        { key: "Mod-z", run: () => (keys.undo(), true), preventDefault: true },
        { key: "Mod-Shift-z", run: () => (keys.redo(), true), preventDefault: true },
        { key: "Mod-y", run: () => (keys.redo(), true), preventDefault: true },
        { key: "Mod-s", run: () => (keys.save(), true), preventDefault: true },
      ])
    : [];

  const view = new EditorView({
    parent,
    state: EditorState.create({
      doc: editor.getState().source,
      extensions: [
        studioKeys,
        // The default keys without Tab, which stays the key that leaves the code (design 10,
        // decision 12), and without a history of CodeMirror's own.
        keymap.of(defaultKeymap),
        looks(options.label, editor.getState().source, language),
        readOnly.of(EditorState.readOnly.of(false)),
        // A text that changes its spelling, such as a document of YAML replaced by its XML,
        // is highlighted in the new one, in the same transaction.
        EditorState.transactionExtender.of((transaction) => {
          if (!transaction.docChanged) return null;
          const is = transaction.newDoc.sliceString(0, 1024);
          if (spellingOf(transaction.startState.doc.sliceString(0, 1024)) === spellingOf(is)) return null;
          return { effects: language.reconfigure(languageOf(is)) };
        }),
        EditorView.updateListener.of((update) => {
          let moved = false;
          for (const transaction of update.transactions) {
            if (transaction.annotation(fromStudio)) continue;
            if (transaction.selection || transaction.docChanged) moved = true;
            if (transaction.docChanged) send(splicesOf(transaction.changes));
          }
          if (moved) options.onCursor?.(update.state.selection.main.head);
        }),
      ],
    }),
  });

  function send(splices: readonly Splice[]) {
    pending += 1;
    void editor.type(splices).finally(() => {
      pending -= 1;
      if (pending > 0) return;
      catchUp();
      const waiting = drained;
      drained = [];
      for (const done of waiting) done();
    });
  }

  /** Make the code the editor's text, as one change, when they differ. */
  function catchUp() {
    const source = editor.getState().source;
    const now = view.state.doc.toString();
    const splice = difference(now, source);
    if (splice) view.dispatch({ changes: { from: splice.start, to: splice.end, insert: splice.text }, annotations: fromStudio.of(true) });
    showDiagnostics();
  }

  function showDiagnostics() {
    const { diagnostics } = editor.getState();
    if (diagnostics === shownDiagnostics) return;
    shownDiagnostics = diagnostics;
    view.dispatch(setDiagnostics(view.state, lintOf(diagnostics, view.state.doc.length)));
  }

  const stopSplices = editor.onSplices((splices) => {
    // The echo of what was typed is already in the code. Anything else arriving while typing
    // waits for the typing to enter the history, then the code catches up as a whole.
    if (pending > 0) return;
    view.dispatch({ changes: changesOf(splices, view.state.doc.length), annotations: fromStudio.of(true) });
  });
  const stopState = editor.subscribe(() => {
    if (pending === 0) catchUp();
  });
  showDiagnostics();

  const span = (start: number, end: number) => {
    const length = view.state.doc.length;
    const anchor = Math.min(Math.max(start, 0), length);
    return { anchor, head: Math.min(Math.max(end, anchor), length) };
  };

  const setReadOnly = (value: boolean) => view.dispatch({ effects: readOnly.reconfigure(EditorState.readOnly.of(value)) });

  return {
    view,
    async run(command) {
      if (pending > 0) await new Promise<void>((done) => drained.push(done));
      setReadOnly(true);
      try {
        return await command();
      } finally {
        setReadOnly(false);
        catchUp();
      }
    },
    reveal(start, end) {
      const selection = span(start, end);
      view.dispatch({ selection, effects: EditorView.scrollIntoView(selection.anchor, { y: "center" }) });
      view.focus();
    },
    show(start, end) {
      const selection = span(start, end);
      view.dispatch({ selection, effects: EditorView.scrollIntoView(selection.anchor, { y: "center" }), annotations: fromStudio.of(true) });
    },
    destroy() {
      stopSplices();
      stopState();
      view.destroy();
    },
  };
}
