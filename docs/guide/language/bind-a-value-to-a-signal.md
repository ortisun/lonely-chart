---
title: "Bind a value to a signal"
type: guide
area: language
date: 2026-12-12
summary: "Declare a signal, derive others from it with expressions, bind the place of a part to them, check the document, and correct what the compiler reports about an expression."
---

# Bind a value to a signal

A signal is a value of the model that changes while a story plays, such as the width `h`
of a secant line that shrinks toward 0. An expression, a value written after `=`, reads
signals, so a place or a size bound to it follows the signal. This page declares a signal,
derives two others from it, binds the end of a line to them, checks the document, reads the
expressions in the plan, and corrects what the compiler reports. Every operator and function
is in [the reference of expressions](../../reference/expressions.md).

## What it does

```mermaid
flowchart LR
    set["set h to 0.05<br/>an action of a scene"] --> h["h<br/>an input signal"]
    h --> x["secant-end-x<br/>=960 + h * unit"]
    h --> y["secant-end-y<br/>=540 - (2 * h + h * h) * unit"]
    x --> at["at of end-point<br/>=secant-end-x - 10, =secant-end-y - 10"]
    y --> at
```

Key: a box is a signal or a value bound to signals, and an arrow says what reads what.
An input signal has an initial value that an action `set` changes; a derived signal is an
expression of others; a value of a part bound to them follows them at every frame. The
compiler checks every expression before the plan is written, and writes each as a tree the
player evaluates at every frame without reading LCL.

## Declare the signals

The examples are in XML, the primary spelling of LCL; each step also gives its YAML, the
second spelling, which means the same
([Write a document in XML](write-a-document-in-xml.md)).

1.  In `<model>`, list the `<signals>`. An input signal has an `initial` value and, for a
    slider, a `range`; a derived signal has a `value` that is an expression:

    ```xml
    <model>
      <signals>
        <signal id="h" initial="1" range="0.05, 1"/>
        <signal id="unit" initial="100"/>
        <signal id="secant-end-x" value="=960 + h * unit"/>
        <signal id="secant-end-y" value="=540 - (2 * h + h * h) * unit"/>
      </signals>
    </model>
    ```

    In YAML the same signals are `- {id: h, initial: 1, range: [0.05, 1]}` and
    `- {id: secant-end-x, value: =960 + h * unit}` under `model: signals:`.

    A minus sign between names has a space on each side: `secant-end-x` is one name, and
    `h - 1` is a subtraction. In XML a comparison writes `<` as `&lt;`, since an attribute
    cannot hold `<`: `value="=if(h &lt; 0.5, 1, 0)"`.

2.  Bind the values of a part to the signals. Each number of a point is a number or an
    expression, and the numbers are separated by a comma:

    ```xml
    <appearance id="end-point" shape="ellipse" at="=secant-end-x - 10, =secant-end-y - 10" size="20, 20"/>
    ```

    A comma inside the parentheses of a function belongs to the expression, so
    `at="=max(h, 0.5) * 100, 490"` is a point of two numbers. In YAML the point is
    `at: [=secant-end-x - 10, =secant-end-y - 10]`, and an expression that holds a comma is
    quoted there: `at: ["=max(h, 0.5) * 100", 490]`.

3.  Animate the input signal with `set` in a scene:

    ```xml
    <actions>
      <set signal="h" to="0.05" duration="3s" easing="ease-in-out"/>
    </actions>
    ```

    In YAML: `- set: {signal: h, to: 0.05, duration: 3s, easing: ease-in-out}`.

## A worked example

Fixture 10, `tests/fixtures/valid/10-expressions-and-signals/document.lcl.xml`, is the secant
line of x² at x = 1, written as above. Check it:

```bash
lonely-chart validate tests/fixtures/valid/10-expressions-and-signals/document.lcl.xml
```

```text
Checked 1 file: no problems.
```

Build its plan, from a copy named `secant.lcl.xml`:

```bash
lonely-chart build secant.lcl.xml
```

```text
Wrote `secant.plan.json`.
Checked 1 file: no problems. Built 1 plan.
```

The plan lists the signals in its model, each derived one with its expression and the tree
of it, so `secant-end-x` is written:

```json
{
  "id": "secant-end-x",
  "initial": null,
  "range": null,
  "value": {
    "expression": "=960 + h * unit",
    "tree": {"op": "+", "args": [{"number": 960}, {"op": "*", "args": [{"signal": "h"}, {"signal": "unit"}]}]}
  }
}
```

and the first number of the `at` of `end-point` is the binding
`{"expression": "=secant-end-x - 10", "tree": {"op": "-", "args": [{"signal": "secant-end-x"}, {"number": 10}]}}`.
The `to` of the `set` is the number `0.05`. Written in YAML with `lonely-chart convert --to
yaml secant.lcl.xml`, the document gives the same plan, byte for byte.

## Play it

Write the offline file and open it:

```bash
lonely-chart build --html secant.lcl.xml
```

```text
Wrote `secant.plan.json`.
Wrote `secant.html`.
Each offline file carries the text of its document, comments included, to edit it. Write one without it for an audience with `--play-only`.
Checked 1 file: no problems. Built 1 plan.
```

