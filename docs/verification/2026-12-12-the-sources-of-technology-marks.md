---
title: "The sources of technology marks and icons, read at their sources"
type: record
area: verification
date: 2026-12-12
---

# The sources of technology marks and icons, read at their sources

**Date:** 2026-12-12.

**What was run:** the terms of eleven sources of icons and logos were read on their own
pages by an agent, for [design 27](../architecture/designs/27-technology-icons-and-brand-marks.md).
The figures of Simple Icons were then counted from its npm package by the script beside this
note, `count_simple_icons.py`, which shares no code with lonely-chart:

```bash
curl -sSL -o si.tgz https://registry.npmjs.org/simple-icons/-/simple-icons-16.40.0.tgz
tar xzf si.tgz
python3 -I count_simple_icons.py package/data/simple-icons.json
```

**On what:** Simple Icons 16.40.0 (published on npm on 2026-12-06; the archive's SHA-256 is
`c7293ec016844f821821714be22baf8e081a70f90fb39dab03913dd7850ee2b6`), and the pages listed
under "The sources" as they read on 2026-12-12.

**The result: only Simple Icons, for marks, and Lucide, Tabler and Phosphor, for concepts,
can enter the repository, and Simple Icons only mark by mark. Of its 3,477 marks, 226 give a
license of their own: 75 under terms the policy refuses and 36 that need a reading. The marks
of AWS, Azure, OpenAI and Java were removed from it for want of their owners' permission,
and the official icons of AWS and Azure may be neither redistributed nor recolored.**

**What it does not cover:** this is a reading of public terms by an agent, not legal advice.
The terms of each mark are read again on the day it enters a set. The figures of Devicon,
svglogos, Lucide, Tabler, Phosphor and Excalidraw's catalog were read from their
repositories and from Iconify's `collections.json`, not counted by a script.

## The figures

What the script printed for Simple Icons 16.40.0:

| Figure | Count |
|---|---|
| Marks | 3,477 |
| Marks with a link to their owner's guidelines | 847 |
| Marks with a license of their own | 226 |
| Of those, under terms the policy refuses: CC BY-SA (44), GPL and AGPL (18), non-commercial or no-derivatives (13) | 75 |
| Of those, to be read before entering: custom terms (23), MPL-2.0 (7), CC BY 2.5 and 3.0 (5), Unlicense (1) | 36 |
| Of those, allowed by the policy: Apache-2.0 (49), MIT (30), CC BY 4.0 (19), CC0 (12), BSD-3-Clause (5) | 115 |

The marks the owner's request names, in that release:

| Mark | In Simple Icons 16.40.0 | Brand color | License of its own | Guidelines |
|---|---|---|---|---|
| Apache Kafka | Yes | `#231F20` | Apache-2.0 | Yes |
| Apache Pulsar | Yes | `#188FFF` | Apache-2.0 | Yes |
| RabbitMQ | Yes | `#FF6600` | None | Yes |
| NATS.io | Yes | `#27AAE1` | None | No |
| Redis | Yes | `#FF4438` | None | Yes |
| PostgreSQL | Yes | `#4169E1` | None | Yes |
| Google Cloud | Yes | `#4285F4` | None | No |
| Amazon Web Services | No: removed in 15.0.0 (2025-06-01) with about 30 Amazon and AWS marks | | | |
| Microsoft Azure | No: removed in 13.0.0 (2024-06-30) with every Microsoft mark | | | |
| OpenAI | No: removed in 16.0.0 (2025-11-30) | | | |
| Anthropic | Yes | `#191919` | None | No |
| Claude | Yes | `#D97757` | None | No |
| Hugging Face | Yes | `#FFD21E` | None | Yes |
| Figma | Yes | `#F24E1E` | None | Yes |
| Storybook | Yes | `#FF4785` | MIT | No |
| Python | Yes | `#3776AB` | None | Yes |
| Go | Yes | `#00ADD8` | None | Yes |
| TypeScript | Yes | `#3178C6` | None | Yes |
| Rust | Yes | `#000000` | CC BY-SA 4.0, where the Rust Foundation says CC BY 4.0 | Yes |
| Java | No: removed in 7.0.0 (2022) after a letter from Oracle's attorney | | | |
| Kubernetes | Yes | `#326CE5` | None | No |
| Docker | Yes | `#6172FF` | None | Yes |

## The sources

| Source | Page read | What its terms say |
|---|---|---|
| Simple Icons | `LICENSE.md` and `DISCLAIMER.md` of the package; the releases of `simple-icons/simple-icons` on GitHub | CC0 1.0 for the collection, which "doesn't mean to imply that all icons within the project are also CC0"; users "seek the correct permissions" from brands; removals are made on request, mostly in the major releases |
| Devicon | `LICENSE` of `devicons/devicon` | MIT for the whole repository, logos of other owners included; 657 technologies |
| svglogos (`gilbarbara/logos`) | `LICENSE.txt` and README | CC0; logos "are the property of their respective owners"; 1,529 colored logos |
| AWS Architecture Icons | aws.amazon.com/architecture/icons and aws.amazon.com/trademark-guidelines | Customers and partners may use them "to create architecture diagrams"; no license file; the guidelines forbid altering a logo "in any manner, including color" |
| Google Cloud icons | cloud.google.com/icons | Icons "for your diagrams, technical documentation, and more"; no license or terms on the page |
| Azure architecture icons | learn.microsoft.com/azure/architecture/icons | Use in "architectural diagrams, training materials, or documentation" only; "Microsoft reserves all other rights"; no cropping, flipping, rotating or distorting |
| Lucide | `LICENSE` of `lucide-icons/lucide` | ISC, with the icons from Feather under MIT; 2,181 icons |
| Tabler Icons | its repository | MIT; 6,934 icons |
| Phosphor | its repository | MIT; 9,072 icons in six weights |
| Iconify | iconify.design/docs/api and the IconifyJSON format | An aggregator of 289 sets, each with its own SPDX license in `collections.json`; a public API with a rate limit, and a self-hosted one |
| Excalidraw libraries | `excalidraw/excalidraw-libraries` and Excalidraw's publish dialog | 232 libraries; a submitter agrees that the library "will be published under the MIT License"; libraries of AWS, Google Cloud and Azure icons are among them, labeled MIT |
| Rust Foundation | rustfoundation.org/policies/logo-policy-and-media-guide | The logos are under Creative Commons Attribution (CC BY 4.0), with changes indicated |

## How it was done

The agent read each page and each license file with a web fetch, and downloaded the
Simple Icons package from the npm registry. The script beside this note reads the package's
`data/simple-icons.json` and applies the policy of
[decision record 9](../architecture/decisions/0009-the-product-is-open-source-under-the-mit-license.md)
to the license each mark gives. The agent's first count gave 849 marks with guidelines and
did not count the 36 licenses that need a reading; the script's figures are the ones above.

## What follows

[Design 27](../architecture/designs/27-technology-icons-and-brand-marks.md) takes marks from
Simple Icons one by one under each mark's own license (its Decision 2), draws no mark Simple
Icons removed (Decision 3), keeps the official cloud icons out of the repository and names
AWS and Azure in text (Decision 5), and lets an author keep such icons, in their colors, in
a set of their own (Decision 18).
