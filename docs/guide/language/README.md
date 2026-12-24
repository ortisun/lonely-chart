---
title: "The language"
type: index
area: language
date: 2026-12-11
summary: "Writing a story in LCL and checking it with the command line, in the order a writer needs them."
---

# The language

These pages explain how to write a story in LCL, the language of lonely-chart, and how to
check it. They are in the order a writer needs them.

| Page | What you learn |
|---|---|
| [Check a document](check-a-document.md) | Run `lonely-chart validate`, read what it reports, and use its exit status |
| [Format a document](format-a-document.md) | Rewrite a document in the canonical form with `lonely-chart fmt`, and check a folder with `--check` |
| [Write a document in XML](write-a-document-in-xml.md) | Write a story in XML, the primary spelling, have an editor check it against the XSD as you type, and convert it to YAML and back with `lonely-chart convert` |
| [Use a component from a library](use-a-library.md) | Import an official library, name its components with the import's alias, and correct a wrong import |
| [Place an asset on a canvas](place-an-asset.md) | Import an asset set, draw a box with one of its drawings, color it with the theme, and correct a wrong name |
| [Cite the evidence behind a story](cite-evidence.md) | Declare a repository, write records that point at its code, interface, tests and pages, cite them from the model, and choose the class each claim deserves |
| [Bind a value to a signal](bind-a-value-to-a-signal.md) | Declare signals, derive others with expressions, bind a part's place to them, and correct what the compiler reports about an expression |
| [Build a plan](build-a-plan.md) | Compile a document into the plan the player plays with `lonely-chart build`, and read the JSON it writes |
| [Draw a view from a Mermaid file](draw-a-view-from-a-mermaid-file.md) | Make a view from a Mermaid flowchart or sequence diagram, bind its nodes and edges to the model, and correct what the compiler reports |
| [Draw a view from an Excalidraw file](draw-a-view-from-an-excalidraw-file.md) | Make a view from an Excalidraw sketch, tag its shapes with a link `#tag`, bind them to the model by tag or by id, and correct what the compiler reports |
| [Draw a view from a BPMN file](draw-a-view-from-a-bpmn-file.md) | Make a view from a BPMN 2.0 process, tag its elements in their documentation, bind them to the model by tag or by id, open a subprocess's own diagram, and correct what the compiler reports |
| [Draw a view from a Draw.io file](draw-a-view-from-a-drawio-file.md) | Make a view from a Draw.io drawing, tag its shapes in Draw.io, bind them to the model by tag or by id, and correct what the compiler reports |
| [Open a hook of a drawing](open-a-hook-of-a-drawing.md) | Hang hooks on the tags of a drawing or on an appearance, open another view beside it or dive into it, close and rise back, and correct what the compiler reports |
| [Move a story to another machine](move-a-story-to-another-machine.md) | Pack a document and its files into a bundle with `build --package`, check it on another machine, unpack it with `unpack`, and read what a refused bundle reports |
| [Write a story with an agent](write-a-story-with-an-agent.md) | Install the kit of skills, give an agent a subject, and follow the tools `guide`, `draft`, `validate`, `storyboard` and `build` from the first call to the offline file |
| [Compile in the browser](compile-in-the-browser.md) | Build the compiler's WebAssembly module, load it in a page with `@lonely-chart/compiler`, and read its diagnostics and plan |
