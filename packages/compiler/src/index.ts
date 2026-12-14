// The compiler of LCL in the browser: the WebAssembly module of `crates/lcl-wasm`, which is the
// crate `lcl` unchanged. It gives the same diagnostics and the same plan as
// `lonely-chart build`, because it is the same code, and keeps one document open for editing
// with transactions (design 10, contract 1).
//
// The module carries no drawing of an asset set. The compiler takes each set a document imports
// from `sets`, a bundle in JSON as `lonely-chart serve` gives it at `studio/sets/<folder>.json`,
// before it compiles the document, so a page pays only for the sets its documents use
// (decision record 42).
import type { ApplyAnswer, AssetImports, AssetSets, Described, Formatted, Located, Missing, OfferedDrawing, PathAt, Plan, Provided, Reported, TransactionInput } from "@lonely-chart/contracts";

/** The drawings of some assets of one set, by identifier: what a drawer asks for the tiles it shows. */
export interface AssetDrawings {
  readonly drawings: Readonly<Record<string, OfferedDrawing>>;
}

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
   * each set's alias and whether it is imported. The drawer of a studio reads it. A set that
   * `sets` does not give yet is listed with `loaded: false` and no assets.
   */
  assetSets(): AssetSets;
  /**
   * The sets of {@link Compiler.assetSets} without the paths of their drawings: each asset keeps
   * its name, its tags and the `view_box` and `stroke_width` of its drawing, which a box placed
   * from the drawer takes its proportions from, and its `paths` are empty. The sets with their
   * drawings are about 21 MB of JSON and the catalog about 2 MB, so a drawer reads the catalog
   * and asks {@link Compiler.assetDrawings} for the tiles it shows.
   */
  assetCatalog(): AssetSets;
  /** The drawings of the assets `ids` of the set `name`; an identifier the set lacks is left out. */
  assetDrawings(name: string, ids: readonly string[]): AssetDrawings;
  /** What the open document imports of each set: the alias and the import of {@link Compiler.assetSets}, without the assets. */
  assetImports(): AssetImports;
  /**
   * The official asset sets a document imports whose drawings the compiler does not have yet,
   * and that `sets` does not give either: what a page fetches before it compiles the document.
   * With no `source`, every such set.
   */
  missingSets(source?: string): string[];
  /** Give the compiler an asset set, a bundle in JSON. */
  provideSet(bundle: string): Provided;
  /**
   * Compile the open document again, for the sets given since its last transaction, and give
   * its diagnostics and its whole plan, with no splice and an empty inverse.
   */
  refresh(): ApplyAnswer;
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
  lcl_asset_imports(): number;
  lcl_source(): number;
  lcl_provide(length: number): number;
  lcl_missing(length: number): number;
  lcl_refresh(): number;
}

/**
 * Where the compiler takes the bundle of an asset set by its name, such as
 * `lonely-chart/icons`: its text, or `undefined` when the page does not have it yet.
 */
export type SetSource = (name: string) => string | undefined;

/** What `createCompiler` takes besides the module. */
export interface CompilerOptions {
  /** The bundles of the asset sets the page has. */
  readonly sets?: SetSource;
}

/**
 * The file `lonely-chart serve` gives the bundle of a set at, under `studio/sets/`: the last
 * part of its name, such as `icons.json` for `lonely-chart/icons`.
 *
 * @example
 * setFile("lonely-chart/icons"); // "icons.json"
 */
export function setFile(name: string): string {
  return `${name.slice(name.lastIndexOf("/") + 1)}.json`;
}

/** True when an answer says the drawings of a set have not reached the compiler (`LCL-R063`). */
export function waitsForSets(diagnostics: readonly Reported[]): boolean {
  return diagnostics.some((diagnostic) => diagnostic.code === "LCL-R063");
}

/**
 * One answer for a transaction and the refresh that followed it, once the sets it imported
 * arrived: the splices and the inverse of the transaction, with the diagnostics and the plan
 * of the refresh.
 *
 * @example
 * const answer = joinRefresh(compiler.apply(transaction), compiler.refresh());
 */
