// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { beforeEach, describe, expect, inject, test, vi } from "vitest";

import {
  COMPILER_MARKER,
  EDIT_MARKER,
  EMBEDDED_COMPILER,
  EMBEDDED_EDIT,
  EMBEDDED_PICTURES,
  EMBEDDED_PLAN,
  type FileSource,
  PICTURES_MARKER,
  PLAN_MARKER,
  POLICIES,
  POLICY_MARKER,
  TITLE_MARKER,
  fillPage,
  offlineTemplate,
  scriptText,
  sourceJson,
} from "../src/offline.ts";

const built = { script: "run()", style: "p{color:red}", scriptHash: "SCRIPT=", styleHash: "STYLE=" };

describe("the template of the offline file", () => {
  test("holds each marker once, in the order the command line fills them, the data before the script", () => {
    const page = offlineTemplate(built);
    let at = -1;
    for (const marker of [POLICY_MARKER, TITLE_MARKER, PLAN_MARKER, EDIT_MARKER, PICTURES_MARKER, COMPILER_MARKER]) {
      expect(page.split(marker)).toHaveLength(2);
      expect(page.indexOf(marker)).toBeGreaterThan(at);
      at = page.indexOf(marker);
    }
    expect(page).toContain(`<script id="${EMBEDDED_PLAN}" type="application/json">${PLAN_MARKER}</script>`);
    expect(page).toContain(`<script id="${EMBEDDED_EDIT}" type="application/json">${EDIT_MARKER}</script>`);
    expect(page).toContain(`<script id="${EMBEDDED_PICTURES}" type="application/json">${PICTURES_MARKER}</script>`);
    expect(page).toContain(`<script id="${EMBEDDED_COMPILER}" type="application/wasm">${COMPILER_MARKER}</script>`);
    expect(page.indexOf(COMPILER_MARKER)).toBeLessThan(page.indexOf("<script type=\"module\">run()</script>"));
  });

  test("allows only its own script and style sheet, the images it makes itself or carries, and what the command line adds", () => {
    const page = offlineTemplate(built);
    expect(page).toContain(
      `default-src 'none'; script-src 'sha256-SCRIPT='${POLICY_MARKER}; style-src 'sha256-STYLE='; img-src blob: data:; base-uri 'none'; form-action 'none'`,
    );
    expect(page).not.toContain("unsafe-inline");
    expect(page).not.toContain("connect-src");
  });

  test("names what each kind of page adds as the command line does", () => {
    const rust = readFileSync(resolve(import.meta.dirname, "../../../apps/cli/src/offline.rs"), "utf8");
    const constant = (name: string) => new RegExp(`pub const ${name}: &str = "([^"]*)";`).exec(rust)?.[1];
    expect(POLICIES).toEqual({ served: constant("SERVED_POLICY"), file: constant("FILE_POLICY"), playOnly: constant("PLAY_ONLY_POLICY") });
    expect(POLICIES.file).not.toContain("'self'");
    expect(POLICIES.playOnly).not.toContain("wasm");
  });

  test("is filled as the command line fills an editable file, with every < of the data escaped", () => {
    const source: FileSource = { mode: "file", path: "a.lcl", text: "lcl: 1.0\n# </script><!--\n", files: ["b.mmd"], texts: { "z.mmd": "z", "b.mmd": "flowchart TD\n" } };
    const pictures = '{"generated/captures/root.png":"data:image/png;base64,iVBORw0KGgo="}';
    const page = fillPage(offlineTemplate(built), { title: '<A & "B">', plan: '{"t":"</script>"}', source, pictures, compiler: "AGFzbQ==" });
    expect(page).toContain(`script-src 'sha256-SCRIPT='${POLICIES.file}; style-src`);
    expect(page).toContain("<title>&lt;A &amp; &quot;B&quot;&gt;</title>");
    expect(page).toContain(`<script id="${EMBEDDED_PLAN}" type="application/json">{"t":"\\u003c/script>"}</script>`);
    expect(page).toContain(`<script id="${EMBEDDED_COMPILER}" type="application/wasm">AGFzbQ==</script>`);
    expect(page).toContain(`<script id="${EMBEDDED_PICTURES}" type="application/json">${pictures}</script>`);
    // A picture of a capture is a data: address the page carries; nothing is fetched.
    expect(page).toContain("img-src blob: data:;");
    expect(page).not.toContain("<!--lonely-chart:");
    // The keys in the order serde_json writes them, the texts sorted by path.
    expect(sourceJson(source)).toBe('{"files":["b.mmd"],"mode":"file","path":"a.lcl","sets":[],"text":"lcl: 1.0\\n# </script><!--\\n","texts":{"b.mmd":"flowchart TD\\n","z.mmd":"z"}}');
    expect(page.match(/<script/g)).toHaveLength(5);
    expect(() => fillPage("<html></html>", { title: "", plan: "{}", source, pictures: "{}", compiler: "" })).toThrow("must hold");
  });

  test("refuses a script or a style sheet that would end its element early", () => {
    expect(() => offlineTemplate({ ...built, script: 'a("</SCRIPT>")' })).toThrow("could end its element early");
    expect(() => offlineTemplate({ ...built, script: 'a("<!--<script>")' })).toThrow("`<!--`");
    expect(() => offlineTemplate({ ...built, style: "p{}</style>" })).toThrow("could end its element early");
  });

  test("writes a script so that its element ends where it should, and it means the same", () => {
    const code = 'globalThis.seen = ["<!--", "<SCRIPT src=x>", `</script>`, /<script/.source];';
    const safe = scriptText(code);
    expect(safe).not.toMatch(/<!--|<\/?script/i);
    expect(() => offlineTemplate({ ...built, script: safe })).not.toThrow();
    new Function(safe)();
    expect((globalThis as { seen?: string[] }).seen).toEqual(["<!--", "<SCRIPT src=x>", "</script>", "\\x3Cscript"]);
    expect(scriptText("if (a < b && c<d) run()")).toBe("if (a < b && c<d) run()");
    expect(() => offlineTemplate({ ...built, script: `a("${PLAN_MARKER}")` })).toThrow("holds a marker");
  });

  test("is committed for the command line, with its markers", () => {
    const committed = readFileSync(resolve(import.meta.dirname, "../../../apps/cli/assets/offline-player.html"), "utf8");
    for (const marker of [POLICY_MARKER, TITLE_MARKER, PLAN_MARKER, EDIT_MARKER, COMPILER_MARKER]) expect(committed.split(marker)).toHaveLength(2);
  });
});

