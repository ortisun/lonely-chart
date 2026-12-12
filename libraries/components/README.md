# Component libraries

The official libraries of components, each a folder with one LCL document, `library.lcl.xml`,
written in XML, the primary spelling of LCL, that holds only `document`, with the library's
version, and `components`. A document imports
a library by name and names its components with the import's alias, as `networking.packet`
([Use a component from a library](../../docs/guide/language/use-a-library.md)).

The compiler includes these files when it is built, so an import reads no file and gives the
same answer on the command line and in a browser
([decision record 12](../../docs/architecture/decisions/0012-an-import-resolves-to-an-official-library-compiled-into-the-compiler.md)). A new library is added to `lcl::library::OFFICIAL` in `crates/lcl/src/library.rs`
and to [the reference of the libraries](../../docs/reference/libraries.md), which a test
compares with the compiler.

| Library | Version | What it holds | Needed by |
|---|---|---|---|
| [`kubernetes/`](kubernetes/README.md) | 0.1.1 | The Pod with its phases, and the container with the states the kubelet reports | Kubernetes Internals |
| [`networking/`](networking/README.md) | 0.1.1 | The packet that gains and loses headers | The OSI Model |

## The checks

*   `make content` validates and format-checks every document under `libraries/`.
*   A test of `crates/lcl` refuses a library with a diagnostic, with a key other than
    `document` and `components`, without a version, or whose `id` is not the last part of
    its name.

## Versions

Each library carries its own version, by
[Semantic Versioning](https://semver.org/spec/v2.0.0.html). While the major number is 0, a
change that removes or renames a component or a state, or removes a transition, raises the
minor number; an addition or a correction of a text raises the patch number. Its README
records each version in its history.

## License

The libraries are dedicated to the public domain with
[CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/)
([decision record 9](../../docs/architecture/decisions/0009-the-product-is-open-source-under-the-mit-license.md)).
