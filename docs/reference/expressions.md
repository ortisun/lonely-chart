---
title: "Expressions"
type: reference
area: reference
date: 2026-12-12
summary: "Every operator, function, type and limit of an expression, the value after = that reads signals, what the compiler checks in it, and the tree the plan carries."
---

# Expressions

This page lists everything an expression may hold: the value that starts with `=`, such as
`at="=960 + h * unit, 540"` in XML or `at: [=960 + h * unit, 540]` in YAML, which reads the
signals of the model. It gives the operators
in the order they group, every function, the two types, the names, the limits, the
diagnostics, and the tree the compiler writes into the plan. The list of functions is
complete: a test compares it with `FUNCTIONS` of `crates/lcl/src/expression.rs`.
[Bind a value to a signal](../guide/language/bind-a-value-to-a-signal.md) writes one and
corrects what the compiler reports.

## How to read an entry

Each table gives what is written in the expression, what it gives, and an example with its
value. An expression is checked by the compiler, which refuses an expression it cannot
evaluate; the rules come from [design 1, decision 5](../architecture/designs/01-the-lonely-chart-language.md#2-decisions):
an expression is pure, typed and bounded, and cannot define a function, loop, recurse or
read anything outside the document.

## Where an expression is written

An expression is the same in both spellings of a document. XML, the primary spelling, holds
it in the text of an attribute; YAML, the second, in a value
([the XML spelling](xml.md#the-mapping)).

| Where | In XML | In YAML |
|---|---|---|
| The `value` of a signal, which makes it a derived signal | `<signal id="secant-end-x" value="=960 + h * unit"/>` | `- {id: secant-end-x, value: =960 + h * unit}` |
| A number of an appearance, and each number of its point, size or region | `at="=secant-end-x - 10, =secant-end-y - 10"` | `at: [=secant-end-x - 10, =secant-end-y - 10]` |
| The `to` of an action `set` | `<set signal="h" to="=h / 2" duration="1s"/>` | `- set: {signal: h, to: =h / 2, duration: 1s}` |

A text field takes no expression: `text="=h"` is the text `=h`. What each spelling asks of
the characters of an expression:

| Character | In XML | In YAML |
|---|---|---|
| A comma inside the parentheses of a function, in a point, a size or a region | Belongs to the expression: `at="=max(h, 120), 490"` | Ends an element of a list on one line, so the expression is quoted: `at: ["=max(h, 120)", 490]` ([`LCL-S015`](diagnostics.md#lcl-s015)) |
| `<` of a comparison | Written `&lt;`, since an attribute cannot hold `<` ([`LCL-P018`](diagnostics.md#lcl-p018)): `value="=if(h &lt; 0.5, 1, 0)"` | Written as it is, in a quoted value when the expression holds a comma: `value: "=if(h < 0.5, 1, 0)"` |

`lonely-chart convert` writes each form from the other, and both give the same plan. A
diagnostic points at the part of the expression it is about in either spelling, also after
a reference such as `&lt;`. The inspector of the studio shows an expression as the document
writes it, with `<` for `&lt;` in XML, and takes one typed the same way
([the studio](studio.md)).

## The values

| Written | What it is | Example |
|---|---|---|
| Digits, with a fraction after a point | A number | `12`, `0.05` |
| A name of lowercase letters, digits and hyphens | The value of the signal of that identifier at the time of the frame | `h`, `secant-end-x` |
| A name followed by `(`, values separated by `,`, and `)` | A call of a [function](#the-functions) | `max(h, 2)` |
| `(`, an expression, `)` | The expression, grouped | `(2 + h) * unit` |

A hyphen inside a name joins its parts, so `h-1` is one name. A minus sign has a space on
each side: `h - 1`. `LCL-R070` offers the spaces when a name splits into signals and
numbers, as `secant-end-x-10` into `secant-end-x - 10`. A number has a digit before its
point (`0.5`, not `.5`) and no exponent. There are no named constants: write `3.14159`.

## The operators

From the tightest to the loosest. Operators of one row group from the left, except `^`,
which groups from the right.

| Operator | What it gives | Example and its value |
|---|---|---|
| `^` | The first value raised to the second | `2 ^ 3 ^ 2` is 512; `2 ^ -1` is 0.5 |
| `-` before a value | The value with its sign changed. It is looser than `^` | `-2 ^ 2` is -4 |
| `*`, `/`, `%` | The product, the quotient, the remainder with the sign of the first value | `7 % 4` is 3; `-7 % 4` is -3 |
| `+`, `-` | The sum, the difference | `10 - 4 - 3` is 3 |
| `<`, `<=`, `>`, `>=`, `==`, `!=` | A comparison, true or false. One comparison an expression: `1 < h < 2` is refused | `h > 1` |

## The functions

Trigonometry is in radians. `if` takes a comparison first; every other function takes
numbers.

| Function | Written | What it gives |
|---|---|---|
| `abs` | `abs(value)` | The value without its sign |
| `atan2` | `atan2(y, x)` | The angle of the point (x, y) from the x axis, in radians |
| `ceil` | `ceil(value)` | The smallest whole number not below the value |
| `clamp` | `clamp(value, lowest, highest)` | The value kept between a lowest and a highest |
| `cos` | `cos(angle)` | The cosine of an angle in radians |
| `exp` | `exp(value)` | e raised to the value |
| `floor` | `floor(value)` | The largest whole number not above the value |
| `if` | `if(comparison, when-true, when-false)` | The second value when the comparison holds, the third when it does not |
| `lerp` | `lerp(start, end, fraction)` | The value that fraction of the way from the start to the end |
| `ln` | `ln(value)` | The natural logarithm |
| `max` | `max(first, second, ...)` | The largest of two or more values |
| `min` | `min(first, second, ...)` | The smallest of two or more values |
| `round` | `round(value)` | The nearest whole number, a half rounded up: `round(-2.5)` is -2 |
| `sin` | `sin(angle)` | The sine of an angle in radians |
| `sqrt` | `sqrt(value)` | The square root |
| `tan` | `tan(angle)` | The tangent of an angle in radians |

## The types

| Type | What gives it | Where it goes |
|---|---|---|
| A number | A number, a signal, an arithmetic operator, every function | Every place an expression is written, and every value of an operator or a function but the first of `if` |
| True or false | A comparison | Only the first value of `if` |

A comparison where a number is needed, or a number where `if` needs a comparison, is
[`LCL-V021`](diagnostics.md#lcl-v021): taking true as 1 without saying so would draw a part
where the author did not write it.

## The limits

| Limit | Value | Why |
|---|---|---|
| Nesting, in parentheses, calls and operators | 32 levels | Reading and evaluating stay within a small stack, on every machine |
| Length | 1,000 numbers, names and signs | An expression longer than this costs more than 500 operations anyway; refusing it while reading keeps every pass that walks its tree within a small stack |
| Cost, with the derived signals it reads | 500 operations | The player evaluates each binding at every frame: one operation for each number, name, operator and call, and the cost of each derived signal read, each time it is read |
| Signals defined by each other | Refused | A cycle has no value to start from ([`LCL-V002`](diagnostics.md#lcl-v002)) |

A division by zero is not refused, since it depends on the values of signals: it gives an
infinity, or a value that is not a number for `0 / 0`.

## What the compiler checks

| Pass | Code | What it refuses |
|---|---|---|
| Schema | [`LCL-S040`](diagnostics.md#lcl-s040) | An expression that cannot be read: a parenthesis left open, an operator with no value after it, two values with no operator between them, a chained comparison, too deep a nesting, more than 1,000 parts, or the property of a part, such as `origin.x`, which an expression cannot read in this version |
| Resolution | [`LCL-R070`](diagnostics.md#lcl-r070) | A name that is not a signal of the document |
| Resolution | [`LCL-R071`](diagnostics.md#lcl-r071) | A call of a function that is not in the table above |
| Semantic | [`LCL-V020`](diagnostics.md#lcl-v020) | A function given fewer or more values than it takes |
| Semantic | [`LCL-V021`](diagnostics.md#lcl-v021) | A comparison where a number is needed, or a number where `if` needs a comparison |
| Semantic | [`LCL-V022`](diagnostics.md#lcl-v022) | An expression that costs more than 500 operations |
| Semantic | [`LCL-V002`](diagnostics.md#lcl-v002) | Derived signals defined by each other |

## In the plan

The plan carries each expression as a [binding](plan.md#a-value), the text as written and
its tree, so the runtime evaluates the tree and never reads LCL:

```json
{"expression": "=secant-end-x - 10", "tree": {"op": "-", "args": [{"signal": "secant-end-x"}, {"number": 10}]}}
```

| Node of the tree | Keys | What the runtime does |
|---|---|---|
| A number | `number` | Gives it |
| A signal | `signal` | Gives the value of the signal at the time of the frame |
| An operator or a function | `op`, `args` | Applies `op` to the values of `args`: an operator as written, `neg` for a minus sign before a value, or the name of a function |

## In the player

The runtime evaluates every binding of a view at the time of each frame, from the value each
signal has then (`evaluate`, `signalReader` and `bound` of
[`@lonely-chart/visual-runtime`](player.md#lonely-chartvisual-runtime)):

| Rule | What it means |
|---|---|
| An input signal | Takes its `initial` value, 0 when it writes none, until a `set` moves it |
| A `set` | Moves the signal from the value it has to the value of `to`, with the easing of the step, over its duration. A `to` that is an expression reads the signals as the steps before it in the scene leave them |
| A derived signal | Is its expression of the others, worked out once a frame |
| A value that is not a finite number | Is left out of the frame, as if the part did not write it: a division by zero does not throw a part to infinity |
| A tree deeper than 1,024 levels, an operator the runtime does not know, or a call given the wrong number of values | Gives a value that is not a number. The compiler writes none of them; the bound is for a plan that reaches the player without it, through `?plan=` |

The runtime writes each tree once as a flat program for a stack and keeps it for the next
frame. 200 bindings take a median of 0.02 milliseconds a frame for the bindings of a story
such as fixture 10, and 0.44 milliseconds when each costs 479 operations, under the budget
of 2 milliseconds, in Node 26 on an Apple M3 Max
([the note](../verification/2026-12-12-two-hundred-bindings-a-frame.md)). `lcl::expression::evaluate` is the evaluation in
Rust; `packages/visual-runtime/test/expressions.json`, which a test of the compiler writes,
holds the cases on which the runtime must give the same value, every operator and function
among them.

## Related pages

*   [Bind a value to a signal](../guide/language/bind-a-value-to-a-signal.md), the task.
*   [The plan](plan.md), where the bindings and the signals are written.
*   [Diagnostics](diagnostics.md), each code with its reason and an example.
*   [Design 9](../architecture/designs/09-timelines-in-a-document.md), how a timeline
    becomes signals and bindings.

## History

| Date | What changed |
|---|---|
| 2026-12-13 | "Where an expression is written" gives each place in XML, the primary spelling, and in YAML, with what each spelling asks of a comma, `<` and `&`. |
| 2026-12-12 | The player evaluates bindings at every frame; an expression has at most 1,000 parts ([the note](../verification/2026-12-12-two-hundred-bindings-a-frame.md)). |
| 2026-12-12 | First written, with the expressions the compiler reads, checks and writes into the plan. |
