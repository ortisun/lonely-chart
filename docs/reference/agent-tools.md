---
title: "The tools for agents"
type: reference
area: reference
date: 2026-12-13
summary: "Every tool that lonely-chart mcp serves, its arguments and its answer, the methods of the protocol it answers, and the form of a proposal that lonely-chart apply accepts."
---

# The tools for agents

`lonely-chart mcp --root <folder>` serves seven tools to an agent over the Model Context
Protocol, on its standard input and output. This page lists the methods it answers, every
tool with its arguments and its answer, the rules every tool keeps, and the form of the
proposal that the tool `propose` writes and **Accept** in the studio or `lonely-chart apply` accepts. The guide
[Work with an agent](../guide/repository/work-with-an-agent.md) runs a session; the server
follows [design 29](../architecture/designs/29-presentations-of-the-flows.md), Decision 7 and
Contract 5, and
[decision record 49](../architecture/decisions/0049-an-agent-proposes-a-change-as-a-file-that-only-a-person-applies.md).

## The protocol

Each message is one object of JSON-RPC 2.0 on one line of the standard input, and each
answer one line of the standard output. The server logs to the standard error. A line holds
at most 32 MiB.

| Method | Answer |
|---|---|
| `initialize` | The version of the protocol, the capability `tools`, `serverInfo` with the name `lonely-chart` and its version, and `instructions` for the agent |
| `ping` | `{}` |
| `tools/list` | The seven tools, each with `name`, `title`, `description`, `inputSchema` and `annotations` |
| `tools/call` | The tool's result: `content`, one text, `structuredContent`, and `isError` |
| A notification, such as `notifications/initialized` | Nothing |

The versions spoken are `2025-11-25`, `2025-06-18`, `2025-03-26` and `2024-11-05`. The server
answers `initialize` with the client's version when it speaks it, else with `2025-11-25`.

| Error of JSON-RPC | When |
|---|---|
| `-32700` | A line that is not JSON; its `id` is `null` |
| `-32600` | A batch, a request without `"jsonrpc": "2.0"`, a line over the limit |
| `-32601` | A method the server does not answer, such as `resources/list` |
| `-32602` | A tool that does not exist, a call without `name`, `arguments` that are not an object |

A tool that refuses its arguments or its work answers a result with `isError: true`, its
sentence as the text, and `{"error": <sentence>}` as structured content, so that the agent
reads why and tries again.

## The rules of every tool

*   **The root.** A path is from the root given with `--root`. A path that leads outside it,
    by `..`, as an absolute path or through a link, is refused before anything is read. A path
    that does not exist yet, such as `out`, is refused when a `..` follows its last existing
    folder.
