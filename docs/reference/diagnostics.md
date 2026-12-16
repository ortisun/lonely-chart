---
title: "Diagnostics"
type: reference
area: reference
date: 2026-12-11
summary: "Every code the compiler reports, by pass: what it means, why the rule exists, an example that gives it, the message and the fix."
---

# Diagnostics

This page lists every diagnostic of the compiler of LCL, by pass and then by code. Each
entry says what the code means, why the rule exists, an example that gives it, the message
and the fix. The list is complete: `make fixtures` refuses a code of
`tests/fixtures/codes.json` without an entry here, and the examples of the passes that are
built are run by a test, so the messages shown are the compiler's own. Every pass is built.

## How a diagnostic is made

A diagnostic has six parts ([design 3, contract 5](../architecture/designs/03-the-lcl-subset-of-yaml-and-the-language-fixtures.md#3-contracts)):

| Part | What it is |
|---|---|
| Code | `LCL-` and a letter for the pass, then three digits. A code keeps its meaning across versions |
| Severity | `error`: the document does not compile, and the later passes do not run. `warning`: it compiles, probably not as meant. `info`: a fact worth knowing |
| Message | What is wrong and what to do, in one or two sentences, with the author's own text in backticks |
| Span | Where it is: a line and a column, both from 1, the column counted in characters |
| Related | Other places that explain it, each with a note |
| Fix | The text that replaces the span, given only when the repair is certain |

The compiler runs in passes, and a pass runs only when the passes before it reported no
error, so a document with a parse error gets no schema diagnostic until the parse error is
corrected.

```mermaid
flowchart LR
    source["document.lcl"] --> parse["Parse<br/>LCL-P<br/>built"]
    parse --> schema["Schema<br/>LCL-S<br/>built"]
    schema --> resolution["Resolution<br/>LCL-R<br/>built"]
    resolution --> semantic["Semantic<br/>LCL-V<br/>built"]
    semantic --> didactic["Didactic<br/>LCL-D<br/>built"]
    didactic --> lowering["Lowering<br/>LCL-L<br/>built"]
    lowering --> plan["execution plan"]
```

The diagram shows the six passes in the order they run, with the letter of their codes.
[The compiler](../architecture/compiler.md) explains how each pass is built.

## How to read an entry

Each entry has the code and its title, one sentence of what it means, a table, the reason
for the rule, an example and what to do. The example shows a document and, under it, what
the compiler reports when it compiles the example alone in an empty folder, one diagnostic a
line, in this form. When an `mmd` block comes before the document, it is the text of the
Mermaid file the document names; when a block titled with a path comes before it, such as
`xml title="drawings/flow.drawio"`, it is the one file of the folder, at that path:

```text
<severity> <code> at <line>:<column>: <message>
  related at <line>:<column>: <note>
  fix: replace it with `<text>`
```

The command line that prints diagnostics, `lonely-chart validate`, is not built yet; this is
the form of this page.

## Parse: `LCL-P`

The parse pass reads the text into a syntax tree. A document of XML, the primary spelling,
is read by the reader of [the XML spelling](xml.md), which refuses document types, entities
and processing instructions (`LCL-P018` to `LCL-P025`); a document of YAML is read by the
parser of the subset of YAML of
[design 3](../architecture/designs/03-the-lcl-subset-of-yaml-and-the-language-fixtures.md),
which refuses what the subset leaves out (`LCL-P001` to `LCL-P016`). The limits of size,
depth and count of `LCL-P007` and `LCL-P011` to `LCL-P017` hold for both. The pass types
nothing: every value is text until the schema reads it, and both spellings give the same
tree, so every later diagnostic is the same in both.

### `LCL-P001` An anchor is refused

An anchor, `&name`, marks a value so that an alias can repeat it. LCL has no anchors.

| | |
|---|---|
| **Severity** | error |
| **Pass** | parse |
| **Fixture** | [fixture 13](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/13-anchor-and-alias) |
| **Since** | 2026-12-11, [the parser spike](../verification/2026-12-11-the-parser-spike.md) |

**Why.** An anchor lets a small file expand without bound, and an edit in one place silently changes another. A value is written where it is used.

```yaml
views:
  - id: first
    size: &full-hd [1920, 1080]
  - id: second
    size: *full-hd
```

```text
error LCL-P001 at 3:11: Anchors are not part of LCL. Remove `&full-hd` and write the value in each place that uses it.
  fix: remove it
error LCL-P002 at 5:11: Aliases are not part of LCL. Write the value here: `[1920, 1080]`.
  related at 3:11: The anchor `full-hd` is defined here.
  fix: replace it with `[1920, 1080]`
```

**What to do.** Remove the anchor and write the value in each place that uses it. The fix removes the anchor.

### `LCL-P002` An alias is refused

An alias, `*name`, repeats the value of an anchor. LCL has no aliases.

| | |
|---|---|
| **Severity** | error |
| **Pass** | parse |
| **Fixture** | [fixture 13](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/13-anchor-and-alias) |
| **Since** | 2026-12-11, [the parser spike](../verification/2026-12-11-the-parser-spike.md) |

**Why.** The same reasons as `LCL-P001`.

```yaml
views:
  - id: first
    size: &full-hd [1920, 1080]
  - id: second
    size: *full-hd
```

```text
error LCL-P001 at 3:11: Anchors are not part of LCL. Remove `&full-hd` and write the value in each place that uses it.
  fix: remove it
error LCL-P002 at 5:11: Aliases are not part of LCL. Write the value here: `[1920, 1080]`.
  related at 3:11: The anchor `full-hd` is defined here.
  fix: replace it with `[1920, 1080]`
```

**What to do.** Write the value in place of the alias. When the anchor is in the file, the fix is its value and the message shows it.

### `LCL-P003` A tag is refused

A tag, such as `!!str` or `!custom`, names the type of a value. LCL has no tags.

| | |
|---|---|
| **Severity** | error |
| **Pass** | parse |
| **Fixture** | [fixture 14](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/14-tag) |
| **Since** | 2026-12-11, [the parser spike](../verification/2026-12-11-the-parser-spike.md) |

**Why.** The field gives the type of its value ([design 3, contract 3](../architecture/designs/03-the-lcl-subset-of-yaml-and-the-language-fixtures.md#3-contracts)), so a tag could only contradict it or name a type the reader does not expect.

```yaml
document:
  title: !!str 1.0
```

```text
error LCL-P003 at 2:10: Tags are not part of LCL, because a value takes its type from its field. Remove `!!str`.
  fix: remove it
```

**What to do.** Remove the tag. `title: 1.0` is already text, because `title` takes text.

### `LCL-P004` A directive is refused

A directive is a line that starts with `%`, such as `%YAML 1.2`. LCL has none.

| | |
|---|---|
| **Severity** | error |
| **Pass** | parse |
| **Fixture** | None: the example below is the test |
| **Since** | 2026-12-11, [the parser spike](../verification/2026-12-11-the-parser-spike.md) |

**Why.** The version of the language is the value of `lcl:`, the first key of the file.

```yaml
%YAML 1.2
lcl: 1.0
```

```text
error LCL-P004 at 1:1: Directives are not part of LCL. The version of the language is in `lcl:`. Remove this line.
```

**What to do.** Remove the line.

### `LCL-P005` A document marker is refused

`---` or `...` at the start of a line marks the start or the end of a YAML document. A file of LCL holds one document, and needs no marker.

| | |
|---|---|
| **Severity** | error |
| **Pass** | parse |
| **Fixture** | [fixture 15](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/15-several-documents), and [fixture 41](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/41-marker-before-the-document) for a marker before the document |
| **Since** | 2026-12-11, [the parser spike](../verification/2026-12-11-the-parser-spike.md) |

**Why.** One file is one document, so a path names one document and a diagnostic names one file ([design 3, decision 3](../architecture/designs/03-the-lcl-subset-of-yaml-and-the-language-fixtures.md)). The parser stops at the marker, so the second document adds no other diagnostic.

```yaml
lcl: 1.0
document:
  id: first
---
lcl: 1.0
```

```text
error LCL-P005 at 4:1: A file holds one document. Move the document after `---` into a file of its own.
```

A marker before the document separates nothing, and the message says so:

```yaml
---
lcl: 1.0
document:
  id: example
  title: An example
```

```text
error LCL-P005 at 1:1: An LCL file needs no `---` before its document. Remove it.
  fix: remove it
```

**What to do.** Move the text after the marker into a file of its own. A marker before the document is removed, as the fix does.

### `LCL-P006` A complex key is refused

A complex key starts with `? ` and can be any value, such as a list. A key of LCL is a plain name.

| | |
|---|---|
| **Severity** | error |
| **Pass** | parse |
| **Fixture** | None: the example below is the test |
| **Since** | 2026-12-11, [the parser spike](../verification/2026-12-11-the-parser-spike.md) |

**Why.** A key is a name that a person types, a reference finds and a schema checks ([design 3, decision 4](../architecture/designs/03-the-lcl-subset-of-yaml-and-the-language-fixtures.md)). The line `: value` that follows the complex key is part of it and is not reported again.

```yaml
ext:
  acme-table:
    ? [x, y]
    : 1
```

```text
error LCL-P006 at 3:5: Complex keys are not part of LCL. A key is a plain name followed by `:`.
```

**What to do.** Write the key as a plain name, such as `x-y: 1`.

### `LCL-P007` A key appears twice in one mapping

A key appears twice in the same mapping.

| | |
|---|---|
| **Severity** | error |
| **Pass** | parse |
| **Fixture** | [fixture 16](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/16-duplicate-key) |
| **Since** | 2026-12-11, [the parser spike](../verification/2026-12-11-the-parser-spike.md) |

**Why.** YAML forbids it, and many parsers keep the last value without a word, so the first is lost. The diagnostic points at the second key and names the first.

```yaml
document:
  id: duplicate-key
  title: The first title
  title: The second title
```

```text
error LCL-P007 at 4:3: The key `title` appears twice in this mapping. Keep one of them.
  related at 3:3: The first `title` is here.
```

**What to do.** Keep one of the two.

### `LCL-P008` A tab is used for indentation

A line is indented with a tab.

| | |
|---|---|
| **Severity** | error |
| **Pass** | parse |
| **Fixture** | [fixture 17](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/17-tab-indentation) |
| **Since** | 2026-12-11, [the parser spike](../verification/2026-12-11-the-parser-spike.md) |

**Why.** YAML indents with spaces only, and a tab looks like spaces in most editors, so the structure the reader sees is not the one the parser reads. Each tab of the indentation is reported.

```yaml
document:
	id: tabs
```

```text
error LCL-P008 at 2:1: This line is indented with a tab. LCL, like YAML, indents with spaces only.
  fix: replace it with `  `
```

**What to do.** Replace the tab with two spaces. The fix does it for each tab.

### `LCL-P009` A plain scalar continues on the next line

A plain text, written without quotes, goes on to the next line.

| | |
|---|---|
| **Severity** | error |
| **Pass** | parse |
| **Fixture** | [fixture 18](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/18-multiline-plain-scalar) |
| **Since** | 2026-12-11, [the parser spike](../verification/2026-12-11-the-parser-spike.md) |

**Why.** YAML would join the lines, but a reader cannot see where the value ends, and a line that looks like a new key could be part of the text ([design 3, decision 5](../architecture/designs/03-the-lcl-subset-of-yaml-and-the-language-fixtures.md)). The fix joins the lines with a space, unless the joined text would read as something else, such as a text that contains `: `.

```yaml
document:
  title: A title that goes on
    over two lines
```

```text
error LCL-P009 at 2:10: This text continues on the next line without a block indicator. Write it on one line, or start a block with `>-`.
  fix: replace it with `A title that goes on over two lines`
```

**What to do.** Write the text on one line, or start a block scalar with `>-` and write the lines under it.

### `LCL-P010` A flow collection continues on the next line

A collection written with brackets, `[...]` or `{...}`, is not closed on its line.

| | |
|---|---|
| **Severity** | error |
| **Pass** | parse |
| **Fixture** | None: the example below is the test |
| **Since** | 2026-12-11, [the parser spike](../verification/2026-12-11-the-parser-spike.md) |

**Why.** The same reason as `LCL-P009`: a reader sees where a value ends from its line. The lines that continue the collection are passed over, so they are not reported again.

```yaml
views:
  - id: board
    size: [1920,
      1080]
```

```text
error LCL-P010 at 3:11: This collection continues on the next line. Close it on its line, or write it as a block with one item a line.
```

**What to do.** Close the collection on its line, or write it as a block with one item a line.

### `LCL-P011` Collections are nested past the depth limit

Collections are nested deeper than 64 levels, where the root mapping is level 1.

| | |
|---|---|
| **Severity** | error |
| **Pass** | parse |
| **Fixture** | [fixture 19](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/19-depth-limit) |
| **Since** | 2026-12-11, [the parser spike](../verification/2026-12-11-the-parser-spike.md) |

**Why.** A limit of the grammar keeps a hostile file from exhausting the stack of the parser ([design 3, contract 2](../architecture/designs/03-the-lcl-subset-of-yaml-and-the-language-fixtures.md#3-contracts)). The parser reports the bracket or the line where level 65 starts and passes over the rest of that collection. It was measured with 100,000 levels ([the parser spike](../verification/2026-12-11-the-parser-spike.md)).

```yaml
ext:
  acme-nesting:
    value: [[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]
```

```text
error LCL-P011 at 3:73: This collection is nested 65 levels deep, and the limit is 64. Flatten the structure.
```

**What to do.** Flatten the structure.

### `LCL-P012` The file is larger than the size limit

The file is larger than 8 MiB, 8,388,608 bytes.

| | |
|---|---|
| **Severity** | error |
| **Pass** | parse |
| **Fixture** | None: the example below is the test |
| **Since** | 2026-12-11, [the parser spike](../verification/2026-12-11-the-parser-spike.md) |

**Why.** A limit of the grammar ([design 3, contract 2](../architecture/designs/03-the-lcl-subset-of-yaml-and-the-language-fixtures.md#3-contracts)). The file is refused before it is read: the command line learns its size first, and gives this diagnostic from `lcl::syntax::file_too_large` without reading it. The span has no width, at the start. The message gives the size: "The file has 8388610 bytes, and the limit is 8388608. Split the document into layers."

**What to do.** Split the document into layers, or move long texts and data into files of their own.

### `LCL-P013` A scalar is longer than the length limit

A scalar is longer than 1 MiB, 1,048,576 bytes, after its quotes, escapes and folding are applied.

| | |
|---|---|
| **Severity** | error |
| **Pass** | parse |
| **Fixture** | None: the example below is the test |
| **Since** | 2026-12-11, [the parser spike](../verification/2026-12-11-the-parser-spike.md) |

**Why.** A limit of the grammar ([design 3, contract 2](../architecture/designs/03-the-lcl-subset-of-yaml-and-the-language-fixtures.md#3-contracts)). The span is the first character of the scalar. The message gives the length: "This text has 1048577 bytes, and the limit is 1048576. Move it into a file of its own."

**What to do.** Move the text into a file of its own.

### `LCL-P014` A key is not a plain name

A key is not a plain name: lowercase letters from a to z, digits and hyphens, starting with a letter.

| | |
|---|---|
| **Severity** | error |
| **Pass** | parse |
| **Fixture** | None: the example below is the test |
| **Since** | 2026-12-11, [the parser spike](../verification/2026-12-11-the-parser-spike.md) |

**Why.** Keys are names that a schema checks and a person types ([design 3, decisions 4 and 6](../architecture/designs/03-the-lcl-subset-of-yaml-and-the-language-fixtures.md)). A quoted key that is a plain name gets a fix that removes the quotes.

```yaml
document:
  Title: A title
```

```text
error LCL-P014 at 2:3: `Title` is not a plain name. A key has lowercase letters from a to z, digits and hyphens, and starts with a letter.
```

```yaml
document:
  "title": A title
```

```text
error LCL-P014 at 2:3: A key is a plain name, written without quotes.
  fix: replace it with `title`
```

**What to do.** Write the key in lowercase, without quotes.

### `LCL-P015` The file is not UTF-8

The file is not UTF-8.

| | |
|---|---|
| **Severity** | error |
| **Pass** | parse |
| **Fixture** | None: the example below is the test |
| **Since** | 2026-12-11, [the parser spike](../verification/2026-12-11-the-parser-spike.md) |

**Why.** One encoding gives a span one meaning in every tool. The parser reads the file with a replacement character for each byte that is not valid, and reports the first one, with a span of no width at it. The message names the byte: "The file is not UTF-8 from byte 10 on. Save it as UTF-8."

**What to do.** Save the file as UTF-8 in the editor.

### `LCL-P016` The text is not valid YAML

The text is not YAML, or is YAML in a form the subset does not read. The message says which.

| | |
|---|---|
| **Severity** | error |
| **Pass** | parse |
| **Fixture** | None: the example below is the test |
| **Since** | 2026-12-11, [the parser spike](../verification/2026-12-11-the-parser-spike.md) |

**Why.** The parser goes on after it, so one pass reports every problem of a file.

```yaml
document:
  title: Note: read this
```

```text
error LCL-P016 at 2:14: A `: ` inside a text starts a mapping. Quote the text.
```

```yaml
document:
  title: "not closed
```

```text
error LCL-P016 at 2:10: This quoted text is not closed on its line. Close it, or use a block scalar for text over several lines.
```

```yaml
document:
  title: "a \q b"
```

```text
error LCL-P016 at 2:13: `\q` is not an escape that YAML knows. Write `\\` for a backslash.
```

```yaml
views:
  - id: board
    size: [1920, , 1080]
```

```text
error LCL-P016 at 3:18: This collection has an empty item. Remove the extra `,`.
```

```yaml
document:
  title: 'Quoted' and more
```

```text
error LCL-P016 at 2:19: `and more` follows the value on the same line. Remove it, or start a comment with ` #`.
```

```yaml
document:
  id: x
just some text
```

```text
error LCL-P016 at 3:1: This line is not `key: value`. Each line of a mapping starts with a key followed by `:`.
```

```yaml
document:
  title: "A title"
    language: en
```

```text
error LCL-P016 at 3:5: This line is indented more than the lines around it. Check its indentation.
```

```yaml
views: - id: board
```

```text
error LCL-P016 at 1:8: A sequence starts on the line after its key, with each item on its own line.
```

**What to do.** Follow the message. A text that holds `: ` or ` #` is quoted; a quoted text closes on its line; a backslash in double quotes is written `\\`. An escape `\x`, `\u` or `\U` takes two, four or eight hexadecimal digits; when a letter or another character comes before they are complete, the escape is refused and shown up to that character.

### `LCL-P017` More problems than the compiler shows

The document has more than 100 problems, `lcl::MAX_DIAGNOSTICS`. The compiler keeps 100,
errors first, then warnings, then infos, each in the order of their place in the file, shows
them in that order of place, and then this one, which says how many more there are. An error
is never hidden behind warnings, so `validate` still fails on a document that cannot be
compiled: 120 warnings of `LCL-S011` followed by one error report "1 error, 99 warnings,
1 info" and exit 1.

| | |
|---|---|
| **Severity** | info |
| **Pass** | parse, the pass that gives most diagnostics; it is given after every pass that ran |
| **Fixture** | None: the test of the parser and the test of the command line are its tests |
| **Since** | 2026-12-11 |

**Why.** A hostile document can give one diagnostic for every few bytes, and the work of
showing a diagnostic grows with its line. Without a limit, a file of 429 kilobytes, under the
size limit, whose `title` ran on over 40,000 lines indented by a tab, each with a `: ` inside
the text, took 18 seconds to report in a
release build, and a single line of 40,000 repeated keys took 16 seconds; `lonely-chart serve`
did the same work for a page. A person never reads past the first problems anyway: correcting
them often removes the rest. The span has no width, at the first problem not shown, so it may come before a problem
shown; it is always given last.

```text
error[LCL-P009]: This text continues on the next line without a block indicator. Write it on one line, or start a block with `>-`.
  --> story/document.lcl:2:8
  |
2 | title: x
  |        ^

error[LCL-P016]: A `: ` inside a text starts a mapping. Quote the text.
  --> story/document.lcl:3:4
  |
3 | 	k0: v
  | 	  ^

...

info[LCL-P017]: This document has 39901 more problems that are not shown. Correct the ones above and check it again.
  --> story/document.lcl:102:5
    |
102 | 	k99: v
    | 	   ^

Checked 1 file: 100 errors, 0 warnings, 1 info.
```

**What to do.** Correct the problems shown and check the document again. When a whole file
gives the same problem on every line, an editor's replace often corrects them at once.

### `LCL-P018` The text is not well-formed XML

A document of XML breaks a rule of XML 1.0 itself: an element is not closed, an end tag
closes another element, a `<` or a `&` stands alone in a text, or the declaration
`<?xml ...?>` is not the first thing of the file. The reader stops at the first such place,
since what follows cannot be read with certainty, except for a declaration out of place,
which it reports and reads past.

| | |
|---|---|
| **Severity** | error |
| **Pass** | parse |
| **Fixture** | [XML fixture 1](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/xml/invalid/01-not-well-formed) |
| **Since** | 2026-12-12 ([decision record 39](../architecture/decisions/0039-xml-is-the-primary-syntax-of-lcl-and-its-xsd-the-normative-contract.md)) |

**Why.** A file that is not well-formed is not XML: every reader of XML, an editor, `xmllint`
or another tool, refuses it, so the compiler refuses it too and says where.

```xml
<?xml version="1.0" encoding="UTF-8"?>
<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">
  <document id="example" title="An example">
</lcl>
```

```text
error LCL-P018 at 4:1: `</lcl>` does not close `<document>`, which is open since line 3. Close `<document>` first.
```

**What to do.** Close the element the message names, with `</name>` or by writing it
`<name .../>`, or write `&lt;` and `&amp;` for the characters `<` and `&` in a text.

### `LCL-P019` A document type is refused

The document holds a document type declaration, `<!DOCTYPE ...>`.

| | |
|---|---|
| **Severity** | error |
| **Pass** | parse |
| **Fixture** | [XML fixture 2](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/xml/invalid/02-document-type) |
| **Since** | 2026-12-12 |

**Why.** A document type declares entities, and entities are the two classic attacks on a
reader of XML: an entity that names ten others, each naming ten more, makes a file of one
kilobyte expand to gigabytes ("billion laughs"), and an external entity, `SYSTEM "file:..."`,
reads a file of the machine into the document. The XSD of LCL checks a document, so a
document type has nothing to add. The reader refuses it before reading any entity it
declares, and goes on to report the rest of the document.

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE lcl [<!ENTITY lol "lol">]>
<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">
  <document id="example" title="An example"/>
</lcl>
```

```text
error LCL-P019 at 2:1: A document type declaration is refused, with the entities it declares: they can make a small file expand without bound or read other files. The XSD of LCL checks a document; remove `<!DOCTYPE ...>`.
```

**What to do.** Remove the line `<!DOCTYPE ...>`. To have an editor check the document, name
the XSD in `xsi:schemaLocation`, as [Write a document in XML](../guide/language/write-a-document-in-xml.md)
shows.

### `LCL-P020` An entity other than the five of XML is refused

A text or an attribute holds an entity reference, `&name;`, other than `&lt;`, `&gt;`,
`&amp;`, `&quot;` and `&apos;`.

| | |
|---|---|
| **Severity** | error |
| **Pass** | parse |
| **Fixture** | [XML fixture 3](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/xml/invalid/03-entity-reference) |
| **Since** | 2026-12-12 |

**Why.** Any other entity needs a document type to declare it, and a document of LCL has
none ([`LCL-P019`](#lcl-p019-a-document-type-is-refused)). A reference such as `&nbsp;`,
common in HTML, would otherwise leave the reader to guess. Each refused reference is reported
and the reader goes on, so one document shows all of them. A character reference, `&#8594;`
or `&#x2192;`, is read: it needs no declaration.

```xml
<?xml version="1.0" encoding="UTF-8"?>
<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">
  <document id="example" title="An&nbsp;example"/>
</lcl>
```

```text
error LCL-P020 at 3:35: The entity `&nbsp;` is refused: XML knows five, `&lt;`, `&gt;`, `&amp;`, `&quot;` and `&apos;`, and a document of LCL declares no other. Write the character itself, or `&#...;` with its number.
```

**What to do.** Write the character itself, since a document is UTF-8, or its number, as
`&#160;` for a space that does not break.

### `LCL-P021` A processing instruction is refused

The document holds a processing instruction, `<?target ...?>`, other than the declaration
`<?xml version="1.0" encoding="UTF-8"?>` at its start.

| | |
|---|---|
| **Severity** | error |
| **Pass** | parse |
| **Fixture** | [XML fixture 4](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/xml/invalid/04-processing-instruction) |
| **Since** | 2026-12-12 |

**Why.** A processing instruction asks some program to do something, such as applying a
style sheet. A document of LCL asks nothing of any program, and an instruction the compiler
dropped without a word would break the rule that nothing is ignored. The XSD alone cannot
refuse it, since XSD does not see processing instructions.

```xml
<?xml version="1.0" encoding="UTF-8"?>
<?xml-stylesheet href="style.xsl"?>
<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">
  <document id="example" title="An example"/>
</lcl>
```

```text
error LCL-P021 at 2:1: The processing instruction `<?xml-stylesheet` is refused: a document of LCL is data, and carries no instruction to a program. Remove it.
```

**What to do.** Remove the instruction. A comment, `<!-- ... -->`, keeps a note for a person.

### `LCL-P022` An element or an attribute is not in the namespace of LCL

The root element is not `<lcl>` in the namespace of LCL 1.0,
`https://github.com/ortisun/lonely-chart/lcl/1.0`; or an element inside it is in another
namespace; or the data of a plugin under `<ext>` is not in the namespace of its plugin.

| | |
|---|---|
| **Severity** | error |
| **Pass** | parse |
| **Fixture** | [XML fixture 5](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/xml/invalid/05-no-namespace) and [XML fixture 11](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/xml/invalid/11-plugin-outside-its-namespace) |
| **Since** | 2026-12-12 |

**Why.** The namespace says which language, and which version of it, a file of XML is
written in, and it is what an editor reads to find the XSD. A root in no namespace could be
any file of XML. The data of a plugin is in its own namespace,
`https://github.com/ortisun/lonely-chart/lcl/plugin/<name>`, so that it can never be taken
for a field of LCL.

```xml
<?xml version="1.0" encoding="UTF-8"?>
<lcl version="1.0">
  <document id="example" title="An example"/>
</lcl>
```

```text
error LCL-P022 at 2:2: `<lcl>` is in no namespace. A document of LCL 1.0 starts with `<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">`.
```

**What to do.** Write the namespace on the root element:
`<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">`. For a plugin,
declare its namespace on its element, as `<review:acme-review xmlns:review="https://github.com/ortisun/lonely-chart/lcl/plugin/acme-review">`.

### `LCL-P023` A field is written where XML does not place it

A field that the mapping of LCL to XML writes as an attribute is written as an element, a
field written as an element is written as an attribute, or a list holds an element other
than its items.

| | |
|---|---|
| **Severity** | error |
| **Pass** | parse |
| **Fixture** | [XML fixture 6](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/xml/invalid/06-element-for-an-attribute) and [XML fixture 10](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/xml/invalid/10-wrong-item) |
| **Since** | 2026-12-12 |

**Why.** Each field of LCL has one place in XML, so that a document has one canonical form
and the XSD can say what each element holds. A short value, an identifier, a number or a
point, is an attribute; prose and lists are elements
([the mapping](xml.md#the-mapping)). The message says where the field goes.

```xml
<?xml version="1.0" encoding="UTF-8"?>
<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">
  <document title="An example">
    <id>example</id>
  </document>
</lcl>
```

```text
error LCL-P023 at 4:6: `id` is an attribute of `<document>`, not an element. Write `id="..."` in its start tag.
```

**What to do.** Move the field where the message says, here `<document id="example" .../>`.

### `LCL-P024` Text is written where no text belongs

An element that holds only other elements, such as `<model>` or `<entities>`, holds text
other than white space.

| | |
|---|---|
| **Severity** | error |
| **Pass** | parse |
| **Fixture** | [XML fixture 7](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/xml/invalid/07-text-where-none-belongs) |
| **Since** | 2026-12-12 |

**Why.** Such a text belongs to no field, so the compiler would drop it, and the YAML of the
same document could not hold it.

```xml
<?xml version="1.0" encoding="UTF-8"?>
<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">
  <document id="example" title="An example"/>
  <model>
    The things of the story.
    <entities>
      <entity id="box" title="Box"/>
    </entities>
  </model>
</lcl>
```

```text
error LCL-P024 at 5:5: `<model>` holds elements and attributes, not text, and `The things of the story.` is text. Put it in an attribute or in the element that takes it.
```

**What to do.** Make the text a comment, `<!-- The things of the story. -->`, or move it into
a field that holds text, such as `<description>`.

### `LCL-P025` The declaration of XML is not of version 1.0 in UTF-8

The declaration `<?xml ...?>` names a version other than `1.0` or an encoding other than
`UTF-8`.

| | |
|---|---|
| **Severity** | error |
| **Pass** | parse |
| **Fixture** | [XML fixture 8](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/xml/invalid/08-declaration-encoding) |
| **Since** | 2026-12-12 |

**Why.** The compiler reads UTF-8 only, as for YAML ([`LCL-P015`](#lcl-p015-the-file-is-not-utf-8)),
and XML 1.1 changes which characters a name may hold. A declaration that says otherwise
would mislead every other reader of the file.

```xml
<?xml version="1.0" encoding="ISO-8859-1"?>
<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">
  <document id="example" title="An example"/>
</lcl>
```

```text
error LCL-P025 at 1:1: The compiler reads documents in UTF-8, and the declaration says `ISO-8859-1`. Save the file as UTF-8 and write `encoding="UTF-8"`.
```

**What to do.** Save the file as UTF-8 and write `<?xml version="1.0" encoding="UTF-8"?>`, or
remove the declaration: XML is UTF-8 without one.

### `LCL-P026` A conversion would change what the document means

`lonely-chart convert` was asked to write a document in the other spelling, and the result
would not mean what the document means: it would give other diagnostics or another plan, or
a value holds a character the other spelling cannot hold.

| | |
|---|---|
| **Severity** | error |
| **Pass** | parse, given by `convert` and by `lcl::convert`, never by `validate` |
| **Fixture** | None: the test of the command line and the tests of `lcl::convert` are its tests |
| **Since** | 2026-12-12 |

**Why.** A conversion that silently changed a story would be worse than none. The converter
compiles the document and its conversion with the files of the document's folder, and writes
nothing unless both give the same diagnostics and the same plan.

```bash
lonely-chart convert --to xml bell.lcl
```

```text
error[LCL-P026]: The value of `title` holds the character U+0007, which XML 1.0 cannot hold. Remove it first.
  --> bell.lcl:1:1
  |
1 | lcl: 1.0
  | ^

`bell.lcl` is not converted: 1 error.
```

Here `bell.lcl` gives its title as `"A bell \a rings"`, with the escape of YAML for the bell
character, which XML 1.0 cannot hold in any form.

**What to do.** Do what the message says, usually removing a control character or correcting
the problem the diagnostics name, and convert again.

## Schema: `LCL-S`

The schema pass checks each key against the part of the document it is in, and each value
against the type of its field. It runs only when the parse reported no error, and gives the
type of every value: `title: no` is the text `no`, and `loop: no` is refused, because a
boolean is written `true` or `false`.

### `LCL-S001` The version line is missing

The file does not start with `lcl:`, the version of the language.

| | |
|---|---|
| **Severity** | error |
| **Pass** | schema |
| **Fixture** | [fixture 20](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/20-missing-version) |
| **Since** | 2026-12-11 |

**Why.** A tool reads the version first, so it knows how to read the rest, and a document stays readable when the language changes.

```yaml
document:
  id: no-version
  title: A document without its version
```

```text
error LCL-S001 at 1:1: The file does not say its version of LCL. Add `lcl: 1.0` before `document`.
  fix: replace it with `lcl: 1.0\ndocument`
```

**What to do.** Add `lcl: 1.0` as the first line. The fix does it.

### `LCL-S002` The version of the language is not supported

The value of `lcl:` is a version this compiler does not read.

| | |
|---|---|
| **Severity** | error |
| **Pass** | schema |
| **Fixture** | None: the example below is the test |
| **Since** | 2026-12-11 |

**Why.** A document written for a later version may use what this compiler does not know.

```yaml
lcl: 2.0
document:
  id: future
  title: A later version
```

```text
error LCL-S002 at 1:6: This compiler reads LCL `1.0`, and the file is written in `2.0`.
```

**What to do.** Write a version this compiler reads, `1.0` today, or use a compiler that reads the later version.

### `LCL-S003` The version line is not the first key

`lcl:` is not the first key of the file. Comments may come before it, nothing else.

| | |
|---|---|
| **Severity** | error |
| **Pass** | schema |
| **Fixture** | None: the example below is the test |
| **Since** | 2026-12-11 |

**Why.** A tool reads the version before anything else, to know how to read the rest.

```yaml
document:
  id: late-version
  title: The version comes second
lcl: 1.0
```

```text
error LCL-S003 at 4:1: `lcl` is the first key of the file, so that a tool reads the version before the rest. Move it to the top.
```

**What to do.** Move `lcl:` to the first line. Comments may stay above it.

### `LCL-S004` A key is unknown

A key is not one the schema knows in this place.

| | |
|---|---|
| **Severity** | error |
| **Pass** | schema |
| **Fixture** | [fixture 21](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/21-unknown-key) |
| **Since** | 2026-12-11 |

**Why.** A misspelled key would otherwise be ignored without a word. The message proposes the nearest known key when one is close.

```xml
<?xml version="1.0" encoding="UTF-8"?>
<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">
  <document id="unknown-key" title="A misspelled key" langauge="en"/>
</lcl>
```

```text
error LCL-S004 at 3:55: `document` has no key `langauge`. Did you mean `language`?
  fix: replace it with `language`
```

A key that was renamed is named by its new name, with a fix, and the new key is not reported as missing as well. An image view named its file `asset` until every view backed by a file took `source`:

```yaml
lcl: 1.0
document:
  id: example
  title: An example
views:
  - id: screen
    kind: image
    asset: screen.png
```

```text
error LCL-S004 at 8:5: `view` has no key `asset`. The key is now `source`.
  fix: replace it with `source`
```

**What to do.** Correct the key, or remove it. When a known key is close, or the key was renamed, the message names it and the fix writes it.

### `LCL-S005` A required key is missing

A key that the schema requires is missing, such as the `id` of an entity.

| | |
|---|---|
| **Severity** | error |
| **Pass** | schema |
| **Fixture** | None: the example below is the test |
| **Since** | 2026-12-11 |

**Why.** A part without the keys it needs cannot be shown or referred to.

```yaml
lcl: 1.0
document:
  id: example
  title: An example
model:
  entities:
    - {title: An entity without its identifier}
```

```text
error LCL-S005 at 7:7: `id` is missing, and every entity needs it.
```

**What to do.** Add the key. An appearance on a canvas also needs one of `entity`, `relation` or `id`, to say what it shows. A story needs `scenes`, since a story without one plays nothing.

### `LCL-S006` A value has the wrong type

A value has the wrong type for its field, such as a list where a text is expected, or an empty list where items are needed, such as `requests: []` of a capture, which ends "and this list is empty".

| | |
|---|---|
| **Severity** | error |
| **Pass** | schema |
| **Fixture** | None: the example below is the test |
| **Since** | 2026-12-11 |

**Why.** Each field has one type, so a value means one thing ([design 3, contract 3](../architecture/designs/03-the-lcl-subset-of-yaml-and-the-language-fixtures.md#3-contracts)).

```yaml
lcl: 1.0
document:
  id: example
  title: An example
views:
  - id: board
    kind: canvas
    size: 1920
    appearances:
      - {id: label, shape: circle}
```

```text
error LCL-S006 at 8:11: `size` takes a size `[width, height]`, and `1920` is not one.
error LCL-S006 at 10:28: `shape` takes one of `rectangle`, `ellipse`, `diamond`, `text`, `line`, and `circle` is not one of them.
```

A list of points names the form it expects. The `via` of a connector takes one bend or more,
and fixture 144 writes a bend of one number:

```text
error[LCL-S006]: `via` takes bends `x,y ...`, two numbers each and one point or more, and `1600,180 40` is not one.
```

**What to do.** Write a value of the type the field takes ([design 3, contract 3](../architecture/designs/03-the-lcl-subset-of-yaml-and-the-language-fixtures.md#3-contracts)). The message names the type and, for a list of words, the words; a close word gets a fix.

### `LCL-S007` A value is missing its unit

A duration has no unit, such as `800` instead of `800ms`.

| | |
|---|---|
| **Severity** | error |
| **Pass** | schema |
| **Fixture** | [fixture 22](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/22-missing-unit) |
| **Since** | 2026-12-11 |

**Why.** `800` could be milliseconds or seconds; the unit removes the doubt ([design 3, contract 3](../architecture/designs/03-the-lcl-subset-of-yaml-and-the-language-fixtures.md#3-contracts)).

```yaml
lcl: 1.0
document:
  id: example
  title: An example
stories:
  - id: main
    scenes:
      - id: pause
        actions:
          - wait: 800
```

```text
error LCL-S007 at 10:19: `wait` takes a duration with its unit, and `800` has none. Write `800ms` for milliseconds or `800s` for seconds.
```

The message offers the two readings of the number, not one value written two ways, because which one the author meant is what is not certain. There is no fix for the same reason.

**What to do.** Add the unit: `ms` or `s` for a duration, `deg` for an angle.

### `LCL-S008` A unit is unknown

A duration or an angle has a unit the language does not know, such as `800sec`.

| | |
|---|---|
| **Severity** | error |
| **Pass** | schema |
| **Fixture** | None: the example below is the test |
| **Since** | 2026-12-11 |

**Why.** The units are few and fixed, so that `800ms` means the same in every document.

```yaml
lcl: 1.0
document:
  id: example
  title: An example
stories:
  - id: main
    scenes:
      - id: pause
        actions:
          - wait: 2sec
```

```text
error LCL-S008 at 10:19: `sec` is not a unit of a duration. Write `ms` or `s`.
```

**What to do.** Write the unit the field takes: `ms` or `s` for a duration, `deg` for an angle.

### `LCL-S009` A value is not an identifier

A value that names something is not an identifier: lowercase letters from a to z, digits and hyphens, starting with a letter.

| | |
|---|---|
| **Severity** | error |
| **Pass** | schema |
| **Fixture** | [fixture 23](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/23-invalid-identifier) |
| **Since** | 2026-12-11 |

**Why.** Identifiers are typed in references and in addresses, so they keep to letters every keyboard has ([design 3, decision 6](../architecture/designs/03-the-lcl-subset-of-yaml-and-the-language-fixtures.md)). The fix proposes the identifier without accents and in lowercase.

```xml
<?xml version="1.0" encoding="UTF-8"?>
<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">
  <document id="rede-local" title="Como um pacote atravessa a rede"/>
  <model>
    <entities>
      <entity id="Introdução" title="Introdução à rede"/>
    </entities>
  </model>
</lcl>
```

```text
error LCL-S009 at 6:19: `Introdução` is not an identifier. An identifier has lowercase letters from a to z, digits and hyphens, and starts with a letter. Write `introducao`.
  fix: replace it with `introducao`
```

**What to do.** Write the identifier in lowercase letters from a to z, digits and hyphens. When one can be made from the text, by removing accents and joining words with hyphens, the fix writes it.

### `LCL-S010` A boolean is not true or false

A field that takes `true` or `false` holds another word, such as `yes`.

| | |
|---|---|
| **Severity** | error |
| **Pass** | schema |
| **Fixture** | [fixture 24](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/24-boolean-spelling) |
| **Since** | 2026-12-11 |

**Why.** YAML 1.1 read `yes`, `no`, `on` and `off` as booleans and YAML 1.2 does not, so the same file meant two things. LCL accepts only `true` and `false`.

```yaml
lcl: 1.0
document:
  id: example
  title: An example
stories:
  - id: main
    loop: yes
    scenes: []
```

```text
error LCL-S010 at 7:11: `loop` takes `true` or `false`, and `yes` is neither.
  fix: replace it with `true`
```

**What to do.** Write `true` or `false`. The fix replaces `yes` and `on` with `true`, and `no` and `off` with `false`.

### `LCL-S011` No installed plugin declares an extension

The document holds data under `ext:` for a plugin that no installed plugin declares.

| | |
|---|---|
| **Severity** | warning |
| **Pass** | schema |
| **Fixture** | [fixture 12](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/valid/12-extension-namespace) |
| **Since** | 2026-12-11 |

**Why.** The data is kept as written and not checked, so a document opens in a studio without the plugin and loses nothing.

```yaml
lcl: 1.0
document:
  id: example
  title: An example
ext:
  acme-review:
    reviewer: Ana
```

```text
warning LCL-S011 at 6:3: No installed plugin declares `acme-review`, so its data is kept and not checked.
```

**What to do.** Install the plugin that declares the name to have its data checked. Without it, the data stays in the file as written.

### `LCL-S012` A color was read as a comment

A color field is empty because its value, written `#1F6FEB` without quotes, was read as a comment.

| | |
|---|---|
| **Severity** | error |
| **Pass** | schema |
| **Fixture** | [fixture 25](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/25-color-read-as-comment) |
| **Since** | 2026-12-11 |

**Why.** After a space, `#` starts a comment in YAML. The parser keeps the comment, so the schema can say why the field is empty instead of only that it is.

```yaml
lcl: 1.0
document:
  id: example
  title: An example
views:
  - id: board
    kind: canvas
    appearances:
      - id: box
        shape: rectangle
        fill: #1F6FEB
```

```text
error LCL-S012 at 11:15: `fill` has no value: after a space, `#` starts a comment, so `#1F6FEB` was read as a comment. Quote the color.
  fix: replace it with `"#1F6FEB"`
```

**What to do.** Quote the color: `fill: "#1F6FEB"`. The fix does it.

### `LCL-S013` A group has a key that a group may not have

An appearance with `members` is a group, and it has a key that only an appearance drawn on its own has, a frame that is not a rectangle, or the place of a container without its size, or its size without its place.

| | |
|---|---|
| **Severity** | error |
| **Pass** | schema |
| **Fixture** | [fixture 36](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/36-group-key-refused), [fixture 148](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/148-a-container-without-its-size) |
| **Since** | 2026-12-11; the container on 2026-12-14 |

**Why.** A group takes its place and its size from its members, so `entity`, `rotate`, `from`, `to` and the other keys of a drawn appearance would say something its members already say, and could contradict them. A group keeps `id`, `members`, `locked`, and the keys of its frame: `shape`, which is `rectangle`, `stroke`, `stroke-width` and `fill`. A container is a group with a frame of its own: it writes `at` and `size` together, the place and the size of its frame, and `text`, its title ([design 11](../architecture/designs/11-structure-on-the-canvas.md)). A place alone would leave the frame without a size, and a size alone without a place.

```yaml
lcl: 1.0
document:
  id: example
  title: An example
model:
  entities:
    - id: transport
    - id: network
views:
  - id: stack
    kind: canvas
    appearances:
      - {entity: transport, shape: rectangle, at: [100, 100], size: [300, 80]}
      - {entity: network, shape: rectangle, at: [100, 200], size: [300, 80]}
      - {id: layers, members: [transport, network], at: [80, 80], shape: ellipse}
```

```text
error LCL-S013 at 15:53: A container takes its place and its size together, so a group with `at` needs `size` too. Give it `size`, or remove `at` to take its bounds from its members.
error LCL-S013 at 15:74: The frame of a group is a rectangle, so its `shape` cannot be `ellipse`.
  fix: replace it with `rectangle`
```

**What to do.** Remove the key, or give it to the members. For a container, give it both `at` and `size`, or neither. For the frame, write `shape: rectangle`, as the fix does, or leave `shape` out for a group without a frame.

### `LCL-S014` A color is not a color of the theme

A color field holds a word that is not one of the colors of the theme, such as `grey`.

| | |
|---|---|
| **Severity** | error |
| **Pass** | schema |
| **Fixture** | [fixture 42](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/42-color-not-of-the-theme) |
| **Since** | 2026-12-11 |

**Why.** A color is a quoted hexadecimal or one of twelve words of the theme, which the player draws in the colors of the current theme: `foreground`, `background`, `muted`, `accent`, and the categorical palette `blue`, `orange`, `teal`, `vermilion`, `purple`, `sky`, `yellow` and `gray` ([`libraries/themes/colors.json`](https://github.com/ortisun/lonely-chart/tree/develop/libraries/themes/colors.json)). Any other word would reach the drawing as written, where the browser draws nothing for it. A hexadecimal color has no second form, such as `rgb(...)`, so a plain word is never a color of CSS by accident ([design 3, question 4](../architecture/designs/03-the-lcl-subset-of-yaml-and-the-language-fixtures.md)).

```yaml
lcl: 1.0
document:
  id: example
  title: An example
views:
  - id: board
    kind: canvas
    appearances:
      - {id: box, shape: rectangle, stroke: grey}
```

```text
error LCL-S014 at 9:45: `stroke` takes a color, and `grey` is not a color of the theme. Write a quoted hexadecimal color such as `"#6B7280"`, one of `foreground`, `background`, `muted`, `accent`, `blue`, `orange`, `teal`, `vermilion`, `purple`, `sky`, `yellow`, `gray`, or a shade of a color of the palette, `faint-`, `pale-`, `soft-` or `deep-` before it, such as `pale-blue`.
```

**What to do.** Write one of the words, such as `gray`, or a quoted hexadecimal color, such as `"#6B7280"`. There is no fix, because the color meant is not certain.

### `LCL-S015` An expression in a list is split by a comma

An element of a list `[...]` starts with `=` and opens a parenthesis that it does not close, because a comma inside the expression ended the element.

| | |
|---|---|
| **Severity** | error |
| **Pass** | schema |
| **Fixture** | [fixture 43](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/43-expression-split-by-a-comma) |
| **Since** | 2026-12-11 |

**Why.** In a flow list a comma ends an element, so `[=max(width, 120), 490]` is three elements, `=max(width`, `120)` and `490`. Without this diagnostic the field would only say that it takes two numbers and has three. A quoted expression is still an expression, because the field, not the spelling, decides the type ([design 3, decision 8](../architecture/designs/03-the-lcl-subset-of-yaml-and-the-language-fixtures.md)).

```yaml
lcl: 1.0
document:
  id: example
  title: An example
views:
  - id: board
    kind: canvas
    appearances:
      - {id: box, shape: rectangle, at: [=max(400, 120), 490]}
```

```text
error LCL-S015 at 9:42: `=max(400` opens a parenthesis that it does not close: in a list, a comma ends an element, so the expression was split. Quote the expression, as `"=max(400, 120)"`.
```

**What to do.** Quote the expression, as the message writes it: `at: ["=max(400, 120)", 490]`. When the parenthesis is never closed, close it as well. Only YAML gives this code: in XML a comma inside the parentheses of a function belongs to the expression, so `at="=max(400, 120), 490"` is a point of two numbers.

### `LCL-S016` A view that is not a canvas asks for a layout

A Mermaid or an image view writes `layout`, which only a canvas view takes.

| | |
|---|---|
| **Severity** | error |
| **Pass** | schema |
| **Fixture** | [fixture 57](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/57-layout-on-a-mermaid-view) |
| **Since** | 2026-12-12 |

**Why.** `layout` names the direction in which the compiler arranges the boxes of a canvas
view that write no `at` ([design 8](../architecture/designs/08-automatic-layout.md)). A
Mermaid view is laid out by Mermaid from its source, and an image is drawn as it is, so the
key would do nothing. A key that does nothing is an error, never ignored, and this one has
its own code because an author who writes it expects the view to be arranged, and the message
says why it is not.

```yaml
lcl: 1.0
document:
  id: example
  title: An example
views:
  - id: photo
    kind: image
    source: photo.png
    layout: right
```

```text
error LCL-S016 at 9:5: `layout` arranges the appearances of a canvas view, and this view is not a canvas: Mermaid lays out its own source, and an image is drawn as it is. Remove `layout`, or make the view a canvas.
```

**What to do.** Remove `layout`. To have the compiler arrange boxes, draw them in a canvas
view: `kind: canvas`, with `appearances` that write no `at`. A Mermaid flowchart sets its own
direction in its source, as `flowchart LR`.

### `LCL-S017` An asset is drawn with a key that does not fit it

An appearance drawn by an `asset` also writes `shape`, `fill`, `from`, `to`, `connector`,
`line`, `head`, `tail`, `via`, `from-side`, `to-side` or `relation`.

| | |
|---|---|
| **Severity** | error |
| **Pass** | schema |
| **Fixture** | [fixture 62](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/62-asset-drawn-twice) |
| **Since** | 2026-12-12 |

**Why.** The drawing of an asset is the look of its box ([decision record 35](../architecture/decisions/0035-a-document-places-an-asset-of-an-imported-set.md)):
it replaces the `shape`, it decides which of its paths are filled, and it is fitted into a
box, so the ends of a line, a connector and the style of a line mean nothing for it. A relation is drawn as a line
between two boxes, which a drawing cannot be. Each key would do nothing or contradict the
drawing, and a key that does nothing is an error, never ignored.

```yaml
lcl: 1.0
document:
  id: example
  title: An example
imports:
  - assets: lonely-chart/shapes
    version: 0.1.0
views:
  - id: board
    kind: canvas
    appearances:
      - {id: store, asset: shapes.cylinder, shape: ellipse, at: [100, 100]}
      - {id: page, asset: shapes.page, fill: "#ffffff", at: [400, 100]}
```

```text
error LCL-S017 at 12:45: An appearance is drawn by its `shape` or by an `asset`, not both. Remove one.
error LCL-S017 at 13:40: The drawing of an asset decides what it fills, so it has no `fill`. Use `stroke` for its color.
```

**What to do.** Keep the `asset` and remove the other key, or remove the `asset` to draw the
box with its `shape`. Color a drawing with `stroke`, a hexadecimal or a word of the theme
such as `accent`. To draw an asset beside a relation, give it an appearance of its own with
its own `id`.

### `LCL-S018` An import names more than one thing

An entry of `imports` writes two of `library`, `theme` and `assets`.

| | |
|---|---|
| **Severity** | error |
| **Pass** | schema |
| **Fixture** | [fixture 62](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/62-asset-drawn-twice) |
| **Since** | 2026-12-12 |

**Why.** An import brings one library, one theme or one asset set, under one version and one
alias. With two names, the version and the alias would belong to both, and a reference
`alias.name` could not say which one it means.

```yaml
lcl: 1.0
document:
  id: example
  title: An example
imports:
  - library: lonely-chart/networking
    assets: lonely-chart/annotations
    version: 0.1.0
```

```text
error LCL-S018 at 7:5: An import brings one thing, and this one names `library` and `assets`. Write one import for `library` and another for each of the others.
```

**What to do.** Split the entry in two, each with its own `version`:
`- {library: lonely-chart/networking, version: 0.1.0}` and
`- {assets: lonely-chart/annotations, version: 0.1.0}`.

### `LCL-S030` A path of evidence is not a plain path inside the repository

The `path` of a record of evidence, or the `root` of a repository, is not a relative path written plainly: it starts or ends with `/`, has an empty part, a `.` or `..` part, a `\`, a drive such as `C:` in its first part, or a control character or a character that hides or reorders text.

| | |
|---|---|
| **Severity** | error |
| **Pass** | schema |
| **Fixture** | [fixture 99](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/99-evidence-places) |
| **Since** | 2026-12-12 |

**Why.** A reviewer opens the file a record points at, and a later command reads it in the repository. A path that climbs out of the repository, or starts from the root of a machine, could point at a file outside it; a hidden character could make two paths look the same. Spaces and characters outside ASCII are kept as written, with no normalization, since Git tells names apart byte by byte ([decision record 32](../architecture/decisions/0032-a-story-cites-its-evidence-in-the-document.md)).

```yaml
lcl: 1.0
document:
  id: example
  title: An example
repositories:
  - id: platform
    revision: 076d833c88aebe2da6ed245dddd7b36daf2badcd
evidence:
  - id: capture-evidence
    kind: source
    claim: source-backed
    repository: platform
    path: ../secrets/payments.ts
    symbol: capturePayment
model:
  entities:
    - {id: capture, evidence: [capture-evidence]}
```

```text
error LCL-S030 at 13:11: `path` takes a path inside the repository, relative to its root, and `../secrets/payments.ts` has a `.` or `..` part.
```

**What to do.** Write the path from the root of the repository, or from its `root` when it has one, with its parts joined by `/`. When the only problem is a `\` or a `/` at an end, the fix gives the path written plainly.

### `LCL-S031` A revision is not the full hash of a commit

The `revision` of a repository or of a record, or its `stale`, is not 40 or 64 lowercase hexadecimal characters: a branch, a tag or a short hash.

| | |
|---|---|
| **Severity** | error |
| **Pass** | schema |
| **Fixture** | [fixture 99](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/99-evidence-places) |
| **Since** | 2026-12-12 |

**Why.** A branch moves and a short hash can come to name two commits, so a reviewer could open other code than the code the claim was read in. A full hash names one commit for good. A hash in capitals is the same commit written otherwise; the fix writes it in lowercase ([decision record 32](../architecture/decisions/0032-a-story-cites-its-evidence-in-the-document.md)).

```yaml
lcl: 1.0
document:
  id: example
  title: An example
repositories:
  - id: platform
    revision: main
```

```text
error LCL-S031 at 7:15: `revision` takes the full hash of a commit, 40 or 64 lowercase hexadecimal characters, and `main` is not the full hash of a commit. A branch moves and a short hash can come to name another commit, so a reviewer could open other code.
```

**What to do.** Write the full hash of the commit, as `git rev-parse HEAD` prints it in the repository.

### `LCL-S032` Lines are not a range of lines from 1

The `lines` of a record are not `[first, last]` with two whole numbers from 1 and the first not after the last.

| | |
|---|---|
| **Severity** | error |
| **Pass** | schema |
| **Fixture** | [fixture 99](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/99-evidence-places) |
| **Since** | 2026-12-12 |

**Why.** Lines locate a claim inside a file: `1.5`, `0` or a range backwards locate nothing. A range written backwards has a fix, the same two numbers in order.

```yaml
lcl: 1.0
document:
  id: example
  title: An example
repositories:
  - id: platform
    revision: 076d833c88aebe2da6ed245dddd7b36daf2badcd
evidence:
  - id: capture-evidence
    kind: source
    claim: source-backed
    repository: platform
    path: src/payments.ts
    symbol: capturePayment
    lines: [65, 58]
model:
  entities:
    - {id: capture, evidence: [capture-evidence]}
```

```text
error LCL-S032 at 15:12: `lines` takes `[first, last]`, whole numbers of lines from 1 with the first not after the last, and the first, 65, is after the last, 58.
  fix: replace it with `[58, 65]`
```

**What to do.** Write the first and the last line of the symbol, counted from 1, as an editor shows them.

### `LCL-S033` An operation is not a method and a path

The `operation` of a record of the kind `interface` is not a method of OpenAPI in capitals, one space, and a path from `/` with no space.

| | |
|---|---|
| **Severity** | error |
| **Pass** | schema |
| **Fixture** | [fixture 99](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/99-evidence-places) |
| **Since** | 2026-12-12 |

**Why.** An operation names one entry of an interface description, such as `POST /payments/{id}/capture`, written as the description writes it, so a later command finds it there. A method in lowercase has a fix, the same method in capitals.

```yaml
lcl: 1.0
document:
  id: example
  title: An example
repositories:
  - id: platform
    revision: 076d833c88aebe2da6ed245dddd7b36daf2badcd
evidence:
  - id: capture-evidence
    kind: interface
    claim: documented
    repository: platform
    path: openapi.json
    operation: post /payments/{id}/capture
model:
  entities:
    - {id: capture, evidence: [capture-evidence]}
```

```text
error LCL-S033 at 14:16: `operation` takes a method in capitals, one space and a path from `/`, such as `POST /payments`, and `post /payments/{id}/capture` is not one. The methods are `GET`, `PUT`, `POST`, `DELETE`, `OPTIONS`, `HEAD`, `PATCH`, `TRACE`.
  fix: replace it with `POST /payments/{id}/capture`
```

**What to do.** Write the method in capitals, one of `GET`, `PUT`, `POST`, `DELETE`, `OPTIONS`, `HEAD`, `PATCH` and `TRACE`, then the path as the description writes it.

### `LCL-S034` The address of a repository is not a plain https address

The `url` of a repository is not an `https` address with a host, or it holds a user name or a password, a query, a fragment, a space or a control character.

| | |
|---|---|
| **Severity** | error |
| **Pass** | schema |
| **Fixture** | [fixture 99](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/99-evidence-places) |
| **Since** | 2026-12-12 |

**Why.** The address travels in every copy of the story, its plan, its bundle and its offline file, and a player builds links from it. A token in the address would be published with the story; a scheme other than `https`, such as `javascript:`, could run code when a reviewer opens it; a query or a fragment would change what a link opens.

```yaml
lcl: 1.0
document:
  id: example
  title: An example
repositories:
  - id: platform
    revision: 076d833c88aebe2da6ed245dddd7b36daf2badcd
    url: https://ghp_token@github.com/acme/platform
```

```text
error LCL-S034 at 8:10: `url` takes the `https` address of the repository's home page, and `https://ghp_token@github.com/acme/platfo…` has a user name or a password, which would travel in every copy of the story.
```

**What to do.** Write the address of the repository's home page, such as `https://github.com/acme/platform`, with no credentials. A private repository needs no token in the story: the reviewer signs in to the host.

### `LCL-S035` A symbol is not names joined by dots

The `symbol` of a record of the kind `source` is not names joined by `.`, each a letter, `_`, `$` or `#` followed by letters, digits, `_` or `$`.

| | |
|---|---|
| **Severity** | error |
| **Pass** | schema |
| **Fixture** | [fixture 99](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/99-evidence-places) |
| **Since** | 2026-12-12 |

**Why.** A symbol names one declaration of the file, such as `capturePayment` or `PaymentStore.save`, so a later command can find it and say when it moved or vanished. A space, a call or an empty name cannot name a declaration. Two declarations with the same name are told apart by `lines`.

```yaml
lcl: 1.0
document:
  id: example
  title: An example
repositories:
  - id: platform
    revision: 076d833c88aebe2da6ed245dddd7b36daf2badcd
evidence:
  - id: capture-evidence
    kind: source
    claim: source-backed
    repository: platform
    path: src/payments.ts
    symbol: capture payment
model:
  entities:
    - {id: capture, evidence: [capture-evidence]}
```

```text
error LCL-S035 at 14:13: `symbol` takes names joined by `.`, such as `PaymentStore.save`, each a letter, `_`, `$` or `#` followed by letters, digits, `_` or `$`, and `capture payment` is not one.
```

**What to do.** Write the name of the declaration, and of the class or the object it belongs to, joined by `.`.

### `LCL-S040` An expression cannot be read

A value that starts with `=` is not an expression the compiler can read: a parenthesis is left open, an operator has no value after it, two values follow each other with no operator, a comparison is chained, it nests deeper than 32 levels or holds more than 1,000 numbers, names and signs, or the expression reads a property of a part.

| | |
|---|---|
| **Severity** | error |
| **Pass** | schema |
| **Fixture** | [fixture 110](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/110-expression-cannot-be-read) |
| **Since** | 2026-12-12 |

**Why.** The player evaluates an expression at every frame from the tree the compiler writes into the plan, so an expression the compiler cannot read would leave its part with no value. In this version an expression reads numbers and signals; reading the property of a part, such as `origin.x`, is not built, and the message says so rather than reading nothing.

```xml
<?xml version="1.0" encoding="UTF-8"?>
<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">
  <document id="example" title="An example"/>
  <model>
    <signals>
      <signal id="h" initial="1"/>
      <signal id="slope" value="=h * (2 + h"/>
    </signals>
  </model>
</lcl>
```

```text
error LCL-S040 at 7:38: `(` is not closed. Close it with `)`.
```

**What to do.** Do what the message says at the place it points to: close the parenthesis, write the missing value or operator, or declare a signal for a value the expression meant to read. The [reference of expressions](expressions.md) gives every operator and function.

## Resolution: `LCL-R`

The resolution pass collects the identifiers of the document, finds each imported library,
reports an identifier that names two things, binds each reference to what it names, and
checks each path. It runs only when the parse and the schema reported no error. A path is
refused for its shape before any file is read; with the folder of the document, the pass
also checks that the file is there. A library is found among the official ones the
compiler holds, so an import reads no file
([Use a component from a library](../guide/language/use-a-library.md)). The pass then reads
the file of each Mermaid view, at most 1 MiB, and checks that each appearance names a part
of it (`LCL-R033` to `LCL-R042`,
[Draw a view from a Mermaid file](../guide/language/draw-a-view-from-a-mermaid-file.md)).

### `LCL-R001` A reference names nothing

A reference names nothing in the document.

| | |
|---|---|
| **Severity** | error |
| **Pass** | resolution |
| **Fixture** | [fixture 26](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/26-dangling-reference) |
| **Since** | 2026-12-11 |

**Why.** A reference that names nothing would show nothing at play time. The message proposes the nearest identifier when one is close.

```yaml
lcl: 1.0
document:
  id: example
  title: An example
model:
  entities:
    - {id: validation, title: Validate payment}
stories:
  - id: main
    scenes:
      - id: overview
        actions:
          - reveal: validaton
```

```text
error LCL-R001 at 13:21: Nothing in this document is named `validaton`. Did you mean `validation`?
  fix: replace it with `validation`
```

```yaml
lcl: 1.0
document:
  id: example
  title: An example
model:
  entities:
    - {id: validation, title: Validate payment}
stories:
  - id: main
    scenes:
      - id: overview
        view: validation
```

```text
error LCL-R001 at 12:15: `validation` names an entity, and `view` takes a view.
```

A component of an imported library is named with the alias of its import, as `networking.packet`. When the library has no such component, or no import has that alias, the message says which part is wrong:

```yaml
lcl: 1.0
document:
  id: example
  title: An example
imports:
  - library: lonely-chart/networking
    version: 0.1.0
model:
  entities:
    - {id: message, component: networking.pakcet}
```

```text
error LCL-R001 at 10:32: The library imported as `networking` has no component `pakcet`. Did you mean `packet`?
  fix: replace it with `networking.packet`
```

```yaml
lcl: 1.0
document:
  id: example
  title: An example
imports:
  - library: lonely-chart/networking
    version: 0.1.0
    as: net
model:
  entities:
    - {id: message, component: networking.packet}
```

```text
error LCL-R001 at 11:32: No import of this document is named `networking`. Did you mean `net`?
  fix: replace it with `net.packet`
```

**What to do.** Correct the reference, or define what it names. When an identifier of the right kind is close, the message names it and the fix writes it. When the reference names a thing of another kind, the message says which kind the field takes. For a component of a library, write the alias the import gives, then a component the library has: [the libraries](libraries.md) lists them.

### `LCL-R002` An identifier names two things

An identifier names two things.

| | |
|---|---|
| **Severity** | error |
| **Pass** | resolution |
| **Fixture** | [fixture 27](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/27-duplicate-identifier) |
| **Since** | 2026-12-11 |

**Why.** Identifiers are global in a document, so a reference has one meaning. A document and the generated layers it reads share one set of identifiers, so an object of the author's own may not take a generated identifier. The same code is given for a layer named twice under `generated` and for an object overridden twice, whose changes belong in one override ([decision record 34](../architecture/decisions/0034-an-authors-document-reads-a-generated-layer-and-overrides-it-by-id.md)).

```yaml
lcl: 1.0
document:
  id: example
  title: An example
model:
  entities:
    - {id: overview, title: System overview}
stories:
  - id: main
    scenes:
      - id: overview
```

```text
error LCL-R002 at 11:13: The identifier `overview` already names an entity. Give this scene another identifier.
  related at 7:12: The entity `overview` is here.
```

**What to do.** Give one of the two things another identifier, and update the references to it. A reference to an identifier used twice is not reported until it is corrected, because it cannot be bound. The alias of an import is an identifier too, so two imports under one alias, or an entity named like an alias, give this code; give the import another alias with `as`.

### `LCL-R003` A path leaves the package

A path leaves the folder of the package, with `..` or as an absolute path: the `source` of a view, or the `image` of a capture. In a generated layer, a path is read from the story's folder, the parent of `generated/`.

| | |
|---|---|
| **Severity** | error |
| **Pass** | resolution |
| **Fixture** | [fixture 28](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/28-path-outside-package) |
| **Since** | 2026-12-11 |

**Why.** A document must not read files outside its package: a shared story could otherwise read the files of the person who opens it.

```yaml
lcl: 1.0
document:
  id: example
  title: An example
views:
  - id: flow
    kind: mermaid
    source: ../../secrets/payment.mmd
  - id: screen
    kind: image
    source: /etc/hosts
```

```text
error LCL-R003 at 8:13: `../../secrets/payment.mmd` leaves the package. A path is relative to the document's folder and stays inside it.
error LCL-R003 at 11:13: `/etc/hosts` is an absolute path. A path is relative to the document's folder and stays inside it.
```

**What to do.** Copy the file into the folder of the document, or a folder under it, and write the path from there.

### `LCL-R004` A file is not found

A path names a file that does not exist in the package: the `source` of a view, or the `image` of a capture, whose picture `explore --capture` writes into `generated/captures/`.

| | |
|---|---|
| **Severity** | error |
| **Pass** | resolution |
| **Fixture** | None: the example below is the test |
| **Since** | 2026-12-11 |

**Why.** A view whose file is missing would show nothing. The compiler reads no file itself: the command line gives it the folder of the document, and a browser the files it holds, so the same check runs in both.

```yaml
lcl: 1.0
document:
  id: example
  title: An example
views:
  - id: flow
    kind: mermaid
    source: diagrams/payment.mmd
```

```text
error LCL-R004 at 8:13: The package has no file `diagrams/payment.mmd`. Check the path, which is relative to the document's folder.
```

**What to do.** Correct the path, or add the file to the package. The command line checks the folder of the document; an example on this page is compiled alone, in an empty folder.

### `LCL-R005` An import names a library that does not exist

An import names a library that is not among the official libraries the compiler holds, or a library of your own that the story's folder does not hold.

| | |
|---|---|
| **Severity** | error |
| **Pass** | resolution |
| **Fixture** | [fixture 32](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/32-unknown-library) |
| **Since** | 2026-12-11 |

**Why.** A component of a library that is not there would have no states to show. The official libraries are compiled into the compiler, so the answer is the same on the command line and in a browser, and no file is read to find one ([decision record 12](../architecture/decisions/0012-an-import-resolves-to-an-official-library-compiled-into-the-compiler.md)). A library of your own, named `<owner>/<name>` with an owner other than `lonely-chart`, is looked for in one place only, the story's folder at `libraries/<owner>/<name>/library.lcl.xml`, or `library.lcl` in YAML, so that the story finds the same library on every machine and in its bundle ([decision record 31](../architecture/decisions/0031-a-library-of-the-authors-own-lives-in-the-storys-folder.md)).

```yaml
lcl: 1.0
document:
  id: example
  title: An example
imports:
  - library: lonely-chart/netwrking
    version: 0.1.0
model:
  entities:
    - {id: message, component: networking.packet}
```

```text
error LCL-R005 at 6:14: There is no library `lonely-chart/netwrking`. Did you mean `lonely-chart/networking`?
  fix: replace it with `lonely-chart/networking`
```

When no name is close, the message lists the official libraries:

```yaml
lcl: 1.0
document:
  id: example
  title: An example
imports:
  - library: databases
    version: 1.0.0
```

```text
error LCL-R005 at 6:14: There is no library `databases`. The libraries are `lonely-chart/kubernetes` and `lonely-chart/networking`.
```

A library of your own names the file it was looked for in ([fixture 93](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/93-own-library-missing)):

```yaml
lcl: 1.0
document:
  id: example
  title: An example
imports:
  - library: acme/databases
    version: 1.0.0
```

```text
error LCL-R005 at 6:14: There is no library `acme/databases`: the story's folder holds no `libraries/acme/databases/library.lcl.xml`, nor `libraries/acme/databases/library.lcl` in YAML. Unpack the library's bundle into the folder with `lonely-chart unpack`, or write the library there.
```

**What to do.** Correct the name; the fix writes the closest official one. For a library of your own, put its file where the message says: `lonely-chart unpack <library>.lcpkg <story folder>` writes it there ([Make and share a library of your own](../guide/libraries/make-and-share-a-library.md)). A reference through the alias of an import that names no library is not reported until the import is corrected, because it cannot be bound.

### `LCL-R006` The version an import asks for is not available

An import asks for a version that the library the compiler holds, or the library of your own in the story's folder, does not satisfy.

| | |
|---|---|
| **Severity** | error |
| **Pass** | resolution |
| **Fixture** | [fixture 33](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/33-library-version-not-available) |
| **Since** | 2026-12-11 |

**Why.** A library changes between versions, and a document was written for one. The version of an import follows the rules of Semantic Versioning for a caret requirement: the library must have the same major version, the same minor version while the major is 0, and be no older than asked. A newer patch or minor version keeps the components and states the document uses; another major version, or another minor version before 1.0.0, may remove them.

```yaml
lcl: 1.0
document:
  id: example
  title: An example
imports:
  - library: lonely-chart/networking
    version: 0.2.0
```

```text
error LCL-R006 at 7:14: `lonely-chart/networking` 0.2.0 is not available: the library is at version 0.1.1. Ask for `0.1.1`, and check the library's history for what changed.
```

**What to do.** Ask for the version the message names, then check the document against the library's history in its README: a component or a state the document uses may differ. For a library of your own, the message says `the library in the story's folder is at version …`, and you may instead unpack the version the story was written for. There is no fix, because an older version may lack what the document was written for.

### `LCL-R007` A group holds what its view does not show

A member of a group names an appearance that the view of the group does not show.

| | |
|---|---|
| **Severity** | error |
| **Pass** | resolution |
| **Fixture** | [fixture 37](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/37-member-outside-the-view) |
| **Since** | 2026-12-11 |

**Why.** A group is drawn and moved in its view, from the places of its members there. A member shown only in another view has no place in this one, so the group could not frame it or move it.

```yaml
lcl: 1.0
document:
  id: example
  title: An example
model:
  entities:
    - id: transport
    - id: network
views:
  - id: upper
    kind: canvas
    appearances:
      - {entity: transport, shape: rectangle, at: [100, 100], size: [300, 80]}
  - id: lower
    kind: canvas
    appearances:
      - {entity: network, shape: rectangle, at: [100, 200], size: [300, 80]}
      - {id: layers, members: [network, transport]}
```

```text
error LCL-R007 at 18:41: The view `lower` does not show `transport`, so its group `layers` cannot hold it. A group holds appearances of its own view.
```

**What to do.** Show the member in the view of the group, or remove it from `members`. A member is written by the name it has in the view: its `id`, otherwise its entity, otherwise its relation, never `view/name` of another view.

The codes `LCL-R020` to `LCL-R032` come from bundles, the `.lcpkg` archives that carry a
story to another machine ([Move a story to another machine](../guide/language/move-a-story-to-another-machine.md)).
`validate`, `build` and `unpack` check a bundle whole, in memory, before its document is
compiled or a file is written, and print each refusal with the entry it is about; `build
--package` gives the same codes for the files it would pack. They name an entry of the
archive, not a line, so they have no example in YAML.

### `LCL-R020` An archive is not of the form a bundle allows

The archive is not a ZIP of the one strict form that `build --package` writes: its records are not where that form puts them, or an entry uses something the form leaves out.

| | |
|---|---|
| **Severity** | error |
| **Pass** | resolution |
| **Fixture** | None: the test `an_archive_of_another_form_is_refused` and `an_entry_outside_the_strict_form_is_refused` in [`crates/lcl-package/tests/hostile.rs`](https://github.com/ortisun/lonely-chart/blob/develop/crates/lcl-package/tests/hostile.rs) |
| **Since** | 2026-12-12 |

**Why.** Two programs that read one ZIP differently can be shown two different contents, and archive readers have been tricked this way before. The reader accepts only the form the writer gives: entries back to back from the first byte, the central directory right after them, the end record as the last 22 bytes, stored or deflate, a local header equal to its entry of the directory, a correct CRC-32, and no encryption, data descriptor, extra field, comment, second disk or ZIP64. Everything else is refused by name rather than guessed at.

```text
error[LCL-R020]: The archive is not a bundle that this version reads: its end record is not its last 22 bytes: it has a comment, trailing data, or is not a ZIP. Write it again with `lonely-chart build --package`.
  --> r020.lcpkg
```

**What to do.** Write the bundle again with `lonely-chart build --package` from its document. A bundle made or changed by another archiver is refused even when its files are right, because its form is not the strict one.

### `LCL-R021` An entry of a bundle has a name a bundle refuses

The name of an entry, or the `source` of a view being packed, is not a path that every operating system reads the same way.

| | |
|---|---|
| **Severity** | error |
| **Pass** | resolution |
| **Fixture** | None: the test `a_name_that_leaves_or_tricks_the_folder_is_refused` in [`crates/lcl-package/tests/hostile.rs`](https://github.com/ortisun/lonely-chart/blob/develop/crates/lcl-package/tests/hostile.rs) |
| **Since** | 2026-12-12 |

**Why.** A name such as `../outside.mmd`, `C:/x`, `a\b`, `con.png` or one with a letter outside ASCII is read differently by different systems, and on some it writes outside the folder a bundle is unpacked into. A path of a bundle is an allowlist: parts of ASCII letters, digits, `.`, `_` and `-`, none starting or ending with `.`, joined by `/`, at most 8 levels and 240 bytes, and no name Windows keeps for a device.

```text
error[LCL-R021]: The entry `../outside.mmd` has a name a bundle refuses: its part `..` starts or ends with `.`.
  --> r021.lcpkg: ../outside.mmd
```

**What to do.** Rename the file and the `source` that names it with letters, digits, `.`, `_` and `-`, then pack again.

### `LCL-R022` An entry of a bundle is not a regular file

An entry of the archive is marked as a symbolic link, a folder or a special file.

| | |
|---|---|
| **Severity** | error |
| **Pass** | resolution |
| **Fixture** | None: the test `an_entry_that_is_not_a_regular_file_is_refused` in [`crates/lcl-package/tests/hostile.rs`](https://github.com/ortisun/lonely-chart/blob/develop/crates/lcl-package/tests/hostile.rs) |
| **Since** | 2026-12-12 |

**Why.** A link unpacked from an archive can point anywhere on the machine, and a file written through it later lands there. A bundle holds regular files only, and the attributes of an archive are never applied to what is written.

```text
error[LCL-R022]: The archive is refused: the entry `diagrams/link.mmd` is a symbolic link, not a regular file.
  --> r022.lcpkg
```

**What to do.** Write the bundle again with `lonely-chart build --package`, which packs only regular files.

### `LCL-R023` Two entries of a bundle collide

Two entries have the same name, names that differ only in case, or one is a file where the other needs a folder. When packing, a view names `document.lcl.xml`, `document.lcl` or `manifest.yaml`, the names a bundle keeps for its own files, or the story's folder holds a library or a generated layer in both spellings, `.lcl.xml` and `.lcl`, which a bundle would carry as one file.

| | |
|---|---|
| **Severity** | error |
| **Pass** | resolution |
| **Fixture** | None: the test `entries_that_collide_are_refused` in [`crates/lcl-package/tests/hostile.rs`](https://github.com/ortisun/lonely-chart/blob/develop/crates/lcl-package/tests/hostile.rs) |
| **Since** | 2026-12-12 |

**Why.** On a system that ignores case, two names that differ only in case are one file, and which content wins depends on the order of writing. A reader that took the first and an unpacker that took the last would show two different stories.

```text
error[LCL-R023]: The entries `diagrams/payment.mmd` and `Diagrams/Payment.mmd` collide: names that differ only in case. A bundle holds each file once.
  --> r023.lcpkg: Diagrams/Payment.mmd
```

**What to do.** Write the bundle again from its document; give two files names that differ by more than case.

### `LCL-R024` A bundle passes a limit

The archive, an entry, all entries together, or the growth of an entry when inflated passes a limit of a bundle.

| | |
|---|---|
| **Severity** | error |
| **Pass** | resolution |
| **Fixture** | None: the test `an_archive_past_a_limit_is_refused` in [`crates/lcl-package/tests/hostile.rs`](https://github.com/ortisun/lonely-chart/blob/develop/crates/lcl-package/tests/hostile.rs) |
| **Since** | 2026-12-12 |

**Why.** An archive of a few kilobytes can inflate to gigabytes and stop the machine that opens it. The limits are checked from what the archive declares, before a byte is inflated, and the inflated size is counted again while inflating: 64 MiB for an archive, 1,024 entries, 128 MiB inflated in all, 8 MiB for the document, 1 MiB for the manifest, a `.mmd` or an `.svg`, 16 MiB for a `.png`, and no entry over 64 KiB that grows more than 100 times. They are strict on purpose: raising a limit later breaks no bundle, lowering one would.

```text
error[LCL-R024]: The entry `bomb.png` grows from 10203 to 10485760 bytes, more than 100 times, as an archive bomb does.
  --> r024.lcpkg: bomb.png
```

**What to do.** Make the file smaller. A story that needs more is a reason to raise a limit: tell the project.

### `LCL-R025` The manifest of a bundle is missing or refused

The first entry is not `manifest.yaml`, or the manifest is not in the LCL subset of YAML, has a key or a version this lonely-chart does not read, or is of a kind other than `presentation` and `library`. The manifest of a library names a library of your own with `library`, and its document is `library.lcl.xml` or `library.lcl`; the manifest of a presentation names none, and its document is `document.lcl.xml` or `document.lcl`. A bundle written before [decision record 43](../architecture/decisions/0043-every-file-of-lcl-is-written-in-xml-and-checked-by-a-generated-xsd.md) may hold a document of XML under `document.lcl`, and is read.

| | |
|---|---|
| **Severity** | error |
| **Pass** | resolution |
| **Fixture** | None: the test `a_manifest_missing_or_wrong_is_refused` in [`crates/lcl-package/tests/hostile.rs`](https://github.com/ortisun/lonely-chart/blob/develop/crates/lcl-package/tests/hostile.rs) |
| **Since** | 2026-12-12 |

**Why.** The manifest is what the rest of the bundle is checked against, so a bundle without one it understands cannot be checked at all. A manifest of a newer version is refused rather than half read.

```text
error[LCL-R025]: The archive does not start with `manifest.yaml`. Write it again with `lonely-chart build --package`.
  --> r025.lcpkg
```

**What to do.** Write the bundle again with `lonely-chart build --package`. For a bundle written by a newer lonely-chart, read it with that version.

### `LCL-R026` The manifest of a bundle disagrees with its files

The manifest lists a file the archive does not hold, the archive holds one the manifest does not list, a size or a SHA-256 differs, or the document imports a library the manifest does not lock. The lock of a library of your own has the SHA-256 of the file the bundle holds, and the manifest of a library locks none. When packing, a file the document names, or a library of your own it imports, was not given.

| | |
|---|---|
| **Severity** | error |
| **Pass** | resolution |
| **Fixture** | None: the test `a_manifest_and_an_archive_that_disagree_are_refused` in [`crates/lcl-package/tests/hostile.rs`](https://github.com/ortisun/lonely-chart/blob/develop/crates/lcl-package/tests/hostile.rs) |
| **Since** | 2026-12-12 |

**Why.** A file that changed after the bundle was written is not the story its author checked. The checksums catch a file damaged on the way or changed by hand; they do not prove who wrote the bundle, since whoever changes a file can change the manifest too.

```text
error[LCL-R026]: The SHA-256 of `diagrams/payment.mmd` is not the one the manifest gives: the file changed after the bundle was written.
  --> r026.lcpkg: diagrams/payment.mmd
```

**What to do.** Write the bundle again from the document and its files, as the author meant them.

### `LCL-R027` A file of a bundle is of a kind or content a bundle refuses

A file is not `manifest.yaml`, the document, `document.lcl.xml` or `document.lcl`, a `.mmd`, an `.svg`, a `.png`, a library: `library.lcl.xml` or `library.lcl`, or `libraries/<owner>/<name>/library.lcl.xml` or `library.lcl` beside a document, or a generated layer at `generated/<repository>.lcl.xml` or `.lcl`, or its content is not what its kind says: a PNG whose bytes are not a PNG or that declares more than 40 million pixels, or a text file that is not UTF-8 or holds a NUL.

| | |
|---|---|
| **Severity** | error |
| **Pass** | resolution |
| **Fixture** | None: the test `a_file_of_another_kind_or_content_is_refused` in [`crates/lcl-package/tests/hostile.rs`](https://github.com/ortisun/lonely-chart/blob/develop/crates/lcl-package/tests/hostile.rs) |
| **Since** | 2026-12-12 |

**Why.** A bundle holds the files a story can show and nothing that could run. A file renamed to look like an image, such as an archive called `photo.png`, is refused by its bytes, and a small PNG that asks for gigabytes of pixels is refused by its header.

```text
error[LCL-R027]: The entry `run.exe` is of a kind a bundle does not hold. A bundle holds `manifest.yaml`, its document, `document.lcl.xml` or `document.lcl`, `.mmd`, `.drawio`, `.svg` and `.png` files, libraries at `libraries/<owner>/<name>/library.lcl.xml` or `library.lcl`, and generated layers at `generated/<repository>.lcl.xml` or `.lcl`.
  --> r027.lcpkg: run.exe
```

**What to do.** Keep only the files the views name, of the kinds a bundle holds.

### `LCL-R028` An SVG of a bundle holds what could run or load

An SVG holds an element or an attribute outside the shapes and text a bundle allows, a document type, an entity, a CDATA section, a processing instruction, or a value with `url(` or `javascript:`.

| | |
|---|---|
| **Severity** | error |
| **Pass** | resolution |
| **Fixture** | None: the test `an_svg_that_could_run_or_load_is_refused` in [`crates/lcl-package/tests/hostile.rs`](https://github.com/ortisun/lonely-chart/blob/develop/crates/lcl-package/tests/hostile.rs), and the unit tests of `lcl_package::content` |
| **Since** | 2026-12-12 |

**Why.** An SVG is a document that can hold scripts, links and requests to other sites. The SVG of a bundle is refused, not cleaned: cleaning would change its bytes and its checksum without telling the author, and cleaners have been bypassed many times. The elements allowed are `svg`, `g`, `path`, `rect`, `circle`, `ellipse`, `line`, `polyline`, `polygon`, `text`, `tspan`, `title` and `desc`, with attributes of geometry, paint and type only.

```text
error[LCL-R028]: The SVG `logo.svg` is refused: it holds the element `script`. An SVG of a bundle holds only shapes and text, so that it cannot run or load anything.
  --> r028.lcpkg: logo.svg
```

**What to do.** Export the SVG as plain shapes, without scripts, styles, links or embedded images, or use a PNG.

### `LCL-R029` A bundle holds a file its document does not name

The bundle holds a file that no `source` of the document names and that is not a library of your own it imports, or the bundle of a library holds a file beside its `library.lcl.xml` or `library.lcl`.

| | |
|---|---|
| **Severity** | error |
| **Pass** | resolution |
| **Fixture** | None: the test `a_file_the_document_does_not_name_is_refused` in [`crates/lcl-package/tests/hostile.rs`](https://github.com/ortisun/lonely-chart/blob/develop/crates/lcl-package/tests/hostile.rs) |
| **Since** | 2026-12-12 |

**Why.** A bundle carries the story and nothing else. A file nothing uses could only be there to travel unseen, and a writer that walked a folder would pack what its author never meant to share, such as a file of secrets.

```text
error[LCL-R029]: The bundle holds `notes.mmd`, which the document does not name. A bundle holds only the files its document uses.
  --> r029.lcpkg: notes.mmd
```

**What to do.** Write the bundle again with `lonely-chart build --package`, which packs only the files the document names.

### `LCL-R030` A bundle was written with another text of a library

The manifest locks a library at the version this compiler holds, with another SHA-256 of its text.

| | |
|---|---|
| **Severity** | error |
| **Pass** | resolution |
| **Fixture** | None: the test `a_library_whose_text_changed_is_refused_and_a_newer_one_is_a_warning` in [`crates/lcl-package/tests/hostile.rs`](https://github.com/ortisun/lonely-chart/blob/develop/crates/lcl-package/tests/hostile.rs) |
| **Since** | 2026-12-12 |

**Why.** An official library is compiled into the compiler, so a version names one text. The same version with another text means the library changed without a new version, and the story would not show what its author saw.

```text
error[LCL-R030]: The bundle was written with another text of the library `lonely-chart/networking` 0.1.0 than this compiler holds, so the story may not show what its author saw. Read it with the program that wrote it, lonely-chart 0.0.0.
  --> r030.lcpkg: manifest.yaml
```

**What to do.** Read the bundle with the lonely-chart that wrote it, which the message names.

### `LCL-R031` A bundle was written with another version of a library

The manifest locks a library at a version other than the one this compiler holds. The compiler still checks that the version it holds meets what the document asks for (`LCL-R006`).

| | |
|---|---|
| **Severity** | warning |
| **Pass** | resolution |
| **Fixture** | None: the test `a_library_whose_text_changed_is_refused_and_a_newer_one_is_a_warning` in [`crates/lcl-package/tests/hostile.rs`](https://github.com/ortisun/lonely-chart/blob/develop/crates/lcl-package/tests/hostile.rs) |
| **Since** | 2026-12-12 |

**Why.** A newer version that keeps the promises of the import plays the story, but its components may look a little different from what the author saw. The bundle stays usable.

```text
warning[LCL-R031]: The bundle was written with the library `lonely-chart/networking` 0.0.9, and this compiler holds 0.1.0. Check that the story still shows what its author meant.
  --> r031.lcpkg: manifest.yaml
```

**What to do.** Play the story and check it. To lock the new version, write the bundle again.

### `LCL-R032` A file a document names cannot be packed

`build --package` cannot read a file a view names as a regular file inside the document's folder: a part of its path is a symbolic link, the file is not a regular file, or it cannot be read. A Mermaid file is read by the compiler before the bundle is written, so its link is refused first, as `LCL-R033`; this code is given for the other files, such as an image.

| | |
|---|---|
| **Severity** | error |
| **Pass** | resolution |
| **Fixture** | None: the test `build_package_refuses_an_image_that_is_a_symbolic_link` in [`apps/cli/tests/cli.rs`](https://github.com/ortisun/lonely-chart/blob/develop/apps/cli/tests/cli.rs) |
| **Since** | 2026-12-12 |

**Why.** A link planted in a folder that came from someone else could put any file of the machine into the bundle that its author then shares. The writer looks at every part of the path without following it, and packs only regular files inside the folder.

```text
error[LCL-R032]: The file `screens/login.png` cannot be packed: `linked/screens/login.png` is a symbolic link, and a bundle packs only the files inside the document's folder, following no link.
  --> linked/document.lcl: screens/login.png
```

**What to do.** Put the file itself in the document's folder, in place of the link.

### `LCL-R033` A file a view draws cannot be read

The file a Mermaid view names is in the package but cannot be read as its text: it is larger than 1 MiB, it is not UTF-8, it holds a NUL byte, it is not a regular file, a part of its path is a symbolic link, or a part of its path is written in another case than the folder writes it, such as `Diagrams/flow.mmd` for a folder `diagrams`.

| | |
|---|---|
| **Severity** | error |
| **Pass** | resolution |
| **Fixture** | [fixture 84](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/84-mermaid-file-not-text) |
| **Since** | 2026-12-12 |

**Why.** The compiler reads a foreign file as data before anything else, and reads no more than its limit. It follows no link, so a link planted in a folder from someone else cannot make it read a file outside the folder ([design 23](../architecture/designs/23-mermaid-views.md), decision 15). It reads each part of the path as the folder writes it, so a story that macOS or Windows read, blind to case, is read the same on Linux.

**What to do.** Save the file as UTF-8, keep it under 1 MiB, and put the file itself in the folder in place of a link. Fixture 84 gives:

```text
error[LCL-R033]: The Mermaid file `diagrams/flow.mmd` cannot be read: it is not UTF-8 from byte 20 on; save it as UTF-8.
```

### `LCL-R034` A Mermaid file uses something a view does not draw

A line of the Mermaid file is Mermaid that a view does not draw: a subgraph, a sequence frame such as `loop` or `alt`, an invisible link `~~~`, a link with two heads or a circle head, the `@{}` syntax, `create` or `destroy`, or a diagram kind other than a flowchart and a sequence diagram.

| | |
|---|---|
| **Severity** | error |
| **Pass** | resolution |
| **Fixture** | [fixture 85](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/85-mermaid-unsupported) |
| **Since** | 2026-12-12 |

**Why.** Each of these changes what the diagram means: a subgraph drawn without its box, or a `loop` without its frame, would say something else than the author drew. What is outside the list is refused, never rewritten into something close ([decision record 29](../architecture/decisions/0029-a-mermaid-file-is-read-by-a-subset-reader-in-the-compiler.md)).

```mmd
flowchart LR
  subgraph cluster [The cluster]
    api --> etcd
  end
```

```yaml
lcl: 1.0
document:
  id: example
  title: An example
views:
  - id: flow
    kind: mermaid
    source: diagrams/flow.mmd
```

```text
error LCL-R034 at 8:13: Line 2 of `diagrams/flow.mmd` uses a subgraph: the player does not lay out the groups of a Mermaid file yet; draw the nodes without it.
```

**What to do.** Draw the diagram without it: list the nodes of a subgraph at the top level, and tell a frame with the scenes of the story.

### `LCL-R035` A Mermaid line cannot be read

A line of the Mermaid file is not a statement the reader knows: a bracket that is never closed, a label that holds a bracket, a quote or `|` without double quotes around it, or a word that is not a statement.

| | |
|---|---|
| **Severity** | error |
| **Pass** | resolution |
| **Fixture** | [fixture 86](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/86-mermaid-unreadable) |
| **Since** | 2026-12-12 |

**Why.** A line the reader cannot read is never guessed at: a misspelled arrow that vanished from the drawing would be harder to find than an error with its line.

```mmd
flowchart LR
  ask[Ask --> answer[Answer]
```

```yaml
lcl: 1.0
document:
  id: example
  title: An example
views:
  - id: flow
    kind: mermaid
    source: diagrams/flow.mmd
```

```text
error LCL-R035 at 8:13: Line 2 of `diagrams/flow.mmd` cannot be read: the label of `ask` holds a bracket, a quote or `|`, which Mermaid reads otherwise: put the label in double quotes.
```

**What to do.** Correct the line. A label with brackets, quotes or `|` goes in double quotes: `ask["Ask [now]"]`.

### `LCL-R036` A name in a Mermaid file is refused

A node or a participant has a name that a document could not name safely: a character other than an ASCII letter, a digit or `_`, more than 64 bytes, a reserved word (`end`, `subgraph`, `graph`, `flowchart`, `class`, `style`, `click`), or a name that differs from another only in case.

| | |
|---|---|
| **Severity** | error |
| **Pass** | resolution |
| **Fixture** | [fixture 87](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/87-mermaid-name-refused) |
| **Since** | 2026-12-12 |

**Why.** An appearance names a part by its name. A Cyrillic letter that looks like a Latin one, or `Etcd` beside `etcd`, would let a document draw the wrong part without anyone seeing it.

```mmd
flowchart LR
  api-server[API server] --> etcd
```

```yaml
lcl: 1.0
document:
  id: example
  title: An example
views:
  - id: flow
    kind: mermaid
    source: diagrams/flow.mmd
```

```text
error LCL-R036 at 8:13: Line 2 of `diagrams/flow.mmd`: the name `api-server` has a character other than an ASCII letter, a digit or `_`; give it an ASCII name and put the text in its label.
```

**What to do.** Give the part an ASCII name, and put the text a reader sees in its label: `api_server[API server]`.

### `LCL-R037` A Mermaid file passes a limit

The Mermaid file has more of something than the reader takes: 10,000 lines, 8 KiB in a line, 500 nodes, 2,000 edges, 64 participants, 2,000 messages and notes, 500 characters in a label.

| | |
|---|---|
| **Severity** | error |
| **Pass** | resolution |
| **Fixture** | [fixture 88](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/88-mermaid-limit) |
| **Since** | 2026-12-12 |

**Why.** A file is read in the command line, the studio and the browser of anyone the story is shared with; each limit keeps a hostile file from holding the compiler, and 500 nodes is the most boxes [automatic layout](../architecture/designs/08-automatic-layout.md) places, so a large file never falls back to a grid.

**What to do.** Split the diagram into several views, or shorten the label. Fixture 88 gives:

```text
error[LCL-R037]: Line 2 of `diagrams/flow.mmd`: a label has 519 characters, more than the 500 a label may have.
```

### `LCL-R038` A Mermaid statement is dropped

A statement of the Mermaid file would run, link, style or set up the diagram, and a view draws without it: `click`, `link` and `links`, `%%{init}%%` and other directives, front matter other than `title`, `classDef`, `style` and `linkStyle`, `fa:` icons, Markdown strings, a shape that is drawn as a rectangle, `activate` and `deactivate`, and the frames `rect` and `box`. Each kind is reported once, with its first line and the count of the others.

| | |
|---|---|
| **Severity** | warning |
| **Pass** | resolution |
| **Fixture** | [fixture 89](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/valid/89-mermaid-dropped-and-changed) |
| **Since** | 2026-12-12 |

**Why.** A callback, a link or a directive is code or configuration for Mermaid's own renderer, which never runs here; dropping it keeps the drawing, and the warning says what the author will not see.

```mmd
flowchart LR
  ask[Ask] --> answer[Answer]
  click ask "https://example.com" "Open"
  click answer call open()
```

```yaml
lcl: 1.0
document:
  id: example
  title: An example
views:
  - id: flow
    kind: mermaid
    source: diagrams/flow.mmd
```

```text
warning LCL-R038 at 8:13: Line 3 of `diagrams/flow.mmd`: `click` is dropped, and on 1 more line. The player draws the diagram without it, and nothing of it reaches the page.
```

**What to do.** Nothing, if the diagram reads well without it. Remove the statement to silence the warning. `class`, `:::` and `%%` comments are ignored without a word.

### `LCL-R039` A Mermaid label is changed

A label holds a tag other than `<br>`, `<b>`, `<i>`, `<strong>`, `<em>` and `<u>`, which the view shows as the letters it is written with.

| | |
|---|---|
| **Severity** | warning |
| **Pass** | resolution |
| **Fixture** | [fixture 89](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/valid/89-mermaid-dropped-and-changed) |
| **Since** | 2026-12-12 |

**Why.** A label is text, never markup: the renderer writes it with `textContent`, so a tag cannot run. The five tags of emphasis are removed and `<br>` becomes a space without a warning; the characters that hide or reorder text are removed in the same pass ([design 23](../architecture/designs/23-mermaid-views.md), decision 6).

```mmd
flowchart LR
  ask["<img src=x onerror=alert(1)>"] --> answer
```

```yaml
lcl: 1.0
document:
  id: example
  title: An example
views:
  - id: flow
    kind: mermaid
    source: diagrams/flow.mmd
```

```text
warning LCL-R039 at 8:13: Line 2 of `diagrams/flow.mmd`: a label holds a tag other than `<br>`, `<b>`, `<i>`, `<strong>`, `<em>` or `<u>`, shown as the letters it is written with.
```

**What to do.** Write the label as plain text.

### `LCL-R040` An appearance names no part of the Mermaid file

An appearance's `node` names no node or participant of the file, or its `edge` names no edge or message, or names `a>b` where the file has several links from `a` to `b`.

| | |
|---|---|
| **Severity** | error |
| **Pass** | resolution |
| **Fixture** | [fixture 90](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/90-mermaid-unknown-part) |
| **Since** | 2026-12-12 |

**Why.** A binding that names nothing would draw nothing. When a near name exists, the fix offers it; when the pair has several links, the message names each address and offers none, because which one is meant is the author's choice.

```mmd
flowchart LR
  request[Request] --> validation[Validate]
```

```yaml
lcl: 1.0
document:
  id: example
  title: An example
model:
  entities:
    - {id: request, title: Request}
views:
  - id: flow
    kind: mermaid
    source: diagrams/flow.mmd
    appearances:
      - {entity: request, node: requets}
```

```text
error LCL-R040 at 13:33: `diagrams/flow.mmd` has no node `requets`. Write `request`.
  fix: replace it with `request`
```

An edge written the other way round is certain to mean the link the file has, when the file
has one link that way and none the way written, so it has a fix:

```mmd
flowchart LR
  request[Request] --> validation[Validate]
```

```yaml
lcl: 1.0
document:
  id: example
  title: An example
views:
  - id: flow
    kind: mermaid
    source: diagrams/flow.mmd
    appearances:
      - {id: checked, edge: "validation>request"}
```

```text
error LCL-R040 at 10:30: `diagrams/flow.mmd` has no link `validation>request`: its link goes from `request` to `validation`. Write `request>validation`.
  fix: replace it with `request>validation`
```

When the pair written has several links, the message lists their addresses and offers no
fix, even when the file also has one link the other way round: the author chooses among the
links written, and the reverse is not one of them.

**What to do.** Write the name as the file writes it, or `a>b#n` for the n-th of several links between the same two, counted in the order of the file.

### `LCL-R041` An appearance of a Mermaid view is bound wrongly

An appearance of a Mermaid view names no part, names both a node and an edge, has no name for actions to reach, draws an entity with an edge or a relation with a node, draws a part another appearance draws already, or draws a relation with an edge whose two ends are not the parts of its two entities.

| | |
|---|---|
| **Severity** | error |
| **Pass** | resolution |
| **Fixture** | [fixture 91](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/91-mermaid-binding-conflict) |
| **Since** | 2026-12-12 |

**Why.** An entity is a box and a relation is a line between the boxes of its entities, in a Mermaid view as on a canvas, so a morph can carry them between views.

```mmd
flowchart LR
  request[Request] --> validation[Validate]
```

```yaml
lcl: 1.0
document:
  id: example
  title: An example
model:
  entities:
    - {id: request, title: Request}
    - {id: validation, title: Validate}
views:
  - id: flow
    kind: mermaid
    source: diagrams/flow.mmd
    appearances:
      - {entity: request, node: request}
      - {entity: validation, edge: "request>validation"}
```

```text
error LCL-R041 at 15:36: An entity is drawn by a node, and `request>validation` is an edge: write `node` with the name of a node, or `relation` in place of `entity`.
```

**What to do.** Draw an entity with `node` and a relation with `edge`, one appearance a part, and bind the two ends of a relation's edge to its two entities.

### `LCL-R042` The Mermaid file of a view was not read here

The compiler was given the path of a Mermaid file and not its text, as a browser that listed the files of a folder without reading them, so the view is drawn as a note and its `node` and `edge` are not checked.

| | |
|---|---|
| **Severity** | warning |
| **Pass** | resolution |
| **Fixture** | None: the test `a_mermaid_view_whose_file_was_not_read_is_drawn_as_a_note_with_a_warning` in [`crates/lcl/tests/resolution.rs`](https://github.com/ortisun/lonely-chart/blob/develop/crates/lcl/tests/resolution.rs) |
| **Since** | 2026-12-12 |

**Why.** A studio shows a plan while it loads, and the command line, which reads every file, checks the bindings. The warning says why the drawing is missing, and its plan keeps the written appearances in a row.

**What to do.** Give the compiler the file's text: the command line reads it, and `compile(source, files, texts)` of `@lonely-chart/compiler` takes it in the browser ([the guide](../guide/language/compile-in-the-browser.md)).

```text
warning[LCL-R042]: The Mermaid file `flow.mmd` was not read here: this compiler was given its path and not its text, so the view is drawn as a note and its `node` and `edge` are not checked. `lonely-chart validate` reads it.
```

### `LCL-R043` The file of a library of the author's own cannot be read

An import names a library of your own whose file is in the story's folder, and the compiler cannot read it: it is not UTF-8, holds a NUL character, passes 1 MiB, is a link, or a folder on its path is written in another case than the name, such as `libraries/Acme/` for `acme/billing`.

| | |
|---|---|
| **Severity** | error |
| **Pass** | resolution |
| **Fixture** | [fixture 95](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/95-own-library-unreadable) |
| **Since** | 2026-12-12 |

**Why.** A library gives the components, states and transitions the story names. Without its text the compiler cannot check the story or lower its plan, so it is an error. A folder in another case is found by macOS and Windows and not by Linux, so the story would play on one machine and not on the next. The limit of 1 MiB is far above the few kilobytes of a library, and stops a hostile folder from making the compiler read a large file ([decision record 31](../architecture/decisions/0031-a-library-of-the-authors-own-lives-in-the-storys-folder.md)).

```text
error[LCL-R043]: The file `libraries/acme/billing/library.lcl.xml` of the library `acme/billing` cannot be read: it is not UTF-8 from byte 48 on; save it as UTF-8.
```

**What to do.** Save the library as UTF-8 text with no NUL, under 1 MiB and as a regular file, in folders named as the library's name is written.

### `LCL-R044` A library of the author's own has a problem

The library of your own that an import names was read, and it is not a library the compiler can use: it holds a key other than `document` and `components`, such as `imports` or `model`, gives an error as a document, has no `document.version`, or its `document.id` is not the part of its name after the `/`. The story's folder may also hold the library twice, as `library.lcl.xml` and as `library.lcl`.

| | |
|---|---|
| **Severity** | error |
| **Pass** | resolution |
| **Fixture** | [fixture 94](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/94-own-library-with-a-problem), and [fixture 106](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/106-own-library-in-both-spellings) for the library held twice |
| **Since** | 2026-12-12 |

**Why.** A library of your own has the form of an official one, so that it is imported, named and versioned the same way ([decision record 12](../architecture/decisions/0012-an-import-resolves-to-an-official-library-compiled-into-the-compiler.md)). A library that holds a model or stories would hide part of a story in another file, and an id that differs from the name would let two names stand for one library. At the import the message gives the first problem, with its line in the library; `validate` on the library's file gives each of them where it is. A library held in both spellings is refused rather than read in one of them, because the two texts may differ and the compiler would choose which one plays without a word ([decision record 43](../architecture/decisions/0043-every-file-of-lcl-is-written-in-xml-and-checked-by-a-generated-xsd.md)):

```text
error[LCL-R044]: The story's folder holds the library `acme/billing` twice, as `libraries/acme/billing/library.lcl.xml` and as `libraries/acme/billing/library.lcl`. Keep one of them: the XML one is the primary spelling.
```

```yaml title="libraries/acme/billing/library.lcl"
lcl: 1.0
document:
  id: bills
  title: Billing
  version: 0.1.0
components:
  - {id: invoice, title: Invoice, states: [{name: draft}]}
```

```yaml
lcl: 1.0
document:
  id: example
  title: An example
imports:
  - library: acme/billing
    version: 0.1.0
```

```text
error LCL-R044 at 6:14: The library `acme/billing` has a problem at line 3 of `libraries/acme/billing/library.lcl`, LCL-R044: Its id is `bills`, and a library named `acme/billing` has the id `billing`, the part of its name after the `/`. Run `lonely-chart validate libraries/acme/billing/library.lcl`.
```

**What to do.** Run the command the message gives, and correct each problem in the library: move a `model`, `views` or `stories` into the story, remove its `imports`, add `version: 0.1.0` to its `document`, and give it the id the message names. Of a library held twice, remove one file: keep the XML one unless the YAML one is the newer. `unpack` refuses the bundle of such a library before it writes anything.

### `LCL-R045` A library of the author's own was not read here

An import names a library of your own, and this compiler was given the document without its folder, as `lcl::compile` runs, or the library's path without its text, as a browser that listed the files of a folder without reading them.

| | |
|---|---|
| **Severity** | error |
| **Pass** | resolution |
| **Fixture** | None: the test `a_library_of_the_authors_own_not_given_to_the_compiler_is_an_error_of_its_own` in [`crates/lcl/tests/resolution.rs`](https://github.com/ortisun/lonely-chart/blob/develop/crates/lcl/tests/resolution.rs) |
| **Since** | 2026-12-12 |

**Why.** The story cannot be checked or lowered without the library, so it is an error, unlike a Mermaid file that was not read (`LCL-R042`), which is drawn as a note. It has its own code because the remedy is the host, not the file: the file may be perfectly sound ([decision record 31](../architecture/decisions/0031-a-library-of-the-authors-own-lives-in-the-storys-folder.md)).

```text
error[LCL-R045]: The library `acme/billing` was not read: this compiler was given the document without its folder, which holds `libraries/acme/billing/library.lcl.xml`. `lonely-chart validate` reads it.
```

**What to do.** Compile the document with its folder: `lonely-chart validate` and `serve` read it, and `serve` gives the studio the texts of the libraries a document imports. In the browser, give `compile(source, files, texts)` of `@lonely-chart/compiler` the library's text ([the guide](../guide/language/compile-in-the-browser.md)).

### `LCL-R046` A record of evidence is cited by nothing

A record of `evidence` is named by no entity and no relation.

| | |
|---|---|
| **Severity** | warning |
| **Pass** | resolution |
| **Fixture** | [fixture 97](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/97-evidence-names-nothing) |
| **Since** | 2026-12-12 |

**Why.** A record backs a claim only when something cites it, so one that nothing cites is likely a mistake: a citation forgotten, or a record left behind when a claim was removed. It is harmless, so it is a warning. It is not a code of the semantic pass, since every code of that pass is an error ([decision record 32](../architecture/decisions/0032-a-story-cites-its-evidence-in-the-document.md)).

```yaml
lcl: 1.0
document:
  id: example
  title: An example
repositories:
  - id: platform
    revision: 076d833c88aebe2da6ed245dddd7b36daf2badcd
evidence:
  - id: store
    kind: source
    claim: source-backed
    repository: platform
    path: src/store.ts
    symbol: PaymentStore.save
```

```text
warning LCL-R046 at 9:9: No entity and no relation cites the evidence `store`. Name it in the `evidence` of what it backs, or remove it.
```

**What to do.** Name the record in the `evidence` of the entity or the relation it backs, or remove it.

### `LCL-R047` The story's folder holds no generated layer the document names

An item of `generated` names a repository, and the story's folder holds no `generated/<repository>.lcl.xml`, nor a `generated/<repository>.lcl` in YAML.

| | |
|---|---|
| **Severity** | error |
| **Pass** | resolution |
| **Fixture** | [fixture 47](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/47-generated-layer-missing) |
| **Since** | 2026-12-12 |

**Why.** The author's document is played over the layer, so without it the story's generated entities, views and stories do not exist. The message gives the command that writes the file, since the usual cause is that discovery has not run yet ([decision record 34](../architecture/decisions/0034-an-authors-document-reads-a-generated-layer-and-overrides-it-by-id.md)).

```yaml
lcl: 1.0
document:
  id: example
  title: An example
generated:
  - repository: platform
```

```text
error LCL-R047 at 6:17: The story's folder holds no `generated/platform.lcl.xml`, the generated layer of `platform`. Write it with `lonely-chart discover <repository> --id platform --out generated/platform.lcl.xml`, or remove this item.
```

**What to do.** Write the layer with `lonely-chart discover <repository> --id <repository> --out generated/<repository>.lcl.xml` from the story's folder, or remove the item.

### `LCL-R048` A generated layer was not read here

An item of `generated` names a repository, and this compiler was given the document without its folder, as `lcl::compile` runs, or the layer's path without its text, or a layer that is too large or not UTF-8.

| | |
|---|---|
| **Severity** | error |
| **Pass** | resolution |
| **Fixture** | None: the test `a_layer_that_was_not_read_says_why` in [`crates/lcl/tests/layers.rs`](https://github.com/ortisun/lonely-chart/blob/develop/crates/lcl/tests/layers.rs) |
| **Since** | 2026-12-12 |

**Why.** The story cannot be checked without its layer, so it is an error. It has its own code because the remedy is usually the host, not the file, as for a library of the author's own that was not read (`LCL-R045`, [decision record 34](../architecture/decisions/0034-an-authors-document-reads-a-generated-layer-and-overrides-it-by-id.md)).

```text
error[LCL-R048]: The generated layer `generated/payment-platform.lcl.xml` was not read: this compiler was given the document without its folder. `lonely-chart validate` reads it.
```

**What to do.** Compile the document with its folder: `lonely-chart validate`, `build` and `serve` read it. When the message says the file cannot be read, write it again with `lonely-chart discover`.

### `LCL-R049` A generated layer has a problem

The file of a generated layer holds `generated`, `overrides` or `imports`, has an error of its own, or declares no repository with the identifier the item names. The story's folder may also hold the layer twice, as `generated/<repository>.lcl.xml` and as `generated/<repository>.lcl`.

| | |
|---|---|
| **Severity** | error |
| **Pass** | resolution |
| **Fixture** | [fixture 48](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/48-generated-layer-with-a-problem), and [fixture 107](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/107-generated-layer-in-both-spellings) for the layer held twice |
| **Since** | 2026-12-12 |

**Why.** A layer is written by a generator and read whole, so it must be sound alone. It reads no layer and corrects nothing, so that layers never chain and every correction is in one place, the author's document. The diagnostic sits at the item that names the layer, and gives the line of the layer's first error, so `lonely-chart validate` on the layer shows it in full ([decision record 34](../architecture/decisions/0034-an-authors-document-reads-a-generated-layer-and-overrides-it-by-id.md)). Discovery writes the layer in XML; a layer of YAML that an earlier discovery wrote is still read, and a folder that holds both is refused, since only one of them is the last discovery ([decision record 43](../architecture/decisions/0043-every-file-of-lcl-is-written-in-xml-and-checked-by-a-generated-xsd.md)). The example below writes the layer in YAML, which the compiler reads as it reads XML.

```yaml title="generated/platform.lcl"
lcl: 1.0
document:
  id: platform-discovered
  title: What discovery read in platform
repositories:
  - id: platform
    revision: 076d833c88aebe2da6ed245dddd7b36daf2badcd
model:
  entities:
    - {id: capture-payment, title: capturePayment}
imports:
  - {library: lonely-chart/basic, version: 1.0.0}
```

```yaml
lcl: 1.0
document:
  id: example
  title: An example
generated:
  - repository: platform
```

```text
error LCL-R049 at 6:17: The generated layer `generated/platform.lcl` holds `imports`, which a generated layer does not hold: it is written by a generator, reads no layer and imports no library. Run `lonely-chart validate generated/platform.lcl`.
```

**What to do.** Run `lonely-chart validate generated/<repository>.lcl.xml`, and write the layer again with `lonely-chart discover` rather than by hand. A correction goes under `overrides` in the author's document.

### `LCL-R050` An override names nothing generated

An override under `overrides` names an identifier that no generated layer has, or an appearance whose view does not show it, or an appearance that names both an entity and a relation, or neither.

| | |
|---|---|
| **Severity** | error |
| **Pass** | resolution |
| **Fixture** | [fixture 49](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/49-override-names-nothing) |
| **Since** | 2026-12-12 |

**Why.** An override changes a generated object by its identifier, so one that names nothing would be ignored without a word. The usual cause is a renamed symbol in the repository, which gives the object a new identifier when discovery runs again ([decision record 34](../architecture/decisions/0034-an-authors-document-reads-a-generated-layer-and-overrides-it-by-id.md)).

```yaml title="generated/platform.lcl"
lcl: 1.0
document:
  id: platform-discovered
  title: What discovery read in platform
repositories:
  - id: platform
    revision: 076d833c88aebe2da6ed245dddd7b36daf2badcd
model:
  entities:
    - {id: capture-payment, title: capturePayment}
```

```yaml
lcl: 1.0
document:
  id: example
  title: An example
generated:
  - repository: platform
overrides:
  model:
    entities:
      - {id: capture, title: Capture the payment}
```

```text
error LCL-R050 at 10:14: No generated layer has the entity `capture`. Check the identifier in the generated layer, or remove this override.
```

**What to do.** Find the identifier in the generated layer and write it in the override, or remove the override.

### `LCL-R051` An override names an object of the document's own

An override names an entity, a relation, a view or a record of evidence that the author's document writes itself.

| | |
|---|---|
| **Severity** | error |
| **Pass** | resolution |
| **Fixture** | [fixture 50](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/50-override-of-the-documents-own) |
| **Since** | 2026-12-12 |

**Why.** An override exists for what the author cannot edit, the generated layer. An object of the document's own is changed where it is written, so that each value has one place ([decision record 34](../architecture/decisions/0034-an-authors-document-reads-a-generated-layer-and-overrides-it-by-id.md)).

```yaml
lcl: 1.0
document:
  id: example
  title: An example
overrides:
  model:
    entities:
      - {id: issuer, title: The issuing bank}
model:
  entities:
    - {id: issuer, title: Issuer}
```

```text
error LCL-R051 at 8:14: The entity `issuer` is written in this document, not in a generated layer. Change it where it is written, and remove this override.
```

**What to do.** Change the object where it is written, and remove the override.

### `LCL-R060` An asset set does not exist

An import names with `assets` a set that the compiler does not hold.

| | |
|---|---|
| **Severity** | error |
| **Pass** | resolution |
| **Fixture** | [fixture 61](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/61-asset-not-found) |
| **Since** | 2026-12-12 |

**Why.** The official asset sets of `libraries/assets/` are compiled into the compiler, so an
import reads no file and gives the same answer on the command line and in a browser
([decision record 35](../architecture/decisions/0035-a-document-places-an-asset-of-an-imported-set.md)).
A set the compiler does not hold has no drawing to place. The message offers the nearest name
when one is close, lists the sets otherwise, and says that a set of your own cannot be
imported yet when the name has another owner than `lonely-chart`.

```yaml
lcl: 1.0
document:
  id: example
  title: An example
imports:
  - assets: lonely-chart/infrastucture
    version: 0.1.0
```

```text
error LCL-R060 at 6:13: There is no asset set `lonely-chart/infrastucture`. Did you mean `lonely-chart/infrastructure`?
  fix: replace it with `lonely-chart/infrastructure`
```

**What to do.** Write the name of a set of [the asset sets](assets.md): `lonely-chart/annotations`,
`lonely-chart/infrastructure`, `lonely-chart/messaging` or `lonely-chart/shapes`. A name in
an `asset` that the set does not hold is `LCL-R001`, with the nearest asset of the set; a
version the compiler does not hold is `LCL-R006`.

### `LCL-R061` A product mark is given a color or a width of line

An appearance drawn by the mark of a product writes a `stroke` or a `stroke-width`.

| | |
|---|---|
| **Severity** | error |
| **Pass** | resolution |
| **Fixture** | [fixture 101](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/101-product-mark-recolored) |
| **Since** | 2026-12-12 |

**Why.** A mark, such as `messaging.kafka`, is a trademark of its owner, and owners ask that
their logo be shown unaltered: the Apache Software Foundation asks not to "change the
appearance of ASF product logos". So the player draws a mark in its owner's color, never in
the theme's or the one `stroke` names, and puts it on a plate when that color would not stand
out from the canvas
([decision record 38](../architecture/decisions/0038-a-product-mark-is-drawn-as-its-owner-draws-it.md)).
A `stroke` or a `stroke-width` that the player would ignore would mislead the author, so the
compiler refuses it. The message names the owner and the color the mark is drawn in; a logo
of `lonely-chart/logos`, whose owner its set does not record, is called "the mark of a
product", as in `` `logos.postgresql` is the mark of a product, drawn as its owner draws it, in
`#4169E1` `` ([fixture 109](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/109-logo-recolored),
[decision record 44](../architecture/decisions/0044-the-logos-of-products-are-held-as-trademarks-outside-the-projects-licenses.md)).

```yaml
lcl: 1.0
document:
  id: example
  title: An example
imports:
  - assets: lonely-chart/messaging
    version: 0.1.0
views:
  - id: board
    kind: canvas
    appearances:
      - {id: broker, asset: messaging.kafka, at: [100, 100], stroke: accent}
```

```text
error LCL-R061 at 12:70: `messaging.kafka` is a mark of The Apache Software Foundation, drawn as its owner draws it, in `#231F20`, so it takes no `stroke`. Remove the `stroke`: only a drawing of a concept takes a color or a width of line.
```

**What to do.** Remove the `stroke` or the `stroke-width`. To give the box a color that tells a state or a category
apart, draw it with a concept of the same set, such as `messaging.stream`, which takes the
`stroke` it is given, and name the product in its `text`.

### `LCL-R062` A badge is given a color or a width of line

An appearance drawn by a badge writes a `stroke` or a `stroke-width`.

| | |
|---|---|
| **Severity** | error |
| **Pass** | resolution |
| **Fixture** | [fixture 104](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/104-badge-recolored) |
| **Since** | 2026-12-12 |

**Why.** A badge, such as `badges.postgresql`, shows a product by its name on the product's
brand color, with the name in white or black, whichever reads on that color; a badge without
a color is drawn in the theme's colors
([decision record 41](../architecture/decisions/0041-a-product-without-a-licensed-logo-is-named-by-a-badge.md)).
The color says which product it is, and the ink is chosen against it, so the player takes no
`stroke` or `stroke-width` from the appearance. One it would ignore would mislead the author,
so the compiler refuses it, as it refuses them on a mark (`LCL-R061`). The message names the
product and the color the badge is drawn on.

```yaml
lcl: 1.0
document:
  id: example
  title: An example
imports:
  - assets: lonely-chart/badges
    version: 0.1.0
views:
  - id: board
    kind: canvas
    appearances:
      - {id: db, asset: badges.postgresql, at: [100, 100], size: [240, 56], stroke: accent}
```

```text
error LCL-R062 at 12:85: `badges.postgresql` is a badge, PostgreSQL written on its color `#4169E1` in black or white, whichever reads on it, so it takes no `stroke`. Remove the `stroke`: only a drawing of a concept takes a color or a width of line.
```

**What to do.** Remove the `stroke` or the `stroke-width`. To give the box a color that
tells a state or a category apart, draw it with an icon, such as `icons.database`, which takes
the `stroke` it is given, and name the product in its `text`.

### `LCL-R063` The drawings of an asset set have not reached the compiler

A document imports an official asset set, and the compiler that runs in the page does not
hold its drawings yet.

| | |
|---|---|
| **Severity** | error |
| **Pass** | resolution |
| **Fixture** | None: the example below is the test, compiled with the sets hidden as the WebAssembly module holds none; `crates/lcl/tests/resolution.rs` gives the set afterward |
| **Since** | 2026-12-12 |

**Why.** The compiler in WebAssembly, which the studio and the editor of a presentation run,
knows every official set by its name and version and carries none of its drawings: the page
gives it the bundle of each set a document imports, so a page loads only the sets its
documents use
([decision record 42](../architecture/decisions/0042-asset-sets-reach-the-browser-as-bundles-loaded-on-demand.md)).
The studio fetches the bundle from `lonely-chart serve` before it opens the document, and an
editable offline file carries the bundles of the sets its document imported when it was
built. When a bundle did not arrive, the server was stopped or the file was built before the
import was written, the compiler cannot check the names written after the alias, and says so
once, at the name of the set: the assets placed under that alias are not checked until it
arrives, so one missing set gives one error. The command line holds every set and never gives
this error.

```yaml
lcl: 1.0
document:
  id: example
  title: An example
imports:
  - assets: lonely-chart/shapes
    version: 0.1.0
```

```text
error LCL-R063 at 6:13: The drawings of the asset set `lonely-chart/shapes` have not reached this compiler. The page that runs it gives them when a document imports the set: reload the page, and if this stays, start `lonely-chart serve` again.
```

**What to do.** In the studio, reload the page; if the error stays, start
`lonely-chart serve` again, since the page reaches the sets through it. In an editable offline
file, build the file again with `lonely-chart build --html` after writing the import: the file
makes no request, so it holds only the sets its document imported when it was built.

### `LCL-R070` An expression reads a name that is not a signal

A name in an expression is not the identifier of a signal of the document.

| | |
|---|---|
| **Severity** | error |
| **Pass** | resolution |
| **Fixture** | [fixture 111](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/111-expression-reads-an-unknown-name) |
| **Since** | 2026-12-12 |

**Why.** An expression reads signals by their identifiers, and an identifier may hold hyphens, so `secant-end-x-10` is one name, not `secant-end-x` minus 10. When the name splits at its hyphens into signals and numbers, the fix writes the spaces of a minus sign around them; otherwise it offers the nearest signal.

```xml
<?xml version="1.0" encoding="UTF-8"?>
<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">
  <document id="example" title="An example"/>
  <model>
    <signals>
      <signal id="h" initial="1"/>
      <signal id="twice" value="=h-2 * 2"/>
    </signals>
  </model>
</lcl>
```

```text
error LCL-R070 at 7:34: `h-2` is not a signal of this document. A minus sign between names has spaces around it, so `h-2` is one name. Write `h - 2`.
  fix: replace it with `h - 2`
```

**What to do.** Write a minus sign with a space on each side, as `h - 2`, correct the spelling of the name, or declare the signal: a `<signal>` of the `<model>` in XML, under `model: signals:` in YAML. With no name near, the message says the same in the spelling of the document.

### `LCL-R071` An expression calls a function that expressions do not have

A name followed by `(` is not one of the functions of an expression.

| | |
|---|---|
| **Severity** | error |
| **Pass** | resolution |
| **Fixture** | [fixture 112](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/112-expression-calls-an-unknown-function) |
| **Since** | 2026-12-12 |

**Why.** The functions of an expression are a fixed list, compiled into the compiler and the player, so that an expression cannot run code of its own (design 1, decision 5). The message lists them, and offers the nearest when the name is misspelled.

```xml
<?xml version="1.0" encoding="UTF-8"?>
<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">
  <document id="example" title="An example"/>
  <model>
    <signals>
      <signal id="area" initial="4"/>
      <signal id="side" value="=sqr(area)"/>
    </signals>
  </model>
</lcl>
```

```text
error LCL-R071 at 7:33: `sqr` is not a function of an expression. Did you mean `sqrt`? The functions are `abs`, `atan2`, `ceil`, `clamp`, `cos`, `exp`, `floor`, `if`, `lerp`, `ln`, `max`, `min`, `round`, `sin`, `sqrt`, `tan`.
  fix: replace it with `sqrt`
```

**What to do.** Call one of the [functions of an expression](expressions.md#the-functions), or write the value with the operators.

### `LCL-R080` The file of a drawn view cannot be read as text

The file a Draw.io, an Excalidraw or a BPMN view names is in the package but cannot be read as its text: it is larger than its limit, 8 MiB for a Draw.io or a BPMN file and 16 MiB for an Excalidraw file, whose pasted images make it large, it is not UTF-8, it holds a NUL byte, it is not a regular file, a part of its path is a symbolic link, or a part of its path is written in another case than the folder writes it.

| | |
|---|---|
| **Severity** | error |
| **Pass** | resolution |
| **Fixture** | [fixture 122](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/122-drawio-file-cannot-be-read) |
| **Since** | 2026-12-13 |

**Why.** The compiler reads a foreign file as data, and no more than its limit, before anything reads its XML. 8 MiB is far above a drawing of the 2,000 parts a page may have, and stops a hostile folder from making the compiler read a large file. It follows no link and reads each part of the path in the folder's case, as for a Mermaid file ([design 30](../architecture/designs/30-drawings-with-hooks.md), decision 7).

**What to do.** Save the file from its tool, which writes UTF-8, keep it under its limit, and put the file itself in the folder in place of a link. Fixture 122 gives:

```text
error[LCL-R080]: The Draw.io file `drawings/latin1.drawio` cannot be read: it is not UTF-8 from byte 26 on; save it as UTF-8.
```

### `LCL-R081` A drawing holds something its reader does not read

The file holds something the reader of its kind does not read and whose loss would change the drawing: for a Draw.io file, a page saved compressed, or an element among the cells of a page that is neither a cell nor a cell's wrapper; for an Excalidraw file, a library in place of a drawing, a version of the format other than 2, or an element of a type the reader does not draw; for a BPMN file, a model with no diagram, so nothing in it has a place, a choreography or a conversation, or a shape of an element the reader does not draw, as a message.

| | |
|---|---|
| **Severity** | error |
| **Pass** | resolution |
| **Fixture** | [fixture 122](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/122-drawio-file-cannot-be-read), [fixture 128](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/128-excalidraw-file-cannot-be-read), [fixture 132](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/132-bpmn-file-cannot-be-read) |
| **Since** | 2026-12-13 |

**Why.** A compressed page is the page's XML deflated and encoded in Base64. Reading it would bring a decompressor into the compiler and a way for a small file to expand without bound; Draw.io writes the page plain when told to, so the compiler asks for that instead ([decision record 47](../architecture/decisions/0047-drawings-are-read-by-readers-in-the-compiler-and-open-hooks.md)).

```xml title="drawings/flow.drawio"
<mxfile host="app.diagrams.net">
  <diagram name="Page-1" id="page-1">7VZNj5swEP01HCNhIJAcs2m6PbTSSnvo2YsHsBZsZJyQ9Nd3DCZAsmm3Uqqqh0oI2W/GH/PemwFiP+fdTPHmZK4F5i3jLc5wUCI5syyB0Zyw</diagram>
</mxfile>
```

```xml
<?xml version="1.0" encoding="UTF-8"?>
<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">
  <document id="example" title="An example"/>
  <views>
    <drawio id="flow" source="drawings/flow.drawio"/>
  </views>
</lcl>
```

```text
error LCL-R081 at 5:31: Line 2 of `drawings/flow.drawio` holds a compressed page, which this reader does not read: in Draw.io, choose File, then Properties, turn off Compressed, and save the file again.
```

**What to do.** In Draw.io, choose File, then Properties, turn off Compressed, and save the file again. For an Excalidraw file, save the drawing, not a library, from a current Excalidraw, and draw an element the reader refuses with a shape it draws. Fixture 128 gives:

```text
error[LCL-R081]: Line 76 of `drawings/selection.excalidraw` holds an element of type `selection`, which this reader does not draw.
```

A BPMN file that a process engine or a generator wrote holds a model with no diagram: open it in a BPMN modeler, which lays it out, and save it. A choreography or a conversation is refused, since the reader draws processes and collaborations; draw the exchange as pools joined by message flows. Fixture 132 gives:

```text
error[LCL-R081]: `diagrams/placeless.bpmn` holds no diagram, no `<BPMNDiagram>`, so nothing in it has a place: open it in a BPMN modeler, which lays it out, and save it.
error[LCL-R081]: Line 3 of `diagrams/choreography.bpmn` holds a `<choreography>`, part of a choreography or a conversation, which this reader does not draw.
```

### `LCL-R082` A drawing or the page it names cannot be read

The file is not a drawing its reader can read: its XML or its JSON is broken, an Excalidraw file writes a key twice in one object or is not of `"type": "excalidraw"`, it declares a document type, its root element is not one of the kind, a cell names a parent that does not exist, or the page the view names with `page` is not in the file, or two pages share that name. For a BPMN file: its root is not `definitions` in the namespace of BPMN 2.0, whatever its prefix, a shape or an edge draws an element the model does not hold, or the diagram the view names with `diagram` is neither the `id` of a diagram nor the element a diagram's plane draws.

| | |
|---|---|
| **Severity** | error |
| **Pass** | resolution |
| **Fixture** | [fixture 122](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/122-drawio-file-cannot-be-read), [fixture 128](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/128-excalidraw-file-cannot-be-read), [fixture 132](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/132-bpmn-file-cannot-be-read) |
| **Since** | 2026-12-13 |

**Why.** The reader takes the places, labels and links of a drawing as the file gives them, so a part it cannot read would leave a hole in the drawing or a line to nowhere. A document type is refused, since its entities can make a small file expand without bound or read other files of the machine, and Draw.io never writes one. A page is found by its id, then by its name; a name two pages share does not say which page is meant.

```xml title="drawings/flow.drawio"
<mxfile host="app.diagrams.net">
  <diagram name="Overview" id="overview"><mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/></root></mxGraphModel></diagram>
  <diagram name="Detail" id="detail"><mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/></root></mxGraphModel></diagram>
</mxfile>
```

```xml
<?xml version="1.0" encoding="UTF-8"?>
<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">
  <document id="example" title="An example"/>
  <views>
    <drawio id="flow" source="drawings/flow.drawio" page="Details"/>
  </views>
</lcl>
```

```text
error LCL-R082 at 5:59: `drawings/flow.drawio` cannot be read: it has no page `Details`; its pages are `Overview` and `Detail`.
```

**What to do.** Name a page the message lists, by its name or, when two pages share a name, by its id. For a file whose XML or JSON is broken, open it in its tool and save it again. Fixture 128 gives, for a key written twice:

```text
error[LCL-R082]: Line 6 of `drawings/twice.excalidraw` cannot be read: it writes the key `x` twice in one object.
```

A BPMN file names its elements by their namespace, so `bpmn:`, `bpmn2:` and no prefix read the same, and a file of BPMN 1 or a prefix bound to another namespace is refused. A view whose `diagram` names nothing gets the list of the file's diagrams, each with the element it draws. Fixture 132 gives:

```text
error[LCL-R082]: Line 2 of `diagrams/prefix.bpmn` cannot be read: it is not a BPMN 2.0 file: its root element is `<bpmn:definitions>`, and a BPMN file's is `<definitions>` in the namespace `http://www.omg.org/spec/BPMN/20100524/MODEL`.
error[LCL-R082]: `diagrams/one.bpmn` cannot be read: it has no diagram `Diagram_2`; its diagrams are `Diagram_1`, of `Process_1`.
```

### `LCL-R083` A part or a tag of a drawing cannot be named

A part is drawn, but a document cannot name it: its id has a character other than a letter, a digit, `_`, `.`, `:` and `-`, is longer than 128 bytes, or is shared with another part, as a BPMN element drawn by two shapes; or a tag written on it is not an identifier of LCL or is longer than 64 bytes.

| | |
|---|---|
| **Severity** | warning |
| **Pass** | resolution |
| **Fixture** | [fixture 124](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/124-drawio-parts-bound-twice-or-wrongly), [fixture 127](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/valid/127-excalidraw-labels-strokes-and-dropped-parts), [fixture 131](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/valid/131-bpmn-notation-and-dropped-parts) |
| **Since** | 2026-12-13 |

**Why.** A drawing's ids are written by its tool, not by the author, and the document names a part by them. A part that cannot be named still belongs to the drawing, so it is drawn as backdrop, and the warning says why no appearance can reach it ([design 30](../architecture/designs/30-drawings-with-hooks.md), decision 6).

```xml title="drawings/flow.drawio"
<mxfile host="app.diagrams.net">
  <diagram name="Flow" id="flow"><mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/>
    <UserObject label="API" tags="api Public_API" id="api">
      <mxCell style="rounded=1;" vertex="1" parent="1"><mxGeometry width="120" height="60" as="geometry"/></mxCell>
    </UserObject>
  </root></mxGraphModel></diagram>
</mxfile>
```

```xml
<?xml version="1.0" encoding="UTF-8"?>
<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">
  <document id="example" title="An example"/>
  <views>
    <drawio id="flow" source="drawings/flow.drawio"/>
  </views>
</lcl>
```

```text
warning LCL-R083 at 5:31: Line 3 of `drawings/flow.drawio`: `Public_API` is not a tag a document can name: a tag has letters, digits and hyphens, and starts with a letter.
```

**What to do.** In Draw.io, give the part an id of letters, digits and `-` with Edit Data, or write its tags in lowercase with `-` between words. In Excalidraw, two elements share an id after a paste between files: tag the one you mean with a link `#tag`, and name it by its tag. In a BPMN modeler, rename the element in its properties panel; an element drawn twice, as a data store shown in two lanes, is named by the second shape's address, its id and `~2`, or by a tag. Fixture 131 gives:

```text
warning[LCL-R083]: Line 193 of `diagrams/notation.bpmn`: the element `Tâche_1` is drawn, but a document cannot name it: an address has letters, digits, `_`, `.`, `:` and `-`, at most 128 bytes.
warning[LCL-R083]: Line 184 of `diagrams/notation.bpmn`: the element `Store_orders` is drawn twice, so a document cannot name it.
```

### `LCL-R084` A drawing passes a limit of its reader

The file passes a limit of its reader: 50,000 elements of XML, 2,000 shapes and lines a page or a diagram or elements a sketch, 64 pages or diagrams, 500 points a line, 10,000 points a stroke drawn by hand before it is thinned to 500, 20,000 points in all, 500 characters a label and 2,000 a BPMN annotation, cells nested 32 deep, elements in 32 groups inside one another, or subprocesses and lanes 32 deep, or a number farther than 1,000,000 from zero or not a number.

| | |
|---|---|
| **Severity** | error |
| **Pass** | resolution |
| **Fixture** | [fixture 125](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/125-drawio-past-a-limit), [fixture 128](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/128-excalidraw-file-cannot-be-read), [fixture 132](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/132-bpmn-file-cannot-be-read) |
| **Since** | 2026-12-13 |

**Why.** Every limit is far above what a page a person reads holds, and each one stops a hostile file from making the compiler, the studio or the player work without bound. The limits are counted while the file is read, so a file of many small elements builds nothing past the limit ([design 30](../architecture/designs/30-drawings-with-hooks.md), decision 7).

```xml title="drawings/flow.drawio"
<mxfile host="app.diagrams.net">
  <diagram name="Map" id="map"><mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/>
    <mxCell id="there" value="There" vertex="1" parent="1"><mxGeometry x="2500000" width="120" height="60" as="geometry"/></mxCell>
  </root></mxGraphModel></diagram>
</mxfile>
```

```xml
<?xml version="1.0" encoding="UTF-8"?>
<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">
  <document id="example" title="An example"/>
  <views>
    <drawio id="flow" source="drawings/flow.drawio"/>
  </views>
</lcl>
```

```text
error LCL-R084 at 5:31: Line 3 of `drawings/flow.drawio`: the cell `there` has `x="2500000"`, which is not a number within 1000000 of zero.
```

**What to do.** Split the drawing into pages, each a view of its own, move the shape nearer, or shorten the label. A BPMN process too large for one diagram is split by collapsing a subprocess, whose own diagram is a view of its own. Fixture 132 gives:

```text
error[LCL-R084]: Line 9 of `diagrams/nan.bpmn`: the part `Task_1` has `x` = `NaN`, which is not a number within 1000000 of zero.
```

### `LCL-R085` Parts of a drawing have something the player draws otherwise

Parts of the drawing have something the player does not draw as the file does: colors and fonts, which the theme replaces; a shadow, a rotation or a flip; a curved line, drawn straight; a shape or an end of a line the reader does not draw; a style of connector it does not route; a second label of a line; a link, a tooltip or properties of a cell, kept out of the player; or a line with an end that joins nothing. For an Excalidraw file: colors other than its black and transparent, an opacity, an angle, an arrow curved through three points or more, an image or an embedded page, drawn as an empty box, an arrowhead the reader does not draw, and a link that is more than tags. Excalidraw's hand-drawn look, its fill patterns and its font are its style, and are drawn in the theme without a warning. For a BPMN file: the colors a modeler writes, with the attributes of `bioc:` or `color:`; what a process engine reads, as the extensions of Camunda or Zeebe, conditions and scripts, is not part of the drawing and is skipped without a warning; a collapsed subprocess whose diagram of its own lies more than three levels below the view is drawn collapsed and opens nothing, since a viewer dives at most three levels. The warning is given once for each kind in a view, with the number of parts and up to three of them.

| | |
|---|---|
| **Severity** | warning |
| **Pass** | resolution |
| **Fixture** | [fixture 121](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/valid/121-drawio-pages-containers-and-routes), [fixture 127](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/valid/127-excalidraw-labels-strokes-and-dropped-parts), [fixture 131](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/valid/131-bpmn-notation-and-dropped-parts) |
| **Since** | 2026-12-13 |

**Why.** A story draws every view in its theme, so the same entity looks the same in a drawing and on a canvas, and a morph between them keeps it. What is dropped does not change what the drawing says; what would is refused with `LCL-R081`. One warning a kind keeps a drawing of many colored parts from burying the other diagnostics ([design 30](../architecture/designs/30-drawings-with-hooks.md), decision 5).

```xml title="drawings/flow.drawio"
<mxfile host="app.diagrams.net">
  <diagram name="Flow" id="flow"><mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/>
    <mxCell id="api" value="API" style="rounded=1;fillColor=#dae8fc;strokeColor=#6c8ebf;" vertex="1" parent="1"><mxGeometry width="120" height="60" as="geometry"/></mxCell>
    <mxCell id="db" value="Store" style="shape=cylinder3;fillColor=#d5e8d4;" vertex="1" parent="1"><mxGeometry x="200" width="80" height="80" as="geometry"/></mxCell>
  </root></mxGraphModel></diagram>
</mxfile>
```

```xml
<?xml version="1.0" encoding="UTF-8"?>
<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">
  <document id="example" title="An example"/>
  <views>
    <drawio id="flow" source="drawings/flow.drawio"/>
  </views>
</lcl>
```

```text
warning LCL-R085 at 5:31: The parts `api` and `db` of `drawings/flow.drawio` have colors written in the file: they are drawn in the theme's colors.
```

**What to do.** Nothing, if the view reads well in the theme. To silence the warning, remove what it names in the drawing's tool. Fixture 131 gives, for a task colored in bpmn.io:

```text
warning[LCL-R085]: The part `element~42` of `diagrams/notation.bpmn` has colors written in the file: it is drawn in the theme's colors.
```

### `LCL-R087` The file of a drawn view was not given to the compiler

The compiler was given the path of a Draw.io, an Excalidraw or a BPMN file and not its text, as a browser that listed the files of a folder without reading them, so the view is drawn as a note and its `part` and `tag` are not checked.

| | |
|---|---|
| **Severity** | warning |
| **Pass** | resolution |
| **Fixture** | None: the test `a_drawio_view_whose_file_was_not_read_is_drawn_as_a_note_with_a_warning` in [`crates/lcl/tests/resolution.rs`](https://github.com/ortisun/lonely-chart/blob/develop/crates/lcl/tests/resolution.rs) |
| **Since** | 2026-12-13 |

**Why.** A studio shows a plan while it loads, and the command line, which reads every file, checks the bindings. The warning says why the drawing is missing, and the plan keeps the written appearances in a row so the story still plays.

**What to do.** Give the compiler the file's text: the command line reads it, and `compile(source, files, texts)` of `@lonely-chart/compiler` takes it in the browser ([the guide](../guide/language/compile-in-the-browser.md)).

```text
warning[LCL-R087]: The Draw.io file `services.drawio` was not read here: this compiler was given its path and not its text, so the view is drawn as a note and its `part` and `tag` are not checked. `lonely-chart validate` reads it.
```

### `LCL-R088` An appearance names a part or a tag its drawing does not have

An appearance of a drawn view names with `part` an id no part of the file has, or with `tag` a tag no part carries.

| | |
|---|---|
| **Severity** | error |
| **Pass** | resolution |
| **Fixture** | [fixture 123](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/123-drawio-part-or-tag-not-found), [fixture 129](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/129-excalidraw-tag-not-found-or-bound-wrongly), [fixture 133](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/133-bpmn-tag-not-found-or-bound-wrongly) |
| **Since** | 2026-12-13 |

**Why.** A story reveals and points at what its appearances name, so a name that binds nothing would leave a scene acting on nothing. The message offers the nearest tag or id when one is close, says when a tag was written with `part` or an id with `tag`, and lists the drawing's tags when it has ten or fewer.

```xml title="drawings/flow.drawio"
<mxfile host="app.diagrams.net">
  <diagram name="Flow" id="flow"><mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/>
    <UserObject label="API gateway" tags="gateway" id="gw">
      <mxCell style="rounded=1;" vertex="1" parent="1"><mxGeometry width="120" height="60" as="geometry"/></mxCell>
    </UserObject>
  </root></mxGraphModel></diagram>
</mxfile>
```

```xml
<?xml version="1.0" encoding="UTF-8"?>
<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">
  <document id="example" title="An example"/>
  <model>
    <entities>
      <entity id="gateway" title="API gateway"/>
    </entities>
  </model>
  <views>
    <drawio id="flow" source="drawings/flow.drawio">
      <appearances>
        <appearance entity="gateway" tag="gatway"/>
      </appearances>
    </drawio>
  </views>
</lcl>
```

```text
error LCL-R088 at 12:43: `drawings/flow.drawio` has no part tagged `gatway`. Write `gateway`.
  fix: replace it with `gateway`
```

**What to do.** Accept the fix, or write a tag or an id the drawing has. Draw.io shows a shape's id and tags in Edit Data, Control-M on a selected shape; Excalidraw shows a shape's tags as its link, Control-K on a selected shape; a BPMN modeler shows an element's id and its documentation, which holds its tags, in its properties panel. Fixture 133 gives:

```text
error[LCL-R088]: `diagrams/money.bpmn` has no part tagged `reveiw`. Write `review`.
error[LCL-R088]: `diagrams/money.bpmn` has no part `Store_ledgr`. Write `Store_ledger`.
```

### `LCL-R089` An appearance binds a part of its drawing wrongly

An appearance binds a part of a drawn view in a way the view cannot draw: a tag that marks several parts, an id two parts share, an entity on a line, a relation on a box, a part another appearance draws already, a relation whose line joins boxes that are not its entities, a line with a free end bound to a relation, both `part` and `tag` or neither, or no `entity`, `relation` or `id`.

| | |
|---|---|
| **Severity** | error |
| **Pass** | resolution |
| **Fixture** | [fixture 124](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/124-drawio-parts-bound-twice-or-wrongly), [fixture 129](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/129-excalidraw-tag-not-found-or-bound-wrongly), [fixture 133](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/133-bpmn-tag-not-found-or-bound-wrongly) |
| **Since** | 2026-12-13 |

**Why.** An appearance draws one part, an entity is a box and a relation a line between the boxes of its entities, either way round, so a morph carries each to its place in another view. A tag that marks several parts is a region, which a later step of [design 30](../architecture/designs/30-drawings-with-hooks.md) uses to open a hook, and not one thing an appearance can draw. A line whose box failed to bind is not checked against its relation, which would only repeat the first error.

```xml title="drawings/flow.drawio"
<mxfile host="app.diagrams.net">
  <diagram name="Flow" id="flow"><mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/>
    <UserObject label="Payments" tags="money" id="payments">
      <mxCell vertex="1" parent="1"><mxGeometry width="120" height="60" as="geometry"/></mxCell>
    </UserObject>
    <UserObject label="Ledger" tags="money" id="ledger">
      <mxCell style="shape=cylinder3;" vertex="1" parent="1"><mxGeometry x="200" width="80" height="80" as="geometry"/></mxCell>
    </UserObject>
  </root></mxGraphModel></diagram>
</mxfile>
```

```xml
<?xml version="1.0" encoding="UTF-8"?>
<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">
  <document id="example" title="An example"/>
  <model>
    <entities>
      <entity id="ledger" title="Ledger"/>
    </entities>
  </model>
  <views>
    <drawio id="flow" source="drawings/flow.drawio">
      <appearances>
        <appearance entity="ledger" tag="money"/>
      </appearances>
    </drawio>
  </views>
</lcl>
```

```text
error LCL-R089 at 12:42: The tag `money` marks 2 parts of `drawings/flow.drawio`, `payments` and `ledger`, and an appearance draws one. Name one of them with `part`, or tag one shape alone.
```

**What to do.** Name one part with `part`, or tag one shape alone; draw entities with boxes and relations with lines between their boxes, once each.

In a BPMN file, an entity is drawn by an event, an activity, a gateway, a data element, a pool, a lane, a group or an annotation, and a relation by a flow; a data association joins its data element and the activity that holds it. Fixture 133 gives:

```text
error[LCL-R089]: The tag `money` marks 2 parts of `diagrams/money.bpmn`, `Task_charge` and `Task_refund`, and an appearance draws one. Name one of them with `part`, or tag one shape alone.
error[LCL-R089]: The line `Flow_charge` joins `Task_review` (the entity `review`) and `Task_charge` (the entity `charge`), but the relation `refunds` goes from `review` to `refund`: bind the two boxes to `review` and `refund`, or draw another relation.
```

### `LCL-R090` A hook hangs on nothing

A hook names a tag or a part its drawing does not have, writes `tag` or `part` on a view that is not drawn from a file, or hangs `on` an appearance its view does not have.

| | |
|---|---|
| **Severity** | error |
| **Pass** | resolution |
| **Fixture** | [fixture 135](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/135-hook-hangs-on-nothing-or-opens-nothing) |
| **Since** | 2026-12-13 |

**Why.** A hook opens its view from a region of the drawing, the smallest rectangle around what it hangs on, and a name that matches nothing gives no region. Only a drawn view has tags and parts; any view has appearances, so a canvas, a Mermaid view or an image view hangs a hook `on` one of them ([design 30](../architecture/designs/30-drawings-with-hooks.md), decision 11).

```xml
<?xml version="1.0" encoding="UTF-8"?>
<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">
  <document id="example" title="An example"/>
  <model>
    <entities>
      <entity id="window" title="Thirty days"/>
      <entity id="receipt" title="A receipt"/>
    </entities>
  </model>
  <views>
    <canvas id="policy">
      <appearances>
        <appearance entity="window" at="160, 400"/>
      </appearances>
      <hooks>
        <hook on="windw" view="summary"/>
      </hooks>
    </canvas>
    <canvas id="summary">
      <appearances>
        <appearance entity="receipt" at="160, 400"/>
      </appearances>
    </canvas>
  </views>
</lcl>
```

```text
error LCL-R090 at 16:19: The view `policy` has no appearance `windw` to hang this hook on. Write `window`.
  fix: replace it with `window`
```

**What to do.** Write the tag, the part or the appearance as the drawing or the view writes it; the message offers the nearest name when one is close. On a view that is not drawn from a file, hang the hook `on` an appearance.

### `LCL-R091` A hook opens no other view

A hook's `view` or `dive` names a view the document does not have, or the hook's own view.

| | |
|---|---|
| **Severity** | error |
| **Pass** | resolution |
| **Fixture** | [fixture 135](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/135-hook-hangs-on-nothing-or-opens-nothing) |
| **Since** | 2026-12-13 |

**Why.** A hook shows another view beside the region or dives into it; a view that does not exist cannot be drawn, and a view that opens itself would draw itself inside itself.

```xml
<?xml version="1.0" encoding="UTF-8"?>
<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">
  <document id="example" title="An example"/>
  <model>
    <entities>
      <entity id="window" title="Thirty days"/>
      <entity id="receipt" title="A receipt"/>
    </entities>
  </model>
  <views>
    <canvas id="policy">
      <appearances>
        <appearance entity="window" at="160, 400"/>
      </appearances>
      <hooks>
        <hook on="window" view="sumary"/>
      </hooks>
    </canvas>
    <canvas id="summary">
      <appearances>
        <appearance entity="receipt" at="160, 400"/>
      </appearances>
    </canvas>
  </views>
</lcl>
```

```text
error LCL-R091 at 16:33: The document has no view `sumary` to open. Write `summary`.
  fix: replace it with `summary`
```

**What to do.** Name another view of the document; the message offers the nearest identifier when one is close.

### `LCL-R092` A hook is written wrongly

A hook writes both `tag` and `part`, or two of `tag`, `part` and `on`, or none of them; two of `image`, `view` and `dive`, or none; the same name as another hook of its view; or its view has more than 64 hooks. A hook that shows an `image` writes no `caption`.

| | |
|---|---|
| **Severity** | error |
| **Pass** | resolution |
| **Fixture** | [fixture 135](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/135-hook-hangs-on-nothing-or-opens-nothing) |
| **Since** | 2026-12-13 |

**Why.** A hook hangs on one thing and opens one view or picture in one way, so a story that opens it means one thing. `open` names a hook by its `id`, or by the tag, part or appearance it hangs on, so two hooks of a view cannot share a name. 64 hooks are more than a viewer can tell apart on one drawing. The caption of a picture is its text alternative, which a screen reader and the outline read (WCAG 2.2, success criterion 1.1.1).

```xml
<?xml version="1.0" encoding="UTF-8"?>
<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">
  <document id="example" title="An example"/>
  <model>
    <entities>
      <entity id="window" title="Thirty days"/>
      <entity id="receipt" title="A receipt"/>
    </entities>
  </model>
  <views>
    <canvas id="policy">
      <appearances>
        <appearance entity="window" at="160, 400"/>
      </appearances>
      <hooks>
        <hook on="window" view="summary" dive="summary"/>
      </hooks>
    </canvas>
    <canvas id="summary">
      <appearances>
        <appearance entity="receipt" at="160, 400"/>
      </appearances>
    </canvas>
  </views>
</lcl>
```

```text
error LCL-R092 at 16:9: This hook writes both `view` and `dive`, and a hook opens one thing: keep one of them.
```

**What to do.** Keep one of `tag`, `part` and `on`, and one of `image`, `view` and `dive`; give one of two hooks of the same name another `id`; split a view of more than 64 hooks; write what a picture shows in its `caption`.

### `LCL-R093` A hook hangs on an appearance that moves

A hook hangs `on` an appearance that a `move` of some scene moves, or whose `at`, `size`,
`from` or `to` is an expression of signals.

| | |
|---|---|
| **Severity** | error |
| **Pass** | resolution |
| **Fixture** | [fixture 135](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/135-hook-hangs-on-nothing-or-opens-nothing) |
| **Since** | 2026-12-13 |

**Why.** The compiler works out the region of a hook, and the place of its callout beside it, once, from where the appearance is written; an appearance that moves, by a `move` or by a signal while the story plays, would leave its hook and its callout behind.

```xml
<?xml version="1.0" encoding="UTF-8"?>
<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">
  <document id="example" title="An example"/>
  <model>
    <entities>
      <entity id="window" title="Thirty days"/>
      <entity id="receipt" title="A receipt"/>
    </entities>
  </model>
  <views>
    <canvas id="policy">
      <appearances>
        <appearance entity="window" at="160, 400"/>
      </appearances>
      <hooks>
        <hook on="window" dive="summary"/>
      </hooks>
    </canvas>
    <canvas id="summary">
      <appearances>
        <appearance entity="receipt" at="160, 400"/>
      </appearances>
    </canvas>
  </views>
  <stories>
    <story id="main">
      <objectives>
        <objective id="see"><statement>See the window.</statement></objective>
      </objectives>
      <scenes>
        <scene id="one" view="policy" covers="see">
          <actions>
            <reveal target="window"/>
            <move target="window" to="900, 400"/>
          </actions>
        </scene>
      </scenes>
    </story>
  </stories>
</lcl>
```

```text
error LCL-R093 at 16:19: The appearance `window` moves in a scene, so the place this hook hangs on is not known when compiling. Hang the hook on an appearance that stands still.
```

**What to do.** Hang the hook on an appearance that stands still, such as the frame of a group, or move a copy of the appearance and hang the hook on the one that stays.

### `LCL-R094` An image cannot be shown

The picture a hook shows cannot be read, is not a PNG, a JPEG or a WebP file, has the bytes
of another type than its name says, has more than 2 MiB, 8,192 pixels a side or 16,777,216
pixels, is animated, is a JPEG whose EXIF orientation is not 1, or takes the images of the
document past 16 MiB or 67,108,864 pixels together.

| | |
|---|---|
| **Severity** | error |
| **Pass** | resolution |
| **Fixture** | [fixture 138](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/138-image-refused-or-cleaned) |
| **Since** | 2026-12-13 |

**Why.** A picture enters a story that others open, so the compiler reads its bytes as
hostile ([design 30](../architecture/designs/30-drawings-with-hooks.md), decision 17). An SVG
can hold a script and links, so a drawing enters as an asset of a set, which is sanitized.
The type comes from the bytes, never from the name alone, so one file cannot pass for
another. The limits keep a plan that a browser can decode, 4 bytes a pixel. An animation
would play on the browser's clock, outside the story's and past reduced motion. The plan's
copy leaves EXIF out, so a turned JPEG would be drawn turned.

```xml title="screens/diagram.svg"
<svg xmlns="http://www.w3.org/2000/svg" width="200" height="100"><rect width="200" height="100"/></svg>
```

```xml
<?xml version="1.0" encoding="UTF-8"?>
<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">
  <document id="example" title="An example"/>
  <model>
    <entities>
      <entity id="form" title="The form"/>
    </entities>
  </model>
  <views>
    <canvas id="journey">
      <appearances>
        <appearance entity="form" at="160, 400"/>
      </appearances>
      <hooks>
        <hook on="form" image="screens/diagram.svg" caption="The form as drawn"/>
      </hooks>
    </canvas>
  </views>
</lcl>
```

```text
error LCL-R094 at 15:32: The image `screens/diagram.svg` cannot be shown: it is an SVG drawing, and a drawing enters a story as an asset of a set, which is sanitized: export it as a PNG, or add it to a set.
```

**What to do.** Do what the message says: export the picture as a PNG, a JPEG or a WebP
file, save one frame of an animation, save a photograph upright, make it smaller, or show
fewer pictures.

### `LCL-R095` An image carries metadata the plan leaves out

The picture a hook shows carries EXIF, XMP, a text chunk, a comment, Photoshop's data or
bytes after its end, which the copy in the plan leaves out.

| | |
|---|---|
| **Severity** | warning |
| **Pass** | resolution |
| **Fixture** | [fixture 138](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/138-image-refused-or-cleaned) |
| **Since** | 2026-12-13 |

**Why.** A photograph's EXIF can hold where and when it was taken and with what camera, and
a text chunk the name of its author: a story that is shared should not carry them without
the author knowing ([design 30](../architecture/designs/30-drawings-with-hooks.md),
decision 18). The compiler shows a copy without them, and says what it left out. The bytes
of this example's picture are written in base 64: a PNG of 2 by 1 pixels whose text chunk
names an author.

```base64 title="screens/form.png"
iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAIAAAB7QOjdAAAAEHRFWHRBdXRob3IAQS4gV3JpdGVyTKstdwAAAA9JREFUeJxj+P//PwMDAwAO+AL+yYuD9QAAAABJRU5ErkJggg==
```

```xml
<?xml version="1.0" encoding="UTF-8"?>
<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">
  <document id="example" title="An example"/>
  <model>
    <entities>
      <entity id="form" title="The form"/>
    </entities>
  </model>
  <views>
    <canvas id="journey">
      <appearances>
        <appearance entity="form" at="160, 400"/>
      </appearances>
      <hooks>
        <hook on="form" image="screens/form.png" caption="The form the customer fills in"/>
      </hooks>
    </canvas>
  </views>
</lcl>
```

```text
warning LCL-R095 at 15:32: The image `screens/form.png` carries the text chunk `tEXt`, which the plan's copy leaves out, so a picture does not carry where, when and with what it was made.
```

**What to do.** Nothing, if the copy is what you want. To quiet the warning, save the
picture without its metadata, for example by exporting it again with the metadata option
off.

### `LCL-R096` An image was not read here

The compiler was given the path of a picture a hook shows and not its bytes, as the studio
gives the paths of a folder: the picture is not checked, the callout takes the proportions
of 16 by 9, and the plan lists no image for it.

| | |
|---|---|
| **Severity** | warning |
| **Pass** | resolution |
| **Fixture** | none: every fixture is compiled with its folder, which gives the bytes; `crates/lcl/tests/images.rs` compiles a package that lists a picture and gives none of it |
| **Since** | 2026-12-13 |

**Why.** A compiler in a page reads only what the page gives it. The story still plays: the
callout shows the caption, and says "The image is not with this plan." where the picture
would be ([design 30](../architecture/designs/30-drawings-with-hooks.md), decision 20). The
warning says why the picture is missing, so an author does not look for a fault in the
document. The block before the example names a file the folder lists without giving what it
holds.

```listed title="screens/form.png"
```

```xml
<?xml version="1.0" encoding="UTF-8"?>
<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">
  <document id="example" title="An example"/>
  <model>
    <entities>
      <entity id="form" title="The form"/>
    </entities>
  </model>
  <views>
    <canvas id="journey">
      <appearances>
        <appearance entity="form" at="160, 400"/>
      </appearances>
      <hooks>
        <hook on="form" image="screens/form.png" caption="The form the customer fills in"/>
      </hooks>
    </canvas>
  </views>
</lcl>
```

```text
warning LCL-R096 at 15:32: The image `screens/form.png` was not read here: this compiler was given its path and not its bytes, so its callout shows the caption and says the image is not with the plan. `lonely-chart validate` reads it.
```

**What to do.** Nothing in the document. Play it from the offline file of
`lonely-chart build --html` or from `lonely-chart serve`, which carry the picture.

## Semantic: `LCL-V`

The semantic pass checks what holds across the document once its references are bound:
the transitions of components along each story, the signals derived from each other, and
the scenes a story can reach. It runs only when the passes before it reported no error.

### `LCL-V001` A component does not declare a transition

A scene sets a component to a state that the component cannot reach from its current state.

| | |
|---|---|
| **Severity** | error |
| **Pass** | semantic |
| **Fixture** | [fixture 29](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/29-undeclared-state-transition) |
| **Since** | 2026-12-11 |

**Why.** A component declares its transitions, so a story cannot show a state change the model does not allow. For a component of an imported library, the related place is the import, because the transitions are declared in the library.

```yaml
lcl: 1.0
document:
  id: example
  title: An example
components:
  - id: packet
    initial: data
    states:
      - {name: data, text: DATA}
      - {name: segment, text: TCP | DATA}
      - {name: frame, text: ETH | IP | TCP | DATA}
    transitions:
      - {from: data, to: segment}
      - {from: segment, to: frame}
model:
  entities:
    - {id: message, component: packet}
stories:
  - id: main
    scenes:
      - id: down
        actions:
          - set-state: {target: message, state: frame}
```

```text
error LCL-V001 at 23:49: `packet` declares no transition from `data` to `frame`. From `data` it can go to `segment`.
  related at 12:5: The transitions of `packet` are declared here.
```

```yaml
lcl: 1.0
document:
  id: example
  title: An example
components:
  - id: packet
    initial: data
    states:
      - {name: data, text: DATA}
      - {name: segment, text: TCP | DATA}
      - {name: frame, text: ETH | IP | TCP | DATA}
    transitions:
      - {from: data, to: segment}
      - {from: segment, to: frame}
model:
  entities:
    - {id: message, component: packet}
stories:
  - id: main
    scenes:
      - id: down
        actions:
          - set-state: {target: message, state: segmnet}
```

```text
error LCL-V001 at 23:49: `packet` has no state `segmnet`. Did you mean `segment`?
  fix: replace it with `segment`
```

**What to do.** Declare the transition in the component, or set the states in an order it allows. The check runs only where the state before the action is the same on every path, so a state that depends on a choice is not checked.

### `LCL-V002` Bindings form a cycle

Two or more values are defined by each other.

| | |
|---|---|
| **Severity** | error |
| **Pass** | semantic |
| **Fixture** | [fixture 30](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/30-binding-cycle) |
| **Since** | 2026-12-11 |

**Why.** A cycle has no value to start from, so the player could not compute it.

```yaml
lcl: 1.0
document:
  id: example
  title: An example
model:
  signals:
    - id: width
      value: =height * 2
    - id: height
      value: =width / 2
```

```text
error LCL-V002 at 8:14: `width` and `height` are defined by each other. Give one of them a value that does not read the other.
  related at 10:14: `height` reads `width` here.
```

**What to do.** Give one of the signals a value that does not read the other, such as an initial value or an expression of other signals.

### `LCL-V003` A scene cannot be reached

No path through a story leads to one of its scenes.

| | |
|---|---|
| **Severity** | error |
| **Pass** | semantic |
| **Fixture** | None: the example below is the test |
| **Since** | 2026-12-11 |

**Why.** A scene that no path reaches is never played, and its objectives are never met. A story starts at its first scene; a scene leads to its `next`, to the scenes of its choices, or, with neither, to the scene after it.

```yaml
lcl: 1.0
document:
  id: example
  title: An example
stories:
  - id: main
    scenes:
      - id: start
        next: end
      - id: forgotten
      - id: end
```

```text
error LCL-V003 at 10:13: No path through the story reaches `forgotten`. Lead to it with `next` or a choice from another scene, or remove it.
```

**What to do.** Lead to the scene with `next` or a choice from another scene, or remove it.

### `LCL-V004` A group holds itself

A group is one of its own members, directly or through groups it holds.

| | |
|---|---|
| **Severity** | error |
| **Pass** | semantic |
| **Fixture** | [fixture 38](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/38-group-holds-itself) |
| **Since** | 2026-12-11 |

**Why.** An action on a group acts on its members, and on the members of the groups it holds. A group that holds itself has no end to that list, and no bounds to frame. The cycle is reported once, at the first group of the document that is in it.

```yaml
lcl: 1.0
document:
  id: example
  title: An example
model:
  entities:
    - id: transport
    - id: network
views:
  - id: stack
    kind: canvas
    appearances:
      - {entity: transport, shape: rectangle, at: [100, 100], size: [300, 80]}
      - {entity: network, shape: rectangle, at: [100, 200], size: [300, 80]}
      - {id: upper, members: [transport, lower]}
      - {id: lower, members: [network, upper]}
```

```text
error LCL-V004 at 15:42: The group `upper` holds itself, through `lower`. A group cannot hold a group that holds it.
  related at 16:40: The group `lower` holds `upper` here.
```

**What to do.** Remove one group of the cycle from the members of the other. A group may hold another group, and an appearance may belong to several groups, as long as no group comes back to itself.

### `LCL-V005` A group lists a member twice

The `members` of a group name the same appearance twice.

| | |
|---|---|
| **Severity** | error |
| **Pass** | semantic |
| **Fixture** | [fixture 39](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/39-member-listed-twice) |
| **Since** | 2026-12-11 |

**Why.** The second mention adds nothing, and it is most often a slip for another member, so the compiler asks rather than guess.

```yaml
lcl: 1.0
document:
  id: example
  title: An example
model:
  entities:
    - id: transport
    - id: network
views:
  - id: stack
    kind: canvas
    appearances:
      - {entity: transport, shape: rectangle, at: [100, 100], size: [300, 80]}
      - {entity: network, shape: rectangle, at: [100, 200], size: [300, 80]}
      - {id: layers, members: [transport, network, transport]}
```

```text
error LCL-V005 at 15:52: The group `layers` lists `transport` twice. Remove one of them.
  related at 15:32: `transport` is first listed here.
```

**What to do.** Remove one of the two, or replace it with the member you meant.

### `LCL-V016` The class of a claim does not fit the kind of its evidence

A record's `claim` is a class its `kind` does not take. A `source` takes `source-backed`, `documented`, `inferred` and `unverified`; an `interface` and a `document` take `documented`, `inferred` and `unverified`; a `test` takes `test-backed`, `inferred` and `unverified`; a `capture` takes `observed`, `inferred` and `unverified`. Only a capture is `observed`: `Evidence of the kind source cannot be observed. Only a capture of the running application shows a claim as observed.`

| | |
|---|---|
| **Severity** | error |
| **Pass** | semantic |
| **Fixture** | [fixture 98](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/98-evidence-claims-too-much) |
| **Since** | 2026-12-12 |

**Why.** A reader trusts a story by its classes, so a class must not claim more than its pointer shows. An interface description is written by hand and states intent, not what the code does; `test-backed` means that a test asserts the claim and passed in a recorded run, which a line of source cannot show; `observed` means that a browser saw the running application do it ([decision record 48](../architecture/decisions/0048-explore-captures-the-running-application-with-a-headless-chromium-in-the-sandbox.md), [decision record 32](../architecture/decisions/0032-a-story-cites-its-evidence-in-the-document.md)). The message offers no fix: which weaker class is right is the author's to choose.

```yaml
lcl: 1.0
document:
  id: example
  title: An example
repositories:
  - id: platform
    revision: 076d833c88aebe2da6ed245dddd7b36daf2badcd
evidence:
  - id: capture-evidence
    kind: interface
    claim: source-backed
    repository: platform
    path: openapi.json
    operation: POST /payments/{id}/capture
model:
  entities:
    - {id: capture, evidence: [capture-evidence]}
```

```text
error LCL-V016 at 11:12: Evidence of the kind `interface` cannot be `source-backed`. An interface description is written by hand and states what is intended, not what the code does. It takes `documented`, `inferred`, `unverified`.
```

**What to do.** Choose a class the kind takes: `documented` for what a description or a page states, `unverified` for a pointer not yet checked. To back the claim with the source, add a record of the kind `source` that points at the code.

### `LCL-V017` A view shows an entity or a relation twice

Two appearances of one view show the same entity, or the same relation.

| | |
|---|---|
| **Severity** | error |
| **Pass** | semantic |
| **Fixture** | [fixture 45](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/45-an-entity-twice-in-a-view) |
| **Since** | 2026-12-12 |

**Why.** The player knows what it draws by the entity or the relation an appearance shows,
and an action names the entity, as `spotlight: pod`. Of two appearances of `pod` in one view
the player would draw one and drop the other without a word, and no action could say which
it meant. A thing silently left out breaks the rule that nothing is ignored, so it is an
error. Another view may show the same entity: the rule holds within one view.

```yaml
lcl: 1.0
document:
  id: example
  title: An example
model:
  entities:
    - {id: pod, title: Pod}
views:
  - id: cluster
    kind: canvas
    appearances:
      - {entity: pod, shape: rectangle, at: [100, 100], size: [200, 80], text: Pod}
      - {entity: pod, id: pod-2, shape: rectangle, at: [100, 400], size: [200, 80], text: Pod}
```

```text
error LCL-V017 at 13:18: The view `cluster` already shows the entity `pod`, and a view shows each entity once: the player would draw only one of them. Remove this appearance, or make it show an entity of its own.
  related at 12:18: `pod` first appears here.
```

**What to do.** Remove the second appearance, or declare a second entity, such as
`{id: pod-2, title: Pod}`, and give the appearance `entity: pod-2`. For a relation, declare a
second relation.

### `LCL-V018` A component names a state twice

Two states of one component have the same `name`.

| | |
|---|---|
| **Severity** | error |
| **Pass** | semantic |
| **Fixture** | [fixture 78](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/78-state-named-twice) |
| **Since** | 2026-12-12 |

**Why.** An action asks for a state by its name, as `<set-state target="message" state="data"/>`;
of two states of that name the player could only pick one. The XSD says the same with the
key `state` of each component, so the compiler and an editor agree. There is no fix, since
which state to rename is not certain.

```xml
<?xml version="1.0" encoding="UTF-8"?>
<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">
  <document id="example" title="An example"/>
  <components>
    <component id="packet" title="Packet" initial="data">
      <states>
        <state name="data" text="DATA"/>
        <state name="data" text="RAW DATA"/>
      </states>
    </component>
  </components>
</lcl>
```

```text
error LCL-V018 at 8:22: The component `packet` already has the state `data`. Give this state another name, or remove it.
  related at 7:22: The state `data` is here.
```

**What to do.** Give one of the states another name, and use that name where the transitions
and the actions mean it.

### `LCL-V019` A component names a state it does not declare

The `initial` of a component, or the `from` or the `to` of one of its transitions, names a
state the component does not declare in `states`.

| | |
|---|---|
| **Severity** | error |
| **Pass** | semantic |
| **Fixture** | [fixture 79](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/79-state-not-declared) |
| **Since** | 2026-12-12 |

**Why.** A transition to a state that does not exist could never be played, and a component
that starts in one has no text to show. The XSD says the same with the key references
`initial`, `from` and `to` of each component. The fix is the declared state nearest to the
name written, when one is near.

```xml
<?xml version="1.0" encoding="UTF-8"?>
<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">
  <document id="example" title="An example"/>
  <components>
    <component id="packet" title="Packet" initial="data">
      <states>
        <state name="data" text="DATA"/>
        <state name="segment" text="TCP | DATA"/>
      </states>
      <transitions>
        <transition from="data" to="segmnet"/>
      </transitions>
    </component>
  </components>
</lcl>
```

```text
error LCL-V019 at 11:37: `segmnet` is not a state of the component `packet`, whose states are `data`, `segment`. End the transition at one of them.
  fix: replace it with `segment`
```

**What to do.** Correct the name to one of the states listed, or declare the state.

### `LCL-V020` A function of an expression is given the wrong number of values

A function is called with fewer or more values than it takes.

| | |
|---|---|
| **Severity** | error |
| **Pass** | semantic |
| **Fixture** | [fixture 113](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/113-function-given-the-wrong-count) |
| **Since** | 2026-12-12 |

**Why.** Each function takes a fixed number of values, or at least two for `min` and `max`. A missing value has no default, since a guess would draw a part where the author did not mean it.

```xml
<?xml version="1.0" encoding="UTF-8"?>
<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">
  <document id="example" title="An example"/>
  <model>
    <signals>
      <signal id="h" initial="1"/>
      <signal id="kept" value="=clamp(h, 0)"/>
    </signals>
  </model>
</lcl>
```

```text
error LCL-V020 at 7:33: `clamp` takes 3 values, and is given 2. Write it as `clamp(value, lowest, highest)`.
```

**What to do.** Give the function the values the message names, in the order of its written form.

### `LCL-V021` A comparison stands where a number is needed, or a number where a comparison is

A comparison, which gives true or false, is the value of a field or of an operator that needs a number; or the first value of `if` is a number, not a comparison.

| | |
|---|---|
| **Severity** | error |
| **Pass** | semantic |
| **Fixture** | [fixture 114](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/114-comparison-where-a-number-is-needed) |
| **Since** | 2026-12-12 |

**Why.** A position, a size or a signal is a number, and true or false is not one. Taking true as 1 without saying so would draw a part at a place the author did not write.

```xml
<?xml version="1.0" encoding="UTF-8"?>
<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">
  <document id="example" title="An example"/>
  <model>
    <signals>
      <signal id="h" initial="1"/>
      <signal id="small" value="=h &lt; 0.5"/>
    </signals>
  </model>
</lcl>
```

```text
error LCL-V021 at 7:34: `h < 0.5` is a comparison, which gives true or false, where a number is needed. Choose a number with it, as `if(h < 0.5, 1, 0)`.
```

**What to do.** Choose a number with the comparison, as `if(h < 0.5, 1, 0)`, or compare the number that `if` takes first.

### `LCL-V022` An expression costs more than a binding may

An expression costs more than 500 operations, counting one for each number, name, operator and call, and the cost of each derived signal it reads, each time it reads it.

| | |
|---|---|
| **Severity** | error |
| **Pass** | semantic |
| **Fixture** | [fixture 115](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/115-expression-costs-too-much) |
| **Since** | 2026-12-12 |

**Why.** The player evaluates every binding at every frame, and a frame has 16 milliseconds. A limit known when compiling keeps a story that plays on one machine playing on every other: 200 bindings of 479 operations each take a median of 0.44 milliseconds a frame in Node on an Apple M3 Max ([the note](../verification/2026-12-12-two-hundred-bindings-a-frame.md)).

```xml
<?xml version="1.0" encoding="UTF-8"?>
<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">
  <document id="example" title="An example"/>
  <model>
    <signals>
      <signal id="h" initial="1"/>
      <signal id="a" value="=h * h * h * h * h * h * h * h * h * h * h * h * h * h * h * h"/>
      <signal id="b" value="=a + a + a + a + a + a + a + a + a + a + a + a + a + a + a + a"/>
    </signals>
  </model>
</lcl>
```

```text
error LCL-V022 at 8:29: This expression costs 527 operations with the signals it reads, more than the 500 a binding may cost, since the player evaluates it at every frame. Write it more simply.
```

**What to do.** Write the expression more simply, or read a derived signal fewer times: a value read in several places costs each time it is read.

### `LCL-V023` An open names no hook of the view on screen

`open` names a hook that the view on screen at that moment of the story does not have, along some path of the story.

| | |
|---|---|
| **Severity** | error |
| **Pass** | semantic |
| **Fixture** | [fixture 136](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/136-hook-opened-where-it-is-not) |
| **Since** | 2026-12-13 |

**Why.** A hook belongs to its view: the story opens what the viewer can see, the region the callout or the dive starts from. The semantic pass follows the view on screen along every path, through each transition, dive and rise, and reports `open` only where every path agrees on the view.

```xml
<?xml version="1.0" encoding="UTF-8"?>
<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">
  <document id="example" title="An example"/>
  <model>
    <entities>
      <entity id="window" title="Thirty days"/>
      <entity id="receipt" title="A receipt"/>
    </entities>
  </model>
  <views>
    <canvas id="policy">
      <appearances>
        <appearance entity="window" at="160, 400"/>
      </appearances>
      <hooks>
        <hook on="window" view="summary"/>
      </hooks>
    </canvas>
    <canvas id="summary">
      <appearances>
        <appearance entity="receipt" at="160, 400"/>
      </appearances>
    </canvas>
  </views>
  <stories>
    <story id="main">
      <objectives>
        <objective id="see"><statement>See the window.</statement></objective>
      </objectives>
      <scenes>
        <scene id="one" view="policy" covers="see">
          <actions>
            <reveal target="window"/>
            <open hook="receipt"/>
          </actions>
        </scene>
      </scenes>
    </story>
  </stories>
</lcl>
```

```text
error LCL-V023 at 34:25: The view `policy`, on screen here, has no hook `receipt`. Its hooks are `window`.
```

A BPMN view has hooks no line writes, its drill-downs, named by the `id` of each collapsed subprocess whose diagram the file holds; the message lists them with the others. An `open` in a BPMN view whose file this compiler was given only by its path is not reported, since its drill-downs are not known there.

**What to do.** Open the hook once the story is in its view, or name a hook of the view on screen; the message lists them, and the views that have a hook of that name.

### `LCL-V024` A close has nothing open to close

`close` comes where no callout is open and the story has not dived into a view, along some path of the story.

| | |
|---|---|
| **Severity** | error |
| **Pass** | semantic |
| **Fixture** | [fixture 136](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/136-hook-opened-where-it-is-not) |
| **Since** | 2026-12-13 |

**Why.** `close` closes the callout open, otherwise rises out of the last dive. With neither, it would do nothing, and an action that does nothing misleads the author reading the story.

```xml
<?xml version="1.0" encoding="UTF-8"?>
<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">
  <document id="example" title="An example"/>
  <model>
    <entities>
      <entity id="window" title="Thirty days"/>
      <entity id="receipt" title="A receipt"/>
    </entities>
  </model>
  <views>
    <canvas id="policy">
      <appearances>
        <appearance entity="window" at="160, 400"/>
      </appearances>
      <hooks>
        <hook on="window" view="summary"/>
      </hooks>
    </canvas>
    <canvas id="summary">
      <appearances>
        <appearance entity="receipt" at="160, 400"/>
      </appearances>
    </canvas>
  </views>
  <stories>
    <story id="main">
      <objectives>
        <objective id="see"><statement>See the window.</statement></objective>
      </objectives>
      <scenes>
        <scene id="one" view="policy" covers="see">
          <actions>
            <reveal target="window"/>
            <close/>
          </actions>
        </scene>
      </scenes>
    </story>
  </stories>
</lcl>
```

```text
error LCL-V024 at 34:14: Nothing is open here to close: `close` closes a view opened beside the drawing by `open`, or rises from a view the story dived into.
```

**What to do.** Remove the `close`, or open a hook before it. A callout closes by itself at the end of its scene.

### `LCL-V025` The dives of a document go round

The views a document dives into form a cycle: a view dives, through one or more views, back into itself.

| | |
|---|---|
| **Severity** | error |
| **Pass** | semantic |
| **Fixture** | [fixture 136](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/136-hook-opened-where-it-is-not) |
| **Since** | 2026-12-13 |

**Why.** A dive goes down into a view, and `close` rises back up the same way. A cycle of dives has no top: a story could dive forever, and the viewer loses where they are. The pass reports each cycle once, at the dive that closes it.

```xml
<?xml version="1.0" encoding="UTF-8"?>
<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">
  <document id="example" title="An example"/>
  <model>
    <entities>
      <entity id="system" title="System"/>
      <entity id="service" title="Service"/>
    </entities>
  </model>
  <views>
    <canvas id="system-view">
      <appearances>
        <appearance entity="system" at="760, 440"/>
      </appearances>
      <hooks>
        <hook on="system" dive="service-view"/>
      </hooks>
    </canvas>
    <canvas id="service-view">
      <appearances>
        <appearance entity="service" at="760, 440"/>
      </appearances>
      <hooks>
        <hook on="service" dive="system-view"/>
      </hooks>
    </canvas>
  </views>
</lcl>
```

```text
error LCL-V025 at 16:33: The dives of this document go round: `service-view` dives into `system-view` and `system-view` back into `service-view`. A viewer who dives along them never comes back up: remove one of these dives, or show the view beside with `view`.
```

**What to do.** Remove one of the dives of the cycle, or open that view beside the drawing with `view`, which does not go down.

### `LCL-V026` A chain of dives is too deep

A view is reached by more than 3 dives from a view no dive enters. A drill-down of a BPMN view counts as a dive, and is reported at the view's `source`.

| | |
|---|---|
| **Severity** | error |
| **Pass** | semantic |
| **Fixture** | [fixture 136](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/invalid/136-hook-opened-where-it-is-not) |
| **Since** | 2026-12-13 |

**Why.** Each dive takes the viewer one level further from the overview, and each `close` climbs one level back. The limit of 3 keeps the way back to the overview short; [design 30](../architecture/designs/30-drawings-with-hooks.md), decision 14, sets it.

```xml
<?xml version="1.0" encoding="UTF-8"?>
<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">
  <document id="example" title="An example"/>
  <model>
    <entities>
      <entity id="system" title="System"/>
      <entity id="service" title="Service"/>
      <entity id="module" title="Module"/>
      <entity id="component" title="Component"/>
      <entity id="function" title="Function"/>
    </entities>
  </model>
  <views>
    <canvas id="system-view">
      <appearances>
        <appearance entity="system" at="760, 440"/>
      </appearances>
      <hooks>
        <hook on="system" dive="service-view"/>
      </hooks>
    </canvas>
    <canvas id="service-view">
      <appearances>
        <appearance entity="service" at="760, 440"/>
      </appearances>
      <hooks>
        <hook on="service" dive="module-view"/>
      </hooks>
    </canvas>
    <canvas id="module-view">
      <appearances>
        <appearance entity="module" at="760, 440"/>
      </appearances>
      <hooks>
        <hook on="module" dive="component-view"/>
      </hooks>
    </canvas>
    <canvas id="component-view">
      <appearances>
        <appearance entity="component" at="760, 440"/>
      </appearances>
      <hooks>
        <hook on="component" dive="function-view"/>
      </hooks>
    </canvas>
    <canvas id="function-view">
      <appearances>
        <appearance entity="function" at="760, 440"/>
      </appearances>
    </canvas>
  </views>
</lcl>
```

```text
error LCL-V026 at 43:36: This dive is the fourth of a chain, `system-view` to `service-view` to `module-view` to `component-view` to `function-view`, and a chain goes at most 3 dives down: a viewer that deep has lost the overview. Dive into `function-view` from a view higher up, or show it beside with `view`.
```

**What to do.** Dive into the deepest view from a view higher up, or show it beside its parent with `view`.

## Didactic: `LCL-D`

The didactic pass checks what a story teaches, without a model: that each objective is
covered, that a scene does not show too many new things at once, and that the viewer can see
what an action, a camera or a connector uses, along every path of the story. Its findings
are warnings and infos, never errors, so a story that teaches badly still compiles and plays
([decision record 26](../architecture/decisions/0026-the-compiler-checks-what-a-story-teaches-and-never-refuses-it.md),
[design 20](../architecture/designs/20-the-didactic-pass.md)). It runs only when the passes
before it reported no error. The roadmap's fourth finding, a transition with no form for
reduced motion, has no code: lowering gives every effect its reduced form, and a test fails
when an effect lacks one.

### `LCL-D001` No scene covers an objective

A story states an objective that no scene names in its `covers`.

| | |
|---|---|
| **Severity** | warning |
| **Pass** | didactic |
| **Fixture** | [fixture 80](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/valid/80-objectives-and-new-things) |
| **Since** | 2026-12-12 |

**Why.** An objective says what a viewer can do at the end, and a scene that teaches it says so in `covers`. An objective no scene covers is either taught without being named, or not taught at all, and a reader of the story cannot tell which (Mager, *Preparing Instructional Objectives*; design 20, section 3).

```yaml
lcl: 1.0
document:
  id: example
  title: An example
stories:
  - id: main
    objectives:
      - {id: name-the-layers, statement: Name the seven layers.}
      - {id: follow-a-packet, statement: Follow a packet down the stack.}
    scenes:
      - id: the-layers
        covers: [name-the-layers]
```

```text
warning LCL-D001 at 9:14: No scene covers the objective `follow-a-packet`. Add it to the `covers` of the scene that teaches it, or remove the objective.
```

**What to do.** Add the objective to the `covers` of the scene that teaches it. If no scene teaches it, write that scene, or remove the objective.

### `LCL-D002` An objective is covered on some paths only

Every scene that covers an objective is on a branch, so a viewer can reach the end of the story without meeting it.

| | |
|---|---|
| **Severity** | info |
| **Pass** | didactic |
| **Fixture** | [fixture 80](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/valid/80-objectives-and-new-things) |
| **Since** | 2026-12-12 |

**Why.** A choice lets the viewer skip a scene. When only skipped scenes cover an objective, some viewers finish without it. That is often what the author wants, for a detour that goes deeper, so it is an information, not a warning (design 20, section 3).

```yaml
lcl: 1.0
document:
  id: example
  title: An example
stories:
  - id: main
    objectives:
      - {id: the-path, statement: Follow a request from the browser to the database.}
      - {id: the-cache, statement: Say why a cache sits before the database.}
    scenes:
      - id: the-request
        covers: [the-path]
        choices:
          - {label: Why a cache?, scene: caching}
          - {label: Go on, scene: the-end}
      - id: caching
        covers: [the-cache]
        next: the-end
      - id: the-end
        covers: [the-path]
```

```text
info LCL-D002 at 9:14: A viewer can finish the story without meeting the objective `the-cache`: only the scene `caching` covers it, on a path not every viewer takes. Cover it on every path if every viewer needs it.
```

**What to do.** If every viewer needs the objective, cover it in a scene on every path, such as the scene the branches return to. If the branch is a detour on purpose, leave it.

### `LCL-D003` A scene covers no objective

A story states objectives, and one of its scenes names none of them in `covers`.

| | |
|---|---|
| **Severity** | info |
| **Pass** | didactic |
| **Fixture** | [fixture 80](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/valid/80-objectives-and-new-things) |
| **Since** | 2026-12-12 |

**Why.** A scene that serves no objective is a candidate for removal: what does not serve the objective competes with what does (Mayer, the coherence principle). A short scene of transition or a closing can still be right, so it is an information. A story that states no objectives gets no finding of this kind.

```yaml
lcl: 1.0
document:
  id: example
  title: An example
stories:
  - id: main
    objectives:
      - {id: the-path, statement: Follow a request from the browser to the database.}
    scenes:
      - id: the-request
        covers: [the-path]
      - id: thanks
```

```text
info LCL-D003 at 12:13: The scene `thanks` covers no objective. Name the objective it serves in `covers`, or ask whether the story needs it.
```

**What to do.** Name the objective the scene serves in `covers`. If it serves none, ask whether the story needs it.

### `LCL-D004` A scene shows too many new things

A scene shows more than seven things of the model that the viewer has not met before on every path to it.

| | |
|---|---|
| **Severity** | warning |
| **Pass** | didactic |
| **Fixture** | [fixture 80](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/valid/80-objectives-and-new-things) |
| **Since** | 2026-12-12 |

**Why.** What a viewer must take in at once is limited (Sweller, cognitive load theory). Working memory holds about four chunks unaided (Cowan, 2001); a diagram stays on screen and reveals come one after another, so the limit is seven. A thing met before, even if it was hidden since, is not new. The connectors of one label count once, and the entities of one component revealed in one action count once, because a pattern repeated is learned once. A group frame and a shape of the view only are not counted.

```yaml
lcl: 1.0
document:
  id: example
  title: An example
model:
  entities:
    - id: browser
    - id: dns
    - id: balancer
    - id: web
    - id: cache
    - id: database
    - id: queue
    - id: worker
views:
  - id: system
    kind: canvas
    layout: right
    appearances:
      - {entity: browser, shape: rectangle}
      - {entity: dns, shape: rectangle}
      - {entity: balancer, shape: rectangle}
      - {entity: web, shape: rectangle}
      - {entity: cache, shape: rectangle}
      - {entity: database, shape: rectangle}
      - {entity: queue, shape: rectangle}
      - {entity: worker, shape: rectangle}
stories:
  - id: main
    scenes:
      - id: everything
        view: system
        actions:
          - reveal: [browser, dns, balancer, web, cache, database, queue, worker]
```

```text
warning LCL-D004 at 31:13: The scene `everything` shows 8 new things, more than the 7 a viewer can take in at once. Split the scene, or show some of them in an earlier scene. New here: `browser`, `dns`, `balancer`, `web`, `cache`, `database`, `queue` and `worker`.
```

**What to do.** Split the scene in two, for example the parts first and then how they connect (Mayer, the pre-training principle), or show some of the things in an earlier scene.

### `LCL-D005` An action acts on something not shown

A `spotlight`, `move`, `set-state` or `fade` names something the viewer cannot see at that point, on every path to it or on some.

| | |
|---|---|
| **Severity** | warning |
| **Pass** | didactic |
| **Fixture** | [fixture 81](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/valid/81-shown-before-used) |
| **Since** | 2026-12-12 |

**Why.** A change to something hidden happens out of sight, so the viewer sees nothing change. An action before a `reveal` of the same target later in the scene is staging, and is not reported: a thing can be moved into place, or given its state, before it appears. A target is shown when it was revealed and not hidden or faded to 0 since; a group is shown when every member is.

```yaml
lcl: 1.0
document:
  id: example
  title: An example
model:
  entities:
    - id: client
    - id: server
  relations:
    - {id: asks, from: client, to: server, label: asks}
views:
  - id: system
    kind: canvas
    appearances:
      - {entity: client, shape: rectangle, at: [100, 100], size: [200, 80]}
      - {entity: server, shape: rectangle, at: [500, 100], size: [200, 80]}
      - {relation: asks}
stories:
  - id: main
    scenes:
      - id: one
        view: system
        actions:
          - reveal: client
          - spotlight: server
```

```text
warning LCL-D005 at 25:24: The spotlight on `server` acts on something not shown, so the viewer sees nothing change there. Reveal `server` before it.
```

**What to do.** Reveal the target before the action, or move the reveal earlier in the scene. When the message says "on some of the paths that lead here", reveal it on the path that misses it.

### `LCL-D006` A camera frames something not shown

A `zoom` or a `pan` stops on something the viewer cannot see.

| | |
|---|---|
| **Severity** | warning |
| **Pass** | didactic |
| **Fixture** | [fixture 81](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/valid/81-shown-before-used) |
| **Since** | 2026-12-12 |

**Why.** The camera tells the viewer where to look. Framing something hidden shows an empty area, and a later reveal does not excuse it, because the camera has already stopped there.

```yaml
lcl: 1.0
document:
  id: example
  title: An example
model:
  entities:
    - id: client
    - id: server
  relations:
    - {id: asks, from: client, to: server, label: asks}
views:
  - id: system
    kind: canvas
    appearances:
      - {entity: client, shape: rectangle, at: [100, 100], size: [200, 80]}
      - {entity: server, shape: rectangle, at: [500, 100], size: [200, 80]}
      - {relation: asks}
stories:
  - id: main
    scenes:
      - id: one
        view: system
        actions:
          - reveal: client
          - zoom: {target: server}
```

```text
warning LCL-D006 at 25:28: The zoom frames `server`, which is not shown when the camera stops, so the viewer sees an empty area. Reveal `server` first.
```

**What to do.** Reveal the target before the zoom or the pan, or in the same `together`.

### `LCL-D007` A connector is revealed with a hidden end

A `reveal` shows a relation while one of its two ends is hidden.

| | |
|---|---|
| **Severity** | warning |
| **Pass** | didactic |
| **Fixture** | [fixture 81](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/valid/81-shown-before-used) |
| **Since** | 2026-12-12 |

**Why.** A connector is drawn to the box of each end. With one end hidden, it points at an empty place, and the viewer reads a relation to nothing. An end revealed in the same step, in the same `together` or the same `reveal`, counts as shown.

```yaml
lcl: 1.0
document:
  id: example
  title: An example
model:
  entities:
    - id: client
    - id: server
  relations:
    - {id: asks, from: client, to: server, label: asks}
views:
  - id: system
    kind: canvas
    appearances:
      - {entity: client, shape: rectangle, at: [100, 100], size: [200, 80]}
      - {entity: server, shape: rectangle, at: [500, 100], size: [200, 80]}
      - {relation: asks}
stories:
  - id: main
    scenes:
      - id: one
        view: system
        actions:
          - reveal: client
          - reveal: asks
          - reveal: server
```

```text
warning LCL-D007 at 25:21: The connector `asks` is revealed while its end `server` is hidden, so it points at nothing. Reveal `server` first, or in the same step.
```

**What to do.** Reveal both ends first, or reveal the connector together with the end it lacks.

## Lowering: `LCL-L`

The lowering pass turns a checked document into the scene description and the execution
plan that the player runs. It refuses nothing: what it reports is information about how the
document will play. It runs only when the passes before it reported no error.

### `LCL-L001` A morph has no correspondence and plays as a crossfade

A morph between two views has no entity in common, so it plays as a crossfade.

| | |
|---|---|
| **Severity** | info |
| **Pass** | lowering |
| **Fixture** | [fixture 05](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/valid/05-morph-between-views) |
| **Since** | 2026-12-11 |

**Why.** A morph moves the shapes of the same entities from one view to the other. With none in common there is nothing to move, and the player says so instead of failing.

```yaml
lcl: 1.0
document:
  id: example
  title: An example
model:
  entities:
    - id: pod
views:
  - id: cluster
    kind: canvas
    appearances:
      - entity: pod
  - id: closing
    kind: canvas
    appearances:
      - {id: thanks, shape: text, text: Thank you}
stories:
  - id: main
    scenes:
      - id: one
        view: cluster
        actions:
          - reveal: pod
          - transition: {to: closing, effect: morph, duration: 800ms}
```

```text
info LCL-L001 at 24:47: No entity appears in both `cluster` and `closing`, so this morph plays as a crossfade.
```

**What to do.** Nothing, if a crossfade is what you want: write `effect: crossfade` and the information goes. For a morph, show at least one entity in both views, so that it has something to move.

### `LCL-L002` A pan has no camera to move

A `pan` comes after a transition and before any zoom in its scene, so the camera shows the whole view and the pan does nothing.

| | |
|---|---|
| **Severity** | warning |
| **Pass** | lowering |
| **Fixture** | [fixture 40](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/valid/40-pan-without-a-camera) |
| **Since** | 2026-12-11 |

**Why.** A pan keeps the scale of the camera and moves it, and a camera that shows the whole view has nowhere to go inside it. A transition always ends on the whole view. The compiler knows this only after a transition; at the start of a scene the camera may come from the scene before, so no warning is given there.

```yaml
lcl: 1.0
document:
  id: example
  title: An example
model:
  entities:
    - id: transport
    - id: network
views:
  - id: upper
    kind: canvas
    appearances:
      - {entity: transport, shape: rectangle, at: [100, 100], size: [300, 80]}
  - id: lower
    kind: canvas
    appearances:
      - {entity: network, shape: rectangle, at: [100, 200], size: [300, 80]}
stories:
  - id: main
    scenes:
      - id: one
        view: upper
        actions:
          - reveal: transport
          - transition: {to: lower, effect: crossfade}
          - reveal: network
          - pan: network
```

```text
warning LCL-L002 at 27:18: This pan keeps the camera where it is: after a transition the whole view is shown, and a pan moves only a camera that a zoom has set. Zoom first, or remove the pan.
```

**What to do.** Zoom to the target first, then pan: `zoom: {target: network}` brings the camera close, and a later `pan` follows what moves. To frame the target at a new scale, a `zoom` alone does it.

### `LCL-L004` A view has too many boxes to lay out as a graph

A canvas view has more than 500 boxes, at least one without `at`, so automatic layout places
them on a grid in the order written instead of arranging them by their relations.

| | |
|---|---|
| **Severity** | warning |
| **Pass** | lowering |
| **Fixture** | None: an example needs 501 boxes; `crates/lcl/tests/layout.rs` generates one and is its test |
| **Since** | 2026-12-12 |

**Why.** The time of a layered layout grows faster than the number of boxes: 500 boxes take
6.6 ms natively ([the note](../verification/2026-12-12-automatic-layout.md)), and a hostile
document must not make lowering slow, natively or in a transaction of the studio. A person
does not read a graph of 500 boxes either. The grid keeps every box visible and apart: rows
of as many boxes as the square root of their number, rounded up, each cell as large as the largest box
with a gap of 40 units, from 40 units off the top-left corner. The warning is given once, on
the view's list of appearances. For the document of `crates/lcl/tests/layout.rs`, 501
entities shown once each in one view, written one to a line:

```text
warning LCL-L004 at 510:7: This view has 501 boxes to lay out, more than the 500 that automatic layout arranges as a graph, so they are placed on a grid in the order written. Give some of them `at`, or split the view.
```

**What to do.** Split the view into views of a few dozen boxes each, which a story can move
between with a transition. A box that writes `at` is still counted, since it takes part in
the layout, so giving boxes `at` helps only when every box has one: then nothing is laid out.

## History

| Date | What changed |
|---|---|
| 2026-12-14 | `LCL-S014` names the twelve colors and the four prefixes of a shade, rather than every word. |
| 2026-12-14 | A `via` with a bend that is not two numbers is `LCL-S006` (fixture 144); `LCL-S017` names `via`, `from-side` and `to-side` too, which an asset does not take (fixture 62). |
| 2026-12-14 | The example of `LCL-S006` lists the shape `diamond`; a `points` of one point is `LCL-S006` too (fixture 142). |
| 2026-12-14 | `LCL-V023` names the drill-downs of a BPMN view and is given in a document with no hook; `LCL-R085` and `LCL-V026` cover drill-downs ([design 30](../architecture/designs/30-drawings-with-hooks.md), decision 12). |
| 2026-12-13 | `LCL-S017` names `line`, `head` and `tail` too, the keys of the style of a line. |
| 2026-12-13 | `LCL-V016` takes the kind `capture` and the class `observed`; `LCL-R003` and `LCL-R004` check the picture of a capture; `LCL-S006` says when a list is empty ([decision record 48](../architecture/decisions/0048-explore-captures-the-running-application-with-a-headless-chromium-in-the-sandbox.md)). |
| 2026-12-13 | `LCL-R090` to `LCL-R093` and `LCL-V023` to `LCL-V026`, for the hooks of a view and `open` and `close`, with fixtures 135 and 136 ([design 30](../architecture/designs/30-drawings-with-hooks.md)). |
| 2026-12-13 | `LCL-R094` to `LCL-R096`, for the pictures of hooks, with fixture 138; `LCL-R092` also refuses a picture with no caption. |
| 2026-12-13 | `LCL-R080` to `LCL-R085` and `LCL-R087` to `LCL-R089` cover views drawn from a BPMN file, with fixtures 130 to 133 ([design 30](../architecture/designs/30-drawings-with-hooks.md)). |
| 2026-12-13 | `LCL-R080` to `LCL-R085` and `LCL-R087` to `LCL-R089` cover views drawn from an Excalidraw file, with fixtures 126 to 129 ([design 30](../architecture/designs/30-drawings-with-hooks.md)). |
| 2026-12-13 | `LCL-R080` to `LCL-R085` and `LCL-R087` to `LCL-R089`, for views drawn from a Draw.io file ([design 30](../architecture/designs/30-drawings-with-hooks.md)); a bundle holds `.drawio` files, which the message of `LCL-R027` names. |
| 2026-12-13 | The examples of `LCL-S004` and `LCL-S009`, which quote fixtures 21 and 23, are in XML, as the fixtures are now written; the fixtures linked from every entry are in XML but those whose error is one of YAML ([the note](../verification/2026-12-13-the-fixtures-in-xml.md)). |
| 2026-12-13 | The examples of `LCL-S040`, `LCL-R070`, `LCL-R071` and `LCL-V020` to `LCL-V022` are in XML, and a diagnostic of an expression in XML points at its part; `LCL-R070` says where to declare a signal in the document's spelling; `LCL-S015` is given only in YAML. |
| 2026-12-12 | `LCL-R061` calls a logo of `lonely-chart/logos`, whose owner is not recorded, "the mark of a product" ([decision record 44](../architecture/decisions/0044-the-logos-of-products-are-held-as-trademarks-outside-the-projects-licenses.md)). |
| 2026-12-12 | `LCL-R044`, `LCL-R049` and `LCL-R023` refuse a library or a layer held in both spellings; `LCL-R047` names the layer of XML that discovery writes ([decision record 43](../architecture/decisions/0043-every-file-of-lcl-is-written-in-xml-and-checked-by-a-generated-xsd.md)). |
| 2026-12-12 | The reader of XML: `LCL-P018` to `LCL-P025`, and `LCL-P026` for a conversion; `LCL-V018` and `LCL-V019` for the states of a component; the examples may be written in XML ([decision record 39](../architecture/decisions/0039-xml-is-the-primary-syntax-of-lcl-and-its-xsd-the-normative-contract.md)). |
| 2026-12-12 | `LCL-R062`, a `stroke` or a `stroke-width` on a badge ([decision record 41](../architecture/decisions/0041-a-product-without-a-licensed-logo-is-named-by-a-badge.md)). |
| 2026-12-12 | `LCL-R061`, a `stroke` or a `stroke-width` on the mark of a product ([decision record 38](../architecture/decisions/0038-a-product-mark-is-drawn-as-its-owner-draws-it.md)). |
| 2026-12-12 | `LCL-S040` refuses an expression of more than 1,000 parts; `LCL-V022` gives the measured time of the limit. |
| 2026-12-12 | The codes of expressions: `LCL-S040`, `LCL-R070`, `LCL-R071`, `LCL-V020`, `LCL-V021` and `LCL-V022`. |
| 2026-12-12 | `LCL-R047` to `LCL-R051`, for generated layers and overrides, and `LCL-R002` for a layer named twice and an object overridden twice ([decision record 34](../architecture/decisions/0034-an-authors-document-reads-a-generated-layer-and-overrides-it-by-id.md)). |
| 2026-12-12 | `LCL-V017`, a view that shows an entity or a relation twice. |
| 2026-12-12 | `LCL-S030` to `LCL-S035`, `LCL-V016` and `LCL-R046`, the codes of evidence ([decision record 32](../architecture/decisions/0032-a-story-cites-its-evidence-in-the-document.md)). |
| 2026-12-12 | Libraries of the author's own: `LCL-R043` to `LCL-R045`, `LCL-R005` and `LCL-R006` for a library in the story's folder, and the bundle of a library in `LCL-R025` to `LCL-R029` ([decision record 31](../architecture/decisions/0031-a-library-of-the-authors-own-lives-in-the-storys-folder.md)). |
| 2026-12-12 | `LCL-R040` lists the links of an ambiguous pair even when the file has one link the other way round, where it offered that reverse as the fix. |
| 2026-12-12 | Mermaid views: the errors `LCL-R033` to `LCL-R037`, `LCL-R040` and `LCL-R041`, and the warnings `LCL-R038`, `LCL-R039` and `LCL-R042`; an example may carry its Mermaid file in an `mmd` block; `LCL-R032` shows an image, since the compiler refuses a Mermaid file that is a link first ([decision record 29](../architecture/decisions/0029-a-mermaid-file-is-read-by-a-subset-reader-in-the-compiler.md)). |
| 2026-12-12 | Bundles: the errors `LCL-R020` to `LCL-R030` and `LCL-R032`, and the warning `LCL-R031`, given by reading and writing a `.lcpkg` ([decision record 27](../architecture/decisions/0027-a-bundle-is-a-strict-zip-checked-whole-before-use.md)). |
| 2026-12-12 | The didactic pass: the warnings `LCL-D001`, `LCL-D004` to `LCL-D007` and the infos `LCL-D002` and `LCL-D003`; the example of `LCL-L002` reveals what it pans to ([decision record 26](../architecture/decisions/0026-the-compiler-checks-what-a-story-teaches-and-never-refuses-it.md)). |
| 2026-12-12 | Automatic layout: the error `LCL-S016` and the warning `LCL-L004` ([decision record 14](../architecture/decisions/0014-automatic-layout-runs-in-the-compiler.md)). |
| 2026-12-11 | The compiler's "stage" is called "pass", as decided with the owner's delegation, so that "stage" names only the stage of a timeline ([the brief](../project/briefs/2026-12-11-the-owner-delegates-the-pending-decisions.md)). |
| 2026-12-11 | `LCL-S014` and `LCL-S015` added. `LCL-P005` says to remove a marker before the document, with a fix; `LCL-S007` offers the two readings of a number without its unit; `LCL-S005` covers `scenes`, now required in a story. |
| 2026-12-11 | `LCL-P016` refuses an escape cut by a character of several bytes, where the parser panicked. |
| 2026-12-11 | Groups and pan: `LCL-S013`, `LCL-R007`, `LCL-V004`, `LCL-V005` and the warning `LCL-L002` ([design 6](../architecture/designs/06-groups-and-pan.md)). |
| 2026-12-11 | `LCL-P017`: a document reports at most 100 diagnostics, and says how many more it has. |
| 2026-12-11 | `LCL-P012` is given from the size of a file, before it is read. |
| 2026-12-11 | The lowering stage is built: every entry shows the compiler's own messages. |
| 2026-12-11 | The semantic stage is built: its entries show the compiler's own messages. |
| 2026-12-11 | The resolution stage is built: its entries show the compiler's own messages, and the examples are compiled in an empty folder. |
| 2026-12-11 | The schema stage is built: its entries show the compiler's own messages, run by a test. |
| 2026-12-11 | First written, with the parse stage built ([the parser spike](../verification/2026-12-11-the-parser-spike.md)) and the codes of the later stages as their fixtures expect them. |
