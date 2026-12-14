---
title: "Place an asset on a canvas"
type: guide
area: language
date: 2026-12-12
summary: "Import an asset set, draw a box of a canvas view with one of its drawings, color it with the theme, read the drawing in the plan, and correct what the compiler reports."
---

# Place an asset on a canvas

The asset sets of `libraries/assets/` hold drawings an author places in a story: shapes,
marks that point and group, infrastructure such as a server, a user or a lock, 1,430
technology icons, the concepts and products of messaging, such as a topic or Apache
Kafka, the badges of 3,537 products, each its name on its color, the logos of 3,477
products, the trademarks of their owners, and the icons of the services of AWS, Azure and
Google Cloud with 2,085 logos in all their colors. You
import a set once at the top of a document and draw a box with one of its drawings, so a
server looks like a server without a picture of your own. This page imports
`lonely-chart/infrastructure`, draws three boxes with it, and corrects what the compiler
reports when a name is wrong. Its last sections draw a technology with an icon of
`lonely-chart/icons`, show a product by its mark, which is drawn in its owner's color,
name a product with a badge of `lonely-chart/badges`, show it by its logo from
`lonely-chart/logos`, and show a service of a cloud by its icon, in its own colors.

## What it does

An import names the set and the version your document was written for. The command line
holds every official set, as it holds the official libraries, so it reads no file; in the
studio, the page gives the compiler the set your document imports before it compiles it
([how a set reaches the compiler](../../reference/assets.md#how-a-set-reaches-the-compiler)). An appearance
that writes `asset: <alias>.<identifier>` is drawn by that drawing, fitted into its box with
its proportions kept, in the color of its `stroke` or of the theme, and its `text` stands
under the drawing ([decision record 35](../../architecture/decisions/0035-a-document-places-an-asset-of-an-imported-set.md)).

```mermaid
flowchart LR
    import["imports:<br/>assets: lonely-chart/infrastructure"] --> set["the set: compiled into the command line,<br/>given to the compiler in a page"]
    appearance["asset: infrastructure.server"] --> set
    set --> plan["the plan's assets:<br/>the drawing as paths"]
    plan --> player["the player fits the paths<br/>into the box"]
```

The import and the appearance on the left are what you write; the compiler finds the set,
reads the drawing into paths, and the player draws them in the box.

## Import the set and draw a box

1.  Add the set to `imports`, with the version of [the asset sets](../../reference/assets.md):

    ```yaml
    imports:
      - assets: lonely-chart/infrastructure
        version: 0.1.0
    ```

2.  In a canvas view, write `asset` on an appearance, after the alias of the set, which is
    the last part of its name:

    ```yaml
    - {entity: server, asset: infrastructure.server, at: [680, 110], size: [120, 140], text: Server}
    ```

3.  Check it with `lonely-chart validate`.

The names of every drawing, as a document writes them, are in the section Assets of
[the showroom](../player/browse-the-showroom.md) and in [the asset sets](../../reference/assets.md).

## A worked example

Fixture 60, `tests/fixtures/valid/60-asset-on-a-canvas/document.lcl.xml`, draws a user
asking a server, and a padlock of its own. The fixture is written in XML, the primary
spelling of LCL; the steps above are in YAML, the second spelling, which reads the same:

```xml
<imports>
  <import assets="lonely-chart/infrastructure" version="0.1.0"/>
</imports>

<model>
  <entities>
    <entity id="user" title="User"/>
    <entity id="server" title="Server"/>
  </entities>
  <relations>
    <relation id="asks" from="user" to="server" label="GET /"/>
  </relations>
</model>

<views>
  <canvas id="request" size="960, 400">
    <appearances>
      <appearance entity="user" asset="infrastructure.user" at="120, 120" size="120, 140" text="User"/>
      <appearance entity="server" asset="infrastructure.server" at="680, 110" size="120, 140" text="Server"/>
      <appearance relation="asks"/>
      <appearance id="lock" asset="infrastructure.lock" at="450, 40" size="60, 70" stroke="accent"/>
    </appearances>
  </canvas>
</views>
```

Checked and built in a copy of its folder:

```console
$ lonely-chart validate document.lcl.xml
Checked 1 file: no problems.
$ lonely-chart build document.lcl.xml
Wrote `document.plan.json`.
Checked 1 file: no problems. Built 1 plan.
```

The plan lists each drawing once, under the name the appearances write, in the order they
first use it: `infrastructure.user`, `infrastructure.server`, `infrastructure.lock`. The
server's entry begins:

```json
{
  "id": "infrastructure.server",
  "set": "lonely-chart/infrastructure",
  "version": "0.1.0",
  "title": "Server",
  "license": "CC0-1.0",
  "drawing": {
    "view_box": [0.0, 0.0, 101.0, 120.0],
    "stroke_width": 2.0,
    "paths": [
      {
        "d": "M26.2 2 L74.5 2 C87.87 2 98.7 12.83 98.7 26.2 L98.7 93.8 C98.7 107.17 87.87 118 74.5 118 L26.2 118 C12.83 118 2 107.17 2 93.8 L2 26.2 C2 12.83 12.83 2 26.2 2 Z",
        "filled": false,
        "stroked": true
      },
```

The rounded corners of the file's arcs are now cubic curves `C`, the only curves a plan
holds. Played, the scene draws the user and the server in the line color of the theme, the
connector between their boxes, and the padlock in the accent color:

![The canvas of fixture 60 in the light theme: a user on the left, a server on the right with three slots, the connector GET / between them, and a blue padlock above, each label under its drawing](../../assets/language/asset-on-a-canvas-light.jpg)

## Color, size and text

| Key | What it does to an asset |
|---|---|
| `size` | The box the drawing is fitted into, its proportions kept and centered; 200 by 80 when absent |
| `stroke` | The color of every path: a quoted hexadecimal, or a word of the theme such as `accent` or `muted`, which follows the light and dark themes. The mark of a product takes none (`LCL-R061`) |
| `stroke-width` | The width of its lines, in scene units; the drawing's own width when absent. The mark of a product takes none (`LCL-R061`) |
| `text` | A label under the drawing, which may run nearly twice as wide as the box |
| `rotate` | Turns the box and its drawing |

A word of the theme keeps the contrast of both themes; a hexadecimal is drawn as written in
both, so check it against the dark canvas too.

## Draw a technology with an icon

The set `lonely-chart/icons` holds 1,430 technology icons: computers, phones and devices,
servers, databases, code and version control, systems, charts, electricity, logic, and
files of a type, such as `file-type-ts` for TypeScript or `file-type-sql` for SQL. They
are the outline icons of [Tabler Icons](https://tabler.io/icons) 3.57.0, under the MIT license,
drawn on a grid of 24 by 24 with lines of width 2, in the theme's color.

1.  **Find the icon.** Search [the icon catalog](../../reference/icon-catalog.md) by a word,
    or type it in the studio's asset drawer, which finds an icon by a word of its title, its
    identifier or its tags: `storage` finds `database`, and `version control` finds
    `git-branch`.
2.  **Import the set** under `imports`:

    ```yaml
    imports:
      - assets: lonely-chart/icons
        version: 0.1.0
    ```

3.  **Draw each entity with an icon**, giving the box a square `size`, since every icon is
    square:

    ```yaml
    - {entity: store, asset: icons.database, at: [960, 140], size: [120, 120], text: Orders database}
    ```

Fixture 102, `tests/fixtures/valid/102-technology-icons/document.lcl.xml`, draws a request
from a phone through an API gateway and a service to a database with four icons, and colors
the gateway with `stroke="accent"`:

```xml
<appearances>
  <appearance entity="phone" asset="icons.device-mobile" at="60, 140" size="120, 120" text="Phone"/>
  <appearance entity="gateway" asset="icons.api" at="360, 140" size="120, 120" text="API gateway" stroke="accent"/>
  <appearance entity="service" asset="icons.server" at="660, 140" size="120, 120" text="Orders service"/>
  <appearance entity="store" asset="icons.database" at="960, 140" size="120, 120" text="Orders database"/>
</appearances>
```

Copied as `technology-icons.lcl.xml` and built, it gives:

```text
$ lonely-chart build technology-icons.lcl.xml
Wrote `technology-icons.plan.json`.
Checked 1 file: no problems. Built 1 plan.
```

The plan carries each icon once, with the title a screen reader says, its license and its
paths on the grid of 24 by 24:

| `id` | `title` | `license` | Paths |
|---|---|---|---|
| `icons.device-mobile` | Device mobile | MIT | 3 |
| `icons.api` | API | MIT | 4 |
| `icons.server` | Server | MIT | 4 |
| `icons.database` | Database | MIT | 3 |

An icon is drawn in lines, never filled, so `stroke` colors it and `stroke-width` makes its
lines thicker or thinner, as for any drawing of a set. Its lines keep the width of 2 at any
size, the width of the theme's boxes, so a canvas keeps one weight of line. Tabler draws its
icons at 24 pixels, where 2 is a twelfth of the icon; at 120 they are lighter than Tabler's,
and the dots of an icon, such as the lights of `server`, are small. For a bolder icon in a
large box, write `stroke-width: 4`. The MIT license asks that its text
travel with the icons, and it does: every page the product builds, the offline file of
`build --html` among them, carries the text of Tabler's license with its notices. A story
drawn with the icons owes no credit on its slides.

The set holds no logo of a company or a product. Tabler's category Brand, which redraws
other companies' logos, is not imported, because a logo redrawn is still its owner's
trademark ([decision record 40](../../architecture/decisions/0040-the-technology-icons-are-tablers-compiled-into-the-compiler.md)).
To name a product, draw it with an icon and write its name in `text`, as
`{asset: icons.database, text: PostgreSQL}`, or show its mark when a set holds one, below.

## Show a product by its mark

A set may hold the marks of products, such as `messaging.kafka`, beside the concepts it
draws, such as `messaging.topic`. A mark is a trademark of its owner, so the player draws it
as its owner draws it: in its owner's color, never the theme's, and on a plate of the theme's
text color when that color would not stand out from the canvas
([decision record 38](../../architecture/decisions/0038-a-product-mark-is-drawn-as-its-owner-draws-it.md)).

1.  Import the set that holds the mark:

    ```yaml
    imports:
      - assets: lonely-chart/messaging
        version: 0.1.0
    ```

2.  Draw a box with the mark. Give it no `stroke` and no `stroke-width`. The logo of Kafka
    holds its name and is twice as wide as it is high, so the box is wide and needs no `text`:

    ```yaml
    - {entity: broker, asset: messaging.kafka, at: [700, 130], size: [200, 100]}
    ```

3.  Color the concepts, not the marks. A concept of the same set takes the `stroke` it is
    given, so color says what the story needs it to say:

    ```yaml
    - {entity: orders, asset: messaging.topic, at: [440, 120], size: [160, 120], text: Orders, stroke: accent}
    ```

Fixture 100, `tests/fixtures/valid/100-product-mark/document.lcl.xml`, draws a checkout that
writes an order to a topic beside the Kafka mark. Copied into a folder of its own and built:

```bash
lonely-chart validate document.lcl.xml
lonely-chart build document.lcl.xml
```

```text
Checked 1 file: no problems.
Wrote `document.plan.json`.
Checked 1 file: no problems. Built 1 plan.
```

The plan carries the mark with its owner and color, which the player reads; the drawing's
paths follow, as for any asset:

```json
{
  "id": "messaging.kafka",
  "set": "lonely-chart/messaging",
  "version": "0.1.0",
  "title": "Apache Kafka",
  "license": "Apache-2.0",
  "mark": {
    "owner": "The Apache Software Foundation",
    "color": "#231F20",
    "guidelines": "https://www.apache.org/foundation/marks"
  }
}
```

Played in the light theme, the Kafka mark is black on the canvas. In the dark theme its black
would vanish, with 1.1 to 1 against the canvas, so it stands on a light plate, still black
([the note](../../verification/2026-12-12-product-marks.md)).

A product whose owner does not let others show its logo has no mark in a set. Name it with a
badge, as the next section does, or show it with a concept and its name: RabbitMQ as
`{asset: messaging.queue, text: RabbitMQ}`. The set's README lists the products left out and
why.

## Name a product with a badge

A badge names a product without its logo: its name, bold, in the theme's
typeface, on the product's brand color, like a badge of shields.io. It draws no logo, so any
product can have one ([decision record 41](../../architecture/decisions/0041-a-product-without-a-licensed-logo-is-named-by-a-badge.md)).
`lonely-chart/badges` holds 3,537, listed in [the badge catalog](../../reference/badge-catalog.md).

1.  Import the set of badges:

    ```yaml
    imports:
      - assets: lonely-chart/badges
        version: 0.1.0
    ```

2.  Find the badge's identifier: the product's name in lowercase words joined by `-`, such
    as `postgresql`, `apache-kafka`, `node-js` or `c-sharp`. The catalog lists every one,
    and the studio's drawer finds one by its name.

3.  Draw a box with the badge. Make it wide and low, about four times as wide as it is high:
    the badge keeps its own proportions in the box and is as round as it is high. Give it no
    `stroke` and no `stroke-width`. A badge holds the product's name, so the box needs no
    `text`; a `text` stands under it, as under any asset:

    ```yaml
    - {entity: store, asset: badges.postgresql, at: [620, 80], size: [240, 56]}
    - {entity: service, asset: badges.python, at: [80, 190], size: [200, 56], text: Orders service}
    ```

4.  Name a product of Amazon, Microsoft, Oracle or OpenAI the same way, such as `badges.aws`,
    `badges.amazon-s3`, `badges.microsoft-azure`, `badges.java` or `badges.openai`. Their
    owners asked Simple Icons to remove their logos, so the project gives them no color: their
    badges are drawn in the theme's colors.

Fixture 103, `tests/fixtures/valid/103-name-badges/document.lcl.xml`, names an orders service in
Python that writes to PostgreSQL and publishes to Apache Kafka, on AWS. Copied into a folder
of its own and built:

```bash
lonely-chart validate document.lcl.xml
lonely-chart build document.lcl.xml
```

```text
Checked 1 file: no problems.
Wrote `document.plan.json`.
Checked 1 file: no problems. Built 1 plan.
```

The plan carries each badge with its name and its color, and a drawing with a frame and no
paths:

```json
{
  "id": "badges.postgresql",
  "set": "lonely-chart/badges",
  "version": "0.1.0",
  "title": "PostgreSQL",
  "license": "CC0-1.0",
  "badge": {"name": "PostgreSQL", "color": "#4169E1"},
  "drawing": {"view_box": [0.0, 0.0, 152.0, 40.0], "stroke_width": 0.0, "paths": []}
}
```

Played, each name is in white or black, whichever reads on its color: white on the blue of
PostgreSQL and on the near-black of Kafka. On the dark canvas the near-black badge of Kafka
would not stand out, so it takes an outline of the theme's line. AWS, without a color, is a
box of the theme ([the note](../../verification/2026-12-12-name-badges.md)).

![The badges of Python, PostgreSQL, Apache Kafka and AWS, with arrows INSERT and OrderPlaced, in the light theme](../../assets/libraries/badges-canvas-light.jpg)

![The same canvas in the dark theme: Kafka's badge is outlined](../../assets/libraries/badges-canvas-dark.jpg)

## Show a product by its logo

`lonely-chart/logos` holds the logo of each of the 3,477 products of Simple Icons, in its brand
color. **The logos are trademarks of their owners and are outside the project's licenses**:
the code of lonely-chart is under MIT and its content under CC0 1.0, and this set is under
neither ([decision record 44](../../architecture/decisions/0044-the-logos-of-products-are-held-as-trademarks-outside-the-projects-licenses.md)). Read
[the logo catalog](../../reference/logo-catalog.md#before-you-publish-a-story-with-logos)
before you publish a story that shows one.

1.  Import the set of logos:

    ```yaml
    imports:
      - assets: lonely-chart/logos
        version: 0.1.0
    ```

2.  Find the logo's identifier. It is the badge's: the product's name in lowercase words
    joined by `-`, such as `postgresql`, `apache-kafka` or `kubernetes`. The catalog lists
    every one, and the drawer finds one by its name.

3.  Draw a box with the logo. Most logos are square and draw no name, so give the box a
    square size and name the product in `text`, under the drawing. Give it no `stroke`: a
    logo is drawn in its owner's color, as any mark is:

    ```yaml
    - {entity: store, asset: logos.postgresql, at: [680, 50], size: [120, 120], text: PostgreSQL}
    ```

4.  If a story is published, show the `attribution` of a logo under a Creative Commons
    license with attribution, and check the 75 logos the catalog lists under restrictive
    terms.

Fixture 108, `tests/fixtures/valid/108-product-logos/document.lcl.xml`, is the order service of
fixture 103 drawn with logos: Python, PostgreSQL, Apache Kafka and Kubernetes. Copied into a
folder of its own and built:

```bash
lonely-chart validate document.lcl.xml
lonely-chart build document.lcl.xml
```

```text
Checked 1 file: no problems.
Wrote `document.plan.json`.
Checked 1 file: no problems. Built 1 plan.
```

The plan carries the logo as a mark without an owner, since Simple Icons does not record who
owns each logo, with its color and its owner's rules:

```json
{
  "id": "logos.postgresql",
  "set": "lonely-chart/logos",
  "version": "0.1.0",
  "title": "PostgreSQL",
  "license": "LicenseRef-Trademark",
  "mark": {
    "color": "#4169E1",
    "guidelines": "https://www.postgresql.org/about/policies/trademarks/"
  }
}
```

Played, each logo is in its color. On the dark canvas the near-black of Kafka would vanish,
so it stands on a light plate, as the mark of `messaging.kafka` does
([the note](../../verification/2026-12-12-product-logos.md)).

![The logos of Python, PostgreSQL, Kubernetes and Apache Kafka in their colors, with the arrows INSERT and OrderPlaced, in the light theme](../../assets/libraries/logos-canvas-light.jpg)

![The same canvas in the dark theme: Kafka's logo stands on a light plate](../../assets/libraries/logos-canvas-dark.jpg)

Given a `stroke`, a logo is refused with `LCL-R061`, which calls it "the mark of a product"
(fixture 109):

```text
error[LCL-R061]: `logos.postgresql` is the mark of a product, drawn as its owner draws it, in `#4169E1`, so it takes no `stroke`. Remove the `stroke`: only a drawing of a concept takes a color or a width of line.
```

The command line reads the 3,477 drawings the first time a document imports the set, which
adds about 0.17 s to its first compile; in the studio, the set arrives as a bundle of 2.3 MB in
gzip. An editable offline file of a document that imports the logos carries that bundle, and
weighs about 8.3 MB.

## Show a service of a cloud by its icon

`lonely-chart/aws`, `lonely-chart/azure` and `lonely-chart/gcp` hold the icon each cloud
publishes for its services: 763 of AWS, 644 of Azure and 216 of Google Cloud.
`lonely-chart/brands` holds 2,085 logos of products in all their colors, Python in its blue
and its yellow. **Every drawing keeps the colors its owner draws it in, and all four sets are
trademarks of their owners, outside the project's licenses.** AWS publishes its icons for
architecture diagrams and Microsoft for diagrams and documentation, and neither grants more
([decision record 46](../../architecture/decisions/0046-the-icons-of-the-clouds-and-the-logos-in-color-keep-their-owners-colors.md)). Read
[the catalog of the clouds' icons](../../reference/cloud-catalog.md#before-you-publish-a-story-with-these-drawings)
before you publish a story that shows one.

1.  Import the sets the story draws from:

    ```yaml
    imports:
      - {assets: lonely-chart/aws, version: 0.1.0}
      - {assets: lonely-chart/azure, version: 0.1.0}
      - {assets: lonely-chart/gcp, version: 0.1.0}
      - {assets: lonely-chart/brands, version: 0.1.0}
    ```

2.  Find the identifier. It is the service's name in lowercase words joined by `-`, as its
    cloud writes it: `aws-lambda`, `amazon-dynamodb`, `event-hubs`, `bigquery`. The catalog
    lists every one with the words the drawer finds it by, and a search of `functions` in the
    drawer finds the functions of all three clouds.

3.  Draw a box with the icon. An icon draws no name, so give the box a square size and name
    the service in `text`, under the drawing. Give it no `stroke` and no `stroke-width`: the
    icon is drawn in its own colors.

    ```yaml
    - {entity: handler, asset: aws.aws-lambda, at: [330, 80], size: [110, 110], text: AWS Lambda}
    ```

Fixture 116, `tests/fixtures/valid/116-cloud-icons/document.lcl.xml`, follows an order
across the three clouds: Amazon API Gateway hands it to AWS Lambda, which stores it in Amazon
DynamoDB and announces it to Azure Event Hubs, and BigQuery counts it every hour. Its view:

```xml
<appearances>
  <appearance entity="api" asset="aws.amazon-api-gateway" at="60, 80" size="110, 110" text="Amazon API Gateway"/>
  <appearance entity="handler" asset="aws.aws-lambda" at="330, 80" size="110, 110" text="AWS Lambda"/>
  <appearance entity="table" asset="aws.amazon-dynamodb" at="620, 320" size="110, 110" text="Amazon DynamoDB"/>
  <appearance entity="hub" asset="azure.event-hubs" at="620, 80" size="110, 110" text="Azure Event Hubs"/>
  <appearance entity="warehouse" asset="gcp.bigquery" at="900, 80" size="110, 110" text="BigQuery"/>
  <appearance entity="code" asset="brands.python" at="340, 330" size="90, 90" text="Python"/>
</appearances>
```

Copied into a folder of its own and built:

```bash
lonely-chart validate document.lcl.xml
lonely-chart build document.lcl.xml
```

```text
Checked 1 file: no problems.
Wrote `document.plan.json`.
Checked 1 file: no problems. Built 1 plan.
```

The plan carries the icon as a mark of its owner, with the color it shows most, and each path
of its drawing with its own `fill`. The icon of AWS Lambda is an orange square with the
lambda cut out in white:

```json
{"id": "aws.aws-lambda", "set": "lonely-chart/aws", "version": "0.1.0", "title": "AWS Lambda", "license": "LicenseRef-Trademark", "mark": {"owner": "Amazon Web Services", "color": "#ED7100"}}
```

```json
{"d": "M0 0 L80 0 L80 80 L0 80 Z", "filled": true, "stroked": false, "fill": "#ED7100", "even_odd": true}
```

Played, every drawing is in its colors on both canvases, and none stands on a plate: a
drawing in color takes one only where none of its colors has 1.5:1 against the canvas, as a
black logo on the dark canvas
([the note](../../verification/2026-12-13-the-icons-of-the-clouds.md)).

![API Gateway in purple, Lambda in orange, Event Hubs in green and grey, BigQuery in blue, Python in blue and yellow and DynamoDB in magenta, with the arrows POST /orders, OrderPlaced, every hour and PutItem, in the light theme](../../assets/libraries/cloud-canvas-light.jpg)

![The same canvas in the dark theme, each icon in the same colors and on no plate](../../assets/libraries/cloud-canvas-dark.jpg)

Given a `stroke`, an icon is refused with `LCL-R061`, which names its owner:

```text
error[LCL-R061]: `aws.aws-lambda` is a mark of Amazon Web Services, drawn as its owner draws it, in `#ED7100`, so it takes no `stroke`. Remove the `stroke`: only a drawing of a concept takes a color or a width of line.
```

The import changed some drawings to fit what the compiler reads: a gradient is drawn in the
mean color of its stops, so an icon of Azure is flatter than in Azure's pages, and a
clipping, a mask or a shadow is left out
([what the import changed](../../reference/cloud-catalog.md#what-the-import-changed-in-the-drawings)).
The command line validates fixture 116 in 0.29 s. In the studio each set arrives as a bundle:
0.69 MB in gzip for AWS, 0.38 MB for Azure, 0.08 MB for Google Cloud and 3.1 MB for `brands`.

## When it goes wrong

Fixtures 61 to 63 hold every refusal. Fixture 63 gives:

```text
error[LCL-R006]: `lonely-chart/annotations` 0.2.0 is not available: the asset set is at version 0.1.0. Ask for `0.1.0`, and check the set's history for what changed.
error[LCL-R001]: `annotations` is an asset set, and `component` takes a component of a library. Draw the entity with the asset in its appearance, as `asset: annotations.callout-rounded`.
error[LCL-R001]: `networking` is a library of components, and `asset` takes an asset of a set. Import the set with `assets:`, or give the entity the component.
error[LCL-R001]: No asset set of this document is imported as `annotation`. Did you mean `annotations`?
error[LCL-R001]: `check` names no asset set. Write it after the alias of its set, as `annotations.check`.
```

| What you see | Why | What to do |
|---|---|---|
| `LCL-R060` There is no asset set | The name is not one the compiler holds | Use the name the message offers, or one of [the asset sets](../../reference/assets.md) |
| `LCL-R001` The asset set imported as `x` has no asset | The set holds no drawing of that name | Use the nearest name the message offers |
| `LCL-S017` An appearance is drawn by its `shape` or by an `asset` | The appearance also writes `shape`, `fill`, `from`, `to`, `connector`, `line`, `head`, `tail` or `relation` | Remove the key the message names |
| `LCL-R062` A badge takes no `stroke` | The appearance is drawn by a badge, which is drawn on its product's color | Remove the `stroke` or `stroke-width`; to color the box, draw it with an icon and name the product in `text` |
| `LCL-R061` A mark takes no `stroke` | The appearance is drawn by the mark of a product, which is drawn in its owner's color and width | Remove the `stroke` or `stroke-width`; to color the box, draw it with a concept of the set and name the product in `text` |
| `LCL-S018` An import brings one thing | An import names a library and a set at once | Write one import for each |
| `LCL-R063` The drawings of the asset set have not reached this compiler | Only in a browser: the page did not give the compiler the set, because `serve` stopped, or because an editable offline file was built before the import was written | In the studio, reload the page, and start `lonely-chart serve` again if it stays. For an offline file, run `lonely-chart build --html` again |

Each code is in [the diagnostics](../../reference/diagnostics.md).

## Limits

*   **Only the official sets.** A set of your own, or an SVG of your own beside the
    document, cannot be placed yet; the compiler holds the sets of `libraries/assets/`.
*   **An asset is a box of a canvas view.** A Mermaid view draws its own boxes, and a
    relation is a line, so neither takes an asset.
*   **One color a drawing of the project.** Every path takes the stroke. Only the drawings
    of `aws`, `azure`, `gcp` and `brands` keep several colors, those of their files.
*   **A logo of `logos` has one color.** Simple Icons draws each logo in one color, so
    Python's is drawn in its blue alone there; `brands.python` draws its blue and its
    yellow. Simple Icons holds no logo of AWS, Azure, Java or OpenAI: draw the services of
    the clouds from `aws` and `azure`.
*   **No gradient, mask or filter.** A drawing in color is drawn in flat colors: a gradient in
    the mean of its stops, and a clipping, a mask or a shadow left out.
*   **The icons of Google Cloud are of 2021**, the package Google still serves; a newer
    service has no icon there yet.
*   **A badge shows a name, not a logo.** Its name is the product's as the catalog writes
    it, in the theme's typeface; a badge of another wording is not built.
*   **No change of drawing in a scene.** `set-state` changes the text of a component, not
    the asset of a box.

## Related pages

*   [The asset sets](../../reference/assets.md): every set, its rules and its drawings.
*   [The icon catalog](../../reference/icon-catalog.md): every icon of `lonely-chart/icons`
    with its tags.
*   [The badge catalog](../../reference/badge-catalog.md): every badge of
    `lonely-chart/badges` with its color.
*   [The logo catalog](../../reference/logo-catalog.md): every logo of `lonely-chart/logos`,
    and the logos under restrictive terms.
*   [The catalog of the clouds' icons](../../reference/cloud-catalog.md): every drawing of
    `aws`, `azure`, `gcp` and `brands`, and what their owners' terms say.
*   [Add an asset to a set](../libraries/add-an-asset.md): draw a new one and check it.
*   [Use a component from a library](use-a-library.md): the import of a library, which an
    import of a set follows.
*   [The plan](../../reference/plan.md): the `assets` of a plan, key by key.

## History

| Date | Change |
|---|---|
| 2026-12-13 | `LCL-S017` names `line`, `head` and `tail` too. |
| 2026-12-13 | The worked examples quote fixtures 60, 102 and 116 in XML, as the fixtures are now written, and check and build each fixture under its name of XML. |
| 2026-12-13 | "Show a service of a cloud by its icon", with fixture 116 and the drawings in color of `aws`, `azure`, `gcp` and `brands`; the limit of one color a drawing names them ([decision record 46](../../architecture/decisions/0046-the-icons-of-the-clouds-and-the-logos-in-color-keep-their-owners-colors.md)). |
| 2026-12-12 | "Show a product by its logo", with fixtures 108 and 109 and the 3,477 logos of `lonely-chart/logos` ([decision record 44](../../architecture/decisions/0044-the-logos-of-products-are-held-as-trademarks-outside-the-projects-licenses.md)). |
| 2026-12-12 | The studio gives the compiler the set a document imports, and `LCL-R063` says when it has not arrived ([decision record 42](../../architecture/decisions/0042-asset-sets-reach-the-browser-as-bundles-loaded-on-demand.md)). |
| 2026-12-12 | "Name a product with a badge", with fixtures 103 and 104 and the 3,537 badges of `lonely-chart/badges` ([decision record 41](../../architecture/decisions/0041-a-product-without-a-licensed-logo-is-named-by-a-badge.md)). |
| 2026-12-12 | "Draw a technology with an icon", with fixture 102 and the 1,430 icons of `lonely-chart/icons` ([decision record 40](../../architecture/decisions/0040-the-technology-icons-are-tablers-compiled-into-the-compiler.md)). |
| 2026-12-12 | "Show a product by its mark", with fixtures 100 and 101 ([decision record 38](../../architecture/decisions/0038-a-product-mark-is-drawn-as-its-owner-draws-it.md)). |
| 2026-12-12 | Written, with fixtures 60 to 63 ([the note](../../verification/2026-12-12-assets-on-a-canvas.md)). |
