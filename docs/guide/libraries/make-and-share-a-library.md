---
title: "Make and share a library of your own"
type: guide
area: libraries
date: 2026-12-12
summary: "Write a library of components in a story's folder, import it, pack it as a bundle, unpack it into another story, and send a story with its library inside its bundle."
---

# Make and share a library of your own

A library of your own holds components that several of your stories need, such as an
invoice that goes from draft to sent to paid. You write it once in a story's folder, import
it as you would an official library, and give it to another story as a bundle. This page
writes the library `acme/billing`, imports it, packs it, unpacks it into a second story, and
shows what the compiler and the command line say when something is wrong.

## What it does

A library of your own is named `<owner>/<name>`, such as `acme/billing`: an owner of your
choice and a name, in lowercase letters, digits and hyphens. The owner `lonely-chart` is
kept for the official libraries. The library is one file, at one place in the folder of the
story that imports it:

```text
first/
  document.lcl
  libraries/
    acme/
      billing/
        library.lcl.xml
```

The compiler looks for the library there and nowhere else, so the story finds the same
library on every machine, in `serve`, in the studio and inside its bundle
([decision record 31](../../architecture/decisions/0031-a-library-of-the-authors-own-lives-in-the-storys-folder.md)).

```mermaid
flowchart LR
    import["imports:<br/>acme/billing 0.2.0"] --> owner{"owner<br/>lonely-chart?"}
    owner -- "yes" --> official["an official library<br/>in the compiler"]
    owner -- "no" --> file["libraries/acme/billing/library.lcl.xml<br/>in the story's folder"]
    file --> missing["not there:<br/>LCL-R005"]
    file --> unreadable["not text:<br/>LCL-R043"]
    file --> form["not a library:<br/>LCL-R044"]
    file --> version{"version<br/>satisfied?"}
    version -- "no" --> r006["LCL-R006"]
    version -- "yes" --> named["components named<br/>billing.invoice"]
```

The diagram shows where an import is looked for, and the code each failure gives. Once
found, a library of your own is imported, versioned and named like an official one
([Use a component from a library](../language/use-a-library.md)).

## Write the library

1.  Make the folder `libraries/<owner>/<name>/` in the story's folder, and in it the file
    `library.lcl.xml`, in XML, the primary spelling, checked by the XSD of LCL as you type
    ([Write a document in XML](../language/write-a-document-in-xml.md)).
2.  Write `<document>`, with an `id` equal to the name after the `/`, a `title`, a
    `version` and a `language`, then `<components>`, as in an official library. A library holds only
    these two keys: no model, views, stories or imports.

```xml title="first/libraries/acme/billing/library.lcl.xml"
<?xml version="1.0" encoding="UTF-8"?>
<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0"
     xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
     xsi:schemaLocation="https://github.com/ortisun/lonely-chart/lcl/1.0 https://raw.githubusercontent.com/ortisun/lonely-chart/main/packages/contracts/lcl-1.0.xsd"
     version="1.0">
  <document id="billing" title="Components for stories about billing" version="0.2.1" language="en"/>

  <components>
    <!-- A bill sent to a customer, from its draft until it is paid or written off. -->
    <component id="invoice" title="Invoice" initial="draft">
      <states>
        <state name="draft" text="DRAFT"/>
        <state name="sent" text="SENT"/>
        <state name="paid" text="PAID"/>
        <state name="void" text="VOID"/>
      </states>
      <transitions>
        <transition from="draft" to="sent"/>
        <transition from="sent" to="paid"/>
        <transition from="sent" to="void"/>
      </transitions>
    </component>
  </components>
</lcl>
```

The same library may be written in YAML, as `library.lcl`, and is read the same way; keep
one of the two files, since a folder that holds both is refused with `LCL-R044` ([decision record 42](../../architecture/decisions/0042-every-file-of-lcl-is-written-in-xml-and-checked-by-a-generated-xsd.md)).

3.  Check it with `validate`, which checks a file at this place as a library:

```bash
lonely-chart validate first/libraries/acme/billing/library.lcl.xml
```

```text
Checked 1 file: no problems.
```

## Import it

Name the library and the version your story was written for, then give its components to
your entities with the alias, the part of the name after the `/`:

```yaml
imports:
  - library: acme/billing
    version: 0.2.0

model:
  entities:
    - {id: bill, title: The bill, component: billing.invoice}
```

Version 0.2.1 satisfies 0.2.0, by the caret rule of the official libraries. The whole story
is [fixture 92](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/valid/92-own-library).

## Share the library as a bundle

`build --package` on the library's file writes `library.lcpkg` beside it. A library holds no
story, so it has no plan; on the folder of a story, `build --package` writes the story's plan
and bundle and the bundle of each library in it.

```bash
lonely-chart build --package first/libraries/acme/billing/library.lcl.xml
```

```text
Wrote `first/libraries/acme/billing/library.lcpkg`.
Checked 1 file: no problems. Built 0 plans and 1 bundle.
```

On the other side, `unpack` checks the library, then writes it into the folder of the story
that imports it. The folder must exist, and must not hold the library yet:

```bash
lonely-chart unpack first/libraries/acme/billing/library.lcpkg second
```

```text
Checked 1 bundle: no problems. Unpacked the library `acme/billing` into `second/libraries/acme/billing/library.lcl.xml`. Import it with `library: acme/billing`.
```

To take a new version, remove `second/libraries/acme/billing/` and unpack the new
bundle: `unpack` replaces nothing, so a library never changes under a story by surprise.

## Send a story with its library

