---
title: "The inventory"
type: reference
area: reference
date: 2026-12-13
summary: "Every key of the inventory that lonely-chart discover writes beside a document: each file of the repository, its kind, the analyzer that read it or the reason none did, and the coverage."
---

# The inventory

`lonely-chart discover` sweeps every file of a repository before it reads one, and writes
what it found to `<repository>.inventory.json`, beside the document. This page gives every
key of that file, every kind a file can have and every reason a file was not read. The form
is version 1, and its JSON Schema is `packages/contracts/discovery.schema.json`, generated
from the Rust types of `crates/lcl-discover/src/sweep.rs`
([design 29, Contract 1](../architecture/designs/29-presentations-of-the-flows.md#contract-1-the-inventory)).

## An example

The sample repository of lonely-chart, swept from the index of Git:

```bash
lonely-chart discover examples/repositories/payment-platform --revision 076d833c88aebe2da6ed245dddd7b36daf2badcd
```

```json
{
  "version": 1,
  "repository": "payment-platform",
  "revision": "076d833c88aebe2da6ed245dddd7b36daf2badcd",
  "scope": null,
  "source": "index",
  "files": [
    { "path": "README.md", "kind": "document", "read": "markdown" },
    { "path": "openapi.json", "kind": "interface", "read": "openapi" },
    { "path": "package.json", "kind": "manifest", "read": "manifests" },
    { "path": "src/config.ts", "kind": "source", "language": "typescript", "lines": 19, "read": "typescript" }
  ],
  "unread_by_folder": [],
  "coverage": {
    "files": { "read": 14, "total": 15 },
    "source_lines": { "read": 620, "total": 620 },
    "kinds": [ { "kind": "source", "files": { "read": 8, "total": 8 } } ],
    "languages": [ { "language": "typescript", "files": { "read": 11, "total": 11 }, "lines": { "read": 620, "total": 620 } } ]
  }
}
```

The lists are shortened here; the file lists all 15 files and every kind. `tsconfig.json`,
of the kind `configuration`, is the one file no analyzer reads.

## The keys

| Key | Type | What it holds |
|---|---|---|
| `version` | number | The version of the form, `1` |
| `repository` | string | The identifier of the repository, as the document names it |
| `revision` | string | The full hash of the commit the files are at |
| `scope` | string or null | The folder `--scope` limits the sweep to |
| `source` | `index` or `disk` | `index`: the files `.git/index` tracks. `disk`: every file under the folder, for a folder in no working tree of Git, a folder of a working tree that Git ignores, whose index tracks no file under it, or a working tree whose index discovery does not read (an index of SHA-256, a sparse index) |
| `files` | array of [files](#a-file) | Each file listed, by path |
| `unread_by_folder` | array of [folders](#a-folder) | Files not listed one by one: those of one folder, not read for one reason |
| `coverage` | [coverage](#the-coverage) | How much an analyzer read |

### A file

| Key | Type | What it holds |
|---|---|---|
| `path` | string | The path from the repository's folder, with `/` |
| `kind` | string | One of [the kinds](#kinds) |
| `language` | string, absent | The language of a file of source or tests, from the ending of its name, such as `typescript`, `python` or `go`; `typescript-declarations` for `.d.ts` |
| `lines` | number, absent | The lines of a file of source or tests whose text was read |
| `read` | string or null | The analyzer that read it: `typescript`, `openapi`, `manifests` or `markdown` ([the analyzers](facts.md#the-analyzers)) |
| `reason` | string, absent | Why no analyzer read it: one of [the reasons](#reasons) |
| `modified` | `true`, absent | The content on disk differs from the content the index of Git holds, so its lines are cited as they are on disk and may not hold at the revision |

### A folder

| Key | Type | What it holds |
|---|---|---|
| `folder` | string | The folder, from the repository's folder; `.` for the files at the top, the first folder of a path otherwise, and the whole path of a folder of tools |
| `files` | number | The files it holds that were not listed |
| `reason` | string | `budget`, `outside-scope` or `ignored` |

### The coverage

| Key | Type | What it holds |
|---|---|---|
| `files` | `{read, total}` | The files: `total` counts those listed and those counted by folder |
| `source_lines` | `{read, total}` | The lines of the files of source and tests listed |
| `kinds` | array of `{kind, files}` | By kind, in the order of the table of kinds |
| `languages` | array of `{language, files, lines}` | By language, in alphabetical order |

## Kinds

The sweep gives each file one kind from its path and its first 8,000 bytes, in this order:
the first rule that holds wins.

| Kind | A file is of this kind when |
|---|---|
| `pointer` | It starts with `version https://git-lfs.github.com/spec/`: a pointer of Git LFS |
| `binary` | Its first bytes hold a NUL byte and it does not start with the mark of UTF-16 |
| `generated` | It is a lockfile (`package-lock.json`, `pnpm-lock.yaml`, `Cargo.lock`, `go.sum`, any `.lock`), a `.min.js` or `.min.css`, or its first 8,000 bytes have lines of more than 1,000 characters on average |
| `manifest` | It is `package.json`, `Cargo.toml`, `pyproject.toml`, `setup.py`, `setup.cfg`, `requirements.txt`, `go.mod`, `pom.xml`, `build.gradle`, `Gemfile`, `composer.json`, `mix.exs`, `pubspec.yaml`, `deno.json`, `pnpm-workspace.yaml` or a `.csproj` |
| `interface` | It is `openapi`, `swagger` or `asyncapi` in JSON or YAML, or a `.graphql`, `.gql`, `.proto` or `.wsdl` |
| `infrastructure` | A `Dockerfile`, a file of Compose, a `.tf` or `.tfvars`, a `Procfile`, a `Makefile`, a `justfile`, a workflow of `.github/workflows/`, `.gitlab-ci.yml`, the settings of Vercel, Netlify or Fly, or YAML or JSON in a folder named `k8s`, `kubernetes`, `helm`, `charts`, `manifests`, `deploy` or `terraform` |
| `migration` | It is in a folder named `migrations`, `migration` or `migrate`, or is SQL in a folder named `db`, `schema` or `database` |
| `source` | Its name ends with the ending of a language (`.ts`, `.js`, `.py`, `.go`, `.rs`, `.java`, and about forty more), and it is not a file of tests |
| `test` | As `source`, in a folder named `test`, `tests` or `__tests__`, or with `.test.` or `.spec.` in its name |
| `document` | Markdown, reStructuredText, AsciiDoc, Org, plain text, or a `LICENSE`, `NOTICE`, `AUTHORS`, `README` or `CHANGELOG` with no ending |
| `asset` | A picture, a font, a sound, a video or a PDF |
| `configuration` | JSON, YAML, TOML, INI, XML, an `.env` file, a document of LCL, or any other file whose name starts with `.` |
| `unknown` | None of the others |

## Reasons

| Reason | Why no analyzer read the file |
|---|---|
| `no-analyzer` | No analyzer reads its kind or its language |
| `binary` | It is not text |
| `pointer` | It is a pointer of Git LFS; its content is not in the repository |
| `generated` | A tool wrote it |
| `vendored` | `.gitattributes` at the repository's folder marks it `linguist-vendored` or `linguist-generated` |
| `too-large` | It is larger than 1 MiB |
| `budget` | A budget was spent before it: 100,000 files listed, 64 MiB read, or 32 folders deep, counted by folder and not listed; or 50,000,000 nodes of syntax trees read by the analyzers, listed |
| `outside-scope` | It is outside the folder `--scope` names. Counted by folder, not listed |
| `ignored` | It is in a folder of tools that a sweep from the disk does not enter: `.git`, `node_modules`, `dist`, `build`, `coverage`, `out`, `target`, `__pycache__`, `.venv`. Counted by folder, not listed |
| `link` | It is a symbolic link, never followed |
| `submodule` | It is a submodule: another repository |
| `path` | Its path cannot be written plainly, as [the evidence of a story](../guide/language/cite-evidence.md) asks, or looks like a secret |
| `unreadable` | It cannot be read, its text is not UTF-8, or the parser gave no tree |

A file of the index the working tree no longer holds is `unreadable`. The path of a file is
listed whatever its content holds; nothing of its content is.

## How it is checked

`cargo test -p lcl-discover --test schema` fails when `discovery.schema.json` differs from
the types; `LCL_WRITE_SCHEMA=1` writes it again. `cargo test -p lcl-discover --test
discover` checks, on the sample and on small repositories, that every file is listed or
counted, that the files of a revision add up, and each reason.

## History

| Date | What changed |
|---|---|
| 2026-12-13 | `manifests` and `markdown` read the manifests and the documents, and the budget of nodes of the analyzers marks a file `budget` ([the facts](facts.md)). |
| 2026-12-13 | First written, with the sweep of design 29. |
