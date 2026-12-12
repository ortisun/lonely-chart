---
title: "The documentation standard"
type: standard
area: contributing
date: 2026-12-10
summary: "How the documents are organized and written: the folders, the kinds of page, where a change goes, the rules of writing, and how the pages become a manual and a site."
---

# The documentation standard

This page is the rule for everything under `docs/`. It says where a page lives, what kind of
page it is, where a change to the system is written, and how a sentence is written. Follow it
for every new feature and every correction. A reader finds here the folders and their purpose,
the kinds of page with a template for each, the rule that decides where new text goes, the
rules of writing, what each kind of change must document, and how the same pages are used
to build a manual and a public site.

The standard applies from the first page of the project, written on 2026-12-10
([decision record 1](../architecture/decisions/0001-the-documents-follow-one-standard.md)).
It comes from the owner's documentation skill and was adapted to this project: the areas of
the guide, the examples and the commands are those of lonely-chart.

## The four ideas behind it

1.  **A page answers one question of one reader.** A newcomer asks "what is this?", a user asks
    "how do I do it?", an operator asks "what do I do now that it failed?", and a maintainer
    asks "why is it built this way?". A page that tries to answer two of them serves neither
    reader. The kind of a page names the question it answers.
2.  **The system is described once, as it is now.** Each subject has one page that owns it.
    That page is edited in place when the system changes, so that it always reads as if it had
    been written today. Other pages link to it and do not repeat it.
3.  **The past is kept, apart from the present.** What was asked, what was decided, what was
    specified and what was measured are records with a date. A record is not rewritten when the
    system moves on. The reader who wants the history reads the records in order; the reader
    who wants the system reads the living pages and is not made to read the history first.
4.  **A page can be lifted out of the repository.** Its front matter, its opening paragraph and
    its sections are written so that a tool can turn the same file into a chapter of a manual,
    a page of a site or a card on a landing page, with no rewriting.

## The structure

The folders follow the order in which a person learns the system, and then the order in which
the project happened.

```mermaid
flowchart LR
    subgraph living["Living pages: the system as it is now"]
        direction LR
        overview["overview/<br/>what it is"] --> guide["guide/<br/>each part, in the order it is learned"]
        guide --> reference["reference/<br/>every command, key, event, feature, term"]
        guide --> operations["operations/<br/>running it and repairing it"]
    end
    subgraph records["Records: what happened, by date"]
        direction LR
        briefs["project/briefs/<br/>what was asked"] --> designs["architecture/designs/<br/>what was specified"]
        designs --> decisions["architecture/decisions/<br/>what was decided"]
        decisions --> verification["verification/<br/>what was measured"]
    end
    records -. "each living page names the records behind it" .-> living
    timeline["project/timeline.md<br/>every record on one line, by date"] --- records
```

The diagram shows the two halves. The living pages run from the overview, through the guide,
to the reference and the operations pages. The records run from a brief, to the design that
specifies it, to the decisions taken, to the notes of what was measured. The timeline lists
every record by date, and each living page names the records that explain it.

