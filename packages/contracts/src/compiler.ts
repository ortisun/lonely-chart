// Generated from packages/contracts/compiler.schema.json by scripts/generate.mjs.
// Do not edit: change the Rust types of crates/lcl-wasm/src/lib.rs and run `pnpm contracts`.

/**
 * The severity of a diagnostic.
 *
 * This interface was referenced by `Compiled`'s JSON-Schema
 * via the `definition` "Level".
 */
export type Level = "error" | "warning" | "info";

/**
 * The answer of [`compile()`], for its schema: [`compile()`] writes it directly, with the
 * text of the plan placed as `lonely-chart build` writes it, never parsed again.
 */
export interface Compiled {
  /**
   * Every diagnostic of the stages that ran, in the order of their spans.
   */
  diagnostics: Reported[];
  /**
   * The plan, as `lonely-chart build` writes it, or `null` when a diagnostic is an error.
   */
  plan: {} | null;
}
/**
 * A diagnostic, with its places given in the ways an editor needs them.
 *
 * This interface was referenced by `Compiled`'s JSON-Schema
 * via the `definition` "Reported".
 */
export interface Reported {
  /**
   * The stable code, such as `LCL-P008`.
   */
  code: string;
  end: Place;
  /**
   * The text that replaces the part from `start` to `end`, when the repair is certain.
   */
  fix: string | null;
  /**
   * What is wrong and what to do.
   */
  message: string;
  /**
   * Other parts of the source that explain it.
   */
  related: RelatedPlace[];
  /**
   * How much it matters.
   */
  severity: "error" | "warning" | "info";
  start: Place3;
}
/**
 * Where it ends, after its last character.
 */
export interface Place {
  /**
   * The column, from 1, in characters.
   */
  column: number;
  /**
   * The offset in units of UTF-16, as a JavaScript string counts: `source.slice(index)`.
   */
  index: number;
  /**
   * The line, from 1.
   */
  line: number;
  /**
   * The offset in bytes of UTF-8, as the compiler counts.
   */
  offset: number;
}
/**
 * A related part of the source, with why it is related.
 *
 * This interface was referenced by `Compiled`'s JSON-Schema
 * via the `definition` "RelatedPlace".
 */
export interface RelatedPlace {
  end: Place1;
  /**
   * Why it is related.
   */
  message: string;
  start: Place2;
}
/**
 * Where it ends.
 */
export interface Place1 {
  /**
   * The column, from 1, in characters.
   */
  column: number;
  /**
   * The offset in units of UTF-16, as a JavaScript string counts: `source.slice(index)`.
   */
  index: number;
  /**
   * The line, from 1.
   */
  line: number;
  /**
   * The offset in bytes of UTF-8, as the compiler counts.
   */
  offset: number;
}
/**
 * Where it starts.
 */
export interface Place2 {
  /**
   * The column, from 1, in characters.
   */
  column: number;
  /**
   * The offset in units of UTF-16, as a JavaScript string counts: `source.slice(index)`.
   */
  index: number;
  /**
   * The line, from 1.
   */
  line: number;
  /**
   * The offset in bytes of UTF-8, as the compiler counts.
   */
  offset: number;
}
/**
 * Where the part of the source it is about starts.
 */
export interface Place3 {
  /**
   * The column, from 1, in characters.
   */
  column: number;
  /**
   * The offset in units of UTF-16, as a JavaScript string counts: `source.slice(index)`.
   */
  index: number;
  /**
   * The line, from 1.
   */
  line: number;
  /**
   * The offset in bytes of UTF-8, as the compiler counts.
   */
  offset: number;
}
/**
 * The answer of [`format()`].
 *
 * This interface was referenced by `Compiled`'s JSON-Schema
 * via the `definition` "Formatted".
 */
export interface Formatted {
  /**
   * The errors of the parse that stop the formatter; empty when `text` is given.
   */
  diagnostics: Reported[];
  /**
   * The document in the canonical form, or `null` when the parser refuses it.
   */
  text: string | null;
}
/**
 * A place in the source.
 *
 * This interface was referenced by `Compiled`'s JSON-Schema
 * via the `definition` "Place".
 */
export interface Place4 {
  /**
   * The column, from 1, in characters.
   */
  column: number;
  /**
   * The offset in units of UTF-16, as a JavaScript string counts: `source.slice(index)`.
   */
  index: number;
  /**
   * The line, from 1.
   */
  line: number;
  /**
   * The offset in bytes of UTF-8, as the compiler counts.
   */
  offset: number;
}
