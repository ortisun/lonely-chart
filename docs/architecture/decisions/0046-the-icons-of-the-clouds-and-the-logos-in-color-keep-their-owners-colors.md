---
title: "0046: The icons of the clouds and the logos in color keep their owners' colors"
type: decision
area: architecture
number: 46
status: accepted
date: 2026-12-13
---

# 0046: The icons of the clouds and the logos in color keep their owners' colors

Status: accepted on 2026-12-13. The owner chose it: "Adicione tudo. Eu assumo o risco da
licença", add everything, I take the risk of the license, and "Quero também os logos dos
tipos de produtos da aws, gcp, azure", I also want the logos of the kinds of products of AWS,
GCP and Azure ([the brief](../../project/briefs/2026-12-13-the-owner-asks-for-the-icons-of-the-clouds-and-takes-the-risk.md)).
An agent wrote the record. It reverses Decision 5 of
[design 27](../designs/27-technology-icons-and-brand-marks.md), which kept the official icons
of the clouds out of the repository, answers its Question 2, whether an official set holds a
drawing in several colors, and extends the exception of
[decision record 44](0044-the-logos-of-products-are-held-as-trademarks-outside-the-projects-licenses.md)
to four more folders. It keeps the 75 logos of record 44 under restrictive terms, which the
owner was left to decide.

**Context.** A story about a system on a cloud draws its services, and the people who read it
know them by the icons their cloud publishes: the orange of AWS Lambda, the blue of Azure,
the four colors of BigQuery. The project held none. AWS publishes its Architecture Icons "to
create architecture diagrams" and grants no other license; Microsoft permits its icons in
architecture diagrams, training materials and documentation and reserves all other rights;
Google states no terms on the page of its icons. Every set drew in one color, the theme's or
its owner's, so a logo whose meaning is its colors, as Python's, could not be drawn. The
files the clouds publish use style sheets, gradients, transforms, clipping and masks, which
the compiler's reader of a drawing refuses.

**Problem.** Whether the repository holds the clouds' icons and logos in color, under terms
that grant no redistribution, and how the product draws a drawing of several colors.

**Decision.**

*   **A set may keep its colors.** A manifest that says `colors="kept"` holds drawings whose
    files write their colors, `#` and six hexadecimal digits on each shape, with its
    opacities and its rule of filling. The compiler reads them into the plan, each path with
    its `fill`, `stroke`, `fill_opacity`, `stroke_opacity`, `stroke_width` and `even_odd`,
    and the renderer, the drawer and the PDF export paint each path in its own. A shape may
    carry a `transform="matrix(a b c d e f)"`, applied to its path as it is read. Only a set
    of trademarks, whose entries are `<logo>`, keeps its colors: `make assets` and the
    compiler refuse `colors` anywhere else, and every other drawing still takes its color
    from the theme.
*   **Four sets enter, as trademarks outside the project's licenses**, as the logos of record
    44 do, each with a `LICENSE` that says what its source says: `lonely-chart/aws`, 763
    icons of the AWS Architecture Icons of 2026-07-31 (the services at 64, the categories,
    the groups and the resources in their light version); `lonely-chart/azure`, 644 icons of
    the Azure Public Service Icons V25; `lonely-chart/gcp`, 216 icons of the Google Cloud
    icons of 2021-10-15; and `lonely-chart/brands`, 2,085 logos in color of gilbarbara/logos,
    whose files are under CC0 1.0. The owner took the risk of the clouds' terms.
*   **The import brings each file to the shapes the compiler reads.** `tools/import_cloud.py`
    and `tools/svg_colors.py` resolve the style sheets, the classes and the groups onto each
    shape, compose the transforms into one matrix, draw a gradient in the mean color of its
    stops, and leave out clipping, masks and filters, which cut or blur and never add a
    shape. A file that holds text or an image, or that is larger than 100 KiB once its shapes
    are written out, is left out and named in the set's README: 12 of gilbarbara/logos.
*   **A drawing in color stands on a plate only where every color would vanish.** A logo in
    one color takes a plate where its color has less than 3:1 against the canvas (record 38).
    An icon of a cloud carries its own contrasts inside and is drawn by its owner for a white
    page, so the same rule would plate the orange of AWS on the light canvas, at 2.8:1. Its
    plate is set only where none of its colors has 1.5:1 against the canvas: a black logo on
    the dark canvas.
*   **The 75 logos of record 44 under restrictive terms stay**, at the owner's word.

**Alternatives.**

*   **Keep the clouds out, as design 27 decided.** Refused by the owner, who asked for them
    and took the risk.
*   **A command that imports the clouds' icons on the author's computer.** Design 27 refused
    it as the product redistributing them on the owners' behalf; a set of the author's own
    stays possible for an author who wants another release.
*   **Draw gradients, masks and filters.** It would draw Azure's icons as Azure does, at the
    cost of a paint of several kinds in the plan, in the renderer and in the PDF export, and
    of a reader of masks. Left for a story that needs it; the mean color keeps each icon
    recognizable.
*   **The 3:1 rule of a logo for a drawing in color.** Refused: it plates the icons of AWS on
    the light canvas, a dark square behind an orange one, which no cloud draws.

**Consequences.**

*   A document imports `lonely-chart/aws`, `azure`, `gcp` or `brands` and draws
    `asset: aws.aws-lambda`, `azure.event-hubs`, `gcp.bigquery` or `brands.python`
    ([the catalog](../../reference/cloud-catalog.md), [the guide](../../guide/language/place-an-asset.md#show-a-service-of-a-cloud-by-its-icon)).
    A drawing in color takes no `color` and no `stroke-width` (`LCL-R061`), as a logo.
*   The plan's `AssetPath` gains six optional keys, absent from every drawing in one color,
    so every plan written before reads the same.
*   The repository and the command line carry 3,708 more drawings that are not under the
    project's licenses. The command line's binary grows from 17.6 MB to 30.0 MB; the
    WebAssembly module does not grow, and a page fetches a set's bundle when a document
    imports it or the drawer opens: 0.69 MB in gzip for AWS, 0.38 MB for Azure, 0.08 MB for
    Google Cloud and 3.1 MB for `brands`
    ([the note](../../verification/2026-12-13-the-icons-of-the-clouds.md)).
*   The drawer of a document that imports none of the large sets waits for all of them the
    first time it opens, about 865 ms, against about 400 ms before. The next branch shows
    each set as it arrives.
*   An owner may ask for its icons to be removed. The import is run again without them, a
    breaking change of the set, which a story answers with the badge of the same product.
*   The icons of Google Cloud are those of the package Google still serves, of 2021; a newer
    release is one run of the import.
