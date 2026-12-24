# templates

The templates of the studio, the library `lonely-chart/templates`: the documents an author
starts a story from on the studio's home page (design 10, decision 22). Each folder holds one
`document.lcl`, a whole story that compiles with no problem, and `templates.json` lists them
in the order the home page shows them, each with its title, its pattern, what it shows, its
number of scenes and the scene its picture is drawn from.

| Template | Pattern | Scenes | What it shows |
|---|---|---|---|
| [`blank/`](blank/document.lcl) | An empty canvas | 1 | One view, one story and one scene, with nothing in them yet |
| [`an-order-on-the-web/`](an-order-on-the-web/document.lcl) | A flow | 3 | A customer, a web shop and an orders database, how they talk, and an order that travels through them |
| [`parts-of-a-whole/`](parts-of-a-whole/document.lcl) | Layers and a zoom | 3 | A computer in three layers, then a zoom into the hardware and its parts |
| [`a-process-with-a-decision/`](a-process-with-a-decision/document.lcl) | A choice that returns | 4 | A request to a help desk, a choice between two ways, and the end both ways reach |

The studio carries the text of every template, and gives the new document the title its
author types, as the document's `title`, its `id` and the story's `title`
([Start a story from the home page](../../docs/guide/studio/start-a-story-from-the-home-page.md)).
The command line carries them too: the tools `guide` and `draft` of `lonely-chart mcp` give
an agent the list, the text of each, and a new document from one
([Write a story with an agent](../../docs/guide/language/write-a-story-with-an-agent.md#start-from-a-template)).
The template `an-order-on-the-web` is the example `guide` teaches the language with.

## The checks

`make content` validates every document and checks its canonical form, and
`apps/studio/test/templates.test.ts` checks that each entry of `templates.json` has its
document, its number of scenes and the scene of its picture, with no problem at all. A test
of `apps/cli/src/mcp/story.rs` checks that the command line carries each one and that it
compiles with its number of scenes.

## History

| Version | Date | What changed |
|---|---|---|
| 0.1.0 | 2026-12-12 | First version, with the blank template and the three of decision 22. |

## License

[CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/).
