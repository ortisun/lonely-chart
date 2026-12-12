---
title: "The libraries"
type: reference
area: reference
date: 2026-12-11
summary: "Every official library of components that a document can import: its name, its version, how to import it, and each component with its states, their texts and the transitions between them."
---

# The libraries

This page lists every official library of components that a document can import, with the
import to write and each component with its states. The list is complete: a test of
`crates/lcl` compares this page with the libraries the compiler holds, their versions,
components and states. How to import a library is in
[Use a component from a library](../guide/language/use-a-library.md), and why the libraries
are compiled into the compiler is in
[decision record 12](../architecture/decisions/0012-an-import-resolves-to-an-official-library-compiled-into-the-compiler.md).

## How to read an entry

The libraries are listed by name. An entry gives the name and the version of a library, the import that brings it in, where
its source is, and its components. A component has its identifier as a document writes it
after the alias, its title, its first state, and a table of its states: the text an entity
shows in each, and the states a `set-state` may go to from it, or None for a state that ends the component's life. A move to a state that is
not listed is `LCL-V001`.

## The keys of an import

| Key | Type | Required | What it is |
|---|---|---|---|
| `library` | Text | Yes, for a library | The name of the library, such as `lonely-chart/networking`, or `acme/billing` for a library of the author's own. A name the compiler does not hold, or a library of the author's own the story's folder does not hold, is `LCL-R005` |
| `version` | Version `MAJOR.MINOR.PATCH` | Yes | The version the document is written for. The library satisfies it with the same major version, the same minor version while the major is 0, and no older version; otherwise `LCL-R006` |
| `as` | Identifier | No | The alias the components are named with. Without it, the part of the name after the last `/`. An alias is an identifier of the document, so it cannot also name an entity or a second import (`LCL-R002`) |
| `theme` | Text | No | The name of a theme. Checked for its shape only; the player follows the system's light or dark appearance whatever a document imports |

A component of a library is written `alias.identifier` in the `component` of an entity, such
as `networking.packet`. The plan holds the components of a library that entities name,
after the document's own components, with the same qualified identifier
([the plan](plan.md)). A library is an LCL document with only `document`, whose `version` is
the library's version, and `components`. It is written in XML, the primary spelling, and
validated by the XSD of documents, `packages/contracts/lcl-1.0.xsd`, as any document is; a
library in YAML is also read ([decision record 42](../architecture/decisions/0042-every-file-of-lcl-is-written-in-xml-and-checked-by-a-generated-xsd.md)).

A `library` whose owner, the part before the `/`, is not `lonely-chart` names a library of
the author's own, such as `acme/billing`: lowercase letters, digits and hyphens in each
part, at most 64 bytes each. It is read from the story's folder at
`libraries/<owner>/<name>/library.lcl.xml`, or `library.lcl` in YAML, has the same form, and
its `document.id` is the part after the `/`. A folder that holds both files is `LCL-R044`. It is not listed on this page, which lists the official libraries
([Make and share a library of your own](../guide/libraries/make-and-share-a-library.md),
[decision record 31](../architecture/decisions/0031-a-library-of-the-authors-own-lives-in-the-storys-folder.md)).

## `lonely-chart/kubernetes` 0.1.1

Components for stories about Kubernetes. Needed by Kubernetes Internals.

```yaml
imports:
  - library: lonely-chart/kubernetes
    version: 0.1.0
```

Source: [`libraries/components/kubernetes/library.lcl.xml`](https://github.com/ortisun/lonely-chart/blob/develop/libraries/components/kubernetes/library.lcl.xml),
under CC0 1.0.

### `pod` Pod

One or more containers that share a network address and run on one node. Its state is the
phase the Pod's status reports. It starts in `pending`.

| State | Text | Goes to |
|---|---|---|
| `pending` | `Pending` | `running`, `failed` |
| `running` | `Running` | `succeeded`, `failed`, `unknown` |
| `succeeded` | `Succeeded` | None |
| `failed` | `Failed` | None |
| `unknown` | `Unknown` | `running`, `failed` |

The five phases are those of the Kubernetes documentation, "Pod Lifecycle". A Pod is
`pending` until it is bound to a node and its containers have started, and `unknown` when
its node stops reporting. A container that crashes and restarts leaves its Pod `running`.

### `container` Container

A container of a Pod. Its state is the one the kubelet reports for it. It starts in
`waiting`.

| State | Text | Goes to |
|---|---|---|
| `waiting` | `Waiting` | `running`, `terminated` |
| `running` | `Running` | `terminated` |
| `terminated` | `Terminated` | `waiting`, `running` |

A crashed container goes from `terminated` to `waiting` while the kubelet waits before it
restarts it, longer after each crash (the reason `CrashLoopBackOff`), then to `running`.

## `lonely-chart/networking` 0.1.1

Components for stories about networks. Needed by the OSI Model.

```yaml
imports:
  - library: lonely-chart/networking
    version: 0.1.0
```

Source: [`libraries/components/networking/library.lcl.xml`](https://github.com/ortisun/lonely-chart/blob/develop/libraries/components/networking/library.lcl.xml),
under CC0 1.0.

### `packet` Network packet

A unit of data on its way through the layers of a network. On the way down each layer wraps
it in its header, and on the way up each layer takes its header off. It starts in `data`.

| State | Text | Goes to |
|---|---|---|
| `data` | `DATA` | `segment` |
| `segment` | `TCP \| DATA` | `datagram`, `data` |
| `datagram` | `IP \| TCP \| DATA` | `frame`, `segment` |
| `frame` | `ETH \| IP \| TCP \| DATA \| FCS` | `bits`, `datagram` |
| `bits` | `0110 1001 0011 1010 1100 0101` | `frame` |

The headers are those of TCP, IP and Ethernet: the segment of the transport layer, the
datagram of the internet layer, and the frame of the link layer with its frame check
sequence (`FCS`). The bits are an illustration, not an encoding of the frame.

## Related pages

*   [Use a component from a library](../guide/language/use-a-library.md): the task, with a
    worked example.
*   [Diagnostics](diagnostics.md): `LCL-R005`, `LCL-R006`, and `LCL-R001` for a component
    a library does not have.
*   [The monorepo](../architecture/monorepo.md#smart-component-libraries): where the
    libraries live and which ones are planned.

## History

| Date | What changed |
|---|---|
| 2026-12-12 | The official libraries are written in XML, at version 0.1.1 with the same components; a library of the author's own is `library.lcl.xml`, or `library.lcl` in YAML ([decision record 42](../architecture/decisions/0042-every-file-of-lcl-is-written-in-xml-and-checked-by-a-generated-xsd.md)). |
| 2026-12-12 | Libraries of the author's own, named `<owner>/<name>` and read from the story's folder ([decision record 31](../architecture/decisions/0031-a-library-of-the-authors-own-lives-in-the-storys-folder.md)). |
| 2026-12-12 | `lonely-chart/kubernetes` 0.1.0, with `pod` and `container`, for Kubernetes Internals. |
| 2026-12-11 | A `theme` import is still not applied; the player follows the system's light or dark appearance. |
| 2026-12-11 | First written, with `lonely-chart/networking` 0.1.0 and its component `packet`. |
