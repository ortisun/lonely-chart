---
title: "The home page"
type: record
area: verification
date: 2026-12-12
---

# The home page

**Date:** 2026-12-12.

**What was measured:** whether the studio's home page shows the four templates with their
pictures and the documents of the folder, reaches a card and its dialog by the keyboard,
gives the focus back with Escape, makes a story under the title typed into a new file and
opens it, never replaces a file that appeared at the name, and lists the folder again; and
what it adds to the files the binary carries.

**What was run:** the tests of `apps/studio` (`templates.test.ts`: each template compiles with
no diagnostic and matches its entry of `templates.json`, the names a title gives, the next
free name, a title the compiler writes into the template with its comments kept;
`home.test.tsx`: the cards and their pictures, the list and its four states, one file served,
a story created, a `412` answered by the next name, the blank template's empty title, a
refusal said in the dialog, the words of a time of change, the framing of a picture;
`address.test.ts` and `shell.test.tsx`: **All documents** leads to the home page;
`specimens.test.ts` and the showroom's `showroom-studio.test.ts`: the tile The home page),
the tests of `apps/cli` (`api.rs`: the list, the most recent document first with its title or
its errors; a file that appears at the name between the check and the write is kept, with no
temporary file left; `serve.rs`: the list needs the studio's header and answers JSON, and the
list of `serve` links to the home page), then a run in Google Chrome by Playwright 1.58.0 at
1440 by 900 pixels, light and dark, on a folder served by `lonely-chart serve`.

**On what:** a folder holding a copy of the OSI Model, `examples/golden/osi-model/`; the four
templates of `libraries/templates/`. An Apple M3 Max.

**The result:**

| Check | Light | Dark |
|---|---|---|
| The four cards with their pictures drawn, after the page was opened | 181 ms | 177 ms |
| The documents listed | the OSI Model, "changed 8 minutes ago", Play | the same |
| Enter on the card An order on the web puts the focus in **Title**, which holds | An order on the web | An order on the web |
| The dialog says, for How a café takes an order | "Saved as how-a-cafe-takes-an-order.lcl in home-site." | the same |
| Escape gives the focus back to | the card | the card |
| Enter opens `?path=how-a-cafe-takes-an-order.lcl` after | 161 ms | 151 ms |
| The top bar names | How a café takes an order | the same |
| The file's `id` and `title` | `how-a-cafe-takes-an-order`, How a café takes an order | the same |
| **All documents**, then the new story is listed first as | "changed just now", Play | the same |
| Messages in the console | none | none |

*   The first pictures drew each scene in the camera of the scene, where the boxes of a flow
    filled a fifth of the card. Framing the camera on what the scene draws, with a margin of
    a tenth, made them fill it.
*   The first write of a new document checked that no file was at the name, then renamed a
    temporary file onto it, so a file written between the two was replaced. A hard link of
    the temporary file fails when the name is taken, and the test that writes a file between
    the check and the write keeps it.
*   The files of the studio grew against `develop`: `studio.js` from 1,040,074 to 1,060,987
    bytes (20,913 more), for the home page, the four templates and their manifest, and
    `studio.css` from 28,985 to 31,600 (2,615 more). The compiler's module is unchanged.

**What it means:** a person who opens the studio without a document starts a story from a
template in two steps, a card and a title, and finds it again among the documents.

**What it does not show:** a newcomer starting a story in a session with a person; a folder
of hundreds of documents, of which the list compiles each once; the home page with a screen
reader; a folder `serve` cannot write in, which the tests answer with a fake `serve`.

**Reproduce:** `pnpm exec vitest run apps/studio packages/player/test/showroom-studio.test.ts`
and `cargo test -p lonely-chart --bin lonely-chart api serve`; then `pnpm studio`,
`cargo build --bin lonely-chart`, copy `examples/golden/osi-model/` into an empty folder, run
`lonely-chart serve` on it, open the address that ends with `studio/`, press An order on the
web, type a title and press Enter.
