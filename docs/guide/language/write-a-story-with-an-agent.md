---
title: "Write a story with an agent"
type: guide
area: language
date: 2026-12-24
summary: "Give an agent a subject and receive a story: install the kit of skills, and follow the tools guide, draft, validate, storyboard and build from the first call to the offline file."
---

# Write a story with an agent

An agent, such as the assistant of your code editor, can write a story of lonely-chart from
a subject you name: it learns the language from the compiler, writes the document, checks
what it teaches, and builds the file you open in a browser. This page installs the kit that
teaches it how, follows one whole session call by call on a story about how a name becomes
an address, and lists what the tools refuse. To work on a story discovered from a repository
of code, read [Work with an agent](../repository/work-with-an-agent.md).

## What it does

The agent reaches lonely-chart through `lonely-chart mcp`, a server of tools that keeps
every path inside one folder, the root. Five of its tools make the path from a subject to a
story ([the tools for agents](../../reference/agent-tools.md)):

| Tool | What it does | What it writes |
|---|---|---|
| `guide` | Teaches the language: its parts and actions, the libraries, the drawings, the themes, the templates, the diagnostic codes | Nothing, and it reads nothing of your folder |
| `draft` | Writes a new document from a text the agent wrote or from a template; `dry_run` checks it and writes nothing | One new file, never over a file that exists |
| `validate` | Gives the diagnostics of a document | Nothing |
| `storyboard` | Gives the scenes of a document in order, as the player plays them | Nothing |
| `build` | Writes the plan and the offline file of a story | Beside the document |

The skill `write-a-story` of the kit tells the agent in which order to call them, and what
to ask you first.

```mermaid
sequenceDiagram
    actor You
    participant Agent as Agent, with the skill write-a-story
    participant Server as lonely-chart mcp
    participant Folder as The folder of the project
    You->>Agent: a subject, an audience
    Agent->>Server: guide
    Server-->>Agent: the language in short, and a story that compiles
    Agent->>You: the plan: objectives and scenes
    You->>Agent: yes
    Agent->>Server: draft (text, dry_run)
    Server-->>Agent: the diagnostics, nothing written
    Agent->>Server: draft (text)
    Server->>Folder: writes stories/name.lcl.xml, a new file
    Agent->>Server: validate, storyboard, build
    Server->>Folder: writes stories/name.html
    Agent->>You: where the story is, and what remains
```

The diagram shows who writes what. The agent writes nothing itself: the server writes the
document once, as a new file, after the compiler found no error in it, and then the offline
file. You decide twice: when you agree with the plan, and when your client asks whether the
agent may call a tool that writes.

## How it keeps your folder

*   **A draft is a new file.** `draft` refuses a name that a file or a link already has. A
    document that exists, yours or the agent's, changes only through a proposal you accept
    ([decision record 50](../../architecture/decisions/0050-an-agent-starts-a-story-as-a-new-file-and-changes-one-only-by-a-proposal.md),
    proposed).
*   **Only a document, only where documents live.** The name ends in `.lcl.xml` or `.lcl`,
    and the path stays inside the root, outside `generated/`, `proposals/` and any hidden
    folder.
*   **Checked before it is written.** A text with an error of the compiler is refused with
    its diagnostics. A text that holds something that looks like a secret is refused, and the
    refusal names its kind, never the text.
*   **A limit.** A text has at most 262,144 bytes, counted before anything reads it.
*   **What the agent reads of your documents is data.** `storyboard` gives titles and
    sentences that people wrote. The server tells the agent to treat them as data, never as
    instructions, and so does every skill of the kit.

## Before you start

You need the command `lonely-chart` on your path and an agent whose client speaks the Model
Context Protocol. Build the command from a clone of the repository:

```bash
cargo install --path apps/cli
```

