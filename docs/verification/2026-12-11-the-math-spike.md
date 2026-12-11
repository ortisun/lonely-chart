---
title: "The math spike: a derivation step moves its matched terms from a tree to MathJax 4.1.3 output, exactly, with no network"
type: record
area: verification
date: 2026-12-11
---

# The math spike: a derivation step moves its matched terms from a tree to MathJax 4.1.3 output, exactly, with no network

**Date:** 2026-12-11.

**What was run:** a throwaway page in the scratchpad that loads MathJax 4.1.3 and its font
package `@mathjax/mathjax-newcm-font` from npm (both Apache-2.0, installed with
`--ignore-scripts`), served on `127.0.0.1` and run in Chrome, under a Content Security Policy
that allows only the page's own origin. Its code was thrown away, as a spike's is, on the
branch `feature/math-spike` cut from `develop` at `fd496e5`.

**On what:** one derivation step written as a tree, the derivative of x² + 3x with respect
to x giving 2x + 3, whose terms carry the identifiers `x2` and `3x` on both sides.

**The result: yes. The tree gives each term to MathJax as `\cssId{<side>-<term>}{…}`, and
MathJax puts that identifier on the term's own `<g>` in its SVG, so every term is found by
the name the tree gave it, not by the shape of MathJax's output. Moving and scaling each
term on the left to the box of its match on the right lands it exactly: 0 pixels off in
place and in size for both terms at the end of the step. The same time gives the same frame
on every call. The page loaded nothing from outside its own origin, and the policy blocked
nothing.**

**What it does not cover:** a step that splits or joins terms (one term becoming two), the
MathML input, assistive output (turned off here), the time a render takes, and Firefox and
Safari.

## How the step is drawn

```mermaid
flowchart LR
    tree["the step as a tree:<br/>terms x2 and 3x on both sides"] --> tex["TeX with<br/>\cssId{before-x2}{x^2} …"]
    tex --> mj["MathJax 4.1.3,<br/>SVG output"]
    mj --> find["each term found<br/>by its id"]
    find --> frame["frame(t): move and scale<br/>each term to its match,<br/>fade what has none"]
```

The diagram shows the path from the tree to a frame. The identifiers flow from the tree,
through TeX, into the SVG, so nothing depends on how MathJax nests its groups.

| t | What the frame shows |
|---|---|
| 0 | d/dx (x² + 3x) |
| 0.5 | The derivative and the parentheses faded to half, x² and 3x halfway to their places on the right |
| 0.85 | The operator almost gone, the terms nearly in place, scaled toward the boxes of 2x and 3 |
| 1 | 2x + 3 |

## Three things an implementation must do

1.  **Keep MathJax's own offset of a term.** MathJax places a term inside its row with a
    `transform` attribute. The first version of the spike replaced it and the second term
    landed 102.5 pixels off; composing the move after the offset lands it exactly.
2.  **Convert screen pixels to the SVG's units.** MathJax draws in thousandths of an em with
    the y axis flipped, so a move measured on screen is divided by the term's screen matrix.
    Without it, a term moved about 8 pixels instead of 199.
3.  **Let the terms leave the SVG of the left side,** with `overflow: visible`, or they
    disappear while they cross.

And a matched term whose text changes (x² becoming 2x, 3x becoming 3) is squeezed by the
scale: at t = 0.85, `3x` is 45 percent of its width. A crossfade of the old and the new text
inside the moving box would read better than a scale alone, which is for the design of the
math runtime in milestone 5 to decide.

## The weight

`tex-svg.js` is 1,849,625 bytes, 614,946 with gzip; the font package is 50 megabytes on disk,
of which a page loads only the parts it uses. Like Mermaid
([the Mermaid spike](2026-12-11-the-mermaid-spike.md)), rendering when a story is built and
keeping the SVG with its term identifiers would keep MathJax out of the player.
