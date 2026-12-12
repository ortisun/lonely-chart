# networking

Components for stories about networks, imported as `lonely-chart/networking`. The OSI Model
of [`examples/golden/osi-model/`](../../../examples/golden/osi-model/README.md) uses it.

```yaml
imports:
  - library: lonely-chart/networking
    version: 0.1.0
```

| Component | What it is | States |
|---|---|---|
| `packet` | A unit of data that gains a header at each layer on the way down and loses it on the way up | `data`, `segment`, `datagram`, `frame`, `bits` |

The states, their texts and their transitions are listed in
[the reference of the libraries](../../../docs/reference/libraries.md#lonely-chartnetworking-011).

## History

| Version | Date | What changed |
|---|---|---|
| 0.1.1 | 2026-12-12 | Written in XML, the primary spelling of LCL, as `library.lcl.xml` ([decision record 42](../../../docs/architecture/decisions/0042-every-file-of-lcl-is-written-in-xml-and-checked-by-a-generated-xsd.md)). The components, their states and their transitions are the same; an import of `0.1.0` is satisfied by it. |
| 0.1.0 | 2026-12-11 | First version, with `packet`, moved from the OSI Model. |

## License

[CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/), as every library of
`libraries/components/` is.
