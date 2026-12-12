import { describe, expect, test, vi } from "vitest";

import { oneAtATime } from "../src/showroom/queue.ts";

/** A turn of the event loop: what the queue gives the browser between two jobs. */
const nextTask = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

describe("the queue that records the tiles of the showroom", () => {
  test("runs the jobs in the order they came, one per task", async () => {
    const ran: string[] = [];
    const enqueue = oneAtATime(nextTask);
    enqueue(() => ran.push("a"));
    enqueue(() => ran.push("b"));
    enqueue(() => ran.push("c"));
    // Jobs that come near in the same callback do not run in that callback.
    expect(ran).toEqual([]);
    await nextTask();
    expect(ran).toEqual(["a"]);
    await nextTask();
    expect(ran).toEqual(["a", "b"]);
    await nextTask();
    expect(ran).toEqual(["a", "b", "c"]);
  });

  test("waits for a job that waits, such as the first formula loading MathJax", async () => {
    const ran: string[] = [];
    let finish = () => {};
    const enqueue = oneAtATime(nextTask);
    enqueue(() => new Promise<void>((resolve) => { ran.push("tex starts"); finish = () => { ran.push("tex ends"); resolve(); }; }));
    enqueue(() => ran.push("next"));
    await nextTask();
    await nextTask();
    expect(ran).toEqual(["tex starts"]);
    finish();
    await nextTask();
    await nextTask();
    expect(ran).toEqual(["tex starts", "tex ends", "next"]);
  });

  test("goes on after a job that fails, and reports the failure on the console", async () => {
    const report = vi.spyOn(console, "error").mockImplementation(() => {});
    const ran: string[] = [];
    const enqueue = oneAtATime(nextTask);
    enqueue(() => { throw new Error("this tile could not be recorded"); });
    enqueue(() => ran.push("after"));
    await nextTask();
    await nextTask();
    await nextTask();
    expect(ran).toEqual(["after"]);
    expect(report).toHaveBeenCalledWith(new Error("this tile could not be recorded"));
    report.mockRestore();
  });
});
