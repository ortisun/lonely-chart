---
title: "Glossary"
type: reference
area: reference
date: 2026-12-10
summary: "The words of lonely-chart, each with one meaning, in alphabetical order."
---

# Glossary

Each word of the project has one meaning, given here. The pages use these words and no
synonyms for them. The entries are in alphabetical order.

| Word | Meaning |
|---|---|
| Action | One step of a scene: reveal, spotlight, transition, set a state. Actions run in sequence unless grouped to run together. |
| Adapter | A plugin that brings a foreign diagram or drawing into a document. An ingested adapter turns it into scene nodes. A hosted adapter runs the foreign editor in an isolated frame. |
| Alias | The name a document gives an import, with `as` or, without it, the part of the library's name after the last `/`. A component of the library is named with it, as `networking.packet`. An alias is an identifier of the document ([Use a component from a library](../guide/language/use-a-library.md)). |
| Animation | In the animation engine, a change to objects over a time, as a function of a progress from 0 to 1 shaped by a rate function, such as `create`, `transform` or `fadeOut`. Not an action of a scene ([the animation engine](../architecture/animation-engine.md)). |
| Animation engine | The part of the runtime that records a program of objects and animations, after Manim, into a timeline that gives the frame at any time ([the animation engine](../architecture/animation-engine.md)). |
| Annotation | A mark that points at, groups or judges what a scene shows: a callout, a brace, a ring, a check. The set `lonely-chart/annotations` holds the first ones ([the asset sets](assets.md)). |
| Appearance | One showing of an entity inside one view. The same entity has an appearance in each view that shows it. |
| Asset | A file an author places in a story: a shape, an image, an icon, a sound, an animation. Every asset has a manifest entry with its license and checksum. A document places a drawing of an imported set with `asset: <alias>.<id>` on an appearance of a canvas view ([the asset sets](assets.md), [Place an asset on a canvas](../guide/language/place-an-asset.md)). |
| Asset drawer | The panel of the studio, opened by **Assets** in the top bar, that shows the drawings of the official asset sets, finds them by a word, and places one on the canvas with a press or a drag, writing the import, the box and its reveal in one step of undo ([Place an asset from the drawer](../guide/studio/place-an-asset-from-the-drawer.md)). |
| Asset set | A folder of `libraries/assets/` with a manifest, a README and the files the manifest lists, versioned on its own, such as `lonely-chart/shapes` ([the asset sets](assets.md)). In a page, the compiler receives a set as the bundle of an asset set. |
| Bundle of an asset set | The JSON that gives the compiler in a page the drawings of one set: its name, its version, its manifest and its SVG files. `serve` gives it at `studio/sets/<folder>.json`, and an editable offline file carries those of its document ([how a set reaches the compiler](assets.md#how-a-set-reaches-the-compiler)). Not a bundle of a story, `.lcpkg`. |
| Automatic layout | The places the compiler gives the boxes of a canvas view that write no `at`: layers along their relations, in the direction the view's `layout` names, written into the plan as `placed` ([the compiler](../architecture/compiler.md#what-the-lowering-gives-the-player)). |
| Badge | A product's name, bold, in the theme's typeface, on the product's brand color, in a box as round as it is high, with the name in white or black, whichever reads on that color, such as `badges.postgresql`. It shows a product whose logo carries no license the project allows, and draws no logo, so its use is nominative. A badge without a color is drawn in the theme's colors. It takes no `stroke` (`LCL-R062`) ([the badge catalog](badge-catalog.md), [decision record 41](../architecture/decisions/0041-a-product-without-a-licensed-logo-is-named-by-a-badge.md)). |
| Basic key | One of the few keys of a part of a document that matter first, such as `title` of an entity or `at` of an appearance. The inspector shows them before the others, and an agent sets them first; the compiler's `describe` marks them ([the compiler in the browser](compiler.md#compilerdescribe)). |
| Autosave | The studio's write of the open document through `serve`, one second after the last edit, with the digest it last read, so a file changed on disk is never written over; while a change on disk meets text not yet saved, the person chooses whose text to keep ([the studio](studio.md#the-save-states)). |
| Backdrop | The parts of a Mermaid file that no appearance of the document names: drawn from the first frame of the view so the diagram reads whole, out of reach of actions, and not counted by the didactic pass. A backdrop link is drawn once both its ends are ([Draw a view from a Mermaid file](../guide/language/draw-a-view-from-a-mermaid-file.md)). |
| Binding | A property or a signal whose value is an expression, written after `=`, that reads signals and is worked out at the time of the frame. In the plan, the expression as written and its tree. In a document, it is what an updater of the animation engine becomes ([design 9](../architecture/designs/09-timelines-in-a-document.md)). |
| Black screen | The screen of a slide show that covers the story with `color.presentation.black` while the presenter talks, brought by B or `.` and lifted by any key; the white screen does the same with W or `,` ([Present a story](../guide/player/present-a-story.md#black-out-the-screen)). |
| Bundle | A story in one file, `<name>.lcpkg`, that `lonely-chart build --package` writes to move it to another machine: a ZIP of one strict form holding the manifest, the document, the files its views name and the libraries of the author's own it imports, checked whole before it is used ([Move a story to another machine](../guide/language/move-a-story-to-another-machine.md)). The bundle of a library holds the manifest and `library.lcl` alone. |
| Canonical form | The one way a document of LCL is written in its spelling: fields in the order of the schema, two spaces of indentation, and in YAML quotes only where needed. `lonely-chart fmt` writes it ([design 4](../architecture/designs/04-the-canonical-form.md), [the XML spelling](xml.md#the-mapping)). |
| Checkpoint | A point of a story whose full state the player can restore exactly. Every scene ends at one. |
| Chrome DevTools Protocol | The messages over a WebSocket by which a program drives Google Chrome: opens pages, runs scripts in them and hears what they report. The browser playthrough drives Chrome with it ([the runtime and the player](../architecture/runtime-and-player.md#the-browser-playthrough)). |
| Claim class | How strong a claim a record of evidence backs: `source-backed`, `test-backed`, `documented`, `inferred` or `unverified`, with `observed` to come for captures. Each kind of evidence takes only the classes it can show, and a player says a claim is cited as one, never that it is verified ([Cite the evidence behind a story](../guide/language/cite-evidence.md#choose-the-class-of-each-claim)). |
| Clear space | The room around a product mark, an eighth of its longer side, that the player keeps inside the mark's box, with or without a plate, so the mark keeps its size when the theme changes ([decision record 38](../architecture/decisions/0038-a-product-mark-is-drawn-as-its-owner-draws-it.md)). |
| Cloud icon | The icon a cloud publishes for one of its services, in `lonely-chart/aws`, `azure` or `gcp`, such as `aws.aws-lambda`: a trademark of its owner held outside the project's licenses, drawn in the colors of its file and named in its box's `text`, since it draws no name ([the catalog of the clouds' icons](cloud-catalog.md), [decision record 46](../architecture/decisions/0046-the-icons-of-the-clouds-and-the-logos-in-color-keep-their-owners-colors.md)). |
| Color of the theme | One of the twelve words a document may write for a color, such as `muted` or `blue`, drawn in the color of the theme the player shows. They are in `libraries/themes/colors.json`; another word is `LCL-S014` ([Build a plan](../guide/language/build-a-plan.md#color-an-appearance)). |
| Component | A reusable kind of entity with typed properties, ports, states and motion, defined in a library or in the document. Also called a smart component in the master prompt. |
| Conflict of a save | The state of the studio when the file changed on disk while the studio had text it had not saved, or when `serve` refused a write with `412`: "Not saved", and nothing is written until the person keeps their version or takes the file's ([Edit a document in code](../guide/studio/edit-a-document-in-code.md#when-the-file-changes-on-disk)). |
| Conversion | A document written in the other spelling by `lonely-chart convert`, with its comments, refused with `LCL-P026` unless both give the same diagnostics and plan ([Write a document in XML](../guide/language/write-a-document-in-xml.md#convert-a-document-between-xml-and-yaml)). |
| Design system | The controls of the studio, `packages/design-system`: buttons, tools, tooltips, menus, dialogs, fields, the save state, the count of problems, splitters and banners, in React with React Aria Components and read from the tokens ([the design system](../architecture/design-system.md)). |
| Design token | A named value of a theme, such as `color.accent` or `space.2`, in the format of the W3C Design Tokens Community Group; a control reads its CSS variable, `--lc-color-accent`, never a raw value ([the design system](design-system.md#the-tokens-as-css-variables)). |
| Diagram gallery | The folder `libraries/diagrams/`: one small, correct story for each notation the compiler reads, with its native file and its fidelity report, for an author to copy ([the diagram gallery](diagram-gallery.md)). |
| Diagnostic | What the compiler reports about a document: a stable code such as `LCL-S004`, a severity, a message, the span in the source, related spans and, when it is certain, a fix. |
| Didactic pass | The sixth pass of the compiler, which checks what a story teaches without a model: objectives covered, at most seven new things a scene, and nothing used before the viewer can see it. Its codes are `LCL-D`, and its findings are warnings and infos, never errors ([design 20](../architecture/designs/20-the-didactic-pass.md)). |
| Discovery | What `lonely-chart discover` does: a repository of TypeScript read, without running it or reading its comments, into a document with an entity for each exported function and class, a relation for each direct call, and records of evidence for the source, the operations and the tests, each `unverified` or `documented` ([Discover a repository](../guide/repository/discover-a-repository.md)). |
| Digest of a document | The length of a document's text and its 64-bit hash, such as `43-13f8d794fd4f608f`, which `serve` gives when it reads the document and asks for when it saves it, so that a save never overwrites what changed on disk since it was read ([commands, `serve`](commands.md#serve)). |
| Document | One LCL model with its views and stories. A document may be split across files and layers. |
| Drill-down | A change of view that comes closer to one thing: in a story, a morph into a view that shows it larger with its parts, as Kubernetes Internals goes from the cluster to a node and to a Pod; in the player, exploring an entity across the views that show it. |
| Drag threshold | How far, 3 pixels on screen, a press on the studio's canvas travels before it is a drag that moves and not a click that selects (`DRAG_THRESHOLD_PIXELS`, [the studio](studio.md#the-move)). |
| Entity | A thing the model describes: a service, a step, a packet, a variable. It has one identifier. |
| Evidence | A record that points at what supports a claim, in a repository the document declares: a symbol of the source, an operation of an interface description, a test or a written page, of kind `source`, `interface`, `test` or `document`, with a claim class. An entity or a relation cites it by its identifier ([decision record 32](../architecture/decisions/0032-a-story-cites-its-evidence-in-the-document.md)). |
| Excalidraw library | A `.excalidrawlib` file of drawings made in Excalidraw. `tools/import_excalidrawlib.py` turns one into a new asset set, each item drawn clean in the theme's color ([Import an Excalidraw library](../guide/libraries/import-an-excalidraw-library.md)). |
| Execution plan | What the compiler produces for the runtime: the timeline, the transitions, the bindings and the checkpoints of each story. |
| Exploration | `lonely-chart explore`: a repository's own tests run inside the sandbox of the operating system, and each record of the generated layer whose test passed becomes `test-backed`. Capturing screens is not built yet ([Explore a repository](../guide/repository/explore-a-repository.md)). |
| Export frame | The menu of the player that saves the frame on screen as an SVG, a PNG or a PDF, which the browser downloads ([Export a frame](../guide/player/export-a-frame.md)). |
| Exploring | The state of a viewer who left the story to look at one entity, its relations, its views and the evidence it cites. The story waits at the position left, and returning shows the same frame ([the player](player.md#exploring)). |
| Expression | A value written after `=` that reads numbers and signals with operators and the functions of a fixed list, typed, bounded in cost, and checked by the compiler ([the expressions](expressions.md)). |
| Fidelity report | What an adapter or an importer states about a foreign file: what it maps, what it preserves without understanding, what it cannot address. The importer of Excalidraw libraries writes one into the README of the set, a row for each item, and each reference of the diagram gallery keeps one as `fidelity.json`. |
| First steps | The checklist over a blank canvas in the studio: add your first thing, connect it to another, make it appear in a scene, each ticked from the document ([the studio](studio.md#the-first-steps)). |
| Fixture | A document in `tests/fixtures/` with the diagnostics the compiler must give for it. It says what done means before the code exists. A fixture is written in XML, `document.lcl.xml`, unless its subject is YAML, as a fixture kept in YAML ([the fixtures](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures)). |
| Fixture kept in YAML | One of the 13 language fixtures written as `document.lcl` because their subject is YAML itself: the layout of a hand-written file, scalars typed by their field, or an error that has no writing in XML, which the converter refuses to write. They keep the second spelling tested by documents written for it. |
| Frame | What the canvas shows at one position of a story or one time of a timeline: the camera, the background, each visible node with its shape, place, labels and opacity, and the marks of a timeline. The runtime computes it; the renderer draws it ([the runtime and the player](../architecture/runtime-and-player.md)). |
| Frame of a group | The line a group draws around its members, when it has `shape: rectangle`: their bounds with 20 units around them. It is drawn at the group's place among the appearances, and only while a member shows ([design 6](../architecture/designs/06-groups-and-pan.md)). |
| Fuzzer | A test that sends many documents made by mutating real ones through the compiler, to find an input that panics it, gives two answers, takes too long or that the formatter changes. `make fuzz` runs a long one ([the compiler, "The rules"](../architecture/compiler.md#the-rules)). |
| Distribute | To space three boxes or more selected on the studio's canvas evenly, across or down, keeping the two at the ends: Alt Shift with H or V ([the studio](studio.md#the-alignment)). |
| Home page | The studio's page without a document, at `/<secret>/studio/`: it starts a story from a template and lists the documents of the folder, the most recently changed first ([Start a story from the home page](../guide/studio/start-a-story-from-the-home-page.md)). |
| Import report | What the studio's home page says after it opens a bundle: the files that came in and their new folder, what did not, the errors of the story as this version reads it, or why the bundle was refused with nothing written ([the studio](studio.md#open-a-bundle)). |
| Kept colors | The colors written in the file of a drawing of a set whose manifest says `colors="kept"`, which the player draws each path in, whatever the theme. Such a drawing stands on a plate only where none of its colors has 1.5:1 against the canvas ([the asset sets](assets.md#the-sets-that-keep-their-owners-colors), [decision record 46](../architecture/decisions/0046-the-icons-of-the-clouds-and-the-logos-in-color-keep-their-owners-colors.md)). |
| Lane of a choice | In the storyboard, a row of cards under the scene that offers a choice: the scenes one way of the choice leads to, apart from the main path, ending with the scene it returns to ([Tell the story in the storyboard](../guide/studio/tell-the-story-in-the-storyboard.md#follow-the-lanes-of-a-choice)). |
| Moment of a scene | The time after one action of a scene, chosen in the inspector's "In this scene", which the studio's canvas draws; the studio's own, never written to the document ([Tell the story in the storyboard](../guide/studio/tell-the-story-in-the-storyboard.md#step-through-the-actions-of-a-scene)). |
| Sandbox | The confinement of the operating system in which a repository's code runs, Seatbelt on macOS or bubblewrap on Linux: it reads the system, the runtime and a copy of the repository, writes only the copy, and reaches no network but `localhost`. Without one, nothing runs ([decision record 36](../architecture/decisions/0036-a-repositorys-code-runs-only-inside-the-sandbox-of-the-operating-system.md)). |
| Storyboard | The region under the studio's canvas that shows the scenes of a story as cards, in order, each with its view, steps, length and problems; a card chosen is the scene the canvas shows, and Space, the arrows and Space move a scene ([Tell the story in the storyboard](../guide/studio/tell-the-story-in-the-storyboard.md)). |
| Template | A document a story starts from on the home page, from the library `lonely-chart/templates` in `libraries/templates/`; the studio writes it under the author's title into a new file ([the templates](studio.md#the-templates)). |
| Zoom of the canvas | How near the studio's canvas shows the scene, 100% being the whole camera of the scene as the player shows it; it and the pan are the studio's own, never written to the document ([the studio](studio.md#the-zoom-and-the-pan)). |
| Generated layer | A document a generator writes, such as `lonely-chart discover`, at `generated/<repository>.lcl.xml`, in XML, beside an author's document that names it under `generated`. The compiler composes the two into one document; the author never edits the layer ([Correct a generated story](../guide/repository/correct-a-generated-story.md)). |
| Golden presentation | One of the five stories that are the acceptance fixtures of the product. |
| Group | An appearance of a canvas that names other appearances of its view in `members`, so that an action takes them as one. A group has no place or size of its own; it may hold another group, an appearance may belong to several groups, and a group may draw a frame ([Build a plan](../guide/language/build-a-plan.md#group-appearances-and-follow-them-with-the-camera)). |
| Guide | A pink line the studio's canvas draws while a drag snaps: through the edges or centers the moved box shares with other boxes, or across two equal gaps, with a tick at each end ([the studio](studio.md#the-snap)). |
| Handle | One of the eight small squares on the outline of one box selected on the studio's canvas, at its corners and the middles of its sides: dragging one resizes the box, writing its `size` ([the studio](studio.md#the-resize)). The round handle above the outline turns the box, writing its `rotate` ([the studio](studio.md#the-turn)). |
| Icon | A drawing of the set `lonely-chart/icons`: one of the 1,430 technology icons of Tabler Icons, under MIT, such as `icons.database` or `icons.file-type-ts`, drawn in lines of the theme's color. Not a product's logo, which is a product mark ([the icon catalog](icon-catalog.md), [decision record 40](../architecture/decisions/0040-the-technology-icons-are-tablers-compiled-into-the-compiler.md)). |
| Identifier | The name of one thing of a document: lowercase letters from a to z, digits and hyphens, starting with a letter. An identifier names one thing across every kind, so a reference has one meaning. |
| Import | An entry of `imports` that brings one library, theme or asset set into a document: its name under `library`, `theme` or `assets`, the version the document is written for, and an optional alias. The resolution pass finds it and checks its version ([the libraries](libraries.md), [the asset sets](assets.md)). |
| History of the editor | The one list of what was edited in the studio, whatever surface made it: each entry holds its inverse, the selection before and after, and its origin ([the editor's core](../architecture/editor.md)). |
| Inspector | The region right of the studio's canvas that shows the properties of what is selected, or of the scene and of the action chosen in it, the basic keys first and the others under "Advanced", each value in the document's spelling; a field's edit is one step of undo ([Change properties in the inspector](../guide/studio/change-properties-in-the-inspector.md)). |
| Inverse | The transaction that undoes another, exactly: the splices that put back the bytes it replaced. Its own inverse is the edit again, so undo and redo are one operation. |
| Key | The name of a node of the canvas across frames and views: the identifier of its entity, otherwise of its relation, otherwise `<view>/<name>` for an annotation of one view. A morph matches nodes by key. A mark of a timeline has a key too: the `name` of its object, otherwise one given in the order objects come to the stage, with the place of an inner object added, as `axes/0/3`. |
| Keyboard cursor | The object of the canvas the keyboard is on, ringed with a dashed line while the canvas has the focus. The arrow keys move it to the nearest object; a screen reader says each one ([the player](player.md#the-canvas)). |
| Layer | A file that contributes to a document. A generated layer is one; the author's document reads it and corrects it with overrides ([decision record 34](../architecture/decisions/0034-an-authors-document-reads-a-generated-layer-and-overrides-it-by-id.md)). |
| LemMinX | The language server of XML of the Eclipse Foundation that the extension *XML* by Red Hat runs in Visual Studio Code: it validates and completes a document of LCL in XML from the XSD that `xsi:schemaLocation` or a setting names ([Write a document in XML](../guide/language/write-a-document-in-xml.md#have-an-editor-check-it-as-you-type)). |
| Letterbox | The black bands a slide show leaves around a canvas whose shape differs from the screen's, so the canvas is as large as the screen holds and never cropped ([Present a story](../guide/player/present-a-story.md)). |
| List of parts | A key whose value is parts of the document rather than one value, such as the `actions` of a scene or the `appearances` of a view. The inspector shows it as a row an item, each opened on its own fields with Move up, Move down, Copy and Remove, and **Edit as text**, which shows the whole key as its element of XML or its lines of YAML ([Change properties in the inspector](../guide/studio/change-properties-in-the-inspector.md#change-a-list-of-parts)). |
| LCL | Lonely Chart Language, the text form of a document, written in XML, the primary spelling, or in a subset of YAML ([the XML spelling](xml.md)). |
| Library | A versioned set of components, assets, themes or motions. A library of components is one LCL document, `library.lcl.xml` in XML or `library.lcl` in YAML, with only `document` and `components`; a set of assets has a manifest. |
| Library of the author's own | A library of components named `<owner>/<name>` with an owner other than `lonely-chart`, such as `acme/billing`, that lives in the folder of a story at `libraries/<owner>/<name>/library.lcl.xml` and is imported like an official one; its bundle, `library.lcpkg`, unpacks into another story's folder ([Make and share a library of your own](../guide/libraries/make-and-share-a-library.md)). |
| Logo | The mark of a product drawn by Simple Icons after its owner's drawing, in `lonely-chart/logos`, such as `logos.postgresql`: a trademark of its owner held outside the project's licenses, drawn in its brand color like any product mark, and named by the same identifier as the product's badge ([the logo catalog](logo-catalog.md), [decision record 44](../architecture/decisions/0044-the-logos-of-products-are-held-as-trademarks-outside-the-projects-licenses.md)). |
| Lockfile | What pins the exact version and checksum of everything a document imports. A bundle carries it as the `imports` of its manifest; a lockfile beside a document is not built. |
| Manifest | The `manifest.xml` of an asset set: its name, version and license, and one entry for each file or badge, an `<asset>`, a `<badge>` or a `<logo>`, with its title, tags and sha256 checksum. It is checked by its own XSD, `asset-manifest-1.0.xsd`, and `make assets` compares it with the files ([the manifest of an asset set](asset-manifest.md), [decision record 45](../architecture/decisions/0045-the-manifest-of-an-asset-set-is-xml-checked-by-an-xsd-of-its-own.md)). A set written before may hold a `manifest.yaml`, which is still read. The `manifest.yaml` of a bundle is its first file: every other file with its size and SHA-256, and each imported library locked to its version and the SHA-256 of its text ([decision record 27](../architecture/decisions/0027-a-bundle-is-a-strict-zip-checked-whole-before-use.md)). |
| Mark | What a frame of a timeline holds for the renderer: a path, a text or an image, with a key that is the same from frame to frame. A story gives nodes; a timeline gives marks ([the animation engine](../architecture/animation-engine.md)). Not a product mark. |
| Mermaid view | A view of kind `mermaid`, drawn from a Mermaid flowchart or sequence diagram that the compiler reads with its own subset reader; Mermaid itself never runs. Its appearances name parts of the file with `node` and `edge` ([design 23](../architecture/designs/23-mermaid-views.md)). |
| Mobject | An object of the animation engine, named as in Manim: points in space, a look, and objects inside it. A `VMobject` is a path of cubic Bézier curves with a fill and a stroke ([the animation engine](../architecture/animation-engine.md)). |
| Model | The part of a document that says what exists: entities and relations. |
| Namespace of LCL | `https://github.com/ortisun/lonely-chart/lcl/1.0`, the namespace of the root element `<lcl>` of a document in XML, whose last part is the version of the language; the data of a plugin is in `.../lcl/plugin/<name>` ([the XML spelling](xml.md#the-file)). |
| Nominative use | Naming another's product with its name to refer to it, which trademark law allows without the owner's license, as long as it takes no more than it needs and suggests no endorsement. A badge is nominative use: it writes the name, not the logo ([decision record 41](../architecture/decisions/0041-a-product-without-a-licensed-logo-is-named-by-a-badge.md)). |
| New thing | In the didactic pass, an entity or a relation of the model that a scene shows for the first time on every path to it. The relations of one label count once, and the entities of one component revealed in one action count once. A scene that shows more than seven gets `LCL-D004` ([design 20](../architecture/designs/20-the-didactic-pass.md)). |
| Nudge | A move of what is selected on the studio's canvas by an arrow key: 1 scene unit, or 10 with Shift, each one step of undo ([the studio](studio.md#the-move)). |
| Occurrence | One instance of a symbol inside a mathematical expression. |
| Official library | A library of components under `libraries/components/` that the compiler holds, compiled in, so that a document imports it with no file to read ([the libraries](libraries.md)). |
| Offline file | The page that `lonely-chart build --html` writes beside a plan, `<name>.html`: the player and that plan in one HTML file, which plays in a browser with no server and no network, and, unless written with `--play-only`, the text of its document and the compiler, so its source can be edited and saved as a new copy ([Edit a presentation](../guide/player/edit-a-presentation.md)). Not the bundle of `--package`, which carries sources between tools. |
| Outline | The text the player gives beside the canvas: the title of the scene, what is shown, and one sentence for each step that has started. A screen reader reads it. |
| Override | An item under `overrides` of an author's document that changes a generated object, named by its identifier, with only the keys it changes: an entity's `title` and `description`, a relation's `label`, a record's `note`, and an appearance's `text` and `hidden`. It wins over the generated value and deletes nothing. |
| Port | One of the four dots that a box of the studio's canvas shows under the pointer, or with the key A, outside the middles of its sides: a drag from one, dropped on another box, connects the two with a relation and its connector ([the studio](studio.md#the-connection)). |
| Package | The files a document can use: the folder of the document and the folders under it. A path stays inside it, and the compiler reaches its files only through the package it is given. |
| Paint | A color as an object of the animation engine names it: a token of the theme such as `token("category.blue")`, a CSS color, or a mix of two paints. The renderer resolves it with the theme it draws with ([the animation engine](../architecture/animation-engine.md)). |
| Pan | The action that moves the camera at the scale it has, so its targets come to its middle where they are when the pan ends. With the duration and easing of a move, the camera follows what moves ([the plan](plan.md#the-actions)). |
| Pass of the compiler | One step of the compiler: parse, schema, resolution, semantic or lowering. A pass runs only when the passes before it reported no error. The word "stage" belongs to the animation engine (stage of a timeline), so the compiler says "pass". See [the compiler](../architecture/compiler.md). |
| Part address | The name of a part of a Mermaid file, from its source: a node's or a participant's name, `from>to` for an edge or a message, and `from>to#n` for the n-th of several between the same two, counted in the order of the file. `edge` and `node` are written with it ([design 23](../architecture/designs/23-mermaid-views.md)). |
| Patch | What changed in the plan after a transaction, sent so that the player updates the parts that changed by their identifiers instead of building the scene again ([design 5](../architecture/designs/05-transactions.md)). |
| Path | In a transaction, the keys and identifiers that lead to a value, joined by `/`, such as `model/entities/pod/title`. Not to be confused with the path of a file a document uses, or with the scenes taken in a position. |
| Place | In an answer of the compiler in the browser, a point of the source counted three ways: `offset` in bytes, `index` in units of UTF-16 as a JavaScript string counts, and `line` and `column` as a person reads them ([the compiler in the browser](compiler.md#a-place)). |
| Plate | The rounded rectangle of the theme's text or canvas color that a product mark stands on where its owner's color has less than 3:1 against what is behind it, as Kafka's black on the dark canvas. The mark keeps its color; only what is behind it changes ([decision record 38](../architecture/decisions/0038-a-product-mark-is-drawn-as-its-owner-draws-it.md)). |
| Play-only file | An offline file written with `build --html --play-only`: the player and the plan, without the text of the document and the compiler, for an audience ([Share a story as one file](../guide/player/share-a-story-as-one-file.md)). |
| Player | The surface where a story is watched and explored, and, in `serve` and in an offline file, where its source is edited beside the stage ([Edit a presentation](../guide/player/edit-a-presentation.md)). |
| Position | A place in a story: the story, the scenes taken from its first scene, and the time in the last of them, in milliseconds. The same position always gives the same frame. |
| Product mark | The logo of a product or a company in an asset set, such as `messaging.kafka`: a trademark of its owner, written in its manifest as an `<asset>` with a `<mark>` that gives its `owner` and `color`, or in `lonely-chart/logos` as a `<logo>` with its `color`, and drawn as its owner publishes it, in the owner's color, never the theme's. It takes no `stroke` (`LCL-R061`). Not a mark of the animation engine ([decision record 38](../architecture/decisions/0038-a-product-mark-is-drawn-as-its-owner-draws-it.md)). |
| Project folder | The folder that holds the files of one or more documents. It is the storage of the product until Phase 4. |
| Provisional fixture | A named timeline of the gallery of the player, recorded and checked by `make check`, that stands for a golden presentation not written yet, so that a dependency may enter for it ([decision record 7](../architecture/decisions/0007-a-dependency-enters-when-a-golden-presentation-needs-it.md)). When that presentation is written it uses the dependency, or the dependency leaves. |
| Rate function | The function that shapes the progress of an animation, from 0 to 1, such as `smooth`, `linear` or `thereAndBack` ([the animation engine](../architecture/animation-engine.md)). |
| Reduced form | What the player plays instead of a transition when the viewer or the system asks for reduced motion: a cut, or a short crossfade that highlights what a morph would have moved. The compiler gives one for every transition. |
| Reference | A value that names a thing of the document by its identifier, such as `reveal: pod`, or through a view, such as `cluster/pod`. The resolution pass binds it to what it names. |
| Regeneration | Discovery run again over the generated layer it replaces, with `--regenerate`: identifiers stay with what they point at, what the author's documents name is kept while its code is gone, and what nobody names is dropped ([Correct a generated story](../guide/repository/correct-a-generated-story.md#regenerate-after-the-code-changes)). |
| Region of the studio | One of the areas of the studio that F6 and Shift F6 move between, such as the top bar, the code and the canvas; each takes the focus itself, so a screen reader names it ([the studio](studio.md#the-keys)). |
| Relation | A typed link between two entities, such as "triggers" or "verifies". |
| Repository | In a document, a repository its evidence points into, declared under `repositories` with an identifier and the full hash of the commit its claims were read at, as `revision`, and optionally its home page and the folder its paths start from ([Cite the evidence behind a story](../guide/language/cite-evidence.md#declare-the-repository)). |
| Route | The points of a connector between two boxes that automatic layout placed: an orthogonal line from the side of one box to the side of the other, around the boxes between, written into the plan as `route` ([the compiler](../architecture/compiler.md#what-the-lowering-gives-the-player)). |
| Runtime | The TypeScript package `@lonely-chart/visual-runtime`, which computes the state and the frame at a position from the plan alone, and records the timelines of the animation engine, with no clock of its own. |
| Sample repository | A small application in `examples/repositories/` that runs and tests itself, which the analyzers read: the payment platform, with two traps planted on purpose, a canary secret and an instruction to an agent ([design 26](../architecture/designs/26-from-a-repository-to-a-story.md)). |
| Scene | A unit of a story: a view, a camera position and a list of actions, with an optional title that a viewer reads as its name. |
| Scene description | The views of a document and their appearances, as the lowering pass gives them to the player: what can be drawn, before any action runs. |
| Scene graph | The retained tree of what the renderer draws, addressed by the identifiers of the model. |
| Schema | The rules of LCL for each part of a document: its keys, which of them are required, and the type of each value. The schema pass checks a document against it. |
| Selection | What is chosen in the studio, kept by the editor's core as paths of appearances, entities or relations: the cursor of the code selects one, a click, Shift and Tab on the canvas select one or more, the canvas outlines each thinly in `color.selection`, and the code selects the text of the last one clicked ([the studio](studio.md#the-selection)). |
| Session of the compiler | A document kept open in the compiler for a studio: its text, its tree and the last plan that compiled, edited by transactions whose splices count units of UTF-16 ([the compiler in the browser](compiler.md#the-session)). Not to be confused with the secret of a session of `serve`, or with a usability session. |
| Secret of a session | The 32 hexadecimal digits that start every address of a `lonely-chart serve` run, made anew at each start, so that a web page cannot guess the addresses of the server. |
| Signal | A named value of the model: an input with an initial value and a range, which an action `set` or a slider changes, or a value derived from others by an expression. A timeline in a document animates a signal where Manim animates a `ValueTracker` ([design 9](../architecture/designs/09-timelines-in-a-document.md)). |
| Showroom | The page that shows everything the product can do, at the root of the development server and as one offline file, `showroom.html`, written by `pnpm showroom`: every golden presentation, every timeline of the gallery, a specimen of every capability of the animation engine, every component with its states, every asset and the colors of both themes. Every creation or correction of what a person sees updates it ([Browse the showroom](../guide/player/browse-the-showroom.md)). |
| Slide show | The player presenting a story in full screen, or in the whole window when the browser refuses it, driven by the keys of PowerPoint's Slide Show, one scene a press of Next; started by **Present** (F5) or **From this scene** (Shift+F5) ([Present a story](../guide/player/present-a-story.md)). |
| Splice | The operation of a transaction that replaces a range of the text with other text, as a code editor sends what its author typed. Every inverse is made of splices. |
| Span | A place in the source of a document: a range of bytes, shown to a person as a line and a column counted in characters. Every diagnostic has one. |
| Specimen | A short timeline of the showroom that shows one capability of the animation engine and names, in `shows`, the exports of the engine it uses ([the player, "The showroom"](player.md#the-showroom)). |
| Spelling | One of the two ways a document of LCL is written: XML, the primary one, in a file `.lcl.xml`, or the subset of YAML, in a file `.lcl`. Both are read into the same syntax tree ([decision record 39](../architecture/decisions/0039-xml-is-the-primary-syntax-of-lcl-and-its-xsd-the-normative-contract.md)). A value has one meaning in both, and the inspector shows it as its document spells it: `760, 490` in XML, `[760, 490]` in YAML. |
| Spotlight | The action that points at its targets: they take the thick border of `color.spotlight`, and what it does not name is dimmed, its shape to half its opacity and its label to the muted color, so the label stays readable ([the player](../architecture/runtime-and-player.md#how-a-state-is-computed)). |
| Stale | Said of a record of evidence whose pointer no longer holds at the repository's revision. It keeps its class and gains `stale`, the last revision where it held, written by `discover --regenerate` when the author's document still needs the record ([decision record 34](../architecture/decisions/0034-an-authors-document-reads-a-generated-layer-and-overrides-it-by-id.md)). |
| Standard fonts of PDF | The 14 fonts every reader of PDF holds, such as Helvetica and Courier, which a PDF can use without carrying them. The PDF of **Export frame** draws its text with them, so it refuses a character they do not have ([the player](player.md#export-frame)). |
| Stage of a timeline | What a program of the animation engine writes on: `add`, `remove`, `play`, `wait`, sections and captions. What Manim calls a scene, renamed because a scene is a part of a story here ([the animation engine](../architecture/animation-engine.md)). |
| State of a surface | What a list, a panel or a canvas of the studio shows besides its content: an empty state that names the next action, a loading state shown only after 300 milliseconds, and an error state that says what failed and what to do ([the studio](studio.md#the-states-of-the-canvas)). |
| Step of a timeline | One `play` or one `wait` of a program of the animation engine, which keeps the state of every object when it starts and the animations it plays ([the animation engine](../architecture/animation-engine.md)). |
| Story | An ordered telling of a model for an audience: chapters, scenes, branches, objectives. A document may hold several. |
| Studio | The surface where a story is made: a page that `lonely-chart serve` carries inside the binary, at `/<secret>/studio/`. It opens a document, shows its code beside its first scene, counts its problems, saves what is typed in the code or moved on the canvas, and follows the file; the canvas selects and moves, and its other tools are not built yet ([the shell of the studio](../architecture/studio.md)). |
| Syntax tree | What the parse pass produces: the source, the tokens that cover every byte of it, and the nodes of its structure, the same for both spellings. Writing it back gives the source byte for byte. |
| Theme | A file of design tokens in `libraries/themes/`: the colors, type and strokes the player draws with. The light theme is the default; the dark one is used when the system asks for a dark appearance. Both have the same tokens ([the player](player.md#the-theme)). |
| Timeline | What `record` gives from a program of the animation engine: its steps, sections and words, and the frame at any time, always the same for the same time ([the animation engine](../architecture/animation-engine.md)). Not the timeline of an execution plan. |
| Transaction | An ordered list of operations on a document, applied whole or not at all, that keeps every byte it does not change and gives its inverse. The only way a document changes ([design 5](../architecture/designs/05-transactions.md)). |
| Twin of XML | The `document.lcl.xml` of fixture 02, committed beside its `document.lcl`, a fixture kept in YAML: the conversion of its YAML, comments included, which the conformance test of `crates/lcl/tests/xml.rs` holds to the same plan and diagnostics and `make xml` validates against the XSD ([the fixtures](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures)). |
| Updater | A function that sets an object of the animation engine at every frame from other objects or from the time. It sets and never adds, so a frame can be asked for at any time ([the animation engine](../architecture/animation-engine.md)). A document writes it as a binding. |
| Usability session | A person who has not seen the product does set tasks with it while thinking aloud, and a facilitator notes where they hesitate, err or give up, without helping ([Run the usability sessions](../operations/run-the-usability-sessions.md)). |
| Version of a read | What `serve` gives with a document for the studio's next read: the document's digest when it reads no file, and otherwise the digest, `+`, and the digest of the texts it reads, such as a Mermaid file, so a change of that file alone is seen ([commands, `serve`](commands.md#serve)). |
| View | One way of showing part of the model: a canvas, a diagram, an image with regions, an equation, a chart. |
| WebAssembly module | `lcl_wasm.wasm`, the compiler of LCL built for the browser by `crates/lcl-wasm` and loaded by `@lonely-chart/compiler`. It is the same code as the command line, so it gives the same answer ([the compiler in the browser](compiler.md)). |
| Worktree | A folder with a checkout of one branch, made by `git worktree add` and sharing the history of the repository. Every change is made in one of its own, `../lc-<subject>`, removed with its branch after the merge ([the development guide](../contributing/development.md#work-on-a-change)). |
| Written plan | A plan as JSON in the form of [decision record 10](../architecture/decisions/0010-the-compiled-plan-is-versioned-json-generated-from-the-rust-types.md), in a file `<name>.plan.json` that `lonely-chart build` writes, with a field `plan` for the version of its form ([the plan](plan.md)). |
| Written value | A value of an operation, `{"written": "..."}`, that holds the value of one field as the document's own spelling writes it, such as `600, 270` in XML; the compiler reads it by the type of the field at the path. What the inspector sends ([the compiler in the browser](compiler.md#an-operation)). |
| XSD | The XML Schema of LCL 1.0, `packages/contracts/lcl-1.0.xsd`: the normative contract of a document in XML for what XSD 1.0 can say, generated from the schema of the compiler. An editor reads it through `xsi:schemaLocation` ([the XML spelling](xml.md#the-xsd)). The manifest of an asset set has an XSD of its own, `asset-manifest-1.0.xsd` ([the manifest of an asset set](asset-manifest.md)). |

## History

| Date | What changed |
|---|---|
| 2026-12-13 | Fixture, Fixture kept in YAML and Twin of XML: the language fixtures are in XML, but 13 whose subject is YAML. |
| 2026-12-13 | List of parts. |
| 2026-12-13 | "Cloud icon" and "Kept colors", with `lonely-chart/aws`, `azure`, `gcp` and `brands` ([decision record 46](../architecture/decisions/0046-the-icons-of-the-clouds-and-the-logos-in-color-keep-their-owners-colors.md)). |
| 2026-12-13 | Manifest, Product mark and XSD: the manifest of an asset set is `manifest.xml`, with its own XSD ([decision record 45](../architecture/decisions/0045-the-manifest-of-an-asset-set-is-xml-checked-by-an-xsd-of-its-own.md)). |
| 2026-12-13 | "Written value"; Inspector and Spelling say that a value is shown as its document spells it. |
| 2026-12-12 | "Logo", the 3,477 of `lonely-chart/logos`; a product mark may leave out its owner ([decision record 44](../architecture/decisions/0044-the-logos-of-products-are-held-as-trademarks-outside-the-projects-licenses.md)). |
| 2026-12-12 | Generated layer, Library, Library of the author's own and Twin of XML name the files of XML ([decision record 43](../architecture/decisions/0043-every-file-of-lcl-is-written-in-xml-and-checked-by-a-generated-xsd.md)). |
| 2026-12-12 | "Bundle of an asset set", and how a page gives a set to the compiler under "Asset set". |
| 2026-12-12 | LemMinX, with the editor's checks from the XSD ([the note](../verification/2026-12-12-editor-checks-from-the-xsd.md)). |
| 2026-12-12 | Conversion, Namespace of LCL, Spelling, XSD; LCL, Canonical form and Syntax tree name both spellings. |
| 2026-12-12 | "Badge" and "Nominative use", with the 3,537 badges of `lonely-chart/badges`. |
| 2026-12-12 | "Icon", with the 1,430 technology icons of `lonely-chart/icons`. |
| 2026-12-12 | "Product mark", "Plate" and "Clear space" ([decision record 38](../architecture/decisions/0038-a-product-mark-is-drawn-as-its-owner-draws-it.md)). |
| 2026-12-12 | Worktree. |
| 2026-12-12 | Play-only file; the offline file and the player edit their source. |
| 2026-12-12 | Black screen, Letterbox, Slide show. |
| 2026-12-12 | Expression; a binding in the plan. |
| 2026-12-12 | Import report. |
| 2026-12-12 | First steps. |
| 2026-12-12 | Home page, Template. |
| 2026-12-12 | Exploration, Sandbox. |
| 2026-12-12 | Asset drawer. |
| 2026-12-12 | Asset and Import: a document places a drawing of an imported asset set. |
| 2026-12-12 | Regeneration; Stale says who writes it. |
| 2026-12-12 | Lane of a choice. |
| 2026-12-12 | Generated layer and Override; Layer says what a layer is now. |
| 2026-12-12 | Moment of a scene. |
| 2026-12-12 | Exploring: the panel lists the evidence an entity cites. |
| 2026-12-12 | Storyboard. |
| 2026-12-12 | Discovery. |
| 2026-12-12 | Inspector. |
| 2026-12-12 | Basic key. |
| 2026-12-12 | Zoom of the canvas. |
| 2026-12-12 | Distribute. |
| 2026-12-12 | Guide. |
| 2026-12-12 | Port. |
| 2026-12-12 | Repository, sample repository and stale; evidence and claim class as decision record 32 defines them, with `stale` a key and not a class. |
| 2026-12-12 | Handle names the round handle. |
| 2026-12-12 | Handle. |
| 2026-12-12 | Library of the author's own, and the bundle of a library under Bundle. |
| 2026-12-12 | Drag threshold and Nudge; Selection holds several paths; the studio moves on the canvas. |
| 2026-12-12 | Selection, with the selection of the studio. |
| 2026-12-12 | Diagram gallery, and the fidelity report of a reference. |
| 2026-12-12 | Autosave and Conflict of a save, with the code editor of the studio. |
| 2026-12-12 | Excalidraw library, and the importer's fidelity report. |
| 2026-12-12 | Version of a read, with the texts `serve` gives the studio. |
| 2026-12-12 | Backdrop, Mermaid view and part address, with Mermaid views ([design 23](../architecture/designs/23-mermaid-views.md)). |
| 2026-12-12 | Region of the studio and State of a surface, and Studio says what is built, with the shell of the studio. |
| 2026-12-12 | Export frame and Standard fonts of PDF, with scene export. |
| 2026-12-12 | Design system and Design token, with the design system; a spotlight's border is `color.spotlight`. |
| 2026-12-12 | Digest of a document, with the save of `serve`. |
| 2026-12-12 | History of the editor, with the editor's core. |
| 2026-12-12 | Bundle, rewritten as built; the manifest of a bundle under Manifest; Lockfile, as a bundle carries it. |
| 2026-12-12 | Didactic pass, and New thing. |
| 2026-12-12 | Session of the compiler and Splice, with the session in WebAssembly. |
| 2026-12-12 | Route. |
| 2026-12-12 | Binding and Signal, with the decision on timelines in a document; the showroom lists components. |
| 2026-12-12 | Automatic layout. |
| 2026-12-12 | Drill-down. |
| 2026-12-11 | A scene has an optional title. |
| 2026-12-11 | Spotlight, which dims the shape of what it does not name and keeps its label readable. |
| 2026-12-11 | Stage of the compiler becomes pass of the compiler, so "stage" names only the stage of a timeline. |
| 2026-12-11 | Color of the theme. |
| 2026-12-11 | Frame of a group, group and pan ([design 6](../architecture/designs/06-groups-and-pan.md)). |
| 2026-12-11 | Provisional fixture. |
| 2026-12-11 | Showroom: at the root of the development server and as one offline file. |
| 2026-12-11 | Showroom and specimen. |
| 2026-12-11 | Usability session ([the note](../verification/2026-12-11-the-prototype-for-the-sessions.md)). |
| 2026-12-11 | The words of the animation engine: animation, animation engine, mark, mobject, paint, rate function, stage of a timeline, step of a timeline, timeline and updater. "Stage" becomes "stage of the compiler"; frame, runtime and key say what a timeline adds. |
| 2026-12-11 | Chrome DevTools Protocol ([the note](../verification/2026-12-11-the-browser-playthrough.md)). |
| 2026-12-11 | Fuzzer ([the note](../verification/2026-12-11-the-fuzzer.md)). |
| 2026-12-11 | "Exploring". |
| 2026-12-11 | "Keyboard cursor". |
| 2026-12-11 | "Annotation", "Asset set" and "Manifest", and "Asset" names its checksum, with the first asset sets. |
| 2026-12-11 | "Theme", with the dark theme. |
| 2026-12-11 | "Alias", "Import" and "Official library", with the imports of libraries; "Library" says what a library of components is. |
| 2026-12-11 | "Place" and "WebAssembly module", with the compiler in the browser; "View" moved before "Written plan" to keep the order. |
| 2026-12-11 | Secret of a session, with `serve` ([Preview a folder with serve](../guide/player/preview-a-folder-with-serve.md)). |
| 2026-12-11 | Offline file, with `build --html` ([Share a story as one file](../guide/player/share-a-story-as-one-file.md)). |
| 2026-12-11 | Frame, Key, Outline, Position and Runtime, with the player ([the runtime and the player](../architecture/runtime-and-player.md)). |
| 2026-12-11 | Written plan, with the command `build` ([the plan](plan.md)). |
| 2026-12-11 | Inverse, Patch and Path, with transactions ([design 5](../architecture/designs/05-transactions.md)). |
| 2026-12-11 | Canonical form, with the formatter ([design 4](../architecture/designs/04-the-canonical-form.md)). |
| 2026-12-11 | Reduced form, with the reduced motion of transitions ([the compiler](../architecture/compiler.md)). |
| 2026-12-11 | Scene description, with the lowering stage ([the compiler](../architecture/compiler.md)). |
| 2026-12-11 | Identifier, package and reference, with the resolution stage ([the compiler](../architecture/compiler.md)). |
| 2026-12-11 | Schema, with the schema stage ([the compiler](../architecture/compiler.md)). |
| 2026-12-11 | Span, stage and syntax tree, with the parser ([the compiler](../architecture/compiler.md)). |
| 2026-12-11 | Diagnostic and fixture, and a component may be defined in the document ([design 3](../architecture/designs/03-the-lcl-subset-of-yaml-and-the-language-fixtures.md)). |
| 2026-12-10 | First written. |
