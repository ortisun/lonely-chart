---
title: "Move a story to another machine"
type: guide
area: language
date: 2026-12-12
summary: "Pack a document and the files its views name into a bundle with `build --package`, check it on another machine with `validate`, unpack it with `unpack`, and read what a refused bundle reports."
---

# Move a story to another machine

A story is a document and the files its views draw from, such as a Mermaid source. To give
it to someone, or to open it on another computer, you pack it into one file, a bundle, and
the other side checks that nothing is missing and nothing was changed before it uses a
byte. This page shows how to write a bundle with `lonely-chart build --package`, check it
with `validate`, write its files into a folder with `unpack`, and correct what the command
line reports when a bundle is refused.

## What it does

A bundle, `<name>.lcpkg`, is a ZIP archive of one strict form. Its first file,
`manifest.yaml`, lists every other file with its size and its SHA-256, a checksum that
changes when one byte changes, and the version and checksum of each library the document
imports, and names the document. Then come the document, under the name of its spelling,
`document.lcl.xml` for XML or `document.lcl` for YAML, and the files its views name with
`source`, and nothing else: the bundle is made from what the document names, never from what
lies in its folder ([decision record 43](../../architecture/decisions/0043-every-file-of-lcl-is-written-in-xml-and-checked-by-a-generated-xsd.md)). A bundle written before, which holds a document of XML
under `document.lcl`, is still read, and `unpack` writes that document as
`document.lcl.xml`.

```mermaid
flowchart LR
    folder["payment-flow/<br/>document.lcl<br/>diagrams/payment.mmd"] -- "build --package" --> bundle["document.lcpkg<br/>manifest.yaml<br/>document.lcl<br/>diagrams/payment.mmd"]
    bundle -- "copied" --> check{"validate,<br/>build or unpack:<br/>checked whole"}
    check -- "refused" --> codes["LCL-R020 to LCL-R032,<br/>nothing written"]
    check -- "sound" --> use["a plan, an offline file,<br/>or a new folder"]
```

The arrows are commands, and the boxes are files. On the other machine, the bundle is read
whole into memory and checked before its document is compiled or a file is written: the
form of the archive, every name, size and content, the manifest against the files, the
files against the document, and each library against the one the compiler holds.

## Pack a story

1.  Build the document with `--package`:

    ```bash
    lonely-chart build --package payment-flow/document.lcl
    ```

    The plan and the bundle are written beside the document:

    ```text
    Wrote `payment-flow/document.plan.json`.
    Wrote `payment-flow/document.lcpkg`.
    Checked 1 file: no problems. Built 1 plan and 1 bundle.
    ```

2.  Give the `.lcpkg` file to the other machine, by any means: it is a single file.

A document with an error gets no plan and no bundle. Building the same document and files
again writes the same bytes, so two bundles can be compared.

## Check it and unpack it on the other machine

1.  Check the bundle. Nothing is written:

    ```bash
    lonely-chart validate payment-flow.lcpkg
    ```

    ```text
    Checked 1 file: no problems.
    ```

2.  Write its files into a new folder. The command makes the folder:

    ```bash
    lonely-chart unpack payment-flow.lcpkg payment-flow
    ```

    ```text
    Checked 1 bundle: no problems. Unpacked 2 files into `payment-flow`.
    ```

    The folder holds `document.lcl` and `diagrams/payment.mmd`, the same bytes as on the
    first machine. The manifest is not written: `build --package` writes it again from the
    files.

3.  Use the folder as any other: `lonely-chart validate payment-flow` prints
    `Checked 1 file: no problems.`

