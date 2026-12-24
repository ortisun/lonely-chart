---
title: "Commands"
type: reference
area: reference
date: 2026-12-11
summary: "Every command of the lonely-chart command line, with its arguments, its output and its exit status."
---

# Commands

This page lists every command of `lonely-chart`, the command line of the product, with its
arguments, what it prints and its exit status. It is complete: a command that is not on
this page is not built. The commands are in the order a person uses them;
[Check a document](../guide/language/check-a-document.md) explains `validate` with a worked
example, [Write a document in XML](../guide/language/write-a-document-in-xml.md) explains
`convert`, [Build a plan](../guide/language/build-a-plan.md) explains `build`,
[Move a story to another machine](../guide/language/move-a-story-to-another-machine.md)
explains `build --package` and `unpack`,
[Discover a repository](../guide/repository/discover-a-repository.md) explains `discover`,
[Explore a repository](../guide/repository/explore-a-repository.md) explains `explore`,
[Work with an agent](../guide/repository/work-with-an-agent.md) explains `mcp` and `apply`,
and [Preview a folder with serve](../guide/player/preview-a-folder-with-serve.md) explains
`serve`.

## How to read an entry

Each entry gives the syntax, the arguments, where the output goes, the exit status, the
date it was built, and an example from a real run. Text in `<angle-brackets>` is replaced
by a value.

## Options of every command

| Option | What it does |
|---|---|
| `--help`, `-h` | Prints the help of the command line or of one command, and ends with the status 0 |
| `--version`, `-V` | Prints `lonely-chart` and the version, such as `lonely-chart 0.0.0`, and ends with the status 0 |

Run without a command, `lonely-chart` prints its help to the standard error and ends with
the status 2.

## Documents

### `validate`

Checks documents of LCL, in XML or in YAML, and prints each diagnostic where it is.

| | |
|---|---|
| **Syntax** | `lonely-chart validate <path>` |
| **Arguments** | `<path>`: a document, `.lcl.xml` in XML or `.lcl` in YAML, a folder, or a bundle `.lcpkg`. A folder is searched for documents of both spellings at every depth, skipping folders whose name starts with a dot. The extension decides the spelling of a file; a file named otherwise is read in the spelling its first character gives, XML when it is `<`. Under a folder, a symbolic link or a special file named as a document is skipped with a line on the standard error; named as the path, a symbolic link is followed. A bundle is checked whole, then its document is compiled against the files it holds. A file at `libraries/<owner>/<name>/library.lcl`, and the bundle of a library, are also checked as a library, with `LCL-R044` for what a library may not hold. A document that names generated layers is checked composed with them, read from `generated/<repository>.lcl` of its folder; a file in a folder named `generated` is also checked alone |
| **Output** | Each refusal of a bundle, each diagnostic, then the line `Checked <n> files: ...`, to the standard output. A problem with the path, to the standard error |
| **Exit status** | `0` when no document or bundle has an error; `1` when one has; `2` when the path does not exist, holds no document or cannot be read |
| **Files** | Reads the documents, each only when it is a regular file of at most 8,388,608 bytes, and checks that the files their paths name exist. A larger file is reported with `LCL-P012` from its size, unread. Reads a bundle only when it is a regular file of at most 67,108,864 bytes; a larger one is refused with `LCL-R024` from its size, unread. Writes nothing |
| **Since** | 2026-12-11, [design 1, contract 4](../architecture/designs/01-the-lonely-chart-language.md) |

Each document is compiled by every pass of [the compiler](../architecture/compiler.md),
with its own folder as its package. A file that is not UTF-8 is reported with `LCL-P015`
and goes no further. A diagnostic is printed in this shape:

```text
<severity>[<code>]: <message>
  --> <file>:<line>:<column>
   |
<n> | <the source line>
   |     ^^^^ under the span
   = related at <line>:<column>: <message>
   = fix: replace it with `<text>`
```

The lines `= related at` and `= fix` appear only when the diagnostic has them; a fix that
removes the text reads `= fix: remove it`. A source line longer than 120 characters is shown
as a window of 120 characters that starts 40 before the mark, with `…` where it is cut. A
document reports at most 100 diagnostics, then `LCL-P017`, which says how many more it has
([the reference of diagnostics](diagnostics.md)). Run from the root of the repository on the folder of a fixture whose story teaches badly, which the didactic pass reports with warnings and infos:

```bash
lonely-chart validate tests/fixtures/valid/80-objectives-and-new-things
```

```text
info[LCL-D002]: A viewer can finish the story without meeting the objective `name-the-cache`: only the scene `the-cache` covers it, on a path not every viewer takes. Cover it on every path if every viewer needs it.
  --> tests/fixtures/valid/80-objectives-and-new-things/document.lcl.xml:49:24
   |
49 |         <objective id="name-the-cache">
   |                        ^^^^^^^^^^^^^^

warning[LCL-D001]: No scene covers the objective `background-work`. Add it to the `covers` of the scene that teaches it, or remove the objective.
  --> tests/fixtures/valid/80-objectives-and-new-things/document.lcl.xml:52:24
   |
52 |         <objective id="background-work">
   |                        ^^^^^^^^^^^^^^^

warning[LCL-D004]: The scene `everything` shows 11 new things, more than the 7 a viewer can take in at once. Split the scene, or show some of them in an earlier scene. New here: `browser`, `dns`, `balancer`, `web`, `cache`, `database`, `queue`, `worker`, `mailer`, `resolves` and `sends`.
  --> tests/fixtures/valid/80-objectives-and-new-things/document.lcl.xml:59:20
   |
59 |         <scene id="everything" view="system" covers="follow-a-request">
   |                    ^^^^^^^^^^

info[LCL-D003]: The scene `the-end` covers no objective. Name the objective it serves in `covers`, or ask whether the story needs it.
  --> tests/fixtures/valid/80-objectives-and-new-things/document.lcl.xml:76:20
   |
76 |         <scene id="the-end">
   |                    ^^^^^^^

Checked 1 file: 0 errors, 2 warnings, 2 info.
```

The status is 0: a warning and an information do not fail the command.

### `fmt`

Rewrites documents of LCL in the canonical form, keeping their meaning, their spelling and
their comments.

