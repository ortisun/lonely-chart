# kubernetes

Components for stories about Kubernetes, imported as `lonely-chart/kubernetes`. Kubernetes
Internals, in
[`examples/golden/kubernetes-internals/`](../../../examples/golden/kubernetes-internals/README.md),
uses it.

```yaml
imports:
  - library: lonely-chart/kubernetes
    version: 0.1.0
```

| Component | What it is | States |
|---|---|---|
| `pod` | One or more containers that share a network address and run on one node, in the phase its status reports | `pending`, `running`, `succeeded`, `failed`, `unknown` |
| `container` | A container of a Pod, in the state the kubelet reports for it | `waiting`, `running`, `terminated` |

The states are those of the Kubernetes documentation, "Pod Lifecycle": the five phases of a
Pod and the three states of a container. Their texts and transitions are listed in
[the reference of the libraries](../../../docs/reference/libraries.md#lonely-chartkubernetes-011).

An appearance that writes `text` shows it before the state, so `{entity: web-2, text: web-2}`
reads `web-2: Running`, and several Pods can be told apart.

## History

| Version | Date | What changed |
|---|---|---|
| 0.1.1 | 2026-12-12 | Written in XML, the primary spelling of LCL, as `library.lcl.xml` ([decision record 43](../../../docs/architecture/decisions/0043-every-file-of-lcl-is-written-in-xml-and-checked-by-a-generated-xsd.md)). The components, their states and their transitions are the same; an import of `0.1.0` is satisfied by it. |
| 0.1.0 | 2026-12-12 | First version, with `pod` and `container`, for Kubernetes Internals. |

## License

[CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/), as every library of
`libraries/components/` is.
