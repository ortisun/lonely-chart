---
title: "The owner asks for the icons of the clouds and takes the risk of their terms"
type: brief
area: project
date: 2026-12-13
summary: "The owner asks for the official icons of AWS, Azure and Google Cloud, logos in all their colors and a faster drawer, and takes the risk of their terms."
---

# The owner asks for the icons of the clouds and takes the risk of their terms

After the 3,477 logos entered, `lonely-chart/logos`
([decision record 44](../../architecture/decisions/0044-the-logos-of-products-are-held-as-trademarks-outside-the-projects-licenses.md)),
the answer to the owner listed what the plan of icons and logos still left out. This page
keeps that list, the owner's answers, and the plan that follows from them.

## What was left out

1.  **The 75 logos under restrictive terms**, kept in the set but listed apart, for the owner
    to decide whether they stay.
2.  **The official icons of AWS and Azure**, which [design 27](../../architecture/designs/27-technology-icons-and-brand-marks.md),
    Decision 5, kept out of the repository: their terms allow them in diagrams and grant no
    redistribution. AWS and Azure were named by a badge.
3.  **Logos in all their colors.** Simple Icons draws each logo in one color, so Python was
    blue alone. An official set drew one color, by design 27, Question 2.
4.  **A faster drawer.** Its first opening took about 400 ms since the logos entered.

## The instructions, as received

> Adicione tudo. Eu assumo o risco da licença

While the work began:

> Quero também os logos dos tipos de produtos da aws, gcp, azure

In English: add everything, I take the risk of the license. I also want the logos of the
kinds of products of AWS, GCP and Azure.

## The question asked back

**May the four packages be downloaded?** The question named each: the AWS Architecture Icons
of 2026-07-31, 14.0 MB, from `d1.awsstatic.com`; the Azure Public Service Icons V25, 1.0 MB,
whose page asks to agree to Microsoft's terms, which allow the icons in diagrams and
documentation only; the Google Cloud icons, 2.3 MB, the package Google still serves, of
October 2021; and the repository gilbarbara/logos, about 1,900 logos in color under CC0 1.0.
The owner answered: all four.

## The owner's answers

1.  **The 75 logos under restrictive terms stay.** The owner takes the risk of their terms.
2.  **The official icons of the three clouds enter the repository**, each service of AWS,
    Azure and Google Cloud by the icon its cloud publishes, in its colors. The owner takes
    the risk of the clouds' terms, which grant no redistribution.
3.  **Logos in all their colors enter**, from gilbarbara/logos.
4.  **The drawer becomes faster**, in a branch of its own.

The project's licenses do not change: the code stays under MIT and its own content under
CC0 1.0, and the new sets sit in their own folders outside both, as the logos do. Taking the
risk is the owner's choice; this page is not legal advice.

## The plan

1.  **The sets in color** (branch `feature/cloud-icons`,
    [decision record 46](../../architecture/decisions/0046-the-icons-of-the-clouds-and-the-logos-in-color-keep-their-owners-colors.md)).
    A manifest may say `colors="kept"`: its drawings keep the colors written in their files,
    and the compiler, the renderer, the drawer and the PDF export paint each path in its own.
    Four sets enter on it: `aws`, `azure`, `gcp` and `brands`, written by
    `tools/import_cloud.py`, with [their catalog](../../reference/cloud-catalog.md).
2.  **The drawer shows each set as it arrives** (a branch of its own, after the first), so
    that its first opening does not wait for the largest set.
