---
title: "Guide"
type: index
area: guide
date: 2026-12-10
summary: "The parts of lonely-chart in the order they are learned, starting with checking a document of LCL."
---

# Guide

A guide page explains one part of the product to a person who uses it. Each area receives
its first page in the milestone of [the roadmap](../project/roadmap.md) that builds it.

| Page | What you learn |
|---|---|
| [The language](language/README.md) | Writing a story in LCL and checking it |
| [Check a document](language/check-a-document.md) | Run `lonely-chart validate`, read what it reports, and use its exit status |
| [Format a document](language/format-a-document.md) | Rewrite a document in the canonical form with `lonely-chart fmt` |
| [Use a component from a library](language/use-a-library.md) | Import an official library and name its components with the import's alias |
| [Build a plan](language/build-a-plan.md) | Compile a document into the plan the player plays with `lonely-chart build` |
| [Compile in the browser](language/compile-in-the-browser.md) | Run the compiler in a page with `@lonely-chart/compiler` and read its answer |
| [The player](player/README.md) | Playing a story |
| [Play a story](player/play-a-story.md) | Open a plan in the player, follow it with the controls and the keyboard, take a choice and reduce motion |
| [Preview a folder with serve](player/preview-a-folder-with-serve.md) | Play the documents of a folder while you write them, with `lonely-chart serve` |
| [Share a story as one file](player/share-a-story-as-one-file.md) | Write the offline file of a story with `build --html` and send it to someone who has only a browser |
| [Play a timeline](player/play-a-timeline.md) | Open the page of timelines, choose one of the gallery, follow it and take a picture of it in a chosen theme |
| [The studio](studio/README.md) | Seeing a story in the studio while it is written |
| [Open a document in the studio](studio/open-a-document-in-the-studio.md) | Open a document in the studio that `serve` carries, watch it follow the file, read its problems and its states |
| [The animation engine](engine/README.md) | Animating shapes, plots, formulas and solids from a program, after Manim |
| [Animate with a timeline](engine/animate-with-a-timeline.md) | Write a timeline, read what it gives, make one object follow another, and add it to the gallery |
| [Coming from Manim](engine/coming-from-manim.md) | What each name of Manim became here, and what is not built |
| [The repository](repository/README.md) | Generating a story from a repository and keeping it true |
| [Discover a repository](repository/discover-a-repository.md) | Run `lonely-chart discover` on a repository of TypeScript, read the document it writes, and correct what it refuses |
| [The libraries](libraries/README.md) | The content stories are made from |
| [Add an asset to a set](libraries/add-an-asset.md) | Draw an SVG for a set, give it a manifest entry with its checksum, and pass `make assets` |

The areas, in the order they are learned:

| Area | What it will cover | First page |
|---|---|---|
| `language` | Writing a document in LCL, validating and formatting it | [Check a document](language/check-a-document.md) |
| `player` | Playing, exploring and exporting a story, and playing a timeline | [Play a story](player/play-a-story.md), [Preview a folder with serve](player/preview-a-folder-with-serve.md), [Share a story as one file](player/share-a-story-as-one-file.md), [Play a timeline](player/play-a-timeline.md) |
| `engine` | Animating shapes, plots, formulas and solids from a program | [Animate with a timeline](engine/animate-with-a-timeline.md) |
| `studio` | Seeing and, from milestone 2, making a story in the studio | [Open a document in the studio](studio/open-a-document-in-the-studio.md) |
| `libraries` | Assets, components, themes, templates and packages | [Add an asset to a set](libraries/add-an-asset.md) |
| `diagrams` | Bringing diagrams from other tools into a story | Milestone 3 |
| `repository` | Generating a story from a repository and keeping it true | [Discover a repository](repository/discover-a-repository.md) |
| `mathematics` | Equations, derivations and graphs | Milestone 5 |
| `markets` | Datasets, replay and hypothetical trades | Milestone 6 |
