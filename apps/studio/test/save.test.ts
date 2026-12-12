// The autosave of design 10, decision 7: a write 1 second after the last edit, even when the
// text does not parse; a change on disk taken in only while nothing is unsaved; a conflict when
// both changed, resolved by the person; and Retry after a failure.
import { afterEach, describe, expect, test, vi } from "vitest";

import { saveDocument } from "../src/disk.ts";
import { SAVE_DELAY_MS, type SaveResult, createSaver } from "../src/save.ts";

afterEach(() => {
  vi.useRealTimers();
});

/** A fake write of `serve`: it keeps the file and its digest, and answers as the binary does. */
function fakeDisk(text: string) {
  const file = { text, digest: `d0` };
  let count = 0;
  const writes: Array<{ text: string; digest: string }> = [];
  let failing: string | null = null;
  const save = async (sent: string, digest: string): Promise<SaveResult> => {
    writes.push({ text: sent, digest });
    if (failing) return { kind: "failed", message: failing };
    if (digest !== file.digest) return { kind: "conflict", digest: file.digest, message: "The file changed on disk since the studio read it. Read it again before saving." };
    count += 1;
    file.text = sent;
    file.digest = `d${count}`;
    return { kind: "saved", digest: file.digest };
  };
  return {
    file,
    writes,
    save,
    fail: (message: string | null) => {
      failing = message;
    },
    changeOnDisk: (changed: string) => {
      count += 1;
      file.text = changed;
      file.digest = `d${count}`;
    },
  };
}

const settle = async (ms = 0) => {
  await vi.advanceTimersByTimeAsync(ms);
};

describe("the autosave", () => {
  test("writes one second after the last edit, once for a burst of typing", async () => {
    vi.useFakeTimers();
    const disk = fakeDisk("a");
    const saver = createSaver({ save: disk.save, text: "a", digest: "d0" });
    expect(saver.getState()).toEqual({ kind: "saved" });
    saver.edited("ab");
    expect(saver.getState()).toEqual({ kind: "pending" });
    await settle(SAVE_DELAY_MS - 1);
    saver.edited("abc");
    await settle(SAVE_DELAY_MS - 1);
    expect(disk.writes).toEqual([]);
    await settle(1);
    expect(disk.writes).toEqual([{ text: "abc", digest: "d0" }]);
    expect(saver.getState()).toEqual({ kind: "saved" });
    expect(disk.file.text).toBe("abc");
  });

  test("writes text that does not parse, and nothing when the text comes back to what is saved", async () => {
    vi.useFakeTimers();
    const disk = fakeDisk("title: x");
    const saver = createSaver({ save: disk.save, text: "title: x", digest: "d0" });
    saver.edited("title: [x");
    saver.edited("title: x");
    expect(saver.getState()).toEqual({ kind: "saved" });
    await settle(SAVE_DELAY_MS);
    expect(disk.writes).toEqual([]);
    saver.edited("title: [x");
    await settle(SAVE_DELAY_MS);
    expect(disk.file.text).toBe("title: [x");
  });

  test("writes again what was typed while it was saving, with the new digest", async () => {
    vi.useFakeTimers();
    const disk = fakeDisk("a");
    let release: () => void = () => {};
    const slow = (text: string, digest: string) =>
      new Promise<SaveResult>((resolve) => {
        release = () => void disk.save(text, digest).then(resolve);
      });
    const saver = createSaver({ save: slow, text: "a", digest: "d0" });
    saver.edited("ab");
    await settle(SAVE_DELAY_MS);
    expect(saver.getState()).toEqual({ kind: "saving" });
    saver.edited("abc");
    release();
    await settle();
    expect(saver.getState()).toEqual({ kind: "pending" });
    await settle(SAVE_DELAY_MS);
    release();
    await settle();
    expect(disk.writes.map((write) => write.digest)).toEqual(["d0", "d1"]);
    expect(disk.file.text).toBe("abc");
    expect(saver.getState()).toEqual({ kind: "saved" });
  });

  test("saves at once when asked, as Ctrl or Cmd S does", async () => {
    vi.useFakeTimers();
    const disk = fakeDisk("a");
    const saver = createSaver({ save: disk.save, text: "a", digest: "d0" });
    saver.edited("ab");
    await saver.saveNow();
    expect(disk.file.text).toBe("ab");
    expect(saver.getState()).toEqual({ kind: "saved" });
    await settle(SAVE_DELAY_MS);
    expect(disk.writes).toHaveLength(1);
  });

  test("takes a change on disk only while nothing is unsaved", async () => {
    vi.useFakeTimers();
    const disk = fakeDisk("a");
    const saver = createSaver({ save: disk.save, text: "a", digest: "d0" });
    expect(saver.disk({ text: "a", digest: "d0" })).toBe("same");
    disk.changeOnDisk("from disk");
    expect(saver.disk({ text: "from disk", digest: disk.file.digest })).toBe("take");
    saver.edited("from disk");
    expect(saver.getState()).toEqual({ kind: "saved" });
    saver.edited("mine");
    disk.changeOnDisk("theirs");
    expect(saver.disk({ text: "theirs", digest: disk.file.digest })).toBe("keep");
    expect(saver.getState()).toMatchObject({ kind: "conflict", disk: { text: "theirs" } });
    await settle(SAVE_DELAY_MS);
    // Nothing is written over the file while the conflict waits for the person.
    expect(disk.writes).toEqual([]);
  });

  test("asks to read again later when a read arrives while a write is on its way", async () => {
    vi.useFakeTimers();
    const disk = fakeDisk("a");
    let release: () => void = () => {};
    const slow = (text: string, digest: string) =>
      new Promise<SaveResult>((resolve) => {
        release = () => void disk.save(text, digest).then(resolve);
      });
    const saver = createSaver({ save: slow, text: "a", digest: "d0" });
    saver.edited("ab");
    await settle(SAVE_DELAY_MS);
    // The read already shows the write, whose answer has not come back: no conflict.
    expect(saver.disk({ text: "ab", digest: "d1" })).toBe("later");
    release();
    await settle();
    expect(saver.disk({ text: "ab", digest: "d1" })).toBe("same");
    expect(saver.getState()).toEqual({ kind: "saved" });
  });

  test("on a conflict, keeps the person's text when asked, over the file's new digest", async () => {
    vi.useFakeTimers();
    const disk = fakeDisk("a");
    const saver = createSaver({ save: disk.save, text: "a", digest: "d0" });
    disk.changeOnDisk("theirs");
    saver.edited("mine");
    await settle(SAVE_DELAY_MS);
    expect(saver.getState()).toMatchObject({ kind: "conflict", disk: null });
    await saver.keepMine();
    expect(disk.file.text).toBe("mine");
    expect(saver.getState()).toEqual({ kind: "saved" });
  });

  test("on a conflict, takes the file when asked, which is then what is saved", async () => {
    vi.useFakeTimers();
    const disk = fakeDisk("a");
    const saver = createSaver({ save: disk.save, text: "a", digest: "d0" });
    saver.edited("mine");
    disk.changeOnDisk("theirs");
    expect(saver.disk({ text: "theirs", digest: disk.file.digest })).toBe("keep");
    expect(saver.takeFile()).toBe("theirs");
    saver.edited("theirs");
    expect(saver.getState()).toEqual({ kind: "saved" });
    await settle(SAVE_DELAY_MS);
    expect(disk.writes).toEqual([]);
  });

  test("says why a write failed, and writes again on Retry", async () => {
    vi.useFakeTimers();
    const disk = fakeDisk("a");
    const saver = createSaver({ save: disk.save, text: "a", digest: "d0" });
    disk.fail("The studio cannot reach lonely-chart serve.");
    saver.edited("ab");
    await settle(SAVE_DELAY_MS);
    expect(saver.getState()).toEqual({ kind: "failed", message: "The studio cannot reach lonely-chart serve." });
    disk.fail(null);
    // Going on editing tries again, as Retry does.
    saver.edited("abc");
    await settle(SAVE_DELAY_MS);
    expect(disk.file.text).toBe("abc");
    await saver.saveNow();
    expect(saver.getState()).toEqual({ kind: "saved" });
  });
});