Press **Play**. The line and its two ends appear in the first second, then `h` moves from 1
to 0.05 over three seconds, and the end bound to `secant-end-x` and `secant-end-y` slides
down the line toward the start, so the secant turns toward the tangent. The player works out
every binding at the time of each frame, so a seek, a reverse or a pause shows the same
picture at the same time.

![The secant line at 1.3 seconds: a long line from the start point at the middle of the canvas up and to the right to its end, with the label h shrinks toward 0, and the outline listing the three steps](../../assets/language/secant-line-start-light.jpg)

![The same scene at its end, 4.0 seconds: the end has come down next to the start point, so the line is nearly a point](../../assets/language/secant-line-end-light.jpg)

## Correct a name the compiler does not know

Fixture 111 writes `=secant-end-x-10` without the spaces of a minus sign, and misspells
`unit`. Check it:

```bash
lonely-chart validate tests/fixtures/invalid/111-expression-reads-an-unknown-name
```

```text
error[LCL-R070]: `secant-end-x-10` is not a signal of this document. A minus sign between names has spaces around it, so `secant-end-x-10` is one name. Write `secant-end-x - 10`.
  --> tests/fixtures/invalid/111-expression-reads-an-unknown-name/document.lcl.xml:20:57
   |
20 |         <appearance id="end-point" shape="ellipse" at="=secant-end-x-10, 530" size="20, 20"/>
   |                                                         ^^^^^^^^^^^^^^^
   = fix: replace it with `secant-end-x - 10`

error[LCL-R070]: `units` is not a signal of this document. Did you mean `unit`?
  --> tests/fixtures/invalid/111-expression-reads-an-unknown-name/document.lcl.xml:22:54
   |
22 |         <appearance id="label" shape="text" at="=h * units, 100" size="300, 60" text="h"/>
   |                                                      ^^^^^
   = fix: replace it with `unit`

Checked 1 file: 2 errors, 0 warnings, 0 info.
```

The command ends with the status 1. Write `secant-end-x - 10` and `unit`, as each fix says,
and the document checks with no problems. A diagnostic points at the part of the expression
it is about in either spelling, also after a reference such as `&lt;` in XML.

## When it goes wrong

| What you see | Why, and what to do |
|---|---|
| `LCL-S040` "`(` is not closed. Close it with `)`." | A parenthesis is left open. Close it |
| `LCL-S040` "`origin.x` reads a property of a part, which an expression cannot do in this version" | An expression reads numbers and signals. Declare a signal for the value and read it |
| `LCL-S040` "`<` compares a second time" | `1 < h < 2` chains two comparisons. Compare once, or choose with `if` |
| `LCL-P018` "A value cannot hold `<`. Write `&lt;`." | In XML, write a comparison's `<` as `&lt;`: `value="=if(h &lt; 0.5, 1, 0)"` |
| `LCL-S006` "`at` takes a point `x, y`, and `=max(h, 10, 490` is not one" | In XML a parenthesis left open keeps the commas after it in the expression. Close it: `at="=max(h, 10), 490"` |
| `LCL-S015` "`=max(width` opens a parenthesis that it does not close" | In YAML, in a list on one line a comma ends an element. Quote the expression: `"=max(width, 120)"` |
| `LCL-R070` "… is not a signal of this document" | Put spaces around a minus sign, correct the name, or declare the signal |
| `LCL-R071` "… is not a function of an expression" | Call a function of [the table](../../reference/expressions.md#the-functions) |
| `LCL-V020` "`clamp` takes 3 values, and is given 2" | Give the values of the written form the message shows |
| `LCL-V021` "… is a comparison, which gives true or false, where a number is needed" | Choose a number with it: `if(h < 0.5, 1, 0)` |
| `LCL-V022` "This expression costs … operations" | Write it more simply, or read a costly derived signal fewer times |
| `LCL-V002` "… are defined by each other" | Give one of the signals a value that does not read the other |

## Limits

*   A value that is not a finite number, as a division by zero gives, leaves its part out of
    that frame rather than drawing it at infinity.
*   The studio does not move a part whose place is an expression: a drag says "Its place is
    an expression, which the studio does not solve from a drag yet. Change it in the code."
*   A zoom or a pan does not frame a part whose place is an expression by where its signals
    put it.
*   An expression reads numbers and signals, not the properties of a part such as
    `origin.x`, and there are no named constants.
*   A text field takes no expression.
*   A division by zero is not refused when compiling, since it depends on the values of the
    signals.

## Related pages

*   [Expressions](../../reference/expressions.md), every operator, function and limit.
*   [Check a document](check-a-document.md), reading what `validate` reports.
*   [Build a plan](build-a-plan.md), the JSON the player reads.
*   [Diagnostics](../../reference/diagnostics.md), each code with its reason.

## History

| Date | What changed |
|---|---|
| 2026-12-13 | Fixtures 10 and 111 are in XML alone: the worked example converts fixture 10 to YAML to compare the plans, and the correction checks fixture 111 as it is. |
| 2026-12-13 | The examples are in XML, the primary spelling, with their YAML; the worked example checks the twin of XML of fixture 10, and the correction converts fixture 111 to XML first; `LCL-P018` and `LCL-S006` for an expression in XML. |
| 2026-12-12 | "Play it": the player evaluates the bindings, and the limit that said it did not is gone ([the note](../../verification/2026-12-12-two-hundred-bindings-a-frame.md)). |
| 2026-12-12 | First written, with the expressions the compiler checks and writes into the plan. |
