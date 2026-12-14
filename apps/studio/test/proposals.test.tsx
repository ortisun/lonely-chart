// @vitest-environment jsdom
// The proposals of an agent in the studio: what the banner says, the difference with each line
// said in words, Accept offered only when nothing is unsaved, and the request `serve` receives.
// `serve` is a fake that answers as the binary does; the binary's own answers are tested in
// apps/cli/src/review.rs.
import { act } from "react";
import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { Proposals } from "../src/proposals-panel.tsx";
import { type ListedProposal, acceptProposal, diffLines, proposalsAddress, proposalsWords, readProposals, shownProposals } from "../src/proposals.ts";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const ROOT = "/0123456789abcdef0123456789abcdef/";
const DIFF = "--- a/tea.lcl\n+++ b/tea.lcl\n@@ -6,3 +6,3 @@\n     - id: kettle\n-      title: Kettle\n+      title: Electric kettle\n";

const ready: ListedProposal = { name: "tea-6c9b98a08948.json", summary: "Name the kind of kettle.", operations: 1, state: "ready", diff: DIFF, message: null };
const changed: ListedProposal = {
  name: "tea-0a1b2c3d4e5f.json",
  summary: "Say what the cup holds.",
  operations: 2,
  state: "changed",
  diff: null,
  message: "`tea.lcl` changed since the proposal was written, so its operations may no longer mean what they meant. Nothing was written. Ask the agent for a new proposal over the document as it is now.",
};
const applied: ListedProposal = { ...ready, name: "tea-111111111111.json", state: "applied", diff: null };

describe("the words and the requests", () => {
  test("the banner counts the proposals that apply and those that no longer do", () => {
    expect(proposalsWords([ready])).toBe("An agent proposes a change to this document.");
    expect(proposalsWords([ready, ready, changed])).toBe("An agent proposes 2 changes to this document, and 1 no longer applies.");
    expect(proposalsWords([changed])).toBe("A proposal of an agent no longer applies to this document.");
    expect(proposalsWords([changed, changed])).toBe("2 proposals of an agent no longer apply to this document.");
    expect(shownProposals([ready, applied, changed]).map((proposal) => proposal.name)).toEqual([ready.name, changed.name]);
  });

  test("a difference is read line by line, each with what it does", () => {
    expect(diffLines(DIFF)).toEqual([
      { kind: "file", text: "--- a/tea.lcl" },
      { kind: "file", text: "+++ b/tea.lcl" },
      { kind: "hunk", text: "@@ -6,3 +6,3 @@" },
      { kind: "same", text: "    - id: kettle" },
      { kind: "removed", text: "      title: Kettle" },
      { kind: "added", text: "      title: Electric kettle" },
    ]);
  });

  test("the proposals are read and accepted at the document's address, with the studio's header", async () => {
    const calls: Array<{ url: string; init: RequestInit | undefined }> = [];
    const fetcher = (async (url: string, init?: RequestInit) => {
      calls.push({ url, init });
      if (init?.method === "POST") return new Response(JSON.stringify({ document: "my tea.lcl", digest: "9-0", message: "Applied the proposal to `my tea.lcl`. Checked 1 file: no problems." }), { status: 200 });
      return new Response(JSON.stringify({ document: "my tea.lcl", proposals: [ready] }), { status: 200 });
    }) as typeof fetch;
    expect(proposalsAddress(ROOT, "my tea.lcl")).toBe(`${ROOT}api/proposals/my%20tea.lcl`);
    expect(await readProposals(fetcher, ROOT, "my tea.lcl")).toEqual({ kind: "listed", proposals: [ready] });
    expect(await acceptProposal(fetcher, ROOT, "my tea.lcl", ready.name)).toEqual({ kind: "accepted", message: "Applied the proposal to `my tea.lcl`. Checked 1 file: no problems." });
    expect(calls[1]?.init?.method).toBe("POST");
    expect(calls[1]?.init?.headers).toEqual({ "X-Lonely-Chart": "1", "Content-Type": "application/json" });
    expect(calls[1]?.init?.body).toBe(JSON.stringify({ name: ready.name }));
  });

  test("an answer without a list of proposals shows none", async () => {
    const other = (async () => new Response(JSON.stringify({ text: "lcl: 1.0\n" }), { status: 200 })) as unknown as typeof fetch;
    expect(await readProposals(other, ROOT, "tea.lcl")).toEqual({ kind: "failed", message: "lonely-chart serve gave no list of proposals." });
  });

  test("a refusal of serve is said as serve says it, and nothing is written", async () => {
    const refusing = (async () => new Response(changed.message ?? "", { status: 409 })) as unknown as typeof fetch;
    expect(await acceptProposal(refusing, ROOT, "tea.lcl", changed.name)).toEqual({ kind: "refused", message: changed.message });
    const lost = (async () => {
      throw new TypeError("Failed to fetch");
    }) as unknown as typeof fetch;
    expect((await acceptProposal(lost, ROOT, "tea.lcl", ready.name)).message).toBe("The studio cannot reach lonely-chart serve, so nothing was written. Start it again, then accept.");
  });
});

