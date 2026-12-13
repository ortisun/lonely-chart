---
title: "Place an asset from the drawer"
type: guide
area: studio
date: 2026-12-12
summary: "Open the asset drawer, find a drawing by a word, place it with a press or a drag, see the import, the box and its reveal written for you, and undo it in one step."
---

# Place an asset from the drawer

The asset drawer opens over the left of the studio's canvas and shows the drawings of the
official asset sets: shapes, marks that point and group, infrastructure such as a server,
a user or a lock, technology icons, and the badges of 3,537 products. You find one by a word and place it with a press, at a free place near the
middle of the view, or with a drag, where you let it go. The studio writes everything the
document needs in one step of undo: the import of the set when the document does not import
it yet, a box drawn by the asset, and its reveal at the end of the scene, so it shows on the
canvas at once. This page places a server and a cylinder in the OSI Model and lists what can
go wrong. It starts where [Open a document in the studio](open-a-document-in-the-studio.md)
ends: `serve` running and the OSI Model open.

## What a placement writes

```mermaid
flowchart LR
    tile["a drawing<br/>of the drawer"] -- "a press, or a drag<br/>onto the canvas" --> place["the place:<br/>free near the middle,<br/>or where it is let go"]
    place --> import["imports:<br/>the set, once"]
    place --> box["the view's appearances:<br/>{id, asset, at, size}"]
    place --> reveal["the scene's actions:<br/>reveal: id"]
    import --> edit["one transaction,<br/>one step of undo"]
    box --> edit
    reveal --> edit
```

The drawer gives the drawing and the place; the three writes on the right are one
transaction of the editor's core, which the compiler checks before it is kept.

## Open the drawer and find a drawing

1.  Press **Assets** in the top bar, the button with three small shapes. The drawer opens
    over the left of the canvas, 300 pixels wide, with the focus in its search field.
2.  Type a word, such as `serv`. The drawer keeps the drawings that have a word of their
    name, identifier, tags or set beginning with each word you type: `serv` finds **Server**,
    `data` finds the **Cylinder**, tagged `database`, and the **Parallelogram**, tagged `data`.
    In each set, the drawings whose name or identifier holds the words come first, then
    those found by a tag, so among the 1,430 technology icons `database` shows **Database**
    first, and **Column insert left**, only tagged `database`, after every icon named by it.

    ![The asset drawer with the word database in its search: lonely-chart/icons 0.1.0 with Database first, then Database bolt, cancel, check, code, cog, dollar, down and edit.](../../assets/libraries/icons-drawer-search.jpg)
3.  Type a product's name, such as `postgres` or `apache`, to find its badge: the set
    `lonely-chart/badges` comes first, with **PostgreSQL** on its blue and **Apache Kafka** on
    its near-black.

    ![The asset drawer in the dark theme with the word apache in its search: lonely-chart/badges 0.1.0 with Apache, Apache Airflow, Apache Ant, Apache Arrow and the other badges of Apache, each its name on its color, the dark ones outlined; the canvas beside it shows the badges of PostgreSQL and Apache Kafka.](../../assets/libraries/badges-drawer-search.jpg)
4.  Press Escape, or **Close the assets**, to close it. The focus goes back to **Assets**.

