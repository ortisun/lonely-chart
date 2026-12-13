---
title: "0045: The manifest of an asset set is XML, checked by an XSD of its own"
type: decision
area: architecture
number: 45
status: accepted
date: 2026-12-13
---

# 0045: The manifest of an asset set is XML, checked by an XSD of its own

Status: accepted on 2026-12-13. The owner asked for the step that
[decision record 43](0043-every-file-of-lcl-is-written-in-xml-and-checked-by-a-generated-xsd.md)
left on the roadmap: move the asset manifests to XML, with an XSD of their own, a test against
drift and a check by `xmllint`, YAML still read. The agent that built it made the choices below,
under [the owner's delegation](../../project/briefs/2026-12-11-the-owner-delegates-the-pending-decisions.md).
Record 43 holds. This record settles what it left open for the manifests.

**Context.** Each folder of `libraries/assets/` held a `manifest.yaml`. It gave the set's name,
version and license, and one entry for each asset. `crates/lcl/build.rs` compiled it into the
native binary, `lcl::assets` read it, and `make assets` (`tools/check_content.py`) checked it
against the files with ruamel.yaml. The importers in `tools/` wrote it, and the showroom and the
notices of a built page read it with regular expressions. The bundle of an asset set of
[decision record 42](0042-asset-sets-reach-the-browser-as-bundles-loaded-on-demand.md) carried
its text. Record 43 decided that a kind of file that is not a document of LCL gets an XSD of its
own, generated from a definition in Rust, in a namespace that carries its version. The manifests
of badges and logos have 3,537 and 3,477 entries, and `make assets` took 6.1 s, of which ruamel
spent 1.8 s reading them.

**Problem.** The format had to be fixed before any file was converted, because a manifest is
public. The questions were these:

*   What the file is called, and which namespace and version it has.
*   How an entry says what kind of asset it is: a drawing, a badge or a logo.
*   How tags are written.
*   What the XSD can refuse, and what is left to `make assets`.
*   How strict the compiler's reader is.
*   What a folder that holds both spellings means.
*   Whether the sets change version because the text of their manifests changes.

**Decision.** The manifest of a set is `manifest.xml`, one element `<manifest>` in the
namespace `https://github.com/ortisun/lonely-chart/asset-manifest/1.0`. The attributes `set`,
`version` and `license` give the set's name, version and license.

*   **The element of an entry names its kind.** A drawing is `<asset>`. The mark of a product
    in a set of the project's licenses is an `<asset>` with a child `<mark>` that gives `owner`,
    `color` and `guidelines`. A badge is `<badge>`. A logo of `lonely-chart/logos` is `<logo>`.
    A manifest holds entries of one kind.
*   **Every value is an attribute.** Tags are one attribute of words separated by spaces, an
    `xs:list`, and an entry is one line.
*   **The XSD is generated.** `lcl::assets::manifest::xsd` writes it from the one definition
    the compiler's reader uses, and it is committed as
    `packages/contracts/asset-manifest-1.0.xsd`. A test fails when the two differ, and
    `make xml` and continuous integration validate every `manifest.xml` with `xmllint`.
*   **The XSD says everything that XSD 1.0 can say:**
    *   which attributes each element has, and which are required;
    *   the forms of a name, a version, an id, a file, a tag, a sum, a color and an address;
    *   a license from the allowed list, except a logo's, which is any SPDX identifier;
    *   ids unique, and files unique.
*   **What only `make assets` checks:** the files, their sums and drawings, the folder of
    trademarks, the attribution of a license `CC-BY-*`, and that an asset from outside records
    its `source` and `author`.
*   **The compiler's reader is as strict as the XSD,** with two differences. It does not ask
    for `sha256`, `source` and `author`, which the compiled form drops. It refuses a namespace
    prefix other than `xsi`, which XSD would take.
*   **A `manifest.yaml` is still read,** by the build script, by `provide` and by
    `make assets`.
*   **A folder that holds both spellings is refused** by the build, the check, the showroom
    and the bundles of `packages/compiler`.
*   **The versions of the sets stay at 0.1.0.**

**Alternatives.**

*   *Keep `kind` and `trademark` as attributes of one element `<asset>`.* That is closer to
    the YAML, but the XSD could not tell the license of a drawing, which must be allowed, from
    that of a logo, which is anything Simple Icons records. A badge would also take a `file`,
    and a mark would not need its `color`. One element for each kind lets the XSD say each.
*   *Tags as child elements.* An entry would take five or ten lines instead of one. The
    manifests of badges and logos would triple in size and lose the line-per-entry diff that
    review relies on. An `xs:list` is checked as well.
*   *Put the manifests in the XSD of LCL, with a second root.* Record 43 refused it: a manifest
    would validate as a document, and the two formats would share a version they do not share.
*   *Prefer `manifest.xml` when both exist.* That choice is silent, as record 43 says of a
    library, and the file edited last may be the YAML one.
*   *Raise every set to 0.1.1, as record 43 raised the libraries.* A library's text is locked
    by its SHA-256 in a bundle of a story (`LCL-R030`), so a new text needed a new version.
    Nothing locks the text of a manifest. A `.lcpkg` locks libraries only. The bundle of an
    asset set is checked by name and version, and the module reads a YAML one as before. The
    drawings and the assets the compiler reads are byte for byte the same, which a dump of
    every set confirmed. A new version would claim a change that a document cannot see.
*   *Leave the reader of the compiler loose and rely on the XSD.* The native build and a
    bundle sent to the module are not checked by `xmllint`, so the reader is the only check
    there.

**Consequences.**

*   Reading a manifest is faster. `make assets` takes 0.6 s instead of 6.1 s, and needs
    ruamel.yaml only for a manifest of YAML. The compiler reads the manifest of the logos in
    7.1 ms instead of 18.2 ms. The bundle of the logos is 9% smaller
    ([the note](../../verification/2026-12-13-asset-manifests-in-xml.md)).
*   The compiler's WebAssembly module carries the reader of a manifest and grows by 23 KB,
    8 KB in gzip.
*   An editor that reads `xsi:schemaLocation` checks a manifest as it is typed.
*   A new attribute of an entry is a change of the definition in
    `crates/lcl/src/assets/manifest.rs`, the XSD written again, and
    `tools/asset_manifest.py`, whose test compares its names with the XSD. A change that a
    manifest of 1.0 cannot read is a new namespace, `asset-manifest/2.0`.
*   `tools/asset_manifest.py convert <folder>` converts a set of YAML, and refuses to when the
    XML would read differently.
