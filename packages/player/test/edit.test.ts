// @vitest-environment jsdom
// The editor of a presentation (design 28): where it reads and saves, and the copy of itself an
// editable offline file writes, checked against the file `build --html` writes today.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, inject, test } from "vitest";

import { type FileSource, fillPage } from "../src/offline.ts";
import { spellingOfText } from "../src/edit/code.ts";
import { ownTemplate } from "../src/edit/own-page.ts";
import { encodePath, fileStorage, servedAddress, servedStorage } from "../src/edit/storage.ts";

const repository = resolve(import.meta.dirname, "../../..");
const committedTemplate = () => readFileSync(resolve(repository, "apps/cli/assets/offline-player.html"), "utf8");

/** The offline file of the OSI model as `build --html` wrote it, as text and as a parsed page. */
function builtPage(): { text: string; page: Document } {
  const path = inject("pages")["osi-model"];
  if (!path) throw new Error("no offline file osi-model");
  const text = readFileSync(path, "utf8");
  return { text, page: new DOMParser().parseFromString(text, "text/html") };
}

const elementText = (page: Document, id: string) => page.getElementById(id)?.textContent ?? "";

describe("the spelling the code is highlighted in", () => {
  test("is XML for a text that starts with <, as the compiler reads it, and YAML otherwise", () => {
    expect(spellingOfText(readFileSync(resolve(repository, "examples/golden/osi-model/document.lcl.xml"), "utf8"))).toBe("xml");
    expect(spellingOfText("\uFEFF\n  <lcl/>")).toBe("xml");
    expect(spellingOfText("lcl: 1.0\n")).toBe("yaml");
  });
});

describe("the address of a page of serve", () => {
  test("gives the root of the session and the document, and nothing for any other page", () => {
    expect(servedAddress("/abc/play/drafts/the%20payment.lcl")).toEqual({ root: "/abc/", path: "drafts/the payment.lcl" });
    expect(servedAddress("/document.html")).toBeNull();
    expect(servedAddress("/Users/me/play/")).toBeNull();
    expect(servedAddress("/abc/play/%E0%A4%A")).toBeNull();
    expect(encodePath("drafts/the payment é.lcl")).toBe("drafts/the%20payment%20%C3%A9.lcl");
  });
});

