// The launcher of a capture of `lonely-chart explore --capture` (decision record 48), run by
// the same `node` as the tests, inside the same sandbox. It starts the application with the
// file its `scripts.start` names, listening on the port it is given, and the browser with the
// two pipes of the Chrome DevTools Protocol on its descriptors 3 and 4, and relays that
// protocol between its own input and output and the browser. lonely-chart drives the
// browser from outside the sandbox through this relay; no port of the protocol is opened.
// What the application and the browser print goes to the launcher's error output, never to
// its output, which carries the protocol only.
import { spawn } from "node:child_process";

const [entry, port, browser, ...flags] = process.argv.slice(2);
const app = spawn(process.execPath, [entry], {
  env: { ...process.env, PORT: port },
  stdio: ["ignore", 2, 2],
});
const chrome = spawn(browser, flags, { stdio: ["ignore", "ignore", 2, "pipe", "pipe"] });
process.stdin.pipe(chrome.stdio[3]);
chrome.stdio[4].pipe(process.stdout);

let stopping = false;
function stop(code) {
  if (stopping) return;
  stopping = true;
  app.kill("SIGKILL");
  chrome.kill("SIGKILL");
  process.exit(code);
}
process.stdin.on("end", () => stop(0));
chrome.on("exit", (code) => {
  process.stderr.write(`lonely-chart: the browser stopped with ${code}\n`);
  stop(0);
});
app.on("exit", (code) => process.stderr.write(`lonely-chart: the application stopped with ${code}\n`));
chrome.on("error", (error) => {
  process.stderr.write(`lonely-chart: the browser cannot start: ${error.message}\n`);
  stop(1);
});