export function joinRefresh(first: ApplyAnswer, refreshed: ApplyAnswer): ApplyAnswer {
  if (!first.applied || !refreshed.applied) return first;
  return { applied: { ...first.applied, diagnostics: refreshed.applied.diagnostics, patch: refreshed.applied.patch }, refused: null };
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
export async function createCompiler(module: WebAssembly.Module | BufferSource, options: CompilerOptions = {}): Promise<Compiler> {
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

  // The sets with their drawings change only when a set is given, so they are read once until
  // then: serializing them takes the module a third of a second, and they are megabytes. What
  // the document imports is read again on every call, from `lcl_asset_imports`.
  let held: AssetSets | null = null;
  let catalog: AssetSets | null = null;
  const sets = (): AssetSets => (held ??= JSON.parse(read(exports.lcl_asset_sets())) as AssetSets);
  const imports = (): AssetImports => JSON.parse(read(exports.lcl_asset_imports())) as AssetImports;
  /** `answer` with what the open document imports now. */
  const withImports = (answer: AssetSets): AssetSets => {
    const now = new Map(imports().sets.map((set) => [set.name, set]));
    return { sets: answer.sets.map((set) => ({ ...set, alias: now.get(set.name)?.alias ?? set.alias, imported: now.get(set.name)?.imported ?? false })) };
  };

  /** The sets `source` imports that the compiler lacks, or every set it lacks. */
  const lacking = (source: string | undefined): string[] => {
    if (source === undefined) return sets().sets.filter((set) => !set.loaded).map((set) => set.name);
    const [length = 0] = write(source);
    return (JSON.parse(read(exports.lcl_missing(length))) as Missing).sets;
  };
  const provide = (bundle: string): Provided => {
    const [length = 0] = write(bundle);
    held = null;
    catalog = null;
    return JSON.parse(read(exports.lcl_provide(length))) as Provided;
  };
  /** Give the compiler every set `source` imports, or every set, that `sets` has. */
  const take = (source?: string): void => {
    if (!options.sets) return;
    for (const name of lacking(source)) {
      const bundle = options.sets(name);
      if (bundle !== undefined) provide(bundle);
    }
  };
  const refresh = (): ApplyAnswer => JSON.parse(read(exports.lcl_refresh())) as ApplyAnswer;

  return {
    compile(source, files = [], texts = {}) {
      take(source);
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
      take(source);
      const [sourceLength = 0, filesLength = 0, textsLength = 0] = write(source, files.join("\n"), JSON.stringify(texts));
      return JSON.parse(read(exports.lcl_open(sourceLength, filesLength, textsLength))) as Compilation;
    },
    apply(transaction) {
      const [length = 0] = write(JSON.stringify(transaction));
      const answer = JSON.parse(read(exports.lcl_apply(length))) as ApplyAnswer;
      // A transaction that imports a set the compiler lacks, such as an import typed in the
      // code, compiles again once `sets` gives it.
      if (!answer.applied || !waitsForSets(answer.applied.diagnostics) || !options.sets) return answer;
      const source = read(exports.lcl_source());
      if (lacking(source).every((name) => options.sets?.(name) === undefined)) return answer;
      take(source);
      return joinRefresh(answer, refresh());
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
      take();
      return withImports(sets());
    },
    assetCatalog() {
      take();
      catalog ??= { sets: sets().sets.map((set) => ({ ...set, assets: set.assets.map((asset) => ({ ...asset, drawing: { ...asset.drawing, paths: [] } })) })) };
      return withImports(catalog);
    },
    assetDrawings(name, ids) {
      const set = sets().sets.find((each) => each.name === name);
      const wanted = new Set(ids);
      const drawings: Record<string, OfferedDrawing> = {};
      for (const asset of set?.assets ?? []) if (wanted.has(asset.id)) drawings[asset.id] = asset.drawing;
      return { drawings };
    },
    assetImports: imports,
    missingSets(source) {
      return lacking(source).filter((name) => options.sets?.(name) === undefined);
    },
    provideSet: provide,
    refresh() {
      take(read(exports.lcl_source()));
      return refresh();
    },
    source() {
      return read(exports.lcl_source());
    },
  };
}