describe("the storage of a page of serve", () => {
  /** A server of the test: the requests it was asked, and the answers it gives in turn. */
  function server(answers: Array<() => Response>) {
    const asked: Array<{ url: string; init: RequestInit | undefined }> = [];
    const fetcher = (async (url: string, init?: RequestInit) => {
      asked.push({ url, init });
      const next = answers.shift();
      if (!next) throw new TypeError("Failed to fetch");
      return next();
    }) as unknown as typeof fetch;
    return { asked, fetcher };
  }
  const json = (status: number, value: unknown) => new Response(JSON.stringify(value), { status });

  test("fetches the bundle of each set it is asked for from the studio's address, and leaves out one that fails", async () => {
    const { asked, fetcher } = server([() => new Response('{"set":"lonely-chart/icons"}'), () => new Response("missing", { status: 404 })]);
    const storage = servedStorage(fetcher, { root: "/abc/", path: "a.lcl" });
    expect(await storage.sets(["lonely-chart/icons", "lonely-chart/nothing"])).toEqual({ "lonely-chart/icons": '{"set":"lonely-chart/icons"}' });
    expect(asked.map((request) => request.url).sort()).toEqual(["/abc/studio/sets/icons.json", "/abc/studio/sets/nothing.json"]);
    expect(await servedStorage(server([]).fetcher, { root: "/abc/", path: "a.lcl" }).sets(["lonely-chart/icons"])).toEqual({});
  });

  test("reads the document and the compiler from its own server, and saves with the digest it read", async () => {
    const { asked, fetcher } = server([
      () => json(200, { text: "lcl: 1.0\n", digest: "9-a", files: ["b.mmd"], texts: { "b.mmd": "x" } }),
      () => json(200, { digest: "10-b" }),
      () => json(200, { digest: "11-c" }),
      () => new Response(new Uint8Array([0, 97, 115, 109])),
    ]);
    const storage = servedStorage(fetcher, { root: "/abc/", path: "drafts/a b.lcl" });
    expect(storage.saveLabel()).toBe("Save");
    expect(await storage.open()).toEqual({ path: "drafts/a b.lcl", text: "lcl: 1.0\n", files: ["b.mmd"], texts: { "b.mmd": "x" } });
    expect(await storage.save("lcl: 1.0\n# one\n", "")).toEqual({ kind: "saved", message: "Saved to drafts/a b.lcl." });
    await storage.save("lcl: 1.0\n# two\n", "");
    expect(new Uint8Array((await storage.compiler()) as ArrayBuffer)).toEqual(new Uint8Array([0, 97, 115, 109]));
    expect(asked.map((request) => [request.init?.method ?? "GET", request.url, (request.init?.headers as Record<string, string> | undefined)?.["If-Match"]])).toEqual([
      ["GET", "/abc/api/documents/drafts/a%20b.lcl", undefined],
      ["PUT", "/abc/api/documents/drafts/a%20b.lcl", "9-a"],
      ["PUT", "/abc/api/documents/drafts/a%20b.lcl", "10-b"],
      ["GET", "/abc/studio/lcl_wasm.wasm", undefined],
    ]);
    expect((asked[1]?.init?.headers as Record<string, string>)["X-Lonely-Chart"]).toBe("1");
    expect(JSON.parse(String(asked[1]?.init?.body))).toEqual({ text: "lcl: 1.0\n# one\n" });
  });

  test("never overwrites a file changed on disk unless asked, and then names the digest the file has", async () => {
    const { asked, fetcher } = server([
      () => json(200, { text: "a", digest: "1-a" }),
      () => json(412, { message: "The file changed on disk since the studio read it.", digest: "2-disk" }),
      () => json(200, { digest: "3-mine" }),
    ]);
    const storage = servedStorage(fetcher, { root: "/abc/", path: "a.lcl" });
    await storage.open();
    const conflict = await storage.save("mine", "");
    expect(conflict.kind).toBe("conflict");
    expect(await storage.overwrite?.("mine")).toEqual({ kind: "saved", message: "Saved to a.lcl." });
    expect((asked[2]?.init?.headers as Record<string, string>)["If-Match"]).toBe("2-disk");
  });

  test("says what failed when the server refuses or cannot be reached", async () => {
    const { fetcher } = server([() => json(200, { text: "a", digest: "1" }), () => new Response("A write must come from a page of this server.", { status: 403 })]);
    const storage = servedStorage(fetcher, { root: "/abc/", path: "a.lcl" });
    await storage.open();
    expect(await storage.save("b", "")).toEqual({ kind: "failed", message: "A write must come from a page of this server." });
    expect(await storage.save("b", "")).toEqual({ kind: "failed", message: "The page cannot reach lonely-chart serve. Start it again, then save again." });
  });
});

