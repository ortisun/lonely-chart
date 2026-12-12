// Build the WebAssembly module of the compiler, `crates/lcl-wasm`, so that the same sources
// give the same bytes on any machine: the paths of the toolchain, of the registry and of the
// repository that the module carries in its messages are rewritten to fixed names, so no
// folder of the machine that built it, the name of its user included, is inside it. The
// studio embeds this module in the binary, and the tests of the compiler build it the same
// way. It builds into `target/lcl-wasm/`, apart from the other builds, so the flags never
// make cargo build those again.
import { execFileSync } from "node:child_process";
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
