# lonely-chart

> Make the complex intuitive. Don't just present. Make people understand.

lonely-chart is a tool for explaining complex things: a software system, a protocol, a
derivation, a market. An author describes the subject once, in one model, and tells it as a
story in which the same thing keeps its identity across diagrams, screenshots, code and
equations.

**State: milestone 1, the language and the player.** The compiler of LCL is built, with the transactions
that will edit a document for the studio ([the compiler](docs/architecture/compiler.md)).
`lonely-chart validate`
checks documents with it ([Check a document](docs/guide/language/check-a-document.md)), and
`lonely-chart fmt` writes them in the canonical form
([Format a document](docs/guide/language/format-a-document.md)), and `lonely-chart build`
writes the plan that the player plays in a browser
([Build a plan](docs/guide/language/build-a-plan.md),
[Play a story](docs/guide/player/play-a-story.md)). `lonely-chart build --html` also writes
the offline file, one HTML page that plays the story with no server and no network
([Share a story as one file](docs/guide/player/share-a-story-as-one-file.md)). `lonely-chart serve`
plays the documents of a folder while you write them
([Preview a folder with serve](docs/guide/player/preview-a-folder-with-serve.md)). The same
compiler also runs in a browser through WebAssembly, with the same answer
([Compile in the browser](docs/guide/language/compile-in-the-browser.md)). A document
imports components from the official libraries of `libraries/components/`, the first being
`networking` ([Use a component from a library](docs/guide/language/use-a-library.md)), and
the asset sets of `libraries/assets/` hold shapes and annotations for the studio to come
([Add an asset to a set](docs/guide/libraries/add-an-asset.md)). The studio is not built yet.

| To learn | Read |
|---|---|
| What the product is | [The product](docs/overview/product.md) |
| What was asked, and the analysis of it | [The master prompt](docs/project/briefs/2026-12-10-the-master-product-and-engineering-prompt.md) and [its review](docs/project/briefs/2026-12-10-review-of-the-master-prompt.md) |
| How it is to be built | [The architecture](docs/architecture/architecture.md) and [the monorepo](docs/architecture/monorepo.md) |
| In what order | [The roadmap](docs/project/roadmap.md) and [the risks](docs/project/risks.md) |
| What is decided and what waits for the owner | [The decision records](docs/architecture/decisions/README.md) |
| How to contribute | [The development guide](docs/contributing/development.md) |

All documents: [docs/README.md](docs/README.md).

## License

The code and the documents are under the [MIT license](LICENSE). The project's own content
under `libraries/` and `examples/` is dedicated to the public domain with CC0 1.0.