*   **The scan for secrets.** Every string of an answer, and every key, passes the scan of
    discovery ([the reference of discovery](commands.md#discover)). An answer that holds one is
    replaced by a refusal that names its place, such as `/facts/1/name`, and the kind of
    secret, never the text. The revision of a discovery is let through.
*   **Text people wrote.** It reaches an answer only through `facts` with `quoted: true`, in
    fields named `quoted`, each at most 200 characters ([the facts](facts.md)).
*   **Unknown arguments.** An argument a tool does not list is refused, as an unknown key of
    a document is.
*   **No code of the repository runs**, and no tool writes an author's document.
*   **Answers** are JSON with their keys in alphabetical order, the same as structured
    content and as text.

| Tool | Reads only | Annotation `destructiveHint` |
|---|---|---|
| `sweep`, `flows`, `facts`, `validate` | Yes | No |
| `discover`, `build` | No: they replace their files | Yes |
| `propose` | No: it adds a proposal | No |

## The arguments of a repository

`sweep`, `discover`, `flows` and `facts` read a repository, with these arguments:

| Argument | Type | Required | Meaning |
|---|---|---|---|
| `folder` | string | Yes | The folder of the repository, from the root, or a folder inside one |
| `revision` | string | No | The full hash of the commit the files are at; by default read from Git's `HEAD` |
| `scope` | string | No | A folder of the repository, from its top with `/`, that limits the files read |
| `id` | string | No | The identifier of the repository; by default made from its folder's name |

Each runs discovery in the server's process, which reads and prints nothing else, and
answers with what [`lonely-chart discover`](commands.md#discover) would refuse when it
refuses.

## sweep

Gives the inventory of the repository ([the inventory](inventory.md)) without the list of
files, which is replaced by `listed`, their count.

| Argument | Type | Meaning |
|---|---|---|
| `files` | boolean | Also give `files`, every file with its kind and reason. Default false |

```json
{"name": "sweep", "arguments": {"folder": "."}}
```

The answer has the keys of the inventory: `version`, `repository`, `revision`, `scope`,
`source`, `listed` or `files`, `unread_by_folder` and `coverage`.

## discover

Writes the generated layer and its inventory, by running `lonely-chart discover <folder>
--out <out>` from the root, with `--regenerate` when the layer exists.

| Argument | Type | Meaning |
|---|---|---|
| `out` | string | The layer, from the root; by default `generated/<repository>.lcl.xml`. It ends in `.lcl.xml`, or `.lcl` for YAML |
| `url` | string | The `https` address of the repository's home page |
| `dry_run` | boolean | Write nothing. Default false |

With `dry_run`, the answer says what would be written:

| Key | Meaning |
|---|---|
| `layer`, `inventory` | The files that would be written, from the root |
| `exists` | Whether the layer exists, and would be regenerated |
| `changes` | Whether the layer's text would change |
| `repository`, `revision` | What discovery read |
| `files`, `entities`, `relations`, `records` | The files of TypeScript read, and what the layer holds |
| `written` | `false` |

Without it, the answer has `layer`, `inventory`, `regenerated`, `output`, what the command
printed, and `written`. A command that fails gives its output as the refusal.

## flows

Gives the flows the tracer followed ([the flows](flows.md)).

| Argument | Type | Meaning |
|---|---|---|
| `flow` | string | One flow, by identifier; the answer is then `{"repository", "revision", "flow"}` |

## facts

Gives the facts about one file, one symbol or one flow ([the facts](facts.md)): every list of
the facts keeps the facts about it, and the other keys are as they are. Name exactly one of
`file`, `symbol` and `flow`.

| Argument | Type | Meaning |
|---|---|---|
| `file` | string | A file of the repository, such as `src/payments.ts`: the facts whose place is in it |
| `symbol` | string | A symbol, such as `src/issuer.ts#askIssuer`: the facts that are it, are inside it, or call, handle, own or cover it |
| `flow` | string | A flow: the facts about the symbols it passes through, from its start along its steps |
| `quoted` | boolean | Keep the fields `quoted`. Default false |

```json
{"name": "facts", "arguments": {"folder": ".", "file": "test/payments.test.ts"}}
```

## validate

Compiles a document as [`lonely-chart validate`](commands.md#validate) does.

| Argument | Type | Required | Meaning |
|---|---|---|---|
| `document` | string | Yes | The document, `.lcl.xml` or `.lcl`, from the root |

| Key | Meaning |
|---|---|
| `document` | The document, from the root |
| `errors`, `warnings`, `info` | The counts |
| `diagnostics` | Each with `code`, `severity`, `message`, `line`, `column`, `end_line`, `end_column`, counted from 1, and `fix`, or `null` |

## propose

Applies operations to a copy of an author's document and writes a proposal. The document is
never written.

| Argument | Type | Required | Meaning |
|---|---|---|---|
| `document` | string | Yes | The author's document, from the root; not a generated layer |
| `operations` | array | Yes | The operations of a transaction, in order ([below](#the-operations)) |
| `summary` | string | Yes | What the change does, in one sentence, at most 500 characters, no control character |
| `dry_run` | boolean | No | Write nothing. Default false |

It refuses a generated layer, operations that do not apply, and operations that leave more
errors than the document has, with their diagnostics. It refuses, before it writes anything,
a summary or an operation that holds text that looks like a secret, by the scan that
discovery runs, naming where and never the text:

```text
Operation 1 holds text that looks like the canary of lonely-chart's sample repository, so nothing was proposed. A proposal is read by people and applied into a story that others play: leave the secret out.
```

An agent steered by an instruction planted in a repository could otherwise carry a secret it
read into a file that a person applies, and from there into every offline file of the story.

| Key | Meaning |
|---|---|
| `document` | The document, from the root |
| `proposal` | The proposal written, such as `proposals/document-6c9b98a08948.json`; `null` with `dry_run` |
| `diff` | The difference in the unified form of `diff -u`, three lines of context |
| `diagnostics` | The diagnostics of the document after the change, in the form of `validate` |
| `next` | What to do next, in a sentence for the agent |

The proposal's name is the document's name without its extension, and the first 12
hexadecimal digits of the SHA-256 of the proposal's text, so the same proposal has the same
name.

### The operations

Each operation is an object with `op` and the keys of its kind, as the studio sends them
([design 5](../architecture/designs/05-transactions.md)). A path joins keys and
identifiers with `/`, such as `model/entities/pod/title`; `#n` names the item at position
`n` of a list, counted from 1.

| `op` | Keys | Does |
|---|---|---|
| `set` | `path`, `value` | Gives the value at `path` a new value, adding the key at its place when missing |
| `add` | `path`, `value`, `position` | Adds an item to the list at `path`, at `position` or at its end |
| `remove` | `path` | Removes the key or the item, with the comments just above it |
| `move` | `path`, `to`, `position` | Moves the item into the list at `to` |
| `rename` | `from`, `to` | Gives a thing a new identifier and changes every reference to it |
| `splice` | `start`, `end`, `text` | Replaces the bytes from `start` to `end` with `text` |

A value is `{"text": "..."}`, a text written as the formatter writes it; `{"source": "..."}`,
LCL as written in YAML; or `{"written": "..."}`, a field as the document's own spelling
writes it, such as the text of an attribute in XML.

## build

Writes the plan and the offline file of a document, beside it, by running
`lonely-chart build <document> --html` from the root.

| Argument | Type | Required | Meaning |
|---|---|---|---|
| `document` | string | Yes | The document, from the root |
| `play_only` | boolean | No | A file that only plays, without the document's text. Default false |
| `dry_run` | boolean | No | Write nothing. Default false |

With `dry_run`, the answer gives `document`, `html` and `plan`, the files that would be
written, `bytes`, the size of the offline file, `scenes`, each with `story`, `scene` and
`title`, and `written: false`. Without it, it gives `output`, what the command printed, and
`written: true`. A document with an error, or a generated layer, is refused.

## The form of a proposal

A proposal is a file of JSON in `proposals/` of the folder that holds its document. Its form
is version 1, its Rust type is `lcl::transaction::proposal::Proposal`, and its JSON Schema
is `packages/contracts/proposal.schema.json`, from which the type `Proposal` of
`@lonely-chart/contracts` is generated.

| Key | Type | Meaning |
|---|---|---|
| `version` | integer | `1` |
| `document` | string | The document, from the folder that holds `proposals/`, with `/`; no `..`, not from `/` |
| `digest` | string | The SHA-256 of the document's bytes the operations were written against, 64 lowercase hexadecimal digits |
| `result` | string | The SHA-256 of the document's bytes after the operations |
| `summary` | string | What the change does, at most 500 characters, no control character |
| `operations` | array | The operations, in the form above |

A key that is not one of these six is refused, as are a version other than 1, a digest out
of form, and a summary too long or with a control character.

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
      "value": {"text": "Takes the money that was held, at most the authorized amount, and only once."}
    }
  ]
}
```

[`lonely-chart apply`](commands.md#apply) reads the document from the folder that holds
`proposals/`, and writes it only when the document's digest is `digest`, the operations
apply, and the result's digest is `result`. **Accept** in the studio does the same through
[`serve`](commands.md#serve), for a proposal of the folder `serve` serves, and also refuses
a proposal whose name is not the one its content gives, so what it writes is what it
showed.

## History

| Date | What changed |
|---|---|
| 2026-12-14 | `propose` refuses a summary or an operation that holds a secret, before it writes ([the note](../verification/2026-12-14-the-traps-of-the-sample-reach-no-file.md)). |
| 2026-12-14 | **Accept** in the studio accepts a proposal by the same checks as `apply`. |
| 2026-12-13 | First written, with `lonely-chart mcp` and the form of a proposal. |
