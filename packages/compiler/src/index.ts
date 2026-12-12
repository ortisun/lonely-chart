// The compiler of LCL in the browser: the WebAssembly module of `crates/lcl-wasm`, which is the
// crate `lcl` unchanged. It gives the same diagnostics and the same plan as
// `lonely-chart build`, because it is the same code, and keeps one document open for editing
// with transactions (design 10, contract 1).
import type { ApplyAnswer, AssetSets, Described, Formatted, Located, PathAt, Plan, Reported, TransactionInput } from "@lonely-chart/contracts";

/** The diagnostics of a document and its plan, which a document with an error does not have. */
export interface Compilation {
  readonly diagnostics: readonly Reported[];
  readonly plan: Plan | null;
}

/** The compiler, once its module is instantiated. Each call runs to its end before it returns. */
export interface Compiler {
  /**
   * Compile a document. `files` are the paths, relative to the document's folder, of the files
   * it may name, such as `diagrams/payment.mmd`; a path it names that is not in the list gives
   * `LCL-R004`. `texts` holds the text of some of them, by path: a view that draws a file, such
   * as a Mermaid view, reads it there, and says it was not read (`LCL-R042`) when it is absent.
   */
  compile(source: string, files?: readonly string[], texts?: Readonly<Record<string, string>>): Compilation;
  /** The document in the canonical form, or the errors of the parse that prevent it. */
  format(source: string): Formatted;
  /**
   * Open a document for editing, in place of the one open before, and give its compilation.
   * The module keeps its text, its tree and its last plan, so a transaction does not compile
   * the document before it again.
   */
  open(source: string, files?: readonly string[], texts?: Readonly<Record<string, string>>): Compilation;
  /**
   * Apply a transaction to the open document. Splices count in units of UTF-16, as a
   * JavaScript string does; the answer's `splices`, replayed on a copy of the text, keep the
   * copy equal to the document, and its `inverse`, applied, undoes the transaction.
   */
  apply(transaction: TransactionInput): ApplyAnswer;
  /** Where a path, such as `views/cluster/appearances/web-1/at`, is written in the open document. */
  locate(path: string): Located;
  /** The path of the innermost key or item that holds the place `index`, in units of UTF-16. */
  pathAt(index: number): PathAt;
  /**
   * What the part at a path may hold in the open document: every key its part of the schema
   * allows, its type, whether it is required or basic, and its value; `null` for a path that
   * names no part, such as a single value.
   */
  describe(path: string): Described;
  /**
   * Every official asset set, with its drawings as paths, and what the open document imports:
   * each set's alias and whether it is imported. The drawer of a studio reads it.
   */
  assetSets(): AssetSets;
  /** The text of the open document. */
  source(): string;
}

/** The exports of the module, as `crates/lcl-wasm/src/exports.rs` declares them. */
interface Exports {
  memory: WebAssembly.Memory;
  lcl_input(length: number): number;
  lcl_output(): number;
  lcl_compile(source: number, files: number, texts: number): number;
  lcl_format(source: number): number;
  lcl_open(source: number, files: number, texts: number): number;
  lcl_apply(length: number): number;
  lcl_locate(length: number): number;
  lcl_path_at(index: number): number;
  lcl_describe(length: number): number;
  lcl_asset_sets(): number;
  lcl_source(): number;
}

/**
 * Instantiate the compiler from its module: the bytes of `lcl_wasm.wasm`, or a module already
 * compiled. The module imports nothing.
 *
 * A page that runs it needs `'wasm-unsafe-eval'` in the `script-src` of its content security
 * policy.
 *
 * @example
 * const compiler = await createCompiler(await (await fetch(wasmUrl)).arrayBuffer());
 * const { diagnostics, plan } = compiler.compile("lcl: 1.0\ndocument:\n  id: x\n  title: A story\n");
 * plan?.document.title; // "A story"
 */
export async function createCompiler(module: WebAssembly.Module | BufferSource): Promise<Compiler> {
  const compiled = module instanceof WebAssembly.Module ? module : await WebAssembly.compile(module);
  const instance = await WebAssembly.instantiate(compiled, {});
  const exports = instance.exports as unknown as Exports;
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  /** Write the parts into the module's input, one after the other, and give their lengths. */
  const write = (...parts: string[]): number[] => {
    const bytes = parts.map((part) => encoder.encode(part));
    const total = bytes.reduce((sum, part) => sum + part.length, 0);
    // Ask for the room first: growing the memory replaces its buffer.
    const at = exports.lcl_input(total);
    const memory = new Uint8Array(exports.memory.buffer, at, total);
    let offset = 0;
    for (const part of bytes) {
      memory.set(part, offset);
      offset += part.length;
    }
    return bytes.map((part) => part.length);
  };
  const read = (length: number): string =>
    decoder.decode(new Uint8Array(exports.memory.buffer, exports.lcl_output(), length));

  return {
    compile(source, files = [], texts = {}) {
      const [sourceLength = 0, filesLength = 0, textsLength = 0] = write(source, files.join("\n"), JSON.stringify(texts));
      const answer = JSON.parse(read(exports.lcl_compile(sourceLength, filesLength, textsLength))) as {
        diagnostics: Reported[];
        plan: Plan | null;
      };
      return answer;
    },
    format(source) {
      const [sourceLength = 0] = write(source);
      return JSON.parse(read(exports.lcl_format(sourceLength))) as Formatted;
    },
    open(source, files = [], texts = {}) {
      const [sourceLength = 0, filesLength = 0, textsLength = 0] = write(source, files.join("\n"), JSON.stringify(texts));
      return JSON.parse(read(exports.lcl_open(sourceLength, filesLength, textsLength))) as Compilation;
    },
    apply(transaction) {
      const [length = 0] = write(JSON.stringify(transaction));
      return JSON.parse(read(exports.lcl_apply(length))) as ApplyAnswer;
    },
    locate(path) {
      const [length = 0] = write(path);
      return JSON.parse(read(exports.lcl_locate(length))) as Located;
    },
    pathAt(index) {
      return JSON.parse(read(exports.lcl_path_at(index))) as PathAt;
    },
    describe(path) {
      const [length = 0] = write(path);
      return JSON.parse(read(exports.lcl_describe(length))) as Described;
    },
    assetSets() {
      return JSON.parse(read(exports.lcl_asset_sets())) as AssetSets;
    },
    source() {
      return read(exports.lcl_source());
    },
  };
}
