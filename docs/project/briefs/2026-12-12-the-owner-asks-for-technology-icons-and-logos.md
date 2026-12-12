---
title: "The owner asks for technology icons and logos"
type: brief
area: project
date: 2026-12-12
summary: "The owner's request for icons and logos of companies and technologies in drawings and presentations, and a way to add new shapes and technology components as Excalidraw allows; answered by design 27."
---

# The owner asks for technology icons and logos

The owner asked for a plan to use icons and logos of companies and technologies in the
drawings and presentations of lonely-chart, with a way to add new shapes and technology
components. This page keeps the request as given and says where it is answered.

## The instruction, as received

> Quero que planeje a utilização de icones e logos de empresas e tecnologias nos desenhos e
> apresentações. Deve existir algum mecanismo que conseguimos adicionar novas formas,
> componentes de tecnologia, similar ao que o excalidraw permite na plataforma delees.
> Precisamos ter componentes kafka, aws, gcp, ai, design system, linguagens de programação,
> mensageria e assim por diante.

In English: plan the use of icons and logos of companies and technologies in drawings and
presentations. There must be a mechanism to add new shapes and technology components,
similar to what Excalidraw allows on its platform. We need components for Kafka, AWS, GCP,
AI, design systems, programming languages, messaging, and so on.

## What it asks, read against what exists

| The request | What exists on 2026-12-12 | What is missing |
|---|---|---|
| Icons and logos in drawings | Three asset sets of the project's own, 28 drawings, placed with `asset` ([decision record 35](../../architecture/decisions/0035-a-document-places-an-asset-of-an-imported-set.md)) and offered by the studio's asset drawer | No drawing of a product, a company or a language; no rule for trademarks beyond the manifest's `trademark` flag; no brand color |
| A way to add new shapes | A maintainer imports an Excalidraw library as a new official set ([decision record 30](../../architecture/decisions/0030-an-excalidraw-library-is-imported-by-a-maintainer-tool.md)) | An author cannot add a drawing of their own: no set lives in a story's folder, the drawer imports nothing, and there is no catalog to browse |
| Technology components | Component libraries with states and transitions ([decision record 12](../../architecture/decisions/0012-an-import-resolves-to-an-official-library-compiled-into-the-compiler.md)), and a library of the author's own in the story's folder ([decision record 31](../../architecture/decisions/0031-a-library-of-the-authors-own-lives-in-the-storys-folder.md)) | A component does not say which drawing draws it, and a library cannot carry drawings |
| Kafka, AWS, GCP, AI, design systems, languages, messaging | The monorepo plans a `technology/` folder "only for sets whose terms allow redistribution" | Which sources may enter under [decision record 9](../../architecture/decisions/0009-the-product-is-open-source-under-the-mit-license.md), and which drawings come first |

## Where it is answered

[Design 27: technology icons and brand marks](../../architecture/designs/27-technology-icons-and-brand-marks.md)
plans the answer in four stages: the official sets of technology marks and concept icons, a
set of the author's own in the story's folder, imported in the studio from an Excalidraw
library or SVG files, a public catalog that the drawer browses, and kits that join
components with the drawings that draw them. Its decisions that are expensive to reverse
are proposed there and become decision records when their stage is built.
