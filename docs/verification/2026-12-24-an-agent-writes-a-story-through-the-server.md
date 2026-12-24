---
title: "An agent writes a story through the server, and the kit is validated"
type: record
area: verification
date: 2026-12-24
---

# An agent writes a story through the server, and the kit is validated

**Date:** 2026-12-24.

**What was run:** `lonely-chart mcp --root project` from the branch `feature/agent-kit`,
built for debugging, driven by a client of 30 lines of Python that writes one message of
JSON-RPC a line on the server's standard input and reads one answer a line: the path of the
skill `write-a-story`, from `guide` to `build`. Then `claude plugin validate --strict` and
`claude --plugin-dir` on `apps/agent-kit/`, with Claude Code 2.1.358, and `cargo install`
of the command line into a folder of its own.

**On what:** an empty folder as the root, and a story of five entities and three scenes
about how a name becomes an address, written for the session as a text of 4,385 bytes in
XML; a copy of `examples/repositories/payment-platform` made a Git repository of its own
for the operations the skills `name-and-explain` and `correct-a-drawing` give; an Apple M3
Max, macOS 26.7.3, Rust 1.98.0.

**The result: the three tools took the story from nothing to an offline file of 2,761,844
bytes in nine calls, the draft with an error was refused with its diagnostic and its fix,
the second draft of the same name was refused, and the kit passes the strict validation of
Claude Code, which starts its server over the folder it was started in. Each call answered
in under 70 milliseconds, except the first search of the drawings, 1.2 seconds.**

**What it does not cover:** no agent and no model read a skill: the calls are the ones the
skills name, written by hand. The offline file was written and not opened in a browser by
this session. The times are of the debugging build on a story of three scenes. Claude Code
did not start the server, since the folder was not trusted; it printed the line it would
run. No other client of an agent was tried.

## The session

| Call | Arguments | Answer |
|---|---|---|
| `guide` | none | 12,399 characters: the language in short, 10 parts, 16 actions, 6 topics, and the template `an-order-on-the-web` whole |
| `guide` | `topic: "language"`, `name: "relation"` | The five keys of a relation, `id`, `from` and `to` required |
| `draft` | The text with `to="browsr"`, `dry_run: true` | Refused: 1 error, `LCL-R001`, "Did you mean `browser`?", with its fix |
| `draft` | The text corrected, `dry_run: true` | No error, no warning, `formatted: false`, `written: false`, and the text |
| `draft` | The same, without `dry_run` | `written: true`; the file has the 4,385 bytes of the text |
| `validate` | The document | No diagnostic |
| `storyboard` | The document | One story of 5,500 ms, two objectives each covered by two scenes, three scenes of 3, 6 and 3 steps, no problem |
| `build` | The document | `stories/how-a-name-becomes-an-address.html`, 2,761,844 bytes, and the plan, 10,051 bytes |
| `draft` | The same name again | Refused: the file exists, and `draft` never writes over a file |

The calls and the answers are in
[Write a story with an agent](../guide/language/write-a-story-with-an-agent.md).

## The figures

The time from writing a call to reading its answer, three rounds, and the size of the
answer's text:

| Tool | Arguments | Round 1 | Round 2 | Round 3 | Characters |
|---|---|---|---|---|---|
| `guide` | none | 3.0 ms | 2.8 ms | 2.8 ms | 12,399 |
| `guide` | `topic: "language"` | 14.5 ms | 14.3 ms | 15.9 ms | 61,467 |
| `guide` | `topic: "assets"`, `find: "database"` | 1,205.3 ms | 7.4 ms | 7.3 ms | 13,175 |
| `guide` | `topic: "diagnostics"` | 6.5 ms | 6.5 ms | 6.4 ms | 20,544 |
| `draft` | The text, `dry_run` | 4.0 ms | 3.8 ms | 3.7 ms | 4,961 |
| `validate` | The document | 0.9 ms | 0.8 ms | 0.8 ms | 131 |
| `storyboard` | The document | 2.2 ms | 2.5 ms | 2.4 ms | 5,690 |
| `build` | The document, `dry_run` | 62.2 ms | 60.2 ms | 60.1 ms | 608 |

The first search of the drawings reads the manifests of the eleven asset sets, 12,188
drawings; the server keeps them for the calls that follow. The search for `database` finds
172 drawings and gives the first 100, the one whose identifier is the word first.

## The operations of the skills

On the copy of the sample, with a document of five lines that names the generated layer,
started with `draft`:

| Operation of `propose` | Result |
|---|---|
| `set` of `overrides/model/entities/capture-payment/title`, with no `overrides` in the document | Refused: "The document has no key `overrides`." |
| `set` of `overrides` with a `source` value that holds `model`, `entities` and one item | The difference adds the five lines; `apply` wrote them |
| `set` of `overrides/model/entities/capture-payment/description` | Adds the key to the item |
| `add` to `overrides/model/entities` of `id: refund-payment` with a title | Adds the item |
| `set` of `overrides/views` with a view and an appearance `hidden: true` | Adds the list; after `apply`, `storyboard` names `get-payment` in no step |
| `add` of an item `no-such-thing` | Refused with `LCL-R050` |

## The kit

```text
$ claude plugin validate --strict apps/agent-kit
Validating plugin manifest: /Users/you/lonely-chart/apps/agent-kit/.claude-plugin/plugin.json

Provides:

  ❯ mcpServers: lonely-chart stdio lonely-chart ["mcp","--root","${CLAUDE_PROJECT_DIR}"]
  ❯ skills: lonely-chart:correct-a-drawing
  ❯ skills: lonely-chart:name-and-explain
  ❯ skills: lonely-chart:review-the-deck
  ❯ skills: lonely-chart:write-a-story
```

The command ends with "Validation passed" and the status 0. Before the manifest had a
`version`, it passed with one warning, "No version specified", and `--strict` ended with 1.
It also prints two notes that change no verdict: the plugin has no icon for the directory
of plugins, and its page has no line that installs it from a marketplace. Neither is built.

Started in a folder with the kit, Claude Code lists the server with the folder in place of
`${CLAUDE_PROJECT_DIR}`:

```text
$ claude --plugin-dir /Users/you/lonely-chart/apps/agent-kit mcp list
plugin:lonely-chart:lonely-chart: lonely-chart mcp --root /Users/you/stories - - Not checked (folder not trusted; run `claude` here)
```

`cargo install --path apps/cli --debug --root <folder>` built and installed the command,
which answers `lonely-chart 0.0.0` to `--version`.

## What the check holds

`apps/cli/tests/agent_kit.rs` has five tests. One reads the kit against the tools of the
server it starts; the others change one thing in a skill or a manifest that breaks no rule
and expect the refusal: 13 changes of the front matter, the length and the name, 13 of the
sections, the rules and the tools, 9 of the manifest and 5 of the file that starts the
server. With the name of a
tool changed to `outline` in the real skill `write-a-story`, the first test failed with
"it calls `outline`, which the server does not offer".
