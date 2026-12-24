# lonely-chart

> Make the complex intuitive. Don't just present. Make people understand.

lonely-chart is a tool for explaining complex things: a software system, a protocol, a
derivation, a market. You describe the subject once, in one model, and tell it as a story in
which the same thing keeps its identity across diagrams, screenshots, code and equations. A
viewer follows the story at their own pace, stops on any moment, looks closer at a detail,
and comes back to where they were.

This page is the front door of the documentation: what lonely-chart is, what works today,
how to try it in a few minutes, and where to read next.

![The player in the light theme, playing the OSI model: two stacks of seven layers, the sender's Transport layer outlined, and the message "TCP | DATA" beside it. The outline on the right lists what is shown and what this scene did, and the controls run along the bottom.](docs/assets/player/osi-model-light.jpg)

*The player at the third scene of the OSI Model, the first golden presentation: the message
has gone down to the transport layer of the sender and gained its TCP header.*

## What works today

lonely-chart is in milestone 1 of [the roadmap](docs/project/roadmap.md), "a story plays
from text". What is listed here is built and tested; the rest of the plan is not, and each
page says so where it describes something that is not.

| You want to | You use | Read |
|---|---|---|
| Write a story as text | A document of LCL, the Lonely Chart Language | [The product](docs/overview/product.md) |
| Check a document and learn what is wrong, where, and what to do | `lonely-chart validate` | [Check a document](docs/guide/language/check-a-document.md) |
| Write a document in its one canonical form | `lonely-chart fmt` | [Format a document](docs/guide/language/format-a-document.md) |
| Use a ready-made component, such as a network packet | An import of an official library | [Use a component from a library](docs/guide/language/use-a-library.md) |
| Compile a document into what the player plays | `lonely-chart build` | [Build a plan](docs/guide/language/build-a-plan.md) |
| Play a story, pause it, go backward, change the speed, take a choice, explore an entity | The player, in a browser | [Play a story](docs/guide/player/play-a-story.md) |
| See your documents play while you write them | `lonely-chart serve` | [Preview a folder with serve](docs/guide/player/preview-a-folder-with-serve.md) |
| Give a story to someone who has only a browser | `lonely-chart build --html`, one offline file | [Share a story as one file](docs/guide/player/share-a-story-as-one-file.md) |
| Save what the player shows as an SVG, a PNG or a PDF | **Export frame** in the player | [Export a frame](docs/guide/player/export-a-frame.md) |
| Move a story and its files to another machine, checked for anything missing or changed | `lonely-chart build --package`, then `unpack` | [Move a story to another machine](docs/guide/language/move-a-story-to-another-machine.md) |
| Have an agent write a story about a subject, review one, or name the parts of one discovered from code | The kit for agents, `apps/agent-kit/`, and `lonely-chart mcp` | [Write a story with an agent](docs/guide/language/write-a-story-with-an-agent.md) |
| Run the compiler inside a web page | `@lonely-chart/compiler`, through WebAssembly | [Compile in the browser](docs/guide/language/compile-in-the-browser.md) |
| Animate shapes, plots, formulas and solids from a program, as in Manim | The animation engine and the page of timelines | [Animate with a timeline](docs/guide/engine/animate-with-a-timeline.md) |
| See every example and capability at once, and play any of them | The showroom of the player | [Browse the showroom](docs/guide/player/browse-the-showroom.md) |
| Add a shape or an annotation to the asset bank | An asset set of `libraries/assets/` | [Add an asset to a set](docs/guide/libraries/add-an-asset.md) |

The studio, where a story is made on a canvas without writing text, is milestone 2. Its
shell is built: `lonely-chart serve` carries it, and it opens a document of the folder, draws
its first scene, counts its problems and follows the file as you save
([Open a document in the studio](docs/guide/studio/open-a-document-in-the-studio.md)). Editing
in it is not built yet.

## Try it

You need a clone of this repository, `rustup` for Rust, and Node 22 or later with pnpm
([the development guide](docs/contributing/development.md#set-up-the-repository) installs
each). From the root of the clone:

```bash
cargo run -q -p lonely-chart -- validate examples/golden/osi-model
```

```text
Checked 1 file: no problems.
```

Build its plan and its offline file:

```bash
cargo run -q -p lonely-chart -- build --html examples/golden/osi-model
```

```text
Wrote `examples/golden/osi-model/document.plan.json`.
Wrote `examples/golden/osi-model/document.html`.
Checked 1 file: no problems. Built 1 plan.
```

Open `examples/golden/osi-model/document.html` in a browser: the story plays with no server
and no network. To play it from the development server of the player instead, and to see
the timelines of the animation engine:

```bash
pnpm install
pnpm player
```

Then open one of these addresses:

| Address | What it shows |
|---|---|
| `http://127.0.0.1:5173/` | The showroom: every golden presentation, every timeline, a specimen of every capability of the animation engine, the controls of the studio in each state, every asset and the colors of both themes, each timeline playing in place |
| `http://127.0.0.1:5173/play.html?plan=/plans/examples/golden/osi-model/document.plan.json` | The OSI Model in the player |
| `http://127.0.0.1:5173/timelines.html` | The gallery of timelines: a square that becomes a circle, the theorem of Pythagoras by rearrangement, a camera that moves, an object that follows another, a secant that becomes a tangent, a formula expanded, solids, a network |

Space plays and pauses, the arrow keys go from step to step, R plays backward, and
`<` and `>` change the speed, in every player.

The showroom is also one offline file, which opens with a double click and needs no server
and no network:

```bash
pnpm showroom
```

```text
Wrote showroom.html: 10.9 MiB. Open it in a browser.
```

A pass through the whole showroom, with each of its 74 tiles that play, the 8 timelines of the
gallery and the 66 specimens of the engine, played to its end, a row at a time, then the
components, the assets and the colors of the themes. It was recorded from `showroom.html`
in Chrome on 2026-12-12 and lasts 4 minutes 31 seconds:

![A pass through the showroom in the light theme. It opens on the title and the two golden presentations, then stops at each row of tiles and plays them: the timelines of the gallery, such as a square that becomes a circle and the theorem of Pythagoras, then the specimens of the animation engine area by area, from geometry and text to vector fields, TeX, solids and plots. It ends on the components with their states, the asset sets and the color tokens of both themes.](docs/assets/showroom/showroom-tour.gif)

## How it fits together

A document is text. The compiler turns it into a plan, and the player plays the plan: it
asks the runtime for the frame at the current time, and the renderer draws that frame as
SVG. A timeline of the animation engine takes the other way in, as a program, and gives the
same kind of frame to the same renderer and the same clock.

```mermaid
flowchart LR
    doc["document.lcl<br/>(the model and its stories)"] -- "lonely-chart build" --> plan["document.plan.json"]
    program["a program of objects<br/>and animations"] -- "record" --> timeline["a timeline"]
    subgraph browser["in the browser"]
        plan --> runtime["the runtime<br/>frame at a time"]
        timeline --> runtime
        runtime --> renderer["the SVG renderer<br/>in the light or dark theme"]
        clock["the player's one clock<br/>and its controls"] -- "time" --> runtime
    end
    renderer --> canvas["the canvas"]
    runtime --> words["the outline and the words<br/>read by a screen reader"]
```

The diagram shows the two ways a picture reaches the canvas, and that they meet in one
runtime, one renderer and one clock. Why it is built this way is in
[the architecture](docs/architecture/architecture.md).

## Read the documentation

The documents are ordered by what you came to do. All of them are listed in
[docs/README.md](docs/README.md).

| You want to | Start with |
|---|---|
| Understand what the product is for and what defines done | [The product](docs/overview/product.md) |
| Use a part of it, step by step, with real output | [The guide](docs/guide/README.md): [the language](docs/guide/language/README.md), [the player](docs/guide/player/README.md), [the animation engine](docs/guide/engine/README.md), [the libraries](docs/guide/libraries/README.md) |
| Look up a command, a key, a function or a diagnostic | [The reference](docs/reference/README.md): [commands](docs/reference/commands.md), [the plan](docs/reference/plan.md), [the player](docs/reference/player.md), [the animation engine](docs/reference/engine.md), [diagnostics](docs/reference/diagnostics.md), [the glossary](docs/reference/glossary.md) |
| Know how it is built and why | [The architecture](docs/architecture/README.md): [the compiler](docs/architecture/compiler.md), [the runtime and the player](docs/architecture/runtime-and-player.md), [the animation engine](docs/architecture/animation-engine.md), [the threat model](docs/architecture/threat-model.md) |
| See what was decided, and what waits for the owner | [The decision records](docs/architecture/decisions/README.md) and [the designs](docs/architecture/designs/README.md) |
| See what was measured, and how | [The verification notes](docs/verification/README.md) |
| Know what comes next | [The roadmap](docs/project/roadmap.md) and [the risks](docs/project/risks.md) |
| Release a version | [Release a version](docs/operations/release.md) |
| Contribute | [The development guide](docs/contributing/development.md) and [the documentation standard](docs/contributing/documentation-standard.md) |

## The rules it keeps

Seven rules shape every part, each with its reason in
[the architecture](docs/architecture/architecture.md#the-rules):

1.  **Transactions are the only way to change a document**, so undo, review and
    collaboration work on one unit.
2.  **Identity belongs to the model**: an entity keeps one identifier in every view, which
    is how a morph shows that two shapes are the same thing.
3.  **One clock**: the same plan and the same time always give the same frame, so seeking,
    playing backward and visual tests are reliable.
4.  **A document contains no code.**
5.  **Foreign content is untrusted**: SVG, archives, packages and text from a repository are
    checked and limited before they are used.
6.  **Nothing is discarded silently.**
7.  **Modules are few until a boundary is proven.**

## Contribute

One owner builds lonely-chart with agents. Work happens on `feature/<subject>` branches cut
from `develop`, with [Conventional Commits](docs/contributing/development.md#the-commit-messages),
and a feature is done when its documents are written in the same branch
([the documentation standard](docs/contributing/documentation-standard.md#what-a-change-documents)).
Run the checks of continuous integration before a commit:

```bash
make hooks   # once: the hook that checks commit messages
make check
```

## License

The code and the documents are under the [MIT license](LICENSE). The project's own content
under `libraries/` and `examples/` is dedicated to the public domain with CC0 1.0
([decision record 9](docs/architecture/decisions/0009-the-product-is-open-source-under-the-mit-license.md)).
