---
title: "The player"
type: reference
area: reference
date: 2026-12-11
summary: "Every address, control, key and message of the player, and every public function of the runtime, the SVG renderer and the player packages."
---

# The player

This page lists everything a viewer and a developer can rely on in the player: the address
it reads, its controls, its keys and its messages, then the public functions of the three
packages that make it, `@lonely-chart/visual-runtime`, `@lonely-chart/renderer-svg` and
`@lonely-chart/player`, and the page of timelines that plays the animation engine. The
objects and animations of the engine have their own reference,
[the animation engine](engine.md). The list is complete for the player of 2026-12-16. How to use the
player is in [Play a story](../guide/player/play-a-story.md), and why it is built this way
is in [the runtime and the player](../architecture/runtime-and-player.md).

## How to read an entry

A table gives the item, what it does and its limits. A function is given with its signature
in TypeScript, then what it returns and an example that a test runs.

## The page

### The address

| | |
|---|---|
| **Syntax** | `http://127.0.0.1:5173/play.html?plan=<address of a plan>`. The old address `/?plan=` still works: the showroom, now at `/`, sends an address that names a plan on to `/play.html`, keeping the rest of the address |
| **Default** | No `?plan=`: the empty state, with **Open a plan** and a plan dropped on the page |
| **Limits** | The plan is fetched from the same origin: the page's content security policy allows no other connection |
| **Since** | 2026-12-11 ([the note](../verification/2026-12-11-the-player-plays-the-osi-model.md)) |

`pnpm player` starts the development server on `127.0.0.1:5173`. The server gives a plan of
the repository at `/plans/<path from the root>`, such as
`/plans/examples/golden/osi-model/document.plan.json`. It gives only a regular file whose
name ends in `.plan.json` and whose real path, once links are resolved, lies inside the
repository. Any other path answers 404. The server listens on this machine only and sets
`server.cors` to `false`, so a page of another origin, even one on `localhost`, cannot read
what it serves. The three pages, `index.html`, `play.html` and `timelines.html`, set a policy
with `default-src 'self'`, `base-uri 'none'` and `form-action 'none'`: a plan's text cannot
change where the page's relative addresses lead or send a form.

### Inside another page

| | |
|---|---|
| **Syntax** | `?embed` in the address of the offline file or of `play.html`, such as `osi-model.html?embed&theme=dark`. Its value is not read: `?embed=1` says the same |
| **What it is** | The player for a frame of another page: `new Player(root, plan, theme, { reducedMotion, embedded: true })`. `root` has the class `lc-embedded` |
| **Controls** | **Play**, **Previous**, **Next**, the time slider, the number of the scene, **Outline** (`aria-expanded`, O) and **Present**, on one line. No header, **Export frame**, **Edit**, **From this scene**, **Restart**, **Reverse**, speed menu, clock or **Reduce motion**; the keys of the controls still work |
| **Before the first Play** | The canvas shows the first scene at its end, the slider and the words say 0, and no choice is offered. **Play** starts the scene from 0, also after exploring. Going to any scene or moment ends the wait |
| **The side** | The panel of exploring, the outline and the list of scenes, hidden until **Outline**, O or exploring an entity opens it. In a frame of 640 pixels or wider, 300 pixels beside the stage; in a narrower one, over the stage. **Close** (Escape) hides it, returns to the story when the viewer explored, and gives the focus to **Outline** when it was in the side |
| **Narrow frames** | Under 640 pixels without the number of the scene, under 480 with smaller buttons, under 400 without **Previous**. The sizes are those of `root`, not of the window |
| **Keys** | Those typed inside `root` only. In the whole player they are those of the window |
| **Default** | No `embed`: the whole player |
| **Limits** | The page around chooses the size. A page of `lonely-chart serve` refuses to be framed (`frame-ancestors 'none'`). Tried in Google Chrome only |
| **Since** | 2026-12-16 ([the note](../verification/2026-12-16-the-player-inside-a-page.md)) |

How to write the frame is in [Put a story in a page](../guide/player/put-a-story-in-a-page.md).

### A plan dropped on the page

| | |
|---|---|
| **Where** | Anywhere on `/play.html`, with or without `?plan=`, while a story plays or not. Not on the offline file or a page of `lonely-chart serve`, which hold their plan |
| **Accepts** | A drag that carries files. A drag of text or a link is left to the browser |
| **While dragging** | A dashed frame of `color.focus` around the page, with "Drop the plan to play it". It is hidden from screen readers (`aria-hidden`), since dragging needs a pointer and **Open a plan** does the same from the keyboard |
| **Takes** | One file whose name ends in `.json`, letters of any case; its text is read in the browser and nothing is sent. It replaces the story that was playing |
| **Refuses** | No file, more than one, or another name, before reading it, with the messages below. A file that is not a plan this player reads gives the messages of a plan |
| **Address** | Unchanged: reloading plays `?plan=` again |
| **Since** | 2026-12-11 ([the note](../verification/2026-12-11-a-plan-dropped-on-the-page.md)) |

### The offline file

