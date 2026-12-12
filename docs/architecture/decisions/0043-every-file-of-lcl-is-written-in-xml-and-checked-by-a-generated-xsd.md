---
title: "0043: Every file of LCL is written in XML and checked by a generated XSD"
type: decision
area: architecture
number: 43
status: accepted
date: 2026-12-12
---

# 0043: Every file of LCL is written in XML and checked by a generated XSD

Status: accepted on 2026-12-12. Asked by the owner: make XML the primary syntax for the parts
of LCL that were still YAML only, each with a generated XSD, a test against drift and a check
by `xmllint`, YAML still read. The choices below were made by the agent that built them, under
[the owner's delegation](../../project/briefs/2026-12-11-the-owner-delegates-the-pending-decisions.md).
This record changes the consequences of
[decision record 39](0039-xml-is-the-primary-syntax-of-lcl-and-its-xsd-the-normative-contract.md)
that kept the libraries, the gallery, the generated layers and the bundles in YAML; the rest
of record 39 holds.

**Context.** Record 39 made XML the primary spelling of a document and committed
`packages/contracts/lcl-1.0.xsd`, generated from the schema of the compiler. It left several
files in YAML: the official component libraries of `libraries/components/` and an author's own
library of [decision record 31](0031-a-library-of-the-authors-own-lives-in-the-storys-folder.md),
the references of `libraries/diagrams/`, the generated layers of
[decision record 34](0034-an-authors-document-reads-a-generated-layer-and-overrides-it-by-id.md)
and what `lonely-chart discover` writes, the bundle of
[decision record 27](0027-a-bundle-is-a-strict-zip-checked-whole-before-use.md), which kept
its document at `document.lcl` whatever its spelling, and the manifests of the asset sets of
`libraries/assets/`, which are not documents of LCL.

**Problem.** Which XSD checks each kind of file; how a file names its spelling; what the
compiler does when a folder holds a file in both spellings; what a bundle calls its document;
what the generators write; and whether the change of text of an official library changes its
version, since a bundle locks the SHA-256 of the library it was written with.

**Decision.** A library, a reference of the gallery, a generated layer and the output of
discovery are documents of LCL, so they are written in XML and checked by the one XSD of LCL,
`lcl-1.0.xsd`, with its root `<lcl>`; the rules that only a library or a layer has (the keys
it may hold, its `version`, its id) stay in the compiler, `LCL-R044` and `LCL-R049`, as for
YAML. A kind of file that is not a document of LCL gets an XSD of its own, generated from its
own definition in Rust, in its own namespace and with its own version, so that a validator
never takes one kind for another: the asset manifests are the first such kind. The extension
names the spelling: `library.lcl.xml` or `library.lcl`, `generated/<repository>.lcl.xml` or
`.lcl`, `document.lcl.xml` or `document.lcl`. A folder that holds a library or a layer in both
spellings is refused, `LCL-R044` or `LCL-R049`, and never read in one of them, because the two
texts may differ and the compiler would choose without a word which one plays. A bundle stores
its document and each library under the name of its spelling, and its manifest names the
document; a bundle written before this record, with a document of XML under `document.lcl`,
is still read, and `unpack` writes that document as `document.lcl.xml`. A folder that holds a
library or a layer in both spellings is refused when packed, `LCL-R023`. `discover` writes XML
to `<repository>.lcl.xml`, and YAML when `--out` ends in `.lcl`; `discover --regenerate`
writes a layer in the spelling of its name, so a layer of YAML from an earlier discovery stays
YAML until the author converts it. The official libraries change text and not components, so
each goes from 0.1.0 to 0.1.1: a bundle written with 0.1.0 warns `LCL-R031` instead of failing
`LCL-R030`, and an import of `0.1.0` is still satisfied.

**Alternatives.**

*   *One XSD for every kind, with more roots.* A manifest would validate as a document of LCL
    and a document as a manifest, and the two would share a version they do not share. A
    library is a document, so it needs no XSD of its own.
*   *An XSD of its own for a library or a layer.* It would repeat the parts of a document
    that a library holds and drift from them; the compiler's rules for a library are few and
    have their diagnostics already.
*   *Prefer XML when a folder holds both spellings.* It is silent, and the file the author
    edited last may be the YAML one. A refusal costs one removal and is never wrong.
*   *Keep `document.lcl` in every bundle.* A file unpacked from it gets the wrong extension
    for its content, and the editor that opens it validates the wrong spelling.
*   *Keep the official libraries at 0.1.0.* A bundle written before the move would fail with
    `LCL-R030`, since the same version has another text. A patch version says the truth: the
    text changed, the components did not.
*   *Convert every fixture.* The fixtures test the language, which both spellings read into
    one tree; the conformance test of `crates/lcl/tests/xml.rs` converts every valid fixture
    and compares the plans, and three fixtures where the spelling matters, comments, units and
    a Mermaid view, carry a committed twin in XML that `make xml` validates.

**Consequences.**

*   `make xml` and continuous integration validate every `.lcl.xml` of the repository,
    libraries, gallery, layers and twins included, against `lcl-1.0.xsd`.
*   An author who keeps a library or a layer in YAML keeps working; one who converts it with
    `lonely-chart convert --to xml` removes the YAML file afterwards, or the next compile
    refuses the folder.
*   Not built by this record, and on [the roadmap](../../project/roadmap.md): the asset
    manifests in XML with their own generated XSD, the inspector of the studio showing a value
    in the document's own spelling, and the rest of the fixtures in XML.
