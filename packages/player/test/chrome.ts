// A small driver of Google Chrome over the Chrome DevTools Protocol, written on the WebSocket
// that Node carries, so that the tests of a real browser need no dependency. It launches a
// headless Chrome that is already installed, opens pages, evaluates expressions in them, and
// collects what the page reported: console messages, exceptions and requests.
import { type ChildProcess, spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/** Where Chrome is looked for: the variable first, then the usual places on macOS and Linux. */
const CANDIDATES = [
  process.env.LONELY_CHART_CHROME,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/google-chrome-stable",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
];

/** The path of an installed Chrome, or `undefined` when none is found. */
export function findChrome(): string | undefined {
  return CANDIDATES.find((path): path is string => path !== undefined && path !== "" && existsSync(path));
}

/** A message of the protocol that is not the answer to a command. */
export interface ProtocolEvent {
  readonly method: string;
  readonly params: Record<string, unknown>;
  readonly sessionId?: string;
}

interface Waiting {
  readonly resolve: (value: Record<string, unknown>) => void;
  readonly reject: (error: Error) => void;
}

/** A headless Chrome and its one connection. */
export class Chrome {
  private next = 0;
  private readonly waiting = new Map<number, Waiting>();
  private readonly listeners: Array<(event: ProtocolEvent) => void> = [];
  private readonly process: ChildProcess;
  private readonly socket: WebSocket;
  private readonly profile: string;

  private constructor(process: ChildProcess, socket: WebSocket, profile: string) {
    this.process = process;
    this.socket = socket;
    this.profile = profile;
    socket.addEventListener("message", (message) => {
      const data = JSON.parse(String(message.data)) as {
        id?: number;
        result?: Record<string, unknown>;
        error?: { message: string };
      } & ProtocolEvent;
      if (data.id === undefined) {
        for (const listener of this.listeners) listener(data);
        return;
      }
      const waiting = this.waiting.get(data.id);
      this.waiting.delete(data.id);
      if (data.error) waiting?.reject(new Error(data.error.message));
      else waiting?.resolve(data.result ?? {});
    });
  }

  /** Launches Chrome at `path`, headless, with a profile of its own that is removed on close. */
  static async launch(path: string): Promise<Chrome> {
    const profile = mkdtempSync(join(tmpdir(), "lonely-chart-chrome-"));
    const args = [
      "--headless=new",
      "--remote-debugging-port=0",
      `--user-data-dir=${profile}`,
      "--no-first-run",
      "--no-default-browser-check",
      "--disable-extensions",
      "--hide-scrollbars",
      "--mute-audio",
      "about:blank",
    ];
    // The pages are this repository's own files: on a Linux runner, whose kernel may refuse
    // the namespaces of Chrome's sandbox, the sandbox is left out.
    if (process.platform === "linux") args.unshift("--no-sandbox");
    const child = spawn(path, args, { stdio: ["ignore", "ignore", "pipe"] });
    const address = await new Promise<string>((resolve, reject) => {
      let said = "";
      child.stderr?.on("data", (chunk: Buffer) => {
        said += chunk.toString();
        const found = /DevTools listening on (ws:\/\/\S+)/.exec(said);
        if (found?.[1]) resolve(found[1]);
      });
      child.on("exit", (code) => reject(new Error(`Chrome stopped with ${code} before it listened: ${said}`)));
    });
    const socket = new WebSocket(address);
    await new Promise((resolve, reject) => {
      socket.addEventListener("open", resolve, { once: true });
      socket.addEventListener("error", () => reject(new Error("the connection to Chrome failed")), { once: true });
    });
    return new Chrome(child, socket, profile);
  }

  /** Sends one command, to the browser or, with `session`, to one page. */
  send(method: string, params: Record<string, unknown> = {}, session?: string): Promise<Record<string, unknown>> {
    const id = ++this.next;
    return new Promise((resolve, reject) => {
      this.waiting.set(id, { resolve, reject });
      this.socket.send(JSON.stringify({ id, method, params, sessionId: session }));
    });
  }

  /** Hears every event of every page. */
  listen(listener: (event: ProtocolEvent) => void): void {
    this.listeners.push(listener);
  }

  /** Opens a blank page of `width` by `height` pixels, ready to be sent somewhere. */
  async page(width: number, height: number): Promise<Page> {
    const { targetId } = (await this.send("Target.createTarget", { url: "about:blank" })) as { targetId: string };
    const { sessionId } = (await this.send("Target.attachToTarget", { targetId, flatten: true })) as { sessionId: string };
    const page = new Page(this, sessionId, targetId);
    for (const domain of ["Runtime", "Log", "Page", "Network"]) await page.send(`${domain}.enable`);
    await page.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
    return page;
  }

  /** Stops Chrome, waits until it has exited, and removes its profile. */
  async close(): Promise<void> {
    this.socket.close();
    const exited = new Promise((resolve) => this.process.once("exit", resolve));
    this.process.kill();
    await exited;
    rmSync(this.profile, { recursive: true, force: true, maxRetries: 5 });
  }
}

/** One page of Chrome, and what it reported since it was opened. */
export class Page {
  /** The events of this page, in the order they came. */
  readonly events: ProtocolEvent[] = [];
  private readonly chrome: Chrome;
  private readonly session: string;
  private readonly target: string;

  constructor(chrome: Chrome, session: string, target: string) {
    this.chrome = chrome;
    this.session = session;
    this.target = target;
    chrome.listen((event) => {
      if (event.sessionId === session) this.events.push(event);
    });
  }

  /** Sends one command to this page. */
  send(method: string, params: Record<string, unknown> = {}): Promise<Record<string, unknown>> {
    return this.chrome.send(method, params, this.session);
  }

  /** Runs `source` before any script of every document this page opens, past its policy. */
  async beforeEveryDocument(source: string): Promise<void> {
    await this.send("Page.addScriptToEvaluateOnNewDocument", { source });
  }

  /** Opens `url` and waits until its load event. */
  async open(url: string): Promise<void> {
    const loaded = this.next("Page.loadEventFired");
    await this.send("Page.navigate", { url });
    await loaded;
  }

  /** Asks for the light or the dark appearance, as a system setting would. */
  async appearance(scheme: "light" | "dark"): Promise<void> {
    await this.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: scheme }] });
  }

  /** The value of `expression` in the page, awaited when it is a promise. */
  async evaluate<T>(expression: string): Promise<T> {
    const answer = (await this.send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })) as {
      result: { value: T };
      exceptionDetails?: { exception?: { description?: string }; text: string };
    };
    if (answer.exceptionDetails) {
      throw new Error(answer.exceptionDetails.exception?.description ?? answer.exceptionDetails.text);
    }
    return answer.result.value;
  }

  /** Waits until `expression` is true in the page, polling every 20 milliseconds. */
  async until(expression: string, timeoutMs: number): Promise<void> {
    const end = Date.now() + timeoutMs;
    while (!(await this.evaluate<boolean>(expression))) {
      if (Date.now() > end) throw new Error(`still false after ${timeoutMs} ms: ${expression}`);
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
  }

  /** Closes this page. */
  async close(): Promise<void> {
    await this.chrome.send("Target.closeTarget", { targetId: this.target });
  }

  private next(method: string): Promise<void> {
    const seen = this.events.length;
    return new Promise((resolve) => {
      const check = (): void => {
        if (this.events.slice(seen).some((event) => event.method === method)) resolve();
        else setTimeout(check, 10);
      };
      check();
    });
  }
}