describe("the page with an embedded plan", () => {
  // The system's appearance, and what the page asked to hear when it changes.
  let dark = false;
  let changed: Array<() => void> = [];

  beforeEach(() => {
    dark = false;
    changed = [];
    vi.resetModules();
    globalThis.requestAnimationFrame = () => 0;
    globalThis.cancelAnimationFrame = () => {};
    globalThis.ResizeObserver = class {
      observe(): void {}
      disconnect(): void {}
      unobserve(): void {}
    };
    window.matchMedia = ((query: string) => ({
      matches: query === "(prefers-color-scheme: dark)" && dark,
      media: query,
      addEventListener: (_type: string, listener: () => void) => changed.push(listener),
    })) as unknown as typeof window.matchMedia;
    globalThis.fetch = () => Promise.reject(new Error("the offline page must not fetch"));
  });

  function page(plan: string): void {
    document.body.innerHTML = '<div id="app"></div>';
    const element = document.createElement("script");
    element.id = EMBEDDED_PLAN;
    element.type = "application/json";
    // As the command line writes it: every `<` escaped.
    element.textContent = plan.replaceAll("<", "\\u003c");
    document.body.append(element);
  }

  test("plays the embedded plan without loading anything", async () => {
    const plan = inject("plans")["osi-model"];
    if (!plan) throw new Error("no plan osi-model");
    page(plan);
    await import("../src/main.ts");
    expect(document.querySelector("h1")?.textContent).toBe("The OSI model, and what TCP/IP implements");
    expect(document.title).toBe("The OSI model, and what TCP/IP implements · lonely-chart");
    expect(document.querySelectorAll("nav button[data-scene]")).toHaveLength(6);
    expect(document.querySelector("#lc-file")).toBeNull();
  });

  test("draws in the dark theme when the system asks, and follows a change at once", async () => {
    const plan = inject("plans")["osi-model"];
    if (!plan) throw new Error("no plan osi-model");
    dark = true;
    page(plan);
    await import("../src/main.ts");
    const style = document.documentElement.style;
    expect(style.getPropertyValue("--lc-canvas")).toBe("#15181e");
    expect(style.getPropertyValue("color-scheme")).toBe("dark");
    expect(document.querySelector("svg > rect")?.getAttribute("fill")).toBe("#15181e");
    dark = false;
    for (const listener of changed) listener();
    expect(style.getPropertyValue("--lc-canvas")).toBe("#f6f6f3");
    expect(style.getPropertyValue("color-scheme")).toBe("light");
    expect(document.querySelector("svg > rect")?.getAttribute("fill")).toBe("#f6f6f3");
    expect(document.querySelectorAll("nav button[data-scene]")).toHaveLength(6);
  });

  test("draws in the theme its address names, whatever the system asks, and keeps it", async () => {
    const plan = inject("plans")["osi-model"];
    if (!plan) throw new Error("no plan osi-model");
    dark = true;
    history.replaceState(null, "", "?theme=light");
    page(plan);
    await import("../src/main.ts");
    const style = document.documentElement.style;
    expect(style.getPropertyValue("--lc-canvas")).toBe("#f6f6f3");
    for (const listener of changed) listener();
    expect(style.getPropertyValue("--lc-canvas")).toBe("#f6f6f3");
    history.replaceState(null, "", location.pathname);
  });

  test("says what is wrong with an embedded plan it cannot read", async () => {
    page("{ not json");
    await import("../src/main.ts");
    expect(document.querySelector("h1")?.textContent).toBe("This plan cannot be played");
  });
});
