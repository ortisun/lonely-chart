---
title: "The XML spelling and its XSD"
type: reference
area: reference
date: 2026-12-12
summary: "How a document of LCL is written in XML, the primary spelling: the file, the namespace, the mapping of every field, the XSD, what it does not check, the safe reader and the checks."
---

# The XML spelling and its XSD

LCL has two spellings of one language: XML, the primary one, and the subset of YAML of
[design 3](../architecture/designs/03-the-lcl-subset-of-yaml-and-the-language-fixtures.md),
also accepted. Both are read into the same syntax tree, so every pass after the parse, every
diagnostic and every plan is the same
([decision record 39](../architecture/decisions/0039-xml-is-the-primary-syntax-of-lcl-and-its-xsd-the-normative-contract.md)).
This page is complete for the XML spelling: the file, the mapping of every kind of field, the
XSD, what the XSD cannot say, the rules of the reader and the checks that keep the two
spellings one. [Write a document in XML](../guide/language/write-a-document-in-xml.md) shows
them on a worked example, with an editor that checks the document as it is typed.

## How to read this page

Each section gives a rule, its reason, and an example taken from
[the OSI Model](https://github.com/ortisun/lonely-chart/tree/develop/examples/golden/osi-model/document.lcl.xml),
the first golden presentation, which is written in XML. Where YAML is shown, it is the same
document as `lonely-chart convert --to yaml` writes it.

## The file

| | |
|---|---|
| **Name** | `<name>.lcl.xml`. A document of YAML is `<name>.lcl` |
| **Spelling** | On disk the extension decides: `.lcl.xml` is read as XML and `.lcl` as YAML. A text with no name, such as the text the studio or the browser module compiles, is XML when its first character, after a byte order mark and white space, is `<` |
| **Encoding** | UTF-8, with or without the declaration `<?xml version="1.0" encoding="UTF-8"?>`, which the writer always puts first |
| **Root** | `<lcl version="1.0">` in the namespace of LCL 1.0. `version` is the version of the language, as `lcl: 1.0` is in YAML. A root without it gives `LCL-S001`, and the formatter and the converter write it without one, so the error stays where the author left it |
| **Namespace** | `https://github.com/ortisun/lonely-chart/lcl/1.0`. The last part is the version of the language: a document of LCL 2.0 would have another namespace, so an editor never checks it against the wrong XSD |
| **Plugins** | The data of a plugin, under `<ext>`, is in `https://github.com/ortisun/lonely-chart/lcl/plugin/<name>` |
| **XSD** | `packages/contracts/lcl-1.0.xsd`, named by `xsi:schemaLocation`. A new document names `https://raw.githubusercontent.com/ortisun/lonely-chart/main/packages/contracts/lcl-1.0.xsd`; a document of the repository names the file by its relative path. The writer keeps the location a document already names. The address answers 404 until the repository is public and a release puts the XSD on `main`, so an editor finds the XSD of a new document only through a setting, such as `xml.fileAssociations` of the Red Hat extension ([the note](../verification/2026-12-12-editor-checks-from-the-xsd.md), [Write a document in XML](../guide/language/write-a-document-in-xml.md#have-an-editor-check-it-as-you-type)) |
| **Kinds** | A story's document, a library of components (`library.lcl.xml`, which holds only `<document>` and `<components>`), a reference of the diagram gallery (`document.lcl.xml`) and a generated layer (`generated/<repository>.lcl.xml`) are all documents of LCL, checked by this one XSD with the root `<lcl>`. What only a library or a layer may hold is checked by the compiler, `LCL-R044` and `LCL-R049`. A file that is not a document of LCL has an XSD of its own, in a namespace of its own ([decision record 43](../architecture/decisions/0043-every-file-of-lcl-is-written-in-xml-and-checked-by-a-generated-xsd.md)): the manifest of an asset set, `manifest.xml`, is checked by `asset-manifest-1.0.xsd` ([the manifest of an asset set](asset-manifest.md), [decision record 45](../architecture/decisions/0045-the-manifest-of-an-asset-set-is-xml-checked-by-an-xsd-of-its-own.md)) |
| **Both spellings** | A folder that holds a library or a generated layer as `.lcl.xml` and as `.lcl` is refused, `LCL-R044` or `LCL-R049`, and a bundle is not written from it, `LCL-R023`: the compiler never chooses one of two texts |
| **Limits** | Those of YAML: at most 8,388,608 bytes (`LCL-P012`), 64 levels of elements (`LCL-P011`), and 100 diagnostics (`LCL-P017`) |
| **Since** | 2026-12-12 |

```xml
<?xml version="1.0" encoding="UTF-8"?>
<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0"
     xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
     xsi:schemaLocation="https://github.com/ortisun/lonely-chart/lcl/1.0 ../../../packages/contracts/lcl-1.0.xsd"
     version="1.0">
  <document id="osi-model" title="The OSI model, and what TCP/IP implements" language="en"/>
```

## The mapping

Every field of [the schema](../architecture/designs/01-the-lonely-chart-language.md#3-contracts)
has one place in XML, so that a document has one canonical form and the XSD can say what each
element holds. One table in the compiler, `crates/lcl/src/xml/spelling.rs`, gives the place
of each field from the schema; the reader, the writer and the generator of the XSD all ask
it, so the three cannot spell a field in two ways.

| A field that is | Is written | YAML | XML |
|---|---|---|---|
| A part of the document | An element named by the field | `document: {id: osi-model, ...}` | `<document id="osi-model" .../>` |
| A short value: a text, an identifier, a number, a duration, a color, a boolean, a version | An attribute | `title: Application` | `title="Application"` |
| A sentence: `description`, `statement`, `note` | A child element holding the text | `description: How the data is encoded` | `<description>How the data is encoded</description>` |
| A list of parts | An element named by the field, holding one element an item, named by the item | `entities: [...]` | `<entities><entity .../>...</entities>` |
| A list of identifiers or of references | An attribute, the names separated by spaces | `covers: [name-the-layers]` | `covers="name-the-layers"` |
| The targets of an action | An attribute, the names separated by spaces | `reveal: [writer, reader]` | `<reveal target="writer reader"/>` |
| A point, a size, a region, a range, lines | An attribute, the numbers separated by commas | `at: [760, 490]` | `at="760, 490"` |
| The points of a line drawn by hand | An attribute, each point `x,y`, the points separated by spaces, as SVG writes the points of a polyline | `points: [[0, 0], [12, 4]]` | `points="0,0 12,4"` |
| The bends of a connector | An attribute, as the points of a line, one point or more | `via: [[1600, 180]]` | `via="1600,180"` |
| A view | An element named by its `kind`, inside `<views>`, which never writes `kind` again as an attribute, also when the kind is one the schema does not know and the compiler refuses. A kind that is no name, such as `mermaXd`, is written `<view kind="mermaXd">`, and read back as that kind | `- {id: stack, kind: canvas, ...}` | `<canvas id="stack" ...>` |
| A record of evidence | An element named by its `kind`, inside `<evidence>`, as a view is | `- {id: capture-test, kind: test, ...}` | `<test id="capture-test" ...>` |
| The operations of a capture | `<requests>`, one `<operation>` each, in order | `requests: [POST /payments, ...]` | `<requests><operation>POST /payments</operation>...</requests>` |
| An action | An element named by the action. Its short form, `reveal: x`, is the attribute it stands for | `- reveal: {target: application, duration: 400ms}` | `<reveal target="application" duration="400ms"/>` |
| An action with no field | An empty element | `- zoom: {}` | `<zoom/>` |
| `together`, `then` | An element holding its actions, in order | `- together: [...]` | `<together>...</together>` |
| The names of tests, `test` of a record of a test | An element holding one `<name>` an item, since a name of a test is a sentence | `test: [a captured payment cannot be captured again]` | `<test><name>a captured payment cannot be captured again</name></test>` |
| `ext`, the data of plugins | `<ext>`, holding one element a plugin, in the plugin's namespace | `ext: {acme-review: {...}}` | `<ext><review:acme-review xmlns:review="...">...</review:acme-review></ext>` |
| An expression | The same text, starting with `=`, in the attribute. A comma inside the parentheses of a function belongs to the expression, and `<` is `&lt;` ([the expressions](expressions.md#where-an-expression-is-written)) | `at: [=320 + 920, "=max(h, 480)"]` | `at="=320 + 920, =max(h, 480)"` |
| A comment | A comment, before the element it describes | `# The packet ...` | `<!-- The packet ... -->` |

**The rules beside the table.**

*   *One value, as its attribute holds it.* The inspector of the studio and an agent read a
    field through [`describe`](compiler.md#compilerdescribe), which gives the text of its
    attribute with its references replaced, `760, 490`, and write it back with a
    [`written` value](compiler.md#an-operation), which the compiler splits as the table
    says. A diagnostic of the schema gives its hint in the same form: "`at` takes a point
    `x, y`".

*   *Order.* The writer puts the attributes and the elements of a part in the order of the
    schema, as the formatter orders keys in YAML. The reader accepts the elements of a part in
    any order, as `xs:all` does, and the items of a list in their order, which is meaningful.
*   *Escapes.* A value holds `&lt;`, `&amp;` and `&quot;` for `<`, `&` and `"`, and may hold
    a character reference, `&#x2192;`. A text element may be a `<![CDATA[...]]>` section.
    The writer escapes `<`, `&` and `"` in an attribute, `<`, `&` and a `>` after `]]` in a
    text, nothing else.
*   *White space.* XML reads a line break or a tab in an attribute as a space, so the
    writer writes them in an attribute as `&#10;` and `&#9;`, and the value is read back as
    it was. A text element keeps its line breaks as they are.
*   *Comments and blank lines.* A comment on a line of its own belongs to the element that
    follows it; one after an element on the same line belongs to that element. Blank lines
    between elements are kept, at most one. A conversion carries both into the other spelling.

## The XSD

The XSD of LCL 1.0 is the normative contract of a document of XML for everything XSD 1.0 can
say. It is generated from the schema of the compiler, `crates/lcl/src/schema/definition.rs`,
by `lcl::xml::xsd()`, and committed as
[`packages/contracts/lcl-1.0.xsd`](https://github.com/ortisun/lonely-chart/tree/develop/packages/contracts/lcl-1.0.xsd),
beside the JSON Schemas of the plan.

| | |
|---|---|
| **Source** | The schema of the compiler, which also drives the check of keys and types, the completion of the studio, the description of a part and the order of keys. The XSD is derived from it, never edited |
| **Write it again** | `LCL_WRITE_SCHEMA=1 cargo test -p lcl --test xml`, after a change of the schema |
| **Drift** | The test `the_committed_xsd_is_the_one_the_schema_gives` fails when the committed file differs from what the schema gives |
| **Version** | `version="1.0"` on `xs:schema`, and the target namespace ends in `/1.0` |
| **Since** | 2026-12-12 |

**What it says.**

| XSD | What it checks | Diagnostic of the compiler |
|---|---|---|
| A complex type for each part, with `xs:all` | Which elements and attributes a part may have, each at most once | `LCL-S004`, `LCL-P023` |
| `use="required"`, `minOccurs="1"` | The fields a part must have | `LCL-S005` |
| A simple type with a pattern: `Identifier`, `Duration`, `Length`, `Angle`, `HexColor`, `Version`, `Point`, `Points`, `Bends`, `Size`, `Revision`, `RepositoryPath`, `Url` and others | The form of a value: an identifier in lower case with hyphens, a duration with its unit, a point of two numbers | `LCL-S006` to `LCL-S010`, `LCL-S030` to `LCL-S035` |
| An enumeration: `ShapeChoice`, `ConnectorChoice`, `EasingChoice`, `LayoutChoice`, `ClaimChoice`, `ThemeColor` | A value from a closed list | `LCL-S006`, `LCL-S014` |
| `xs:choice` in the group `Action` | One element an action, each with its own attributes | `LCL-S004` |
| `xs:unique` named `identifier`, on the root | An identifier names one thing, across every kind of thing | `LCL-R002` |
| `xs:unique` on the appearances of each view | A view shows an entity, or a relation, once | `LCL-V017` |
| `xs:key` named `state`, and the `xs:keyref` `initial-state`, `transition-from` and `transition-to`, on each component | A component names each state once, and its initial state and transitions name its states | `LCL-V018`, `LCL-V019` |

## What the XSD does not check

XSD 1.0 checks each document alone, by the form of its elements and values. What follows is
checked by the compiler only, and a document can be valid against the XSD and still have
errors that `lonely-chart validate` reports.

| Rule | Why XSD cannot say it | Diagnostics |
|---|---|---|
| A reference names a thing of the right kind: an appearance's `entity` names an entity, a scene's `view` a view, a group holds what its view shows | A key reference to the identifiers of a document would accept a relation where an entity is meant, and a list of targets is one attribute that `xs:keyref` cannot split | `LCL-R001`, `LCL-R007` |
| A reference to an import: a library and its version, a component of a library, an asset of a set | The thing named is in another file, which XSD does not read | `LCL-R005`, `LCL-R006`, `LCL-R043` to `LCL-R045`, `LCL-R060` |
| A path stays in the package, and the file it names exists and can be read, such as a Mermaid file | XSD reads no other file | `LCL-R003`, `LCL-R004`, `LCL-R033` to `LCL-R042` |
| A generated layer and its overrides | Composing two documents is outside XSD | `LCL-R047` to `LCL-R051` |
| An expression is well formed and the names it uses exist | An expression is a text with a grammar of its own; the XSD checks only that it starts with `=` | `LCL-S006`, `LCL-S015`, `LCL-R001` |
| Keys that may not go together, or a key that needs another: a group's keys, an asset's keys, an import that names two things, a layout on a view that is not a canvas | XSD 1.0 has no assertions on the values of other fields | `LCL-S013`, `LCL-S016`, `LCL-S017`, `LCL-S018` |
| A range of lines starts at 1 and does not run backward | Comparing two numbers of one value needs an assertion | `LCL-S032` |
| The data of a plugin | A plugin declares its own fields; the XSD accepts any element of another namespace under `<ext>`, with `processContents="skip"`, and the reader checks that it is a plugin's | `LCL-S011`, `LCL-P022` |
| What a story does: state transitions, cycles of signals, scenes no path reaches, evidence and claims | These follow the story through its scenes | `LCL-V001` to `LCL-V016` |
| What a story teaches | The didactic pass reads the whole story | `LCL-D001` to `LCL-D007` |
| Layout and lowering | They compute places and times | `LCL-L001` to `LCL-L004` |
| A document type, an entity, a processing instruction | A validator reads them before the XSD | `LCL-P019` to `LCL-P021`: the reader refuses them |

## The reader

The compiler reads XML with a reader of its own, `crates/lcl/src/xml/read.rs`, written for the
subset of XML a document needs. It adds no dependency to the compiler or to its build for the
browser, gives tokens that cover every byte of the file, as the parser of YAML does, so the
studio can colour and edit the text, and gives every diagnostic a place.

| It refuses | With | Because |
|---|---|---|
| A document type, `<!DOCTYPE ...>`, internal or external | `LCL-P019` | It declares entities, which can expand a small file without bound or read a file of the machine |
| Any entity but `&lt;`, `&gt;`, `&amp;`, `&quot;` and `&apos;` | `LCL-P020` | No document type declares it; each is reported, and the reader goes on |
| A processing instruction other than the declaration | `LCL-P021` | A document carries no instruction to a program |
| A declaration out of place, a file that is not well-formed | `LCL-P018` | It is not XML |
| A declaration of another version or encoding | `LCL-P025` | The compiler reads XML 1.0 in UTF-8 |
| An element in no namespace or another | `LCL-P022` | It is not LCL, or not this version of it |
| A field in the wrong place, an item of another list | `LCL-P023` | Each field has one place |
| Text where none belongs | `LCL-P024` | It would be lost |
| An attribute written twice | `LCL-P007` | It is not well-formed, and YAML says the same of a key |

It never expands an entity, never reads another file, never follows a URL, and keeps every
comment for the formatter, the transactions and the conversion. `xsi:schemaLocation`, the
other attributes of the namespace `xsi` and the declarations of namespaces are read and not
part of the tree.

## The checks

| Check | Where | What it proves |
|---|---|---|
| The XSD has no drift | `cargo test -p lcl --test xml` | The committed XSD is the one the schema gives |
| The XSD compiles | the same test, with `xmllint` | The generated file is a valid XSD 1.0 |
| The XSD of a manifest has no drift, and every manifest is XML | the same test | `asset-manifest-1.0.xsd` is the one `lcl::assets::manifest::xsd` gives, no folder of `libraries/assets/` holds a `manifest.yaml`, and `xmllint` validates each `manifest.xml` |
| The fixtures are in XML | `cargo test -p lcl --test fixtures` | Every language fixture of `tests/fixtures/valid/` and `invalid/` is a `document.lcl.xml`, but the 13 whose subject is YAML, kept as `document.lcl` and listed in [the fixtures' readme](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures) |
| Every valid fixture means the same in both spellings | `cargo test -p lcl --test xml` | Each valid fixture, written in the other spelling, gives the same diagnostics and plan; its XML written in YAML and in XML again is the same text; the XML is canonical, its tokens cover every byte, and the XSD accepts it. Fixture 02, kept in YAML for its layout, holds a twin, `document.lcl.xml`, that is its YAML in XML, comments included |
| A layer gives one plan in both spellings | `cargo test -p lcl --test layers` | A document over the layer of fixture 46 in XML and over the same layer in YAML gives one plan |
| A bundle keeps each spelling's name | `cargo test -p lcl-package --test hostile` | A document, a library and a layer travel under `.lcl.xml` or `.lcl` as the folder holds them, once; a bundle that keeps XML at `document.lcl` is still read |
| The compiler and the XSD agree | the same test | Each invalid fixture in XML is refused by the XSD exactly when its error is one the XSD says, as its `expected.json` says with `"xsd": "refuses"`, 11 of them, and accepted when it says `"accepts"`; written in YAML, it gives the same errors. Each invalid fixture kept in YAML is one the converter refuses to write in XML |
| A value of a field reads back in its spelling | `cargo test -p lcl --test spelled_values` | For a point, a size, a region, a range, targets, a list, a duration, a color, a choice, a boolean, an expression and an angle, `describe` gives the value as each spelling writes it, `760, 490` and `[760, 490]`, a `written` value of the same text sets it, the edit in YAML converted is the edit in XML, its inverse gives the document back, and a wrong value gives the same diagnostic with its hint in the document's spelling |
| The goldens give one plan | the same test | Each golden presentation converted to YAML and back to XML gives a plan byte for byte the same |
| The fixtures of XML | `tests/fixtures/xml/`, the same test | The reader gives the expected diagnostics on each, and `xmllint` agrees or disagrees as each `expected.json` says |
| The safe reader | the same test | A billion laughs and an external entity are refused unread, the limits hold, every diagnostic has a place |
| Every XML file of the repository | `make xml`, in `make check` and in continuous integration | `xmllint --nonet` validates every committed `.lcl.xml` against the XSD, but the fixtures the XSD refuses on purpose, those of `tests/fixtures/xml/invalid/` and the invalid fixtures whose `expected.json` says `"xsd": "refuses"`: the golden presentations, the official libraries, the references of the gallery, the language fixtures, their layers and libraries, and the twin of fixture 02. It validates every committed `manifest.xml`, the seven sets and the set of the conformance tests of the Excalidraw importer, against `asset-manifest-1.0.xsd` |
| Every XML file names the XSD of the checkout | `make fixtures`, in `make check` | Each `.lcl.xml` and `manifest.xml` under `tests/` and `examples/` names its XSD in `xsi:schemaLocation` by a path relative to itself that is the file of `packages/contracts/`, so an editor finds it offline. Only the fixtures of `tests/fixtures/xml/invalid/` whose subject is the lack of a namespace or a declaration may name none |

Continuous integration installs `xmllint` (libxml2, MIT license) and sets
`LCL_REQUIRE_XMLLINT=1`, so the tests that need it fail rather than skip when it is missing.

## History

| Date | What changed |
|---|---|
| 2026-12-14 | The `via` of a connector, its bends written as the points of a line, and the simple type `Bends` of the XSD, one point or more ([fixture 143](../guide/language/build-a-plan.md#bend-a-connector-fix-its-sides-and-route-it-around)). |
| 2026-12-14 | The `points` of a line drawn by hand, `x,y` pairs separated by spaces, and the simple type `Points` of the XSD, two points or more. |
| 2026-12-13 | A capture: `<capture>` with its `<requests>` of `<operation>` elements ([decision record 48](../architecture/decisions/0048-explore-captures-the-running-application-with-a-headless-chromium-in-the-sandbox.md)). |
| 2026-12-13 | Correction: the reader read `<view kind="...">` as a view of the kind `view`, and passed over an element nested past the limit a byte at a time, which panicked inside a character of several bytes. The fuzzer found both on the fixtures in XML. |
| 2026-12-13 | Correction: the formatter and the converter wrote `version="1.0"` on a root that had none, which hid `LCL-S001`; and an element inside `<views>` or `<evidence>` of a kind the schema does not know was written back with `kind` as an attribute too, so each formatting added one more. The fuzzer found both on the fixtures in XML. |
| 2026-12-13 | The language fixtures are in XML but the 13 whose subject is YAML; the checks of the fixtures say what each proves in both spellings, `"xsd"` of `expected.json` replaces the list `XSD_REFUSES`, and `make fixtures` checks the location of the XSD ([the note](../verification/2026-12-13-the-fixtures-in-xml.md)). |
| 2026-12-13 | The row An expression says where a comma and `<` go; fixture 10, of expressions, holds a twin of XML. |
| 2026-12-13 | The manifests of the asset sets are XML, checked by an XSD of their own, and `make xml` validates them ([decision record 45](../architecture/decisions/0045-the-manifest-of-an-asset-set-is-xml-checked-by-an-xsd-of-its-own.md)). |
| 2026-12-13 | A field's value is shown and taken as its attribute holds it, and the hints of the schema's diagnostics are written in XML; the check `spelled_values`. |
| 2026-12-12 | The libraries, the gallery, the generated layers and the twins of three fixtures are in XML and checked by this XSD; a folder that holds a file in both spellings is refused ([decision record 43](../architecture/decisions/0043-every-file-of-lcl-is-written-in-xml-and-checked-by-a-generated-xsd.md)). |
| 2026-12-12 | The row XSD: the address answers 404 today, and an editor needs a setting for a new document ([the note](../verification/2026-12-12-editor-checks-from-the-xsd.md)). |
| 2026-12-12 | First written, with the XML spelling, the XSD and the command `convert` ([decision record 39](../architecture/decisions/0039-xml-is-the-primary-syntax-of-lcl-and-its-xsd-the-normative-contract.md)). |
