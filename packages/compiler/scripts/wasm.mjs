// Build the WebAssembly module of the compiler, `crates/lcl-wasm`, so that the same sources
// give the same bytes on any machine: the paths of the toolchain, of the registry and of the
// repository that the module carries in its messages are rewritten to fixed names, so no
// folder of the machine that built it, the name of its user included, is inside it. The
// studio embeds this module in the binary, and the tests of the compiler build it the same
// way. It builds into `target/lcl-wasm/`, apart from the other builds, so the flags never
// make cargo build those again.
//
// The bytes are the same on machines of the same platform, not across platforms: cargo hashes
// the output of `rustc -vV`, whose `host:` line names the platform that compiles, into the
// names of the symbols, and LLVM orders and merges the code by them, so a module built on an
// Apple laptop differs from one built on Linux (docs/verification/2026-12-12-the-module-across-platforms.md). The
// module the studio embeds carries instead, in a custom section, the fingerprint of the
// sources it was built from, which every machine computes alike.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";

const repository = resolve(import.meta.dirname, "../../..");

/** Where the module is written. */
export const WASM = join(repository, "target/lcl-wasm/wasm32-unknown-unknown/wasm/lcl_wasm.wasm");

/** Build the module and give its path. */
export function buildWasm() {
  const sysroot = execFileSync("rustc", ["--print", "sysroot"], { cwd: repository, encoding: "utf8" }).trim();
  const cargoHome = process.env.CARGO_HOME ?? join(homedir(), ".cargo");
  const flags = [
    `--remap-path-prefix=${sysroot}=/rust`,
    `--remap-path-prefix=${cargoHome}=/cargo`,
    `--remap-path-prefix=${repository}=/lonely-chart`,
  ];
  execFileSync("cargo", ["build", "-q", "-p", "lcl-wasm", "--target", "wasm32-unknown-unknown", "--profile", "wasm", "--target-dir", join(repository, "target/lcl-wasm")], {
    cwd: repository,
    stdio: ["ignore", "ignore", "inherit"],
    env: { ...process.env, CARGO_ENCODED_RUSTFLAGS: flags.join("\u001f") },
  });
  return WASM;
}

/** The name of the custom section that holds the fingerprint of the module's sources. */
export const INPUTS_SECTION = "lonely-chart-inputs";

/**
 * The files the module is built from, as paths or folders of the repository: the sources of
 * the compiler and of its browser build, the official libraries it compiles in, the lockfile,
 * the toolchain and this script.
 */
export const WASM_INPUTS = [
  "Cargo.lock",
  "Cargo.toml",
  "rust-toolchain.toml",
  "crates/lcl/Cargo.toml",
  "crates/lcl/src",
  "crates/lcl-wasm/Cargo.toml",
  "crates/lcl-wasm/src",
  "libraries/components",
  "packages/compiler/scripts/wasm.mjs",
];

/**
 * The SHA-256, in hexadecimal, of the files the module is built from: each path, a NUL, its
 * bytes and a NUL, in the order of the paths. Files that git ignores are left out, and files
 * not yet added are counted, so the fingerprint is the same before and after a commit.
 */
export function wasmFingerprint() {
  const listed = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard", "--", ...WASM_INPUTS], {
    cwd: repository,
  });
  const paths = [...new Set(listed.toString("utf8").split("\0").filter(Boolean))].sort();
  const hash = createHash("sha256");
  for (const path of paths) {
    let bytes;
    try {
      bytes = readFileSync(join(repository, path));
    } catch {
      continue; // listed by git but deleted from the folder
    }
    hash.update(path);
    hash.update("\0");
    hash.update(bytes);
    hash.update("\0");
  }
  return hash.digest("hex");
}

/** An unsigned LEB128 number, as WebAssembly writes sizes. */
function leb128(value) {
  const bytes = [];
  do {
    let byte = value & 0x7f;
    value >>>= 7;
    if (value !== 0) byte |= 0x80;
    bytes.push(byte);
  } while (value !== 0);
  return Buffer.from(bytes);
}

/** The module with a custom section of this name and text at its end. */
export function withSection(module, name, text) {
  const payload = Buffer.concat([leb128(Buffer.byteLength(name)), Buffer.from(name, "utf8"), Buffer.from(text, "utf8")]);
  return Buffer.concat([module, Buffer.from([0]), leb128(payload.length), payload]);
}

/** The text of the module's custom section of this name, or null when it has none. */
export function sectionOf(module, name) {
  const read = (at) => {
    let value = 0;
    let shift = 0;
    for (;;) {
      const byte = module[at++];
      if (byte === undefined) throw new Error("The module ends inside a number.");
      value += (byte & 0x7f) * 2 ** shift;
      shift += 7;
      if (byte < 0x80) return [value, at];
    }
  };
  if (module.length < 8 || module.readUInt32BE(0) !== 0x0061736d) return null;
  let at = 8;
  while (at < module.length) {
    const id = module[at];
    const [size, start] = read(at + 1);
    if (id === 0) {
      const [length, text] = read(start);
      if (module.toString("utf8", text, text + length) === name) return module.toString("utf8", text + length, start + size);
    }
    at = start + size;
  }
  return null;
}
