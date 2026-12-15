---
title: "The refund journey, played in Chrome"
type: record
area: verification
date: 2026-12-14
---

# The refund journey, played in Chrome

**Date:** 2026-12-14.

**What was measured:**

*   Whether the golden presentation "A refund, from the sketch to the process",
    `examples/golden/refund-journey`, plays as
    [design 30](../architecture/designs/30-drawings-with-hooks.md) asks of it in decision 23,
    under Build step 6: the first scene names the parts of the Excalidraw sketch, its tags
    open a picture of the refund page, a Draw.io drawing of the services and a dive into the
    BPMN process, whose collapsed subprocess "Check the return" dives into its own diagram,
    and the last scene rises back to the sketch.
*   Whether a viewer can open the same hooks by hand on a phone.
*   Whether the three drawings of one story, in three tools, read as one model: the same
    names in the outline whichever drawing a part is in.

**What was run:**

*   [`make.py`](2026-12-14-the-refund-journey/make.py), which writes the sketch, the
    services drawing and the picture of the page, then `lonely-chart validate` and
    `lonely-chart fmt --check` on the document.
*   The test `golden.rs` of `crates/lcl` (the scenes, one view of each kind, the three
    hooks, the dives and rises in order, the callouts), the 5 tests of
    `packages/visual-runtime/test/refund-journey.test.ts`, the test of
    `packages/player/test/hooks-by-hand.test.ts` on the marks under a callout, and every test
    of the workspace, 1,362, on the branch `feature/refund-journey`.
*   `lonely-chart build --html` on the presentation, then
    [`capture.py`](2026-12-14-the-refund-journey/capture.py) in headless Chrome 158: every
    scene at its end, and three moments of a dive and a rise, at 1,600 by 900 pixels in the
    light theme, the same scenes in the dark theme with reduced motion, then at 375 by 740
    pixels with touch, tapping the marks. It reads the outline, the status line, the
    breadcrumb and the marks at each scene, and collects the errors of the page.
*   All on an Apple M3 Max with macOS 26.7 and Node 26.13.

**What was seen:**

| Scene | The outline of the scene | The breadcrumb and the marks |
|---|---|---|
| The journey, in one sketch | "Shows Customer, Customer fills in Refund page, Refund page.", then the services and the check | No breadcrumb; "Zoom into: Process", "Image: The refund page, as the customer fills it in", "Diagram: The services behind the page" |
| Two endings | The payment back and the money back, then the refusal | The same three marks |
| The page the customer sees | "Points at Refund page.", "Opens The refund page, as the customer fills it in." | The picture in its callout; only the page's own mark |
| Behind the page | "Points at Shop services.", "Opens The services behind the page." | The services drawn whole in a callout |
| Into the process | "Dives into Process.", "Shows The check of the return.", "Points at The check of the return." | "Journey › Process"; "Zoom into: Check the return" |
| Inside the check | "Dives into Check the return.", "Dives into Compare the photos." | "Journey › Process › Check the return › Compare the photos" |
| The payment back | "Rises to Check the return.", "Rises to Process.", then the payment written in the ledger | "Journey › Process" |
| Back to the sketch | "Rises to Journey.", "Shows the whole view.", "Points at The payment back, Money back." | No breadcrumb; the three marks of the sketch |

| What | Seen |
|---|---|
| The lengths of the scenes | 1.0, 1.0, 1.3, 1.3, 2.2, 2.2, 3.4 and 2.2 seconds, 14.6 in all |
| The dark theme with reduced motion | The same outlines; each callout fades in place, each dive and rise is a crossfade |
| A phone, 375 by 740 pixels, at the end of "Two endings" | The three marks, 44 by 44 pixels |
| A tap on the mark of the page | "Opened The refund page, as the customer fills it in."; the picture in a sheet over the lower half, the caption inside it |
| A second tap on it, then the zoom's mark and the return's mark | "Entered Check the return, inside Process. Escape returns."; the breadcrumb "Journey › Process › Check the return" |
| Errors of the page | None, in every run |

![The sketch at the end of the first scene: the customer, the refund page, the shop services and the diamond "Return checked?", each joined by an arrow, with a mark at the top-right corner of the page, the services and the check.](../assets/drawings/refund-journey-sketch.jpg)

![The refund page in its callout beside the sketch: "Return an item", the two answers of the form and the button "Ask for a refund", with the caption under it; the box of the refund page is outlined and joined to the callout by a leader line.](../assets/drawings/refund-journey-page.jpg)

![Two levels under the process: the diagram of "Compare the photos", with "Photos taken", "Match them to the order" and "Matched", under the breadcrumb "Journey › Process › Check the return › Compare the photos".](../assets/drawings/refund-journey-deepest.jpg)

The other pictures of the run:
[the services](../assets/drawings/refund-journey-services.jpg),
[the middle of the dive](../assets/drawings/refund-journey-diving.jpg),
[the process](../assets/drawings/refund-journey-process.jpg),
[the payment](../assets/drawings/refund-journey-payment.jpg),
[back to the sketch](../assets/drawings/refund-journey-back.jpg),
[the page in the dark theme](../assets/drawings/refund-journey-dark-page.jpg),
[the page on a phone](../assets/drawings/refund-journey-phone-page.jpg) and
[two levels down on a phone](../assets/drawings/refund-journey-phone-dived.jpg).

Three faults were found by the first runs, and corrected on the branch:

*   **The outline and the breadcrumb named a view differently.** The outline said "Dives
    into process." with the identifier of a view that writes no title, where the breadcrumb
    and the marks said "Process". The outline now names a view as the breadcrumb does.
*   **Marks over a callout.** With the picture of the page open, the marks of the services
    and of the check stood on the picture, over the words of the form: their corners are
    under the callout. A mark whose corner an open callout covers is now hidden, as its
    region is, until the callout closes.
*   **A caption wider than the sheet.** On a phone the caption of the picture, 28 units
    high whatever the panel, ran past both edges of the sheet. A caption now shrinks to
    fit the width of its panel; on a wide stage it keeps its size.

The first run on a phone also failed to tap the zoom's mark while the picture was open:
the mark was off the camera, which frames the page and its sheet, and so hidden. That is
the player's behavior, not a fault; the script now closes the sheet first, as a viewer
would.

**What it means:**

*   One story crosses three drawing tools and three levels of a process, and a viewer can
    follow it scene by scene or leave it at any pause and open the same hooks by hand.
*   The parts that the sketch and the process both show carry one name in the outline,
    because the document binds them to one entity.

**What was not measured:**

*   **The tools themselves.** No file of the presentation was saved by Excalidraw, Draw.io
    or a BPMN modeler: `make.py` writes the sketch and the services drawing in the form those
    tools save, and the process is the hand-written file of fixture 139. A file saved by
    each tool is still to be read in a note of its own.
*   **People.** Whether a support agent learns where a refund goes from this story is a
    question for the usability sessions, which are run by the owner.
*   **VoiceOver,** and **a real phone**: the phone was Chrome's emulation at 375 by 740
    pixels with a coarse pointer.

## Related pages

*   [The refund journey](../../examples/golden/refund-journey/README.md)
*   [Design 30](../architecture/designs/30-drawings-with-hooks.md), decision 23
*   [Hooks opened by hand](2026-12-14-hooks-by-hand.md)
*   [The drill-downs of a BPMN view](2026-12-14-bpmn-drill-downs.md)
