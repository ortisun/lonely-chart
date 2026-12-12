---
title: "Design 28: Edit a presentation"
type: design
area: architecture
number: 28
status: built
date: 2026-12-12
summary: "The specification of the editor of a presentation: the source of a story beside its stage in serve and in the offline file, compiled as it is typed, saved, and continued at the same moment."
---

# Design 28: Edit a presentation

*   **Status:** Drafted on 2026-12-12, reviewed the same day by an expert in the security of
    web pages and one in the experience of editors, and built the same day in Build steps 1
    to 6.
*   **What works:** in the page that `serve` sends for a document and in the offline file,
    **Edit** (or E) opens the source beside the stage; each change compiles in the page 500
    milliseconds after the typing stops and the story shows it at the same scene and moment;
    an error is underlined while the story keeps the last version that compiled. `serve`
    saves to the file of the folder one second after the last key, on Control-S or
    Command-S, or on **Save**, never over a change on disk it did not see. The offline file
    saves a new copy of itself, with the new text and plan, through the browser's dialog to
    save a file, or downloads it where the browser has no such dialog. A document with an
    error opens in `serve` with the editor open. `build --html --play-only` writes a file
    without the source.
*   **Owner's request:** [the brief](../../project/briefs/2026-12-12-the-owner-asks-to-edit-every-presentation.md),
    "Todas as apresentações criadas, devem ter um mecanismo de edição para que possamos editar
    a dsl, salvar e continuar".
*   **The page for a user:** [Edit a presentation](../../guide/player/edit-a-presentation.md).

## 1. Goals

*   **Goal 1.** Every page that plays a story, in `serve` and as an offline file, edits the
    text of its document in LCL, comments included.
*   **Goal 2.** An edit is seen in the story without a reload, at the scene and the moment
    where the person was.
*   **Goal 3.** A save writes the text back where it came from, and never loses a change made
    elsewhere.
*   **Goal 4.** The pages keep their defenses: no request the policy did not allow before
    for the offline file, no script that a document's text can run, no secret in the markup.
*   **Out of scope.** The canvas, the inspector and the storyboard, which are the studio's;
    editing the libraries a document imports; the page of `pnpm player`, a tool of
    development; editing several documents in one page.

## 2. Decisions

*   **Decision 1. One editor, in the player.** The editor is a panel of
    `@lonely-chart/player`, beside the stage, built on the same CodeMirror 6 as the studio
    and the same compiler in WebAssembly, so a diagnostic in the panel is the one
    `validate` prints. A link from the player to the studio was refused: the offline file
    has no studio, and the request asks to edit where the story plays.
*   **Decision 2. Where the text comes from.** In `serve`, the page reads the text through the
    address of the documents, `/<secret>/api/documents/<path>`, the studio's, and finds that
    address from its own location; the page holds no secret and no text. The offline file
    holds the text, the texts the document reads and the compiler, each in an element that
    never runs ([decision record 37](../decisions/0037-an-offline-file-carries-its-source-and-the-compiler.md)).
*   **Decision 3. The policy of each page is filled in by the command line.** The template
    holds a marker after the hash of its script, which the binary fills with
    `'wasm-unsafe-eval'; connect-src 'self'` for `serve`, `'wasm-unsafe-eval';
    connect-src 'none'` for an editable offline file, and `connect-src 'none'` for a file
    built with `--play-only`. So the offline file still makes no request, and only `serve`
    connects, to its own origin. `'unsafe-eval'` and `'unsafe-inline'` stay out: CodeMirror's
    rules go to an adopted style sheet, as in the studio.
*   **Decision 4. Compile as it is typed, keep the last that compiled.** 500 milliseconds
    after the typing stops, the panel compiles the text. A plan replaces the story at once,
    through `Player.resume`, which keeps the path, the time, the speed, the direction and the
    motion, falling back to the scene before when the current one is gone. A text with
    errors underlines them and lists them as buttons, and the story keeps the last plan.
*   **Decision 5. Save in `serve` as the studio saves.** One second after the last key,
    Control-S or Command-S, or **Save**, writes through `PUT` with the digest last read in
    `If-Match`. A `412` shows "The file changed on disk since this page read it. Keep your version, or
    take the file's." with **Keep my version**, which
    writes over the file with the digest it now has, and **Take the file's version**, which
    loads the file. A text with errors is saved too: it is the person's work.