| | |
|---|---|
| **What it is** | `<name>.html`, written by [`lonely-chart build --html`](commands.md#build): the player and one plan in one page |
| **Holds** | The title of the document in `<title>`; the plan in `<script id="lc-plan" type="application/json">`, with every `<` written as `\u003c`; the pictures its hooks show in `<script id="lc-images" type="application/json">`, an object from each path to the `data:` address of its bytes with their metadata removed, `{}` in an editable file, which carries them among the `texts` of its source; the source in `<script id="lc-edit" type="application/json">`, `{"files","mode","path","sets","text","texts"}` with every `<` written as `\u003c`, where `sets` holds the [bundles](compiler.md#a-bundle-of-an-asset-set) of the asset sets the document imports, as objects, or `null` with `--play-only`; the pictures of the captures the plan names in `<script id="lc-pictures" type="application/json">`, `{"<image path>": "data:image/png;base64,…"}`, `{}` when there is none, each a PNG of at most 6 MiB read from the story's folder or its bundle without following a link, and a copy the editor saves carries the same; the compiler's WebAssembly module in base64 in `<script id="lc-compiler" type="application/wasm">`, empty with `--play-only`; the player's style sheet in `<style>` and its script in `<script type="module">`; after the body, an HTML comment with the license notice of lonely-chart and of every third-party package whose code the player bundles, today `d3-color` under ISC and CodeMirror's packages under MIT, of the crates linked into the compiler's module, and of the widths of Helvetica from Adobe's font metrics, with Adobe's paragraph unmodified ([decision record 9](../architecture/decisions/0009-the-product-is-open-source-under-the-mit-license.md)) |
| **Policy** | `default-src 'none'; script-src 'sha256-…' 'wasm-unsafe-eval'; connect-src 'none'; style-src 'sha256-…'; img-src blob: data:; base-uri 'none'; form-action 'none'`, without `'wasm-unsafe-eval'` for a file written with `--play-only`, and with `connect-src 'self'` in a page of `serve`: the page's own script and style sheet, by their hash, the compiler it carries, and images at a `blob:` address, which the page makes itself to draw the PNG of **Export frame** ([decision record 28](../architecture/decisions/0028-a-frame-exports-from-the-renderers-svg-and-the-pdf-is-written-by-hand.md)), or at a `data:` address, the pictures of captures and of hooks the page carries ([decision record 48](../architecture/decisions/0048-explore-captures-the-running-application-with-a-headless-chromium-in-the-sandbox.md)) |
| **Default** | Plays the plan it holds; `?plan=` is ignored, **Open a plan** is not offered, and a file dropped on it is left to the browser. **Edit** opens its source ([The editor of the source](#the-editor-of-the-source)) |
| **Limits** | Makes no request. Tried in Chrome 158 only |
| **Since** | 2026-12-11 ([the note](../verification/2026-12-11-the-offline-file-plays-without-a-network.md)) |

The page reads the element `lc-plan` before anything else. When it is present, the player
plays it; when it is not JSON or not a plan this player reads, the page shows "This plan cannot
be played" and why. The template of the page is `apps/cli/assets/offline-player.html`,
generated by `pnpm offline` and checked by `pnpm offline:check`
([the runtime and the player](../architecture/runtime-and-player.md#the-offline-file)).

### The theme

| | |
|---|---|
| **Themes** | Light, `libraries/themes/light/`, and dark, `libraries/themes/dark/` |
| **Default** | Light. Dark when the media query `(prefers-color-scheme: dark)` matches, which is when the system or the browser is set to a dark appearance |
| **Changes** | At once when the system's appearance changes, with the story kept where it was |
| **In the address** | `?theme=light` or `?theme=dark` draws in that theme whatever the system asks, and keeps it when the system changes. Another value is ignored |
| **Limits** | No control of the page chooses a theme. A theme a document imports is not applied. Forced colors (high contrast on Windows) are not handled |
| **Since** | 2026-12-11 ([the note](../verification/2026-12-11-the-dark-theme.md)) |

The page and the offline file behave the same. The contrast of every pair of both themes is
in [the README of the themes](https://github.com/ortisun/lonely-chart/blob/develop/libraries/themes/README.md).

### The controls

| Control | Effect | Shortcut |
|---|---|---|
| **Play** / **Pause** | Starts or stops the clock, in the direction of **Reverse**. Forward, **Play** does nothing at the end of a story or of a scene that ends in a choice; backward, at the start of the story | Space, K |
| **Previous** | To the start of the scene when more than 600 milliseconds have played, otherwise to the scene before | Left arrow, J |
| **Next** | To the start of the next scene, or to the end of the scene when it ends in a choice or the story | Right arrow, L |
| **Restart** | To the start of the first scene | Home |
| **Reverse** | A switch (`aria-pressed`). On, the clock runs backward: past the start of a scene it goes on from the end of the scene before in the path, and it stops at the start of the story. Choices are not shown while it passes the end of a scene. Off at the start | R |
| Speed menu | 0.5×, 1×, 1.5× or 2×, the speeds of `SPEEDS`; 1× at the start. The speed scales the clock only, so every frame is the one of the same time at 1× | `<` slower, `>` faster, stopping at the slowest and the fastest |
| Time slider | Sets the time in the scene, in steps of 10 milliseconds, and pauses | None |
| **Reduce motion** | Plays the reduced form of every step. Starts checked when the system asks for reduced motion | None |
| List of scenes | Goes to a scene by the shortest way along `next` from the first scene; the current scene is marked | None |
| Choice buttons | Shown at the end of a scene with choices; each goes to its scene and moves the focus to **Play** | None |
| **Present** | In the header, before **Export frame**: presents the story from its first scene as a slide show. See [The slide show](#the-slide-show) | F5 |
| **From this scene** | In the header: presents from the start of the current scene | Shift+F5 |
| **Edit** | A button after **From this scene** and before **Export frame** (`aria-expanded`, `aria-controls="lc-edit"`), in `serve` and in an editable offline file. Opens or closes [the editor of the source](#the-editor-of-the-source) | E |
| **Export frame** | A menu button at the end of the header (`aria-haspopup="menu"`, `aria-expanded`). Opening it pauses the story. Its items save the frame on screen: **SVG, vector** and **PNG, image** in the theme on screen, **PDF, light, for printing** in the light theme. See [Export frame](#export-frame) | None: Enter, Space or Down arrow on the button opens it |

A key does nothing while the focus is in a field, in the editor of the source or in any
element that can be edited, or with Alt, Control or Command held. Space on a focused button
presses that button. During a slide show the keys of the show replace these, and E opens
no editor ([The slide show](#the-slide-show)).

### The editor of the source

| | |
|---|---|
| **Where** | The page of `serve` for a document, and an offline file written without `--play-only`. Not the page of `pnpm player`, which has no source |
| **Opens** | With **Edit** or E: a panel `aside#lc-edit` on the left, 480 pixels wide at first. The story pauses, the text is read the first time (from `serve`, or from `lc-edit`), the compiler is loaded the first time (from `/<secret>/studio/lcl_wasm.wasm`, or decoded from `lc-compiler`) with the asset sets the document imports (from `/<secret>/studio/sets/<folder>.json`, or from `sets` in `lc-edit`), and the cursor goes to the definition of the current scene |
| **Closes** | With **Close**, Escape inside the panel, **Edit**, or E outside the panel. The story stays paused, and the focus returns to **Edit** |
| **Compiles** | 500 milliseconds after the typing stops (`COMPILE_DELAY_MS`), with the same compiler as `validate`, the files and texts of the document included. A plan replaces the story at the same scene and time (`Player.resume`); errors are underlined, marked in the gutter and listed, the first five as buttons "Line <n>: <message>", under "<n> errors: the story shows the last version that worked." |
| **Keys** | Control-S or Command-S saves now; Control-Enter or Command-Enter plays the current scene from its start; the keys of CodeMirror edit, with undo and redo |
| **Saves in `serve`** | One second after the last key (`SAVE_DELAY_MS`), or at once on **Save**: `PUT /<secret>/api/documents/<path>` with `If-Match`. "Saved to <path>." A `412` shows "The file changed on disk since this page read it. Keep your version, or take the file's." with **Keep my version** and **Take the file's version** |
| **Saves an offline file** | On **Save a copy…** (or **Save** once a copy was chosen), Control-S or Command-S: a new page with the new title, plan and text, built from the page's own template, handed to `showSaveFilePicker` and then to the same file; where that does not exist, **Download a copy** downloads it. "Saved to <name>." or "Downloaded a copy, <name>. This page is unchanged: open the new file to keep editing it." With errors, the plan is the last one that compiled; with none, "Not saved: a copy needs a version of the story that compiles. Correct the errors first." |
| **The line of state** | Empty, "Not saved", "Saving…", "Saved to …", or "Not saved." with the reason and **Retry** (`role="status"`) |
| **Splitter** | `role="separator"`, from 320 pixels to 60% of the window; Left and Right arrow by 16 pixels, Home and End to the ends. Below 800 pixels the panel stacks under the stage |
| **Leaving** | The browser asks first while the text differs from what was last saved |
| **What is said** | After a compile asked by typing, "No problems. The story shows your change." or "<n> errors, line <n>. The story shows the last version that worked."; each save's message |
| **Limits** | Edits one document, not the files it reads nor the libraries it imports. The page of `serve` does not follow a change of the file made elsewhere until its next save |
| **Since** | 2026-12-12 ([design 28](../architecture/designs/28-edit-a-presentation.md), [the note](../verification/2026-12-12-editing-a-presentation.md)) |

### Export frame

| | |
|---|---|
| **What it saves** | The frame on screen: the story's at the current time, or the one being explored. Every label is drawn, whatever its size on screen; the ring of the keyboard cursor is not. A spotlight and its dimming are kept |
| **Keys in the menu** | Down and Up arrow move between the items and wrap, Home and End go to the first and the last, Enter or Space chooses, Escape closes and returns the focus to the button, Tab closes and moves on. No key pressed in the open menu reaches the player |
| **SVG** | One `<svg>` with `width` and `height` of the camera, a `<title>` (the document and the scene) and a `<desc>` (the outline's **Shown** and **In this scene**), the background the size of the camera, text as text, no `data-` attribute, no script and no font embedded. 8,018 bytes for the last scene of the OSI Model |
| **PNG** | The SVG drawn at 2 pixels a unit: 3,840 by 2,160 pixels for a camera of 1,920 by 1,080. Refused past 16,777,216 pixels. 415,328 bytes and 132 milliseconds for the last scene of the OSI Model in Chrome 158 |
| **PDF** | One page of the camera at 0.75 point a unit, in the light theme, drawn as vectors with the standard fonts Helvetica and Courier, which every reader holds, and no font embedded. Not tagged, and not PDF/A. Refused, with a message, for a label with a character outside Windows-1252, such as Δ, and for an image. 10,300 bytes for the last scene of the OSI Model |
| **File name** | `<title>-<scene>`, in lowercase words joined by hyphens, a title longer than 60 characters cut after its last whole word, then `-at-<seconds>s` before the end of the scene, `-exploring-<entity>` while exploring, and `-dark` for an SVG or a PNG of the dark theme: `the-osi-model-and-what-tcp-ip-implements-seven-layers-at-1-2s.svg` |
| **What is said** | A status line beside the button (`role="status"`): "Made <file>. Your browser saves it." When the work takes more than 300 milliseconds, "Making <file>…" first. When it fails, "The PDF was not made." or "<file> was not made." and why, such as "The text "Δ latency" holds "Δ" (U+0394), which the fonts of a PDF without embedded fonts do not hold. Export the scene as SVG or PNG." |
| **Limits** | The browser decides where the file goes, and may ask. The command line draws no picture. A PNG is not the same bytes on every system, since the browser draws its text. The fonts of an SVG are the families of the theme, so another machine may draw it with another font |
| **Since** | 2026-12-12 ([design 22](../architecture/designs/22-scene-export.md), [the note](../verification/2026-12-12-scene-export.md)) |

The page, the pages of `serve`, the offline file and a story opened in the showroom have the
menu; a timeline of the gallery does not.

### The slide show

| | |
|---|---|
| **Enter it** | **Present** or F5, from the first scene; **From this scene** or Shift+F5, from the start of the current scene. The scene plays at once. Exploring ends first, and the clock runs forward during the show whatever **Reverse** says |
| **Screen** | `requestFullscreen()` on the root of the player. When it is missing, or refused, or `document.fullscreenEnabled` is false, the root fills the window instead (`position: fixed`, the highest layer). `presentation.screen` says which: `"fullscreen"` or `"window"` |
| **Layout** | The root gets the class `lc-presenting`. The header, the controls and the side are not shown; the stage fills the root on `color.presentation.black`, and the canvas is sized to the camera of each frame, as large as the stage holds, centered: letterboxed, never cropped. The choices of a scene are shown over the bottom of the stage |
| **Pace** | A scene waits at its end for Next instead of going on to the next scene |
| **Next** | Right, Down, Page Down, Space, Enter, N, or a click anywhere on the stage, an entity included, which is not explored. While the scene plays, it goes to its end and pauses; while it waits before its end, it plays; at its end, the next scene plays. At a choice, the focus goes to the first choice; after the last scene, the end of the show |
| **Previous** | Left, Up, Page Up, Backspace, P: the scene before in the path, at its end, paused; at the first scene, its start |
| **Home**, **End** | The first or the last scene of the story in the order of the document, by `pathTo`, which plays |
| **A number, then Enter** | Up to four digits, shown above the toolbar as "Go to scene 3: press Enter"; Enter goes to the scene of that place, from 1, which plays. Out of range: "There is no scene 9: this story has 6 scenes." Unreachable: "Scene 4 cannot be reached from the start of the story." Any other key forgets the digits |
| **Black and white screens** | B or `.`, W or `,`: the stage is covered in `color.presentation.black` or `color.presentation.white`, and the story pauses. Any key, a click or the same letter lifts it, and the story plays on if it played; the key does nothing else. Escape still ends the show. A modifier alone does not lift it |
| **End of the show** | Next after the last scene: a black screen that says "End of the show. Press Next or click to leave, Previous to go back, or Escape." Next or a click ends the show; Previous lifts it |
| **Pointer** | Hidden after `IDLE_MS` (3,000 milliseconds) without a move, with the toolbar. A toggles between always shown and hidden when idle; Ctrl+H hides it, and the toolbar, until Ctrl+A or A shows it |
| **Toolbar** | `div.lc-show-bar`, `role="group"`, named "Slide show controls", at the bottom left: **Previous**, **Next**, "Scene n of m", **Black screen** (`aria-pressed`), **Shortcuts** (`aria-haspopup="dialog"`, `aria-expanded`), **End show**. It shows when the pointer moves, for 3 seconds at the start, while the pointer is on it and while the keyboard is in it. A group and not a toolbar of the Authoring Practices, since the arrows belong to the show |
| **Shortcuts** | F1 or `?`: `div.lc-show-help`, `role="dialog"`, `aria-modal="true"`, named "Slide show shortcuts", with the table of `SLIDE_SHOW_SHORTCUTS` and **Close**. The focus moves to **Close** and stays there; other keys do nothing. F1, `?`, Escape or **Close** close it and give the focus back |
| **F5 in a show** | Taken and ignored, so a pager never reloads the page |
| **Leave it** | Escape, **End show**, Next on the end of the show, the browser leaving full screen (Escape, F11, a gesture of the system), or `dispose`. Full screen is left, the page comes back, the story is paused where it is, **Reverse** gets its value back, and the focus returns to the element that had it |
| **What is said** | In the live region of the stage: on entering, "Presenting <title> in full screen. Scene 1 of 6: Seven layers. Press F1 for the shortcuts, Escape to end the show.", with "in the whole window, since the browser did not allow full screen" or "since this browser has no full screen here" in the fallback; "Scene 2 of 6: Two hosts." at each scene; "Black screen. Press any key to return." and "Back to the story. <scene>"; "Choose what comes next: <choices joined by ", or ">."; on leaving, "The show ended at scene 3 of 6: Down the sender." |
| **Focus** | The layer of the show (`section.lc-show`, named "Slide show", `tabindex="-1"`) has the focus while the show runs, without a ring; Space or Enter on a focused button presses the button, and a key typed in a field belongs to the field |
| **Motion** | The toolbar fades in 200 milliseconds, and appears at once under `prefers-reduced-motion`. The story plays its reduced form when **Reduce motion** is checked, as outside a show |
| **Limits** | No presenter view, since a plan has no speaker notes; no overview of the scenes, zoom, pen or laser pointer; no timings; the wheel does not move the story |
| **Browsers** | Measured in Chrome 158, Firefox 162 and WebKit 27.2, headless: real full screen in each, every key, the toolbar, the end and the fallback in a frame without full screen. Firefox's full screen is 1,366 by 768 pixels, so the canvas is 1,365 by 768 with half a pixel at each side. Safari itself, an iPhone and a pager are not tried ([the note](../verification/2026-12-12-the-slide-show-in-firefox-and-webkit.md)) |
| **Since** | 2026-12-12 ([Present a story](../guide/player/present-a-story.md), [the note](../verification/2026-12-12-the-slide-show.md)) |

The page, the pages of `serve`, the offline file and a story opened in the showroom present;
a timeline of the gallery does not.

### The canvas

| | |
|---|---|
| **Focus** | The canvas is in the order of Tab, before the controls (`tabindex="0"`). Reaching it with the keyboard puts the cursor on the first object in reading order, or on the object it was on when that object is still shown. A click focuses it without placing the cursor |
| **Objects** | Every node shown with a name: an entity's appearance, by its title, or an appearance with a text of its own; then, while they show, the hook marks of the view, each a square of 3% of the view's width at the top-right corner of its region, named by the words of the mark (below). Connectors are not objects; the outline names them. A node still appearing, or faded out, is not one |
| **Reading order** | By rows from the top, and from the left within a row. Two objects share a row when their middles are closer than half the height of the lower one |
| **Keys** | On the canvas, Up, Down, Left and Right arrow move the cursor to the nearest object that way; they do not move the story. Enter explores the object under the cursor when it is an entity, and opens the hook when it is a hook mark. Anywhere, O moves the focus to the outline |
| **Nearest** | Among the objects whose middle lies in the direction, those that share the cursor's row (for left and right) or column (for up and down) by any overlap come first, and the closest of them wins. When none shares it, the closest wins, with a step aside counted twice |
| **Ring** | A dashed line of `color.focus`, of the width of `stroke.focus`, `CURSOR_GAP` scene units outside the object, drawn above every node while the canvas has the focus. A spotlight's stroke is solid, on the node and in `color.spotlight`, so the two differ by their shape |
| **What is said** | A status line read by screen readers (`aria-live="polite"`), not shown: the object's name, its text when a state gives one, and "pointed at" under a spotlight, such as "The message: TCP \| DATA, pointed at." Past the edge: "Nothing further down. <the object>." With nothing shown: "Nothing is shown on the canvas yet." |
| **Since** | 2026-12-11 ([the note](../verification/2026-12-11-the-canvas-by-keyboard.md))  |

The cursor stays where it was when the story moves on, as long as its object is shown; when
the object is gone, the next arrow starts from the first object again. A click on the canvas
moves the cursor without showing the ring; the ring returns with the next key.

### A hook in a story

A story opens the hooks of a drawing with `open` and closes them with `close`
([Open a hook of a drawing](../guide/language/open-a-hook-of-a-drawing.md)). The player draws
what the plan's steps say, at the places the compiler worked out.

| | |
|---|---|
| **A callout opens** | `open-hook`, 0.8 seconds unless timed: the camera moves to frame the hook's region, its callout and the caption under it, 60 scene units around them, at the view's proportions; the callout's panel grows out of the region to its place, fading in, with the view it names drawn whole inside it at the scale of the callout, every appearance shown, whatever the story revealed of it. The region is outlined in `color.focus`, 12 units outside it, and a leader line joins the outline to the panel. The caption is bold, `CAPTION_SIZE`, 28 units, one line under the panel; when its words would be wider than the panel, it shrinks to fit (`captionSize`). One callout is open at a time: opening another closes the first |
| **A callout closes** | `close-hook`, 0.8 seconds unless timed: the panel shrinks back into the region and fades; the camera stays where the open put it. A callout open at the end of a scene closes when the next scene starts, unless that scene opens it again; a change of view closes it too |
| **A dive** | A `transition` with the effect `dive`, 1.2 seconds unless timed: the camera zooms into the hook's region, changing its size by the same factor in each equal step; the view entered grows out of the region, fitted inside it at the start and filling the screen at the end, while the parts of the view left that stand over the region fade first and the rest after. The region's outline comes in over the first tenth and stays as a frame until the view entered fills the screen. An entity both views show, `payment` in fixture 134, moves from its place in the one to its place in the other, as a morph moves it. The last frame of the dive is the first of the view entered |
| **A rise** | A `transition` with the effect `rise`, 1.2 seconds unless timed: the way back, the view shrinking into its region while the view above returns around it, drawn without the spotlight or the emphasis the view left had; the camera returns to where it was before the dive. The region's outline returns with the view above and fades over the last three tenths: one pulse that shows where the viewer is back |
| **A picture** | A hook of kind `image` opens and closes as a callout of a view does; the panel holds the picture at the callout's place, at the picture's proportions, its text alternative the caption. The page gives the bytes: from `lc-images` or the source's `texts`, each `data:` address checked again by its first bytes, a PNG, a JPEG or a WebP picture, and written anew with the type they say. A picture the page does not have is drawn as the words "The image is not with this plan." in the middle of the callout, the caption under it |
| **Reduced motion** | A callout fades in and out at its place, and the camera is at its frame at once. A dive or a rise is a crossfade of 0.2 seconds that highlights the entities both views show |
| **What is said** | The outline says "Opens <caption>." and "Closes <caption>.", the target view's title for a hook without a caption, "Dives into <view title>." and "Rises to <view title>." A view's title is its `title`, or its identifier in words with a capital, "Process" for `process`, as the breadcrumb and the marks say it |
| **The breadcrumb** | While the view on screen was entered by dives, the story's or the viewer's (below) |
| **A small stage** | Below `SMALL_STAGE`, 600 pixels of width, a callout is a sheet over the lower half of the stage: the camera frames the region, 60 scene units around it, in its upper half, at the stage's proportions, and the panel fills the lower half, with the image or the view inside it at its own proportions and the caption under them, shrunk to the sheet's width when it is wider. The region keeps its outline and the leader line. The plan is the same; it is a layer of the player, as letterboxing is |
| **Limits** | A plan dropped on the page alone, a bundle and the studio carry no pictures yet; the PDF export refuses a frame that holds one |
| **Since** | 2026-12-13 ([the note](../verification/2026-12-13-hooks.md)); the sheet of a small stage since 2026-12-14 ([the note](../verification/2026-12-14-hooks-by-hand.md)) |

### A hook opened by hand

A viewer opens the hooks of the view on screen from their marks, from the outline, or from the
panel of exploring ([Play a story](../guide/player/play-a-story.md#open-the-hooks-of-a-drawing)).
Opening a hook by hand is exploring: the story's position does not move.

| | |
|---|---|
| **The marks** | A round button for each hook of the view on screen (`.lc-mark`, `data-hook`, `data-kind`), over the stage in screen pixels, centered on the top-right corner of the hook's region: 32 pixels across, 44 on a touch screen (`pointer: coarse`), white on `color.focus` in the light theme and the theme's text on accent in the dark one, with a ring of the canvas's color. The glyph says the kind: a picture for `image`, two boxes joined for `view`, a magnifier for `dive`. A mark placed within 48 pixels of a mark already placed moves down by 48; a mark off the stage is hidden, and so is a mark whose corner the panel of an open callout covers, until the callout closes. Shown while the story is paused or ended, while exploring, and during a slide show; hidden while the story plays and while a motion by hand plays |
| **Their words** | The accessible name and the tooltip are the kind and what the hook opens: "Image: <caption>", "Diagram: <caption>", "Zoom into: <view title>", the caption when there is one, otherwise the target view's title, or an image's path. ", opened" is added once the viewer opened it, and a tick is drawn beside the glyph. A callout's mark has `aria-expanded`, true while its callout is open, and a second ring. A mark is not a stop of Tab (`tabindex="-1"`): the canvas's cursor and the outline reach it |
| **Opening** | A click on a mark, Enter on the canvas with the cursor on a mark, or a button of **In this view** or of **Opens**. The story pauses. An `image` or a `view` opens its callout, which gives way to any other; a second press closes it. A `dive` enters its view, leaving the selection behind |
| **The motion** | On the player's own clock, eased in and out: a callout grows out of its region in 0.8 seconds (`HAND_CALLOUT_MS`) while the camera moves to frame it, and shrinks back while the camera returns to the whole view; a dive or a rise lasts 1.2 seconds (`HAND_DIVE_MS`) and is drawn as the story's dive and rise are. With reduced motion, 0.2 seconds (`HAND_REDUCED_MS`): a callout fades in place with the camera there at once, and a dive or a rise is a crossfade |
| **Escape** | Closes the innermost thing on screen: the callout, then the last dive, which rises to the view it left, then exploring, which returns to the story. It closes the story's own callout and dives too, once the viewer is exploring |
| **The breadcrumb** | `nav.lc-breadcrumb` ("Where you are") at the top-left of the stage while a dive led to the view on screen: each view dived from, then the view on screen (`aria-current="location"`), joined by "›". Each but the last is a button that rises to its view; from the story, it enters exploring first |
| **Focus** | Stays on the mark after a callout opens or closes. After a dive, the canvas has the focus and the cursor is on the first object of the view entered. After a rise, by Escape or by the breadcrumb, the canvas has the focus and the cursor is on the mark of the hook the viewer dived through |
| **In this view** | A list of the outline, after **In this scene**: one button for each hook of the view on screen, in reading order, with the words of its mark. Hidden when the view has no hook |
| **Opens** | A list of the panel of exploring, after **Seen in**: the hooks of the view whose region overlaps the selected entity's box, each a button. Hidden when there is none |
| **The slide show** | A click on a mark opens its hook and does not go to the next slide; a click on the breadcrumb rises and does not either |
| **What is said** | "Opened <title>.", "Closed <title>.", "Entered <view title>, inside <parent title>. Escape returns." and "Back in <view title>.", in the status line. The cursor on a mark says its words, such as "Diagram: The refund policy." |
| **Limits** | A mark moves aside from another mark, not from a label it covers. The keys of the slide show win over the canvas's, so during a show a hook opens by a click only. A view drawn in a callout on a small stage can have labels under 6 pixels, which are not drawn; its caption is |
| **Since** | 2026-12-14 ([the note](../verification/2026-12-14-hooks-by-hand.md)) |

### Exploring

| | |
|---|---|
| **Enter it** | A click on an entity of the canvas, or Enter on the canvas with the cursor on one, or opening a hook by hand ([A hook opened by hand](#a-hook-opened-by-hand)), which explores with no entity selected. Only a node whose key is an entity can be selected: not a connector, and not an appearance without an entity. The pointer is a hand over what can be selected |
| **On entering** | The clock stops; the position (story, path, time) does not change. `current.exploring` is the entity, or null for a hook opened by hand with no selection. The callout the story has open and the dives that led to its view go with the viewer |
| **Canvas** | The view stays the story's when it shows the entity, otherwise the first view of the document that does, reached by a jump, with no dive or callout. In the story's view, what the story shows stays and the selection and its neighbors are added; in another view, the whole view is shown, with the states of components the story has reached. The camera frames the whole view, or the region and the callout of a hook that is open. With no selection nothing is dimmed. The selection and its relations are pointed at, the entities at their other ends keep half their emphasis (their shape at 75% opacity), and the rest is dimmed as a spotlight dims it (its shape at 50%, its label in the muted color) |
| **Panel** | Hidden with no selection. A section labeled "Exploring", first in the side: the title (`h2`, `aria-live="polite"`, focusable), "The story waits at <scene>, <time> s.", the description, "Now: <state text>" for an entity with a component, **Relations** (one button each, or "No relations."), **Seen in** (one button for each view that shows the entity, the current one with `aria-current`), **Evidence** when the plan holds records of evidence (below), **Return to the story** and **Back** |
| **Inside** | A relation selects its other end, changing the view when the current one does not show it. A view of **Seen in** shows the entity there. A click on another entity selects it. Each adds a step to the trail. After a button of the panel, the focus moves to the panel's title |
| **Keys** | Escape closes a callout or a dive first, then returns to the story; Backspace goes back one step of the trail, from anywhere except a field. On the canvas, the arrows move the cursor among the objects of the exploring frame, and Enter selects |
| **Leave it** | **Return to the story** or Escape: the frame of the position left, paused, the trail emptied, and "Back in the story: <scene>, at <time> seconds." said. **Play** (Space, K), **Next**, **Previous**, **Restart**, a scene of the list, a choice and the time slider return first, then act. Speed, **Reverse** and **Reduce motion** keep exploring |
| **What is said** | On selecting: "<title>, selected, in the view <view>. <n> relations. Escape returns to the story." The cursor on the selection says "selected" in place of "pointed at" |
| **Evidence** | A list (`ul.lc-evidence`) after **Seen in**, hidden when the plan has no record. For each record the entity cites, in its order: "Cited as <class>" (bold); what it points at: `<symbol>, lines <first> to <last>`, `line <n>`, the operation, the test's names joined by " › ", or the path; then `<path> on <host>, at <seven characters of the revision>` with the path a link, or `<path> in <repository title or id>, at <revision>` with no link; for a capture, the element on its page and the operations it sent, "`<selector>` on `<route>`, which sent `<operation>`, then …", or "The page `<route>`"; then, when the page carries the capture's picture, a `figure.lc-capture`: the picture cropped around the element with at least 96 pixels of the picture, or twice its height, on each side, the element outlined by a ring of the accent 4 pixels outside it over a ring of the panel, its description as `alt` ("The page GET / as a browser saw it, with the element … outlined."), and the caption "Seen at `<route>`, the element outlined."; "Held last at <revision>" when `stale`; the note. "Cites no evidence." for an entity that cites none. Every text goes in as `textContent` |
| **Links** | Only for a repository `url` that is `https`, on `github.com`, `gitlab.com` or `codeberg.org`, with no user, password, port, query or fragment, whose path names a project (two parts on GitHub and Codeberg, two or more on GitLab, each of letters, digits, `.`, `_` and `-`). The address is `https://<host>/<project>/blob/<revision>/<root>/<path>#L<first>-L<last>` (`-/blob/` and `#L<first>-<last>` on GitLab, `src/commit/` on Codeberg), the record's `revision` before the repository's, each part of the root and the path percent-encoded; a part that is empty, `.` or `..`, or a revision that is not 40 hexadecimal characters, gives no link. The link has `target="_blank"`, `rel="noopener noreferrer"` and `referrerpolicy="no-referrer"` |
| **Limits** | A branch not taken cannot be explored. The evidence of a relation is not shown, since a relation cannot be selected. A view's title is its `title` property or its identifier in words |
| **Since** | 2026-12-11 ([the note](../verification/2026-12-11-exploring.md)); the evidence since 2026-12-12 ([design 26](../architecture/designs/26-from-a-repository-to-a-story.md)); the picture of a capture since 2026-12-13 ([decision record 48](../architecture/decisions/0048-explore-captures-the-running-application-with-a-headless-chromium-in-the-sandbox.md)) |

### The outline

| Part | What it holds |
|---|---|
| Title | The name of the scene, announced by a screen reader when it changes (`aria-live="polite"`): its `title`, or its identifier in words when it has none |
| **Shown** | The title of every entity, relation and annotation present on the canvas, dimmed ones included |
| **In this scene** | One sentence for each step that has started, in the order of the scene |
| **In this view** | One button for each hook of the view on screen, which opens it ([A hook opened by hand](#a-hook-opened-by-hand)); hidden when the view has none |

Each kind of step has its sentence: "Shows …", "Hides …", "Points at …" for a spotlight,
"Fades …", "Moves …", "Zooms to …" or "Shows the whole view.", "Pans to …", "<entity> becomes <state>.",
"Sets <signal> to <value>.", "Changes to the view <view>.", "Opens <caption>.", "Closes
<caption>.", "Dives into <view title>." and "Rises to <view title>." An entity is named by its
title, a relation as "<source> <label> <target>", such as "TCP/IP transport layer covers
Transport", and an annotation by its text. A group is named by its text when it has one,
otherwise by its members' names in the list of its action, a group inside it read as its
members in turn and each name once: when the OSI Model reveals the label of the sender and
the group of its stack, the outline says "Shows Sender, Application, Presentation, Session,
Transport, Network, Data link, Physical." A group's frame is neither in **Shown** nor an
object of the keyboard cursor, since its members are each in their place.

### The messages

| When | Title | Text |
|---|---|---|
| A document of `serve` with errors | This document cannot be played | Correct the errors in the source, beside: the story plays as soon as it compiles. With a link **All documents**, and the source open |
| No `?plan=` | Open a plan to play it | A plan is the file that `lonely-chart build <document>` writes beside a document, named `<name>.plan.json`. Open one, or drop it anywhere on this page. |
| Nothing dropped, such as a folder | This plan cannot be played | Nothing was dropped: drop the file of a plan. |
| Several files dropped | This plan cannot be played | Drop one plan at a time: <n> files were dropped. |
| A dropped file not named `.json` | This plan cannot be played | The file <name> is not a plan. A plan is the file that lonely-chart build writes, named <name>.plan.json. |
| The plan takes more than 300 milliseconds to arrive | Loading the plan… | None |
| The server refuses the address | This plan cannot be played | The plan at <address> could not be loaded: the server answered <status>. |
| The plan has another form | This plan cannot be played | This plan has the form <n>, and this player reads the form 0. Build the document again with the same version of lonely-chart as the player. |
| The plan has no story | This plan cannot be played | This plan has no story to play. Add a story with a scene to the document. |
| The file is not JSON | This plan cannot be played | The message of the browser's JSON reader |

Outside the offline file, every "This plan cannot be played" ends with "Open another plan, or
drop one on this page." and **Open a plan**, and stops the story that was playing.

## The page of timelines

The page `timelines.html` plays the timelines of the gallery of `packages/player/src/gallery/`
([Play a timeline](../guide/player/play-a-timeline.md)).

| | |
|---|---|
| **Syntax** | `http://127.0.0.1:5173/timelines.html?timeline=<id>&theme=<light or dark>` |
| **Default** | No `timeline`: the first of the gallery. No `theme`: the theme the system asks for, followed when it changes |
| **Limits** | Only the timelines built into the page. A `timeline` the gallery does not have shows "No timeline has this name" and the list. A `theme` other than `light` or `dark` is ignored |
| **Since** | 2026-12-11 ([the note](../verification/2026-12-11-the-animation-engine.md)) |

Its controls are those of a story, with steps in place of scenes:

| Control | Effect | Shortcut |
|---|---|---|
| **Play** / **Pause** | Starts or stops the clock, in the direction of **Reverse**. At the end, forward, **Play** starts again from the start | Space, K |
| **Previous** | To the start of the step when more than 250 milliseconds of it have played, otherwise to the step before | Left arrow, J |
| **Next** | To the start of the next step, or to the end after the last one | Right arrow, L |
| **Restart** | To the start, paused | Home |
| (no button) | To the end, paused | End |
| **Reverse** | A switch (`aria-pressed`): the clock runs backward and stops at the start | R |
| Speed menu | 0.5×, 1×, 1.5× or 2×, the speeds of `TIMELINE_SPEEDS` | `<` slower, `>` faster |
| Time slider | Sets the time, in steps of 10 milliseconds, and pauses | None |
| **Reduce motion** | Shows each step as it ends and each wait as it starts. Starts checked when the system asks for reduced motion | None |
| List of sections | Goes to the start of a section; the current one is marked (`aria-current="step"`). Hidden when the timeline has no section | None |
| List of timelines | Links to the other timelines of the gallery, keeping `theme` | None |

Under the canvas, a line read by a screen reader (`aria-live="polite"`) holds the words of
the current step. The canvas is one picture (`role="img"`) named by the title and the
description of the timeline. The counter beside the clock says "Step 6 of 10".

## The showroom

The showroom shows everything the product can do today, on one page, at the root of the
development server and as one offline file
([Browse the showroom](../guide/player/browse-the-showroom.md)).

| | |
|---|---|
| **Syntax** | `http://127.0.0.1:5173/?theme=<light or dark>`, or the offline file `showroom.html?theme=<light or dark>`, with an anchor `#stories`, `#layout`, `#layout-<fixture>`, `#bindings`, `#binding-<fixture>`, `#edits`, `#edit-<story>`, `#timelines`, `#capabilities`, `#area-<area>`, `#components`, `#component-<id>`, `#studio`, `#control-<name>` such as `#control-save-state`, `#assets` or `#themes` |
| **Default** | No `theme`: the theme the system asks for, followed when it changes |
| **Limits** | The golden presentations are compiled by `lonely-chart build` when the page is built or first served, so the server and `pnpm showroom` need Rust and cargo. A `theme` other than `light` or `dark` is ignored. An address with `?plan=` goes on to the player of a story |
| **Since** | 2026-12-11 ([the brief](../project/briefs/2026-12-11-the-owner-asks-for-a-showroom.md)) |

| Section | What it holds | Where it comes from |
|---|---|---|
| Stories | Each golden presentation: the end of its first scene, its views and scenes, what the didactic pass found in it, and **Open the story** | Every `examples/golden/<name>/document.lcl.xml`, or `document.lcl` for one in YAML, compiled by the plugin `lonely-chart-golden-stories` of `vite.config.ts` into the module `virtual:golden-stories` |
| Automatic layout | Each view the compiler lays out, as a story tile: its boxes in layers, its connectors along their routes, what the didactic pass found, and **Open the story** | The fixtures named by `LAYOUT_FIXTURES` of `packages/player/src/showroom/stories.ts`, 55, 56, 82, 83 and 89 of `tests/fixtures/valid/`, the last three drawn from Mermaid files, compiled with the stories into `LAYOUTS` of `virtual:golden-stories` |
| Edits | The editor of a presentation: the source of the OSI Model at scene 3, 1.5 seconds in, beside its still, for an edit that compiles (a longer title) and one with an error (`<reveal target="mesage"/>`, underlined, the still showing the last version that compiled), from `PRESENTATION_EDIT`, compiled by the compiler in WebAssembly when the page is built in `renderedPresentationEdit` of `studio-controls.ts`, with `editorStates` of `packages/player/src/showroom/presentation-edit.ts`. Then each golden presentation at the end of its first scene, before and after the patch of a drag of its first box of an entity 160 units to the right, with the operation, such as `set views/stack/appearances/application/at [920, 100]`, and the appearance the patch replaces | `dragOfFirstBox` of `packages/player/src/showroom/edits.ts`, which makes the patch in the form the compiler's session gives and applies it with `applyPatch` of the runtime |
| Timelines | Each timeline of the gallery, as a tile | `GALLERY` of `packages/player/src/gallery/` |
| Capabilities | A specimen of every object, animation and camera move of the engine, in the 16 areas of `AREAS`, each tile listing the names it shows | `SPECIMENS` of `packages/player/src/showroom/` |
| Components | Each component the golden presentations use, once: its states, their texts, and how a thing of it reads in each, `web-1: Pending` for a Pod named in its appearance and `DATA` for the packet, which is not | The components of the plans of `virtual:golden-stories`, by `shownComponents` |
| Studio controls | The tile The shell, `#studio-shell`: the studio's shell in its seven states, rendered by `renderShellStates` of `@lonely-chart/studio/specimens` with the OSI Model and, for "A Mermaid view", fixture 82 compiled with its Mermaid file; the page draws the first scene of the state's plan into the canvas of the states that have one. Then each control of the design system of the studio, in each of its states, the light theme and the dark one side by side; a state a pointer or the keyboard brings shown by the attribute React Aria sets | `renderSpecimens` of `@lonely-chart/design-system/specimens`, rendered to static markup in Node by the plugin `lonely-chart-studio-controls` into `virtual:studio-controls`, with the style sheet of the design system ([the design system](design-system.md#the-specimens)) |
| Signals and bindings | Each canvas whose places are expressions of signals, as a story tile at the moment its first `set` starts: the secant line of x² at x = 1, whose end follows two derived signals of `h` while the `set` moves it | The fixtures named by `BINDING_FIXTURES` of `packages/player/src/showroom/stories.ts`, fixture 10 of `tests/fixtures/valid/`, compiled with the stories into `BOUND` of `virtual:golden-stories` |
| Hooks | Each story whose views have hooks, as a story tile at the moment its first callout is open, `#hook-<fixture>`; **Open the story** plays its dives, rises and pictures. Then one tile of hooks opened by hand, `#hook-by-hand-<fixture>`, for the first of them whose first view has a dive: where a viewer ends who follows the first dive of each view, up to three, with the breadcrumb, the words of the marks of the first view, and what the outline says when the story itself dives (`handTour` of `packages/player/src/showroom/hooks.ts`) | The fixtures named by `HOOK_FIXTURES` of `packages/player/src/showroom/stories.ts`, fixtures 134, 137 and 139 of `tests/fixtures/valid/`, compiled with the stories into `HOOKED` of `virtual:golden-stories`, each with the pictures its offline file carries |
| Assets | Each SVG file of the asset sets, by set | Every `libraries/assets/<set>/*.svg` |
| Themes | Each color token of both themes, with its value and its contrast against `color.canvas` | `libraries/themes/<theme>/tokens.json` |

A tile of a timeline shows a still: the latest end of a step whose frame has at least four
fifths of the most marks any end has. Its controls:

| Control | Effect |
|---|---|
| **Play** / **Pause** (`aria-pressed`) | Plays the timeline in the tile from its start on its own clock, with the words of each step under it; another tile that plays stops. At the end the still comes back. With reduced motion, each step is shown as it ends |
| **Open** | Opens the timeline in a dialog with `TimelinePlayer`, its controls and its keys |
| **Open the story** | Opens the story in a dialog with `Player`, its controls, its outline and its keys. Above it, the tile says what the story uses of the language: "Uses groups, reveal, spotlight, move, zoom, pan, states of a component, morph, checkpoints." for the OSI Model. Under that line, the tile lists what the didactic pass found in the story, one line a finding, as "Info LCL-D002: A viewer can finish the story without meeting the objective `recovery`: ..." for Kubernetes Internals, or "The didactic pass finds nothing to correct." for the OSI Model |
| **Close**, Escape | Closes the dialog, stops the player and removes it |

A tile is recorded only when it comes within one screen height of the viewport, so the page
opens without recording every timeline. The tiles that come near wait in a queue that records
one tile per task, `oneAtATime` of `packages/player/src/showroom/queue.ts`, so that a fast
scroll never records a whole section in one long task; in Chrome on an Apple M3 Max this
brought the longest freeze of a walk down the page from a median of 309 ms to 201 ms
([the note](../verification/2026-12-11-the-offline-showroom.md)). A tile that typesets TeX loads MathJax first, once
for the page. Until a tile is recorded, its canvas is marked `aria-busy` and its buttons are
disabled. Each canvas is one picture (`role="img"`) named by the title and the description.

### The offline showroom

`pnpm showroom` writes the whole showroom into one file, `showroom.html` at the root of the
repository (ignored by git), which opens from the disk with no server and no network.

| | |
|---|---|
| **Command** | `pnpm showroom`, which runs `packages/player/scripts/showroom.mjs`; `make check` runs it too |
| **Writes** | `showroom.html` at the root of the repository, about 11 MiB, most of it MathJax and its fonts |
| **Holds** | One script, with MathJax and every font of it, one style sheet, every asset as a data address, the golden presentations compiled when it was written, and an HTML comment with the license notice of lonely-chart and of the 14 third-party packages it bundles: MathJax and its font under Apache-2.0, `d3-ease` under BSD-3-Clause, and eleven D3 modules under ISC |
| **Policy** | `default-src 'none'`; the script and the style element only by their SHA-256 hashes; style attributes, for the swatches of the themes; pictures only as `data:` addresses, and as `blob:` addresses, which the page makes itself to draw the PNG of **Export frame**. The page fetches nothing |
| **Speed** | In Chrome on an Apple M3 Max, served alone: the first content painted in 152 to 192 ms and the page loaded in 269 to 394 ms over five loads; a recorded tile plays at the rate of the screen, a 95th percentile of 9.2 ms between frames at 120 Hz ([the note](../verification/2026-12-11-the-offline-showroom.md)) |
| **Limits** | It shows the product as it was when it was written: run the command again after a change. **Open the story** plays the story inside the file; it has no address `?plan=` |
| **Since** | 2026-12-11 |

`showroomFile(built)` of `packages/player/src/showroom/file.ts` writes the page from the
built script and style sheet and their hashes. The script comes from `scriptText`, which
writes each `<!--`, `<script` and `</script` of the build, such as text of a golden
presentation, with `\x3C` for its `<`; `showroomFile` throws when the script still holds one,
or the style sheet holds `</style`, since either could end its element early. Escaping the
plans in the module would not be enough: the minifier writes `\u003c` back as `<`.

### The parts of the showroom

| Item | Signature | What it does |
|---|---|---|
| `Specimen` | `GalleryEntry & { area: AreaId; shows: readonly string[] }` | A short timeline that shows one capability; `shows` names the exports of `@lonely-chart/visual-runtime` its program uses |
| `AreaId`, `Area`, `AREAS` | `{ id, title, description }`, 16 of them | The areas of the engine, in the order of the page: geometry, text, creation, transform, motion, composition, numbers, plots, fields, tex, layout, solids, camera, graphs, indication, files |
| `SPECIMENS` | `readonly Specimen[]` | Every specimen, area by area. A specimen file is `src/showroom/specimens/<area>.ts` and exports `<area>: readonly Specimen[]` |
| `ASSETS` | `readonly { set, id, url }[]` | Every SVG file of the asset sets, set by set, read by `import.meta.glob` |
| `shownComponents` | `(stories: { id, plan }[]) => { id, title, story, example, states: { name, text, label }[] }[]` | The components of the golden presentations, each once, in the order of the presentations; `example` is the `text` the first appearance of one of its entities writes, or null, and each `label` is what `stateLabel` gives for it |
| `swatches` | `(name: ThemeName) => { token, value, contrast }[]` | Every color token of a theme with its contrast against the canvas |
| `contrast`, `luminance` | `(a: string, b: string) => number`, `(hex: string) => number` | The contrast ratio and the relative luminance of WCAG 2.2: `contrast("#000000", "#ffffff")` is 21 |
| `oneAtATime` | `(turn?: () => Promise<void>) => (job: () => unknown) => void` | The queue that records the tiles one per task, in the order they come near, waiting for a job that waits and going on after one that fails |
| `goldenStories` | `(repository: string) => Plugin` | The plugin of Vite that serves `virtual:golden-stories`, used by the development server and by `pnpm showroom` |
| `goldenDocuments` | `(repository: string) => string[]` | The document of each folder of `examples/golden/`, by name: its `document.lcl.xml`, or its `document.lcl` when it has no document in XML. A folder that is a link is skipped; a document that is a link or a special file throws "`<path>` is not a regular file", so a branch cannot make the build copy a file from outside the repository |
| `showroomFile` | `(built: { script, style, scriptHash, styleHash }) => string` | The page of the offline showroom, described above |
| `compileGoldenStories` | `(repository: string) => { id, title, plan, findings }[]` | Compiles every golden presentation with `lonely-chart build` in a folder outside the repository, and keeps the didactic findings the command prints. Throws with the diagnostics when a document does not compile. Runs in Node only |
| `commandLine` | `(repository: string) => string` | The path of the command line of the repository, after `cargo build -p lonely-chart` brings it up to date. `compileGoldenStories` and `compileDocuments` ask Cargo once and run the program for each document, since `cargo run` for each one checked the whole workspace again and waited for Cargo's lock on the build folder ([the note](../verification/2026-12-12-the-tests-that-failed-at-random.md)). Runs in Node only |
| `STORIES` of `virtual:golden-stories` | `readonly { id, title, plan: Plan, findings: Finding[] }[]` | The compiled golden presentations, as the page receives them; `LAYOUTS`, `DIAGRAMS` and `REPOSITORIES` hold the documents of the sections Automatic layout, Diagram gallery and Repositories in the same form |
| `REPOSITORY_DOCUMENTS`, `repositoryDocuments` | `readonly string[]`, `(repository: string) => string[]` | The documents of the section Repositories, from the root of the repository: fixture 96, `tests/fixtures/valid/96-evidence/document.lcl.xml`, the document discovery writes from the sample, `crates/lcl-discover/tests/payment-platform/document.lcl.xml`, and fixture 118, `tests/fixtures/valid/118-capture/document.lcl.xml`, whose picture the showroom's player shows; and the same as absolute paths |
| `picturesOf` | `(folder: string, plan: string) => Record<string, string>` | The pictures the captures of a plan name, read from `folder` as regular files that start as a PNG and are at most 6 MiB, as `data:image/png` addresses by path; the showroom passes them to its player |
| `didacticFindings` | `(output: string) => Finding[]` | The findings of the didactic pass in the output of `build` or `validate`: each line `warning[LCL-D...]` or `info[LCL-D...]`, as `{ severity, code, message }`, in the order printed |
| `didacticLines` | `(findings: readonly Finding[]) => string[]` | The lines a tile shows: `Warning LCL-D004: ...` or `Info LCL-D002: ...`, or "The didactic pass finds nothing to correct." |

```ts
// packages/player/src/showroom/specimens/text.ts
const groups: Specimen = {
  id: "text-groups",
  area: "text",
  title: "Groups in a row and in a grid",
  description: "Six squares are arranged in a row, then rearranged into a grid of two rows and three columns.",
  shows: ["Group", "VGroup"],
  construct(stage) {
    /* … */
  },
};
```

`packages/player/test/showroom.test.ts` holds the rule that the showroom follows every
change ([what a change shows](../contributing/development.md#what-a-change-shows)):

| Test | Refuses |
|---|---|
| Shows every object, animation and camera move | An export of the objects, the animations or the camera moves of the engine that no specimen names in `shows`, when `EXEMPT` gives no reason. A class and its function, such as `Create` and `create`, count as one |
| Exempts only names the engine has | A reason in `EXEMPT` for a name the engine no longer has |
| Names each timeline once | An id used twice across the gallery and the specimens |
| Puts every specimen in an area | A specimen of an unknown area, or an area with no specimen |
| Records the example of the guide | An example of [Browse the showroom](../guide/player/browse-the-showroom.md#add-a-specimen) that no longer records |
| Has every SVG file of the asset sets | A file of `libraries/assets/` the page does not show |
| The offline showroom | A page whose policy lets in more than its own script, style sheet and data pictures, or that names an outside file with `src` or `href`; a script that holds `<!--`, `<script` or `</script` |
| Each specimen | A name of `shows` that is not an export of the engine or that its file does not use; a timeline shorter than 1 second or longer than 20; a step of 1 second or more that plays with no words; a different frame at the same time forward and backward; a failure to draw in either theme |

## `@lonely-chart/visual-runtime`

The runtime computes what the canvas shows at a position of a story. It has no clock and no
DOM: every function is pure, so the same position always gives the same frame.

| Item | Signature | What it gives |
|---|---|---|
| `PlanIndex` | `new PlanIndex(plan: Plan, { images? })` | The plan with its lookups: `view`, `appearance`, `entity`, `relation`, `component`, `story`, `scene`, `size`, `keysOf`, `resolve`, `stateText`, `initialState`, and `imageAddress(path)`, the `data:` address of a picture of `images`, a map by path that the page checked, or undefined. Throws `PlanVersionError` when `plan.plan` is not `PLAN_VERSION` |
| `PLAN_VERSION` | `0` | The form of plan this runtime reads |
| `PlanVersionError` | `class extends Error` | The error of a plan of another form, with `version` |
| `Position` | `{ story: string; path: readonly string[]; timeMs: number }` | A place in a story: the scenes taken from the first, and the time in the last |
| `stateAt` | `(index, position, options?) => WorldState` | What is true of the world at the position: shown keys, opacity, places, states of components, emphasis, camera, and the value of each signal a `set` moved |
| `frameAt` | `(index, position, options?) => Frame` | The drawing at the position: the camera, the background of the view as a paint, a word of the theme such as `pale-yellow` as the token it names and a hexadecimal as written, `null` when the view writes none, and one `NodeFrame` per visible node, in order. A node's `opacity` says how far it is revealed and faded, and its `dimmed`, from 0 to 1, how far a spotlight that does not name it dims it. Its `labels` are its text: for an entity with a component, the text of its state, after the appearance's `text` and a colon when it writes one (`web-2: Running`), and two labels that crossfade while the state changes |
| `compose` | `(index, state, options?: FrameOptions) => Frame` | The drawing of a state |
| `handPoints` | `(points, at) => Point[] \| null` | The points of a line drawn by hand in scene units: each `[x, y]` of its `points` from its `at`. `handPoints([[0, 0], [12, 4]], [100, 50])` is `[[100, 50], [112, 54]]`; fewer than two points of two numbers give `null`. `frameAt` draws such a line through them, its box the box around them, and a box of shape `diamond` as a diamond |
| `connect` | `(from: Box, to: Box, elbow: boolean, options?: ConnectOptions) => Point[]` | The points of a connector between two boxes, its ends `CONNECTOR_END_GAP` before the outlines. Straight: from outline to outline, or from the middles of `fromSide` and `toSide`. Elbow: from the sides that face each other, turning halfway, one segment when they overlap by `ELBOW_STRAIGHT_OVERLAP` (24) units across; when that would cross a box of `around`, or a side is fixed, the route of `routeAround`. With `via`, the route of `throughBends`. For two boxes 100 by 60 at 0 and 600, `connect(a, b, true, { around: [{ x: 300, y: 200, width: 50, height: 50 }] })` is `[[100, 30], [594, 30]]`: nothing stands in the way |
| `ConnectOptions` | `{ via?: readonly Point[]; fromSide?: Side \| null; toSide?: Side \| null; around?: readonly Box[] }` | The bends, the fixed sides and the boxes an elbow goes around. `frameAt` gives an elbow every other box, line or connector excepted, of its view |
| `throughBends` | `(from, to, via, elbow, fromSide?, toSide?, around?) => Point[]` | The route through the bends, not shortened. Straight: from the outline, toward the first bend, to the outline, from the last. Elbow: each two points joined by one turn, on the sides whose route is shortest, each turn counting `ROUTE_TURN_COST`, with a cost of 240 units for a route that turns back on itself, leaves or enters a box against its side, or crosses a box. Two boxes 100 by 60, at 0 and 400, with one bend at `[250, 200]`, give `[[50, 60], [50, 200], [250, 200], [450, 200], [450, 60]]` |
| `routeAround` | `(from, to, obstacles, fromSides?, toSides?) => Point[] \| null` | An orthogonal route from a side of `from` to a side of `to` that keeps `ROUTE_CLEARANCE` from every obstacle, the shortest with each turn counting `ROUTE_TURN_COST`, by A* on the lines along the padded edges of the boxes; an obstacle that overlaps an end is left out. Null when none exists. Remembers 512 routes |
| `crosses` | `(points, boxes) => boolean` | Whether a polyline passes through the inside of one of the boxes |
| `sideMiddle`, `facingSide`, `outline` | `(box, side)`, `(box, toward)`, `(box, toward)` | The middle of a side; the side that faces a point, `facingSide(box, [400, 40])` being `"right"` for a box at 0, 0, 100 by 60; where the outline of a rectangle, an ellipse or a diamond meets the line from its middle toward a point |
| `isSide`, `SIDES`, `Side` | `(word) => boolean`, `["top", "right", "bottom", "left"]` | The sides an end can be fixed to |
| `ROUTE_CLEARANCE`, `ROUTE_TURN_COST`, `CONNECTOR_END_GAP` | `24`, `60`, `6` | The space a route keeps from the boxes and the length it runs out of a side; what a turn costs in units of length; how far before an outline a connector stops, so its tip is seen |
| `stateLabel` | `(written: string \| null \| undefined, state: string) => string` | The label of a thing of a component: `stateLabel("web-2", "Running")` is `"web-2: Running"`, and `stateLabel(null, "DATA")` is `"DATA"` |
| `outlineAt` | `(index, position, options?) => Outline` | `{ scene, shown, changes }`: the text of the outline |
| `objectsAt` | `(index, position, options?) => CanvasObject[]` | The objects the keyboard can reach, in reading order: `{ key, name, text, focus, x, y, width, height }` |
| `nearest` | `(objects, fromKey, direction) => CanvasObject \| null` | The object an arrow key moves to, `direction` being `"left"`, `"right"`, `"up"` or `"down"`; null past the edge or from a key that is not among the objects |
| `describeObject` | `(object) => string` | What is said when the cursor reaches an object, such as "Physical, pointed at." |
| `objectsIn` | `(index, state: WorldState) => CanvasObject[]` | The objects of a state, as `objectsAt` gives those of a position; the player gives it the state of exploring |
| `Exploration` | `{ entity: string \| null; view: string \| null; callout?: string \| null; dives?: readonly DiveState[] }` | Where a viewer explores: the selected entity, or null for a hook opened by hand with none; the view on screen; the hook whose callout is open; the views dived from, the nearest last. It holds no position, since exploring does not move the story |
| `startExploring` | `(index, position, entity, options?) => Exploration` | Leaves the story for an entity: the story's view when it shows the entity, otherwise the first view that does. Throws "The plan has no entity `<id>` to explore." |
| `drillTo` | `(index, from: Exploration, entity) => Exploration` | Selects another entity: the view stays when it shows it, otherwise the first view that does, otherwise it stays. Throws as `startExploring` |
| `exploreState`, `exploreFrame` | `(index, position, exploration, options?, motion?: HandMotion) => WorldState`, `Frame` | The world and the frame while exploring, as the table of exploring above describes them; with `motion`, `{ from: Exploration; progress }`, on the way from `from` to `exploration`: a callout opening or closing, or a dive or a rise. `exploreFrame` takes `FrameOptions` |
| `hooksIn` | `(index, view) => HookChoice[]` | The hooks of a view in reading order, `{ id, kind, region, label, title }`, `label` being the words of the mark. `hooksIn(index, "journey").map((hook) => hook.label)` is `["Diagram: The refund policy", "Zoom into: Process"]` in fixture 134 |
| `storyHooks` | `(index, position, options?) => Exploration` | What the story shows at a position as a place to explore from, with no selection: its view, its open callout and its dives; during a dive or a rise, where it ends |
| `openHook` | `(index, from: Exploration, id) => Exploration` | Opens a hook of the view on screen: an image or a view as the callout, or a dive into its view that keeps the view left, `{ view, camera: null, anchor }`, and leaves the selection. Throws "The view `<view>` has no hook `<id>` to open." |
| `closeInnermost` | `(from: Exploration) => Exploration \| null` | The callout closed, otherwise the last dive risen; null when nothing is open |
| `riseTo` | `(from: Exploration, level) => Exploration` | Rises to a level of the breadcrumb, 0 being the view the first dive left. Throws "There is no view to rise to at level <n>." |
| `trail` | `(index, view, dives) => Crumb[]` | The breadcrumb, `{ view, title }` for each view dived from and the view on screen; empty with no dive |
| `handDuration` | `(from, to, options?) => number` | How long the player plays a motion by hand: `HAND_CALLOUT_MS` (800), `HAND_DIVE_MS` (1,200), `HAND_REDUCED_MS` (200) with reduced motion, or 0 when nothing moves |
| `FrameOptions` | `StateOptions & { sheet?: number }` | How `frameAt`, `compose` and `exploreFrame` draw for the screen: `sheet`, the proportions of a small stage, draws a callout as a sheet over its lower half |
| `detailsOf` | `(index, position, entity, options?) => EntityDetails` | `{ entity, title, description, state, relations, views, evidence }`: the panel's content; `relations` holds `{ relation, sentence, entity, title }`, `views` holds `{ id, title }` and `evidence` the `EvidenceLine` of each record the entity cites |
| `evidenceOf` | `(index, ids: readonly string[]) => EvidenceLine[]` | The records with these identifiers, in that order, as `{ id, kind, claim, cited, what, path, repository, revision, note, stale, link, capture }`, in the words of the table of exploring, `capture` the `CaptureLine` of a capture or null; an identifier with no record is left out. `evidenceOf(index, ["capture-source"])[0].cited` is "Cited as source-backed" |
| `captureOf` | `(record: Evidence) => CaptureLine \| null` | What a capture saw: `{ image, route, selector, region, requests, description }`, the region only with a selector, or null for a record of another kind or one without its picture or page |
| `sourceLink` | `(repository, record) => SourceLink \| null` | `{ href, host }`, the link to the place a record points at, made by the rules of the row Links above, or null |
| `explorable` | `(index, key) => boolean` | Whether a key of a frame names an entity; a key ending in `~before`, drawn during a crossfade, counts as its entity |
| `viewsOf`, `viewTitle`, `storyView` | `(index, entity)`, `(index, view)`, `(index, position, options?)` | The views that show an entity in document order; a view's title; the view the story shows at a position, the one being entered during a change |
| `applyPatch` | `(plan: Plan \| null, patch: readonly PatchChange[]) => Plan` | The plan after the patch of a transaction ([a change](compiler.md#a-change)): each change replaces one whole part found by its identifier, and every other part is the same object as before. The plan given is not changed. Throws "The patch names the view `<id>`, which the plan does not have." for a part it cannot find, and "The patch changes a part of a plan, but there is no plan yet." |
| `pathTo` | `(story, sceneId) => string[] \| undefined` | The shortest path along `next` from the first scene |
| `onlyNext` | `(scene) => string \| undefined` | The scene that follows when the scene offers no choice |
| `sceneTitle` | `(scene) => string` | The name of a scene: its `title`, such as "What TCP/IP implements", or else its identifier in words, `the-network` giving "The network" |
| `ease` | `(easing, progress) => number` | The eased progress of a CSS cubic Bézier curve |
| `evaluate` | `(tree: Expression, read: (signal: string) => number) => number` | The value of the tree of an expression, as `lcl::expression::evaluate` gives it: `evaluate({ op: "round", args: [{ number: -2.5 }] }, () => 0)` is -2. A comparison gives 1 or 0; an unknown operator, a call given the wrong count, or a tree deeper than `MAX_TREE_DEPTH` gives `NaN`. The tree is written once as a program for a stack and kept ([the expressions](expressions.md#in-the-player)) |
| `MAX_TREE_DEPTH` | `1024` | How deep a tree may nest before `evaluate` gives `NaN`; the compiler writes none deeper |
| `signalReader` | `(signals: readonly Signal[], set: Record<string, number>) => (signal: string) => number` | The value of every signal at a moment: what a `set` gave it, its `initial` value, 0, or its expression of the others worked out once; `NaN` for a signal the plan does not declare or one that reads itself |
| `bound` | `(value: PropertyValue \| undefined, read) => PropertyValue \| undefined` | A value of the plan with each binding worked out: `bound([{ expression: "=h", tree: { signal: "h" } }, 540], () => 960)` is `[960, 540]`; `undefined` when a binding is not a finite number |
| `isBinding`, `holdsBinding` | `(value: PropertyValue \| undefined) => boolean` | Whether a value is a binding; whether it holds one, itself or in a list |
| `SPOTLIGHT_DIM` | `0.5` | How much of its opacity a spotlight takes from the shape of what it does not name; the label turns to the muted color instead |
| `DEFAULT_SIZE` | `[200, 80]` | The size of an appearance that names none |
| `DEFAULT_VIEW_SIZE` | `[1920, 1080]` | The size of a view that names none, unless the plan gives `View.size` for a Mermaid view that does not fit it |
| `NodeFrame.shape` | `"rectangle" \| "rounded" \| "ellipse" \| "diamond" \| "note" \| "cylinder" \| "circle" \| "page" \| "bracket" \| "text" \| "line" \| "connector" \| "frame"` | The shape the renderer draws; a part of a Mermaid, a Draw.io, an Excalidraw or a BPMN view has the shape its file gave it ([design 23](../architecture/designs/23-mermaid-views.md), [design 30](../architecture/designs/30-drawings-with-hooks.md)) |
| `NodeFrame.line`, `NodeFrame.head`, `NodeFrame.tail` | `LineStyle`, `"solid" \| "dashed" \| "dotted" \| "thick"`; `HeadStyle`, one of `HEAD_STYLES` | The line and the tips at the end and at the start of a link of a Mermaid or a Draw.io view, or of a connector or a line of a canvas that writes them, absent elsewhere |
| `HEAD_STYLES` | `"none"`, `"arrow"`, `"open"`, `"triangle"`, `"triangle-outline"`, `"bar"`, `"circle"`, `"circle-outline"`, `"diamond"`, `"diamond-outline"`, `"crowfoot-one"`, `"crowfoot-many"`, `"crowfoot-one-or-many"`, `"cross"`, `"hollow-triangle"`, `"hollow-diamond"`, `"hollow-circle"`, `"slash"` | Every tip a connector or a line may end with: the first fourteen, in the order the style panel offers them, and the hollow ends and the slash a drawing of Draw.io or Excalidraw gives |
| `NodeFrame.labelAt` | `[number, number]` | Where the label of a line of a drawing, or of a BPMN event, gateway or data element, stands: the center of its text, which the drawing gives; it moves with a morph |
| `NodeFrame.titled` | `boolean` | A lane or a container of a drawing, whose label stands at its top rather than in its middle |
| `NodeFrame.titleSide` | `"left" \| "top"` | Where the title of a frame of a BPMN view stands: along the band at its left, turned to read from bottom to top, as a pool or a lane, or at its top |
| `NodeFrame.border`, `BORDER_STYLES`, `BorderStyle` | `"thin"`, `"thick"`, `"double"`, `"dashed"`, `"dotted"`, `"dashed-double"` | The outline of a box of a BPMN view, from the plan's `border`; absent for a plain outline |
| `NodeFrame.markers` | `readonly string[]` | The marks of BPMN drawn on a box, from the plan's `markers` |
| `NodeFrame.rounding` | `number` | The radius of a rounded box's corners as a share of its shorter side: `DRAWIO_ROUNDING`, `0.15`, in a Draw.io view, `EXCALIDRAW_ROUNDING`, `0.25`, in an Excalidraw view, and `BPMN_ROUNDING`, `0.125`, in a BPMN view, as each tool draws them; `0` for a rectangle of a BPMN view, which has square corners; a pill's `0.5` when absent |
| `NodeFrame.wrap` | `boolean` | A label of a drawing, wrapped between words to its box at the largest size that fits, its line breaks kept |
| `NodeFrame.bends` | `readonly Point[]` | The `via` of a connector, in scene units, absent when it writes none; the studio puts a handle on each |
| `NodeFrame.lifeline` | `number` | How far below its box a participant's lifeline reaches, in scene units |
| `NodeFrame.place` | `[scale, dx, dy]` | Where a node of another view is drawn in the units of the view on screen: the node at `x`, `y` in its own view's units, scaled by `scale` and moved by `dx`, `dy`. A node of a callout and a node of the view a dive enters have one; the renderer draws it inside `matrix(scale 0 0 scale dx dy)` |
| `WorldState.callout`, `CalloutState` | `{ view, hook, progress, reduced } \| null` | The callout on screen: the hook, how far it is open from 0 to 1, and whether it opened with reduced motion |
| `WorldState.dives`, `DiveState` | `readonly { view, camera, anchor }[]` | The views the story or the viewer dived from to reach the view on screen, the nearest last, each with the camera it had, to which a rise returns, and the region of the hook dived through |
| `TransitionState.anchor` | `Rect \| null` | The region a dive or a rise passes through, in units of the view above |
| `hookOf` | `(index, view, hook) => Hook \| undefined` | A hook of a view by its `id` |
| `captionSize` | `(words: string, width: number) => number` | The size of a callout's caption under a panel of a width: `CAPTION_SIZE`, or less when the words, each letter taken as half the size wide, would be wider than the panel. `captionSize("The refund policy", 960)` is 28 |
| `calloutCamera` | `(hook, whole: Rect) => Rect` | The camera of an open callout: the region, the panel and the caption's line, grown by `CALLOUT_MARGIN`, `60`, at the proportions of `whole` |
| `zoomRect` | `(from: Rect, to: Rect, progress) => Rect` | The camera of a dive at a progress: its size changes by the same factor in each equal step, so the zoom feels even, and the point that stays still is the one both rectangles share |
| `imageMark` | `(hook, box, address, opacity) => Mark` | The picture of a hook of kind `image` at `box`, `hook/<id>/image`, its `alt` the caption; without an address, the words `IMAGE_MISSING` in the middle of the box, `hook/<id>/missing` |
| `IMAGE_MISSING` | `"The image is not with this plan."` | What a callout says of a picture the page does not have |
| `CALLOUT_MARGIN`, `CALLOUT_PADDING`, `REGION_PADDING`, `CAPTION_SIZE`, `HOOK_STROKE` | `60`, `16`, `12`, `28`, `4` | The room the camera leaves around an open callout, between a callout's panel and the view in it, and between a region and its outline; the size of a caption; the width of the region's outline and the leader line, in scene units |
| `placing`, `Placement` | `(from: Rect, to: Rect) => [scale, dx, dy]` | The placement that draws the rectangle `from` of a view inside the rectangle `to`, at the largest scale that keeps its proportions, centered |
| `Frame.marks` of a hook | `hook/<id>/region`, `hook/<id>/leader`, `hook/<id>/caption`, `dive/<view>/region` | The outline of the region, the leader line and the caption of an open callout, and the region's frame during a dive, as path and text marks in `color.focus` and `color.text`. The nodes of a callout are `hook/<id>/panel` and `hook/<id>/<key of the view's node>` |
| `NodeFrame.hatch`, `.hand`, `.font` | `"hachure" \| "cross-hatch"`, `"artist" \| "cartoonist"`, `"hand" \| "code"` | The drawn look of a canvas: the lines of a fill, the hand of a line and the letters of the words. Absent for a solid fill, a clean line and the font of the theme |
| `NodeFrame.backdrop` | `boolean` | A part of a Mermaid file that the document does not name: drawn from the first frame, at full opacity, and a backdrop link at the opacity of the fainter of its ends |

Exploring the OSI Model, as `packages/visual-runtime/test/explore.test.ts` checks:

```ts
const position = { story: "main", path: ["seven-layers", "two-hosts", "down-the-sender"], timeMs: 4400 };
const transport = startExploring(osi, position, "transport"); // { entity: "transport", view: "hosts" }
drillTo(osi, transport, "tcp-ip-transport"); // { entity: "tcp-ip-transport", view: "models" }
detailsOf(osi, position, "message").state; // "0110 1001 0011 1010 1100 0101"
exploreFrame(osi, position, transport); // frameAt(osi, position) is unchanged afterward
```

`options` is `{ reducedMotion?: boolean }`. At the end of "Down the sender", the arrow keys
walk the OSI Model like this, as `packages/visual-runtime/test/navigation.test.ts` checks:

```ts
const objects = objectsAt(osi, { story: "main", path: ["seven-layers", "two-hosts", "down-the-sender"], timeMs: 4400 });
nearest(objects, "application", "down")?.name; // "Presentation"
nearest(objects, "transport", "right")?.key; // "hosts/receiver-transport", on the same row
nearest(objects, "message", "down")?.name; // "The cable between the two hosts"
nearest(objects, "hosts/receiver-physical", "right"); // null
```

The runtime test
(`packages/visual-runtime/test/runtime.test.ts`) checks, among others, that a layer of the OSI
Model is halfway between its two places in the middle of the morph of "Two hosts", which
lasts 1.2 seconds:

```ts
const osi = new PlanIndex(plan);
const position = { story: "main", path: ["seven-layers", "two-hosts"], timeMs: 600 };
const application = frameAt(osi, position).nodes.find((node) => node.key === "application");
// From x = 760 in the column of seven layers to x = 160 in the sender's stack.
expect(application?.x).toBeCloseTo((760 + 160) / 2, 6);
```

## `@lonely-chart/renderer-svg`

| Item | Signature | What it does |
|---|---|---|
| `createRenderer` | `(svg: SVGSVGElement, theme: Theme) => Renderer` | Draws frames into the element |
| `Renderer.render` | `(frame: Frame) => void` | Draws a frame. A node keeps its element from frame to frame and moves by one `transform`; a node that left the frame is removed |
| `Renderer.setViewport` | `(width: number, height: number) => void` | The size of the element in pixels, for culling and the size of labels |
| `Renderer.setTheme` | `(theme: Theme) => void` | Draws with another theme: every node takes its colors again on the next `render`, so render the current frame after it |
| `Renderer.setCursor` | `(key: string \| null) => void` | Rings the node with this key on the next `render`, or no node with null. A frame without the node, or where it is a connector, draws no ring |
| `CURSOR_GAP` | `8` | How far the ring of the cursor stands outside its node, in scene units |
| `Renderer.setSelection` | `(keys: readonly string[]) => void` | Outlines the nodes with these keys on the next `render`, as the studio shows what is selected: one pixel, square, `SELECTION_GAP_PIXELS` outside each node or around a connector's points, in `color.selection` (`Theme.selection`), turned with a turned node around its center. A key the frame does not have is skipped; an empty list outlines nothing |
| `SELECTION_GAP_PIXELS` | `4` | How far the outline of a selection stands outside its node, in pixels on screen ([design 10](../architecture/designs/10-the-studio.md), decision 10) |
| `Renderer.setHandles` | `(key: string \| null, kinds?: HandleKinds) => void` | Draws the handles of a selection on the outline of the box with this key on the next `render`, or none with `null`, in a layer over everything that takes the pointer: with `kinds.resize`, eight square handles, each two elements with `data-handle` set to its compass point, a visible square and a larger transparent target, both with the attribute `cursor` of its direction; with `kinds.rotate`, a round handle above the outline, `data-handle="rotate"`, cursor `grab`, joined by a stem. Both kinds when `kinds` is absent. The handles turn with a turned box, which gets no square handles; a line or a connector gets none |
| `HandleKinds` | `{ resize?: boolean; rotate?: boolean; route?: boolean }` | Which handles `setHandles` draws. With `route`, on a connector, the handles of its route instead: a circle of `ROUTE_HANDLE_PIXELS` on each end, `data-end="from"` or `"to"`, filled with the color of the canvas, and on each bend, `data-bend` set to its index, filled with `color.selection`; a circle of `INSERT_HANDLE_PIXELS` at `INSERT_HANDLE_OPACITY` halfway between each two of them, `data-insert`, cursor `copy`. Each answers the pointer in a circle of `HANDLE_TARGET_PIXELS` and holds a title: "Start", "End", "Bend 1", "Add a bend" |
| `routeHandles` | `(node: NodeFrame) => { ends; bends; inserts }` | Where the handles of a connector's route stand: its first and last points, its `bends`, and the point halfway along the line drawn between each two of those |
| `ROUTE_HANDLE_PIXELS`, `INSERT_HANDLE_PIXELS`, `INSERT_HANDLE_OPACITY` | `10`, `8`, `0.6` | The width of the handle of an end or a bend, and of the handle that adds a bend, in pixels on screen, and the opacity of the latter |
| `ROTATE_HANDLE_PIXELS` | `24` | How far the round handle stands above the middle of the outline, in pixels on screen |
| `Renderer.setConnecting` | `(state: Connecting \| null) => void` | Draws, on the next `render`, the four ports of the box `state.from`, `PORT_OFFSET_PIXELS` outside the middles of its outline, each a dot with `data-port` set to its side (`n`, `e`, `s`, `w`) holding the arrow of `portArrow`, cursor `crosshair`, answering the pointer in a circle of `PORT_TARGET_PIXELS`; with `port` and `to`, a dashed line from that port to the point, `data-connect-line`; with `target`, an outline 3 pixels thick around that box, `data-drop-target`. The box's handles are not drawn while it shows its ports. Turned with a turned box. Nothing with `null` |
| `Connecting` | `{ from: string; port?: Port \| null; to?: [number, number] \| null; target?: string \| null }` | What `setConnecting` draws |
| `Renderer.setGuides` | `(state: Guides \| null) => void` | Draws, on the next `render`, with `grid`, a rectangle `data-grid` over the camera, behind the nodes, filled with the pattern `lc-grid`: a dot of `GRID_DOT_PIXELS` every `grid` scene units in `color.text.muted` at half opacity; and over the nodes, in `data-guides`, each guide as a line one pixel wide in `color.guide` (`Theme.guide`), `data-guide` set to `line` or `gap`, a gap with a line `tick` of `GAP_TICK_PIXELS` either side across each end. Nothing with `null`. The guides take no pointer |
| `Guides`, `Guide` | `{ grid?: number \| null; lines?: Guide[] }`, `{ kind: "line" \| "gap"; x1; y1; x2; y2 }` | What `setGuides` draws, in scene units |
| `GRID_DOT_PIXELS`, `GAP_TICK_PIXELS` | `1.5`, `4` | The width of a dot of the grid, and the half length of the tick across each end of a gap, in pixels on screen |
| `PORTS`, `Port` | `["n", "e", "s", "w"]` | The sides a port stands on |
| `PORT_PIXELS`, `PORT_TARGET_PIXELS`, `PORT_OFFSET_PIXELS`, `PORT_OFFSET_HANDLED_PIXELS` | `16`, `20`, `14`, `28` | The width of a port, of the circle that answers the pointer, and its distance outside the outline, the second on a box that shows its handles, in pixels on screen |
| `portArrow` | `(port: Port, x: number, y: number, size: number) => string` | The path of the arrow inside a port at `x`, `y`, pointing away from its box: its tip `size` beyond the middle, its base `size` before it. `setConnecting` draws it in each port, `data-port-arrow` set to the side, in the color of the canvas, taking no pointer: `portArrow("e", 100, 50, 4)` is `"M 96 46 L 104 50 L 96 54 Z"` |
| `HANDLE_PIXELS` | `8` | The side of a visible handle, in pixels on screen |
| `HANDLE_TARGET_PIXELS` | `24` | The side of the square a handle answers the pointer in, in pixels on screen ([WCAG 2.5.8](https://www.w3.org/TR/WCAG22/#target-size-minimum)) |
| `HANDLES`, `Handle` | `["nw", "n", "ne", "e", "se", "s", "sw", "w"]` | The compass points of the eight handles, clockwise from the top left, and their type |
| `Renderer.drawn` | `number` | How many nodes the last frame drew |
| `Renderer.dispose` | `() => void` | Removes what the renderer added |
| `themeFromTokens` | `(tokens: unknown) => Theme` | The theme read from a file of design tokens, such as `libraries/themes/dark/tokens.json`. Throws "The theme has no token `<path>`." for a file that lacks one |
| `SMALLEST_LABEL_PIXELS` | `6` | A label whose letters would be smaller on the screen is not drawn |
| `labelSize` | `(node: Pick<NodeFrame, "shape" \| "width" \| "height" \| "labels">) => number` | The size of a node's label in scene units: 22 on a connector, otherwise a part of its height shrunk until the longest label fits its width. The studio's field of text takes the same size |
| `labelRegion` | `(node: NodeFrame) => { x, y, width, height } \| null` | The rectangle the words of a node cover, in scene units, wherever the renderer draws them: in a box, under a drawing or a BPMN event, beside or above a line. The width of a letter is the `letterWidth` of its font. Null without words. [Export image](studio.md#export-image) of the studio frames its picture with it |
| `Theme.colors` | `Record<string, string>` | Every color token of the theme by its path under `color`, such as `category.blue`, with which the renderer resolves the paints of marks |
| `Theme.monoFamily` | `string` | The monospaced family of the theme, for a text of a timeline in `mono` and the words of a node whose `font` is `code` |
| `Theme.handFamily` | `string` | The handwriting of the theme, the token `font.family.hand`, for the words of a node whose `font` is `hand` |
| `letterWidth` | `(font?: NodeFrame["font"]) => number` | The width of a letter as a part of its size, with which a label is fitted: 0.61 for `code`, 0.56 otherwise |
| `outlineOf` | `(shape, width, height, radius) => Outline` | The outline of a `rectangle`, a `diamond` or an `ellipse` as points, closed, its corners rounded by `radius` |
| `roughPath` | `(outline, name, hand, { pinned?, once? }?) => string` | The path of an outline drawn by hand, in two passes, one with `once`. The same `name` gives the same path; `pinned` keeps its two ends in place. `hand` is `artist`, up to 2.5 units off, or `cartoonist`, up to 6 |
| `hatchPath` | `(outline, name, hatch, gap, hand) => string` | The lines of a fill inside an outline, `hachure` one way and `cross-hatch` both, `gap` units apart, clean when `hand` is null |
| `hatchOf` | `(strokeWidth: number) => { gap, width }` | The distance between the lines of a fill and their width, for a stroke width |
| `exportSvg` | `(frame: Frame, theme: Theme, text: ExportText, document?: Document) => SVGSVGElement` | A detached `<svg>` of the frame, drawn by a renderer of its own with no viewport, so every label is drawn: no cursor ring, no `data-` attribute, the background the size of the camera, `dy="0.35em"` instead of `dominant-baseline`, `width`, `height`, `xml:lang`, and a `<title>` and a `<desc>` named by `aria-labelledby` and `aria-describedby`. The same frame gives the same element whatever was drawn before |
| `ExportText` | `{ title: string; description: string; language?: string }` | The words of an exported picture; an empty description writes no `<desc>`, and the language is `en` when not given |
| `svgFile` | `(svg: SVGSVGElement) => string` | The text of the file: the XML declaration, the element, and a final line break |
| `pngOf` | `(svg: SVGSVGElement, scale?: number) => Promise<Blob>` | The PNG of an exported SVG, `PNG_SCALE` pixels a unit unless another scale is given, drawn by the browser from an image at a `blob:` address, so the page must allow `img-src blob:`. Rejects with "The PNG would be <w> by <h> pixels, more than a browser draws on one canvas. Export it as SVG, or at a smaller scale." past `MAX_PNG_PIXELS` |
| `PNG_SCALE`, `MAX_PNG_PIXELS` | `2`, `16_777_216` | The pixels a unit of a PNG, and the most pixels of one, the area of 4,096 by 4,096 |
| `pdfFromSvg` | `(svg: SVGSVGElement, options: PdfOptions) => Uint8Array` | The bytes of a one-page PDF 1.7 of an exported SVG. It reads only what the renderer writes: `g` with `transform` and `opacity`, `rect`, `ellipse`, `polyline` with its `marker-end`, `path` in M, L, H, V, C and Z, and `text` with its `tspan`, in hexadecimal colors. Throws `PdfRefusal` for anything else |
| `PdfOptions` | `{ title: string; producer: string; language?: string }` | The title in the document information and shown by a reader in its window, the program, and the language of the catalog, `en` when not given |
| `PdfRefusal` | `class extends Error` | A frame the PDF cannot draw. Its message names what and says what to do: "The scene holds an image, which the PDF export does not draw. Export it as SVG or PNG." |
| `POINTS_PER_UNIT` | `0.75` | Points of the page for one unit of the scene, as 72 points are 96 CSS pixels |
| `DASH` | `"10 6"` | The dashes of a dashed link and of a lifeline, in scene units |
| `DOTS` | `"0.1 8"` | The dots of a dotted link, drawn with round ends, in scene units |
| `cylinderPath` | `(width: number, height: number) => string` | The outline of a store, in cubic curves every exporter reads: `cylinderPath(120, 90)` begins `"M 0 15 C 0 6.716 26.862 0 60 0"` |
| `notation` | `(box: { shape; width; height; border?; markers?; radius }) => Notation` | The notation of BPMN on a box, four paths in the box's units: `inner`, the inner line of a double outline; `outline`, the markers drawn in lines; `solid`, the markers filled; `cut`, the lines drawn in the fill color across a filled marker, as an envelope's flap. An event's or a gateway's marker stands in its middle, a task's kind at its top left, and the loop, the plus of a collapsed subprocess and the tilde of an ad hoc one in a row at its bottom |
| `outsideLabel` | `(node: Pick<NodeFrame, "labels">) => { size: number; lines: string[] }` | The label under a BPMN event, gateway or data element: its lines broken at 16 letters, as a modeler wraps a name into a box of 90, at `OUTSIDE_LABEL_SIZE` |
| `OUTSIDE_LABEL_SIZE`, `BPMN_BAND` | `20`, `60` | The size of a label under a BPMN shape, and the width of the band that holds a pool's or a lane's title, a modeler's 30 at twice its size, in scene units |
| `MARKER_WORDS` | `readonly string[]` | Every marker `notation` draws, the same list as the compiler's `lcl::drawing::MARKERS` |
| `innerInset` | `(box: { width; height }) => number` | How far inside the outline the inner line of a double outline stands: 8% of the shorter side, at least 4 |
| `pagePath`, `bracketPath` | `(width: number, height: number) => string` | The outline of a data object, a page with its top-right corner folded, and the open bracket of an annotation: `pagePath(72, 100)` is `"M 0 0 L 54 0 L 72 18 L 72 100 L 0 100 Z M 54 0 L 54 18 L 72 18"` |
| `wrappedLabel` | `(node) => { size: number; lines: string[] }` | The lines and the size of a wrapped label: the largest size from 28 down to 12 at which its words fit the box at `LINE_HEIGHT`, `1.2`. A note of 320 by 160 that reads "Only paid orders are refunded." gives `{ size: 28, lines: ["Only paid orders", "are refunded."] }` |

The renderer draws the parts of a Mermaid view with the elements the PDF reads: a `rect` for
a rectangle, a pill (its corners half its smaller side) and a note (the canvas color and a
quiet stroke), an `ellipse`, a `path` for a diamond, and a `polyline` for a link and for a
lifeline, dashed with `DASH`. A thick link has twice the connector's stroke. Its tip is the
marker of its head, defined once in the `defs` of the drawing and colored by the theme:
`lc-arrow`, a filled triangle; `lc-open`, a filled chevron; `lc-cross`, a filled cross;
none for `none`. A diamond fits its label to 55% of its width and an ellipse to 75%.

A Draw.io view adds a `path` for a store, a rounded box with corners of `DRAWIO_ROUNDING`, a
lane with its title at its top, and a text with no box. Its line may be dotted, and may have
a tip at its start too, the `marker-start` of its `tail`, which faces away from the line. Its
tips add `lc-triangle`, `lc-diamond`, `lc-circle`, `lc-bar` and `lc-slash`, and the hollow
`lc-hollow-triangle`, `lc-hollow-diamond` and `lc-hollow-circle`, which are filled with the
canvas color and outlined in the line's, so a hollow tip reads as an outline on any ground.
The label of a line stands where the drawing puts it, on a halo of the canvas color so the
line does not cross its letters. A wrapped label is one `text` a line. The PDF export draws
all of these: curves, tips at both ends, and a hollow tip filled and outlined.

A BPMN view adds an `ellipse` for an event, a `path` for a data object and an annotation, and
over each box the four paths of `notation`, in cubic curves and lines that the PDF reads. A
thick outline is two and a half times the stroke, a dashed or a dashed double one is dashed
with `DASH`, a dotted one with `DOTS`. The label of an event, a gateway or a data element
stands under it, where the diagram puts it, at `OUTSIDE_LABEL_SIZE`, `20`, wrapped at 16
letters, with no halo. A pool's or a lane's title is turned with `rotate(-90)` to read from
bottom to top in the middle of a band of `BPMN_BAND`, `60`, at its left, at most 24 large, as
a frame titled at its top is; a pool or a lane, and a closed pool, have square corners.

`Renderer.render` also draws the marks of a frame, which a timeline gives, in a layer over
the nodes and in the order of the frame. A node with a `place` is drawn inside a group whose `transform` starts with
`matrix(scale 0 0 scale dx dy)`, before its own `translate`, so a callout or a dive draws
another view's nodes at their own size and moves them all at once; the PDF of **Export frame**
composes the same matrices. A path mark is a `path` with `d`, `fill`, `stroke`
and their opacities and width, attributes left out when they hold their default. A text
mark is a `text` placed by `transform="matrix(...)"`, anchored at the middle of its
baseline, whose letters are set as text; while it is being written, its letters are in three
`tspan`, the last ones with `fill-opacity="0"`. An image mark is an `image`. It throws "The
image "<key>" has an address the renderer does not draw: use a data:image address of a PNG,
JPEG, GIF, WebP, AVIF or SVG picture, or a relative address." for any other address, and
"The theme has no color token `<path>`." for a paint the theme lacks.

Text is written with `textContent`, never as markup: a label `<img src=x onerror=alert(1)>`
is drawn as those characters, as the renderer test checks. A node wholly outside the camera
is not drawn.

```ts
const svg = exportSvg(frame, theme, { title: "OSI Model: Transport", description: "" });
const file = new Blob([svgFile(svg)], { type: "image/svg+xml" });
const pdf = pdfFromSvg(exportSvg(frame, lightTheme, words), { title: "OSI Model", producer: "lonely-chart" });
```

A PDF centers each label with the widths of Helvetica from Adobe's font metrics, held in
`core-fonts.ts` and written by `tools/core_font_widths.py`; a byte whose width is 0, such as
`²`, is refused like a character outside Windows-1252. `packages/renderer-svg/test/export.test.ts`
checks that the cross-reference table of a PDF points at each object, that a label is
centered by those widths, that a faded node is one transparency group, and the refusals.

## `@lonely-chart/player`

| Item | Signature | What it does |
|---|---|---|
| `Player` | `new Player(root, plan, theme, { reducedMotion, images?, embedded? })` | Builds the page in `root` and draws the start of the first story; `images` are the pictures of the hooks by path, as `pageImages` gives them; `embedded` builds the player [inside another page](#inside-another-page) |
| `embeddedOfAddress` | `(search: string) => boolean` | Whether an address asks for the player inside another page: `embeddedOfAddress("?embed&theme=dark")` is true |
| `pageImages` | `(document) => Map<string, string>` | The pictures a page carries, from `lc-images` and the `texts` of `lc-edit`, each kept only when `imageAddressOf` takes it |
| `imageAddressOf` | `(address: string) => string \| undefined` | The `data:` address of a PNG, a JPEG or a WebP picture in base 64, with the type its first bytes say, whatever type the address named; undefined for anything else |
| `play`, `pause`, `toggle` | `() => void` | Start and stop the one clock, driven by `requestAnimationFrame` |
| `next`, `previous`, `restart` | `() => void` | As the controls of the same name |
| `seek` | `(timeMs: number) => void` | Sets the time, held between 0 and the duration of the scene |
| `jump` | `(sceneId: string) => void` | Goes to a scene by `pathTo` |
| `choose` | `(sceneId: string) => void` | Takes a choice: adds the scene to the path |
| `setReducedMotion` | `(on: boolean) => void` | Changes the motion |
| `setReverse` | `(on: boolean) => void` | Runs the clock backward or forward; playing goes on in the new direction |
| `setTheme` | `(theme: Theme) => void` | Draws the current frame again in another theme, keeping the position, the speed and whether the clock runs |
| `setSpeed` | `(speed: number) => void` | Sets one of `SPEEDS`; throws a `RangeError` "The speed 3 is not offered: choose 0.5, 1, 1.5 or 2." for another |
| `faster`, `slower` | `() => void` | The next or the previous speed of `SPEEDS`, staying at the ends |
| `SPEEDS` | `readonly [0.5, 1, 1.5, 2]` | The speeds offered, slowest first |
| `current` | `PlayerState` | `{ story, path, timeMs, playing, reducedMotion, speed, reverse, exploring }`, `exploring` being the selected entity or null, also while a hook opened by hand is explored with no selection |
| `cursor` | `CanvasObject \| null` | The object the keyboard is on, or null before an arrow reached one or when its object is gone |
| `moveCursor` | `(direction) => CanvasObject \| null` | Moves the cursor as an arrow key on the canvas does and says where it is; from no object, to the first |
| `openOutline` | `() => void` | Moves the focus to the outline, as O does, opening the side of an embedded player |
| `explore` | `(entity: string) => boolean` | Leaves the story to explore an entity, or selects another one while exploring; false for a key that names no entity |
| `showIn` | `(view: string) => void` | While exploring, shows the selection in another view |
| `back` | `() => void` | While exploring, returns to the step before; at the first one, nothing |
| `returnToStory` | `() => void` | Returns to the position left, paused; nothing while following |
| `explored` | `Exploration \| null` | Where the viewer explores, or null while following |
| `hooks` | `HookChoice[]` | The hooks of the view on screen, as the marks offer them |
| `openHook` | `(id: string) => boolean` | Opens a hook of the view on screen as its mark does, or closes its open callout; false when the view has no such hook |
| `closeInnermost` | `() => void` | Closes the innermost thing, as Escape does while exploring |
| `riseTo` | `(level: number) => void` | Rises to a level of the breadcrumb, as its buttons do |
| `breadcrumb` | `string[]` | The titles of the breadcrumb on screen, empty when it is hidden |
| `SMALL_STAGE` | `600` | The width of stage, in pixels, below which a callout is a sheet |
| `resume` | `(from: PlayerState, { play? }) => void` | Moves to the position of another player, as after an edit: the same path when its scenes still exist, otherwise the last scene of it that does, at its start; the time held to the scene; the speed, direction and motion kept; paused unless `play` |
| `present` | `(from?: "start" \| "current") => void` | Starts a slide show from the first scene or from the start of the current one, as **Present** and **From this scene** do; call it from a key or a click, since a browser grants full screen only then |
| `endPresentation` | `() => void` | Ends the slide show, as Escape does |
| `presentation` | `(SlideShowState & { screen }) \| null` | The state of the show, `{ curtain, help, awake, pointer, typed, counter, screen }`, or null when none runs |
| `advance` | `() => "completed" \| "played" \| "moved" \| "choice" \| "end"` | The Next of a show: completes the scene that plays, plays the scene that waits, or plays the next one; says what it did |
| `retreat` | `() => void` | The Previous of a show: the scene before at its end, paused; at the first scene, its start |
| `goToScene` | `(index: number) => boolean` | Plays the scene at a place of the story, from 0, by `pathTo`; false when there is none or it cannot be reached |
| `exportFrame` | `(format: "svg" \| "png" \| "pdf") => Promise<string \| null>` | Exports the frame on screen as **Export frame** does, hands the file to the browser, and gives its name, or null when it was not made; the status line says why |
| `dispose` | `() => void` | Stops the clock and removes every listener |

```ts
player.setSpeed(2);
player.setReverse(true);
player.play(); // backward at 2×, to the start of the story
```

`packages/player/test/player.test.ts` plays backward and at each speed on a clock it moves
itself, and walks the canvas of the OSI Model with the arrow keys.

The page exposes its player as `window.lonelyChart` for tests in a browser. It is not an
interface and may change.

The module `presentation.ts` of the same package makes the slide show:

| Item | Signature | What it does |
|---|---|---|
| `SLIDE_SHOW_SHORTCUTS` | `readonly { keys, action }[]` | The rows of the overlay of the shortcuts and of the guide, in their order |
| `slideShowCommand` | `(event) => SlideShowCommand \| null` | The command of a key during a show: `"next"`, `"previous"`, `"first"`, `"last"`, `"black"`, `"white"`, `"toggle-pointer"`, `"hide-pointer"`, `"show-pointer"`, `"help"`, `"end"`, `"digit"`, `"ignore"` for F5, or null for a key the show leaves alone |
| `IDLE_MS` | `3000` | How long the pointer and the toolbar stay after the pointer last moved |
| `SlideShow` | `new SlideShow(host)` | The show over a player; the player calls `enter`, `key`, `click`, `update`, `leave` and `dispose`, and the show calls the player back through `SlideShowHost` |
| `slideShowView` | `(document) => SlideShowView` | The parts of a show, hidden, with no id, so several fit on one page |
| `paintSlideShow` | `(view, host, state) => void` | Shows a `SlideShowState` on the parts and on the classes of `host`; the showroom draws its tile with it |

```ts
slideShowCommand({ key: "PageDown", shiftKey: false, ctrlKey: false, metaKey: false, altKey: false }); // "next"
```

`packages/player/test/presentation.test.ts` runs the key map, entering and leaving with and
without the Fullscreen API, every key, the toolbar, the overlay and the pointer;
`packages/player/test/browser.test.ts` presents the offline file in full screen in Chrome; the
script of [the note of Firefox and WebKit](../verification/2026-12-12-the-slide-show-in-firefox-and-webkit.md)
runs every key of the show in the three browsers, outside the tests.

The module `export-menu.ts` of the same package makes the menu **Export frame**:

| Item | Signature | What it does |
|---|---|---|
| `exportMenu` | `(document, { open, choose }) => ExportMenu` | The button, the menu and the status line; `open` runs as the menu opens, `choose` with the format chosen once the menu closed |
| `EXPORT_ITEMS` | `readonly { format, label }[]` | The three items, in their order |
| `exportName` | `(parts) => string` | The name of the file of a frame, as [Export frame](#export-frame) gives it |
| `saveFile` | `(document, blob, name) => void` | Hands a file to the browser by a link with `download`, and frees its address 10 seconds later |

`packages/player/test/player.test.ts` walks the menu with the keyboard, checks that no key
reaches the player while it is open, and exports an SVG and a PDF;
`packages/player/test/browser.test.ts` exports the three formats in Chrome under the policy
of the offline file.

The module `timeline-player.ts` of the same package plays a timeline:

| Item | Signature | What it does |
|---|---|---|
| `TimelinePlayer` | `new TimelinePlayer(root, timeline, theme, { title, description, reducedMotion })` | Builds the page of a timeline in `root` and draws its start, paused |
| `play`, `pause`, `toggle` | `() => void` | Start and stop the clock; `toggle` at the end starts again from the start |
| `next`, `previous`, `restart` | `() => void` | As the controls of the same name |
| `seek` | `(timeMs: number) => void` | Sets the time, held between 0 and the duration of the timeline |
| `setReverse`, `setReducedMotion` | `(on: boolean) => void` | Runs the clock backward or forward; shows each step as it ends or the motion |
| `setSpeed` | `(speed: number) => void` | Sets one of `TIMELINE_SPEEDS`; throws a `RangeError` "The speed 3 is not offered: choose 0.5, 1, 1.5 or 2." for another |
| `setTheme` | `(theme: Theme) => void` | Draws the same frame in another theme |
| `current` | `TimelineState` | `{ timeMs, playing, reverse, speed, reducedMotion }` |
| `side` | `HTMLElement` | The panel beside the canvas, where the page adds the list of timelines |
| `dispose` | `() => void` | Stops the clock, removes every listener and empties `root` |
| `TIMELINE_SPEEDS` | `readonly [0.5, 1, 1.5, 2]` | The speeds offered |
| `GALLERY` | `readonly GalleryEntry[]` | The timelines of the page, in `gallery/index.ts`; each is `{ id, title, description, construct, tex? }` |

```ts
const timeline = record((stage) => stage.play(create(new Circle())));
const player = new TimelinePlayer(root, timeline, rendererTheme("light"), {
  title: "A circle",
  description: "A circle is drawn.",
  reducedMotion: false,
});
player.seek(500); // half of the circle
```

`packages/player/test/timeline-player.test.ts` plays, seeks, steps and reverses a timeline on
a clock it moves itself; `gallery.test.ts` records every timeline of the gallery.

The module `theme.ts` of the same package chooses the theme of the page:

| Item | Signature | What it does |
|---|---|---|
| `ThemeName` | `"light" \| "dark"` | The themes the page offers |
| `TOKENS` | `Record<ThemeName, unknown>` | The token files of `libraries/themes/light/` and `libraries/themes/dark/` |
| `DARK_QUERY` | `"(prefers-color-scheme: dark)"` | The media query of a dark appearance |
| `PAGE_VARIABLES` | `[variable, token][]` | The eight CSS variables of the page, from `--lc-canvas` to `--lc-focus`, and the token each reads |
| `preferredTheme` | `(match: (query) => { matches }) => ThemeName` | `"dark"` when the system asks for it, otherwise `"light"`; give it `matchMedia` |
| `pageStyle` | `(name: ThemeName) => Record<string, string>` | The CSS variables, `--lc-font` and `color-scheme` of a theme. Throws when the theme lacks a token the page reads |
| `rendererTheme` | `(name: ThemeName) => Theme` | The theme the renderer draws the canvas with |
| `themeOfAddress` | `(search: string) => ThemeName \| null` | The theme `?theme=light` or `?theme=dark` names, or null; the page of timelines reads it |

```ts
preferredTheme((query) => ({ matches: query === DARK_QUERY })); // "dark"
pageStyle("dark")["--lc-canvas"]; // "#15181e"
player.setTheme(rendererTheme("dark")); // the same frame, dark
```

`packages/player/test/theme.test.ts` checks the first two lines and computes the contrast of
every pair that `libraries/themes/README.md` records; `player.test.ts` checks the third.

The module `drop.ts` of the same package takes plans dropped on the page:

| Item | Signature | What it does |
|---|---|---|
| `acceptDrops` | `(target: Document \| HTMLElement, handlers: DropHandlers) => () => void` | Listens for drags of files on `target` and accepts them, so the browser does not open the file; returns a function that stops listening |
| `DropHandlers` | `{ over(active: boolean): void; drop(files: readonly File[]): void }` | `over` is true while files are over the target, counted across its inner elements, and false when they leave or drop; `drop` gets the files |
| `choosePlan` | `(files: readonly File[]) => { file: File } \| { problem: string }` | The plan among dropped files, or the sentence of the message that says why there is none |
| `carriesFiles` | `(transfer: DataTransfer \| null) => boolean` | Whether a drag carries files |

```ts
choosePlan([new File(["{}"], "osi.plan.json")]); // { file }
choosePlan([new File(["x"], "document.lcl")]).problem;
// "The file document.lcl is not a plan. A plan is the file that lonely-chart build writes, named <name>.plan.json."
```

`packages/player/test/drop.test.ts` checks these, and drops the plan of the OSI Model on the
page.

The module `offline.ts` of the same package gives the form of the offline file:

| Item | Signature | What it does |
|---|---|---|
| `EMBEDDED_PLAN` | `"lc-plan"` | The id of the element that holds the plan |
| `TITLE_MARKER`, `PLAN_MARKER` | `string` | The two markers of the template, `<!--lonely-chart:title-->` and `<!--lonely-chart:plan-->`, each replaced once by the command line |
| `offlineTemplate` | `(player: BuiltPlayer) => string` | The template around a built script and style sheet and their SHA-256 in base 64, with the notices of `player.notices` in an HTML comment after the body. Throws when either holds a marker, or could end its element early: a script that holds `<!--`, `<script` or `</script`, or a style sheet that holds `</style` |
| `scriptText` | `(code: string) => string` | The built script, safe inside a `<script>` element: each `<!--`, `<script` and `</script` written with `\x3C` for its `<`, which means the same inside a string, a template or a regular expression, the only places a minified module holds them. Both build scripts hash the text it gives: `scriptText('a("</script>")')` is `a("\x3C/script>")` |
| `unsafeInScript` | `(text: string) => string \| undefined` | The first `<!--`, `<script` or `</script` of a script's text, the check of `offlineTemplate` and `showroomFile` |

The module `notices.ts` gives the notices that both offline files carry. The build scripts
call it with the modules the bundler put in the page:

| Item | Signature | What it does |
|---|---|---|
| `bundledPackages` | `(moduleIds: readonly string[]) => string[]` | The folders of the packages the bundled modules come from, scoped or not, inside the store of pnpm; the workspace's own modules belong to none |
| `readNotice` | `(folder: string, others?: readonly string[]) => Notice` | The name, version and license of `package.json` and the text of the license file. Throws when a package has no license file, so that no bundled code ships without its notice |
| `RECORDED` | `Record<string, { textFrom, note }>` | A package that declares a license but carries no file, and the package of the same page whose license file gives the text: today `@mathjax/mathjax-newcm-font`, given the Apache-2.0 text of `@mathjax/src` with a note that its glyphs come from the New Computer Modern fonts under the GUST Font License |
| `embeddedNotices` | `(repository: string) => Notice[]` | The notices of third-party data the workspace holds itself: today the widths of Helvetica from Adobe's font metrics, with a note of what was kept and Adobe's paragraph read from `core-fonts.ts`. Throws when the module holds no notice |
| `noticesComment` | `(product: Notice, parts: readonly Notice[]) => string` | The body of the comment: the product's notice first, then each package sorted by name. Throws when a text holds `-->` |

`packages/player/test/notices.test.ts` checks these and reads the notices in the committed
offline template. `pnpm offline:check` in `make check` refuses a template whose notices no
longer match what the player bundles, and `pnpm showroom` fails on a bundled package without a
license file.

```ts
const page = offlineTemplate({ script: "run()", style: "p{}", scriptHash: "SCRIPT=", styleHash: "STYLE=" });
page.includes("script-src 'sha256-SCRIPT='"); // true
```

`packages/player/test/offline.test.ts` runs this example and the page of the player starting
from an embedded plan.

## History

| Date | What changed |
|---|---|
| 2026-12-16 | "Inside another page": `?embed`, the option `embedded` of `Player` and `embeddedOfAddress`. Corrected: the time slider was 16 pixels high and is 24, and the line of the choices kept 12 pixels of room while it offered none ([the note](../verification/2026-12-16-the-player-inside-a-page.md)). |
| 2026-12-15 | `outlineOf`, `roughPath`, `hatchPath`, `hatchOf`, `letterWidth`, `Theme.handFamily`, and `hatch`, `hand` and `font` of a `NodeFrame` ([design 14](../architecture/designs/14-the-drawn-look.md)). |
| 2026-12-15 | `labelRegion`, where the words of a node stand, for the picture the studio exports ([the note](../verification/2026-12-15-out-of-the-studio.md)). |
| 2026-12-14 | `connect` takes `ConnectOptions`: bends, fixed sides, and the boxes an elbow goes around; `throughBends`, `routeAround`, `crosses`, the sides and `NodeFrame.bends`; `HandleKinds.route` and `routeHandles` ([the note](../verification/2026-12-14-the-route-of-a-connector.md)). |
| 2026-12-14 | `handPoints`; `frameAt` keeps the shape `diamond` of a box and draws a line through its `points` ([the note](../verification/2026-12-14-the-tools-of-drawing.md)). |
| 2026-12-14 | `portArrow`: each port holds an arrow pointing away from its box; a port is 16 pixels wide. |
| 2026-12-14 | `frameAt` gives the background of a view named by a word of the theme as its token; it was passed on as the word and drawn black ([the note](../verification/2026-12-14-the-style-panel-and-the-main-menu.md)). |
| 2026-12-14 | Corrected: the outline named a view that writes no title by its identifier, "Dives into process.", where the breadcrumb said "Process"; marks stood over the panel of an open callout; and on a small stage a caption ran past the sheet. The outline names a view as the breadcrumb does, a covered mark is hidden, and `captionSize` fits a caption to its panel ([the note](../verification/2026-12-14-the-refund-journey.md)). |
| 2026-12-14 | A hook opened by hand: the marks, their words, Escape, the breadcrumb, focus, **In this view** of the outline, **Opens** of the panel, the slide show and the sheet of a small stage; `Exploration`'s `callout` and `dives` and its `entity` null, `DiveState.anchor`, `FrameOptions`, `hooksIn`, `storyHooks`, `openHook`, `closeInnermost`, `riseTo`, `trail`, `handDuration` and the motions of `exploreState`; the player's `hooks`, `openHook`, `closeInnermost`, `riseTo`, `breadcrumb` and `SMALL_STAGE` (design 30, build step 5, [the note](../verification/2026-12-14-hooks-by-hand.md)). |
| 2026-12-13 | The picture of a capture in the panel of exploring; the element `lc-pictures` of the offline file and `img-src data:`; `captureOf`, `picturesOf`, and fixture 118 in the section Repositories ([decision record 48](../architecture/decisions/0048-explore-captures-the-running-application-with-a-headless-chromium-in-the-sandbox.md)). |
| 2026-12-13 | A picture in a callout, `lc-images` of the offline file and its `img-src data:`, `PlanIndex`'s `images` and `imageAddress`, `imageMark`, `IMAGE_MISSING`, `pageImages`, `imageAddressOf`, the caption centered under the panel, and fixture 137 in the showroom's section Hooks (design 30, build step 4b). |
| 2026-12-13 | A hook in a story: the callout, the dive and the rise, their sentences in the outline, `NodeFrame.place`, `WorldState.callout` and `dives`, `hookOf`, `calloutCamera`, `zoomRect`, the marks of a hook, and the showroom's section Hooks ([design 30](../architecture/designs/30-drawings-with-hooks.md), build step 4). |
| 2026-12-13 | The parts of a BPMN view: the shapes `circle`, `page` and `bracket`, `NodeFrame.titleSide`, `border` and `markers`, `BPMN_ROUNDING`, and the renderer's `notation`, `MARKER_WORDS`, `innerInset`, `pagePath` and `bracketPath` ([design 30](../architecture/designs/30-drawings-with-hooks.md)). |
| 2026-12-13 | `EXCALIDRAW_ROUNDING`, the corners of a rounded box of an Excalidraw view ([design 30](../architecture/designs/30-drawings-with-hooks.md)). |
| 2026-12-13 | The fixtures the showroom compiles are read in XML, `document.lcl.xml`, or in YAML for a fixture kept in YAML; `REPOSITORY_DOCUMENTS` names fixture 96 and the document of discovery by their names of XML. |
| 2026-12-12 | `commandLine`: the golden presentations and the other documents of the showroom are compiled by one `cargo build` and the program it names, not by `cargo run` for each document ([the note](../verification/2026-12-12-the-tests-that-failed-at-random.md)). |
| 2026-12-12 | The offline file carries under `sets` the bundles of the asset sets its document imports, and the editor gives them to the compiler, which holds no drawing ([decision record 42](../architecture/decisions/0042-asset-sets-reach-the-browser-as-bundles-loaded-on-demand.md)). |
| 2026-12-12 | The slide show: the row Browsers, after the measure in Firefox 162 and WebKit 27.2 ([the note](../verification/2026-12-12-the-slide-show-in-firefox-and-webkit.md)). |
| 2026-12-12 | The golden presentations are found as `document.lcl.xml`, in XML, and as `document.lcl`. The editor of a presentation highlights the source in its spelling, and its specimen edits the OSI Model in XML ([decision record 39](../architecture/decisions/0039-xml-is-the-primary-syntax-of-lcl-and-its-xsd-the-normative-contract.md)). |
| 2026-12-12 | The editor of the source, **Edit** and E, the elements `lc-edit` and `lc-compiler` of the offline file, its policy for each kind of page, the message of a document with errors in `serve`, and `resume` ([design 28](../architecture/designs/28-edit-a-presentation.md)). |
| 2026-12-12 | The slide show: **Present** and **From this scene** (F5, Shift+F5), its keys, toolbar, overlay, screens and words; `present`, `endPresentation`, `presentation`, `advance`, `retreat` and `goToScene` of the player, and the module `presentation.ts` ([the note](../verification/2026-12-12-the-slide-show.md)). |
| 2026-12-12 | `evaluate`, `signalReader`, `bound`, `isBinding`, `holdsBinding` and `MAX_TREE_DEPTH` of the runtime; the showroom's section Signals and bindings ([the note](../verification/2026-12-12-two-hundred-bindings-a-frame.md)). |
| 2026-12-12 | Exploring lists the evidence of an entity, with the rules of its links; `evidenceOf`, `sourceLink`, and the section Repositories of the showroom ([design 26](../architecture/designs/26-from-a-repository-to-a-story.md)). |
| 2026-12-12 | `setGuides`, `Guides`, `Guide`, the sizes of the grid and of a gap, and `Theme.guide`. |
| 2026-12-12 | `labelSize`, the size of a node's label, shared with the studio's field of text. |
| 2026-12-12 | `setConnecting`, `Connecting`, `PORTS` and the sizes of a port ([the note](../verification/2026-12-12-the-connection-on-the-canvas.md)). |
| 2026-12-12 | `setHandles` takes `HandleKinds`, with the round handle and `ROTATE_HANDLE_PIXELS`, and the outline turns with a turned node ([the note](../verification/2026-12-12-the-turn-on-the-canvas.md)). |
| 2026-12-12 | `Renderer.setHandles`, `HANDLE_PIXELS`, `HANDLE_TARGET_PIXELS` and `HANDLES`, the handles of what the studio selects ([the note](../verification/2026-12-12-the-handles-on-the-canvas.md)). |
| 2026-12-12 | `Renderer.setSelection` and `SELECTION_GAP_PIXELS`, the outline of what the studio selects ([the note](../verification/2026-12-12-the-selection-in-the-studio.md)). |
| 2026-12-13 | The store, the text, the lane's title, the dotted line, the tips at the start of a line and the eight tips of Draw.io, a line's label where the drawing puts it, and wrapped labels, for Draw.io views; the PDF export draws them ([design 30](../architecture/designs/30-drawings-with-hooks.md)). |
| 2026-12-12 | The tile The shell shows a seventh state, A Mermaid view, with fixture 82 ([the note](../verification/2026-12-12-mermaid-views-in-the-studio.md)). |
| 2026-12-12 | The shapes `rounded`, `diamond` and `note`, the `line`, `head`, `lifeline` and `backdrop` of a node, the tips and `DASH` of the renderer, for Mermaid views ([design 23](../architecture/designs/23-mermaid-views.md)). |
| 2026-12-12 | The section Studio controls opens with the tile The shell, the studio's shell in its six states. |
| 2026-12-12 | **Export frame** saves the frame on screen as SVG, PNG or PDF; `exportSvg`, `pngOf` and `pdfFromSvg` of the renderer; the policies allow `img-src blob:` ([decision record 28](../architecture/decisions/0028-a-frame-exports-from-the-renderers-svg-and-the-pdf-is-written-by-hand.md)). |
| 2026-12-12 | The section Studio controls of the showroom. A spotlight draws its border in its own token, `color.spotlight`, which has the value of `color.focus` in both themes. |
| 2026-12-12 | `applyPatch` of the runtime, for the editor's core, and the section Edits of the showroom. |
| 2026-12-12 | A story tile of the showroom lists what the didactic pass found in the story ([decision record 26](../architecture/decisions/0026-the-compiler-checks-what-a-story-teaches-and-never-refuses-it.md)). |
| 2026-12-12 | The section Automatic layout of the showroom, and the routes of connectors in a laid-out view. |
| 2026-12-12 | The showroom's section Components, with `shownComponents`, and `stateLabel` of the runtime. |
| 2026-12-12 | The label of an entity with a component names it before its state when its appearance writes `text`, as `web-2: Running`. |
| 2026-12-11 | A scene is named by its `title`, and by its identifier in words only without one: the outline, the list of scenes and `sceneTitle` ([the brief](../project/briefs/2026-12-11-the-dimmed-labels-and-the-scene-titles-are-decided.md)). |
| 2026-12-11 | A spotlight dims a node's shape and turns its label to the muted color: `NodeFrame.dimmed`, and `SPOTLIGHT_DIM` takes from the shape only. The outline reads a group as its members in the list of its action, each name once ([the note](../verification/2026-12-11-the-spotlight-keeps-its-labels-readable.md)). |
| 2026-12-11 | Groups and pan: the outline says "Pans to …" and names a group by its members, a frame is not an object, and a story's tile lists what it uses. |
| 2026-12-11 | The gaps of the threat model closed in the player: `scriptText` and `unsafeInScript`, `goldenDocuments` refusing a link, `server.cors` off, and `base-uri` and `form-action` on the three pages. |
| 2026-12-11 | The offline file and the offline showroom carry the license notice of the product and of every bundled package; the offline file had carried `d3-color` with no notice. |
| 2026-12-11 | The showroom records the tiles that come near one per task, and the speed of the offline file is stated ([the note](../verification/2026-12-11-the-offline-showroom.md)). |
| 2026-12-11 | The showroom is at `/` and is also one offline file, `pnpm showroom`; the player of a story moved to `/play.html`, and `/?plan=` goes on to it. |
| 2026-12-11 | The showroom: its address, sections, controls, parts and the tests that keep it complete ([the brief](../project/briefs/2026-12-11-the-owner-asks-for-a-showroom.md)). |
| 2026-12-11 | The theme named in the address, `?theme=`, for the page of a story and the offline file. |
| 2026-12-11 | The page of timelines, its address and controls, `TimelinePlayer`, `GALLERY`, `themeOfAddress`; the marks the renderer draws, `Theme.colors` and `Theme.monoFamily` ([the note](../verification/2026-12-11-the-animation-engine.md)). |
| 2026-12-11 | Correction: the time slider sets the time it is dragged to; it used to pause and write the old time back into itself ([the note](../verification/2026-12-11-the-browser-playthrough.md)). |
| 2026-12-11 | Exploring: how it is entered and left, the canvas, the panel, its keys and words; `objectsIn`, the functions of exploring of the runtime, and `explore`, `showIn`, `back`, `returnToStory`, `explored` and `current.exploring` of the player. Enter on the canvas explores ([the note](../verification/2026-12-11-exploring.md)). |
| 2026-12-11 | A plan dropped on the page: where, what it takes and refuses, its three messages, the offer to open another after every problem, and the module `drop.ts` ([the note](../verification/2026-12-11-a-plan-dropped-on-the-page.md)). |
| 2026-12-11 | The canvas: the keyboard cursor, its keys, ring and words; `objectsAt`, `nearest`, `describeObject`, `Renderer.setCursor`, `CURSOR_GAP`, `cursor`, `moveCursor` and `openOutline`. The row of `dispose` returns to its table ([the note](../verification/2026-12-11-the-canvas-by-keyboard.md)). |
| 2026-12-11 | The theme: dark when the system asks for it, followed at once; `Renderer.setTheme`, `Player.setTheme` and the module `theme.ts` ([the note](../verification/2026-12-11-the-dark-theme.md)). |
| 2026-12-11 | Speed and reverse: **Reverse**, the speed menu, their keys, and `setSpeed`, `faster`, `slower`, `setReverse` and `SPEEDS` ([the note](../verification/2026-12-11-speed-and-reverse.md)). |
| 2026-12-11 | The offline file: what it holds, its policy, and the module `offline.ts` ([the note](../verification/2026-12-11-the-offline-file-plays-without-a-network.md)). |
| 2026-12-11 | First written, with the player of milestone 1 ([the note](../verification/2026-12-11-the-player-plays-the-osi-model.md)). |
