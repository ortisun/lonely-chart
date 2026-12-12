---
title: "Design 21: Bundles"
type: design
area: architecture
number: 21
status: built
date: 2026-12-12
summary: "A story moves to another machine as a strict ZIP with a manifest of checksums, checked whole in memory before it is used, with every refusal a code LCL-R020 to LCL-R032."
---

# Design 21: Bundles

*   **Status:** Drafted and built on 2026-12-12, in Build steps 1 to 5. Build step 5, the
    bundle of a library, was built the same day under [decision record 31](../decisions/0031-a-library-of-the-authors-own-lives-in-the-storys-folder.md).
*   **What works:** `lonely-chart build --package` writes `<name>.lcpkg`; `validate` and
    `build` take a bundle and check it whole before compiling its document; `unpack`
    writes its files into a new folder. A story's bundle carries the libraries of the
    author's own it imports, a library has a bundle of its own, and `unpack` writes it into
    a story's folder. The hostile bundles of verification 2 are refused, each with its code.
*   **Owner's request:** milestone 3 of [the roadmap](../../project/roadmap.md#milestone-3-diagrams-come-in-packages-go-out):
    "A story exports to a bundle and imports on another machine with nothing missing. A
    library exports and imports the same way. Hostile bundles are refused: a path that
    leaves the archive, an oversized expansion, a wrong checksum, a script inside an SVG."
    It builds [design 1](01-the-lonely-chart-language.md), contract 5, build step 11 and
    verification 5. The decisions below were taken with two independent expert reviews,
    under [the owner's instruction](../../project/briefs/2026-12-12-the-owner-asks-to-build-everything.md).
*   **The page for a user:** [Move a story to another machine](../../guide/language/move-a-story-to-another-machine.md).

## 1. Goals

*   **Goal 1.** A story and every file it names travel as one file, and the other machine
    finds nothing missing: the same document, the same sources, byte for byte.
*   **Goal 2.** A hostile bundle is refused before it is used: nothing is compiled from it,
    no file is written from it, and no limit of the machine is reached while checking it.
*   **Goal 3.** The checks are the same in every host: the crate reads no file, so the
    command line today and the studio and the browser later give the same answers.
*   **Goal 4.** The same document and files give the same bundle, byte for byte.

Out of scope: proving who wrote a bundle (signatures), a registry of bundles, a bundle of a
library, and the content of a Mermaid source, which the Mermaid adapter checks.

## 2. Decisions

*   **Decision 1. ZIP, strict, read by our own reader**
    ([decision record 27](../decisions/0027-a-bundle-is-a-strict-zip-checked-whole-before-use.md)).
    ZIP has a central directory, so the names and the sizes of every entry are known, and
    refused, before a byte is inflated; any system can open it to look inside. The reader,
    about 500 lines of `crates/lcl-package/src/zip.rs` with its tests, accepts only the form its writer
    gives. Inflating and deflating are `miniz_oxide`; the CRC-32 is computed through a table
    built when the crate is compiled.
*   **Decision 2. What the reader refuses in the archive** (`LCL-R020`, `LCL-R022`):
    data before the first entry, after the end record, or between the last entry and the
    central directory; a comment; a second end record; more than one disk; ZIP64; entries
    that overlap or leave a gap; a local header that disagrees with the directory; an
    extra field, including the one that carries a second name; a flag other than "names in
    UTF-8", so encryption, strong encryption and data descriptors; a method other than
    stored (0) and deflate (8); a stored entry whose two sizes differ; a deflate stream that
    inflates to more or less than its declared size or leaves bytes after its end; a wrong
    CRC-32; and an entry marked by Unix as a link, a folder or a special file, by MS-DOS as a
    folder, or made by another host.
*   **Decision 3. The manifest** is `manifest.yaml`, the first entry, in the LCL subset of
    YAML, written by the writer in one fixed form and read by `lcl::parse`. Its keys are
    `bundle`, `kind`, `document`, `written-by`, `files` and `imports`, all required, and no
    other.
*   **Decision 4. Names** (`LCL-R021`, `LCL-R023`): an allowlist of ASCII letters, digits,
    `.`, `_` and `-` in each part, no part starting or ending with `.`, parts joined by
    `/`, at most 8 levels, 100 bytes a part and 240 in all, and no name Windows keeps for a
    device (`con`, `prn`, `aux`, `nul`, `com1` to `com9`, `lpt1` to `lpt9`, with any
    extension). Two names equal without case, or a file whose name is a folder of another,
    collide. The writer applies the same rule to the `source` of each view.
*   **Decision 5. Kinds and content** (`LCL-R027`, `LCL-R028`): `manifest.yaml`,
    `document.lcl`, `.mmd`, `.svg` and `.png`. A `.mmd` and the manifest are UTF-8 with no
    NUL. A `.png` starts with the signature of PNG and a header chunk of at most 40 million
    pixels. An `.svg` holds only the elements `svg`, `g`, `path`, `rect`, `circle`,
    `ellipse`, `line`, `polyline`, `polygon`, `text`, `tspan`, `title` and `desc`, and only
    attributes of geometry, paint and type, read by a scanner that refuses what it does not
    understand: no document type, entity, CDATA, processing instruction other than the XML
    declaration, entity reference other than the five of XML, namespace prefix, `url(` or
    `javascript:` in a value, and an encoding of UTF-8.
*   **Decision 6. Limits** (`LCL-R024`), checked from the declared sizes, before inflating,
    and again by counting while inflating:

    | What | Limit |
    |---|---|
    | The archive | 64 MiB, checked from the size of the file before it is read |
    | Entries | 1,024 |
    | All files inflated | 128 MiB |
    | `document.lcl` | 8 MiB, the limit of a document |
    | `manifest.yaml`, a `.mmd`, an `.svg` | 1 MiB |
    | A `.png` | 16 MiB and 40 million pixels |
    | Growth of an entry over 64 KiB | 100 times |

    The limits are strict on purpose: raising one later breaks no bundle.
*   **Decision 7. Agreement** (`LCL-R025`, `LCL-R026`, `LCL-R029`): every file is listed
    once with its true size and SHA-256, every listed file is there, the manifest is the
    first entry, every file but the document is named by a `source` of the document, and the
    libraries the document imports are the ones the manifest locks. A `source` the bundle
    does not hold is `LCL-R004`, from the compiler, which takes the bundle as its package.
*   **Decision 8. Libraries** (`LCL-R030`, `LCL-R031`): the same version with another
    SHA-256 of its text is an error; another version is a warning, and the import is checked
    by the compiler as usual (`LCL-R006`).
*   **Decision 9. Writing** packs the files the document names, read by the command line
    without passing through a link: every part of each path, from the document's folder
    down, is looked at with `symlink_metadata`, must be a folder or, last, a regular file,
    and no part may be a link (`LCL-R032`). The writer then applies every check of the
    reader and reads its own archive back before giving it. The bundle replaces its file as
    plans do: written beside it and renamed over it.
*   **Decision 10. Unpacking** writes only into a folder it makes with `create_dir`, which
    fails if anything holds the name, and creates each file with `create_new`, so no link
    can be waiting. The manifest is not written. When a file cannot be written, the folder
    is removed.
*   **Decision 11. Determinism.** Entries in the order manifest, then paths in byte order;
    every date 1980-01-01 00:00; mode `rw-r--r--`; made by Unix, 3.0; no extra field, data
    descriptor or comment; deflate at level 6, or stored when deflate does not make an entry
    smaller. Checksums cover content, not compressed bytes, so a bundle stays valid if the
    deflate of another version writes other bytes.

## 3. Contracts

*   **Contract 1. The crate `lcl-package`.** `write(document, files, written_by)` gives the
    bytes of a bundle or the refusals; `read(bytes)` gives a `Reading` with a `Bundle` when
    no refusal is an error, and every refusal and warning; `Bundle` is a
    `lcl::resolution::Package`; `sources(document)` gives the paths the views name;
    `content::refused_path` and `content::Kind` give the rules of names and kinds. It reads
    and writes no file.
*   **Contract 2. The format of version 1**: a ZIP of decision 2, whose first entry is the
    manifest of decision 3, holding the files of decisions 5 and 7.

    ```yaml
    bundle: 1
    kind: presentation
    document: document.lcl
    written-by: lonely-chart 0.0.0
    files:
      - {path: diagrams/payment.mmd, size: 118, sha256: e5b29f21e9ecdd436d1aee2563f77f8bdc0b8dca1a06a9a0a6aff35f42477be5}
      - {path: document.lcl, size: 778, sha256: 440568c1320aac29f88c635fb7e18ff4ce40ad2d7b970d084a6e85a7990a6aec}
    imports:
      - {library: lonely-chart/networking, version: 0.1.0, resolved: 0.1.0, sha256: <the SHA-256 of its text>}
    ```

*   **Contract 3. The codes.**

    | Code | Severity | What |
    |---|---|---|
    | `LCL-R020` | error | The archive is not of the strict form |
    | `LCL-R021` | error | A name a bundle refuses |
    | `LCL-R022` | error | An entry that is not a regular file |
    | `LCL-R023` | error | Two entries collide |
    | `LCL-R024` | error | A limit is passed |
    | `LCL-R025` | error | The manifest is missing or refused |
    | `LCL-R026` | error | The manifest and the files disagree |
    | `LCL-R027` | error | A file of a kind or content refused |
    | `LCL-R028` | error | An SVG that could run or load |
    | `LCL-R029` | error | A file the document does not name |
    | `LCL-R030` | error | Another text of a library at the same version |
    | `LCL-R031` | warning | Another version of a library |
    | `LCL-R032` | error | A file a document names cannot be packed |

    Each is explained in [the reference of diagnostics](../../reference/diagnostics.md#resolution-lcl-r).
*   **Contract 4. The commands**: `build [--html] [--package] <path>`, `validate <path>` and
    `build <path>` with a bundle as the path, and `unpack <bundle> <folder>`
    ([the reference of commands](../../reference/commands.md)).

## 4. Build steps

*   **Build step 1.** The strict reader and writer of ZIP, with their unit tests. Built.
*   **Build step 2.** The checks of names, kinds, content, limits, manifest and libraries,
    the codes, and the hostile bundles of `crates/lcl-package/tests/hostile.rs`. Built.
*   **Build step 3.** The command line: `build --package`, a bundle as the path of
    `validate` and `build`, and `unpack`, with the tests of `apps/cli/tests/cli.rs`. Built.
*   **Build step 4.** A table for the CRC-32 and deflate at level 6, after the measurement
    of a large bundle. Built.
*   **Build step 5.** A bundle of a library, `kind: library`, and an import that resolves
    to it. Built on 2026-12-12 under [decision record 31](../decisions/0031-a-library-of-the-authors-own-lives-in-the-storys-folder.md), which amends decision record 12: a library
    of the author's own lives in the story's folder at `libraries/<owner>/<name>/library.lcl`,
    a story's bundle carries it, and `unpack` writes a library's bundle into a story's
    folder, with fixtures 92 to 95 and the tests of `crates/lcl-package/tests/hostile.rs` and
    `apps/cli/tests/cli.rs`.

## 5. Verifications

*   **Verification 1.** Round trip: fixture 11 packed, copied, checked with `validate`,
    unpacked into a new folder with the same bytes, and built from the bundle itself. Run
    on 2026-12-12 by `build_package_writes_a_bundle_that_validates_and_unpacks_on_another_machine`.
*   **Verification 2.** Hostile bundles, design 1, verification 5: 15 tests in
    `crates/lcl-package/tests/hostile.rs` with more than 70 crafted archives, each refused
    with its code before anything is used. Run on 2026-12-12.
*   **Verification 3.** Determinism: two packs of one folder give the same bytes, in the
    tests of the crate and of the command line.
*   **Verification 4.** Cost, natively, on the golden presentations and on 200 sources of
    40 KiB ([the note](../../verification/2026-12-12-bundles.md)).

## 6. Open questions

*   **Question 1.** Where a library of the author's own is found, and how a bundle of a
    library is imported. Answered on 2026-12-12 by [decision record 31](../decisions/0031-a-library-of-the-authors-own-lives-in-the-storys-folder.md).
*   **Question 2.** Signatures, so that a bundle proves who wrote it. Answered when a story
    is shared through a registry (Phase 4).
*   **Question 3.** Other kinds of file, such as JPEG and WebP. Answered when a golden
    presentation needs one (decision record 7); allowing a kind later breaks no bundle.

## 7. What the build changed

*   **A processing instruction passed as the XML declaration.** The first scanner of SVG
    took `<?xml-stylesheet ...?>` for `<?xml ...?>`, so a style sheet would have passed. The
    unit test of the scanner caught it; the declaration is now `<?xml` followed by a space.
*   **The first measurement changed two constants.** Reading 8 MB of sources took 74 ms,
    most of it in a CRC-32 computed bit by bit, and writing took 748 ms at deflate level 9.
    With a table and level 6: 39 ms and 324 ms, for a bundle 1.7 percent larger
    ([the note](../../verification/2026-12-12-bundles.md)).
*   **The security review proposed the status 2** for a refused bundle; the status 1 was
    kept, so that `validate` has one rule for every error (decision record 27).
