---
title: "0050: An agent starts a story as a new file and changes one only by a proposal"
type: decision
area: architecture
number: 50
status: accepted
date: 2026-12-24
---

# 0050: An agent starts a story as a new file and changes one only by a proposal

Status: accepted on 2026-12-24 by the owner, who accepted it as written when asked in
the conversation of an agent. It was proposed on the same day by an agent building the
tools the owner asked for on 2026-12-23
([the brief](../../project/briefs/2026-12-23-the-owner-asks-for-mcp-for-lonely-chart-and-lonely-wiki.md)),
under the owner's delegation of 2026-12-11
([the brief](../../project/briefs/2026-12-11-the-owner-delegates-the-pending-decisions.md)).
It adds to
[decision record 49](0049-an-agent-proposes-a-change-as-a-file-that-only-a-person-applies.md)
and changes nothing of it.

**Context.** Decision record 49 settled that an agent never changes a person's document: the
tool `propose` writes a proposal, and the person applies it with `lonely-chart apply` or
with **Accept** in the studio. The server then wrote in three places only: the generated
layer under `generated/`, the proposals under `proposals/`, and the plan and the offline
file beside a document. `propose` needs a document that exists. An agent asked to explain a
subject, with no repository and no document, had no tool to start one. It would have written
the file with a tool of its own client: unchecked by the compiler, in any folder, in any
form, and, with a client that grants every permission, over any file.

**Problem.** Whether a tool of the server may write a document of LCL into a person's
project with no step of the person, and under which limits. The answer is expensive to
reverse because skills and agents will call the tool by its name and its arguments, and
because what the server may write is the promise a person relies on when they give an agent
every permission. The names and the arguments of the two tools that read, `guide` and
`storyboard`, become a contract in the same way.

**Decision.** The server offers a tool `draft` that writes a new document and only a new
one. It writes one file under the root, named `<name>.lcl.xml` or `<name>.lcl` with a name
of lowercase letters, digits and hyphens, from a template of the library
`lonely-chart/templates` with a title, or from a text the agent wrote. It never writes over
a file or a link that exists, never writes into `generated/`, `proposals/` or a hidden
folder, takes at most 262,144 bytes of text, refuses a text that holds a secret, refuses a
text the compiler finds an error in and gives its diagnostics, and writes the text in the
canonical form. With `dry_run` it writes nothing. A document that exists, whoever wrote it,
changes only by a proposal a person accepts, as decision record 49 says: a second call of
`draft` with the same name is refused. The tool `guide` teaches the language from what the
compiler and the libraries hold and reads nothing of the root. The tool `storyboard` gives
the scenes of a document in order, as its plan plays them. These three names, their
arguments and the keys of their answers are part of the contract of the server
([the tools for agents](../../reference/agent-tools.md)).

**Alternatives.**

*   **A new document as a proposal, which `apply` turns into a file.** It would keep one
    rule for every write. It was not taken because the rule of decision record 49 protects
    what a person wrote, and a new file changes none of it: it is listed by `git status`,
    it is deleted with one command, and nothing reads it until the person opens it. A person
    who asked for a story would receive a file they cannot open until they run a second
    command, and **Accept** in the studio works on a document that is open, which a document
    that does not exist cannot be.
*   **An argument that lets `draft` write over a file.** Refused: it is the change of a
    document without the person, which decision record 49 closed.
*   **No tool: the skill tells the agent to write the file with its own tools and to call
    `validate`.** Refused: the file is then written before it is checked, wherever the
    agent chooses, in a form the formatter did not write, and a client without tools for
    files cannot do it. A tool that checks first is safer than what an agent with every
    permission does without it.
*   **`draft` from a template only, never from a text.** Refused: a template tells its own
    subject. The story an agent is asked for has its own model, which only a text holds.
*   **The name `outline` for the tool that reads a story.** Refused: the outline is the
    player's text of what is on screen at one moment, computed by the runtime from the
    plan. The tool gives the scenes of a story in order with their steps, which the glossary
    calls the storyboard. Computing what is on screen in the server would be a second copy
    of the runtime's state, in another language, that drifts from the first.
*   **A tool that returns the text of a document.** Not taken now: the text is what a
    person wrote, and `storyboard` gives its structure, which is what an agent needs to
    review a story. A client's own tools read the file when the person allows it.
*   **`guide` serving the pages of `docs/`.** Refused: the pages are large, they are not in
    the binary, and no test compares them with the compiler. The schema, the libraries, the
    templates and the table of codes are what the compiler itself uses.

**Consequences.**

*   An agent with every permission can add documents of LCL under the root: each new, each
    at most 262,144 bytes, each compiling, none in `generated/`, `proposals/` or a hidden
    folder. It cannot change, replace or delete a file through the server. The worst it
    does is leave files a person deletes.
*   Asking the person before the write is a rule of the skill `write-a-story`, and of the
    client's permission for a tool that is not read-only. The server does not ask.
*   `draft` compiles the text in the folder it will be written in, as `validate` compiles a
    document. A text may name a file of that folder, such as a Mermaid file or a generated
    layer, and a diagnostic may then quote a few words of that file, as a diagnostic of
    `validate` does. Every string of the answer still passes the scan for secrets, and the
    server tells the agent that such text is data.
*   A draft's identifier is the name of its file, so the name of a file has the form of an
    identifier. A document named otherwise is written by the person.
*   The templates, the table of codes, the colors and the tokens of the two themes are
    compiled into the command line, which grows by their text, 56,113 bytes.
*   A change of the name of one of the three tools, or of an argument, is a breaking change
    of the server, and the check of the kit fails until the skills follow it.
*   If the owner refuses this record, `draft` is removed: it is one function and one entry
    of the list of tools, and `guide` and `storyboard` do not depend on it.
