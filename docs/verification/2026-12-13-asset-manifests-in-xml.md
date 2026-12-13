---
title: "The asset manifests in XML"
type: record
area: verification
date: 2026-12-13
---

# The asset manifests in XML

**Date:** 2026-12-13.

**What was run:** the branch `feature/xml-asset-manifests`, cut from `develop` at 0c05155,
against the same commit before the change:

*   a temporary example of `crates/lcl`, built for release, that read each official set five
    times, the manifest alone and the whole set with its drawings, and kept the best time;
*   `lcl::assets::bundle` for each set, its size, and its size through `gzip -9`;
*   a script in Node 26.13.1 that gave each bundle to a new compiler from the WebAssembly
    module nine times and kept the median of `provideSet`. Before the change it used the module
    of 0c05155 and the folders of YAML. After, it used the module this branch builds and the
    folders of XML;
*   the build script of `crates/lcl`, timed by a temporary timer, the best of ten runs, for the
    native target and for `wasm32-unknown-unknown`;
*   `tools/check_content.py` with the four pages of reference, as `make assets` runs it, twice
    on a copy of 0c05155 and twice on the branch;
*   `xmllint --noout --nonet --schema packages/contracts/asset-manifest-1.0.xsd` on every
    `manifest.xml` of the repository;
*   a dump of every asset of every set, as the compiler reads it, from the manifests of YAML
    and from those of XML.

The temporary example and timer were removed before the commit.

**On what:** an Apple M3 Max with macOS 25.6, Rust 1.98.0, Python 3.14.3 and libxml 2.9.13.

**The result: the seven manifests in XML read into the same assets, byte for byte. The
compiler reads the manifest of the logos in 7.1 ms instead of 18.2 ms, the module reads its
bundle in 223 ms instead of 245 ms, and `make assets` takes 0.6 s instead of 6.1 s. The
bundle of the logos is 9% smaller, and the build script stays about 20 ms.**

**What it does not cover:**

*   The studio's asset drawer was not opened again. Its first opening fetches every bundle,
    and the bundles are read faster, so it was not expected to be slower.
*   The times are of one machine and were not repeated on another.
*   Validation by `xmllint` proves the XSD agrees with the files. That the XSD refuses what the
    compiler refuses is proved by the 40 refused manifests of the tests of
    `crates/lcl/src/assets/manifest/tests.rs`, not here.

## The figures

What the compiler takes to read each set, natively, in a release build:

| Set | Manifest, YAML | Manifest, XML | Read alone, YAML | Read alone, XML | Whole set, YAML | Whole set, XML |
|---|---|---|---|---|---|---|
| `annotations` | 983 B | 1,247 B | 0.05 ms | 0.02 ms | 0.14 ms | 0.07 ms |
| `badges` | 210,569 B | 210,436 B | 5.73 ms | 3.56 ms | 6.92 ms | 3.54 ms |
| `icons` | 265,507 B | 246,365 B | 6.83 ms | 3.73 ms | 27.44 ms | 23.55 ms |
| `infrastructure` | 777 B | 1,054 B | 0.02 ms | 0.02 ms | 0.14 ms | 0.14 ms |
| `logos` | 925,656 B | 379,616 B | 18.18 ms | 7.07 ms | 165.12 ms | 155.93 ms |
| `messaging` | 1,075 B | 1,323 B | 0.02 ms | 0.02 ms | 0.23 ms | 0.25 ms |
| `shapes` | 1,254 B | 1,505 B | 0.02 ms | 0.02 ms | 0.06 ms | 0.06 ms |

The manifest of the logos shrinks to 41% because its YAML quoted every value and wrote
`trademark: true` on each of its 3,477 lines. The XML writes neither: the element `<logo>` says
it. The manifest of a small set grows by about 260 bytes, for the declaration and the
namespaces. A whole set is mostly its drawings, so it gains less than its manifest does.

The bundles of the asset sets, as `serve` gives them, and the time the module takes to read
one:

| Set | Bundle, YAML | Bundle, XML | gzip, YAML | gzip, XML | `provideSet`, YAML | `provideSet`, XML |
|---|---|---|---|---|---|---|
| `annotations` | 3,967 B | 4,102 B | 910 B | 975 B | | |
| `badges` | 235,287 B | 235,297 B | 53,200 B | 53,385 B | 8.6 to 9.1 ms | 5.3 to 5.6 ms |
| `icons` | 931,857 B | 919,691 B | 111,856 B | 110,983 B | 44.6 to 46.1 ms | 36.4 to 36.6 ms |
| `infrastructure` | 6,877 B | 7,020 B | 1,593 B | 1,665 B | | |
| `logos` | 6,106,876 B | 5,553,705 B | 2,299,773 B | 2,090,579 B | 242.0 to 245.2 ms | 221.7 to 224.3 ms |
| `messaging` | 12,762 B | 12,879 B | 3,586 B | 3,625 B | | |
| `shapes` | 4,781 B | 4,913 B | 948 B | 1,001 B | | |

The sizes before were measured again on 0c05155 and equal those of
[the note of 2026-12-12](2026-12-12-asset-sets-loaded-on-demand.md) and
[the note of the logos](2026-12-12-product-logos.md). Their sizes in gzip are taken from those
notes. Each range of `provideSet` is three runs of the median of nine, and the
small sets were not timed. The bundle drops the comments, `xsi:schemaLocation` and the
attributes `sha256`, `source` and `author`.

The build and the checks:

| Measure | YAML | XML |
|---|---|---|
| Build script of `crates/lcl`, native | 16.6 ms | 21.3 ms |
| Build script of `crates/lcl`, `wasm32` | 11.1 ms | 10.1 ms |
| `tools/check_content.py`, as `make assets` runs it | 6.13 and 6.24 s | 0.60 and 0.61 s |
| Of which ruamel.yaml read the three large manifests | 1.83 s: badges 345 ms, icons 572 ms, logos 909 ms | Not used |
| `xmllint` on the eight `manifest.xml` of the repository | | 0.06 s |
| The WebAssembly module of the compiler | 1,127,682 B, 373,657 B in gzip | 1,151,115 B, 381,967 B in gzip |

The build script is 4.7 ms slower natively. It now writes the compiled form of each manifest
by scanning its tags, where it used to drop lines of YAML. For `wasm32` it compiles in only
the name and version, read from the root's attributes. The module grows by 23 KB, 8 KB in
gzip, because it now carries the reader of a manifest in XML beside the reader of YAML.

## How it was done

1.  The reader of YAML was first moved into `lcl::assets::manifest` unchanged. A dump of every
    asset of every set, `format!("{:#?}", set.assets())`, was taken before and after the move
    and compared: equal.
2.  `tools/asset_manifest.py convert` wrote each `manifest.xml`, read it back, and compared it
    with the YAML before removing the YAML. The dump taken from the manifests of XML was equal,
    byte for byte, to the one from YAML for all seven sets.
3.  Each time was taken in a release build. The native times are the best of five, the module's
    the median of nine.
4.  `make xml` and `make assets` passed on the branch, and `tools/test_check_content.py`,
    `tools/test_asset_manifest.py` and the tests of `crates/lcl` cover each refusal.

## What follows

*   [The asset sets](../reference/assets.md#how-a-set-reaches-the-compiler) gives the sizes of
    the bundles in XML.
*   [Decision record 45](../architecture/decisions/0045-the-manifest-of-an-asset-set-is-xml-checked-by-an-xsd-of-its-own.md)
    gives the times of `make assets` and of the manifest of the logos.
*   No version of a set changes. The assets the compiler reads are the same.