| | |
|---|---|
| **Syntax** | `lonely-chart fmt [--check] <path>` |
| **Arguments** | `<path>`: a document, `.lcl.xml` or `.lcl`, or a folder, searched as `validate` searches it. A document of XML is written in the canonical XML of [the mapping](xml.md#the-mapping), a document of YAML in the canonical form of design 4. A bundle is answered with the advice to unpack it, and the status 2 |
| **Options** | `--check`: write nothing, list the documents that are not in the canonical form |
| **Output** | `Formatted <file>.` for each file changed, or with `--check` `<file> is not in the canonical form.`, then the line `Checked <n> files: ...`, to the standard output. A document the parser refuses, and a problem with the path, to the standard error |
| **Exit status** | `0` when every document is formatted, or with `--check` already canonical; `1` when the parser refuses a document, or with `--check` when one is not canonical; `2` when the path does not exist, holds no document or cannot be read or written |
| **Files** | Reads each document as `validate` does, and rewrites each one that is not in the canonical form, unless `--check` is given. The new text is written to a file beside it, named `.lonely-chart-<random>.tmp`, then renamed over the document in one step: a reader never sees half a document, the document keeps its permissions, and another name of the same file (a hard link) keeps the old text. A document the parser refuses, or larger than the limit, is left as it is |
| **Since** | 2026-12-11, [design 4](../architecture/designs/04-the-canonical-form.md) |

The rules of the canonical form are in
[design 4](../architecture/designs/04-the-canonical-form.md), and
[Format a document](../guide/language/format-a-document.md) shows them on an example. Run
on a story written with four spaces and quotes it does not need:

```bash
lonely-chart fmt --check payment
```

```text
`payment/document.lcl` is not in the canonical form.
Checked 1 file: 1 not in the canonical form.
```

The status is 1, and the file is unchanged. A document with an error of the parse is
reported and counted:

```text
`17-tab-indentation/document.lcl` is not formatted: the parser reports 2 errors. Run `lonely-chart validate` on it to see them.
Checked 1 file: 1 refused by the parser.
```

### `convert`

Writes a document in the other spelling of LCL, XML or YAML, beside it, with its comments.

| | |
|---|---|
| **Syntax** | `lonely-chart convert --to <xml\|yaml> [--stdout] <file>` |
| **Arguments** | `<file>`: one document, `.lcl.xml` or `.lcl`. Its spelling is the one its extension gives, or for a file named otherwise the one its first character gives |
| **Options** | `--to xml`: write XML in the namespace of LCL, checked by its XSD, the primary spelling. `--to yaml`: write the subset of YAML. `--stdout`: print the document instead of writing a file |
| **Output** | `Wrote <new file>, the document in <spelling>. <file> is left as it is.`, or with `--stdout` the document, to the standard output. A document that cannot be converted: its errors, as `validate` prints them, and `<file> is not converted: <n> errors.`, to the standard output. A problem with a file, to the standard error |
| **Exit status** | `0` when the document is written; `1` when it has an error of the parse, or when its conversion would change what it means (`LCL-P026`); `2` when the file cannot be read, or the file to write exists or cannot be written |
| **Files** | Reads the document as `validate` does, and the files of its folder that its compilation reads. Writes `<name>.lcl` beside `<name>.lcl.xml`, or the reverse, only when no file of that name exists, never through a link. Leaves the document given as it is |
| **Since** | 2026-12-12, [decision record 39](../architecture/decisions/0039-xml-is-the-primary-syntax-of-lcl-and-its-xsd-the-normative-contract.md) |

The command compiles the document and its conversion, with the files of the document's
folder, and writes nothing unless both give the same diagnostics and, without an error, the
same plan. The conversion is in the canonical form of its spelling, with every comment and
blank line beside what it describes. Written in XML, a document of YAML names the XSD at
`https://raw.githubusercontent.com/ortisun/lonely-chart/main/packages/contracts/lcl-1.0.xsd`;
a document of XML converted to YAML and back keeps the place of the XSD it named only if it is
that one. Run on the story of [Write a document in XML](../guide/language/write-a-document-in-xml.md):

```bash
lonely-chart convert --to yaml stories/a-letter.lcl.xml
```

```text
Wrote `stories/a-letter.lcl`, the document in YAML. `stories/a-letter.lcl.xml` is left as it is.
```

Run again, the file exists, and the status is 2:

```text
`stories/a-letter.lcl` is not written: a file of that name exists. Move it away, or give `--stdout`.
```

### `build`

Compiles documents of LCL and writes the plan of each, the JSON that the player plays, and
with `--html` the offline file of each, a page that plays the story with no network.

| | |
|---|---|
| **Syntax** | `lonely-chart build [--html [--play-only]] [--package] <path>` |
| **Arguments** | `<path>`: a document, `.lcl.xml` or `.lcl`, a folder, searched as `validate` searches it, or a bundle `.lcpkg`, checked as `validate` checks it |
| **Options** | `--html`: also write `<name>.html` beside the plan, the offline file: one HTML page that holds the player and the plan, and plays in a browser with no server and no network, with the picture of each capture the document and its layers cite as a `data:` address (a PNG of at most 6 MiB, read without following a link, or left out); it also holds the text of the document, comments included, the texts it reads and the compiler, so that it can be edited and saved as a new copy ([decision record 37](../architecture/decisions/0037-an-offline-file-carries-its-source-and-the-compiler.md)), and the pictures its hooks show, each without its metadata ([design 30](../architecture/designs/30-drawings-with-hooks.md), decision 18). `--play-only`, with `--html` only: write the offline file without the text and the compiler, for an audience; without `--html` it is refused with the status 2. `--package`: also write `<name>.lcpkg` beside the plan, the bundle of the document, the files its views name, the pictures its captures name, the libraries of the author's own it imports and the generated layers it reads; for a file at `libraries/<owner>/<name>/library.lcl`, wherever the command runs, the bundle of that library, and no plan, since a library holds no story ([decision record 31](../architecture/decisions/0031-a-library-of-the-authors-own-lives-in-the-storys-folder.md)). Refused with the status 2 when `<path>` is a bundle, and the bundle of a library, which holds no story, is refused with the status 2 without `--package` too |
| **Output** | Each refusal and diagnostic as `validate` prints it, `Wrote <file>.` for each plan, offline file and bundle written, after an editable offline file the line ``Each offline file carries the text of its document, comments included, to edit it. Write one without it for an audience with `--play-only`.``, then the line `Checked <n> files: ... Built <n> plans.`, or with `--package` `Built <n> plans and <n> bundles.`, to the standard output. A problem with the path or with a file to write, to the standard error |
| **Exit status** | `0` when every document has a plan, and with `--package` a bundle; `1` when a document has an error, and so no plan, or a file it names cannot be packed; `2` when the path does not exist, holds no document or cannot be read, or a file cannot be written |
| **Files** | Reads each document as `validate` does. Writes the plan of `<name>.lcl.xml` or `<name>.lcl` beside it, as `<name>.plan.json`, and with `--html` the offline file, as `<name>.html`, each replacing a regular file of that name. A symbolic link or a special file in place of either is not written through: the command stops with the status 2. Each file is written beside its place and renamed over it in one step, as `fmt` does, so a link put there while the command runs, or a second name of the file, is replaced and never written through. A document with an error gets neither, and a generated layer, a `.lcl` file in a folder named `generated`, gets neither and no bundle, since it is played through the document that reads it ([decision record 34](../architecture/decisions/0034-an-authors-document-reads-a-generated-layer-and-overrides-it-by-id.md)). With `--package`, each file a view or a capture names is read from the document's folder only when every part of its path is a folder or, last, a regular file, and none is a symbolic link (`LCL-R032`); the bundle is written as the plan is. The plan of a bundle is written beside the bundle, as `<name>.plan.json` |
| **Since** | 2026-12-11, [design 1, contract 4](../architecture/designs/01-the-lonely-chart-language.md), in the form of [decision record 10](../architecture/decisions/0010-the-compiled-plan-is-versioned-json-generated-from-the-rust-types.md); `--html` on 2026-12-11, by [decision record 11](../architecture/decisions/0011-the-command-line-carries-the-player-as-a-generated-page.md), editable and with `--play-only` since 2026-12-12 ([design 28](../architecture/designs/28-edit-a-presentation.md)); `--package` and bundles as the path on 2026-12-12, by [decision record 27](../architecture/decisions/0027-a-bundle-is-a-strict-zip-checked-whole-before-use.md) |

The plan holds every view, every step of every scene with its start and duration in
milliseconds, and the defaults the document leaves out; [the plan](plan.md) lists every
key. A warning or an information does not stop the plan. The same document always gives the
same bytes. Run from the root of the repository:

```bash
lonely-chart build examples
```

```text
info[LCL-D002]: A viewer can finish the story without meeting the objective `recovery`: only the scenes `a-container-crashes` and `a-node-is-lost` cover it, on a path not every viewer takes. Cover it on every path if every viewer needs it.
  --> examples/golden/kubernetes-internals/document.lcl.xml:189:24
    |
189 |         <objective id="recovery">
    |                        ^^^^^^^^

Wrote `examples/golden/kubernetes-internals/document.plan.json`.
Wrote `examples/golden/osi-model/document.plan.json`.
Wrote `examples/golden/refund-journey/document.plan.json`.
Checked 3 files: 0 errors, 0 warnings, 1 info. Built 3 plans.
```

The information is the didactic pass's, on the branches of the Kubernetes story; it does not
stop the plan.

A document with an error is reported and gets no plan; the line ends with
`Built 0 plans; 1 document with an error has no plan.` and the status is 1.

With `--html`, each plan is followed by its offline file:

```bash
lonely-chart build --html examples/golden/osi-model
```

```text
Wrote `examples/golden/osi-model/document.plan.json`.
Wrote `examples/golden/osi-model/document.html`.
Each offline file carries the text of its document, comments included, to edit it. Write one without it for an audience with `--play-only`.
Checked 1 file: no problems. Built 1 plan.
```

The offline file is the player of this version of lonely-chart with the plan inside it: the
title of the document, escaped as HTML, in its `<title>`, and the plan, with every `<` written
as `\u003c`, in a `<script type="application/json">` element. The text of the document and
the texts it reads sit in a second such element, and the compiler, in base64, in a
`<script type="application/wasm">` element; `--play-only` leaves both empty and prints no
reminder. Its content security policy allows its own script and style sheet, the
compilation of WebAssembly for an editable file, and no request. The same document gives the
same bytes. [The player](player.md#the-offline-file) describes the page, and
[Share a story as one file](../guide/player/share-a-story-as-one-file.md) shows it used.

With `--package`, each plan is followed by its bundle. Run on a copy of fixture 11 in a
folder `payment-flow`:

```bash
lonely-chart build --package payment-flow/document.lcl
```

```text
Wrote `payment-flow/document.plan.json`.
Wrote `payment-flow/document.lcpkg`.
Checked 1 file: no problems. Built 1 plan and 1 bundle.
```

The bundle is a ZIP whose first file, `manifest.yaml`, lists every other file with its size
and SHA-256 and locks each imported library, and whose key `document` names the document;
then come the document, `document.lcl` here since it is YAML and `document.lcl.xml` for a
document of XML, and the files its views name, and nothing else. A library of the author's
own and a generated layer travel under the name of the spelling the folder holds them in. The same document and files give the same bytes. A file that
cannot be packed is reported with its code, and the line ends with
`Built 1 plan and 0 bundles; 1 document has no bundle.`

## Bundles

### `unpack`

Checks a bundle whole, then writes its document and the files it holds into a new folder, or the library of a library's bundle into the folder of a story.

| | |
|---|---|
| **Syntax** | `lonely-chart unpack <bundle> <folder>` |
| **Arguments** | `<bundle>`: a bundle, `.lcpkg`. `<folder>`: for a story's bundle, the folder to make; it must not exist, and its parent must. For a library's bundle, the folder of the story that imports it, which must exist |
| **Output** | Each refusal or warning of the bundle, then `Checked 1 bundle: no problems. Unpacked <n> files into <folder>.`, for a library `Checked 1 bundle: no problems. Unpacked the library <name> into <file>. Import it with library: <name>.`, or `Checked 1 bundle: <counts>. Unpacked nothing.`, to the standard output. A folder that exists or cannot be made, and a problem with the bundle file, to the standard error |
| **Exit status** | `0` when the files are written; `1` when the bundle has an error, or the library of a library's bundle has one (`LCL-R044`), and nothing is written; `2` when the bundle cannot be read, the folder exists or cannot be made, a file cannot be written, or, for a library, the story's folder is missing or already holds the library |
| **Files** | Reads the bundle as `validate` does, and checks it whole in memory before anything is written. Makes `<folder>`, then creates each file new inside it, so that no link can be waiting there. Writes the document under the name the bundle keeps it at, `document.lcl.xml` for XML and `document.lcl` for YAML, and as `document.lcl.xml` the document of XML that a bundle written before [decision record 43](../architecture/decisions/0043-every-file-of-lcl-is-written-in-xml-and-checked-by-a-generated-xsd.md) keeps at `document.lcl`, then the files the document names, its libraries of the author's own and its generated layers, not `manifest.yaml`, which `build --package` writes again. When a file cannot be written, the folder is removed. A library's bundle is written at `libraries/<owner>/<name>/library.lcl.xml`, or `library.lcl` for a library of YAML, of the story's folder: `libraries` and the owner's folder are made when missing and refused when they are not folders, and the library's folder must not exist, so no library is replaced |
| **Since** | 2026-12-12, [decision record 27](../architecture/decisions/0027-a-bundle-is-a-strict-zip-checked-whole-before-use.md) |

On another machine, with the bundle written above copied as `payment-flow.lcpkg`:

```bash
lonely-chart unpack payment-flow.lcpkg payment-flow
```

```text
Checked 1 bundle: no problems. Unpacked 2 files into `payment-flow`.
```

Unpacking again into the same folder prints
`` `payment-flow` exists. Give the name of a new folder: `unpack` writes into nothing that exists. ``
to the standard error and ends with the status 2.

The bundle of a library, into the folder `second` of a story that imports it
([Make and share a library of your own](../guide/libraries/make-and-share-a-library.md)):

```bash
lonely-chart unpack first/libraries/acme/billing/library.lcpkg second
```

```text
Checked 1 bundle: no problems. Unpacked the library `acme/billing` into `second/libraries/acme/billing/library.lcl.xml`. Import it with `library: acme/billing`.
```

## Repositories

### `discover`

Sweeps every file of a repository, reads its TypeScript, its OpenAPI description, its manifests and its documents in Markdown, and writes a document whose every entity and relation cites its evidence, with the views its six recipes draw (a map, a record, the states of a field, every request, and a sequence and a decision of a flow), with an inventory of every file beside it and, when asked, the facts the analyzers read.

| | |
|---|---|
| **Syntax** | `lonely-chart discover <folder> [--out <file>] [--id <identifier>] [--revision <hash>] [--url <address>] [--scope <folder>] [--facts <file>] [--flows <file>] [--regenerate]` |
| **Arguments** | `<folder>`: the folder of the repository, or a folder inside one. `--out`: the file to write, by default `<repository>.lcl.xml` in the current folder; its folder is made when missing, such as `generated` for a generated layer. The document is written in XML, and in YAML when `--out` ends in `.lcl` ([decision record 43](../architecture/decisions/0043-every-file-of-lcl-is-written-in-xml-and-checked-by-a-generated-xsd.md)). `--id`: the identifier of the repository, by default made from the folder's name, or with `--regenerate` taken from the layer replaced. `--revision`: the full hash of the commit the files are at, by default read from `.git/HEAD` without running `git`. `--url`: the `https` address of the repository's home page. `--scope`: a folder of the repository, from its top with `/`, that limits the files read; the others are counted in the inventory as `outside-scope`. `--facts`: also write the facts the analyzers read to this file, as JSON, replacing it, making its folder when missing ([the facts](facts.md)). `--flows`: also write the flows the tracer followed from each entry point through the facts, as JSON, replacing the file, making its folder when missing ([the flows](flows.md)). `--regenerate`: replace the generated layer `--out` names, which must be a file discovery wrote, in the spelling its name gives: a record keeps its identifier while it points at the same symbol, operation or test, an entity while its first record does, a relation while it joins the same entities, and no old identifier is given to anything new; an entity or a relation that the author's documents name, the `.lcl.xml` and `.lcl` files beside the folder `generated` that name the repository, is kept while its code is gone, and a record they name or that such an entity cites is kept with `revision` and `stale` set to the revision where it last held ([decision record 34](../architecture/decisions/0034-an-authors-document-reads-a-generated-layer-and-overrides-it-by-id.md)) |
| **Output** | The coverage, `Read <n> of <n> files and <n> of <n> lines of source; not read: <n> <reason>, ...`, a note naming the files whose content differs from what Git tracks, a note for each file read in part, then `Read <n> files of <repository> at <short hash>. Wrote <file>: <n> entities, <n> relations and <n> records of evidence, each unverified or documented until a person or a test checks it.`, with the number of tests left out, to the standard output. A refusal for a secret or a limit to the standard output; a refusal of the input to the standard error. With `--regenerate`, `Rewrote` in place of `Wrote`, then what was kept, a note for each likely rename and each generated value that changed under an override, a warning for each override that names an object the new layer lacks, and the number of identifiers dropped; then `Wrote <n> files of Mermaid the views draw to <folder>.` when the recipes drew one, `Wrote the inventory of every file to <file>.`, with `--facts`, `Wrote the facts the analyzers read to <file>.`, and with `--flows`, last, `Wrote the flows the tracer followed to <file>.` |
| **Exit status** | `0` when the document is written; `1` when a text looks like a secret, a file takes longer than 2 seconds to parse, no file an analyzer reads gave an entity, or the document would have a problem, and nothing is written; `2` when the folder cannot be read, an option is not of its form, no revision is known, or the file exists or cannot be written; with `--regenerate`, `2` also when `--out` is missing or is not a layer that discovery wrote, or `--id` names another repository than the layer's |
| **Files** | Sweeps the files `.git/index` tracks under the folder, or, outside a working tree of Git or with an index it does not read (SHA-256, sparse), every file under it, counting and not entering `.git`, `node_modules`, `dist`, `build`, `coverage`, `out`, `target`, `__pycache__` and `.venv`; never through a link; the first 8,000 bytes of each file, and the whole of a file of text at most 1 MiB, up to 64 MiB in all, 100,000 files and 32 folders deep, past which files are counted as `budget`. Reads with an analyzer the files ending in `.ts`, `.mts` and `.cts`, not `.d.ts`, `openapi.json` and `swagger.json`, `package.json`, `Cargo.toml`, `pyproject.toml` and `go.mod`, and `.md`, up to 50,000,000 nodes of syntax trees, past which files are `budget` ([the analyzers](facts.md#the-analyzers)). Reads `.git/HEAD`, the references, `packed-refs`, `index` and `config` above the folder, and `.gitattributes` at the folder. Writes the document, never over a file that exists, making its folder when missing, the Mermaid files of the views its recipes draw as `generated/<repository>/<view>.mmd` in the story's folder (the document's folder, or the folder above `generated` for a generated layer), replacing those an earlier discovery wrote, and `<repository>.inventory.json` beside it ([the inventory](inventory.md)), the files `--facts` and `--flows` name, and nothing into the repository. With `--regenerate`, reads the layer and the author's documents beside its folder `generated`, regular files of at most 8 MiB, and writes the new layer beside the old one, then renames it over it in one step |
| **Since** | 2026-12-12, [decision record 33](../architecture/decisions/0033-discovery-reads-typescript-with-tree-sitter-in-a-crate-of-its-own.md) |

The sample repository of lonely-chart, at the commit it was added at:

```bash
lonely-chart discover examples/repositories/payment-platform --revision 076d833c88aebe2da6ed245dddd7b36daf2badcd
```

```text
Read 14 of 15 files and 620 of 620 lines of source; not read: 1 with no analyzer.
Read 11 files of `payment-platform` at 076d833. Wrote `payment-platform.lcl.xml`: 29 entities, 28 relations and 37 records of evidence, each `unverified` or `documented` until a person or a test checks it. 6 tests call no exported function and are left out.
Wrote 8 files of Mermaid the views draw to `generated/payment-platform`.
Wrote the inventory of every file to `payment-platform.inventory.json`.
```

With `--facts payment-platform.facts.json`, a line says
`` Wrote the facts the analyzers read to `payment-platform.facts.json`. ``, and with
`--flows payment-platform.flows.json`, a last line says
`` Wrote the flows the tracer followed to `payment-platform.flows.json`. ``

Discovering again prints
`` error: `payment-platform.lcl.xml` exists, and discovery never overwrites a file. Remove it, give another with `--out`, or replace a generated layer with `--regenerate`. ``
to the standard error and ends with the status 2.
[Discover a repository](../guide/repository/discover-a-repository.md) reads the document
it writes.

### `explore`

Runs a repository's own tests inside the sandbox of the operating system, and marks `test-backed` each record of the generated layer whose test passed. It says what it would run and asks first, since the code is someone else's. With `--capture`, also captures the running application's pages with a headless Chromium in the same sandbox, as records of kind `capture`, class `observed`, each with a picture.

| | |
|---|---|
| **Syntax** | `lonely-chart explore <folder> --out <layer> [--revision <hash>] [--dry-run \| --yes] [--capture [--browser <program>] [--page <path>]...]` |
| **Arguments** | `<folder>`: the folder of the repository, or a folder inside one, whose `package.json` has `scripts.test` written `node --test`, followed only by paths of its own files. `--out`: the generated layer whose claims are rewritten, `generated/<repository>.lcl.xml` or `.lcl`, in its own spelling, read at the commit the folder is at. `--revision`: the full hash of the commit the files are at, by default read from `.git/HEAD` without running `git`. `--dry-run`: say what would run and run nothing. `--yes`: run without the question, for a script or continuous integration; it cannot be given with `--dry-run`. `--capture`: after the tests, start the application with `scripts.start`, which must be `node <file>` of the repository's own, beside the browser, and capture its pages. `--browser`: the program of the headless shell of Chrome for Testing, 120 or newer; by default the file `LONELY_CHART_BROWSER` names, else the newest that Puppeteer or Playwright installed in their caches. `--page`: a page to load, as a path from `/` with no query, `?`, `#` or `..`, once for each page; by default `/`. `--browser` and `--page` need `--capture` |
| **Output** | Without `--yes` or `--dry-run`, first what a run does, as the dry run says it but opened by `This runs the tests of <repository> at <short hash> in <sandbox> and rewrites the claims of <layer>.`, then the question `Run the code of <repository> at <short hash> in <sandbox>? [y/N] ` on the standard error; only `y` or `yes`, in any case, runs it, and any other answer, an empty line or the end of the input prints `Nothing was run, and <layer> is unchanged.` Then `Ran the tests of <repository> at <short hash> in <sandbox>, with no network and nothing outside a copy of the folder: <n> passed and <n> failed.`, then `Raised <n> records of evidence to test-backed, each by a test that passed. Rewrote <layer>.`, or that the layer is unchanged; a note for each record that stays `unverified`, naming its test and whether it failed, was skipped or did not run; a warning for each record that was `test-backed` and is `unverified` again; and the number of tests that no record cites, to the standard output. With `--capture`, after the line of the tests: `Captured <pages> of <repository> at <short hash> with <browser and version> in <sandbox>, reaching only the application: <n> elements seen sending <n> operations.`, then `Raised <n> records to test-backed. Wrote <n> records of kind capture, observed, and <pictures>.` (or `Found the same ... again.` when the layer is unchanged), a `note:` for each element left out and why, the number of requests that matched no operation and of requests to another address that the browser refused, and the advice to look at each picture before sharing the story. With `--dry-run`, opened by `Would run the tests of ...` and `Nothing was run.`, the folder a run would make, the command, the variables the code sees, and the profile of Seatbelt or the arguments of bubblewrap, then with `--capture` how the application and the browser start, what the sandbox lets them reach, the pages and where the pictures would go. A refusal to the standard error |
| **Exit status** | `0` when the tests ran and the layer says what they did, whatever they did, or after `--dry-run`; `1` when the answer to the question was not yes, or the probe of the sandbox reached what it must not, or the tests gave no result or ran past five minutes, and nothing is written; `2` when the standard input is not a terminal and neither `--yes` nor `--dry-run` is given, `--dry-run` and `--yes` are both given, `--out` is missing or is not a layer that discovery wrote, the layer was read at another commit, `package.json` runs its tests otherwise, Node.js or the sandbox is missing, or the sandbox cannot start; with `--capture`, also when no browser is found or it is not the headless shell, `scripts.start` is not `node <file>`, a `--page` is not a path, or the application or the browser does not start |
| **Files** | Copies the folder, without `.git` and links, at most 50,000 files, 1 GiB and 64 folders deep, into a new folder of the system's temporary folder, `lonely-chart-explore-<process>-<run>`, made new or not at all and removed after the run, so that two runs at once never share it. Runs `node --test` there under Seatbelt on macOS or bubblewrap on Linux: the code reads the system's folders, Node.js and the copy, writes only the copy, reaches no address but `localhost` (on Linux, the sandbox's own), and sees only `PATH`, `HOME`, `TMPDIR`, `LANG`, `TZ` and `NO_COLOR`. A probe checks the sandbox first. Writes the layer beside the old one, then renames it over it in one step, only when a claim changed. With `--capture`, makes a second copy and runs `node <file>` with `PORT` set to a free port of `localhost`, and the browser with the Chrome DevTools Protocol on a pipe, in the same sandbox, which on macOS lets them reach only that port and the service `org.chromium.Chromium.MachPortRendezvousServer`, and reads the browser's folder (on Linux bound at `/opt/lonely-chart/browser`). Writes the picture of each page that a record names, named by its path as an identifier (`checkout.png` for `/checkout`, `root.png` for `/`), into `generated/captures/` of the story's folder, the parent of `generated/`, and removes the pictures of that folder no record names |
| **Since** | 2026-12-12, [decision record 36](../architecture/decisions/0036-a-repositorys-code-runs-only-inside-the-sandbox-of-the-operating-system.md); `--capture`, `--browser` and `--page` since 2026-12-13, [decision record 48](../architecture/decisions/0048-explore-captures-the-running-application-with-a-headless-chromium-in-the-sandbox.md); the question and `--yes` since 2026-12-14 |

The sample repository, with the layer that `discover --out generated/payment-platform.lcl.xml`
wrote at the same commit. In a terminal, the command says what it runs, the profile of the
sandbox left out here, and asks:

```bash
lonely-chart explore examples/repositories/payment-platform --revision 076d833c88aebe2da6ed245dddd7b36daf2badcd --out generated/payment-platform.lcl.xml
```

```text
This runs the tests of `payment-platform` at 076d833 in Seatbelt and rewrites the claims of `generated/payment-platform.lcl.xml`.
The folder is copied without `.git` into `/private/var/folders/…/T/lonely-chart-explore-41144-0`, removed after the run, and this runs there:
  /usr/bin/sandbox-exec -p <the profile below> /opt/homebrew/Cellar/node/26.13.1_3/bin/node --test …
The code sees only these variables: PATH=…, HOME=…, TMPDIR=…, LANG=C.UTF-8, TZ=UTC, NO_COLOR=1.
What the sandbox lets it reach:
  (version 1)
  (deny default)
  …
Run the code of `payment-platform` at 076d833 in Seatbelt? [y/N] yes
Ran the tests of `payment-platform` at 076d833 in Seatbelt, with no network and nothing outside a copy of the folder: 19 passed and 0 failed.
Raised 13 records of evidence to `test-backed`, each by a test that passed. Rewrote `generated/payment-platform.lcl.xml`.
6 tests that ran are cited by no record of the layer, and change nothing.
```

Answered with an empty line or `n`, it prints `` Nothing was run, and `generated/payment-platform.lcl.xml` is unchanged. ``
and ends with the status 1. Run from a script, with no terminal to ask in and without
`--yes`, it runs nothing and prints
`` error: `explore` runs the code of `payment-platform`, and asks you first, but the standard input is not a terminal. Read what would run with `--dry-run`, then give `--yes` to run it without the question. ``
to the standard error, with the status 2.

Given another commit than the layer's, it prints
`` error: The layer was read at `076d833`, and the folder is at `2222222`: a test that passes at one commit says nothing of the other. Regenerate the layer with `discover --regenerate` first. ``
to the standard error and ends with the status 2.
With `--capture` and `--yes` on the same commit:

```text
Ran the tests of `payment-platform` at 076d833 in Seatbelt, with no network and nothing outside a copy of the folder: 19 passed and 0 failed.
6 tests that ran are cited by no record of the layer, and change nothing.
Captured `GET /` of `payment-platform` at 076d833 with HeadlessChrome/157.0.8103.50 in Seatbelt, reaching only the application: 1 element seen sending 3 operations.
Raised 13 records to `test-backed`. Wrote 1 record of kind `capture`, `observed`, and `generated/captures/root.png`. Rewrote `generated/payment-platform.lcl.xml`.
Look at each picture before you share the story: no scan reads what a picture shows, and a page can show a secret.
```

[Explore a repository](../guide/repository/explore-a-repository.md) shows the dry run, the
record a capture writes, and what the sandbox refuses.

## Agents

### `mcp`

Serves the tools of lonely-chart to an agent over the Model Context Protocol, on the standard input and output, with every path kept inside one folder.

| | |
|---|---|
| **Syntax** | `lonely-chart mcp --root <folder>` |
| **Arguments** | `--root`: the folder of the project. Every path a tool takes is resolved inside it, links followed, and one that leads out is refused |
| **Output** | One answer of JSON-RPC 2.0 a line to the standard output, for each request read from the standard input. To the standard error, when it starts, `lonely-chart mcp: serving the tools over <root> on the standard input and output. Every path stays inside it.` The methods, the ten tools `sweep`, `discover`, `flows`, `facts`, `validate`, `propose`, `build`, `guide`, `storyboard` and `draft`, their arguments and their answers are in [the tools for agents](agent-tools.md) |
| **Exit status** | `0` when the standard input ends or the client stops reading; `1` when the standard input cannot be read; `2` when the root cannot be read or is not a folder |
| **Files** | Reads under the root what its tools read. `discover` writes the generated layer and its inventory, by running `lonely-chart discover` from the root; `build` writes a plan and an offline file beside a document, by running `lonely-chart build --html`; `propose` writes `proposals/<document>-<12 hexadecimal digits>.json`; `draft` writes a new document, `<name>.lcl.xml` or `<name>.lcl`, and never writes over a file. No tool changes a document that exists, and none runs the repository's code. Every string of an answer is scanned for secrets first |
| **Since** | 2026-12-13, [design 29](../architecture/designs/29-presentations-of-the-flows.md), Decision 7, and [decision record 49](../architecture/decisions/0049-an-agent-proposes-a-change-as-a-file-that-only-a-person-applies.md); `guide`, `storyboard` and `draft` since 2026-12-24 ([decision record 50](../architecture/decisions/0050-an-agent-starts-a-story-as-a-new-file-and-changes-one-only-by-a-proposal.md), proposed) |

A client starts it and sends one message a line:

```bash
lonely-chart mcp --root .
```

```text
{"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {"protocolVersion": "2025-11-25", "capabilities": {}, "clientInfo": {"name": "example", "version": "1"}}}
```

It answers on one line, shown here in parts: `"protocolVersion": "2025-11-25"`,
`"capabilities": {"tools": {"listChanged": false}}`, and `"serverInfo": {"name":
"lonely-chart", "title": "lonely-chart", "version": "0.0.0"}`, with its instructions for the
agent.

### `apply`

Accepts a proposal that an agent wrote with the tool `propose`: shows what it changes, and writes its document. **Accept** in the studio does the same through [`serve`](#serve), by the same checks.

| | |
|---|---|
| **Syntax** | `lonely-chart apply <proposal> [--dry-run]` |
| **Arguments** | `<proposal>`: a proposal, `proposals/<name>.json`, in the folder `proposals` of the folder that holds its document ([the form of a proposal](agent-tools.md#the-form-of-a-proposal)). `--dry-run`: show the proposal and write nothing |
| **Output** | `The proposal says: <summary>`, then the difference in the unified form of `diff -u`, with every control character but the new line and the tab written as its escape, such as `\u{1b}`, to the standard output. Then, with `--dry-run`, `Nothing was written: run lonely-chart apply <proposal> without --dry-run to write <document>.`; without it, `Applied the proposal to <document>. <counts>`, the counts of the document's diagnostics after the change, as `validate` gives them. A refusal to the standard error |
| **Exit status** | `0` when the proposal is shown or written; `1` when its document changed since it was written, its operations no longer apply, they give another document than its `result` with this version of lonely-chart, or its summary or an operation holds text that looks like a secret, by the scan of discovery, and nothing is written or shown; `2` when the proposal cannot be read, has more than 16 MiB, is not a proposal of version 1, is not in a folder `proposals`, or names a document that cannot be read or that leads out of the folder |
| **Files** | Reads the proposal and its document. Writes the document beside itself and renames it over the old one in one step. Leaves the proposal where it is: delete it when you are done |
| **Since** | 2026-12-13, [decision record 49](../architecture/decisions/0049-an-agent-proposes-a-change-as-a-file-that-only-a-person-applies.md) |

The proposal written in [Work with an agent](../guide/repository/work-with-an-agent.md):

```bash
lonely-chart apply proposals/document-6c9b98a08948.json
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

Applied the proposal to `document.lcl`. Checked 1 file: no problems.
```

Run again, it prints
`` error: `document.lcl` changed since the proposal was written, so its operations may no longer mean what they meant. Nothing was written. Ask the agent for a new proposal over the document as it is now. ``
to the standard error and ends with the status 1.

## Playing

### `serve`

Plays the documents of a folder in the browser, from a server on this computer, compiling
each document when its page is asked for, and serves the studio it carries.

| | |
|---|---|
| **Syntax** | `lonely-chart serve [--port <port>] <path>` |
| **Arguments** | `<path>`: a document, `.lcl.xml` or `.lcl`, or a folder, searched as `validate` searches it, again for each request. A folder with no document yet is served too, so that the studio's home page starts one in it. A bundle is answered with the advice to unpack it, and the status 2 |
| **Options** | `--port <port>`: the port on `127.0.0.1`, 4747 when not given; `0` lets the system choose a free one |
| **Output** | `Serving <path> at http://127.0.0.1:<port>/<secret>/`, then a line that gives the address of the studio's home page, `/<secret>/studio/`, and how to stop, to the standard output. A path that cannot be served or a port that cannot be used, to the standard error |
| **Exit status** | `2` when the path does not exist, or is a file that is not a document, or the port cannot be used. Otherwise the server runs until Control-C stops it |
| **Files** | Reads the documents when a page is asked for, as `validate` does. Writes into the folder only for a page of the server, the studio or the source of the player: the files of a bundle the studio imports through `/<secret>/api/bundles/`, into a folder it makes new; a document saved through `/<secret>/api/documents/<path>`: an existing one by a new file and a rename, a new one by a new file and a hard link, which the system refuses when a file is at the name; and a document a proposal changes when the studio accepts it through `/<secret>/api/proposals/<path>`, by a new file and a rename. Reads `proposals/` of the served folder for the studio |
| **Since** | 2026-12-11, [design 1, contract 4](../architecture/designs/01-the-lonely-chart-language.md), for the player; the studio since 2026-12-12 ([design 10](../architecture/designs/10-the-studio.md), decision 8) |

`<secret>` is 32 hexadecimal digits, 128 random bits from the operating system, made at each
start. The addresses under it:

| Address | Answer |
|---|---|
| `/<secret>/` | The list of the documents: a link **Open the studio** to the home page, then each document by its title and its path, or by its path and its number of errors, with a link **Open in the studio** |
| `/<secret>/play/<path>` | The player with the plan of the document at `<path>`, its path from the folder with `/` and percent-encoding, compiled now: the page of [the offline file](player.md#the-offline-file), with the pictures its hooks show in `lc-images`, each without its metadata, whose source reads and saves the document through `/<secret>/api/documents/<path>` ([Edit a presentation](../guide/player/edit-a-presentation.md)). With an error, `422` and the same page with no plan, titled by the path, its source open on the errors |
| `/<secret>/studio/` | The page of [the studio](studio.md), which reads the document named by `?path=<path>`, or shows its [home page](studio.md#the-home-page) without it; its files are under the same address, such as `/<secret>/studio/lcl_wasm.wasm`. `/<secret>/studio` answers `308` to it, keeping the query |
| `/<secret>/api/bundles/?name=<name>` | With `POST`, the header `X-Lonely-Chart: 1`, an `Origin` of the server, `Content-Type: application/zip` and the bytes of a bundle of at most 8 MiB: the bundle checked whole as `unpack` checks it, then written into a new folder of the served folder, `<name>` or `<name>-2` to `<name>-100`, answering `201` with the report `{"folder", "path", "files", "title", "errors", "warnings", "writtenBy"}`. A refused bundle, or the bundle of a library, answers `422` with `{"refusals"}` and writes nothing; a request without the header or from another origin `403`; `409` when `serve` serves one file; `413` past 8 MiB. The home page's **Open a bundle** ([the studio](studio.md#open-a-bundle)) |
| `/<secret>/api/documents/` | With `GET`, the list of the home page: `{"folder", "creates", "total", "documents"}`, `creates` true when the path is a folder, `total` the number of documents, and `documents` at most 500 of them, the most recently changed first, each `{"path", "title", "errors", "readable", "modified"}`: the title of one that compiles or `null`, its number of errors, false when it cannot be read, and the time its file changed in milliseconds since 1970. A document is compiled again only when its size or its time of change differs from the last list |
| `/<secret>/api/documents/<path>` | With `GET`, `{"path", "text", "digest", "version", "files", "texts"}` of the document, or `304` when `If-None-Match` names its version. With `PUT` and `{"text"}`, the document saved, answering `{"path", "digest"}`, or a new document of the folder made, answering `201`. The studio's way to read and save ([design 10](../architecture/designs/10-the-studio.md), contract 3) |
| `/<secret>/api/proposals/<path>` | With `GET`, the proposals an agent wrote for the document at `<path>` into `proposals/` of the served folder: `{"document", "proposals"}`, the most recently written first, each `{"name", "summary", "operations", "state", "diff", "message", "modified"}`. `state` is `ready`, with the difference in `diff`; `changed`, when the document is no longer the one the proposal was written against; `applied`, when the document is already what it gives; or `refused`, when its operations do not apply or its name is not the one its content gives, with the reason in `message`. With `POST`, an `Origin` of the server, `Content-Type: application/json` and `{"name"}`: the proposal accepted by the rule of [`apply`](#apply), answering `{"document", "digest", "message"}`; `409` when the document changed since, `422` when the proposal cannot be applied, names another document or was renamed, `404` for a proposal the folder does not hold or reaches by a link. **Accept** in the studio ([Work with an agent](../guide/repository/work-with-an-agent.md#in-the-studio)) |
| `/<secret>` | `308`, to `/<secret>/` |
| Anything else | `404` |

A request whose `Host` is not `127.0.0.1:<port>` or `localhost:<port>` gets `421`, and a
method other than `GET` or `HEAD` gets `405`, except `PUT` on the documents and `POST` on `/<secret>/api/bundles/`
and on `/<secret>/api/proposals/<path>`.

A request of the documents is answered only with these, each refusal with its status and a
sentence that says why:

| Condition | Otherwise |
|---|---|
| The header `X-Lonely-Chart: 1`, which a page of another site cannot send without a preflight, and this server answers no preflight | `403` |
| For `PUT`, an `Origin` of `http://127.0.0.1:<port>` or `http://localhost:<port>` | `403` |
| For `PUT`, `Content-Type: application/json` and a body of `{"text": "..."}` alone | `403` for another type, `400` for another body |
| A path that is a document of the folder, or a new `.lcl` name inside it in folders that exist, none hidden and none a link | `404` |
| A body of at most 8 MiB, the limit of a document | `413`, without reading the rest |
| To save, `If-Match` with the digest the file has now; to make a new document, `If-None-Match: *` and no file at the path, then or when the file is written | `412`; a stale digest answers `{"message", "digest"}` with the digest the file has |

The proposals take the header and the `Origin` the documents take. A list and an acceptance
over a copy of the OSI story on 2026-12-14, with the difference cut here; the same acceptance
sent again answers `409` with the sentence `apply` gives, and the list then says `applied`:

```text
GET  {"document":"document.lcl.xml","proposals":[{"diff":"--- a/document.lcl.xml\n+++ b/document.lcl.xml\n@@ -22,7 +22,7…","message":null,"modified":1797242685420,"name":"document-7bfd0b32d06d.json","operations":1,"state":"ready","summary":"Say that the transport layer carries data from one end to the other."}]}
POST {"digest":"3aca-cc4c2aa38196799d","document":"document.lcl.xml","message":"Applied the proposal to `document.lcl.xml`. Checked 1 file: no problems."}
```

`files` lists the files of the document's folder that it may name, such as `diagrams/payment.mmd`,
by their paths from that folder, sorted, so the studio's compiler reports a missing file
(`LCL-R004`) as the command line does. Folders whose name starts with a dot are skipped,
links are not followed, and the list stops at 10,000 files. A read of the OSI Model, alone in
its folder, on 2026-12-12, with its text cut here:

```text
{"digest":"31f0-b7b364132e5cc420","files":["document.lcl"],"path":"osi/document.lcl","text":"lcl: 1.0\ndocument:\n  id: osi-model\n  title: The OSI model, a…","texts":{},"version":"31f0-b7b364132e5cc420"}
```

`texts` holds the texts of the files the document reads, by path: the Mermaid file of each
view of kind `mermaid` ([Draw a view from a Mermaid file](../guide/language/draw-a-view-from-a-mermaid-file.md)).
`serve` finds them by compiling the document in its folder and keeping each text the
compiler reads, as `validate` reads it: at most 1 MiB, UTF-8 with no NUL character, no link
on its path. A file the compiler refuses is left out, and the studio's compiler then reports
the view with `LCL-R042`, where `validate` gives `LCL-R033`. `version` is the digest when
`texts` is empty, and otherwise the digest, `+`, and the digest of the texts, so a change of a
Mermaid file alone is a new version, while a save still names the digest of the document's
own bytes. A read of fixture 82, whose view reads `diagrams/order.mmd`, with the texts cut:

```text
{"digest":"5f8-1ec5b6879b44f4ad","files":["diagrams/order.mmd","document.lcl"],"path":"document.lcl","text":"lcl: 1.0\ndocument: {id: an-order, title:…","texts":{"diagrams/order.mmd":"---\ntitle: An order\n---\nflowch…"},"version":"5f8-1ec5b6879b44f4ad+11a-f534540d568294ed"}
```

The digest is the length of the text and its 64-bit FNV-1a hash in hexadecimal, such as
`43-13f8d794fd4f608f`. It tells a change of the file apart; the secret and the checks above
protect the folder, not the digest. A path is looked up among the documents of the
folder and never joined to it. Every reply carries a content security policy with
`frame-ancestors 'none'`, the studio's files the policy of [the studio](studio.md#the-policy-of-the-page), `Cache-Control: no-store`, `Referrer-Policy: no-referrer` and
`X-Content-Type-Options: nosniff`. Run from the root of the repository:

```bash
lonely-chart serve examples
```

```text
Serving `examples` at http://127.0.0.1:4747/<secret>/
Open http://127.0.0.1:4747/<secret>/studio/ to start a story or edit one in the studio, or the first address to play the documents. Both work for this session only. Press Control-C to stop.
```

The two lines are all `serve` writes to its output. When nothing reads that output any more,
as with `lonely-chart serve examples | head -1` once the first line is read, the server goes
on serving.

A port in use gives
``The server cannot listen on 127.0.0.1:4747: Address already in use (os error 48). Choose another port with `--port`.``
and the status 2.

## Not built

A bundle of a library, `.lclib`, is not built: `build --package` packs a presentation.
`serve` hosts the player and the studio, whose editing is not built yet, and does not open a
bundle.

The command line does not draw pictures. To export a scene, open it in the player (`serve`,
or the file from `build --html`) and choose **Export frame**
([Export a frame](../guide/player/export-a-frame.md)).

## History

| Date | What changed |
|---|---|
| 2026-12-24 | `mcp` serves ten tools: `guide`, `storyboard` and `draft` take an agent from a subject to a new story ([Write a story with an agent](../guide/language/write-a-story-with-an-agent.md)). |
| 2026-12-14 | `apply` refuses a proposal that holds a secret, with the status 1. |
| 2026-12-14 | `explore` says what it runs and asks first; `--yes` runs without the question. |
| 2026-12-14 | `serve` lists the proposals of a document and accepts one for the studio at `/<secret>/api/proposals/<path>`. |
| 2026-12-14 | `build examples` writes the plans of the three golden presentations, with the refund journey. |
| 2026-12-13 | `mcp` serves seven tools to an agent over the Model Context Protocol, inside one root, and `apply` accepts the proposal an agent wrote ([decision record 49](../architecture/decisions/0049-an-agent-proposes-a-change-as-a-file-that-only-a-person-applies.md)). |
| 2026-12-13 | `explore --capture`, `--browser` and `--page` capture the running application's pages as `observed` records with a picture; `build --html` and `serve` carry the pictures. |
| 2026-12-15 | `discover` writes the views the recipes draw, and their Mermaid files in `generated/<repository>/`, with `Wrote <n> files of Mermaid the views draw to <folder>.` |
| 2026-12-13 | `discover --flows` writes the flows the tracer follows. |
| 2026-12-13 | `discover` reads the manifests and the documents in Markdown, and `--facts` writes the facts its analyzers read. |
| 2026-12-13 | `build --html` and the player's page of `serve` carry the pictures of hooks, without their metadata. |
| 2026-12-13 | The example of `validate` points into fixture 80 in XML, `document.lcl.xml`, as the fixtures are now written. |
| 2026-12-12 | Correction: `explore` names the folder of a run by a count of the runs of its process; the clock, which counts microseconds on macOS, gave two runs started together one folder ([the note](../verification/2026-12-12-the-tests-that-failed-at-random.md)). |
| 2026-12-12 | `convert` writes a document in the other spelling; `validate`, `fmt` and `build` read documents in XML, `.lcl.xml`, and in YAML, `.lcl`; `unpack` writes a document of XML as `document.lcl.xml` ([decision record 39](../architecture/decisions/0039-xml-is-the-primary-syntax-of-lcl-and-its-xsd-the-normative-contract.md)). |
| 2026-12-12 | `build --html` writes an editable offline file, with the text of its document and the compiler, and `--play-only` one without them; `serve` answers a document with errors with the player and its source ([design 28](../architecture/designs/28-edit-a-presentation.md)). |
| 2026-12-12 | `serve` imports a bundle for the studio's home page at `/<secret>/api/bundles/`, into a new folder ([the note](../verification/2026-12-12-a-bundle-opened-in-the-studio.md)). |
| 2026-12-12 | `serve` serves a folder with no document yet, which it refused, so that the studio's home page starts the first story in it ([the note](../verification/2026-12-12-add-a-box-and-a-scene.md)). |
| 2026-12-12 | `serve` prints the address of the studio's home page, lists the documents for it at `/<secret>/api/documents/`, links its list to it, and makes a new document only where no file appeared meanwhile ([the note](../verification/2026-12-12-the-home-page.md)). |
| 2026-12-12 | `explore` runs a repository's tests inside the sandbox of the operating system and marks `test-backed` the records whose test passed ([decision record 36](../architecture/decisions/0036-a-repositorys-code-runs-only-inside-the-sandbox-of-the-operating-system.md)). |
| 2026-12-12 | `discover` writes XML, to `<repository>.lcl.xml` by default; a bundle keeps its document and libraries under the names of their spelling, and `unpack` writes them so ([decision record 43](../architecture/decisions/0043-every-file-of-lcl-is-written-in-xml-and-checked-by-a-generated-xsd.md)). |
| 2026-12-12 | `discover --regenerate` replaces a generated layer, keeping its identifiers and what the author's documents name ([decision record 34](../architecture/decisions/0034-an-authors-document-reads-a-generated-layer-and-overrides-it-by-id.md)). |
| 2026-12-12 | Generated layers: `validate` checks a document composed with its layers, `build` writes no plan for a layer and packs the layers with the document, `unpack` writes them back, and `discover` makes the folder of `--out` ([decision record 34](../architecture/decisions/0034-an-authors-document-reads-a-generated-layer-and-overrides-it-by-id.md)). |
| 2026-12-12 | `discover`, which reads a repository of TypeScript into a document whose claims cite their evidence ([decision record 33](../architecture/decisions/0033-discovery-reads-typescript-with-tree-sitter-in-a-crate-of-its-own.md)). |
| 2026-12-12 | The help of `serve` says that it writes a document of the folder when the studio saves one, where it said that it writes nothing |
| 2026-12-12 | The read of a document gives `texts`, the texts of the files it reads such as a Mermaid file, and `version`, which changes with them; `If-None-Match` names the version ([the note](../verification/2026-12-12-mermaid-views-in-the-studio.md)). |
| 2026-12-12 | `serve` serves the studio it carries at `/<secret>/studio/`, links each document of its list to it, and the read of a document lists the files of its folder ([the note](../verification/2026-12-12-the-shell-of-the-studio.md)). |
| 2026-12-12 | The command line draws no picture: a scene exports from **Export frame** in the player ([decision record 28](../architecture/decisions/0028-a-frame-exports-from-the-renderers-svg-and-the-pdf-is-written-by-hand.md)). |
| 2026-12-12 | `serve` reads and saves a document through `/<secret>/api/documents/<path>`, for the studio, with a refusal for each unsafe request ([the note](../verification/2026-12-12-the-write-of-serve.md)). |
| 2026-12-12 | Libraries of the author's own: `build --package` packs them with a story and writes the bundle of a library, `unpack` writes a library into a story's folder, `build` refuses a library's bundle, and `validate` checks a library's file as a library ([decision record 31](../architecture/decisions/0031-a-library-of-the-authors-own-lives-in-the-storys-folder.md)). |
| 2026-12-12 | Bundles: `build --package` writes `<name>.lcpkg`, `validate` and `build` take a bundle, and `unpack` writes its files into a new folder ([decision record 27](../architecture/decisions/0027-a-bundle-is-a-strict-zip-checked-whole-before-use.md)). |
| 2026-12-12 | `build examples` writes the plans of the two golden presentations. |
| 2026-12-11 | The example of `validate` on a folder counts fixture 44, the title of a scene. |
| 2026-12-11 | The compiler's "stage" is called "pass", as decided with the owner's delegation, so that "stage" names only the stage of a timeline ([the brief](../project/briefs/2026-12-11-the-owner-delegates-the-pending-decisions.md)). |
| 2026-12-11 | The example of `validate` shows the warning of fixture 40, a pan with no camera. |
| 2026-12-11 | Corrected: `build` and `fmt` checked a file, then wrote to it, so a link put in its place between the two, or a hard link, was written through. Now they write a file beside it and rename it over it. |
| 2026-12-11 | A long source line is shown as a window around the mark, and a document reports at most 100 diagnostics; the report of a hostile file had taken time that grew with the square of its diagnostics. |
| 2026-12-11 | Correction: `serve` goes on serving when its output is closed; it used to stop, which made two of its tests fail at random in continuous integration. |
| 2026-12-11 | The example of `validate` on a folder checks 13 files, with the fixture of an import. |
| 2026-12-11 | `serve` is built, for the player ([the note](../verification/2026-12-11-serve.md)). |
| 2026-12-11 | `build --html` writes the offline file of each document ([decision record 11](../architecture/decisions/0011-the-command-line-carries-the-player-as-a-generated-page.md), proposed; [the note](../verification/2026-12-11-the-offline-file-plays-without-a-network.md)). |
| 2026-12-11 | `build` is built: it writes the plan of each document as JSON ([decision record 10](../architecture/decisions/0010-the-compiled-plan-is-versioned-json-generated-from-the-rust-types.md)). |
| 2026-12-11 | Corrected: a symbolic link or a special file under a folder was read, and `fmt` wrote through a link; a file larger than the limit was read whole. Now they are skipped, refused or refused by size ([the threat model](../architecture/threat-model.md)). |
| 2026-12-11 | `fmt` is built ([design 4](../architecture/designs/04-the-canonical-form.md)). |
| 2026-12-11 | First written, with `validate`. |