describe("the write through serve", () => {
  const ROOT = "/0123456789abcdef0123456789abcdef/";
  const answer = (status: number, body: unknown) => async () => (typeof body === "string" ? new Response(body, { status }) : Response.json(body, { status }));

  test("sends the studio's request: PUT of JSON with the header and the digest", async () => {
    const seen: Array<{ url: string; init: RequestInit | undefined }> = [];
    const fetcher = (async (url: string, init?: RequestInit) => {
      seen.push({ url, init });
      return Response.json({ path: "a b.lcl", digest: "9-1" });
    }) as typeof fetch;
    expect(await saveDocument(fetcher, ROOT, "a b.lcl", "lcl: 1.0\n", "8-0")).toEqual({ kind: "saved", digest: "9-1" });
    expect(seen[0]?.url).toBe(`${ROOT}api/documents/a%20b.lcl`);
    expect(seen[0]?.init).toMatchObject({
      method: "PUT",
      headers: { "X-Lonely-Chart": "1", "Content-Type": "application/json", "If-Match": "8-0" },
      body: JSON.stringify({ text: "lcl: 1.0\n" }),
    });
  });

  test("gives a conflict with the digest the file has, and a failure with what serve said", async () => {
    expect(await saveDocument(answer(412, { message: "The file changed on disk since the studio read it. Read it again before saving.", digest: "5-2" }) as unknown as typeof fetch, ROOT, "a.lcl", "x", "1-0")).toEqual({
      kind: "conflict",
      digest: "5-2",
      message: "The file changed on disk since the studio read it. Read it again before saving.",
    });
    expect(await saveDocument(answer(413, "The document is 9000000 bytes, more than the 8 MiB a document may have.") as unknown as typeof fetch, ROOT, "a.lcl", "x", "1-0")).toEqual({
      kind: "failed",
      message: "The document is 9000000 bytes, more than the 8 MiB a document may have.",
    });
    const down = (async () => {
      throw new TypeError("Failed to fetch");
    }) as typeof fetch;
    expect(await saveDocument(down, ROOT, "a.lcl", "x", "1-0")).toEqual({
      kind: "failed",
      message: "The studio cannot reach lonely-chart serve. Start it again; the studio saves when it answers.",
    });
  });
});