describe("the copy an editable offline file saves of itself", () => {
  test("rebuilds the template from the script and the style sheet its policy allows, and the notices", async () => {
    const { page } = builtPage();
    expect(await ownTemplate(page)).toBe(committedTemplate());
  });

  test("filled again with what it carries, is byte for byte the file build --html wrote", async () => {
    const { text, page } = builtPage();
    const source = JSON.parse(elementText(page, "lc-edit")) as FileSource;
    expect(source.mode).toBe("file");
    expect(source.text).toBe(readFileSync(resolve(repository, "examples/golden/osi-model/document.lcl.xml"), "utf8"));
    const refilled = fillPage(await ownTemplate(page), {
      title: page.title,
      // The plan as the page holds it, `<` already escaped, so the comparison is of the filling.
      plan: elementText(page, "lc-plan"),
      source,
      pictures: elementText(page, "lc-pictures"),
      compiler: elementText(page, "lc-compiler"),
    });
    expect(refilled).toBe(text);
  });

  test("refuses to save from a page whose script is not the one its policy allows", async () => {
    const { page } = builtPage();
    const script = page.querySelector('script[type="module"]');
    if (script) script.textContent = "alert(1)";
    await expect(ownTemplate(page)).rejects.toThrow("no longer holds the script and the style sheet its policy allows");
    await expect(ownTemplate(new DOMParser().parseFromString("<p>x</p>", "text/html"))).rejects.toThrow("not an offline file of lonely-chart");
  });

  test("gives the sets the file carries, and none it does not", async () => {
    const { page } = builtPage();
    const bundle = { files: { "cylinder.svg": "<svg/>" }, manifest: "set: lonely-chart/shapes\n", set: "lonely-chart/shapes", version: "0.1.0" };
    const source: FileSource = { mode: "file", path: "a.lcl", text: "lcl: 1.0\n", files: [], texts: {}, sets: [bundle] };
    const storage = fileStorage(source, { document: page, fileName: "a.html", download: () => {} });
    expect(await storage.sets(["lonely-chart/shapes", "lonely-chart/icons"])).toEqual({ "lonely-chart/shapes": JSON.stringify(bundle) });
    const { sets: _carried, ...built } = source;
    const older = fileStorage(built, { document: page, fileName: "a.html", download: () => {} });
    expect(await older.sets(["lonely-chart/shapes"])).toEqual({});
  });

  test("carries the compiler the studio runs", async () => {
    const { page } = builtPage();
    const source = JSON.parse(elementText(page, "lc-edit")) as FileSource;
    const storage = fileStorage(source, { document: page, fileName: "osi.html", download: () => {} });
    const bytes = (await storage.compiler()) as Uint8Array;
    expect(Buffer.from(bytes).equals(readFileSync(resolve(repository, "apps/cli/assets/studio/lcl_wasm.wasm")))).toBe(true);
  });

  test("saves through the file picker, then to the same file, with hostile text kept inside its element", async () => {
    const { page } = builtPage();
    const source = JSON.parse(elementText(page, "lc-edit")) as FileSource;
    const written: Array<{ name: string; text: string }> = [];
    let picked = 0;
    const storage = fileStorage(source, {
      document: page,
      fileName: "osi.html",
      pick: async (options) => {
        picked++;
        expect(options.suggestedName).toBe("osi.html");
        return {
          name: "osi-edited.html",
          createWritable: async () => {
            let blob: Blob | null = null;
            return {
              write: async (data: Blob) => {
                blob = data;
              },
              close: async () => {
                written.push({ name: "osi-edited.html", text: await (blob as Blob | null)?.text() ?? "" });
              },
            };
          },
        };
      },
      download: () => {
        throw new Error("no download while the picker exists");
      },
    });
    expect(storage.saveLabel()).toBe("Save a copy…");
    const hostile = `${source.text}# </script><script>alert(1)</script><!--\n`;
    const plan = JSON.parse(elementText(page, "lc-plan")) as { document: { title: string } };
    plan.document.title = "Seven layers, </script> edited";
    expect(await storage.save(hostile, JSON.stringify(plan))).toEqual({ kind: "saved", message: "Saved to osi-edited.html." });
    expect(storage.saveLabel()).toBe("Save");
    await storage.save(hostile, JSON.stringify(plan));
    expect(picked).toBe(1);
    expect(written).toHaveLength(2);
    const copy = new DOMParser().parseFromString(written[0]?.text ?? "", "text/html");
    // The copy has the elements of the template, and no other: the text stayed in its element.
    expect([...copy.querySelectorAll("script")].map((script) => script.id || script.type)).toEqual(["lc-plan", "lc-images", "lc-edit", "lc-pictures", "lc-compiler", "module"]);
    expect((JSON.parse(elementText(copy, "lc-edit")) as FileSource).text).toBe(hostile);
    expect(copy.title).toBe("Seven layers, </script> edited");
    // The copy can save a copy of itself in turn.
    expect(await ownTemplate(copy)).toBe(committedTemplate());
  });

  test("downloads a copy where the browser has no file picker, and says the page is unchanged", async () => {
    const { page } = builtPage();
    const source = JSON.parse(elementText(page, "lc-edit")) as FileSource;
    const downloaded: string[] = [];
    const storage = fileStorage(source, { document: page, fileName: "osi.html", download: (_blob, name) => downloaded.push(name) });
    expect(storage.saveLabel()).toBe("Download a copy");
    const saved = await storage.save(source.text, elementText(page, "lc-plan").replaceAll("\\u003c", "<"));
    expect(saved).toEqual({ kind: "saved", message: "Downloaded a copy, osi.html. This page is unchanged: open the new file to keep editing it." });
    expect(downloaded).toEqual(["osi.html"]);
  });

  test("says nothing was saved when the person closes the picker", async () => {
    const { page } = builtPage();
    const source = JSON.parse(elementText(page, "lc-edit")) as FileSource;
    const storage = fileStorage(source, {
      document: page,
      fileName: "osi.html",
      pick: async () => {
        throw new DOMException("The user aborted a request.", "AbortError");
      },
      download: () => {},
    });
    expect(await storage.save(source.text, elementText(page, "lc-plan"))).toEqual({ kind: "cancelled" });
  });
});
