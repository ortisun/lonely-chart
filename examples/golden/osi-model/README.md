# The OSI model, and what TCP/IP implements

The first golden presentation, the story of milestone 1 of
[the roadmap](../../../docs/project/roadmap.md#milestone-1-a-story-plays-from-text). A
student sees the seven layers of the OSI model, follows a message down the sender's stack
as each layer adds its header, across the cable as bits, and up the receiver's stack as
each header is removed, then sees which OSI layers each TCP/IP layer covers.

| Scene | What it shows | Length |
|---|---|---|
| `seven-layers` | The seven layers, revealed from the top | 4.3 s |
| `two-hosts` | The stack morphs to the sender's side, and the receiver and the cable appear | 2.7 s |
| `down-the-sender` | The packet gains a TCP, IP and Ethernet header, then becomes bits | 4.4 s |
| `across-the-cable` | The bits travel to the receiver | 2.3 s |
| `up-the-receiver` | Each layer removes the header its peer added | 2.7 s |
| `what-tcp-ip-implements` | The layers morph into a column beside the four TCP/IP layers, joined by what each covers | 5.2 s |

It uses one model for its three views: the same seven entities appear in each, so the
player can show a layer moving from one view to the next. The packet is a component with
five states, from `data` to `bits`.

## State

The document compiles without a diagnostic, and the test `golden.rs` of `crates/lcl` checks
its plan: the scenes in order, the two morphs of the seven layers, the eight changes of the
packet's state, and the lengths above. `lonely-chart build examples` writes its plan,
`document.plan.json`, 32,916 bytes of JSON. No player plays it yet.

Two choices wait for parts that are not built:

*   **The packet is declared in the document**, because imports are not resolved yet. It
    moves to the library `networking` of `libraries/components/` when they are.
*   **The receiver's stack has appearances of its own**, without the layer entities. A morph
    matches appearances by entity, and two appearances of one entity in a view would leave
    the player to choose which one a layer moves to.

The document is under CC0 1.0, as [the examples](../../README.md#license) are.