describe("the banner and the dialog", () => {
  let host: HTMLDivElement;
  let root: Root;
  beforeEach(() => {
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
  });
  afterEach(() => {
    act(() => root.unmount());
    host.remove();
    document.body.innerHTML = "";
  });

  const button = (name: string) => [...document.querySelectorAll("button")].find((each) => each.textContent === name);

  test("nothing shows while no proposal waits", () => {
    act(() => root.render(<Proposals proposals={[applied]} canAccept onAccept={vi.fn()} />));
    expect(host.textContent).toBe("");
  });

  test("Review shows each proposal with its difference in words, and Accept writes the one pressed", async () => {
    const onAccept = vi.fn(async () => ({ kind: "accepted", message: "Applied the proposal to `tea.lcl`. Checked 1 file: no problems." }) as const);
    act(() => root.render(<Proposals proposals={[ready, changed]} canAccept onAccept={onAccept} />));
    expect(host.querySelector("[role=status]")?.textContent).toContain("An agent proposes a change to this document, and 1 no longer applies.");
    await act(async () => button("Review")?.click());
    const dialog = document.querySelector("[role=dialog]");
    expect(dialog?.querySelector("h2")?.textContent).toBe("Proposals of an agent");
    const items = [...(dialog?.querySelectorAll(".studio-proposal") ?? [])];
    expect(items.map((item) => item.querySelector("h3")?.textContent)).toEqual(["Name the kind of kettle.", "Say what the cup holds."]);
    const diff = items[0]?.querySelector("pre");
    // The sign is hidden from a screen reader, which reads the word before the line instead.
    expect(diff?.textContent).toContain("Removed: -      title: Kettle");
    expect(diff?.textContent).toContain("Added: +      title: Electric kettle");
    expect(diff?.querySelector("[data-kind=removed] [aria-hidden=true]")?.textContent).toBe("-");
    expect(diff?.textContent).not.toContain("+++ b/tea.lcl");
    expect(items[1]?.textContent).toContain("Ask the agent for a new proposal");
    expect(items[1]?.querySelector("button")).toBeNull();
    await act(async () => button("Accept")?.click());
    expect(onAccept).toHaveBeenCalledWith(ready.name);
    const said = dialog?.querySelector("[aria-live=polite]");
    expect(said?.textContent).toBe("Applied the proposal to tea.lcl. Checked 1 file: no problems.");
    expect(said?.querySelector("code")?.textContent).toBe("tea.lcl");
  });

  test("Accept waits while the studio has something unsaved, and says why", async () => {
    act(() => root.render(<Proposals proposals={[ready]} canAccept={false} onAccept={vi.fn()} />));
    await act(async () => button("Review")?.click());
    expect(button("Accept")).toBeUndefined();
    expect(document.querySelector("[role=dialog]")?.textContent).toContain("Accept is offered once your edits are saved, since a proposal applies to the file on disk.");
  });
});
