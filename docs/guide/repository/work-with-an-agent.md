---
title: "Work with an agent"
type: guide
area: repository
date: 2026-12-13
summary: "Serve lonely-chart's tools to an agent with lonely-chart mcp, let it discover, check and propose changes inside one folder, and accept what it proposes in the studio or with lonely-chart apply."
---

# Work with an agent

An agent, such as the assistant of your code editor, can read a repository, write its
generated layer, check your story and propose changes to it through the tools of
lonely-chart. `lonely-chart mcp` serves those tools over the Model Context Protocol, the
protocol by which an agent's client calls tools, and keeps every path inside one folder. The
agent never changes your document: it writes a proposal, and you accept it with **Accept**
in the studio or with `lonely-chart apply`, after reading what it changes. This page starts
the server, runs a
session on the sample payment platform from discovery to an accepted proposal, and lists
what the server refuses. To have an agent write a story about a subject, with no repository,
read [Write a story with an agent](../language/write-a-story-with-an-agent.md).

## What it does

The server offers ten tools ([the tools for agents](../../reference/agent-tools.md)). This
page uses the seven that start from a repository or change a document:

| Tool | What it does | What it writes |
|---|---|---|
| `sweep` | Gives the inventory of a repository and its coverage | Nothing |
| `discover` | Writes the generated layer and its inventory; `dry_run` says what would change | `generated/` |
| `flows` | Gives the flows the tracer followed, with their steps and gaps | Nothing |
| `facts` | Gives the facts of one file, symbol or flow | Nothing |
| `validate` | Gives the diagnostics of a document | Nothing |
| `propose` | Writes a proposal for a document and gives its difference | `proposals/` |
| `build` | Writes the offline file of a story; `dry_run` gives its size and scenes | Beside the document |

The other three, `guide`, `storyboard` and `draft`, take an agent from a subject to a new
story ([Write a story with an agent](../language/write-a-story-with-an-agent.md)).

No tool runs the repository's code: `explore`, which runs its tests in a sandbox, stays a
command you run. No tool changes your document: **Accept** in the studio or `apply` does,
when you choose it. `draft` writes a new document and never writes over a file.

```mermaid
sequenceDiagram
    participant Agent as Agent's client
    participant Server as lonely-chart mcp --root .
    participant Folder as The folder of the project
    actor You
    Agent->>Server: tools/call propose (operations, summary)
    Server->>Folder: reads document.lcl, writes proposals/document-….json
    Server-->>Agent: the proposal's path and its difference
    You->>Folder: Accept in the studio, or lonely-chart apply proposals/document-….json
    Folder-->>You: the summary, the difference, document.lcl written
```

The diagram shows where a change of your document comes from. The agent's call ends with a
file in `proposals/`. Only your **Accept** or your command writes `document.lcl`, and each
refuses the proposal if the document changed after the agent read it, since an operation
that names a path may then change something else
([decision record 49](../../architecture/decisions/0049-an-agent-proposes-a-change-as-a-file-that-only-a-person-applies.md)).

## How it keeps the folder

*   **One root.** Every path a tool takes is resolved inside the folder given with `--root`,
    links followed. A path that leads out, by `..`, by an absolute path or by a link, is
    refused before anything is read.
*   **No secret in an answer.** Every string of every answer passes the scan for secrets that
    discovery runs. An answer that holds one is replaced by a refusal that names where it
    was, never what.
*   **Text people wrote, only when asked.** The names of tests are the one text written by
    people that a fact keeps. `facts` leaves them out unless the agent asks with `quoted`,
    and the server tells the agent to treat them as data. The titles and the sentences of a
    document, which `storyboard` gives, are data in the same way.
*   **Writes you can predict.** The tools that write files, `discover` and `build`, run the
    commands `lonely-chart discover` and `lonely-chart build`, so they write what those
    commands write. Each has a `dry_run`.

## Before you start

