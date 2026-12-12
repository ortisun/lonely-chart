---
title: "Editor checks from the XSD: LemMinX 0.40.1, the server of the Red Hat XML extension, validates and completes a document that names the XSD by a relative path, and cannot find the XSD at the address on GitHub, which answers 404"
type: record
area: verification
date: 2026-12-12
---

# Editor checks from the XSD: LemMinX 0.40.1, the server of the Red Hat XML extension, validates and completes a document that names the XSD by a relative path, and cannot find the XSD at the address on GitHub, which answers 404

**Date:** 2026-12-12.

**What was run:** the script [`lemminx.py`](2026-12-12-editor-checks-from-the-xsd/lemminx.py)
beside this note, on `develop` at commit `30ca6e3`. It starts LemMinX, the language server
the extension *XML* by Red Hat runs inside Visual Studio Code, and speaks to it over the
Language Server Protocol on its standard input and output, as the extension does: it opens
documents, waits for the diagnostics the server publishes, and asks for completion and hover.
Documents are opened in memory beside the golden OSI Model, so that its relative
`xsi:schemaLocation` resolves; nothing is written in the repository.

**On what:** `org.eclipse.lemminx-0.40.1-uber.jar` from the release repository of the Eclipse
Foundation (SHA-256 `be6a7962…7efe`), the latest release on that day, under the Eclipse
Public License 2.0, run as a tool from a folder outside the repository; OpenJDK 23.0.2;
`packages/contracts/lcl-1.0.xsd` and `examples/golden/osi-model/document.lcl.xml` of the
commit; the template `libraries/templates/blank/document.lcl.xml`; the owner's laptop, an
Apple M3 Max with macOS 26.7.3.

**The result: with the relative `xsi:schemaLocation` of a document of the repository,
LemMinX found the XSD, gave no diagnostic on the golden document, and refused each of the
broken copies at its line: a value out of an enumeration, a missing required attribute, an
unknown element, a state a component does not declare (`xs:keyref`) and an identifier used
twice (`xs:unique`). It completed the 14 actions inside `<actions>` and the values of
`shape`, `connector` and `effect`. A reference to an entity that does not exist drew
nothing, as the guide says the XSD cannot check it. The address on GitHub that the templates
and `convert` write answered 404 Not Found, so a document that names it got the error
"Error while downloading" and "Cannot find the declaration of element 'lcl'", and nothing
else was checked. The guide's setting `xml.fileAssociations`, with the relative path the
guide gives, binds the XSD even over that address, and then validation and completion work.**

**What it does not cover:** Visual Studio Code itself, which is on the laptop without the
extension: the client of the extension adds what the server does not, such as the
variable `${workspaceFolder}` in `xml.catalogs`, and its own copy of the server may be
another version. IntelliJ IDEA, which is not on the laptop, and whose validator is its own
and not LemMinX. Typing at speed: each document was opened whole, and the time to the first
diagnostics was taken in two runs only. The address once the repository is public, which may answer.

## The figures

### Diagnostics

Lines and columns count from 1, in the broken copy of the golden document.

| Case | What changed in the copy | What LemMinX gave |
|---|---|---|
| The golden document | Nothing | No diagnostic; the first set was published 109 and 167 ms after the document was opened, in two runs, and 24 to 32 ms for a second document |
| Wrong enumeration | `shape="hexagon"` on line 60 | 60:48 `cvc-enumeration-valid`: "Value 'hexagon' is not in the enumeration list. It must be one of the following: rectangle, ellipse, text, line", and `cvc-attribute.3` at the same place |
| Missing required attribute | `<entity title="Application">`, without `id`, on line 16 | 16:8 `cvc-complex-type.4`: "Attribute 'id' is missing from element 'entity'." |
| Unknown element | `<frobnicate/>` in `<entities>`, line 38 | 38:8 `cvc-complex-type.2.4.a`: "Element name 'frobnicate' is invalid. One of the following is expected: entity" |
| Keyref to a missing state | A component whose transition goes `to="dim"`, a state it does not declare | 14:6, the start of the `<component>`: `KeyNotFound`, "Key 'transition-to' with value 'dim' not found for identity constraint of element 'component'." |
| Keyref of `initial` | `initial="dim"` | 14:6 `KeyNotFound`, for `initial-state` |
| An identifier twice | The second entity named `application`, line 19 | 19:18 `DuplicateUnique`: "Duplicate unique value [application] found for identity constraint "identifier" of element "lcl"." |
| A reference to no entity | `<appearance entity="nowhere">` | No diagnostic: the XSD has no key for the identifiers a reference names, and the compiler gives `LCL-R001` |
| The template, as it is | Names `https://raw.githubusercontent.com/ortisun/lonely-chart/main/packages/contracts/lcl-1.0.xsd` | 4:74 `DownloadProblem`: "Error while downloading … with code: 404 Not Found", and 2:2 `cvc-elt.1.a`: "Cannot find the declaration of element 'lcl'." |
| The template with `<frobnicate/>` | The same address | The same two errors; the unknown element is not found |
| The template, downloads off | `xml.downloadExternalResources.enabled` false | 4:74 `DownloadResourceDisabled` and 2:2 `cvc-elt.1.a` |