*   **Decision 6. Save the offline file as a new copy, built from strings.** The page reads
    its own template back from its markup (the script and the style sheet whose SHA-256 the
    policy names, and the notices), fills it with the new title, plan, text and compiler by
    the same rules as the binary, and hands the bytes to `showSaveFilePicker`, then to the
    same file on later saves, or downloads them where the dialog does not exist. The page is
    never serialized from its live DOM, which a story changed while it played. A copy
    always has a plan: with errors, the last plan that compiled.
*   **Decision 7. The editable file is the default, and the text travels with it.** An
    author shares a file to be continued; `--play-only` writes the file for an audience,
    without the text or the compiler, and the command prints a line that says so when it
    writes an editable one. No storage of the browser holds a draft.
*   **Decision 8. The experience of the panel.** The panel opens on the left at 480 pixels,
    with a splitter (arrows by 16 pixels, Home, End) and stacks under the stage below 800
    pixels. Opening it pauses the story and puts the cursor on the definition of the
    current scene; closing it leaves the story paused. Control-Enter or Command-Enter plays
    the current scene from its start. The page asks before leaving with changes not saved.
*   **Decision 9. A document with an error opens in `serve`.** Its page answers `422` with the
    player, no plan and the editor open beside "This document cannot be played", so the
    person corrects it where it is and the story starts as soon as it compiles.

## 3. Contracts

*   **Contract 1. The markers of the template.** `apps/cli/assets/offline-player.html` holds,
    in this order and once each, `<!--lonely-chart:policy-->`, `<!--lonely-chart:title-->`,
    `<!--lonely-chart:plan-->`, `<!--lonely-chart:edit-->` in
    `<script id="lc-edit" type="application/json">` and `<!--lonely-chart:compiler-->` in
    `<script id="lc-compiler" type="application/wasm">`. `offline::page(title, plan, mode)`
    in `apps/cli/src/offline.rs` fills them, and `fillPage` in
    `packages/player/src/offline.ts` fills them alike, byte for byte.
*   **Contract 2. The element `lc-edit`.** `{"mode":"served"}` in `serve`;
    `{"mode":"file","path","text","files","texts"}` in an editable offline file, every `<`
    written as `<`; `null` with `--play-only`. `lc-compiler` holds the module of the
    compiler in base64 in an editable file and nothing otherwise.
*   **Contract 3. `Player.resume(from, { play })`.** Moves a new player to the position of
    another, as Decision 4 says.
*   **Contract 4. The command line.** `build --html` writes the editable file;
    `build --html --play-only` the file without the source; `--play-only` without `--html`
    is refused with the status 2. `serve` answers a document with errors with `422` and the
    player.

## 4. Build steps

*   **Build step 1.** The markers and the policy per mode, in Rust and TypeScript, tested
    against each other.
*   **Build step 2.** The source of the offline file: the files the compiler reads, and the
    texts it reads, by `api::source_of`; `--play-only`.
*   **Build step 3.** `Player.resume`, and the keys of the player left to the panel.
*   **Build step 4.** The panel: CodeMirror, the compiler, the problems, the splitter, the
    states of saving.
*   **Build step 5.** The two storages: `servedStorage` and `fileStorage`, with the template
    read back from the page.
*   **Build step 6.** The test in Chrome, the showroom's tile, and the pages.

## 5. Verifications

*   **Verification 1.** A copy saved from an offline file is the file the binary would write
    for the same text, and carries the hashes its policy names. Run on 2026-12-12
    ([the note](../../verification/2026-12-12-editing-a-presentation.md)).
*   **Verification 2.** In Chrome, an edit of the offline file of the OSI Model shows at the
    same scene and time, a save writes a copy, and the copy opens with the edit and no
    violation of its policy. Run on 2026-12-12 ([the note](../../verification/2026-12-12-editing-a-presentation.md)).

## 6. Open questions

*   **Question 1.** Should the player of `serve` follow a change of the file made in another
    editor, as the studio does? Today it notices it only at the next save. The usability
    sessions answer it.

## 7. What the build changed

*   The notices of the offline file now include the crates linked into the compiler's module,
    read from `cargo metadata`, since an editable file carries that module.
*   The template grew from 129,935 to 544,369 bytes, CodeMirror being most of it; the offline
    file of the OSI Model is 1,946,901 bytes, 636,547 with gzip, and 587,887 with
    `--play-only` ([the note](../../verification/2026-12-12-editing-a-presentation.md)).