| Folder | The reader's question | Kinds of page | Order |
|---|---|---|---|
| `overview/` | What is this system, and how do I run it once? | concept, tutorial | Learning |
| `guide/<area>/` | How does this part work, and how do I use it? | guide, concept, tutorial | Learning: the areas in the order of the [navigation](#the-navigation-file), the pages of an area in the order of its index |
| `reference/` | What exactly is this command, key, event, feature or word? | reference | Alphabetical or grouped inside each page |
| `operations/` | How do I run it, release it, and repair it? | runbook, guide, concept | By task |
| `architecture/` | How is it built, and why this way? | concept | By subject |
| `architecture/designs/` | What was specified for this part? | design | By number, which is the order they were written |
| `architecture/decisions/` | What was decided, and is it still in force? | decision | By number, which is the order they were taken |
| `project/` | Where does the project stand, and what happened when? | plan, index | The [timeline](../project/timeline.md) by date |
| `project/briefs/` | What did the owner ask for? | brief | By date |
| `verification/` | Was this measured, and what came out? | record | By date: the file name starts with the day |
| `contributing/` | How do I change the code and the documents? | guide, standard, template | By task |

Every folder has a `README.md` that is its index: one line for each page, in the reading order,
with the page's summary. The [home page](../README.md) links to every index.

### The areas of the guide

An area is one part of the system that a reader learns as a whole. The areas are, in the order
they are learned: `language`, `player`, `studio`, `libraries`, `diagrams`, `repository`,
`mathematics` and `markets`. An area receives its folder with its first page
([the index of the guide](../guide/README.md)). A new part of the system joins the area it belongs to. A new area is made only
when a part fits none of them; it gets a folder, an index and a place in the navigation chosen
by what a reader must know before it, not at the end because it is the newest.

### The navigation file

`mkdocs.yml`, at the root of the repository, lists the living pages in reading order. It is the
one place that fixes the order of the chapters of a manual and of the menu of a site. A new
living page is added to it at its place in the learning order.

## Where a change goes

This is the rule that keeps the documents from growing by layers. **A change to the system is
written into the page that owns the subject, at the place in that page where the subject
belongs. It is not added at the end of the page, and it is not written as a new page beside the
old one.**

| What changed | Where it is written |
|---|---|
| A new component, action or kind of view | Its family's section of the reference of the language (`reference/language.md`, written with milestone 1), beside the items of the same family, and each guide page that should now mention it |
| A new command or option | Its group in the reference of commands (`reference/commands.md`, written with milestone 1), then the guide page of its area |
| A new diagnostic | [The reference of diagnostics](../reference/diagnostics.md), by its code, with an example that a test runs |
| A new word of the project | The [glossary](../reference/glossary.md), in alphabetical order |
| A new capability of an existing part | The guide page of that part: the section that explains the capability's subject is rewritten to include it |
| A new part of the system | A new page in the area it belongs to, added to the area's index and to the navigation at its place in the learning order |
| A correction of behavior | The sentences that described the old behavior are rewritten. The old text is removed, not struck through and not left beside the new |
| A new way something fails | A section of the runbook (`operations/runbook.md`, written when there is something to operate), with the other cases of the same part |
| Something measured | A new dated note in `verification/`, a row in [its register](../verification/README.md), and the figure with a link in the living page that states it |
| A decision that is expensive to reverse | A new record in `architecture/decisions/`, and every living page it changes is edited to state the new rule |
| A decision that replaces an older one | The new record says which it replaces. Only the status of the old record changes; its text stays |
| A request of the owner | A new brief in `project/briefs/`, kept as received |

After the owning page is edited, **sweep the related pages**: search the documents for the
names that changed, as the tests are searched for callers. The pages most often forgotten are
the index of the folder, the [glossary](../reference/glossary.md), the
[roadmap](../project/roadmap.md), and the [timeline](../project/timeline.md) when a record was
added.

Three things are never done in a living page:

*   **No dated layers.** A section titled "Update of 2026-12-03", a paragraph that begins
    "Since last week" and a label "new" all describe the history, and the page describes the
    system. The date of a change goes in the page's [history section](#the-history-section).
*   **No second statement.** When a rule changes, the sentence that stated it is changed. A
    note elsewhere that says the page is no longer right is not a correction.
*   **No result without its record.** A figure that was measured is stated with the date and a
    link to the verification note that holds the method and the limits.

### The history section

A living page ends with a section named "History": a table of the dated changes of substance,
newest first, each with a link to the design, decision or note behind it. It is how one page
tells its own chronology without mixing it into the explanation. A change of wording is not
listed; a change of what the system does is.

```markdown
## History

| Date | What changed |
|---|---|
| 2026-12-11 | The compiler's "stage" is called "pass", as decided with the owner's delegation, so that "stage" names only the stage of a timeline ([the brief](../project/briefs/2026-12-11-the-owner-delegates-the-pending-decisions.md)). |
| 2027-01-12 | The parser reports the span of a key refused by the subset ([note](../../verification/...)). |
| 2026-12-10 | First written. |
```

## What a change documents

The owner made it a rule of the project on 2026-12-11
([the brief](../project/briefs/2026-12-11-the-owner-asks-for-rich-documentation.md)): **a
feature and a correction are not done until their documents are written, and the documents
are rich**. Rich means that each reader finds their own answer. The newcomer finds a worked
example, and the user finds the steps. The person looking something up finds every item,
and the maintainer finds the reason and the evidence. The previous section says where a
change goes; this one says what each kind of change must bring, in the same branch as its
code.

The four kinds of page follow the four needs that Diátaxis names (Procida, diataxis.fr): a
tutorial teaches by doing (`overview/`), a guide helps a task (`guide/`), a reference lists
every item for lookup (`reference/`), and a concept explains why (`architecture/` and the
concept pages of `guide/`). A change that touches what a person does usually needs more than
one of them, and a page keeps to its own kind.

| The change | What it brings, besides its code and tests |
|---|---|
| A feature a person uses (a command, a key of the language, an action, a control) | The guide page of its area, with a worked example that was run. Its entry in the reference, complete: syntax, default, limits, an example. Its words in the [glossary](../reference/glossary.md). A diagram when it has parts or steps that follow each other |
| A part of the system (a crate, a package, a pass of the compiler) | The concept page that explains how it is built and why, with a diagram at one level of zoom and the rules it keeps. The documentation of its public items in the code |
| A diagnostic | Its entry in [the reference of diagnostics](../reference/diagnostics.md): what it means, an example that gives it, the message, the fix and the fixture. `make fixtures` refuses a code of `tests/fixtures/codes.json` that has no entry |
| A correction of a bug | The sentences that described the wrong behavior are rewritten, and the page's history table names the correction. A test reproduces the bug. When the bug was in a page, the page is corrected |
| A change of performance | The figure, with its unit and its date, in the page that states it, and a verification note with the method |
| A breaking change | Every page that shows the old form, rewritten. The commit's `BREAKING CHANGE:` footer says what a user does, because the release notes are drawn from it |
| A dependency, a notation or a service | The fixture that needs it, its license and its version, in the page of its part ([decision record 7](../architecture/decisions/0007-a-dependency-enters-when-a-golden-presentation-needs-it.md)) |
| Something measured | A verification note, and the figure with a link in each living page that states it |
| A decision that is expensive to reverse | A decision record with the status `proposed` |

What makes a page rich, in every kind:

*   **An example that runs.** A command is shown with the output of a real run, a document
    with what the compiler says about it, and a public function of the code with an example
    that `cargo test` runs. An example that was not run is not shown.
*   **A diagram where the text describes a structure or a sequence**, drawn in Mermaid in the
    page, at one level of zoom, with a sentence after it that says what it shows.
*   **The reason beside the rule**, and the evidence beside the claim: a link to the decision
    record, the design or the verification note.
*   **The limits**: what it does not do, what is not built yet, what fails and how.
*   **The words in full and the same word for the same thing**, as the glossary gives them.

The code documents itself at the same standard. Every public item of a crate has a
documentation comment that says what it is for (the compiler refuses a missing one with
`missing_docs`), a function that can panic or fail says when, and a module opens with an
example. `make rustdoc` builds the documentation of the code with warnings as errors, and
`cargo test` runs its examples.

Three checks enforce what a machine can check, and the owner's review judges the rest:

| Check | What it refuses |
|---|---|
| `make docs-follow` (`tools/check_docs_follow.py`) | A branch with a `feat`, `fix` or `perf` commit, or a breaking change, that changes code and no page under `docs/` |
| `make rustdoc` and the lint `missing_docs` | A public item of the Rust code with no documentation, and a documentation link that leads nowhere |
| `make fixtures` | A code of the registry with no entry in the reference of diagnostics, or an entry with no code |

The `lonely-chart-documentation` skill in `.claude/skills/` gives the practice behind this
section, with its sources.

## The kinds of page

The kind is written in the front matter as `type`. Each kind has a template in
[`templates/`](templates/README.md); a new page starts from it.

| Kind | It answers | It contains | It never contains |
|---|---|---|---|
| `concept` | What is it, and why is it this way? | The idea, the parts, a diagram, the rules with their reasons | Steps to follow, complete lists of options |
| `guide` | How does this part work and how do I use it? | What the part does, how it works, the commands in the order they are used with real output, the files, the limits | The history of how it was built |
| `tutorial` | Can I run it once, from nothing? | One path with every command and what to expect after each | Choices, alternatives, explanations longer than a sentence |
| `reference` | What exactly is this item? | Every item, in a fixed shape, complete | Reasons at length, procedures |
| `runbook` | It failed. What do I do? | One section per case: how it shows, what it means, what to do, how to know it is repaired | Background |
| `plan` | What is built, and what comes next? | The state of each item, with links | Explanations of how a part works |
| `design` | What was specified for this part? | Goals, decisions with reasons, contracts, build steps, verifications | Edits after the build, other than its status and a section on what the build changed |
| `decision` | What was decided, and is it in force? | Status, context, problem, the decision, what follows from it | A second decision |
| `brief` | What did the owner ask for? | The request as received, or its review | Edits to the received text |
| `record` | What was measured? | The date, what was run, on what, the result in bold, what it does not cover | Later rewriting. What followed is added with its own date |
| `index` | What is in this folder? | One line a page, in reading order | Content of its own |
| `standard` | What is the rule? | The rule and its reason | |
| `template` | How do I start a page of this kind? | The headings and what goes under each | |

A page that needs to answer two questions is two pages that link to each other. The usual
split is a guide page for the reader who uses a part, a design for the reader who asks how it
was specified, and a note for the reader who asks whether it was measured.

## The front matter

Every page starts with a block of fields between two lines of `---`. Tools read it to build
the indexes, the timeline, the menu of a site and the cards of a landing page.

| Field | Required for | What it holds |
|---|---|---|
| `title` | Every page | The same words as the first heading |
| `type` | Every page | One kind from the table above |
| `area` | Every page | The folder's area: `overview`, `guide` or one of its areas, `reference`, `operations`, `architecture`, `project`, `verification`, `contributing`, or `home` |
| `date` | Every page | The day the page was first written. For a record, a decision, a design and a brief it is the day of the thing itself, and it never changes |
| `summary` | Every page but a record and a decision | One sentence of at most 200 characters that says what the reader finds. It is shown in the indexes and on a site, so it stands alone: it does not begin with "This page" |
| `number` | A design, a decision, a numbered verification | The number, without zeros in front |
| `status` | A design, a decision | A design: `drafted`, `partly-built`, `built`. A decision: `proposed`, `accepted`, `amended`, `superseded`, `withdrawn` |

```yaml
---
title: "Packages"
type: guide
area: libraries
date: 2026-12-10
summary: "How a story and everything it needs become one file, how that file is checked when it is opened, and what it reports as missing."
---
```

## Names of files and folders

*   Lowercase words joined by hyphens, in English, with no abbreviation a reader has to decode:
    `component-libraries.md`, not `comp-libs.md`.
*   A living page is named for its subject. Its name has no date, no number and no word such as
    "new" or "v2", because it will be edited for as long as the subject exists.
*   A record starts with its day: `2026-12-18-a-transaction-in-the-browser-at-1000-objects.md`. A verification
    that a design numbered keeps the number after the day:
    `2026-12-20-verification-2-an-edit-that-keeps-comments.md`.
*   A design and a decision start with their number: `01-the-lonely-chart-language.md`,
    `0004-the-project-folder-is-the-first-storage.md`.
*   A script that proves a note lives beside the note in `verification/`.
*   A page is not renamed without need: a name is an address that other pages, code comments
    and people keep.

## How to write

### The reader

Write for a person who was not there: who writes software, is not a specialist in
compilers, graphics, teaching or markets, and reads this page alone, perhaps printed, perhaps reached from a search. Nothing may depend on
having read the conversation, the commit or the page before.

### The opening

The first paragraph after the title says what the page is about and what the reader will find
in it, in two to four sentences. A reader decides from it alone whether to go on, and a site
shows it under the title. It names no history ("this page was added when...") and no author.

### Sentences

*   **Plain words and short sentences.** One idea in a sentence. Prefer the common word:
    "use", not "utilize"; "before", not "prior to".
*   **Present tense, active voice, a named subject.** "`lonely-chart build` writes the bundle to
    the output folder", not "the bundle will be written". The subject is the command, the part or
    the person who acts.
*   **Steps are orders.** "Run `lonely-chart validate`." In a tutorial and in the steps of a guide
    the reader may be addressed as "you". Elsewhere the page describes the system and names no
    reader.
*   **Say what is, then what is not.** State the behavior first. Limits, exceptions and what
    was not built come after, in a section named "Limits".
*   **No word that sells or soothes.** Not "simply", "just", "easily", "powerful", "robust",
    "seamless", "of course". A step is not easy for the reader who is stuck on it.
*   **No filler.** Not "it is important to note that", "in order to", "as mentioned above".
    A section must make sense to a reader who landed on it, so it does not say "above" or
    "below": it links.
*   **American spelling:** "behavior", "organize", "color".

### Words

*   **One word for one thing.** Once a thing is called "instance", it is not called "bot",
    "runner" or "deployment" later. The [glossary](../reference/glossary.md) fixes the words.
*   **A term is explained where it first appears on the page,** in a few words, or links to
    the glossary. This holds for the words of compilers, graphics, teaching and markets as
    much as for the words of the project.
*   **Words are written in full.** "Decision 12", "Verification 52", "Build step 88",
    "Question 53": no letter stands for a word, and no shortened word has to be decoded. Names
    the world already uses stay as they are (SVG, YAML, API, UTC, BPMN, C4) and are explained
    at first use. An identifier of the code is written as the code has it, in
    code type.

### Rules, reasons and claims

*   **A rule has its reason beside it.** "The compiler refuses a reference to an identifier
    that does not exist, because a reference skipped in silence hides a broken scene until it
    plays" lets the reader apply the rule to
    a case the page did not foresee.
*   **A claim about a result names its evidence.** A figure carries its unit, its period and a
    link to the note that measured it. A claim that was not checked is written as not checked.
*   **What is not built is marked.** "Planned.", "Not built.", "Used by no command yet." at
    the place the reader meets the thing, not only in the roadmap.
*   **A page states what is true now.** Text that stopped being true is corrected or removed
    in the same change that made it untrue.

### Structure inside a page

*   One first-level heading, the title. Sections are second-level; a third level is used when a
    section has parts; there is no fourth.
*   A heading names its content in a few words, in sentence case: "The identity of an entity",
    "Validate a document". A guide's task headings start with a verb.
*   The order of sections follows the order in which a reader needs them: what it is, how it
    works, how to use it, what it writes, its limits, its history. A section added later takes
    its place in that order.
*   **A list** for items of the same kind; **numbered** only when the order matters.
    **A table** when the reader looks something up by a key. **A diagram** (Mermaid, written in
    the page) for a flow, a structure or a state machine, followed by a sentence that says what
    the diagram shows, so that the page still works where the diagram is not drawn.
*   **An image** (screenshot, figure, chart) is captured or drawn in the product's default
    theme, usually light, with alt text that says what it shows. A dark capture beside light
    pages, or a dark canvas baked into a figure, is replaced before the page is published.
*   A note for the reader is a quoted paragraph that opens with one of three words in bold:
    `> **Note.**` for something useful, `> **Important.**` for something that changes a result
    if missed, `> **Warning.**` for something that can lose work or data.

### Commands, code and numbers

*   A command is shown in a fenced block marked `bash`, complete, as it would be typed from
    the root of the repository. What it prints follows in a block marked `text`, copied from a
    real run and cut with `...` where it is long.
*   A value the reader must replace is written `<in-angle-brackets>` and explained.
*   Names of commands, options, files, keys and identifiers are in code type. A path is written
    from the root of the repository.
*   Dates are `2026-11-28`. Times are UTC and say so. Numbers of four digits or more are
    grouped: `1,250,329`. A percentage says of what.

### Links

*   A link's words say where it leads: "[the register of notes](../verification/README.md)",
    never "click [here](../verification/README.md)".
*   Links between pages are relative, so that they work in the repository, on a site and in a
    copy of the folder.
*   The first mention of another page's subject is a link to it. Later mentions are not.

## From these pages to a manual and a site

The rules above are what makes the same files usable outside the repository.

| What a manual or a site needs | Where it comes from |
|---|---|
| The order of chapters and the menu | `mkdocs.yml` |
| The title and the one-line description of each page | `title` and `summary` in the front matter |
| The lead text under a title | The opening paragraph |
| The cards of a landing page for one part | The index of its area: one line a page, each with its summary |
| The chapters of a user manual | `overview/`, `guide/`, `reference/`, `operations/` |
| An architecture book | `architecture/` and its designs and decisions |
| The history of the project | `project/timeline.md` and the records it lists |

The site is built from the repository with no change to the pages:

```bash
uvx --with mkdocs-material mkdocs build --site-dir /tmp/lonely-chart-site
```

A link that leaves `docs/` for a file of the repository (a settings file, a source file) is
right in the repository and leads nowhere on a built site. Such links are kept few, and a site
that is published turns them into addresses of the repository in its build. Nothing does that
yet.

## Checking a page

`tools/check_docs.py` reads every page and reports what does not follow this standard: a
missing field of the front matter, a title that differs from the first heading, a summary that
is too long, a link that leads nowhere, a page that its folder's index does not list, a living
page that is not in the navigation or has no history section, a record whose name does not
start with its day, and a timeline that is out of date. It reports and refuses nothing; with
`--strict` it ends with an error when it found something, for a build that publishes the site.

```bash
uv run python tools/check_docs.py
uv run python tools/check_docs.py --write-timeline
```

The second form writes [the timeline](../project/timeline.md) again from the front matter of
the records. Run it after adding a brief, a design, a decision or a note.

`make check` runs it with `--strict`, together with the three checks of
[what a change documents](#what-a-change-documents).

## History

| Date | What changed |
|---|---|
| 2026-12-11 | A feature and a correction bring their documents, by kind of change, and three checks enforce it ([the owner's request](../project/briefs/2026-12-11-the-owner-asks-for-rich-documentation.md)). |
| 2026-12-10 | First written, adapted from the owner's documentation skill ([decision record 1](../architecture/decisions/0001-the-documents-follow-one-standard.md)). |