On the other machine, the studio's home page does the same as `unpack`, into a new folder
of the folder `serve` serves, for a bundle of at most 8 MiB: press **Open a bundle…**, and
read what came in
([Start a story from the home page](../studio/start-a-story-from-the-home-page.md#open-a-bundle-someone-sent-you)).

To play the story without unpacking it, build the bundle itself. Its plan and its offline
file are written beside it:

```bash
lonely-chart build --html payment-flow.lcpkg
```

```text
Wrote `payment-flow.plan.json`.
Wrote `payment-flow.html`.
Checked 1 file: no problems. Built 1 plan.
```

## A worked example

The story of [fixture 11](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/valid/11-mermaid-view),
a payment that moves through a Mermaid flowchart, was copied into `payment-flow/` and run
on 2026-12-12 with the commands above. Its bundle has 1,085 bytes, and its manifest reads:

```yaml
# The manifest of a bundle of lonely-chart (design 21): every other file of the archive,
# with its size and SHA-256, and the libraries it was written with.
bundle: 1
kind: presentation
document: document.lcl
written-by: lonely-chart 0.0.0
files:
  - {path: diagrams/payment.mmd, size: 118, sha256: e5b29f21e9ecdd436d1aee2563f77f8bdc0b8dca1a06a9a0a6aff35f42477be5}
  - {path: document.lcl, size: 778, sha256: 440568c1320aac29f88c635fb7e18ff4ce40ad2d7b970d084a6e85a7990a6aec}
imports: []
```

Unpacking it a second time into the same folder writes nothing and ends with the status 2:

```text
`payment-flow` exists. Give the name of a new folder: `unpack` writes into nothing that exists.
```

## When it goes wrong

A refused bundle prints each refusal with the entry it is about, ends with the status 1,
and is not used: `validate` compiles nothing, `build` writes no plan, `unpack` writes
nothing. [The reference of diagnostics](../../reference/diagnostics.md#resolution-lcl-r)
explains every code.

| What happened | What is printed | What to do |
|---|---|---|
| A file was changed after the bundle was written | `` error[LCL-R026]: The SHA-256 of `diagrams/payment.mmd` is not the one the manifest gives: the file changed after the bundle was written. `` | Ask for the bundle again, or write it again from the document |
| The bundle holds a file its document does not name | `` error[LCL-R029]: The bundle holds `notes.mmd`, which the document does not name. A bundle holds only the files its document uses. `` | Write the bundle again with `build --package`, which packs only what the document names |
| An entry's name could leave the folder | `` error[LCL-R021]: The entry `../outside.mmd` has a name a bundle refuses: its part `..` starts or ends with `.`. `` | Do not use this bundle; it was not written by `build --package` |
| An SVG holds a script | `` error[LCL-R028]: The SVG `logo.svg` is refused: it holds the element `script`. ... `` | Export the SVG as plain shapes, or use a PNG |
| A Mermaid file a view names is a symbolic link | `` error[LCL-R033]: The Mermaid file `diagrams/payment.mmd` cannot be read: `diagrams/payment.mmd` is a symbolic link, and the compiler follows no link. `` | Put the file itself in the folder, in place of the link |
| Another file a view names, such as an image, is a symbolic link | `` error[LCL-R032]: The file `screens/login.png` cannot be packed: `payment-flow/screens/login.png` is a symbolic link, ... `` | Put the file itself in the folder, in place of the link |
| The archive was made or changed by another program | `` error[LCL-R020]: The archive is not a bundle that this version reads: ... `` | Write it again with `build --package` |
| The compiler holds a newer version of a library | `` warning[LCL-R031]: The bundle was written with the library ... `` | Play the story and check it; the bundle is still used |

`fmt` and `serve` work on documents, `.lcl.xml` and `.lcl`, and answer a bundle with the status 2 and the
advice to unpack it first.

## Limits

*   **A bundle holds a presentation**: one document, its `.mmd`, `.drawio`, `.svg` and `.png` files,
    the libraries of your own it imports, at `libraries/<owner>/<name>/library.lcl.xml` or
    `library.lcl`, and the generated layers it reads, at `generated/<repository>.lcl.xml` or
    `.lcl`, each in the spelling the folder holds it in. A folder that holds one of them in
    both spellings is refused, `LCL-R023`, since a bundle would carry two texts of one file. A
    library has a bundle of its own, `library.lcpkg`, which `unpack` writes into a story's
    folder ([Make and share a library of your own](../libraries/make-and-share-a-library.md)).
*   **Names are ASCII letters, digits, `.`, `_` and `-`**, at most 8 levels deep and 240
    bytes. A file with another name must be renamed, with the `source` that names it,
    before it can be packed.
*   **An SVG holds only shapes and text**: no style, gradient, link, embedded image or
    script.
*   **A bundle is at most 64 MiB**, 1,024 files and 128 MiB once inflated, with a document
    of at most 8 MiB, a `.mmd` or `.svg` of at most 1 MiB and a `.png` of at most 16 MiB
    ([the reference of `LCL-R024`](../../reference/diagnostics.md#lcl-r024-a-bundle-passes-a-limit)).
*   **The checksums prove that nothing changed by accident, not who wrote the bundle.**
    Someone who changes a file can write a new manifest too. A signed bundle is not built.
*   **The studio and the browser do not open a bundle yet.** The reader needs no file
    system, so they can; the command line is the only host today.

## Related pages

*   [Commands](../../reference/commands.md): `build --package` and `unpack` in full.
*   [Diagnostics, Resolution](../../reference/diagnostics.md#resolution-lcl-r): the codes
    `LCL-R020` to `LCL-R032`.
*   [Share a story as one file](../player/share-a-story-as-one-file.md): the offline file,
    which a viewer opens with no lonely-chart installed.
*   [Design 21](../../architecture/designs/21-bundles.md) and
    [decision record 27](../../architecture/decisions/0027-a-bundle-is-a-strict-zip-checked-whole-before-use.md):
    why a bundle is made this way.

## History

| Date | What changed |
|---|---|
| 2026-12-12 | A bundle keeps its document, its libraries and its layers under the names of their spelling, and its manifest names the document ([decision record 43](../../architecture/decisions/0043-every-file-of-lcl-is-written-in-xml-and-checked-by-a-generated-xsd.md)). |
| 2026-12-12 | The studio's home page opens a bundle, as `unpack` does. |
| 2026-12-12 | A bundle holds the generated layers its document reads. |
| 2026-12-12 | A story's bundle carries the libraries of your own it imports, and a library has a bundle of its own. |
| 2026-12-12 | A Mermaid file that is a link is refused by the compiler, `LCL-R033`, before the bundle is written ([design 23](../../architecture/designs/23-mermaid-views.md)). |
| 2026-12-12 | First written, with `build --package`, bundles read by `validate` and `build`, and `unpack` ([design 21](../../architecture/designs/21-bundles.md)). |
