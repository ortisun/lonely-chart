---
title: "The owner asks to edit every presentation"
type: brief
area: project
date: 2026-12-12
summary: "The owner asks that every presentation made carry a way to edit its LCL, save it and go on; the player of serve and the offline file gain an editor of the source beside the stage."
---

# The owner asks to edit every presentation

Until this day a presentation was played and the source was edited elsewhere: in a text
editor, then a reload of `serve`, or in the studio. The offline file held only the plan, so
the person who received it could not change a word. The owner asked for an editor in every
presentation. This page keeps the request as given and says how it was read and decided.

## The request, as received

> Todas as apresentações criadas, devem ter um mecanismo de edição para que possamos editar
> a dsl, salvar e continuar

In English: every presentation created must have a way to edit it, so that we can edit the
language, save, and continue.

## How it is read

*   **Every presentation** is every page that plays a story: the page that `serve` sends for
    a document, and the offline file that `build --html` writes. The page of
    `pnpm player` plays a plan of the repository and is a tool of development; it is left as
    it is.
*   **Edit the language** is the text of the document, in LCL, with its comments, not the
    plan. The page compiles it with the same compiler as the command line, in WebAssembly.
*   **Save** writes the text back where it came from: the file of the folder of `serve`, or a
    new copy of the offline file, which carries the new text and the new plan.
*   **Continue** is the story going on from where the person was: the same scene and the
    same moment, with the edit shown as soon as it compiles.

## How it was decided

The request reaches the security of two pages that a document's text fills, and the
experience of an editor inside a player. Under the delegation of 2026-12-11 and the
instruction of 2026-12-12 to decide with experts
([the brief](2026-12-12-the-owner-asks-to-build-everything.md)), two independent reviews
read the plan of the change and the code: one in the security of web pages and content
security policies, one in the experience of editors and players. Their recommendations were
adopted, and [design 27](../../architecture/designs/27-edit-a-presentation.md) and
[decision record 37](../../architecture/decisions/0037-an-offline-file-carries-its-source-and-the-compiler.md)
record them.

## What it changed

| Rule before | Rule now | Where it is written |
|---|---|---|
| The player does not change a document; editing goes through the studio | The player of `serve` and the offline file show the source beside the stage, compile it as it is typed and save it; the studio stays the place of the canvas, the inspector and the storyboard | [Design 27](../../architecture/designs/27-edit-a-presentation.md), [Edit a presentation](../../guide/player/edit-a-presentation.md) |
| The offline file holds the plan and nothing of the source | It holds the text of the document, the texts it reads and the compiler, unless built with `--play-only` | [Decision record 37](../../architecture/decisions/0037-an-offline-file-carries-its-source-and-the-compiler.md) |
| A document with an error opens in `serve` as a page of its diagnostics | It opens in the player with the editor open beside a message, and plays as soon as it compiles | [Commands, `serve`](../../reference/commands.md#serve) |