### Completion

| Where | What LemMinX offered |
|---|---|
| Inside `<actions>` of scene 1, after `<` | The 14 actions of the XSD: `reveal`, `hide`, `move`, `transition`, `zoom`, `pan`, `spotlight`, `fade`, `set`, `set-state`, `wait`, `checkpoint`, `then`, `together`; then `<![CDATA[`, `<!--` and the two comments of its formatter |
| Inside `<actions>`, on an empty line | The same 14, with `#region` and `#endregion` |
| `shape=""` | `rectangle`, `ellipse`, `text`, `line` |
| `connector=""` | `straight`, `elbow` |
| `effect=""` of a transition | `morph`, `crossfade`, `zoom`, `cut` |
| In `<reveal target="…"/>`, before `target` | `duration`, `easing`, and `xsi:nil`, `xsi:type`; `target` is not offered twice |
| Hover on `<entity>` | "The fields of an entity.", the documentation of the XSD, with a link to `lcl-1.0.xsd` |

### The setup

| Setting | On a document that names the XSD by the address | On a document that names no XSD |
|---|---|---|
| None | 404, nothing checked | Not checked |
| `xml.fileAssociations` with `"systemId": "packages/contracts/lcl-1.0.xsd"`, the guide's | Checked, the unknown element found at 6:4; the template as it is gives no diagnostic | Checked, `hexagon` found at 59:48 |
| The same with `${workspaceFolder}/packages/contracts/lcl-1.0.xsd` or an absolute path | Not run | Checked |
| `xml.catalogs` with a catalog that maps the address, by `uri` or `system`, or the namespace, by `uri`, to the file | Checked, by each of the three entries | Not run |

A catalog named by a path relative to the folder of the workspace was read; one named with
`${workspaceFolder}` was not, since the server itself does not expand the variable.

## How it was done

1.  Download the server, outside the repository:

    ```bash
    curl -fLO https://repo.eclipse.org/content/repositories/lemminx-releases/org/eclipse/lemminx/org.eclipse.lemminx/0.40.1/org.eclipse.lemminx-0.40.1-uber.jar
    ```

2.  Run the script with the server, the root of the repository and a work folder outside it:

    ```bash
    python3 -I docs/verification/2026-12-12-editor-checks-from-the-xsd/lemminx.py \
      "$SCRATCH/org.eclipse.lemminx-0.40.1-uber.jar" "$PWD" "$SCRATCH/lemminx"
    ```

    It writes `results.json` in the work folder and keeps the server's cache there, by
    `user.home` and `xml.server.workDir`.

The settings are sent as the extension sends them: in `initializationOptions.settings.xml`,
again by `workspace/didChangeConfiguration`, and in answer to `workspace/configuration`.
Validation by the schema is `always`. A diagnostic is taken once the server has published
nothing new for 3 seconds.

## What follows

[Write a document in XML](../guide/language/write-a-document-in-xml.md#have-an-editor-check-it-as-you-type)
now says that the address answers 404 until the repository is public and the XSD is on
`main`, and gives the association of the files as the setting that works today, for a
document of the studio or of `convert`; [the XML spelling](../reference/xml.md),
[Start a story from the home page](../guide/studio/start-a-story-from-the-home-page.md),
[the roadmap](../project/roadmap.md) and [the risks](../project/risks.md) say the same. The
templates keep the address, which is right once it answers: a new document is written in
any folder, where a relative path would name nothing.
