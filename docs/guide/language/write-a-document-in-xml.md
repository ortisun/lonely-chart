---
title: "Write a document in XML"
type: guide
area: language
date: 2026-12-12
summary: "Write a story in XML, the primary spelling of LCL, have an editor check it against the XSD as you type, and convert a document between XML and YAML."
---

# Write a document in XML

A document of LCL is written in XML, the primary spelling of the language, and the subset of
YAML is also accepted. In XML a document names its XSD, the schema that says which elements,
attributes and values it may hold, so an editor that reads XSD checks the document and
completes it as you type, before you run the command line. This page writes a short story in
XML, checks it with `xmllint` and with `lonely-chart validate`, sets up Visual Studio Code and
IntelliJ to check it, and converts it to YAML and back.

## What it does

Both spellings are read into the same syntax tree, so a document means the same in either:
the same diagnostics, the same plan, the same story in the player
([decision record 39](../../architecture/decisions/0039-xml-is-the-primary-syntax-of-lcl-and-its-xsd-the-normative-contract.md)).
The XML spelling adds the XSD, `packages/contracts/lcl-1.0.xsd`, which any validator of XML
can apply. The XSD checks the form of a document: which fields a part has, which are required,
the form of each value, an identifier used once, the states of a component. The compiler
checks that and everything the XSD cannot say: what a reference names, the files and libraries
a document imports, what a story does and teaches
([what the XSD does not check](../../reference/xml.md#what-the-xsd-does-not-check)).

## How it works

```mermaid
flowchart LR
    xml["story.lcl.xml"] -- "xsi:schemaLocation" --> xsd["lcl-1.0.xsd"]
    xsd --> editor["an editor checks<br/>the form as you type"]
    xml --> reader["the reader of XML"]
    yaml["story.lcl"] --> parser["the parser of YAML"]
    reader --> tree["one syntax tree"]
    parser --> tree
    tree --> passes["schema, resolution, semantic,<br/>didactic, lowering"]
    passes --> plan["diagnostics and plan"]
```

The extension decides the spelling: `.lcl.xml` is XML and `.lcl` is YAML. The root element is
`<lcl>` in the namespace `https://github.com/ortisun/lonely-chart/lcl/1.0`, whose last part is
the version of the language. `xsi:schemaLocation` pairs that namespace with the place of the
XSD, which is what an editor reads to find it.

The same XSD checks every file of LCL, not only a story: a library of your own,
`libraries/<owner>/<name>/library.lcl.xml`
([Make and share a library of your own](../libraries/make-and-share-a-library.md)), and the
generated layer that `lonely-chart discover` writes, `generated/<repository>.lcl.xml`
([Correct a generated story](../repository/correct-a-generated-story.md)). Keep each file in
one spelling: after `convert`, remove the file you converted from, since a folder that holds
a library or a layer twice is refused ([decision record 43](../../architecture/decisions/0043-every-file-of-lcl-is-written-in-xml-and-checked-by-a-generated-xsd.md)).

## Write a story

Make a folder `stories` with the XSD beside it, and write `stories/a-letter.lcl.xml`. A
document of the repository names the XSD by its relative path; a new document written by
`lonely-chart convert` or the studio names it by its address on GitHub,
`https://raw.githubusercontent.com/ortisun/lonely-chart/main/packages/contracts/lcl-1.0.xsd`.

```xml
<?xml version="1.0" encoding="UTF-8"?>
<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0"
     xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
     xsi:schemaLocation="https://github.com/ortisun/lonely-chart/lcl/1.0 ../lcl-1.0.xsd"
     version="1.0">
  <document id="a-letter" title="A letter goes through the post" language="en"/>

  <model>
    <entities>
      <!-- Who writes, and who reads. -->
      <entity id="writer" title="Writer"/>
      <entity id="reader" title="Reader"/>
    </entities>
    <relations>
      <relation id="posts-to" from="writer" to="reader" label="posts"/>
    </relations>
  </model>

  <views>
    <canvas id="street" size="1920, 1080">
      <appearances>
        <appearance entity="writer" shape="rectangle" at="320, 480" size="360, 120" text="Writer"/>
        <appearance entity="reader" shape="rectangle" at="1240, 480" size="360, 120" text="Reader"/>
        <appearance relation="posts-to" connector="straight"/>
      </appearances>
    </canvas>
  </views>

  <stories>
    <story id="main" audience="anyone">
      <scenes>
        <scene id="the-letter" title="The letter" view="street">
          <actions>
            <reveal target="writer reader"/>
            <reveal target="posts-to" duration="400ms"/>
          </actions>
        </scene>
      </scenes>
    </story>
  </stories>
</lcl>
```

A short value is an attribute, a point is two numbers separated by a comma, the targets of an
action are separated by spaces, and a list is an element that holds one element an item.
[The mapping](../../reference/xml.md#the-mapping) gives every kind of field.

## Check it with the XSD and with the compiler

Any validator of XSD 1.0 checks the form. With `xmllint`, from the folder that holds `stories`:

```bash
xmllint --noout --schema lcl-1.0.xsd stories/a-letter.lcl.xml
```

```text
stories/a-letter.lcl.xml validates
```

Then the compiler, which checks everything:

```bash
lonely-chart validate stories
```

```text
Checked 1 file: no problems.
```

Both agree where the XSD can say a rule. Write `duration="fast"` for `400ms`, and both refuse
it, each at its line:

```text
stories/fast.lcl.xml:35: element reveal: Schemas validity error : Element '{https://github.com/ortisun/lonely-chart/lcl/1.0}reveal', attribute 'duration': [facet 'pattern'] The value 'fast' is not accepted by the pattern '-?[0-9]+(\.[0-9]+)?(ms|s)'.
stories/fast.lcl.xml fails to validate
```

```text
error[LCL-S006]: `duration` takes a duration such as `400ms`, and `fast` is not one.
  --> stories/fast.lcl.xml:35:49
   |
35 |             <reveal target="posts-to" duration="fast"/>
   |                                                 ^^^^

Checked 1 file: 1 error, 0 warnings, 0 info.
```

Give the reader the identifier `writer` too, and the XSD's `xs:unique` refuses the second
`writer`, while the compiler also names each reference to `reader` that now names nothing:

```text
stories/twice.lcl.xml:12: element entity: Schemas validity error : Element '{https://github.com/ortisun/lonely-chart/lcl/1.0}entity': Duplicate key-sequence ['writer'] in unique identity-constraint '{https://github.com/ortisun/lonely-chart/lcl/1.0}identifier'.
stories/twice.lcl.xml fails to validate
```

```text
error[LCL-R002]: The identifier `writer` already names an entity. Give this entity another identifier.
  --> stories/twice.lcl.xml:12:19
   |
12 |       <entity id="writer" title="Reader"/>
   |                   ^^^^^^
   = related at 11:19: The entity `writer` is here.

error[LCL-R001]: Nothing in this document is named `reader`.
  --> stories/twice.lcl.xml:15:49
   |
15 |       <relation id="posts-to" from="writer" to="reader" label="posts"/>
   |                                                 ^^^^^^
```

The compiler gives two more `LCL-R001`, for the appearance and the action that name `reader`,
and the line `Checked 1 file: 4 errors, 0 warnings, 0 info.` The XSD says nothing of them: a
reference that names nothing is one of the rules only the compiler checks.

## Have an editor check it as you type

An editor that reads `xsi:schemaLocation` checks the document against the XSD as you type,
underlines what the XSD refuses, and completes the names of elements, attributes and the
values of an enumeration such as `shape`. It needs to find the XSD, and today it finds it by a
relative path or by a setting, not by the address on GitHub:

| What the document names | What the editor does |
|---|---|
| A relative path, such as `../lcl-1.0.xsd` in the example or `../../../packages/contracts/lcl-1.0.xsd` in a golden presentation | Reads the XSD from the disk, and checks and completes |
| The address on GitHub, as a template of the studio and `convert` write it | Downloads it, and the address answers 404 Not Found until the repository is public and a release puts the XSD on `main`: the editor says it cannot download the XSD, then "Cannot find the declaration of element 'lcl'", and checks nothing else. Associate the files with the XSD, below |
| No XSD | Checks nothing until the files are associated with the XSD |

**Visual Studio Code.** Install the extension *XML* by Red Hat (`redhat.vscode-xml`). A file
named `.lcl.xml` opens as XML. Associate the files with the XSD in the settings of the
workspace, `.vscode/settings.json`, with the path of the XSD from the folder you opened:
`packages/contracts/lcl-1.0.xsd` in the repository, `lcl-1.0.xsd` in the folder of this page.

```json
{
  "xml.fileAssociations": [
    { "pattern": "**/*.lcl.xml", "systemId": "packages/contracts/lcl-1.0.xsd" }
  ]
}
```

The association wins over the address a document names, so a document started from a
template is checked too. The server of the extension, LemMinX 0.40.1, gave these diagnostics
for broken copies of the OSI Model, which names the XSD by a relative path, shown here as the
line, the column and the first sentence of each
([the note](../../verification/2026-12-12-editor-checks-from-the-xsd.md)):

```text
60:48 Value 'hexagon' is not in the enumeration list. It must be one of the following: rectangle, ellipse, diamond, text, line
16:8  Attribute 'id' is missing from element 'entity'.
38:8  Element name 'frobnicate' is invalid. One of the following is expected: entity
19:18 Duplicate unique value [application] found for identity constraint "identifier" of element "lcl".
```

After `<` inside `<actions>`, it offers the 14 actions, from `reveal` to `together`; inside
`shape=""`, `rectangle`, `ellipse`, `diamond`, `text` and `line`; and on a hover, the documentation of
the XSD. A transition of a component to a state it does not declare is refused at the start
of its `<component>` element, not at the transition. A reference to an entity that does not
exist draws nothing: only the compiler checks it.

**IntelliJ IDEA**, and the other editors of JetBrains. A file named `.lcl.xml` opens as XML,
and a relative `xsi:schemaLocation` is read from the disk. An address shows *URI is not
registered*, and *Fetch external resource* fails while the address answers 404: register the
address with the local file in *Settings*, *Languages & Frameworks*, *Schemas and DTDs*, under
*External Schemas and DTDs*, giving the address as the URI and `lcl-1.0.xsd` as the file.

The editor checks only what the XSD says. Run `lonely-chart validate` for the rest, or open
the document in the studio with `lonely-chart serve`, which compiles it as you type.

## Convert a document between XML and YAML

`lonely-chart convert` writes a document in the other spelling, beside it, with its comments:

```bash
lonely-chart convert --to yaml stories/a-letter.lcl.xml
```

```text
Wrote `stories/a-letter.lcl`, the document in YAML. `stories/a-letter.lcl.xml` is left as it is.
```

```yaml
lcl: 1.0
document:
  id: a-letter
  title: A letter goes through the post
  language: en

model:
  entities:
    # Who writes, and who reads.
    - {id: writer, title: Writer}
    - {id: reader, title: Reader}
  relations:
    - {id: posts-to, from: writer, to: reader, label: posts}
```

It compiles both texts and writes nothing unless they give the same diagnostics and the same
plan (`LCL-P026` otherwise). It never writes over a file: run again, it prints
``stories/a-letter.lcl` is not written: a file of that name exists. Move it away, or give `--stdout`.``
to the standard error and ends with the status 2. With `--stdout` it prints the
document instead. A document of YAML converted to XML names the XSD by its address on GitHub;
change `xsi:schemaLocation` to a relative path if the editor should read the file of the
repository.

## What it writes

| Path | What it holds | Written by |
|---|---|---|
| `<name>.lcl.xml` | A document in XML | You, the studio, `convert --to xml` |
| `<name>.lcl` | A document in YAML | You, `convert --to yaml` |
| `<name>.plan.json`, `<name>.html`, `<name>.lcpkg` | The plan, the offline file and the bundle, the same from either spelling | `build` |
| `packages/contracts/lcl-1.0.xsd` | The XSD of LCL 1.0, generated from the compiler's schema | `LCL_WRITE_SCHEMA=1 cargo test -p lcl --test xml` |

A bundle keeps its document at `document.lcl` in either spelling, and `unpack` writes a
document of XML back as `document.lcl.xml`.

## Limits

*   **The server of Visual Studio Code was run, not the editor.** On 2026-12-12 LemMinX
    0.40.1, the server the Red Hat extension runs, was driven over the Language Server
    Protocol with the settings above; Visual Studio Code itself and IntelliJ were not run, and
    the steps for IntelliJ follow the documentation of JetBrains
    ([the note](../../verification/2026-12-12-editor-checks-from-the-xsd.md)). The checks
    with `xmllint` and `lonely-chart` above were run the same day.
*   **The address on GitHub answers 404** until the repository is public and a release puts
    the XSD on `main`, so an editor finds the XSD of a new document only through the
    association of the files or a registered URI.
*   The libraries of `libraries/components/`, the asset manifests, the diagram gallery and
    generated layers are still written in YAML; the compiler reads either spelling for them,
    and their move is on [the roadmap](../../project/roadmap.md).

## Related pages

*   [The XML spelling and its XSD](../../reference/xml.md): the mapping, the XSD, the reader
    and the checks.
*   [`convert`](../../reference/commands.md#convert), in the reference of the commands.
*   [The diagnostics `LCL-P018` to `LCL-P026`](../../reference/diagnostics.md#lcl-p018-the-text-is-not-well-formed-xml).
*   [Decision record 39](../../architecture/decisions/0039-xml-is-the-primary-syntax-of-lcl-and-its-xsd-the-normative-contract.md)
    and [design 1](../../architecture/designs/01-the-lonely-chart-language.md).

## History

| Date | What changed |
|---|---|
| 2026-12-14 | The shapes a completion offers include `diamond`. |
| 2026-12-13 | The limit of the inspector is gone: it shows a value as the XML writes it ([Change properties in the inspector](../studio/change-properties-in-the-inspector.md#values-in-xml-and-in-yaml)). |
| 2026-12-12 | A library and a generated layer are written in XML too, and checked by the same XSD ([decision record 43](../../architecture/decisions/0043-every-file-of-lcl-is-written-in-xml-and-checked-by-a-generated-xsd.md)). |
| 2026-12-12 | The editor's setup as LemMinX 0.40.1 answered it: the address on GitHub answers 404, the association of the files makes a new document checked, and what the server gives ([the note](../../verification/2026-12-12-editor-checks-from-the-xsd.md)). |
| 2026-12-12 | First written. |
