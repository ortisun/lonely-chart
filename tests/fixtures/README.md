# The language fixtures

Each folder is one fixture: its document, `expected.json` with the diagnostics the compiler
must give for it, and the files the document reads. `valid/` holds documents with no error,
`invalid/` documents with at least one. The numbers run across both folders. `codes.json` is
the registry of diagnostic codes.

## The spelling of a fixture

A fixture is written in XML, the primary spelling of LCL: its document is
`document.lcl.xml` ([decision record 43](../../docs/architecture/decisions/0043-every-file-of-lcl-is-written-in-xml-and-checked-by-a-generated-xsd.md)).
A fixture is kept in YAML, as `document.lcl`, only when its subject is YAML itself, so that
the second spelling stays tested by documents written for it. There are 13 such fixtures:

| Fixture | Why it is in YAML |
|---|---|
| `valid/02-comments-and-layout` | Its subject is the layout a person leaves in a file of YAML: comments, blank lines, mixed indentation, quotes, block scalars and flow collections. The formatter of YAML and the code editor of the studio are tested on it. It also holds a twin of XML, `document.lcl.xml`, its YAML in XML with its comments, which the test `xml` holds to the same plan and diagnostics |
| `valid/07-scalars-typed-by-schema` | Its subject is the rule of [decision record 3](../../docs/architecture/decisions/0003-lcl-is-a-strict-subset-of-yaml.md) that a scalar of YAML takes its type from its field, never from its spelling. An attribute of XML is always text |
| `invalid/13` to `invalid/19`, `invalid/41` | Errors of the parser of YAML: an anchor and an alias, a tag, several documents, a key twice, a tab, a text over two lines without a block, a collection too deep, a marker before the document. XML has its own fixtures for the reader of XML, in `xml/` |
| `invalid/20-missing-version` | Its subject is the fix of `LCL-S001` in YAML: the line `lcl: 1.0`, written before the first key. In XML the same error asks for the attribute `version` and has no fix. The test `xml` converts the fixture and checks that the error stays |
| `invalid/25-color-read-as-comment` | In YAML `#` after a space starts a comment, so `fill: #1F6FEB` has no value (`LCL-S012`). In XML the same color is text |
| `invalid/43-expression-split-by-a-comma` | In YAML a comma ends an element of a list on one line, so an expression is split (`LCL-S015`). In XML a point is the text of one attribute |

The converter, `lonely-chart convert --to xml`, refuses to write each of these invalid
fixtures in XML but fixture 20, since their meaning would change (`LCL-P026`). The test
`fixtures` of `crates/lcl` holds the list, and the test `xml` refuses an invalid fixture kept
in YAML that the converter could write in XML, fixture 20 apart.

Every other fixture, 93 of them, is in XML, and the YAML reader still reads each one: the test
`xml` writes each in YAML, checks that it gives the same plan and the same errors, and that
its XML written in YAML and in XML again is the same text.

The files a document reads are in the spelling their fixture tests. Fixture 46 reads its
generated layer in XML, fixture 105 its library in XML, and fixtures 106 and 107 refuse a
folder that holds a library or a layer in both. The libraries of fixtures 92, 94 and 95 and
the layers of fixtures 48 to 50 are in YAML: their messages name the file of YAML, and fixture
92 is the YAML of fixture 105.

## What `expected.json` holds

`summary` says what the fixture tests, and `diagnostics` lists what the compiler gives, in
the order of their spans. Each diagnostic has its `code`, `severity`, `message` and `span`,
the line and column of its start and end counted in characters from 1 and the text it
covers, and may have `related` places and a `fix`. An invalid fixture in XML also says what
the XSD says of it, as the fixtures of `xml/` do: `"xsd": "refuses"` when its error is one
the XSD says too, such as an unknown key or a duplicate identifier, and `"xsd": "accepts"`
when only the compiler sees it, such as a reference that names nothing. `make xml` validates
every document of XML but those the XSD refuses on purpose.

## Add a fixture

1.  Write the document in XML, as `document.lcl.xml` in a new folder numbered after the
    last one. Name the XSD of the checkout, relative to the file, so that an editor finds
    it:

    ```xml
    <lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="https://github.com/ortisun/lonely-chart/lcl/1.0 ../../../../packages/contracts/lcl-1.0.xsd"
         version="1.0">
    ```

    Write it in YAML only when its subject is YAML, and add it to the table above and to
    `KEPT_IN_YAML` in `crates/lcl/tests/fixtures.rs`.
2.  Write `expected.json` with its `summary`, `"diagnostics": []`, and for an invalid
    fixture in XML its `xsd`, then let the compiler write the diagnostics:
    `LCL_WRITE_FIXTURES=1 cargo test -p lcl --test fixtures`. Read what it wrote: each code
    and message is the one the fixture is about.
3.  Run `make fixtures`. It checks that every span points at its text, that every code is in
    the registry with its severity, that every valid document of YAML is YAML 1.2, and that
    every file of XML under `tests/` and `examples/` names the XSD of the checkout. A wrong
    span is reported with the text it covers.
4.  Run `cargo test -p lcl --test fixtures --test xml` and `make xml`.

## The fixtures of the reader of XML

`xml/` holds the fixtures of the reader of XML: `xml/valid/` and `xml/invalid/`, each folder
with `document.lcl.xml` and an `expected.json` that also says whether `xmllint` accepts or
refuses it (`"xsd"`). `LCL_WRITE_FIXTURES=1 cargo test -p lcl --test xml` writes their
diagnostics again ([the XML spelling](../../docs/reference/xml.md#the-checks)). Four of them
have no `xsi:schemaLocation`, since what they test is a document without a namespace, a
document type, a processing instruction or a declaration of another encoding.

The rules, the list of fixtures and the questions the owner decides are in
[design 3](../../docs/architecture/designs/03-the-lcl-subset-of-yaml-and-the-language-fixtures.md).
