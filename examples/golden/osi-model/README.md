# The OSI model, and what TCP/IP implements

The first golden presentation, the story of milestone 1 of
[the roadmap](../../../docs/project/roadmap.md#milestone-1-a-story-plays-from-text). A
student sees the seven layers of the OSI model, follows a message down the sender's stack
as each layer adds its header, across the cable as bits, and up the receiver's stack as
each header is removed, then sees which OSI layers each TCP/IP layer covers.

| Scene | What it shows | Length |
|---|---|---|
| `seven-layers` | The seven layers, revealed from the top | 4.3 s |
| `two-hosts` | The stack morphs to the sender's side and is framed as one group, then the receiver's stack, framed, and the cable appear | 2.7 s |
| `down-the-sender` | The packet gains a TCP, IP and Ethernet header, then becomes bits | 4.4 s |
| `across-the-cable` | The camera comes close to the bits and pans with them to the receiver, then shows the whole view | 3.5 s |
| `up-the-receiver` | Each layer removes the header its peer added | 2.7 s |
| `what-tcp-ip-implements` | The layers morph into a column beside the four TCP/IP layers, joined by what each covers | 5.2 s |

It uses one model for its three views: the same seven entities appear in each, so the
player can show a layer moving from one view to the next. In the view of the two hosts,
each stack is a group with a frame, `sender-stack` and `receiver-stack`, so a scene reveals
a stack as one thing. The packet is the component
`packet` of the library `lonely-chart/networking`, imported as `networking`, with five
states from `data` to `bits`
([the library](../../../libraries/components/networking/README.md)).

## State

The document compiles without a diagnostic, and the test `golden.rs` of `crates/lcl` checks
its plan: the scenes in order, the two morphs of the seven layers, the packet of the
library and the eight changes of its state, and prints the lengths above. `lonely-chart build
examples` writes its plan, `document.plan.json`, and `build --html` its offline file. The
player plays it ([Play a story](../../../docs/guide/player/play-a-story.md)).

One choice waits for a part that is not built:

*   **The receiver's stack has appearances of its own**, without the layer entities. A morph
    matches appearances by entity, and two appearances of one entity in a view would leave
    the player to choose which one a layer moves to.

The document is under CC0 1.0, as [the examples](../../README.md#license) are.
