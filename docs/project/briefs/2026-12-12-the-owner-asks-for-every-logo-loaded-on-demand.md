---
title: "The owner asks for every logo, loaded on demand"
type: brief
area: project
date: 2026-12-12
summary: "The owner asks for every technology's logo, even under its owner's terms, keeps all 3,477 in the repository without changing the license, and asks that every asset set load on demand."
---

# The owner asks for every logo, loaded on demand

After the name badges entered, `lonely-chart/badges` with 3,537 products named by their name
and color, the owner asked for the logos themselves. This page keeps the requests, the
question asked back, the owner's answers, and the plan that follows from them.

## The instructions, as received

> Eu quero mesmo são os logos de cada tecnologia. Mesmo as com licenças.

Then, after the question below:

> Se preciso mudar a minha licença

Then:

> Faça esse carregamento lazy para tudo.

In English: what I really want are the logos of each technology, even those with licenses.
Do I need to change my license? Make that loading lazy for everything.

## The question asked back

**Where do the logos live?** The answer offered three ways: all 3,477 logos of Simple Icons
16.40.0 inside the repository, as a set of their own, marked as their owners' trademarks and
outside the project's license; only the 116 whose license
[decision record 9](../../architecture/decisions/0009-the-product-is-open-source-under-the-mit-license.md)
allows, which entered with the technology icons; or a command that imports the logos on the
author's computer, never kept in the repository. The answer also said that AWS, Azure,
OpenAI and Java stay out: Simple Icons removed their logos at their owners' request.

## The owner's answers

1.  **All inside the repository.** The 3,477 logos enter as a set of their own. Each file
    keeps the terms its owner gives, the set says that the logos are their owners'
    trademarks and are not under the project's license, and a logo whose terms forbid
    commercial use or changes is marked.
2.  **The license of the project does not change.** The answer given: the code stays under
    MIT and the project's own content under CC0 1.0. The logos sit in their own folder,
    excluded from both, each with its terms recorded; a logo file under GPL or CC BY-SA
    placed beside the code is an aggregate and does not change the code's license. What
    changes is the rule of decision record 9 that keeps such files out, so a new decision
    record makes the exception for this one folder. What remains is the risk of a takedown
    of a trademark, which the project already carries for the badges. This answer is not
    legal advice.
3.  **Every set loads on demand.** The compiler in the browser carried every drawing of
    every set, and 3,477 logos would have added about 1.7 MB in brotli to every page that
    runs it. The owner asked that every set, not only the logos, load when it is needed.

## The plan

1.  **The sets load on demand** (branch `feature/lazy-asset-sets`,
    [decision record 42](../../architecture/decisions/0042-asset-sets-reach-the-browser-as-bundles-loaded-on-demand.md)).
    The WebAssembly module knows each set by its name and version and holds none of its
    drawings. The studio fetches a set's bundle from `lonely-chart serve` when a document
    imports it or the drawer opens; an editable offline file carries the bundles of the sets
    its document imports. The command line keeps every set compiled in.
2.  **The logos enter** (branch `feature/brand-logos`), on that mechanism: the 3,477 logos of
    Simple Icons 16.40.0 as their own set, with the terms of each, the decision record of
    the exception to record 9, and a catalog of the logos.
