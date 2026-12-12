---
title: "0039: XML is the primary syntax of LCL, and its XSD is the normative contract of a document"
type: decision
area: architecture
number: 39
status: accepted
date: 2026-12-12
---

# 0039: XML is the primary syntax of LCL, and its XSD is the normative contract of a document

Status: accepted on 2026-12-12. Decided by the owner: "LCL may have two languages, but I want
it implemented in XML with XSD", then "Yes, XML is the primary one, because it will have the
XSD, which is the validator of the objects, the content, the transitions, etc." This record
changes the syntax part of [decision record 3](0003-lcl-is-a-strict-subset-of-yaml.md): the
subset of YAML stays, as the second spelling, and the rest of record 3 holds for it.

**Context.** LCL was written in one spelling, the strict subset of YAML of
[design 3](../designs/03-the-lcl-subset-of-yaml-and-the-language-fixtures.md), read by the
project's own lossless parser. Its schema lives as data in the compiler
(`crates/lcl/src/schema/definition.rs`) and drives the check of a document, the completion of
the studio and the description of a part. Nothing outside the compiler could validate a
document: an editor, a pipeline of another team or a reviewer had to run `lonely-chart
validate`. XML has a standard and widely implemented language of schemas, XSD 1.0, that every
major editor reads to validate and complete a file as it is typed, and that `xmllint`
(libxml2, MIT license) checks in continuous integration.

**Problem.** Which spelling is the primary one, written by the studio and the command line and
shown first in the documentation; where the normative description of a document lives; and how
two spellings stay one language, so that every pass after the parse, every diagnostic and
every plan is shared.

**Decision.** XML is the primary spelling of LCL and YAML is also accepted. A document of XML
is named `<name>.lcl.xml`, a document of YAML `<name>.lcl`; on disk the extension decides the
spelling, and a text with no name is XML when its first character is `<`. Both are read into
the same syntax tree, so the schema, the resolution, the semantic and didactic passes, the
lowering, the plan and the diagnostics are the same. The namespace of LCL 1.0 is
`https://github.com/ortisun/lonely-chart/lcl/1.0` and carries the version; the data of a
plugin is in the namespace `https://github.com/ortisun/lonely-chart/lcl/plugin/<name>`. The
XSD of LCL 1.0 is the normative contract of a document of XML for everything XSD 1.0 can say.
It is generated from the schema of the compiler, which stays the one source, and committed as
`packages/contracts/lcl-1.0.xsd` beside the JSON Schemas of
[decision record 10](0010-the-compiled-plan-is-versioned-json-generated-from-the-rust-types.md);
a test fails when the two differ. Where the XSD can express a rule, the compiler accepts
exactly what the XSD accepts, and a disagreement is a fault of the compiler. What XSD 1.0
cannot express (a reference across a document or an import, an expression, a layout, the
rules of a story) is checked by the compiler only, and [the reference of the XML
spelling](../../reference/xml.md#what-the-xsd-does-not-check) lists it. The reader of XML is the
project's own, as the parser of YAML is: it refuses document types, entities other than the
five of XML, and processing instructions, keeps the limits of size, depth and count of
diagnostics of design 3, gives every diagnostic a place, and keeps comments for the formatter
and the transactions. The formatter, the transactions and the studio write a document back in
its own spelling. New documents, the templates of the studio and the golden presentations are
written in XML. `lonely-chart convert --to xml|yaml` writes a document in the other spelling
and refuses when the plan or the diagnostics would change.

This is not a breaking change: every document of YAML keeps its meaning and its plan, and the
language stays at version 1.0, since XML is a second spelling of the same language and not a
new one. The product's version is computed from the commits, by
[decision record 8](0008-conventional-commits-semantic-versions-and-gitflow.md).

**Alternatives.**

*   *YAML only, with a JSON Schema of documents.* A JSON Schema validates a YAML file in some
    editors, but cannot say that an identifier is used once or that a component names only
    the states it declares, which `xs:unique`, `xs:key` and `xs:keyref` say, and it is not
    what the owner asked for.
*   *XML as the only spelling.* Every existing document, fixture and library would have to be
    rewritten at once, and YAML stays shorter to type by hand. Two spellings of one tree cost
    a reader and a writer, which [the conversion test](../../reference/xml.md#the-checks)
    keeps honest.
*   *The XSD as the source, read by the compiler.* It would need a reader of XSD in the
    compiler and in the browser, and the schema of the compiler also drives the completion,
    the description of a part and the order of keys, which an XSD does not carry. Generating
    the XSD from the schema keeps one source with one direction.
*   *A crate such as `quick-xml` (MIT).* It reads XML fast and safely, but gives no tokens that
    cover every byte, no span of a value after its entities are replaced, and its own limits
    and errors; the compiler would wrap it to give its diagnostics. The reader of XML that LCL
    needs is small, as its subset is small, and adds no dependency to the build for the
    browser, so no fixture needs a dependency under
    [decision record 7](0007-a-dependency-enters-when-a-golden-presentation-needs-it.md).
*   *The extension `.lclx` or `.xml`.* `.lclx` is recognized by no editor without
    configuration; `.xml` alone does not tell a document of LCL from any file of XML.
    `.lcl.xml` is both.

**Consequences.**

*   An editor with the Red Hat XML extension or IntelliJ validates and completes a document
    as it is typed, from its `xsi:schemaLocation`
    ([Write a document in XML](../../guide/language/write-a-document-in-xml.md)).
*   Every change of the schema writes the XSD again; the test `xml` of the crate `lcl` and
    `make xml` fail until it is committed.
*   The libraries of `libraries/components/`, the asset manifests, the gallery of diagrams and
    the generated layers of [decision record 34](0034-an-authors-document-reads-a-generated-layer-and-overrides-it-by-id.md)
    stay in YAML for now: they are read by the compiler in either spelling, and their move is
    on [the roadmap](../../project/roadmap.md).
*   A bundle of [decision record 27](0027-a-bundle-is-a-strict-zip-checked-whole-before-use.md)
    keeps its document at `document.lcl`, in either spelling, told apart by its first
    character.
*   The diagnostics `LCL-P018` to `LCL-P026` are the reader's of XML, and `LCL-V018` and
    `LCL-V019` check the states of a component in both spellings, as the keys of the XSD do.
