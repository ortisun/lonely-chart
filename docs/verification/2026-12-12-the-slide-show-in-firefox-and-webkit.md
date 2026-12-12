---
title: "The slide show in Firefox 162 and WebKit 27.2: F5 gives real full screen in both, the canvas is letterboxed, every key of the map answers, the toolbar hides after 3 seconds, and a frame without full screen falls back to the window"
type: record
area: verification
date: 2026-12-12
---

# The slide show in Firefox 162 and WebKit 27.2: F5 gives real full screen in both, the canvas is letterboxed, every key of the map answers, the toolbar hides after 3 seconds, and a frame without full screen falls back to the window

**Date:** 2026-12-12.

**What was run:** the script [`show.mjs`](2026-12-12-the-slide-show-in-firefox-and-webkit/show.mjs)
beside this note, with Playwright 1.66.0 installed in a folder outside the repository, once in
each browser, on `develop` at commit `30ca6e3`. It presses the keys through Playwright's
keyboard, so the browser sees trusted key events and grants full screen as it does to a
person, and reads the page after each key: `lonelyChart.presentation`,
`document.fullscreenElement`, the box of the canvas, the live region, the opacity of the
toolbar and the color of the curtain. It makes 62 checks; 61 are judged and one is recorded
only.

**On what:** the offline file of `examples/golden/osi-model`, written by `pnpm offline` and
`lonely-chart build --html`, whose camera is 1,920 by 1,080 units. Firefox 162.0 (Playwright's
build, revision 1586) and WebKit 27.2 (Playwright's build, revision 2405), both headless, and
Google Chrome 158.0.8127.108 headless as the control, each in a page of 1,280 by 800 pixels,
on the owner's laptop, an Apple M3 Max with macOS 26.7.3.

**The result: in Firefox and in WebKit, as in Chrome, F5 made the root of the player the
element in full screen (`presentation.screen` is `"fullscreen"`), every key of the map
answered as the guide says, the toolbar showed on a move of the pointer and hid 3 seconds
after it, Next after the last scene showed the end of the show, and Escape ended the show and
full screen together; 62 of 62 checks passed in each browser. A frame with
`allow="fullscreen 'none'"` fell back to the whole window in all three, with the sentence of
the fallback. Firefox gives its full screen the size of its own headless screen, 1,366 by 768
pixels, so the canvas there is 1,365 by 768 with half a pixel of black at each side instead
of bands above and below; the canvas is still the largest 16 by 9 box the screen holds. No
bug was found, and no code changed.**

**What it does not cover:** Safari itself. Safari 26.6.2 is on the laptop, but `safaridriver`
could not start it from the session ("The session timed out while connecting to a Safari
instance"), so WebKit was Playwright's build of the engine, not the application with its
own handling of full screen and of keys. Windows with a screen: all three browsers ran
headless, so the animation of the system into full screen, a second screen and the menu bar
of macOS were not seen. A person's Escape: the keys came from Playwright, and whether the
browser itself leaves full screen on Escape before the page sees the key differs by browser
(below). A real pager, an iPhone and a screen reader were not tried.

## The figures

| What | Chrome 158 (control) | Firefox 162 | WebKit 27.2 |
|---|---|---|---|
| Checks passed | 62 of 62 | 62 of 62 | 62 of 62 |
| `presentation.screen` after F5 | `"fullscreen"` | `"fullscreen"` | `"fullscreen"` |
| `document.fullscreenElement` | `#app` | `#app` | `#app` |
| Window in full screen | 1,280 by 800 | 1,366 by 768 | 1,280 by 800 |
| Canvas in full screen | 1,280 by 720 | 1,365 by 768 | 1,280 by 720 |
| Black around the canvas | 40 pixels above and below | 0.5 pixel at each side | 40 pixels above and below |
| Color of the stage, the black screen | `rgb(0, 0, 0)` | `rgb(0, 0, 0)` | `rgb(0, 0, 0)` |
| Color of the white screen | `rgb(255, 255, 255)` | `rgb(255, 255, 255)` | `rgb(255, 255, 255)` |
| Toolbar opacity 400 ms after F5, 3.9 s after F5 | 1, 0 | 1, 0 | 1, 0 |
| Toolbar after a move, 3.3 s later | 1, 0 | 1, 0 | 1, 0 |
| Cursor while the toolbar is hidden | `none` | `none` | `none` |
| Live region after Right, Right | "Scene 2 of 6: Two hosts." | the same | the same |
| Live region after 9, Enter | "There is no scene 9: this story has 6 scenes." | the same | the same |
| Escape with the shortcuts open, in full screen (recorded) | The overlay closes; the show stays in full screen | The show and full screen end | The show and full screen end |
| In a frame with `allow="fullscreen 'none'"` | `"window"`, canvas 1,280 by 720 | `"window"`, 1,280 by 720 | `"window"`, 1,280 by 720 |
| Errors on the page | 0 | 0 | 0 |

Each key of the map was checked in each browser:

| Keys | What was checked |
|---|---|
| F5 | Starts the show in full screen; pressed during the show, it does nothing and the page is not reloaded |
| Right, Down, Page Down, Space, Enter, N, `n` | From the first scene playing, the first press completes it and the second plays scene 2 |
| Left, Up, Page Up, Backspace, P, `p` | From the last scene, scene 5 |
| Home, End | Scene 1, scene 6 |
| 3, Enter | The box "Go to scene 3: press Enter", then scene 3 and "Scene 3 of 6: Down the sender." |
| B, `b`, `.`, W, `w`, `,` | The black or the white curtain; Right then lifts it and the scene stays 3. B twice lifts it too |
| A, Ctrl+H, Ctrl+A | The pointer shown, then hidden with the cursor `none`, then shown |
| F1, `?`, Tab | The overlay opens with the focus on **Close**, Tab keeps it there, Right moves nothing, F1 or `?` closes it |
| Next after the last scene, Previous, Next, Next | The end of the show with its sentence, back to scene 6, the end, then the page with its header |
| Escape | Ends the show and full screen; the header shows again (`display: flex`) |
| A click on the stage | Next |
| `document.exitFullscreen()` | The show ends, as when the browser leaves full screen |

The one difference is Escape with the overlay of the shortcuts open in full screen. Firefox
and WebKit left full screen on Playwright's Escape, which ended the show, as the guide says
of Escape in full screen. Chrome gave the Escape of Playwright's keyboard to the page, which
closed the overlay as it does in the window; a second Escape ended the show. Chrome handles a
person's Escape in full screen itself, so this is how the test sends the key, not what a
presenter sees.

## How it was done

1.  Build the offline file in a copy of the golden folder outside the repository:

    ```bash
    pnpm offline
    cp -r examples/golden/osi-model "$SCRATCH/show/"
    cargo run -q -p lonely-chart -- build --html "$SCRATCH/show/osi-model"
    ```

2.  Install Playwright and its browsers in a folder outside the repository:

    ```bash
    cd "$SCRATCH/pw" && npm install playwright
    PLAYWRIGHT_BROWSERS_PATH=$PWD/browsers npx playwright install firefox webkit
    ```

3.  Run the script once a browser, with `show.mjs` copied into that folder:

    ```bash
    for browser in chromium firefox webkit; do
      PLAYWRIGHT_BROWSERS_PATH=$PWD/browsers node show.mjs "$browser" "$SCRATCH/show/osi-model/document.html" "$SCRATCH/show/shots"
    done
    ```

    Each run writes `<browser>.json` with every check and what the page answered, and a
    picture of seven states: the start, the toolbar, the black and white screens, the
    shortcuts, the end of the show, and the fallback in a frame in the dark theme.

The letterbox check takes the largest 16 by 9 box the window holds and asks the canvas to be
that box, within a pixel, centered both ways. The fallback is made by a page of one frame
with `allow="fullscreen 'none'"`, which sets `document.fullscreenEnabled` to false inside it.

## What follows

[Present a story](../guide/player/present-a-story.md#what-was-measured),
[the player](../reference/player.md#the-slide-show),
[Share a story as one file](../guide/player/share-a-story-as-one-file.md#limits) and
[the roadmap](../project/roadmap.md) now name Firefox and WebKit beside Chrome. The showroom
did not change, since no behavior did. Safari itself, with a screen and a person's keys, is
still to be tried.
