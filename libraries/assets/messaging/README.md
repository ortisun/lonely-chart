# lonely-chart/messaging

Drawings for stories about messaging: the concepts a story names first, and the marks of the
products that implement them. A document imports the set as `- {assets:
lonely-chart/messaging, version: 0.1.0}` and places a drawing as `asset: messaging.topic`
([design 27](../../../docs/architecture/designs/27-technology-icons-and-brand-marks.md)).

## The concepts

Drawn for the project in the theme's color, with a stroke of 2, and dedicated to the public
domain under CC0 1.0.

| Asset | What it shows |
|---|---|
| `queue` | Messages wait in order, and each is taken once |
| `topic` | A named stream of records, split into partitions |
| `partition` | One ordered, append-only log, with an offset that a reader keeps |
| `event` | Something that happened at one moment |
| `stream` | Records that keep arriving, without an end |
| `producer` | An application that sends messages |
| `consumer` | An application that receives messages |

## The marks

A mark is drawn as its owner draws it: filled in the owner's color, never in the theme's,
and on a plate when that color would not stand out from the canvas
([decision record 38](../../../docs/architecture/decisions/0038-a-product-mark-is-drawn-as-its-owner-draws-it.md)).
Each mark remains a trademark of its owner. A story that shows one refers to the product; it
does not say the owner made or endorses the story.

| Asset | Owner | Color | License of the drawing | Owner's rules |
|---|---|---|---|---|
| `kafka` | The Apache Software Foundation | `#231F20` | Apache-2.0 | [ASF trademark policy](https://www.apache.org/foundation/marks) |

`kafka` is the whole official logo, the symbol and the word "kafka", as the ASF publishes it
in [kafka.pdf](https://apache.org/logos/res/kafka/kafka.pdf): its six paths written as SVG
with nothing changed, and its page of 90 by 45 points kept as the drawing's frame. The ASF
licenses its logos under the Apache License 2.0, and asks that a logo shown to refer to its
project be "the unmodified ASF product logo", so the set holds no symbol cut from the word
and the player never recolors it. Apache Kafka, Kafka and the Kafka logo are trademarks of
The Apache Software Foundation. The text of the license is in [`LICENSE`](LICENSE), as
[apache.org/licenses/LICENSE-2.0](https://www.apache.org/licenses/LICENSE-2.0) serves it, and a
page the product builds carries it with its notices; a story that shows the logo is not
endorsed by the ASF.

Marks left out on 2026-12-12, each read at its owner's page
([the note](../../../docs/verification/2026-12-12-the-sources-of-technology-marks.md)):

| Product | Why it is left out | How a story shows it |
|---|---|---|
| Apache Pulsar | Its official logo is in two colors, a blue symbol and a gray name, and an official set draws a drawing in one color ([design 27](../../../docs/architecture/designs/27-technology-icons-and-brand-marks.md), question 2); the ASF offers no symbol alone | `{asset: messaging.stream, text: Apache Pulsar}` |
| RabbitMQ | Broadcom reserves the logo "solely for use by Broadcom in its unaltered form"; nominative use covers the name only | `{asset: messaging.queue, text: RabbitMQ}` |
| NATS | The owner of the mark was not read yet | `{asset: messaging.stream, text: NATS}` |
| Amazon SQS, Amazon SNS, Azure Service Bus | Simple Icons removed the marks of Amazon and Microsoft for want of permission | `{asset: messaging.queue, text: Amazon SQS}` |

## Versions

| Version | What changed |
|---|---|
| 0.1.0 | Seven concepts drawn for the project, and the official logo of Apache Kafka. |
