// The compiler of LCL in the browser: the WebAssembly module of `crates/lcl-wasm`, which is the
// crate `lcl` unchanged, behind two functions. It gives the same diagnostics and the same plan
// as `lonely-chart build`, because it is the same code.
import type { Formatted, Plan, Reported } from "@lonely-chart/contracts";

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
   * `LCL-R004`.
   */
  compile(source: string, files?: readonly string[]): Compilation;
  /** The document in the canonical form, or the errors of the parse that prevent it. */
  format(source: string): Formatted;
}

/** The exports of the module, as `crates/lcl-wasm/src/exports.rs` declares them. */
interface Exports {
  memory: WebAssembly.Memory;
  lcl_input(length: number): number;
  lcl_output(): number;
  lcl_compile(source: number, files: number): number;
  lcl_format(source: number): number;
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
    compile(source, files = []) {
      const [sourceLength = 0, filesLength = 0] = write(source, files.join("\n"));
      const answer = JSON.parse(read(exports.lcl_compile(sourceLength, filesLength))) as {
        diagnostics: Reported[];
        plan: Plan | null;
      };
      return answer;
    },
    format(source) {
      const [sourceLength = 0] = write(source);
      return JSON.parse(read(exports.lcl_format(sourceLength))) as Formatted;
    },
  };
}