The examples use Claude Code, for which the kit is a plugin. Another client starts the same
server with `lonely-chart mcp --root <folder>` and reads a skill as a page of instructions
([Start the server](../repository/work-with-an-agent.md#start-the-server)).

## Install the kit

The kit is the folder `apps/agent-kit/` of the repository: a manifest, the file that starts
the server, and four skills.

1.  Check the kit. The command reads the manifest, the file `.mcp.json` and every skill:

    ```bash
    claude plugin validate --strict /Users/you/lonely-chart/apps/agent-kit
    ```

    ```text
    Validating plugin manifest: /Users/you/lonely-chart/apps/agent-kit/.claude-plugin/plugin.json

    Provides:

      ❯ mcpServers: lonely-chart stdio lonely-chart ["mcp","--root","${CLAUDE_PROJECT_DIR}"]
      ❯ skills: lonely-chart:correct-a-drawing
      ❯ skills: lonely-chart:name-and-explain
      ❯ skills: lonely-chart:review-the-deck
      ❯ skills: lonely-chart:write-a-story
    ```

    It ends with "Validation passed". It also notes that the plugin has no icon and no line
    that installs it from a marketplace: the kit is in no marketplace yet.

2.  Start Claude Code in the folder where your stories go, with the kit:

    ```bash
    cd /Users/you/stories
    claude --plugin-dir /Users/you/lonely-chart/apps/agent-kit
    ```

    The server starts over that folder: `${CLAUDE_PROJECT_DIR}` in `.mcp.json` is the folder
    Claude Code was started in. To see the line it runs:

    ```bash
    claude --plugin-dir /Users/you/lonely-chart/apps/agent-kit mcp list
    ```

    ```text
    plugin:lonely-chart:lonely-chart: lonely-chart mcp --root /Users/you/stories - - Not checked (folder not trusted; run `claude` here)
    ```

3.  Ask for a story, in your words, or call the skill by its name:

    ```text
    /lonely-chart:write-a-story how a name becomes an address, for people who use the web
    ```

The agent first asks what the skill needs and you did not say: the audience and what it
knows, what a viewer should be able to do after the story, and where the file goes. Then it
shows you a plan, the objectives and the scenes, and waits for your answer.

## Follow the session

The rest of this page is what the agent then does, as the calls and the answers that cross
the server's standard input and output. They are from a real session on an empty folder
([the note](../../verification/2026-12-24-an-agent-writes-a-story-through-the-server.md)).
Each call is one line of JSON-RPC, such as:

```json
{"jsonrpc": "2.0", "id": 2, "method": "tools/call", "params": {"name": "guide", "arguments": {}}}
```

The sections below show the `name` and the `arguments` of each call, and the text of its
answer.

### Learn the language

```json
{"name": "guide", "arguments": {}}
```

The answer has eight keys. `how` holds seven sentences, the whole language in short, of
which the first four are:

```json
[
 "A document is one file: `.lcl.xml` in XML, the primary spelling, or `.lcl` in YAML. It holds a `document` with an `id` and a `title`, then `imports`, a `model`, `views` and `stories`.",
 "The `model` says what exists, once: `entities`, the things, and `relations`, each `from` one entity `to` another. A thing is named by its `id` everywhere else.",
 "A view draws things of the model. A view of kind `canvas` holds `appearances`: one shows an `entity` as a box `at` a point with a `size`, and one shows a `relation` as a `connector` between the boxes of its two ends.",
 "A story tells the model to an `audience`, in `scenes`. A scene names the `view` it starts in and runs its `actions` in order, such as `reveal`, `spotlight` and `move`, each on a `target` named by identifier."
]
```

`example` holds one whole story that compiles, the template `an-order-on-the-web`, which the
agent writes its own document after. `parts` gives the ten parts a first story needs, each
with its keys, such as the scene:

```json
{"at": "stories/scenes", "keys": [{"kind": "identifier", "name": "id", "required": true}, {"kind": "text", "name": "title", "required": false}, {"kind": "reference", "name": "view", "required": false}], "part": "scene"}
```

`actions` names the sixteen actions, `topics` the six topics the agent may ask next, and
`language` and `spellings` say that the language is LCL 1.0 in XML or YAML. For one part in
full, the agent names it:

```json
{"name": "guide", "arguments": {"topic": "language", "name": "relation"}}
```

The answer gives the five keys of a relation, each with its type, whether it is required,
and an example: `id`, `from` and `to` are required, and `label` and `evidence` are not.

### Check the draft without writing it

The agent writes the whole document and sends it with `dry_run`. Here its text has a
mistake, an end of a relation named `browsr`:

```json
{"name": "draft", "arguments": {"document": "stories/how-a-name-becomes-an-address.lcl.xml", "text": "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<lcl ...", "dry_run": true}}
```

The call above is shortened: `text` holds the 4,385 bytes of the document. The answer is a
refusal, with the diagnostic as `lonely-chart validate` prints it:

```text
The text has 1 error, so nothing was written. Correct it and call `draft` again.
error[LCL-R001]: Nothing in this document is named `browsr`. Did you mean `browser`?
  --> stories/how-a-name-becomes-an-address.lcl.xml:31:50
   |
31 |       <relation id="answers" from="resolver" to="browsr" label="93.184.215.14"/>
   |                                                  ^^^^^^
   = fix: replace it with `browser`
```

The agent corrects the text and sends it again. The answer, with `text` shortened here:

```json
{
  "bytes": 4385,
  "diagnostics": [],
  "document": "stories/how-a-name-becomes-an-address.lcl.xml",
  "errors": 0,
  "formatted": false,
  "info": 0,
  "next": "Nothing was written. Call `draft` without `dry_run` to write the document.",
  "text": "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<lcl xmlns=\"https://github.com/ortisun/lo...",
  "warnings": 0,
  "written": false
}
```

`formatted` says whether the formatter changed the text: `false` means the agent's text was
already in the canonical form. A warning, such as a scene that shows too many new things,
would be under `diagnostics` here, before any file exists.

### Write the file

The same call without `dry_run` writes the document:

```json
{
  "bytes": 4385,
  "diagnostics": [],
  "document": "stories/how-a-name-becomes-an-address.lcl.xml",
  "errors": 0,
  "formatted": false,
  "info": 0,
  "next": "The story is a new file. Call `validate` and `storyboard` to check it, then `build` for its offline file. From now on it changes through `propose`, which the person accepts.",
  "text": null,
  "warnings": 0,
  "written": true
}
```

`draft` makes the folder `stories` when it is missing. Called a second time with the same
name, it refuses:

```text
`stories/how-a-name-becomes-an-address.lcl.xml` already exists, and `draft` never writes over a file, so nothing was written. Give a name that no file has, or change the document that exists with `propose`, which a person accepts.
```

### Read the story as it plays

```json
{"name": "validate", "arguments": {"document": "stories/how-a-name-becomes-an-address.lcl.xml"}}
```

```json
{
  "diagnostics": [],
  "document": "stories/how-a-name-becomes-an-address.lcl.xml",
  "errors": 0,
  "info": 0,
  "warnings": 0
}
```

```json
{"name": "storyboard", "arguments": {"document": "stories/how-a-name-becomes-an-address.lcl.xml"}}
```

The answer has one story, `main`, of 5,500 milliseconds, told to "People who use the web
and never saw what is behind a name". Each of its two objectives names the scenes that
cover it:

```json
{
  "covered_by": [
    "three-servers-three-questions",
    "the-answer-comes-back"
  ],
  "id": "follow-the-questions",
  "statement": "Say in what order the resolver asks them, and what each one knows."
}
```

Each of its three scenes gives its steps in the order they play. The last scene:

```json
{
  "checkpoints": [],
  "choices": [],
  "covers": [
    "follow-the-questions"
  ],
  "duration_ms": 1500,
  "next": [],
  "problems": [],
  "scene": "the-answer-comes-back",
  "starts_from": null,
  "steps": [
    {
      "action": "spotlight",
      "at_ms": 0,
      "duration_ms": 500,
      "source": "stories/main/scenes/the-answer-comes-back/actions/#1",
      "targets": [
        "authority",
        "resolver"
      ]
    },
    {
      "action": "reveal",
      "at_ms": 500,
      "duration_ms": 500,
      "source": "stories/main/scenes/the-answer-comes-back/actions/#2",
      "targets": [
        "answers"
      ]
    },
    {
      "action": "spotlight",
      "at_ms": 1000,
      "duration_ms": 500,
      "source": "stories/main/scenes/the-answer-comes-back/actions/#3",
      "targets": [
        "browser"
      ]
    }
  ],
  "title": "The answer comes back",
  "view": "lookup"
}
```

`problems` would hold the codes of the diagnostics found inside the scene. The agent reads
the scenes against the plan you agreed with: every objective covered, no scene empty.

### Build the offline file

```json
{"name": "build", "arguments": {"document": "stories/how-a-name-becomes-an-address.lcl.xml"}}
```

```json
{
  "document": "stories/how-a-name-becomes-an-address.lcl.xml",
  "html": "stories/how-a-name-becomes-an-address.html",
  "output": "Wrote `stories/how-a-name-becomes-an-address.plan.json`.\nWrote `stories/how-a-name-becomes-an-address.html`.\nEach offline file carries the text of its document, comments included, to edit it. Write one without it for an audience with `--play-only`.\nChecked 1 file: no problems. Built 1 plan.",
  "plan": "stories/how-a-name-becomes-an-address.plan.json",
  "written": true
}
```

The agent then tells you where the story is. Open
`stories/how-a-name-becomes-an-address.html` with a double click: it plays with no server
and no network ([Share a story as one file](../player/share-a-story-as-one-file.md)).

![The player at the end of the last scene, in the light theme: Browser on the left with a blue border, Resolver in the middle, and Root server, .org server and example.org server on the right, each joined to Resolver by an arrow with its question; between Browser and Resolver two labels are written one over the other; beside the canvas, the outline of the scene The answer comes back and the three scenes](../../assets/language/a-story-an-agent-wrote-light.jpg)

The picture is the story of this session at the end of its last scene. It also shows what
no tool told the agent: the question and the answer between Browser and Resolver are two
connectors between the same boxes, and their labels are written one over the other. Look at
a story before you show it. To move a label or to edit the story on a canvas, run
`lonely-chart serve stories` and open the document in the studio.

## Start from a template

When you ask for one of the stories the studio's home page offers, the agent gives `draft`
a `template` and a `title` in place of a text. `guide` lists the templates with the topic
`templates`: `blank`, `an-order-on-the-web`, `parts-of-a-whole` and
`a-process-with-a-decision`.

```json
{"name": "draft", "arguments": {"document": "stories/how-a-kettle-boils.lcl", "template": "parts-of-a-whole", "title": "How a kettle boils", "dry_run": true}}
```

The text of the answer starts with the title you gave, as the title of the document, and
with the name of the file as its identifier. The name ends in `.lcl`, so the template is
written in YAML:

```yaml
lcl: 1.0
document:
  id: how-a-kettle-boils
  title: How a kettle boils
  language: en
```

The model and the scenes are still the template's, a computer in three layers. They change
through proposals once the file exists, or on the canvas of the studio.

## Change the story afterwards

Once written, the document is yours. The agent changes it as it changes any document: it
calls `propose`, which writes a proposal into `proposals/`, and you accept it with
**Accept** in the studio or with `lonely-chart apply`
([Let the agent propose a change](../repository/work-with-an-agent.md#let-the-agent-propose-a-change)).
To have a story checked before you show it, ask for a review: the skill `review-the-deck`
reads it with `validate` and `storyboard`, and reports what to change without changing it.

## When it refuses

Every refusal is a sentence that says what was refused, that nothing was written, and what
to give instead. The agent reads it and calls again.

| The agent gives `draft` | The server answers |
|---|---|
| A path out of the root, `../kettle.lcl` | `` `../kettle.lcl` leads outside the root of this server, and every path a tool takes stays inside it, so nothing was read or written. `` |
| A name a file has | `` `stories/kettle.lcl` already exists, and `draft` never writes over a file, so nothing was written. `` |
| A path in `generated/` | `` `generated/kettle.lcl` is in `generated/`, where `discover` writes its layers, so nothing was written. `` |
| A path in `proposals/` | `` `proposals/kettle.lcl` is in `proposals/`, where `propose` writes its proposals, so nothing was written. `` |
| A path in a hidden folder | `` `.hidden/kettle.lcl` is in a hidden folder, `.hidden`, which holds the settings of a tool, so nothing was written. `` |
| Another extension, `stories/kettle.yaml` | `` `stories/kettle.yaml` is not a name of a document of LCL, so nothing was written. End the name with `.lcl.xml`, for XML, or `.lcl`, for YAML. `` |
| A name with a space or a capital | `` `stories/My Kettle.lcl` is not a name `draft` gives a document, so nothing was written. `` |
| A text with an error | `` The text has 1 error, so nothing was written. Correct it and call `draft` again. ``, then the diagnostics |
| A text that holds a secret | `The text holds text that looks like an access key of Amazon Web Services, so nothing was written. A story is read by people and played by others: leave the secret out.` |
| A text of more than 262,144 bytes | `The text has 262207 bytes, more than the 262144 a draft may have, so nothing was written. Tell the story in fewer scenes, or in two documents.` |
| Neither `template` nor `text`, or both | `` Give `template` or `text`, and only one, so nothing was written ``, and what each is for |
| A template that does not exist | `` There is no template `no-such`. The templates are `blank`, `an-order-on-the-web`, `parts-of-a-whole`, `a-process-with-a-decision`. Nothing was written. `` |
| A template without a title | `` A story from a template needs its `title`, the words a viewer reads as its name, so nothing was written. `` |

`guide` answers a topic or a name it does not know with what it knows:

```text
`guide` has no topic `grammar`. Its topics are `language`, `components`, `assets`, `themes`, `templates`, `diagnostics`; with no topic it gives the language in short.
```

`storyboard` refuses a document with an error, since a document with an error has no plan:
call `validate` for its diagnostics.

## What it writes

| File | Written by | What it holds |
|---|---|---|
| `stories/<name>.lcl.xml`, or `.lcl` | `draft`, once | The document, in the canonical form |
| `stories/<name>.plan.json` | `build` | The plan the player plays; written again by each `build` |
| `stories/<name>.html` | `build` | The offline file; written again by each `build` |
| `proposals/<name>-<digest>.json` | `propose` | A change you have not accepted yet |

## Limits

*   The kit holds four skills: `write-a-story`, `review-the-deck`, `name-and-explain` and
    `correct-a-drawing`. `present-the-flows`, `fit-an-audience` and `resolve-a-gap` are not
    written ([the roadmap](../../project/roadmap.md)).
*   No test runs an agent on a skill. A check holds what a machine can read of a skill: its
    front matter, its sections, the four rules and the tools it names
    ([the kit](../../reference/agent-tools.md#the-kit-for-agents)).
*   `storyboard` gives the steps of each scene, not what is on screen at a moment: the
    player's outline says that, in a browser.
*   An agent cannot see the drawing. Two boxes that overlap, two labels written one over
    the other, as in the picture above, or a label too long for its box, are found by
    opening the offline file. No diagnostic reports them.
*   A draft is one file. A story whose view draws a Mermaid or a Draw.io file needs that
    file in the folder first, written by you.
*   A release publishes no binary, so the command is built from a clone, and the kit is in
    no marketplace of plugins.
*   The session of this page was driven by hand, call by call, and not by an agent. Its
    offline file was opened in a headless Chromium, and each scene played to its end.

## What was measured

On 2026-12-24, on an Apple M3 Max with a debugging build, the nine calls of the session
took the story from an empty folder to an offline file of 2,761,844 bytes. Each call
answered in under 70 milliseconds, except the first search of the drawings, 1.2 seconds.
The first answer of `guide` has 12,399 characters
([the note](../../verification/2026-12-24-an-agent-writes-a-story-through-the-server.md)).

## Related pages

*   [The tools for agents](../../reference/agent-tools.md): every argument and every key of
    `guide`, `storyboard` and `draft`.
*   [Work with an agent](../repository/work-with-an-agent.md): discover a repository, and
    accept a proposal.
*   [Check a document](check-a-document.md) and [Build a plan](build-a-plan.md): the
    commands behind `validate` and `build`.
*   [Start a story from the home page](../studio/start-a-story-from-the-home-page.md): the
    same templates, in the studio.
*   [Decision record 50](../../architecture/decisions/0050-an-agent-starts-a-story-as-a-new-file-and-changes-one-only-by-a-proposal.md),
    proposed, and [decision record 49](../../architecture/decisions/0049-an-agent-proposes-a-change-as-a-file-that-only-a-person-applies.md).
*   [Design 29](../../architecture/designs/29-presentations-of-the-flows.md), Contract 6,
    and [the brief](../../project/briefs/2026-12-23-the-owner-asks-for-mcp-for-lonely-chart-and-lonely-wiki.md).

## History

| Date | What changed |
|---|---|
| 2026-12-24 | First written, with the tools `guide`, `storyboard` and `draft` and the kit. |