You need the command `lonely-chart` on your path, a repository of TypeScript in a working
tree of Git, and an agent whose client speaks the Model Context Protocol over the standard
input and output. The example uses a copy of `examples/repositories/payment-platform` as its
own repository, with the author's document of
[Correct a generated story](correct-a-generated-story.md#write-your-document) beside it as
`document.lcl`.

## Start the server

Give the client this command, with the folder of your project as the root:

```bash
lonely-chart mcp --root .
```

The command waits for messages on its standard input. It writes one line to the standard
error, which the client keeps in its log:

```text
lonely-chart mcp: serving the tools over `/Users/you/payment-platform` on the standard input and output. Every path stays inside it.
```

Most clients read the servers they start from a file of JSON with the key `mcpServers`. An
entry for lonely-chart names the command and its arguments:

```json
{
  "mcpServers": {
    "lonely-chart": {
      "command": "lonely-chart",
      "args": ["mcp", "--root", "/Users/you/payment-platform"]
    }
  }
}
```

Where the file goes depends on the client: its own documentation says. The client then
lists ten tools, and calls them when the agent asks.

### With the kit, in Claude Code

The kit of the repository, `apps/agent-kit/`, is a plugin of Claude Code that holds this
entry and the skills that tell an agent how to use the tools. Start Claude Code in the
folder of your project with it:

```bash
claude --plugin-dir /Users/you/lonely-chart/apps/agent-kit
```

Its entry gives the server the folder Claude Code was started in as the root, so you write
no path. Two of its skills work on a discovered story: `name-and-explain` writes titles and
descriptions from the facts, and `correct-a-drawing` renames or hides a box, each as a
proposal you accept ([the kit](../../reference/agent-tools.md#the-kit-for-agents)).

## Discover the repository

The agent first asks what discovery would write, with `dry_run`. The call and its answer, as
they cross the server's standard input and output:

```json
{"jsonrpc": "2.0", "id": 3, "method": "tools/call", "params": {"name": "discover", "arguments": {"folder": ".", "dry_run": true}}}
```

```json
{
  "changes": true,
  "entities": 15,
  "exists": false,
  "files": 11,
  "inventory": "generated/payment-platform.inventory.json",
  "layer": "generated/payment-platform.lcl.xml",
  "records": 35,
  "relations": 18,
  "repository": "payment-platform",
  "revision": "ba1c58f4331a958e3dccb485a4288473e4059b4c",
  "written": false
}
```

The answer comes back twice in the result: as structured content and as the same JSON in
text, for clients that read only text. Nothing exists yet, and nothing was written. Without
`dry_run`, the tool runs `lonely-chart discover` and gives what it printed in `output`:

```text
Read 14 of 15 files and 620 of 620 lines of source; not read: 1 with no analyzer.
Read 11 files of `payment-platform` at ba1c58f. Wrote `generated/payment-platform.lcl.xml`: 29 entities, 28 relations and 37 records of evidence, each `unverified` or `documented` until a person or a test checks it. 6 tests call no exported function and are left out.
Wrote 8 files of Mermaid the views draw to `generated/payment-platform`.
Wrote the inventory of every file to `generated/payment-platform.inventory.json`.
```

When the layer exists, the tool regenerates it, keeping its identifiers and what your
document names, as `discover --regenerate` does
([Correct a generated story](correct-a-generated-story.md)).

## Check the story

`validate` compiles a document and gives each diagnostic with its code, severity, message,
line and column:

```json
{"name": "validate", "arguments": {"document": "document.lcl"}}
```

```json
{"diagnostics": [], "document": "document.lcl", "errors": 0, "info": 0, "warnings": 0}
```

## Let the agent propose a change

The agent writes its change as operations of a transaction, the same edits the studio makes:
each names what it changes by a path of keys and identifiers. Here it rewrites the
description your document gives the entity `capture-payment`. It checks the change first
with `dry_run`:

```json
{"name": "propose", "arguments": {
  "document": "document.lcl",
  "summary": "Say what capturing a payment means for the people who pay.",
  "operations": [{"op": "set", "path": "overrides/model/entities/capture-payment/description",
                  "value": {"text": "Takes the money that was held, at most the authorized amount, and only once."}}],
  "dry_run": true}}
```

The answer holds the difference, the diagnostics of the document after the change, and
`"proposal": null`. Called again without `dry_run`, it writes the proposal and says what
comes next:

```json
{
  "diagnostics": [],
  "diff": "--- a/document.lcl\n+++ b/document.lcl\n@@ -12,7 +12,7 @@\n     entities:\n       - id: capture-payment\n         title: Capture the payment\n-        description: Takes at most the authorized amount, and only once.\n+        description: Takes the money that was held, at most the authorized amount, and only once.\n   views:\n     - id: code\n       appearances:\n",
  "document": "document.lcl",
  "next": "The document is unchanged. Ask the person to review the difference and run `lonely-chart apply proposals/document-6c9b98a08948.json`.",
  "proposal": "proposals/document-6c9b98a08948.json"
}
```

The file holds the operations, the digests of the document before and after them, and the
agent's sentence ([the form of a proposal](../../reference/agent-tools.md#the-form-of-a-proposal)):

```json
{
  "version": 1,
  "document": "document.lcl",
  "digest": "fb46e5d37aaf69effb21e7c336d5120343a7d31c66690e1a87ac023fd59c991f",
  "result": "5235a6fa532d1ef29a41856a0f863221c1fd429939e841226551f22caf0b0de5",
  "summary": "Say what capturing a payment means for the people who pay.",
  "operations": [
    {
      "op": "set",
      "path": "overrides/model/entities/capture-payment/description",
      "value": {
        "text": "Takes the money that was held, at most the authorized amount, and only once."
      }
    }
  ]
}
```

## Accept the proposal

Accept a proposal in the studio or in a terminal. Both read the same file, show the same
difference, and refuse a proposal whose document changed since it was written.

### In the studio

1.  Serve the folder the agent works in, the root you gave `lonely-chart mcp`, and open the
    document in the studio:

    ```bash
    lonely-chart serve .
    ```

    The studio reads `proposals/` of the folder `serve` serves, so serve the same folder as
    the server's root: a proposal names its document from there.

2.  A banner under the top bar says that an agent proposes a change. It appears within 1.5
    seconds of the proposal being written, while the document is open:

    ![The OSI story in the studio, with the banner "An agent proposes a change to this document." and Review under the top bar](../../assets/studio/proposals-banner-light.jpg)

3.  Press **Review**. The dialog shows each proposal: the sentence the agent wrote, how many
    operations it has, its file, and the difference it makes, each line removed or added
    marked by its color, its sign, and the word a screen reader says:

    ![The dialog Proposals of an agent, with the summary, the file proposals/document-7bfd0b32d06d.json, the difference that changes the title of Transport, and Accept](../../assets/studio/proposals-dialog-light.jpg)

4.  Press **Accept**. The studio writes the document, says what `serve` checked, and reads
    the new text as it reads any change on disk:

    ![The dialog after Accept, in the dark theme: "Applied the proposal to document.lcl.xml. Checked 1 file: no problems." and "No proposal waits for this document."](../../assets/studio/proposals-accepted-dark.jpg)

**Accept** is offered only while the studio has nothing unsaved, because a proposal applies
to the file on disk; the dialog says so while an edit waits for its save. A proposal whose
document changed since is listed with the reason and no **Accept**. One already applied is
not listed. These pictures come from a session over a copy of the OSI story, with a proposal
written through `lonely-chart mcp`
([the note](../../verification/2026-12-14-accept-in-the-studio.md)).

### In a terminal

Read what it changes first:

```bash
lonely-chart apply proposals/document-6c9b98a08948.json --dry-run
```

```text
The proposal says: Say what capturing a payment means for the people who pay.

--- a/document.lcl
+++ b/document.lcl
@@ -12,7 +12,7 @@
     entities:
       - id: capture-payment
         title: Capture the payment
-        description: Takes at most the authorized amount, and only once.
+        description: Takes the money that was held, at most the authorized amount, and only once.
   views:
     - id: code
       appearances:

Nothing was written: run `lonely-chart apply proposals/document-6c9b98a08948.json` without `--dry-run` to write `document.lcl`.
```

Then accept it:

```bash
lonely-chart apply proposals/document-6c9b98a08948.json
```

The command prints the same summary and difference, writes the document, and ends with its
diagnostics:

```text
Applied the proposal to `document.lcl`. Checked 1 file: no problems.
```

To reject a proposal, delete its file. The same proposal applied again is refused, because
the document it was written against no longer exists:

```text
error: `document.lcl` changed since the proposal was written, so its operations may no longer mean what they meant. Nothing was written. Ask the agent for a new proposal over the document as it is now.
```

A control character in a proposal's summary is refused when the proposal is read, and one in
the difference is shown as its escape, such as `\u{1b}`, so a proposal cannot move the
cursor or recolor your terminal.

## When it refuses

A tool's refusal comes back as a result marked `isError`, so the agent reads it and can try
again. A request the protocol does not know, such as a tool that does not exist, is an error
of JSON-RPC.

| What the agent reads | Why | What to do |
|---|---|---|
| `` `../../../../../etc/hosts` leads outside the root of this server, and every path a tool takes stays inside it, ... `` | A path leaves the root, by `..`, an absolute path or a link | Give a path from the root |
| `` `generated/payment-platform.lcl.xml` is a generated layer, which `discover` rewrites. ... `` | `propose` on a generated layer | Propose the change in the author's document, under `overrides` |
| `` The operations leave 1 error where the document has 0, so nothing was proposed. ... `` | The change breaks the document | Read the diagnostics that follow, and change the operations |
| `` Operation 1 is refused: The document has no key `nowhere`. `` | An operation names nothing | Name an existing path; `validate` gives the document's identifiers |
| `` Operation 1 holds text that looks like the canary of lonely-chart's sample repository, so nothing was proposed. ... `` | The summary or an operation holds a secret, such as one the agent read in the repository | Leave the secret out; no file was written |
| `` `validate` takes no argument `strict`. It takes `document`. `` | An argument the tool does not know | Use the arguments the tool lists |
| `` Name one `file`, one `symbol` or one `flow`, and only one. `` | `facts` with no subject or two | Name one |
| `` The answer holds, at `/facts/1/name`, text that looks like a GitHub token. ... `` | A string of the answer looks like a secret | Remove the secret from the project |
| `` There is no tool `explore`. `` (code `-32602`) | A tool the server does not offer | `explore` and `apply` are commands you run |

`apply` refuses with status `1` a proposal whose document changed, whose operations give
another document with this version of lonely-chart, or whose summary or operations hold text
that looks like a secret, a proposal written by some other means than `propose`. It then
shows neither the summary nor the difference, and **Accept** in the studio refuses the same
proposal with the same sentence:

```text
error: The proposal holds, in operation 1, text that looks like the canary of lonely-chart's sample repository. Nothing was written: applied, the secret would reach every plan, offline file and bundle built from `story.lcl.xml`. Ask the agent for a proposal without it.
```

It refuses with status `2` a proposal it cannot read:

```text
error: `other/document-6c9b98a08948.json` is not in a folder `proposals`: `apply` reads its document from the folder that holds `proposals/`. Leave the proposal where the agent wrote it.
```

## What it writes

| Path, from the root | What it holds | Written by |
|---|---|---|
| `generated/<repository>.lcl.xml` | The generated layer | `discover`, replaced by the next one |
| `generated/<repository>.inventory.json` | Every file of the repository, and the coverage | `discover`, replaced by the next one |
| `proposals/<document>-<12 hexadecimal digits>.json` | A proposal: the same proposal always has the same name | `propose`; you delete it when you are done |
| `<name>.plan.json`, `<name>.html` beside a document | Its plan and its offline file | `build` |
| The author's document | Your story | `lonely-chart apply` or **Accept** in the studio, only |

## Limits

*   **The studio has no Reject.** Delete the proposal's file to reject it; the banner goes
    within 1.5 seconds.
*   **The studio shows the proposals of the open document only,** from `proposals/` of the
    folder `serve` serves, at most 200 files of it, by name.
*   **The skills that write a presentation from the flows** are not written. The kit holds
    `name-and-explain` and `correct-a-drawing` for a discovered story; `present-the-flows`,
    `fit-an-audience` and `resolve-a-gap` wait for the pattern of slides and for a place to
    add a step to a flow ([the roadmap](../../project/roadmap.md)).
*   **Tools only.** The server offers no resources, prompts or sampling of the protocol, and
    no notification of a change of the tools.
*   **Each call of `sweep`, `flows` or `facts` runs discovery again.** On the sample each
    answered in under 300 milliseconds in a debugging build
    ([the note](../../verification/2026-12-13-the-tools-for-agents.md)); on a large
    repository, give `scope`.
*   **The tests drive the protocol themselves.** `apps/cli/tests/mcp.rs` sends the messages a
    client sends; no client of an agent is part of the checks.
*   **A secret ends the answer whole.** An answer that holds a long hexadecimal identifier
    that is no secret is refused too; the revision of a discovery is let through.

## Related pages

*   [The tools for agents](../../reference/agent-tools.md): every tool, its arguments and its
    answer, the form of a proposal, and the kit.
*   [Write a story with an agent](../language/write-a-story-with-an-agent.md): from a
    subject to an offline file, with `guide`, `draft` and `storyboard`.
*   [The commands](../../reference/commands.md#mcp): `mcp` and `apply`.
*   [Design 29](../../architecture/designs/29-presentations-of-the-flows.md), Decision 7 and
    Contract 5, and
    [decision record 49](../../architecture/decisions/0049-an-agent-proposes-a-change-as-a-file-that-only-a-person-applies.md).
*   [The threat model](../../architecture/threat-model.md): what a repository may try
    against an agent.

## History

| Date | What changed |
|---|---|
| 2026-12-24 | The server offers ten tools, and the kit starts it in Claude Code with the skills for a discovered story ([Write a story with an agent](../language/write-a-story-with-an-agent.md)). |
| 2026-12-14 | A proposal that holds a secret is refused by `propose`, `apply` and **Accept** ([the note](../../verification/2026-12-14-the-traps-of-the-sample-reach-no-file.md)). |
| 2026-12-14 | Accept a proposal in the studio. |
| 2026-12-13 | First written, with `lonely-chart mcp` and `lonely-chart apply`. |
