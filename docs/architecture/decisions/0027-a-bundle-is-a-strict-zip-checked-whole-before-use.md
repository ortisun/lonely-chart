---
title: "0027: A bundle is a strict ZIP, checked whole before it is used"
type: decision
area: architecture
number: 27
status: accepted
date: 2026-12-12
---

# 0027: A bundle is a strict ZIP, checked whole before it is used

Status: accepted on 2026-12-12 by an agent, under the owner's delegation of the pending
decisions ([the brief](../../project/briefs/2026-12-11-the-owner-delegates-the-pending-decisions.md))
and the owner's instruction to build the whole roadmap and decide with experts
([the brief](../../project/briefs/2026-12-12-the-owner-asks-to-build-everything.md)). Two
independent reviews informed it: one by an expert in package and archive formats, one by an
expert in the security of archive readers. They agreed on the container, the reader, the
manifest and the refusals; where they differed, this record says which was taken. The owner
may reverse it.

**Context.** Milestone 3 of [the roadmap](../../project/roadmap.md#milestone-3-diagrams-come-in-packages-go-out)
asks that "a story exports to a bundle and imports on another machine with nothing
missing", and that "hostile bundles are refused: a path that leaves the archive, an
oversized expansion, a wrong checksum, a script inside an SVG". Design 1 names the format
`.lcpkg` in contract 5, with "sources, assets, native diagram sources, lockfile, checksums,
attribution", the option `--package` of `build` in contract 4, and verification 5: "a bundle
with a traversing path, an oversized entry or a wrong checksum is refused before anything is
written". A story today is a folder with one `document.lcl` and the files its views name
with `source`; libraries and asset sets are compiled into the compiler
([decision record 12](0012-an-import-resolves-to-an-official-library-compiled-into-the-compiler.md)).

**Problem.** Authors will store bundles and send them to people who open them with later
versions, so the container, the name and form of the manifest, the checksum, the grammar
of names and the identity of a library are kept once written. A bundle also comes from
people the product does not control
([the architecture, rule 5](../architecture.md#the-rules)): archive readers have been led
to write outside their folder, to inflate a few kilobytes into gigabytes, to follow a link
inside the archive, and to show two programs two different contents of one file.

**Decision.**

*   **The container is ZIP, in one strict form, read by a reader of this project.** The
    reader accepts only what the writer gives: entries back to back from the first byte,
    the central directory right after them, the end record as the last 22 bytes; stored or
    deflate; names in UTF-8; a local header equal to its entry of the directory; the
    declared sizes and CRC-32 checked while each entry is inflated. It refuses by name
    encryption, data descriptors, extra fields, comments, other disks, ZIP64, and any entry
    marked as a link, a folder or a special file. Inflating is `miniz_oxide`, under MIT,
    Zlib or Apache-2.0, and checksums are `sha2`, under MIT or Apache-2.0, both pure Rust.
*   **The manifest is `manifest.yaml`, the first entry, in the LCL subset of YAML,** read
    by the compiler's own parser, as design 1 asks of every manifest. It holds `bundle: 1`,
    the version of the format, which a reader refuses when higher; `kind: presentation`;
    `document: document.lcl`; `written-by`; every other file with its `size` and `sha256`;
    and each import with the `version` the document asks for, the version `resolved` by
    the compiler that wrote it, and the SHA-256 of that library's text. No other key is
    allowed.
*   **A file is identified by the SHA-256 of its content, and an official library by the
    SHA-256 of its text.** The same version with another text refuses the bundle
    (`LCL-R030`); another version is a warning (`LCL-R031`), and the compiler checks the
    import as usual.
*   **A bundle holds the manifest, the document and the files its views name, and nothing
    else.** The writer packs what the document names, never what lies in its folder, and
    the reader refuses a file the document does not name (`LCL-R029`). The compiled plan is
    not included: it would be a second truth to check, and adding it later breaks nothing,
    while removing it would.
*   **A path is an allowlist**: parts of ASCII letters, digits, `.`, `_` and `-`, none
    starting or ending with `.`, joined by `/`, at most 8 levels, 100 bytes a part and 240
    bytes in all, and no name Windows keeps for a device. Two names equal without case, or
    a file where a folder is, collide. Starting strict is safe: a rule relaxed later breaks
    no bundle, a rule tightened later would.
*   **An SVG is refused, not cleaned**, when it holds anything but the elements and
    attributes of shapes and text, as the asset sets are checked
    ([the asset sets](../../reference/assets.md)). A `.png` is known by its signature and
    refused past 40 million pixels. The kinds of file are `.mmd`, `.svg` and `.png`.
*   **A bundle is checked whole, in memory, before anything is used**, with limits checked
    from the declared sizes before a byte is inflated: 64 MiB for an archive, 1,024
    entries, 128 MiB inflated, and no entry over 64 KiB that grows more than 100 times.
    `unpack` then writes only into a folder it makes, creating each file new.
*   **Refusals are diagnostics with codes, `LCL-R020` to `LCL-R032`,** given by the crate
    `crates/lcl-package`, which reads and writes no file, so that the command line, and
    later the studio and the browser, give the same answers. They name an entry of the
    archive, not a line. The command line ends with the status 1 on them, as on any error
    of a document.

**Alternatives.**

| Alternative | Why it was not taken |
|---|---|
| Tar with gzip or zstd | No index: listing or checking a file means inflating everything before it. Several dialects of headers, and hard links and devices to refuse. The `tar` crate brings `libc`, `filetime` and `xattr`, and zstd C code |
| The `zip` crate | Permissive by design: it reads most of what the strict form refuses, so every rule would be a check written around it. Its default features bring C code for zstd, bzip2 and lzma, and AES |
| JSON for the manifest | A second grammar of manifest, against design 1, contract 5. The LCL subset is read by the parser the compiler already has, and diffs as text |
| Cleaning an SVG instead of refusing it | Cleaning changes the bytes and the checksum without telling the author, and cleaners of SVG have been bypassed many times. The project already refuses rather than drops ([the architecture, rule 6](../architecture.md#the-rules)) |
| Packing every file of the document's folder | A walk of a folder packs what its author never meant to share, such as a file of secrets |
| Status 2 for a refused bundle | The reviewer of security proposed it, as for an input that cannot be read. A refusal is a diagnostic with a code, printed as a document's errors are, so `validate` keeps one rule: the status 1 for an error. The status 2 stays for a bundle file that cannot be read at all |
| A signature | Checksums in the manifest catch a file damaged or changed by hand, not someone who rewrites the manifest too. Signing needs keys and a way to trust them, which no golden presentation needs yet (decision record 7) |

**Consequences.**

*   The crate `crates/lcl-package` exists, with the reader, the writer and the checks.
    `build --package` writes a bundle, `validate` and `build` take one, and the new command
    `unpack` writes its files into a new folder. `fmt` and `serve` answer a bundle with the
    advice to unpack it.
*   The row "Bundles and libraries" of [the threat model](../threat-model.md) is built for
    presentations, and a symbolic link inside a project no longer reaches a bundle
    (`LCL-R032`). The threat of a bundle rewritten with its manifest stays open until
    bundles are signed.
*   A bundle of a library, `.lclib`, is not built. Making an import resolve to a library
    from a file amends decision record 12 and needs its own record: where a library is
    found, the namespace `lonely-chart/` kept for official libraries, and which candidate
    wins.
*   The Mermaid adapter of milestone 3 checks the content of a `.mmd`: the bundle checks
    only its size and that it is UTF-8 without NUL.
*   The details, the steps and what was measured are in [design 21](../designs/21-bundles.md)
    and [the note](../../verification/2026-12-12-bundles.md).