![The studio with the asset drawer open over the left of the canvas: the title Assets with a close button, a search field with its focus, the line "Press a drawing to place it in the middle of the view, or drag it onto the canvas.", then lonely-chart/annotations 0.1.0 with nine marks and lonely-chart/infrastructure 0.1.0 with a server, a computer, a cloud, a user, a container, a cable, a queue and a lock, each drawn above its name; the OSI Model's seven layers on the canvas beside it](../../assets/studio/drawer-light.jpg)

Each set stands under its name and version, and each drawing under its name. Pointing at a
drawing shows the name a document writes for it, such as `infrastructure.server`, and its
license. The mark of a product, such as `messaging.kafka`, is drawn in its owner's color
with its clear space, on a plate of the theme's text color where the drawer's surface would
hide it, as in the dark theme; pointing at it adds whose mark it is:
`messaging.kafka, Apache-2.0, a mark of The Apache Software Foundation`
([decision record 38](../../architecture/decisions/0038-a-product-mark-is-drawn-as-its-owner-draws-it.md)).

A badge is the product's name on its color, in white or black, whichever reads on it, written
at the size of the drawer's text so a long name reads as well as a short one; the badges of a
set wrap as a line of words does. A badge whose color the drawer's surface would hide is
outlined, and pointing at one says `badges.postgresql, CC0-1.0, a badge`
([decision record 41](../../architecture/decisions/0041-a-product-without-a-licensed-logo-is-named-by-a-badge.md)).

A logo of `lonely-chart/logos` is drawn like a mark, in its brand color, and pointing at one
says that it is outside the project's licenses: `logos.postgresql, a trademark of its owner`,
or `logos.apache-kafka, Apache-2.0, a mark of its owner` for one whose license Simple Icons
records. Searching `postgres` finds the badge, the icon of SQL files and the logo, one under
each set ([decision record 44](../../architecture/decisions/0044-the-logos-of-products-are-held-as-trademarks-outside-the-projects-licenses.md)).

The icons of the services of AWS, Azure and Google Cloud, in `lonely-chart/aws`, `azure` and
`gcp`, and the logos in color of `lonely-chart/brands` are drawn in the colors their owners
draw them in, each path in its own, and pointing at one names its owner:
`aws.aws-lambda, a trademark of Amazon Web Services`. Type what a service does, such as
`functions`, to find it in every cloud: AWS Step Functions, the Azure Functions, the badges,
and Google Cloud Functions among the logos of `brands`
([decision record 46](../../architecture/decisions/0046-the-icons-of-the-clouds-and-the-logos-in-color-keep-their-owners-colors.md)).

![The asset drawer with the word functions in its search: lonely-chart/aws 0.1.0 with AWS Step Functions in pink and Amazon CloudFront Functions in purple, lonely-chart/azure 0.1.0 with two icons of Azure in blue, green and purple, two badges, and lonely-chart/brands 0.1.0 with AWS Step Functions and Google Cloud Functions in their colors; the code of fixture 110 on the left.](../../assets/libraries/cloud-drawer-search.jpg)

The drawer's first opening fetches every set the document does not import yet, and shows
them when all have arrived: about 865 ms for a document that imports none, most of it the
logos of `logos` and `brands`, and about 455 ms for fixture 110, which imports the four sets
in color, on the computer of [the note](../../verification/2026-12-13-the-icons-of-the-clouds.md).
The next openings take about 20 ms.
A set of more than 200 drawings shows only its first 60 until you type, and then the line
"And 3,477 more. Type a name to find one.": the sets hold 12,188 drawings,
which the drawer would take too long to draw at once. A word finds any of them. A badge is
placed 48 pixels high and as wide as its name needs, so PostgreSQL is 182 by 48.

## Place a drawing with a press

Press a drawing, or reach it with Tab and press Enter. The studio places it in the view on
screen, at the free place nearest the middle: a box that would cover another moves one step
of 40 units at a time around the middle until it covers none. In the OSI Model, whose middle
holds the column of layers, the server lands beside the column:

```text
Placed Server as server at 590, 480, and imported lonely-chart/infrastructure.
```

The code now holds, in three places:

```yaml
imports:
  - library: lonely-chart/networking
    version: 0.1.0
  - {assets: lonely-chart/infrastructure, version: 0.1.0}
```

```yaml
      - {id: server, asset: infrastructure.server, at: [590, 480], size: [101, 120]}
```

```yaml
          - reveal: server
```

*   **The box is named after the drawing**, `server`, or `server-2` when the name is taken.
*   **Its size keeps the drawing's proportions**, its longer side 120 units: the server's
    drawing is 101 by 120.
*   **The import is added once.** A second server adds only the box and its reveal. When the
    document imports the set under another name, with `as`, the box is written with that
    name.
*   **The new box is selected**, so the inspector shows it with **Asset** first. A box drawn
    by an asset has no **Shape** and no **Fill**: its drawing decides them, and its color is
    the **Stroke**.

## Place a drawing with a drag

Drag a drawing from the drawer and let it go on the canvas. Its middle lands where you let
it go. The cylinder, let go in the upper right of the stack view:

```text
Placed Cylinder as cylinder at 1390, 254, and imported lonely-chart/shapes.
```

![The studio after both placements: the drawer still open with the search cyl and the Cylinder, the server drawn in the line color left of the column of layers, the cylinder drawn and selected with its handles in the upper right, and the inspector showing cylinder with Asset shapes.cylinder first, its position 1390, 254, its size 100 by 120 and its stroke, and no shape or fill](../../assets/studio/drawer-placed-light.jpg)

Each placement is one step of undo: Cmd Z or Ctrl Z on the canvas takes the box, its reveal
and the import it added back together, and the file is again what it was.

## When it goes wrong

| What you see | Why, and what to do |
|---|---|
| "A view of kind mermaid draws its parts from its source. Place the asset in a canvas view." | The scene on screen shows a Mermaid view, whose boxes come from its file. Choose a scene of a canvas view in the storyboard |
| "There is no view on screen to place the asset in. Add a scene that shows a canvas view first." | The document has no scene yet. Add a story with a scene in the code |
| "Not placed:" and a message of the compiler | The placement would add an error to the document, such as an import of the set at another version. Read the message, and correct the import in the code |
| "No asset matches" and the word | No drawing has a word beginning with it. Try a shorter word |
| "The set … did not arrive." | The studio fetches each set from `lonely-chart serve` the first time the drawer opens, and that one did not come back. Reload the page; if it stays, start `lonely-chart serve` again |

## Limits

*   **Only the official sets.** The drawer offers the official sets, which the studio
    fetches from `serve` the first time it opens; a set
    of your own is not read yet ([Place an asset on a canvas](../language/place-an-asset.md#limits)).
*   **The drawer covers the left of the canvas.** Drop on the part of the canvas you see, or
    close the drawer to see the whole scene.
*   **A press uses the middle of the view, not of the screen.** Zoomed in elsewhere, the box
    lands near the middle of the view; zoom out to see it, or drag instead.
*   **The reveal goes at the end of the scene.** Choose its moment in "In this scene" later
    ([Tell the story in the storyboard](tell-the-story-in-the-storyboard.md)).
*   **A large set shows 60 drawings until a word is typed.** Scrolling does not bring the
    others; type a word.
*   **One drawing a placement.** Place several by pressing several times.
*   **The first opening waits for every set.** Until the last one has arrived, the drawer
    says "Reading the asset sets..." and shows none, which takes most of a second when the
    document imports none of the large sets.

## What was measured

On 2026-12-12, in Google Chrome with Playwright, light and dark, with no message in the
console: a press on Server was said 135 to 145 milliseconds after the click, a drag of the
Cylinder placed it where it was let go, the file held both boxes, both imports and both
reveals once saved, Escape gave the focus back to **Assets**, and two steps of undo gave back
the golden file ([the note](../../verification/2026-12-12-the-asset-drawer.md)).

## Related pages

*   [Place an asset on a canvas](../language/place-an-asset.md): the keys the drawer writes, and the compiler's refusals.
*   [The asset sets](../../reference/assets.md): every set and every drawing the drawer shows.
*   [The studio, "The asset drawer"](../../reference/studio.md#the-asset-drawer): every part of the drawer, its keys and what is said.
*   [Change properties in the inspector](change-properties-in-the-inspector.md): the box placed, with **Asset** first.

## History

| Date | Change |
|---|---|
| 2026-12-13 | The drawer shows the icons of the three clouds and the logos in color, each in its owner's colors, and its first opening takes about 865 ms ([decision record 46](../../architecture/decisions/0046-the-icons-of-the-clouds-and-the-logos-in-color-keep-their-owners-colors.md)). |
| 2026-12-12 | The drawer shows `lonely-chart/logos`, a logo as a trademark of its owner, and its first opening takes about 400 ms ([decision record 44](../../architecture/decisions/0044-the-logos-of-products-are-held-as-trademarks-outside-the-projects-licenses.md)). |
| 2026-12-12 | The drawer fetches the sets the first time it opens, and names a set that did not arrive ([decision record 42](../../architecture/decisions/0042-asset-sets-reach-the-browser-as-bundles-loaded-on-demand.md)). |
| 2026-12-12 | The drawer shows the 3,537 badges of `lonely-chart/badges`, and the first 60 drawings of a set of more than 200 until a word is typed ([decision record 41](../../architecture/decisions/0041-a-product-without-a-licensed-logo-is-named-by-a-badge.md)). |
| 2026-12-12 | The drawer shows the 1,430 icons of `lonely-chart/icons`, and finds a drawing by its name before its tags. |
| 2026-12-12 | The drawer shows the set `messaging`, and a product mark in its owner's color, with its owner in the tooltip. |
| 2026-12-12 | The image of both placements shows the inspector with **Asset** first and no shape or fill. |
| 2026-12-12 | Written, with the drawer ([the note](../../verification/2026-12-12-the-asset-drawer.md)). |
