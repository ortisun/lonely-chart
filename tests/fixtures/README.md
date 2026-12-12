# The language fixtures

Each folder is one fixture: `document.lcl`, `expected.json` with the diagnostics the
compiler must give for it, and the files the document reads. `valid/` holds documents with
no error, `invalid/` documents with at least one. The numbers run across both folders.
`codes.json` is the registry of diagnostic codes.

The documents are in YAML. The test `xml` of `crates/lcl` also writes each one in XML, the
primary spelling of LCL, and checks that it gives the same diagnostics and plan, and that the
XSD refuses an invalid one exactly when its error is one the XSD can say. `xml/` holds the
fixtures of the reader of XML: `xml/valid/` and `xml/invalid/`, each folder with
`document.lcl.xml` and an `expected.json` that also says whether `xmllint` accepts or refuses
it (`"xsd"`). `LCL_WRITE_FIXTURES=1 cargo test -p lcl --test xml` writes their diagnostics
again ([the XML spelling](../../docs/reference/xml.md#the-checks)).

The rules, the list of fixtures and the questions the owner decides are in
[design 3](../../docs/architecture/designs/03-the-lcl-subset-of-yaml-and-the-language-fixtures.md).

Until a compiler runs them, `make fixtures` checks that every span points at its text,
every code is in the registry with its severity, and every valid document is YAML 1.2.

To add a fixture, write the document, then the expected diagnostics with the line and
column of each span counted in characters from 1, and run `make fixtures`. A wrong span
is reported with the text it covers.