A story's bundle carries the libraries of your own it imports, so the person who receives
it needs nothing else. The bundle keeps each file under the name of its spelling, so the
library travels as `library.lcl.xml`, and the manifest locks it to the SHA-256 of the file
inside:

```bash
lonely-chart build --package second/document.lcl
lonely-chart unpack second/document.lcpkg elsewhere
```

```text
Wrote `second/document.plan.json`.
Wrote `second/document.lcpkg`.
Checked 1 file: no problems. Built 1 plan and 1 bundle.
Checked 1 bundle: no problems. Unpacked 2 files into `elsewhere`.
```

```yaml
imports:
  - {library: acme/billing, version: 0.2.0, resolved: 0.2.1, sha256: 7f35bb1860cb1cafc42d238a6721e3594d217683bdae7d3c0868e3291a5442e8}
```

The unpacked folder holds `document.lcl` and `libraries/acme/billing/library.lcl.xml`.

## A worked example

The run above was made on 2026-12-12 in an empty folder, from a copy of
[fixture 105](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/valid/105-own-library-in-xml)
as `first`, with `second` holding the same document alone. Before the unpack, `validate
second` gave:

```text
error[LCL-R005]: There is no library `acme/billing`: the story's folder holds no `libraries/acme/billing/library.lcl.xml`, nor `libraries/acme/billing/library.lcl` in YAML. Unpack the library's bundle into the folder with `lonely-chart unpack`, or write the library there.
  --> second/document.lcl:12:14
```

After it, `validate second`, which checks the story and the library, gave
`Checked 2 files: no problems.` A second unpack ended with
the status 2 and:

```text
`second/libraries/acme/billing` exists: the story holds the library `acme/billing` already. Remove that folder to put this version in its place.
```

The tests `a_library_of_the_authors_own_packs_unpacks_into_a_story_and_travels_with_it` and
`a_library_of_xml_packs_and_unpacks_under_its_xml_name` in `apps/cli/tests/cli.rs` run the
same steps on every check, in YAML and in XML.

## When it goes wrong

| What you see | Why | What to do |
|---|---|---|
| `` error[LCL-R005]: There is no library `acme/billing`: the story's folder holds no ... `` | The file is not at `libraries/acme/billing/library.lcl.xml`, or `library.lcl`, of the story's folder | Unpack the library's bundle into the folder, or move the file there |
| `` error[LCL-R043]: The file `libraries/acme/billing/library.lcl.xml` of the library `acme/billing` cannot be read: it is not UTF-8 ... `` | The file is not UTF-8 text, holds a NUL, passes 1 MiB or is a link | Save it as UTF-8 text, as a regular file |
| `` error[LCL-R043]: ... cannot be read: the folder writes `Acme` where the path says `acme` ... `` | A folder on the way is named in another case; macOS and Windows find it, Linux does not | Rename the folder in lowercase, as the name is written |
| `` error[LCL-R045]: The library `acme/billing` was not read: this compiler was given the document without its folder ... `` | The compiler had the document alone, or a list of paths without their texts | Use `lonely-chart validate` or `serve`, which read the folder |
| `` error[LCL-R044]: The library `acme/billing` has a problem at line 3 of ... `` | The library holds another key than `document` and `components`, imports a library, has no version, its id is not `billing`, or it does not compile | Run the `validate` the message gives, and correct each problem it shows. `unpack` refuses such a library before it writes it |
| `` error[LCL-R044]: The story's folder holds the library `acme/billing` twice, as ... `` | The folder holds `library.lcl.xml` and `library.lcl`, as after a `convert` | Remove one of them, usually the YAML one |
| `` error[LCL-R006]: `acme/billing` 0.3.0 is not available: the library in the story's folder is at version 0.2.1 ... `` | The story asks for a version the library does not satisfy | Ask for the version the library has, or unpack the one the story was written for |
| `` `second/libraries/acme/billing` exists: the story holds the library ... `` | `unpack` replaces no library | Remove the folder, then unpack again |
| `` ... is the bundle of the library `acme/billing`, which holds no story to build ... `` | `build` was given a library's bundle | Unpack it into a story's folder |

Each code is explained in [the reference of diagnostics](../../reference/diagnostics.md#resolution-lcl-r).

## Limits

*   **Each story holds its own copy** of the libraries it imports. A correction reaches a
    story when its new bundle is unpacked there.
*   **A library imports no library**, and holds components only.
*   **There is no registry** to publish or find a library; a bundle is sent like any file.
    A registry belongs to Phase 4 ([the roadmap](../../project/roadmap.md)).
*   **`lcl::compile` without a folder cannot read the library** and gives `LCL-R045`; the
    command line and `serve` read it.

## Related pages

*   [Use a component from a library](../language/use-a-library.md): import a library and
    play its states.
*   [Move a story to another machine](../language/move-a-story-to-another-machine.md):
    bundles of a story.
*   [Commands](../../reference/commands.md): `build --package` and `unpack`.
*   [Decision record 31](../../architecture/decisions/0031-a-library-of-the-authors-own-lives-in-the-storys-folder.md):
    why a library lives in the story's folder.

## History

| Date | What changed |
|---|---|
| 2026-12-12 | First written, with libraries of the author's own and their bundles. |
| 2026-12-12 | The library is written in XML, `library.lcl.xml`, and travels under that name in a bundle; a folder that holds both spellings is refused ([decision record 42](../../architecture/decisions/0042-every-file-of-lcl-is-written-in-xml-and-checked-by-a-generated-xsd.md)). |
