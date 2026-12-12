# Kubernetes internals, from a Deployment to a running container

The golden presentation of milestone 2 of
[the roadmap](../../../docs/project/roadmap.md#milestone-2-a-story-is-edited-on-the-canvas),
written in text before the studio exists. An engineer asks for three Pods, sees where that
desired state is kept, watches a control loop create the Pods and the scheduler bind each to
a node, drills down from the cluster into one node and into one Pod, then chooses what goes
wrong: a container that crashes, or a node that is lost. Both branches return to the same
checkpoint.

| Scene | What it shows | Length |
|---|---|---|
| `the-control-plane` | The control plane, framed as one group: API server, etcd, scheduler and controller manager | 0.5 s |
| `the-nodes` | The three nodes, and you | 1.0 s |
| `you-ask` | You apply a Deployment of three replicas; the API server keeps it in etcd | 2.8 s |
| `the-control-loop` | The Deployment morphs to the desired side of a control loop; the ReplicaSet controller creates three Pods | 5.2 s |
| `scheduling` | The Pods morph back to the cluster, waiting for a node, and the scheduler binds each to one | 5.3 s |
| `how-the-scheduler-chooses` | The Pod web-1 morphs into the scheduler's choice, drawn from `diagrams/scheduling.mmd`: filter, score, bind, and the Pod that stays Pending when no node is left | 5.4 s |
| `into-a-node` | The camera comes close to worker-2, which grows into the view of the node: kubelet, container runtime, kube-proxy | 4.3 s |
| `into-a-pod` | The Pod grows into its own view; its two containers start, then the Pod runs. Three choices | 3.2 s |
| `a-container-crashes` | A branch: the container terminates, waits, and runs again, and the Pod stays Running | 3.8 s |
| `a-node-is-lost` | A branch: worker-2 stops reporting, its Pod becomes Unknown and is evicted, and a fourth Pod runs on worker-3 | 6.5 s |
| `every-part-is-a-loop` | From the checkpoint at the end of `into-a-pod`, whichever branch was taken: the loop, with the three Pods running | 2.7 s |
| `the-whole-path` | A crossfade into the sequence diagram of `diagrams/apply.mmd`: from `kubectl apply` through the API server, etcd, the controllers, the scheduler and the kubelet to a running container | 3.8 s |

The parts of the cluster come in two scenes, the control plane and then the nodes, so that
no scene shows more than seven new things at once, as the didactic pass of the compiler
asks: shown together they were eight.

Two scenes draw a view from a Mermaid file beside the document, read by the compiler
([Draw a view from a Mermaid file](../../../docs/guide/language/draw-a-view-from-a-mermaid-file.md)):
its nodes and messages are bound to the entities and relations of the model, so web-1 morphs
from the cluster into the flowchart and back.

The drill-down is three morphs: an entity that two views show moves and grows from one to
the next, so `worker-2` becomes the view of the node, and the Pod `web-2` goes from a box in
the cluster to the whole view of the Pod. The branches are the choices of `into-a-pod`, each
with `next`, and the last scene starts with `from-checkpoint`, so a branch leaves no trace.

The Pods and containers are the components `pod` and `container` of the library
`lonely-chart/kubernetes`
([the library](../../../libraries/components/kubernetes/README.md)). Each appearance writes
the Pod's name as its `text`, and the player shows it before the state, as `web-2: Pending`.

## What it simplifies

The story names what it leaves out, so that it teaches nothing false:

*   **One controller for two.** The Deployment controller creates a ReplicaSet, and the
    ReplicaSet controller creates the Pods. The story shows only the second.
*   **The scheduler's choice** is drawn as filter, score and bind, with no plugin named and no
    preemption.
*   **The time a node takes to be lost** is "a grace period": the node controller marks the
    node not ready, and its Pods are evicted later. The defaults change between versions of
    Kubernetes, so the story gives no number.
*   **The kubelets of worker-1 and worker-3** start their Pods off screen, as the kubelet of
    worker-2 does on screen.

## State

The document compiles without a diagnostic and is in the canonical form. The test
`golden.rs` of `crates/lcl` checks its plan: the scenes in order, the morphs of the
drill-down that keep `web-2`, the three choices, the two branches that lead to the last
scene and its checkpoint, the two components of the library, and the states of the crashed
container; it prints the lengths above. A test of `packages/visual-runtime` checks that the
three waiting Pods read `web-1: Pending`, `web-2: Pending` and `web-3: Pending`. The player
plays it ([Play a story](../../../docs/guide/player/play-a-story.md)), and the showroom
shows it with the other golden presentations.

Milestone 2 asks for more than this document: the same story built on the canvas, and
compiled to the same plan, waits for the studio.

The document is under CC0 1.0, as [the examples](../../README.md#license) are.
