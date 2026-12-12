// The types of `wasm.mjs`, which Node runs as it is.

/** Where the module is written. */
export declare const WASM: string;

/** Build the WebAssembly module of the compiler, with the paths of the machine rewritten, and give its path. */
export declare function buildWasm(): string;
