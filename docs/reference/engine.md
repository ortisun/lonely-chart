---
title: "The animation engine"
type: reference
area: reference
date: 2026-12-11
summary: "Every object, animation, rate function, paint, constant and error of the animation engine of @lonely-chart/visual-runtime, with its defaults, and the ports a recording takes."
---

# The animation engine

This page lists everything a program of the animation engine can use, as
`@lonely-chart/visual-runtime` exports it: the recording and the timeline, the objects, the
coordinate systems and plots, TeX with its braces, matrices and tables, solids and the camera
in space, indication, graphs and files, the animations, the rate functions, the paints and the
constants, then the errors. The list is
complete for the engine of 2026-12-11 and grouped by kind, alphabetical inside a group. How
to write a timeline is in [Animate with a timeline](../guide/engine/animate-with-a-timeline.md),
how a name of Manim maps to these in [Coming from Manim](../guide/engine/coming-from-manim.md),
and why the engine is built this way in [the animation engine](../architecture/animation-engine.md).

## How to read an entry

A table gives the item, how it is made or called in TypeScript, and what it does with its
defaults. Lengths are in scene units: the frame is 8 units high and 14.22 wide, with the
origin at its center and y going up. A stroke width is in hundredths of a scene unit, as in
Manim. Times are in seconds in a program and in milliseconds in a timeline. Every option is
optional unless the entry says otherwise. The examples are run by the tests of
`packages/visual-runtime/test/`, named beside each group.

## The recording and the timeline

| Item | Signature | What it does |
|---|---|---|
| `record` | `(construct: (stage: Stage) => void, options?: RecordOptions) => Timeline` | Runs the program once, synchronously, and gives its timeline. Throws when a recording is already under way |
| `RecordOptions` | `{ measureText?: TextMeasure; tex?: TexRenderer }` | The ports: how a text is measured (estimated from its characters by default), and how TeX is typeset (none by default) |
| `Stage.add`, `Stage.remove` | `(...mobjects: Mobject[]) => Stage` | Puts objects on the stage over the others, or takes them off; a member of a group leaves and the rest stays |
| `Stage.play` | `(...animations: (Animation \| Animate)[], options?: PlayOptions) => Stage` | Plays animations together, as one step that lasts as long as the longest. `PlayOptions` is `{ runTime?, rateFunc?, caption? }`, applied to every animation of the call |
| `Stage.wait` | `(seconds = 1, options?: { caption?: string }) => Stage` | One step in which time passes and updaters run |
| `Stage.nextSection` | `(name: string) => Stage` | Starts a named part here, which a viewer can jump to |
| `Stage.caption` | `(text: string, seconds: number) => Stage` | Words shown and read from now, for a time |
| `Stage.bringToFront`, `Stage.sendToBack`, `Stage.clear` | `(...mobjects) => Stage`, `() => Stage` | The order of drawing; everything off the stage |
| `Stage.camera` | `CameraFrame` | The camera, an object that is moved, scaled and animated like the others |
| `Stage.background` | `Paint \| null` | The paint of the canvas, or null for the canvas of the theme |
| `Stage.mobjects`, `Stage.time` | `readonly Mobject[]`, `number` | What is on the stage, and the time of the recording in seconds |
| `Timeline.durationMs` | `number` | How long the timeline lasts |
| `Timeline.steps` | `readonly Step[]` | `{ startMs, durationMs, animations }` of each `play` and `wait`; `animations` is 0 for a wait |
| `Timeline.sections`, `Timeline.captions` | `readonly Section[]`, `readonly Caption[]` | `{ name, startMs }`; `{ text, startMs, endMs }`. The words of a play stay through the waits after it until other words |
| `Timeline.frameAt` | `(timeMs: number, options?: { reducedMotion?: boolean }) => Frame` | The frame at a time, held inside the timeline; always the same for the same time |
| `Timeline.seek` | `(timeMs: number) => readonly Mobject[]` | Puts every object of the recording in its state at a time and gives those on the stage |
| `Timeline.stepAt`, `Timeline.captionAt`, `Timeline.reducedTime` | `(timeMs) => number`, `string \| null`, `number` | The index of the step at a time; its words; the time shown instead with reduced motion (the end of a step that animates, the start of a wait) |
| `Traced` | `{ trace(visit, durationMs): void }` | An object that needs the past: the stage gives it every moment of the finished timeline once |

```ts
const timeline = record((stage) => {
  stage.play(create(new Square()), { caption: "A square is drawn." });
  stage.wait(0.5);
});
timeline.durationMs; // 1500
timeline.captionAt(1200); // "A square is drawn."
```

`test/engine.test.ts` and `test/engine-guide.test.ts` run these.

## Objects

### Every object

`Mobject` is the base of every object, and `Group` holds any objects. Each method that
changes an object returns it, so calls chain.

| Group of methods | Methods |
|---|---|
| Family | `add`, `addToBack`, `remove`, `getFamily`, `copy` (a new family; a field that names a member names its copy), `become` |
| Place and size | `getCenter`, `getTop`, `getBottom`, `getLeft`, `getRight`, `getCorner`, `getCriticalPoint`, `getWidth`, `getHeight`, `getDepth`, `getX`, `getY`, `getZ`, `getStart`, `getEnd`, `getBoundingBox` |
| Move | `shift(...vectors)`, `moveTo(target, alignedEdge?)`, `center`, `nextTo(target, direction?, { buff?, alignedEdge? })`, `alignTo`, `toEdge(edge?, buff?)`, `toCorner`, `setX`, `setY`, `setZ` |
| Change | `scale(factor, { aboutPoint?, aboutEdge? })`, `rotate(angle, { axis?, aboutPoint? })`, `flip`, `stretch(factor, dimension)`, `setWidth`, `setHeight`, `matchWidth`, `matchHeight`, `applyFunction`, `applyMatrix`, `applyComplexFunction` |
| Arrange | `arrange(direction?, { buff?, alignedEdge?, center? })`, `arrangeInGrid({ rows?, cols?, buff? })` |
| Look | `setColor(paint)`, `setOpacity(opacity)`, `fade(darkness?)`, `setZIndex(zIndex)`, `fixInFrame(fixed?)` (drawn over the scene, not moved by the camera) |
| State | `saveState`, `restore`, `generateTarget` (then `target`), `getValue(name?)`, `setValue(value, name?)` |
| Updaters | `addUpdater((mobject, clock) => void)`, `removeUpdater`, `clearUpdaters`, `suspendUpdating`, `resumeUpdating`. `clock` is `{ time, elapsed }` in seconds |
| Animate | `animate`: the methods called on it become one animation, as `circle.animate.shift(RIGHT).scale(2)`; it takes `{ runTime?, rateFunc?, path? }` when called, as `circle.animate({ runTime: 2 })` |
| Key | `name: string \| null`: the key of its mark; unique on a stage |

### Paths and groups

| Item | Made with | What it is |
|---|---|---|
| `VMobject` | `new VMobject(style?)` | A path of cubic Bézier curves, four points a curve, with `setPoints`, `setPointsAsCorners`, `setPointsSmoothly` (a natural cubic spline through the points), `appendPoints`, `addLineTo`, `closePath`, `pointFromProportion`, `getArcLength`, `reversePoints`, `putStartAndEndOn`, `setStyle`, `setFill(paint, opacity?)`, `setStroke(paint, { width?, opacity? })`, `setDash`, `matchStyle` |
| `VGroup` | `new VGroup(...vmobjects)` | A group of paths, styled together |
| `StyleOptions` | `{ color?, fillColor?, fillOpacity?, strokeColor?, strokeWidth?, strokeOpacity? }` | The look of a path: `color` sets stroke and fill; a path is not filled unless `fillOpacity` is given; `strokeWidth` is 4 by default (`DEFAULT_STROKE_WIDTH`) |
| `TracedPath` | `new TracedPath(() => point, { dissipatingTime?, ...style })` | The path a point has traveled while on the stage, up to the time shown; with `dissipatingTime`, only its last seconds. Made inside `record` only |

### Geometry

| Item | Made with | Defaults |
|---|---|---|
| `Arc` | `new Arc({ radius?, startAngle?, angle?, arcCenter? })` | Radius 1, from 0, a quarter turn |
| `ArcBetweenPoints` | `new ArcBetweenPoints(start, end, { angle? })` | A quarter turn |
| `Circle` | `new Circle({ radius?, arcCenter? })` | Radius 1 at the origin |
| `Dot` | `new Dot({ point?, radius? })` | Radius 0.08 (`DEFAULT_DOT_RADIUS`), filled |
| `Ellipse` | `new Ellipse({ width?, height? })` | 2 by 1 |
| `Annulus`, `AnnularSector`, `Sector` | `new Annulus({ innerRadius?, outerRadius? })`, `new AnnularSector({ ..., angle? })`, `new Sector({ radius?, angle? })` | Radii 1 and 2; a quarter turn |
| `Line` | `new Line(start?, end?, { buff?, pathArc? })` | From `LEFT` to `RIGHT`. An end given as an object stops at its side |
| `DashedLine` | `new DashedLine(start?, end?, { dashLength?, dashedRatio? })` | Dashes of 0.15, half drawn |
| `TangentLine` | `new TangentLine(path, alpha, { length? })` | Length 1 |
| `Arrow` | `new Arrow(start?, end?, { buff?, tipLength?, ... })` | A tip of 0.35 (`DEFAULT_TIP_LENGTH`), at most a quarter of the length; `tip` is its tip object |
| `Vector`, `DoubleArrow`, `CurvedArrow` | `new Vector(direction?)`, `new DoubleArrow(start, end)`, `new CurvedArrow(start, end, { angle? })` | From the origin; a tip at each end; a quarter turn |
| `Polygon` | `new Polygon(vertices)` | Closed |
| `RegularPolygon`, `Triangle` | `new RegularPolygon(sides?, { radius?, startAngle? })`, `new Triangle()` | Six sides, radius 1 |
| `Star` | `new Star(points?, { outerRadius?, innerRadius? })` | Five points |
| `Rectangle`, `Square`, `RoundedRectangle` | `new Rectangle({ width?, height? })`, `new Square({ sideLength? })`, `new RoundedRectangle({ cornerRadius? })` | 4 by 2; side 2; corners of 0.5 |
| `CubicBezier` | `new CubicBezier(start, startHandle, endHandle, end)` | One curve |
| `Elbow`, `Angle`, `RightAngle` | `new Elbow({ width? })`, `new Angle(line1, line2, { radius?, otherAngle? })`, `new RightAngle(line1, line2, { length? })` | 0.2; radius 0.4; 0.3 |
| `SurroundingRectangle`, `BackgroundRectangle` | `new SurroundingRectangle(mobject, { buff?, cornerRadius? })`, `new BackgroundRectangle(mobject)` | A margin of 0.1; the second filled with the canvas |
| `Cross`, `Underline` | `new Cross(mobject?)`, `new Underline(mobject)` | Two strokes; a line under it |
| `ScreenRectangle`, `FullScreenRectangle` | `new ScreenRectangle({ height? })`, `new FullScreenRectangle()` | 16:9, height 4; the whole frame |

### Text

| Item | Made with | What it is |
|---|---|---|
| `Text` | `new Text(text, { fontSize?, color?, family?, weight?, italic? })` | One line drawn by the browser in the font of the theme: size 48 (`DEFAULT_FONT_SIZE`), where 100 is one scene unit; `sans` or `mono`; `FOREGROUND`. `setText` changes it, keeping its left edge, and measures the new words with the measure of the recording the text was made in, also when an updater calls it while the timeline plays; `getFontSize` follows a scale |
| `Paragraph` | `new Paragraph(lines, { lineSpacing?, alignment?, ...text })` | Several lines of `Text`, left aligned by default |

### The camera

| Item | Signature | What it does |
|---|---|---|
| `CameraFrame` | `stage.camera` | Its center, width and height are the part of the scene shown; `getFrameWidth`, `getFrameHeight`; `setOrientation({ phi?, theta?, gamma?, zoom?, focalDistance? })` turns the view for a solid scene |
| `flatProjection` | `() => Projection` | The projection of what is fixed in the frame |
| `VIEW_WIDTH`, `VIEW_HEIGHT` | `1920`, `1080` | The size of the view a frame of a timeline is drawn in; one scene unit is 135 of its units |

## Coordinates and plots

Numbers that are shown or followed, curves of functions, axes and planes that map coordinates
to points, bar charts and fields. The short names, such as `c2p` for `coordsToPoint`, are
those of Manim. The animations of numbers and of stream lines are in
[the animations of the areas](#the-animations-of-the-areas).

### Numbers and curves

| Item | Made with | Defaults |
|---|---|---|
| `ValueTracker`, `ComplexValueTracker` | `new ValueTracker(value = 0)`, `new ComplexValueTracker([real, imaginary] = [0, 0])` | A number that draws nothing: an updater reads it with `getValue`, and `tracker.animate.setValue(3)` moves everything that reads it; `incrementValue(delta)`. The complex one adds `getComplex`, `setComplex` and `incrementComplex` |
| `formatNumber`, `MINUS_SIGN` | `(value, { numDecimalPlaces?, includeSign?, groupWithCommas?, showEllipsis?, unit? }) => string` | Two decimal places, commas between the thousands, no plus, no ellipsis, no unit. A negative number takes `MINUS_SIGN`, `"−"`, as wide as a plus; a number that rounds to zero takes none |
| `DecimalNumber`, `Integer` | `new DecimalNumber(number = 0, { ...format, edgeToFix?, ...text })`, `new Integer(number = 0, options)` | A `Text` of a number written as `formatNumber` writes it. `setValue` rewrites it, and an animation of it shows the numbers in between; `edgeToFix` is `LEFT`, the side that stays in place, so a changing number does not shake; `incrementValue(delta = 1)`. An `Integer` is rounded to a whole number |
| `Variable` | `new Variable(value, label, { integer?, ...DecimalNumberOptions })` | A label, `=` and a number that follows `tracker`, a `ValueTracker`; `variable.animate.setValue(2)` counts to 2 |
| `ParametricFunction` | `new ParametricFunction((t) => point, { tRange?, discontinuities?, dt?, useSmoothing?, scaling?, ...style })` | `tRange` is `[0, 1, 0.01]`; a stroke breaks at each discontinuity, stopping `dt` (`1e-8`) short of it; the samples are joined by a smooth curve; `scaling: "log"` spreads them evenly in the logarithm. At most `MAX_CURVE_SAMPLES` (100000) samples. `getFunction`, `getPointFromFunction(t)` |
| `FunctionGraph` | `new FunctionGraph((x) => y, { xRange?, ...ParametricFunctionOptions })` | x across the width of the frame, in scene units with no axes, `YELLOW` |
| `ImplicitFunction` | `new ImplicitFunction((x, y) => value, { xRange?, yRange?, resolution?, useSmoothing?, ...style })` | Where the function is zero, over the frame, found by marching squares on 100 cells along the longer side: a branch thinner than a cell is missed, so raise `resolution` for a fine curve |
| `smoothPath` | `(anchors, closed = false) => Points` | A natural cubic spline through the points, or a closed one; two points give a straight line |

### Number lines and axes

| Item | Made with | Defaults |
|---|---|---|
| `NumberLine` | `new NumberLine({ xRange?, length?, unitSize?, includeTicks?, tickSize?, numbersWithElongatedTicks?, longerTickMultiple?, excludeOriginTick?, rotation?, includeTip?, tipLength?, tipWidth?, includeNumbers?, fontSize?, labelDirection?, lineToNumberBuff?, decimalNumberConfig?, numbersToExclude?, numbersToInclude?, scaling?, base?, numberColor?, ...style })` | `[-7, 7, 1]`, one scene unit a unit (`unitSize` 1) unless `length` is given; ticks of half length 0.1, twice as long at the numbers named; a tip of 0.35 by 0.35 when asked; numbers of size 36 (`AXIS_FONT_SIZE`), `MUTED`, `DOWN` of the line, 0.25 away, with the decimal places the step needs (`decimalPlacesOf`). Without a step, `d3-scale` chooses the ticks. `"linear"`, or `"log"` with base 10. At most `MAX_TICKS` (1000) ticks |
| Methods of `NumberLine` | `n2p` or `numberToPoint`, `p2n` or `pointToNumber`, `numberToProportion`, `proportionToNumber`, `getScale`, `getOriginValue`, `getLength`, `getUnitVector`, `getUnitSize`, `getTickRange`, `getTickStep`, `getTick`, `getNumberMobject`, `addNumbers(xValues?, { excluding?, ...DecimalNumberOptions })`, `addLabels(labels, textOptions?)` | `addNumbers` writes the numbers of the ticks, only the powers of the base on a log line; `addLabels` writes labels given by the number they stand at |
| `UnitInterval` | `new UnitInterval(options)` | From 0 to 1, ten units long, a tick every tenth, longer at 0 and 1, one decimal place |
| `Axes` | `new Axes({ xRange?, yRange?, xLength?, yLength?, axisConfig?, xAxisConfig?, yAxisConfig?, tips? })` | x `[-7, 7, 1]` 12 long, y `[-4, 4, 1]` 6 long (a length of null is one scene unit a unit), with tips and no number at 0. The axes cross at 0, or at the end of a range nearest to 0, and the middle of the ranges is at the center of the frame. `xAxis`, `yAxis` |
| Coordinates of `Axes` | `c2p` or `coordsToPoint(...coords)`, `p2c` or `pointToCoords(point)`, `pr2pt` or `polarToPoint(radius, azimuth)`, `pt2pr` or `pointToPolar(point)`, `getAxes`, `getAxis(index)`, `getXAxis`, `getYAxis`, `getXUnitSize`, `getYUnitSize`, `getOrigin` | A coordinate left out is that of the origin; an angle runs from `-PI` to `PI` |
| Labels of `Axes` | `getXAxisLabel(label = "x", { edge?, direction?, buff?, fontSize? })`, `getYAxisLabel(label = "y", placement)`, `getAxisLabels(x?, y?)`, `addCoordinates(...numbersOrLabels)`, `getCoordinateLabels()`, `getGraphLabel(graph, label = "f(x)", { xVal?, direction?, buff?, color?, dot?, fontSize? })`, `getTLabel(xVal, graph, { label?, labelColor?, triangleSize?, triangleColor?, lineColor? })` | A label given as characters is italic, size 36, past the end of its axis, 0.1 away, and moved back into the frame. A graph label takes the paint of the graph, to the `RIGHT`, 0.25 away. `addCoordinates()` writes every tick but 0. A t label is an `ACCENT` triangle under the x axis with a line up to the graph |
| Plots of `Axes` | `plot(f, { xRange?, ...ParametricFunctionOptions })`, `plotParametricCurve((t) => coords, options)`, `plotPolarGraph((azimuth) => radius, options)`, `plotImplicitCurve(f, options)`, `plotLineGraph(xs, ys, { lineColor?, addVertexDots?, vertexDotRadius?, strokeWidth? })`, `plotDerivativeGraph(graph, options)`, `plotAntiderivativeGraph(graph, { yIntercept?, samples?, ...options })` | `plot` samples the range of the x axis at a tenth of its step, in `YELLOW`, and keeps the function as `underlyingFunction`; a polar graph goes from 0 to `TAU`; an implicit curve covers the ranges of the axes, which must be linear; the derivative is `GRAY`, by central differences; the antiderivative is `yIntercept` at the start, by Simpson's rule over 100 samples. A line graph is a `LineGraph`, with `line` (`YELLOW`, width 2) and `vertexDots` of radius 0.08 |
| Reading a graph | `i2gp` or `inputToGraphPoint(x, graph)`, `i2gc` or `inputToGraphCoords(x, graph)`, `slopeOfTangent(x, graph, dx = 1e-6)`, `angleOfTangent(x, graph, dx = 1e-6)`, `getVerticalLine(point, { lineFunc?, ...line })`, `getHorizontalLine(point, options)`, `getLinesToPoint(point, options)`, `getVerticalLinesToGraph(graph, { xRange?, numLines?, ...line })` | A line from an axis is a `DashedLine`, `MUTED`, width 2; 20 vertical lines over the x axis |
| Areas of `Axes` | `getArea(graph, { xRange?, opacity?, boundedGraph?, samples?, ...style })`, `getRiemannRectangles(graph, { xRange?, dx?, inputSampleType?, strokeWidth?, strokeColor?, fillOpacity?, color?, negativeColor?, showSignedArea?, boundedGraph?, blend?, widthScaleFactor? })`, `getSecantSlopeGroup(x, graph, { dx?, dxLineColor?, dyLineColor?, dxLabel?, dyLabel?, includeSecantLine?, secantLineColor?, secantLineLength? })` | An area is `BLUE` at opacity 0.3 down to the x axis, along 200 samples. Rectangles are 0.1 wide, sampled at the `"left"`, from `BLUE` to `TEAL`, opaque, with edges of the canvas 1 wide and `VERMILION` below the base, at most `MAX_RIEMANN_RECTANGLES` (10000). A secant spans a tenth of the x range: a `SecantSlopeGroup` of `dxLine` (`ORANGE`), `dfLine` (the paint of the graph), `dxLabel`, `dfLabel` and `secantLine` (`TEAL`, 10 long) |
| `ThreeDAxes` | `new ThreeDAxes({ zRange?, zLength?, zAxisConfig?, ...AxesOptions })` | x `[-6, 6, 1]` and y `[-5, 5, 1]`, each 10.5 long; z `[-4, 4, 1]`, 6.5 long, out of the screen toward the viewer. `zAxis`, `getZAxis`, `getZAxisLabel(label = "z", { rotation?, ...placement })`, standing up in the plane of x and z |
| `NumberPlane` | `new NumberPlane({ backgroundLineStyle?, fadedLineStyle?, fadedLineRatio?, ...AxesOptions })` | The frame in steps of 1, one scene unit a unit; axes 2 wide with no ticks and no tips; a grid `GRAY`, 1 wide, behind them; faded lines half as wide and as opaque, none until `fadedLineRatio` is more than 1. Linear only. `backgroundLines`, `fadedLines`, `getVector(coords, arrowOptions)`, `prepareForNonlinearTransform(numInsertedCurves = 50)` |
| `ComplexPlane` | `new ComplexPlane(options)` | A `NumberPlane` whose points are complex numbers `[real, imaginary]`: `n2p`, `p2n`; `addCoordinates` writes the imaginary axis with `i` |
| `PolarPlane` | `new PolarPlane({ radiusMax?, size?, radiusStep?, azimuthStep?, azimuthUnits?, azimuthCompactFraction?, azimuthOffset?, azimuthDirection?, azimuthLabelBuff?, azimuthLabelFontSize?, radiusConfig?, backgroundLineStyle?, fadedLineStyle?, fadedLineRatio? })` | Radius 4 in rings of 1, one scene unit a unit; 20 rays in `"PI radians"` (36 in `"degrees"`, 40 in `"gradians"`, 1 for null), written `3π/4`, from the angle 0, `"CCW"`; angle labels 0.1 out, size 24, written by `addCoordinates`. `getAzimuthLabelText(share)`, `getRadianLabel(share, textOptions)`, `getVector`, `prepareForNonlinearTransform` |

### Charts and fields

| Item | Made with | Defaults |
|---|---|---|
| `BarChart`, `CATEGORICAL_PAINTS` | `new BarChart(values, { barNames?, yRange?, barColors?, barWidth?, barFillOpacity?, barStrokeWidth?, ...AxesOptions })` | Axes with a slot of one unit for each value, every bar from 0; the range of y holds the values and 0, rounded by `d3-scale`; the eight categorical paints in turn (`CATEGORICAL_PAINTS`); bars 0.6 of a slot wide, fill opacity 0.7, stroke 3. `bars`, `barNames`, `barValues`, `changeBarValues(values)` (animate it), `getBarLabels({ color?, fontSize?, buff?, numDecimalPlaces? })`: size 24, the paint of the bar, 0.25 away |
| `ArrowVectorField` | `new ArrowVectorField((point) => vector, { xRange?, yRange?, zRange?, threeDimensions?, lengthFunc?, opacity?, vectorConfig?, color?, colors?, colorScheme?, minColorSchemeValue?, maxColorSchemeValue? })` | An arrow at each point of the frame in whole units, step 0.5, starting at its point and `0.45 * sigmoid(length)` long, so long vectors do not cover the field; its paint goes from `BLUE` at a magnitude of 0 to `YELLOW` at 2; opacity 1. At most `MAX_FIELD_SAMPLES` (10000) arrows. `getVector(point)`, `fitToCoordinateSystem(axes)` |
| `StreamLines`, `StreamLine` | `new StreamLines(field, { noiseFactor?, nRepeats?, dt?, virtualTime?, maxAnchorsPerLine?, padding?, strokeWidth?, opacity?, seed?, ...ranges, ...colors })` | One line from each place of the grid, moved by up to half the step of y with the seed 0; integrated by Runge and Kutta in steps of 0.05 over a time of 3, through at most 100 points, until it goes 3 past the ranges; width 1; painted by the mean magnitude along it. `getStreamLines()`; each `StreamLine` keeps its `duration` |
| `seededRandom` | `(seed) => () => number` | mulberry32: the same seed gives the same numbers from 0 to 1 |

```ts
const axes = new Axes({ xRange: [-3, 3, 1], yRange: [-1, 9, 1], xLength: 6, yLength: 5 });
axes.c2p(2, 4); // [2, 0, 0]: the middle of the ranges is the center of the frame
const parabola = axes.plot((x) => x * x);
axes.i2gp(2, parabola); // [2, 0, 0]
axes.p2c([2, 0, 0]); // [2, 4]
formatNumber(-1234.5, { numDecimalPlaces: 1 }); // "−1,234.5"
```

`test/engine-reference.test.ts` and `test/engine-plotting.test.ts` run these.

## TeX, braces, matrices and tables

A formula is typeset through a port: `record(construct, { tex })` takes a `TexRenderer`, and
`createMathJaxRenderer`, from the subpath `@lonely-chart/visual-runtime/mathjax`, makes one
with MathJax 4. A page that draws no formula loads no TeX engine. A formula made in a
recording with no renderer is an error; a brace with a native text, and a matrix or a table
of numbers or text, need none. The matching transforms are in
[the animations of the areas](#the-animations-of-the-areas).

### The ports

| Item | Signature | What it does |
|---|---|---|
| `createMathJaxRenderer` | `(options?: { fontFiles?, macros? }) => Promise<TexRenderer>`, from `@lonely-chart/visual-runtime/mathjax` | Loads MathJax and its files of glyphs once, so that `render` is synchronous after; it runs the same in Node and in a browser, with no DOM, and keeps the last 512 formulas. `fontFiles` is `DEFAULT_FONT_FILES`, or `"all"` (about 12 megabytes). `macros` is as `{ RR: "\\mathbb{R}" }`, or `{ norm: ["\\left\\lVert #1 \\right\\rVert", 1] }` for one argument; `\newcommand` is not offered, so a formula always gives the same glyphs |
| `DEFAULT_FONT_FILES`, `MAX_TEX_LENGTH` | from `@lonely-chart/visual-runtime/mathjax` | The files loaded when none are named: `calligraphic`, `double-struck`, `fraktur`, `script`, `math`, `symbols`, `arrows`, `marrows`, `accents`, `shapes`, `mshapes`, `variants`; the most characters a TeX string may have, 10000 |
| `TexRenderer` | `{ render(tex: string, display: boolean): TypesetTex }` | The port: typesets a string in display style or in the style of a line |
| `TypesetTex`, `TexGlyphOutline` | `{ glyphs, width, height, depth }`, `{ identity, character, points, path, transform, classes }` | A formula, its sizes in ems; one glyph, its outline in ems with y up. `identity` is the character with its variant (an italic x is U+1D465) or `"rule"`: two glyphs with one identity are the same letter, which is how formulas are matched |
| `renderTex` | `(tex, display) => TypesetTex` | Typesets with the renderer of the recording under way |
| `estimateText`, `TextMeasure`, `FontSpec` | `(text, { family, weight, italic }) => number` | The port that measures text: the width of a line in ems, estimated from its characters by default, the same on every machine |

### Formulas, braces, matrices and tables

| Item | Made with | Defaults |
|---|---|---|
| `SingleStringMathTex` | `new SingleStringMathTex(tex, { fontSize?, color?, display? })` | One formula whose inner objects are its glyphs: size 48, where one em is `fontSize / 100` scene units, `FOREGROUND`, display style. `getGlyphs` |
| `MathTex` | `new MathTex(...strings, { fontSize?, color?, substringsToIsolate?, texToColorMap?, argSeparator?, display? })` | One part, a `TexPart`, for each string, joined by a space and typeset in display style. Manim's double braces, `"{{ a^2 }} + {{ b^2 }}"`, and `substringsToIsolate` split a string further; `texToColorMap` paints and isolates. `getParts`, `getGlyphs`, `getPartsByTex(tex, { substring? })`, `getPartByTex`, `setColorByTex(tex, paint)`, `setColorByTexToColorMap(map)`, `indexOfPart`, `indexOfPartByTex`: a TeX matches a part that contains it, or only an equal one with `substring: false` |
| `Tex` | `new Tex(...strings, options)` | Text with math between dollars, joined with nothing, in the style of a line. For words alone, `Text` is lighter |
| `Title` | `new Title(...strings, { includeUnderline?, matchUnderlineWidthToText?, underlineBuff?, ...MathTexOptions })` | At the top of the frame, with a `MUTED` line 2 wide under it, 0.25 away, as wide as the frame less one unit on each side. `underline` |
| `BulletedList` | `new BulletedList(...items, { fontSize?, color?, buff? })` | A `Tex` for each item, after a bullet, left aligned, 0.25 apart. `getItems`, `getPartByTex`, `fadeAllBut(indexOrTex, opacity = 0.5)` |
| `TexGlyph`, `TexPart` | `new TexGlyph(points, texId, color = FOREGROUND)`, `new TexPart(texString, glyphs)` | One glyph, filled with no stroke, whose `texId` is its identity; one part, with `texString` and `getGlyphs` |
| `Brace` | `new Brace(mobject, { direction?, buff?, sharpness?, color? })` | Along the `DOWN` side, 0.2 away, curls of sharpness 2, `FOREGROUND`, its tip 0.2 past its ends. `getTip`, `getDirection`, `putAtTip(mobject, { useNextTo?, buff? })` (0.25 away), `getText(...strings)`, `getTex(...tex)` |
| `BraceBetweenPoints` | `new BraceBetweenPoints(start, end, options)` | On the right-hand side of the way from the first point to the second, with no gap |
| `BraceLabel`, `BraceText` | `new BraceLabel(mobject, label, { fontSize?, labelBuff?, ...BraceOptions })`, `new BraceText(mobject, label, options)` | A brace with a `MathTex` of size 48 at its tip; `BraceText` writes a native `Text` and needs no TeX renderer. `brace`, `label`, `creationAnim()` (the brace grows, the label fades in), `shiftBrace(mobject)`, `changeLabel(...strings)`, `changeBraceLabel(mobject, ...strings)` |
| `braceOutline` | `(width, sharpness = 2) => { points, tipIndex }` | The outline of a brace from (0, 0) to (width, 0), its tip 0.2 below its middle |
| `Matrix` | `new Matrix(rows, { vBuff?, hBuff?, bracketHBuff?, bracketVBuff?, leftBracket?, rightBracket?, elementToMobject?, elementAlignmentCorner?, fontSize?, color? })` | Rows 0.8 apart and columns 1.3 apart, or the widest entry and 0.5; the `DR` corner of each entry on the grid; brackets `"["` and `"]"`, 0.25 from the entries and 0.25 past them; entries made as native `"text"`, as `"tex"`, or by a function; size 48, `FOREGROUND`. `getMobMatrix`, `getEntries`, `getRows`, `getColumns`, `getBrackets`, `setColumnColors(...paints)`, `setRowColors(...paints)` |
| `IntegerMatrix`, `DecimalMatrix`, `MobjectMatrix` | `new IntegerMatrix(rows, options)`, `new DecimalMatrix(rows, { numDecimalPlaces?, ...options })`, `new MobjectMatrix(rows, options)` | Entries that are `Integer`s; `DecimalNumber`s with one decimal place; objects of any kind |
| `bracketOutline` | `(kind, height) => Points` | A bracket of a height: `"["`, `"]"`, `"("`, `")"`, `"\|"`, `"{"`, `"}"`, or `""` for none |
| `Table` | `new Table(rows, { rowLabels?, colLabels?, topLeftEntry?, vBuff?, hBuff?, includeOuterLines?, elementToMobject?, fontSize?, color?, lineConfig? })` | Rows 0.8 apart and columns 1.3 apart; lines between the cells `MUTED` and 2 wide, none around; entries as native text of size 48. A position is `[row, column]`, from 1, labels included. `getMobTable`, `getRows`, `getColumns`, `getEntries(position?)`, `getEntriesWithoutLabels`, `getRowLabels`, `getColLabels`, `getLabels`, `getHorizontalLines`, `getVerticalLines`, `getCell(position = [1, 1], style)`, `getHighlightedCell(position, { color?, fillOpacity? })` (`ACCENT` at 0.25), `addHighlightedCell`, `setColumnColors`, `setRowColors`, `create({ lagRatio?, runTime? })`: the lines, then the entries, then the labels, one after the other |
| `IntegerTable`, `DecimalTable`, `MathTable`, `MobjectTable` | `new IntegerTable(rows, options)`, `new DecimalTable(rows, { numDecimalPlaces?, ...options })`, `new MathTable(rows, options)`, `new MobjectTable(rows, options)` | Entries that are `Integer`s with no commas; `DecimalNumber`s with one decimal place; formulas of TeX; objects of any kind |

```ts
const tex = await createMathJaxRenderer();
let parts = 0;
const timeline = record((stage) => {
  const before = new MathTex("x", "+", "2", "=", "5");
  const after = new MathTex("x", "=", "5", "-", "2");
  parts = before.getParts().length; // 5
  stage.add(before);
  stage.play(transformMatchingTex(before, after)); // x and = move, + 2 fades into - 2
}, { tex });
timeline.durationMs; // 1000
```

`test/engine-reference.test.ts` and `test/engine-tex.test.ts` run these.

## Solids and the camera in space

A camera given an orientation looks at the scene in perspective, from a point on a sphere
around the center of its frame, and draws nearer things over farther ones. A face of a solid
is lit by the direction from its place to `LIGHT_SOURCE`. The camera move is in
[the animations of the areas](#the-animations-of-the-areas).

### The camera in space

| Item | Signature | What it does |
|---|---|---|
| `CameraFrame.setOrientation` | `({ phi?, theta?, gamma?, zoom?, focalDistance? }) => CameraFrame` | Changes only the numbers given, and the camera looks at a solid scene from then on. `phi` 0 looks straight down at the plane; `theta` `-PI / 2` leaves x to the right and y up; `gamma` 0 is no roll; `zoom` 1; `focalDistance` 20, so a point at the depth z toward the eye is drawn `focalDistance / (focalDistance - z)` times larger |
| `CameraFrame.getOrientation`, `isSolid`, `autoZoom` | `() => Required<Orientation>`, `() => boolean`, `(mobjects, margin = 0.5) => CameraFrame` | The five numbers now; true once the camera was given an orientation or one of its angles was turned; move and scale the frame to show objects with a margin |
| `checkOrientation` | `(orientation: Orientation) => void` | Refuses a name that is not one of the five, a number that is not finite, and a zoom or a focal distance that is not more than 0 |
| `LIGHT_SOURCE` | `[-7, -9, 10]` | Where the light is, as in Manim: a point of the scene, which stays where it is when the camera turns |
| `beginAmbientCameraRotation`, `stopAmbientCameraRotation` | `(camera, { rate?, about? }) => CameraFrame`, `(camera, about?) => CameraFrame` | Turns `theta` by 0.02 radians a second while the timeline plays and waits, until it is stopped; `about` is `"theta"`, `"phi"` or `"gamma"`. Stopping without an angle stops every one |
| `begin3dIllusionCameraRotation`, `stop3dIllusionCameraRotation` | `(camera, { rate?, originPhi?, originTheta? }) => CameraFrame`, `(camera) => CameraFrame` | Swings `theta` 0.2 radians each side and `phi` up to 0.2 radians above, at 1 radian of its cycle a second, about the angles the camera has, so that a still solid seems to stand out of the screen |
| `fixInOrientation`, `unfixInOrientation` | `(mobject, camera) => mobject`, `(mobject) => mobject` | Keeps an object facing the camera while it stays in its place in the scene, as the label of an axis; unlike Manim it is still drawn smaller when it is farther. Unfixing keeps the turn it has |

### Solids

| Item | Made with | Defaults |
|---|---|---|
| `Surface` | `new Surface((u, v) => point, { uRange?, vRange?, resolution?, checkerboardColors?, ...style })` | u and v from 0 to 1, 32 by 32 flat faces, a `BLUE` fill with a `GRAY` stroke 0.5 wide, in a checkerboard of two blues unless a `color` or a `fillColor` is given; at most `MAX_SURFACE_FACES` (40000) faces. `getFaces`, `setFillByCheckerboard(paints, opacity?)`, `setFillByValue(colorscale, { axis?, range?, coordinates? })`, by z and over the values of the faces by default |
| `Sphere` | `new Sphere({ center?, radius?, ...SurfaceOptions })` | Radius 1 at the origin, u around the z axis from 0 to `TAU` and v from 0 at the bottom to `PI`, 24 by 12 faces |
| `Dot3D` | `new Dot3D({ point?, radius?, ...SurfaceOptions })` | A sphere of radius 0.08, 8 by 8 faces, `FOREGROUND` |
| `Cone` | `new Cone({ baseRadius?, height?, direction?, showBase?, uMin?, ...SurfaceOptions })` | Radius 1, height 1, its apex at the origin and its base behind it against `OUT`, no base; 1 by 32 faces of one color, where Manim draws 32 along the side. `getStart` (the center of the base), `getEnd` (the apex), `getDirection`, `setDirection` |
| `Cylinder` | `new Cylinder({ radius?, height?, direction?, showEnds?, ...SurfaceOptions })` | Radius 1, height 2, centered on the origin along `OUT`, 24 by 24 faces, both ends closed. `getDirection`, `setDirection` |
| `Torus` | `new Torus({ majorRadius?, minorRadius?, ...SurfaceOptions })` | 3 to the middle of the tube and 1 across it, around the z axis, 24 by 24 faces |
| `Prism`, `Cube` | `new Prism({ dimensions?, ...style })`, `new Cube({ sideLength?, ...style })` | 3 by 2 by 1; a side of 2. Six flat faces around the origin, `BLUE` at opacity 0.75, no stroke |
| `ThreeDVMobject` | `new ThreeDVMobject(style?)` | One flat face, lit by the direction it looks and ordered by the depth of its center; it looks to the side from which its corners turn counterclockwise. `getUnitNormal`, `getFaceCenter` |
| `Line3D` | `new Line3D(start = LEFT, end = RIGHT, { thickness?, ...LineOptions })`, `Line3D.parallelTo(line, point = ORIGIN, length = 5, options)`, `Line3D.perpendicularTo(line, point = ORIGIN, length = 5, options)` | Half a width of 0.02. Manim draws a thin cylinder; here it is a stroke as wide, the same from every direction, not lit |
| `Arrow3D` | `new Arrow3D(start = LEFT, end = RIGHT, { height?, baseRadius?, tipResolution?, ...Line3DOptions })` | A `Line3D` that ends in a closed, lit cone, `tip`, 0.3 long and at most half the arrow, of radius 0.08, with 16 faces around |
| `Polyhedron` | `new Polyhedron(vertexCoords, facesList, { faceStyle? })` | Faces given clockwise or counterclockwise, turned to look outward, `BLUE` at opacity 0.5. `vertexCoords`, `facesList`, `faces`, `getEdges()`. Manim also draws the corners and edges as a graph; here the faces alone are drawn |
| `Tetrahedron`, `Octahedron`, `Icosahedron`, `Dodecahedron` | `new Tetrahedron(edgeLength = 1, options)`, and the same for the others | The regular solids of 4, 8 and 20 triangles and of 12 pentagons, around the origin |

```ts
const timeline = record((stage) => {
  stage.camera.setOrientation({ phi: 70 * DEGREES, theta: -45 * DEGREES });
  stage.add(new ThreeDAxes(), new Sphere({ radius: 1.5 }));
  stage.play(moveCamera(stage.camera, { theta: 45 * DEGREES }, { runTime: 2 }));
});
timeline.durationMs; // 2000
new Sphere().radius; // 1
```

`test/engine-reference.test.ts` and `test/engine-three-d.test.ts` run these.

## Indication, graphs and files

Graphs of vertices and edges, drawings read from SVG, pictures, shapes that carry a label,
the tips of arrows, and shapes made of several outlines. The animations that point at an
object are in [the animations of the areas](#the-animations-of-the-areas).

### Graphs

| Item | Made with | Defaults |
|---|---|---|
| `Graph` | `new Graph(vertices, edges, { layout?, layoutScale?, rootVertex?, orientation?, vertexSpacing?, partitions?, shells?, seed?, iterations?, resolution?, labels?, labelFillColor?, vertexConfig?, vertexMobjects?, edgeConfig? })` | The `"spring"` layout, 300 steps, reaching 2 units from the center; a vertex is a `Dot`, or a `LabeledDot` with its label in the color of the canvas; an edge runs from rim to rim under the vertices and follows them. `vertex(key)`, `edge(u, v)`, `vertices`, `edges`, `hasVertex`, `hasEdge`, `addVertices(keys, { positions?, ...VertexOptions })`, `removeVertices(...keys)`, `addEdges(edges, EdgeOptions)`, `removeEdges(...edges)`, `changeLayout(LayoutOptions)` (animate it), `updateEdges()` |
| Layouts | `"circular"`, `"spring"`, `"tree"`, `"partite"`, `"shell"`, `"spiral"`, `"random"`, places by key, or `(context) => places` | A tree grows `"down"` from `rootVertex`, which it needs; a partite layout needs `partitions`; a shell layout puts every vertex on one ring unless `shells` are given; a spiral turns 0.35 radians a vertex; `seed` is 0 for the random layout. `computeLayout(vertices, edges, LayoutOptions)` gives the places |
| `EdgeConfig` | `{ buff?, pathArc?, tipLength?, tipShape?, ...style }` | No gap, straight, a tip of 0.25 and at most a quarter of the edge, `arrowTriangleFilledTip` |
| `DiGraph` | `new DiGraph(vertices, edges, options)` | Each edge is an `Arrow` whose tip stops at the rim of the vertex it points at; `(u, v)` and `(v, u)` are two edges |
| `completeGraph`, `cycleGraph`, `pathGraph`, `gridGraph`, `balancedTree` | `(count, options?)`, `(count, options?)`, `(count, options?)`, `(rows, cols, options?)`, `(children, depth, options?)` | Every vertex joined to every other, on a circle; a ring of 3 or more, on a circle; a row from left to right; a grid where the vertex of row `r` and column `c` is `r * cols + c`; a tree from the root 0, of 10000 vertices at most |

### Files, labels, tips and outlines

| Item | Made with | Defaults |
|---|---|---|
| `SvgMobject` | `new SvgMobject(text, { height?, width?, center?, ...style })` | Each shape of the file (`path`, `rect`, `circle`, `ellipse`, `line`, `polyline`, `polygon`) is an inner object, with its fill, stroke, opacities and transforms; `currentColor` and a fill left out are `FOREGROUND`; height 2, centered; `title` holds the words of `<title>`. A script, a `foreignObject`, a `use`, an image, a style element, an `on` attribute, a reference to another file, an entity and a doctype are refused. At most `MAX_SVG_BYTES` (1 MiB), `MAX_SVG_ELEMENTS` (10000) and `MAX_SVG_DEPTH` (64) |
| `SvgPath` | `new SvgPath(data, options)` | One shape from SVG path data, y up, centered, height 2, a stroke of the color of text |
| `ImageMobject` | `new ImageMobject(href, { alt, width, height, opacity? })` | A picture of a size in scene units, with the words a screen reader reads (`""` for a picture that only decorates); `alt`, `width` and `height` are required; opacity 1. Every address given to `href`, when it is made or later, passes `imageAddress`, and the SVG renderer checks each new address of a mark again |
| `imageAddress`, `MAX_IMAGE_ADDRESS` | `(href) => string` | Accepts a `data:image` address of a PNG, JPEG, GIF, WebP, AVIF or SVG picture, or a relative address; nothing is fetched from another host. 8 MiB at most |
| `LabeledDot` | `new LabeledDot(label, { radius?, buff?, point?, fontSize?, labelColor?, ...style })` | As large as the label and 0.1 more; the label, of size 48, in the color of the canvas |
| `AnnotationDot` | `new AnnotationDot({ point?, radius?, ...style })` | 1.3 times a `Dot`, `ACCENT`, with a `FOREGROUND` rim 5 wide |
| `BoxedLabel` | `new BoxedLabel(label, { labelConfig?, boxConfig?, frameConfig? })` | Manim's `Label`, named otherwise because `Label` is the label of a node of a frame: a text on a box of the color of the canvas, in a thin `FOREGROUND` frame, both 0.05 out and 0.5 wide. `renderedLabel`, `backgroundRect`, `frame` |
| `LabeledLine`, `LabeledArrow` | `new LabeledLine(label, start?, end?, { labelPosition?, ...LabelOptions, ...LineOptions })`, `new LabeledArrow(label, start?, end?, options)` | A `BoxedLabel` halfway along, `label`; on an arrow the share is measured to the point of its tip |
| `ArrowTip` | made by the functions of tips | `getTipPoint`, `getBase`, `getVector`, `getTipAngle`, `getLength` |
| Tips | `arrowTriangleFilledTip({ length?, width?, ...style })`, `arrowTriangleTip`, `arrowCircleFilledTip({ length? })`, `arrowCircleTip`, `arrowSquareFilledTip`, `arrowSquareTip`, `stealthTip` | Length 0.35, the outlines 3 wide; a stealth tip is 0.175 long, measured to its notch as in Manim |
| `setArrowTip` | `(arrow, tip, { atStart? }) => arrow` | Puts a tip on an arrow in place of its own, scaled to the `tipLength` of the arrow and in its color; at the start of a `DoubleArrow` with `atStart` |
| `unitTipPoints`, `placeTipPoints` | `(tip) => Points`, `(unit, at, direction, length) => Points` | The shape of a tip pointing right with its base one unit behind its point; that shape put at a place, along a direction, at a length |
| `Polygram` | `new Polygram(vertexGroups, style?)` | Closed outlines of straight sides in one path. `getVertices`, `getVertexGroups` |
| `Cutout` | `new Cutout(mainShape, holes, style?)` | The first shape with the others cut out of it, in its look |
| `ConvexHull` | `new ConvexHull(points, style?)` | The smallest convex polygon around the points |
| `ArcPolygon` | `new ArcPolygon(vertices, { angle?, radius?, arcConfig?, ...style })` | Arcs of an eighth of a turn from each corner to the next, or of a radius; `arcConfig` sets each arc. `arcs` |
| `CurvesAsSubmobjects` | `new CurvesAsSubmobjects(vmobject)` | Each curve of a shape an inner object with its look |
| `VDict` | `new VDict(entries)` | A group of shapes found by name: `get`, `has`, `addKeyValuePair`, `removeKey`, `dictKeys`, `dictValues` |

```ts
let edges = 0;
const timeline = record((stage) => {
  const graph = new Graph([1, 2, 3], [[1, 2], [2, 3]], { layout: "circular", labels: true });
  edges = graph.edges.length; // 2
  stage.add(graph);
  stage.play(indicate(graph.vertex(1)));
  stage.play(circumscribe(graph));
});
timeline.durationMs; // 2000
```

`test/engine-reference.test.ts`, `test/engine-objects.test.ts` and
`test/engine-indication.test.ts` run these.

## Animations

Every animation takes `AnimationOptions`, `{ runTime?, rateFunc?, lagRatio? }`: one second,
`smooth`, and no lag by default. `lagRatio` starts each inner object later than the one
before by that share of the time one takes.

| Group | Functions | What they do |
|---|---|---|
| Creation | `create`, `uncreate`, `drawBorderThenFill`, `write`, `unwrite`, `showIncreasingSubsets`, `showSubmobjectsOneByOne`, `addTextLetterByLetter`, `removeTextLetterByLetter` | Draw a path along its length, or undo it; draw the outline then fill (two seconds); write a text letter by letter or a group piece by piece (one second, two from 15 pieces); show the members of a group one more at a time, all of them at the end, or one at a time in place of the one before, the last one alone at the end, as in Manim; letter by letter at 0.06 seconds a character (`SECONDS_PER_CHARACTER`) |
| Fading and growing | `fadeIn(m, { shift?, scale?, targetPosition? })`, `fadeOut`, `growFromPoint`, `growFromCenter`, `growFromEdge`, `growArrow`, `spinInFromNothing` | Bring an object in or take it out; `fadeOut` takes it off the stage at the end |
| Transform | `transform(m, target, { pathArc? })`, `replacementTransform`, `transformFromCopy`, `clockwiseTransform`, `counterclockwiseTransform`, `fadeTransform`, `moveToTarget`, `restore`, `applyFunction`, `applyPointwiseFunction`, `applyMatrix`, `applyComplexFunction`, `fadeToColor`, `scaleInPlace`, `shrinkToCenter` | Turn an object into another, point by point and in look. `replacementTransform` leaves the target on the stage in its place; `fadeTransform` crossfades two objects that cannot morph, such as a text and a shape |
| Movement | `rotate(m, angle?, { aboutPoint?, axis? })`, `rotating`, `moveAlongPath(m, path)`, `homotopy((point, t) => point, m)`, `maintainPositionRelativeTo`, `updateFromFunc`, `updateFromAlphaFunc` | Turn along the arc, not straight; follow a path; move each point by a function of time |
| Composition | `animationGroup(animations)`, `laggedStart(animations, { lagRatio? })`, `laggedStartMap(make, group)`, `succession(animations)` | Together; each later than the one before (0.05 by default); one after the other, each from where the one before left |
| Builder | `mobject.animate`, `animateWith(mobject, options)` | The methods called after it, as one transform |

The classes behind them (`Animation`, `Transform`, `ReplacementTransform`, `Create`,
`DrawBorderThenFill`, `ShowIncreasingSubsets`, `AnimationGroup`, `Succession`,
`FadeTransform`) are exported to write an animation of your own: override
`interpolateSubmobject` or `interpolate`, and capture what you need in `begin`.

### The animations of the areas

The coordinate systems, TeX, solids and indication add these animations. Each takes the
`AnimationOptions` above unless its entry says otherwise, and lasts one second unless its
entry names another time.

| Item | Signature | Defaults and what it does |
|---|---|---|
| `changingDecimal`, `ChangingDecimal` | `(number, (alpha) => value, options?)` | Sets a `DecimalNumber` or an `Integer` to a function of the progress, from 0 to 1 |
| `changeDecimalToValue` | `(number, value, options?)` | Counts a number that is shown from what it is to a value |
| `streamLinesFlow`, `StreamLinesFlow`, `MIN_FLOW_PERIOD` | `(lines, { flowSpeed?, timeWidth?, ...options })` | A part of each stream line, 0.3 of it, travels along it at the speed of the field (`flowSpeed` 1), again and again, each line at its own phase; three seconds, `linear`; the lines are whole at the end. A pass shorter than `MIN_FLOW_PERIOD`, a third of a second, is refused, so that nothing flashes more than three times a second |
| `transformMatchingTex` | `(source, target, { keyMap?, transformMismatches?, fadeTransformMismatches?, ...TransformOptions })` | Each part of a formula moves to the part of the target with the same TeX, and the parts with no match fade, or turn or fade into one another when asked; `keyMap` matches parts whose TeX differs |
| `transformMatchingShapes` | `(source, target, options?)` | Each shape moves to the same shape of the target at any place and size (`shapeKey`: the identity of a glyph, the characters of a text, or the points scaled to a height of 1); the rest fade |
| `transformMatchingStrings` | `(source, target, options?)` | After 3Blue1Brown's: the glyphs of two formulas paired in reading order as a diff pairs characters, so the formulas need no parts; at most 2000 glyphs a formula |
| `TransformMatching` | `new TransformMatching(source, target, (source, target) => Pairing, options?)` | The class behind the three, for a matching of one's own: a `Pairing` is `{ matched, sourceRest, targetRest }` |
| `moveCamera` | `(camera, { phi?, theta?, gamma?, zoom?, focalDistance?, frameCenter? }, { shortestPath?, ...options })` | As Manim's `move_camera`: the numbers go from those the camera has to those given, together, and the center moves to `frameCenter`, a point or an object. An angle goes the long way, so `theta` from 0 to `2 * PI` goes once around, unless `shortestPath` is true |
| `indicate` | `(mobject, { scaleFactor?, color?, ...options })` | The object grows 1.2 times and takes `ACCENT`, then comes back: `thereAndBack` |
| `flash` | `(pointOrMobject, { lineLength?, numLines?, flashRadius?, lineStrokeWidth?, color?, timeWidth?, ...options })` | 12 lines 0.2 long burst from 0.1 around the point, 3 wide, `ACCENT`, and are gone |
| `focusOn` | `(pointOrMobject, { opacity?, color?, ...options })` | A disc as wide as the frame shrinks onto the point, reaching an opacity of 0.2, `ACCENT`; two seconds |
| `circumscribe`, `flashAround`, `flashUnder` | `(mobject, { shape?, fadeIn?, fadeOut?, timeWidth?, buff?, color?, strokeWidth?, ...options })`, `(mobject, { timeWidth?, buff?, color?, strokeWidth?, ...options })` | A `"rectangle"` or a `"circle"` 0.1 around the object, `ACCENT`, 4 wide, of which a window of 0.3 travels around and is gone, or which comes or goes by its opacity with `fadeIn` or `fadeOut`. After 3Blue1Brown's: a flash once around the rectangle, the whole of it seen at the middle; a flash under the object from its left to its right |
| `showPassingFlash`, `ShowPassingFlash` | `(mobject, { timeWidth?, ...options })` | A window of 0.1 of each path travels along it, and the object leaves the stage at the end |
| `showPassingFlashWithThinningStrokeWidth` | `(vmobject, { nSegments?, timeWidth?, ...options })` | A passing flash thick at its head and thin along its tail, of 10 copies of the path, as in Manim |
| `wiggle` | `(mobject, { scaleValue?, rotationAngle?, nWiggles?, scaleAboutPoint?, rotateAboutPoint?, ...options })` | The object grows 1.1 times and swings a hundredth of a turn to each side, 6 times, about its center, then is as it was; two seconds |
| `applyWave` | `(mobject, { direction?, amplitude?, waveFunc?, timeWidth?, ripples?, ...options })` | A wave goes through the object from left to right and pushes each point `UP` by 0.2 as it passes: `smooth`, as long as the object is wide, one ripple; two seconds. A `Text` is drawn by the browser from the corners of its box, so the wave tilts the whole line: to ripple a word, make it of one `Text` per letter, as the specimen `indication-signals` of the showroom does |
| `blink`, `MAX_FLASHES_PER_SECOND` | `(mobject, { timeOn?, timeOff?, blinks?, hideAtEnd? })` | Hides the object and shows it again: 0.5 seconds seen and 0.5 hidden, once. It takes no `AnimationOptions`: its time is its rhythm, `blinks * (timeOn + timeOff)` and one more `timeOn` unless `hideAtEnd`, and no rate function bends it. More than `MAX_FLASHES_PER_SECOND`, 3, flashes a second are refused (WCAG 2.3.1) |
| `broadcast` | `(mobject, { focalPoint?, nMobs?, initialOpacity?, finalOpacity?, initialWidth?, ...options })` | 5 copies grow from the center of the object, from a width of 0, one after the other with a lag of 0.2, fading from 1 to 0, as rings around a signal; three seconds |
| `swap`, `cyclicReplace` | `(first, second, TransformOptions?)`, `(...mobjects, TransformOptions?)` | Two objects take each other's places; each object takes the place of the next and the last that of the first. Along arcs of a quarter turn |
| `fadeTransformPieces` | `(mobject, target, { stretch?, ...options })` | Each piece of the first fades out as it takes the place and size of a piece of the second, which fades in; the second is on the stage at the end |
| `spiralIn` | `(group, { scaleFactor?, fadeInFraction?, ...options })` | Each inner object comes from 8 times its distance to the center of the group, turns once about it and fades in over the first 0.3 of the time |

## Rate functions

`rate.<name>`, each a function from progress to progress, 0 to 1:

| Kind | Names |
|---|---|
| Manim's | `linear`, `smooth` (the default), `smoothstep`, `smootherstep`, `rushInto`, `rushFrom`, `slowInto`, `doubleSmooth`, `thereAndBack`, `lingering` |
| Made from options | `thereAndBackWithPause(pauseRatio?)`, `runningStart(pullFactor?)`, `notQuiteThere(rate?, proportion?)`, `wiggle(wiggles?)`, `squish(rate, from, to)`, `exponentialDecay(halfLife?)`, `reversed(rate)` |
| CSS and Penner, through `d3-ease` | `easeIn`, `easeOut` and `easeInOut` of `Sine`, `Quad`, `Cubic`, `Expo`, `Circ`, `Back`, `Elastic` and `Bounce`, as `easeInOutCubic` |

```ts
rate.smooth(0.5); // 0.5
rate.thereAndBack(0.5); // 1
```

## Paints

| Item | Value | What it is |
|---|---|---|
| `token` | `(path: string) => Paint` | The color token of the theme at a path under `color`, as `token("category.blue")` |
| `BLUE`, `ORANGE`, `TEAL`, `VERMILION`, `PURPLE`, `SKY`, `YELLOW`, `GRAY` | `token("category.<name>")` | The categorical palette, after Okabe and Ito, 3:1 or more on the canvas in both themes |
| `FOREGROUND`, `BACKGROUND`, `MUTED`, `ACCENT` | `token("text.default")`, `token("canvas")`, `token("text.muted")`, `token("accent")` | Text, the canvas, what is secondary, what points at something |
| `mixPaint` | `(a, b, t) => Paint` | Two CSS colors mixed to one; otherwise `{ mix: [a, b, t] }`, resolved by the renderer |
| `resolvePaint` | `(paint, colors) => string` | The CSS color of a paint with the colors of a theme |
| `tokenOf` | `(paint) => string \| null` | The path a paint names, or null |
| `COLOR_WORDS` | `Readonly<Record<string, string>>` | The twelve words a document may write for a color, each with the path under `color` of the token it names, read from `libraries/themes/colors.json`: `foreground` (`text.default`), `background` (`canvas`), `muted` (`text.muted`), `accent`, and the eight colors of the palette (`category.<word>`) |
| `documentPaint` | `(color: string) => Paint` | The paint of a color a document wrote: `documentPaint("muted")` is `token("text.muted")`, and a hexadecimal is given back as written. The renderer draws `stroke` and `fill` of a node with it |

```ts
mixPaint("#000000", "#ffffff", 0.5); // "#808080"
resolvePaint(token("canvas"), { canvas: "#f6f6f3" }); // "#f6f6f3"
```

## Constants and mathematics

| Item | Value |
|---|---|
| `ORIGIN`, `UP`, `DOWN`, `LEFT`, `RIGHT`, `OUT`, `IN`, `UL`, `UR`, `DL`, `DR` | Unit directions, as `[0, 1, 0]` for `UP` |
| `PI`, `TAU`, `DEGREES` | π, 2π, and π/180 |
| `FRAME_HEIGHT`, `FRAME_WIDTH` | 8 and 14.22, in scene units |
| `SMALL_BUFF`, `MED_SMALL_BUFF`, `MED_LARGE_BUFF`, `LARGE_BUFF` | 0.1, 0.25, 0.5, 1 |
| `vec` | Vectors and matrices of three dimensions: `add`, `sub`, `scale`, `dot`, `cross`, `norm`, `normalize`, `lerp`, `rotationMatrix`, `rotatePoint`, and others |
| `bezier` | Paths of cubic curves: `partial`, `pointAtProportion`, `pathLength`, `subpaths`, `alignPaths`, `arcPath`, `cornersPath`, `boundingBox`, `PathBuilder`, and others |
| `svgPathData`, `parseSvgPath` | A path to SVG path data and back; `parseSvgPath` reads every command of SVG, elliptic arcs included, and refuses more than `MAX_SVG_COMMANDS` |

## Errors

Each error says what is wrong and what to do. The table lists every error of the engine: the
core first, then the coordinate systems and plots, TeX with its braces, matrices and tables,
solids and the camera in space, and indication, graphs and files. A word in angle brackets
stands for what the message names, such as `<value>`; the messages of SVG are shown as code,
since they quote the tags of a file. The tests of the engine check the messages.

| When | The message |
|---|---|
| `record` inside a recording | A timeline is already being recorded: record one at a time. |
| `play` with no animation | play needs an animation: use wait to let time pass. |
| `wait` with a negative time | wait takes a time of 0 or more seconds. |
| Two objects with one name on a stage | Two objects on the stage are named "<name>": a name is the key of one object. |
| A text transformed into a shape, or the reverse | A text cannot turn into a shape, nor a shape into a text: use fadeTransform, or TeX for letters that morph. |
| A line break in a `Text` | A Text holds one line: use Paragraph for several lines. |
| A `TracedPath` outside a recording | A traced path is made while a timeline is recorded: make it inside record. |
| A `TracedPath` that keeps no time | The time a traced path keeps a part is more than 0 seconds: leave it out to keep the whole path. |
| `play` given something that is not an animation | play takes animations: pass an animation such as create(circle), or mobject.animate. |
| A method of `animate` the object does not have | animate has no method `<name>`: only the methods of the object can be animated. |
| `moveToTarget` before `generateTarget`, `restore` before `saveState` | The object has no target: call generateTarget first. / The object has no saved state: call saveState first. |
| An object added to itself | An object cannot be added to itself. |
| Path data with an unknown command | The path data has the command "<letter>", which is not one of SVG. |
| Path data that does not start with a command, or ends inside one | The path data does not start with a command. / The path data ends in the middle of the command "<letter>". |
| Path data longer than `MAX_SVG_COMMANDS` | The path data has more than <limit> commands. |
| A mix of two paints that are not CSS colors, resolved without a theme | A paint of a mix is not a color that CSS reads. |
| A paint whose token the theme lacks | The theme has no color token `<path>`. |
| An animation of the areas driven before it begins, outside a stage | The animation has not begun: play it on a stage. |
| A number shown that is not finite, or decimal places out of range | A number that is shown must be finite, and this one is <value>: check the function that gives it. / numDecimalPlaces is <places>: give a whole number from 0 to 20. |
| `changingDecimal` or `changeDecimalToValue` given another object | changingDecimal takes a DecimalNumber or an Integer: to animate another number, use a ValueTracker and an updater. |
| A curve with a range that is not one, or a log range that reaches 0 | The range of a curve is [start, end, step] with finite ends and a step above 0, and this one is [<start>, <end>, <step>]. / A curve sampled on a logarithmic scale needs a range above 0, and this one is [<start>, <end>]. |
| A curve of more than `MAX_CURVE_SAMPLES` samples | The range [<start>, <end>] with the step <step> asks for <count> samples, more than 100000: give a larger step. |
| A function of a curve that gives a point that is not finite | The function gives a point that is not finite at <t>: name that value in `discontinuities`, or give a range that leaves it out. |
| An implicit curve with empty ranges, a resolution out of range, or no number at a point | The ranges of an implicit curve go from a start to a greater end, and these are x [<x0>, <x1>] and y [<y0>, <y1>]. / resolution is <resolution>: give a whole number of cells from 2 to 2000. / The function of an implicit curve gives no number at x = <x>, y = <y>: give ranges that leave that point out. |
| A number line with a range, a step or a length that is not one | The range of a number line goes from a start to a greater end, and this one is [<min>, <max>]: give [start, end] or [start, end, step]. / The step of a number line is above 0, and this one is <step>: give a positive step, or leave it out for ticks chosen by d3-scale. / The length of a number line is above 0, and this one is <length>: give a positive length or unitSize. |
| A log number line that reaches 0, or whose base is not above 1 | A log number line holds numbers above 0, and its range is [<min>, <max>]: start the range above 0, at 1 or 0.01 for instance. / The base of a log number line is above 1, and this one is <base>. |
| A number placed on a line that is not finite, or not above 0 on a log line | A number line places finite numbers, and this one is <number>. / A log number line places numbers above 0, and this one is <number>: leave it out, or use a linear axis. |
| A point read on a line scaled to nothing, or on axes folded flat | The number line has no length, so a point has no number on it: undo the scaling that shrank it. / Two axes point the same way, so a point has no coordinates on them: undo the transformation that folded them. |
| More ticks or grid lines than `MAX_TICKS` | The range [<min>, <max>] with the step <step> asks for <count> ticks, more than 1000: give a larger step. / The plane asks for <count> lines across an axis, more than 1000: give a larger step. |
| An axis or a coordinate that the axes do not have | The axes have <count> axes, so there is no axis <index>: give 0 for x or 1 for y. / These axes have <count> axes and take <count> coordinates, and [<coordinates>] has more: use ThreeDAxes for a third. |
| A log axis where the plane must be linear | plotImplicitCurve samples the plane evenly and needs linear axes: plot the curve as a function, or use linear axes. / A NumberPlane is linear: use Axes for a log axis. |
| `plotLineGraph` with lists of two lengths | plotLineGraph takes as many values of x as of y, and these are <x count> and <y count>. |
| A graph read where it has no value, or outside its range | The function of the graph gives no finite value at x = <x>. / x = <x> is not in the range of the curve, which goes from <first> to <last>. |
| `getArea` with a bounding graph outside the range | The bounding graph spans x from <low> to <high>, which does not meet the range from <start> to <end>: give a range they share. |
| Riemann rectangles of no width, or more than `MAX_RIEMANN_RECTANGLES` | The width of a Riemann rectangle is above 0, and dx is <dx>. / The range from <start> to <end> with dx <dx> asks for <count> rectangles, more than 10000: give a larger dx. |
| `plotDerivativeGraph` or `plotAntiderivativeGraph` of a graph not made by `plot` | <method> needs a graph made by axes.plot, which keeps its function of x. |
| A plane with a ratio of faded lines that is not whole; a polar plane with unknown units or direction, or a step of rays that is not whole | fadedLineRatio is <ratio>: give a whole number of 1 or more. / azimuthUnits is <units>: give "PI radians", "TAU radians", "degrees", "gradians" or null. / azimuthDirection is <direction>: give "CCW" or "CW". / azimuthStep is <step>: give a whole number of rays of 1 or more. |
| A bar chart with no value, a value that is not finite, or names that are not one for each value | A bar chart needs at least one value. / A bar chart shows finite values, and <value> is not one. / A bar chart takes one name for each value, and it has <count> values and <count> names. |
| A bar chart whose range of y misses 0, or whose bars are too wide | Bars start at zero, so the range of y holds 0, and [<low>, <high>] does not: widen it to reach 0. / barWidth is <width>: give a share of the room of one value above 0 and at most 1. |
| `changeBarValues` with more values than bars | The chart has <count> bars, and <count> values were given: give one value for each bar or fewer. |
| A range of a field that is not one, or too many samples | The <x, y or z> range of a field is [start, end, step] with a start not above the end and a step above 0, and this one is [<start>, <end>, <step>]. / The <x, y or z> range [<start>, <end>] with the step <step> has <count> samples, more than 10000: give a larger step. / The field has <count> samples, more than 10000: give larger steps. / The stream lines would be <count>, more than 10000: give larger steps. |
| A field that is not finite at a point | The function of the field gives a vector that is not finite at [<point>]: give ranges that leave that point out. |
| Stream lines with a time not above 0, or repeats that are not whole | dt and virtualTime of stream lines are above 0, and they are <dt> and <virtualTime>. / nRepeats is <repeats>: give a whole number of 1 or more. |
| `streamLinesFlow` with a speed or a width out of range, or a pass shorter than `MIN_FLOW_PERIOD` | flowSpeed is <speed>: give a speed above 0. / timeWidth is <share>: give a share of a line above 0 and at most 1. / A stream line would be passed in <seconds> seconds, under 0.33: lower flowSpeed or raise virtualTime, so that nothing flashes more than three times a second. |
| A formula made outside a recording, or in one with no TeX renderer | TeX is typeset while a timeline is recorded, and none is: make the formula inside record, and give record a TeX renderer: `record(construct, { tex: await createMathJaxRenderer() })`, with createMathJaxRenderer from `@lonely-chart/visual-runtime/mathjax`. / This recording has no TeX renderer to typeset "<tex>": give record a TeX renderer: `record(construct, { tex: await createMathJaxRenderer() })`, with createMathJaxRenderer from `@lonely-chart/visual-runtime/mathjax`. |
| A formula of a size not above 0, or of no string | fontSize is <size>: give a number above 0, such as 48. / A formula needs at least one TeX string: new MathTex("x^2"). |
| A part that the formula does not have | The object is not a part of this formula: take it from getParts or getPartByTex of the same formula. / No part of the formula "<tex>" has the TeX "<part>": isolate it with substringsToIsolate. |
| `fadeAllBut` of an item the list does not have | The list has no item at index <index>. / The list has no item with the TeX "<tex>". |
| Parts of a formula that cannot be told apart | The parts of the formula "<tex>" cannot be told apart (<reason>): split the formula at other places, or give it as one string. |
| A TeX string that uses `\href`, `\style` or `\cssId` | The TeX "<tex>" uses \href, which puts a link, a style or an id in the drawing: a formula is drawn as outlines only, so leave it out. |
| A TeX string longer than `MAX_TEX_LENGTH`, or one that MathJax cannot read | The TeX has <length> characters, more than the 10000 a formula may have: split it into several formulas. / MathJax cannot read the TeX "<tex>": <message>. Correct the TeX. |
| A formula that needs a file of glyphs not loaded, or a file that does not exist | The TeX "<tex>" needs the glyphs of <files>, which were not loaded: give createMathJaxRenderer({ fontFiles: [...DEFAULT_FONT_FILES, <files>] }). / "<name>" is not a file of glyphs of the MathJax font: name one of <files>. / The font of MathJax has no file of glyphs "<name>". / MathJax asked for "<path>", which is not a file of glyphs of its font. |
| What MathJax draws with no outline to fill | MathJax drew the TeX "<tex>" with a stroked curve, which has no outline to fill here: leave out the \enclose or the notation that draws it. / The TeX "<tex>" has the character "<character>", which the font of MathJax has no outline for: use characters of the font, or a Text beside the formula. / MathJax drew the TeX "<tex>" with a "<element>" element, which the engine cannot outline: leave out the notation that draws it. / MathJax drew the TeX "<tex>" with the transform "<name>", which SVG does not define. / MathJax gave no SVG for the TeX "<tex>". |
| A matching transform of one object, of something that is not a formula, or of too many glyphs | A matching transformation needs two objects: the target is the source itself. / transformMatchingTex matches the parts of MathTex and Tex: use transformMatchingShapes for other objects. / transformMatchingStrings compares at most 2000 glyphs a formula: use transformMatchingTex with parts. |
| A brace with a sharpness not above 0, no direction, nothing to go along, or between one point | The sharpness of a brace is <sharpness>: give a number above 0, such as 2. / A brace needs a direction that is not zero, such as DOWN. / A brace is put along an object with points: this one has none. / A brace between points needs two different points. |
| A bracket that is not one, or an entry of a matrix that is not finite | "<kind>" is not a bracket: give one of [ ] ( ) \| { } or "" for none. / An entry of a matrix is <value>: give finite numbers. |
| A matrix or a table with no entry, or with rows of two lengths | A matrix needs at least one row with one entry: new Matrix([[1, 2], [3, 4]]). / Row <number> of the matrix has <count> entries and the first has <count>: give rows of one length. / A table needs at least one row with one entry: new Table([["a", "b"]]). / Row <number> of the table has <count> entries and the first has <count>: give rows of one length. |
| Labels of a table that do not match its rows or columns, or a cell it does not have | The table has <count> rows and <count> row labels: give one label for each row. / The table has <count> columns and <count> column labels: give one label for each column. / The table has no cell at [<row>, <column>]: rows go from 1 to <rows> and columns from 1 to <columns>, labels included. |
| An orientation with a name that is not one, a number that is not finite, or a zoom or focal distance not above 0 | An orientation has no `<name>`: use phi, theta, gamma, zoom or focalDistance. / The `<name>` of an orientation must be a finite number, in radians for an angle. / The `<name>` of an orientation must be more than 0. |
| `moveCamera` to a center that is not a point or an object | The frameCenter of moveCamera must be a point of finite coordinates or an object. |
| An ambient rotation of another angle, at a rate that is not finite, or none to stop | An ambient rotation turns phi, theta or gamma, not `<about>`. / The rate of an ambient rotation must be a finite number, in radians a second. / The camera has no ambient rotation to stop: start one with beginAmbientCameraRotation. / The camera has no ambient rotation of <about> to stop: start one with beginAmbientCameraRotation. |
| The illusion of depth started twice, with numbers that are not finite, or stopped when it is off | The camera swings already: call stop3dIllusionCameraRotation first. / The rate and the angles of the illusion of depth must be finite numbers. / The camera does not swing: start the illusion with begin3dIllusionCameraRotation. |
| `fixInOrientation` twice, or `unfixInOrientation` of an object that is not fixed | The object faces the camera already: call unfixInOrientation first. / The object does not face the camera: fixInOrientation makes it. |
| A size of a solid not above 0, or a direction that is zero | The <size> must be a finite number more than 0. (The size is one of "radius of a sphere", "dimensions of a box", "side of a cube", "baseRadius of a cone", "height of a cone", "radius of a cylinder", "height of a cylinder", "majorRadius of a torus", "minorRadius of a torus", "thickness of a line" and "height of the tip of an arrow".) / The direction of <a cone or a cylinder> must be a vector of finite coordinates that is not zero. / The edgeLength of a polyhedron must be a finite number more than 0. |
| A surface with a range or a resolution that is not one, more than `MAX_SURFACE_FACES` faces, or a point that is not finite | The resolution of a surface is a whole number of faces of 1 or more, or two of them for u and v. / A surface of <count> by <count> faces has more than 40000: use a smaller resolution. / The <uRange or vRange> of a surface is two different finite numbers. / The function of the surface gives no finite point at u = <u>, v = <v>: give a function defined over its whole range. |
| A checkerboard or a scale of colors that is not one | A checkerboard needs one paint or more. / setFillByValue needs one color or more. / The axis of setFillByValue is 0 for x, 1 for y or 2 for z. / The values of the colors of setFillByValue must grow from one color to the next. / The range of setFillByValue is two different finite numbers. |
| A perpendicular through a point on the line, or an arrow in space of one point | The point is on the line: give a point off the line to find the perpendicular. / An arrow needs two different points. |
| A polyhedron with too few corners or faces, or a corner that is not finite | A polyhedron needs four corners or more. / Corner <index> of the polyhedron is not three finite coordinates. / A polyhedron needs at least one face. |
| A face of a polyhedron that is not one | Face <index> of the polyhedron has fewer than three corners. / Face <index> of the polyhedron names a corner twice. / Face <index> of the polyhedron names corner <corner>, which does not exist: there are <count>. / Face <index> of the polyhedron is not flat: its corners must lie in one plane, in order around it. / Faces <index> and <index> of the polyhedron cannot both look outward: its surface has only one side. |
| A passing flash over something with no path, or a thinning flash of fewer than 2 copies | A passing flash shows a part of a path, and the object holds a <class>, which has no path: use indicate or circumscribe to point at it. / A thinning flash is made of 2 or more copies of the path, and nSegments is <count>. |
| A flash, a broadcast or a wave with counts or a length out of range | A flash has 1 line or more, and numLines is <count>. / A broadcast sends 1 copy or more, and nMobs is <count>. / A wave has a length: timeWidth is more than 0, and it is <width>. / A wave has 1 ripple or more, and ripples is <count>. |
| `circumscribe` with another shape | circumscribe draws a "rectangle" or a "circle" around an object, and shape is "<shape>". |
| A blink faster than `MAX_FLASHES_PER_SECOND`, of no time, or with no blink | This blink would flash <rate> times a second, and nothing may flash more than 3 times a second (WCAG 2.3.1): give a timeOn and a timeOff that add to a third of a second or more, and a run time that keeps them so. / A blink takes time: timeOn and timeOff are 0 or more seconds and not both 0, and they are <timeOn> and <timeOff>. / An object blinks 1 time or more, and blinks is <count>. |
| `cyclicReplace` of one object, or `spiralIn` with numbers out of range | cyclicReplace moves 2 objects or more to each other's places, and it was given <count>. / fadeInFraction is a share of the time, from 0 to 1, and it is <fraction>. / scaleFactor says how far the shapes start, as 0 or more times their distance to the center, and it is <factor>. |
| A vertex named by something else, or named twice | A vertex is named by a string or a finite number, and one is named <key>. / The vertex <key> is named twice: each vertex has a key of its own. |
| An edge that names a vertex the graph does not have, joins a vertex to itself, is given twice, or has a look out of range | The edge <edge> names the vertex <key>, which the graph does not have: add the vertex first. / The edge <edge> joins a vertex to itself, which a graph does not draw. / The edge <edge> is given twice. / The edge <edge> is given twice (an edge of an undirected graph is the same either way round). / The edge <edge> has a buff or a tipLength under 0, or a pathArc that is not a number. |
| A vertex or an edge the graph does not have | The graph has no vertex <key>. / The graph has no edge <edge>. / The graph has no edge <edge> to remove. |
| A layout that is not known, or that lacks what it needs | The layout "<layout>" is not one a graph knows: use "circular", "spring", "tree", "partite", "shell", "spiral" or "random", places by key, or a function. / layoutScale is a distance of 0 or more in scene units, or two of them, and it is <value>. / The spring layout runs a whole number of steps, 0 or more, and iterations is <count>. / The "partite" layout puts the vertices in columns: give the columns as partitions, such as [["a", "b"], ["c"]]. |
| A tree layout with no root, a root that is not a vertex, or a graph that is not a tree | The "tree" layout grows from one vertex: give it as rootVertex. / The rootVertex <key> is not a vertex of the graph. / The "tree" layout needs a tree: every vertex joined to the root by one way only, with no cycle. Use another layout, such as "spring". |
| Partitions or shells that name a vertex the graph does not have, or one twice | The <partitions or shells> name the vertex <key>, which the graph does not have. / The <partitions or shells> name the vertex <key> twice: each vertex is in one of them. |
| Places that leave a vertex out or are not finite | The layout gives no place to the vertex <key>: give a place to every vertex. / The layout gives the vertex <key> the place <place>, which is not three finite numbers. |
| A maker of graphs given a number out of range | <maker> takes a whole number of <least> or more, and it was given <count>. / balancedTree takes a depth that is a whole number of 0 or more, and it is <depth>. / balancedTree would make <count> vertices, and a graph drawn by the engine holds 10000 at most. |
| SVG or path data larger than `MAX_SVG_BYTES`, or more elements than `MAX_SVG_ELEMENTS` or nested deeper than `MAX_SVG_DEPTH` | `The SVG text is more than 1048576 bytes (1 MiB): give a smaller drawing.` / `The path data is more than 1048576 characters (1 MiB): give a simpler path.` / `The SVG holds more than 10000 elements: give a simpler drawing.` / `The SVG nests elements more than 64 deep.` |
| SVG that could run code or reach another file or element | `The SVG holds a <element> element, which is refused because <reason>.` / `The SVG gives <element> the attribute <attribute>, which runs code: an SVG drawn by the engine holds no script.` / `The SVG gives <element> the attribute <attribute>, a reference to another file or element, which the engine does not follow.` / `The SVG gives <element> the attribute <attribute> the value "<value>", a reference to another file or element, which the engine does not follow.` |
| SVG with an entity, a doctype, a declaration, a CDATA section or a processing instruction | `The SVG uses the entity &<name>;, and entities are not read: an entity can expand without end or name a file.` / `The SVG has a & that starts no reference: write & as &amp;.` / `The SVG holds <a doctype, an entity declaration or a declaration>, which is not read: a doctype can declare entities that expand without end or name a file.` / `The SVG holds a CDATA section, which only a style or a script needs, and the engine reads neither.` / `The SVG holds the processing instruction <?<target>?>, which is not read: one such as xml-stylesheet fetches another file.` |
| SVG text that is not well formed (`<where>` is `at character <number>`) | `The SVG has text outside its <svg> element <where>: give the text of one SVG drawing.` / `The SVG has a comment that does not end <where>.` / `The SVG has a processing instruction that does not end <where>.` / `The SVG has a closing tag that cannot be read <where>.` / `The SVG closes <name> <where>, which is not the element open there.` / `The SVG closes <name> <where>, which is not the element open there (<open>).` / `The SVG has a < that starts no tag <where>: write < as &lt;.` / `The SVG has a tag <name> that cannot be read <where>.` / `The SVG gives <name> the attribute <attribute> with no value <where>.` / `The SVG gives <name> the attribute <attribute> a value with no quotes <where>.` / `The SVG gives <name> the attribute <attribute> a value that does not end.` / `The SVG gives <name> the attribute <attribute> a value with a <, which XML does not allow.` / `The SVG gives <name> the attribute <attribute> twice.` / `The SVG has more than one element at its top: give one <svg> element.` / `The SVG does not close <name>: the text ends inside it.` / `The SVG text holds no element: give the text of an <svg> drawing.` / `The SVG text starts with a <name> element, and an SVG drawing starts with <svg>.` |
| SVG with elements the engine does not draw, or path data it cannot read | `The SVG holds an <svg> inside another, which the engine does not read: give one drawing.` / `The SVG holds a <element> element, which the engine does not read: it reads svg, g, path, rect, circle, ellipse, line, polyline and polygon.` / `The SVG gives a <element> path data that cannot be read: <message>` |
| SVG with a number, a transform or a color that cannot be read | `The SVG gives <element> a <attribute> of "<value>", which the engine does not read: give a number in the units of the drawing.` / `The SVG gives <element> a <attribute> of "<value>", which is not a finite number.` / `The SVG gives <element> the transform "<value>", which cannot be read.` / `The SVG gives <kind> in a transform of <element> <count> numbers, and it takes <counts>.` / `The SVG gives <element> the transform <kind>, which is not one of SVG: use matrix, translate, scale, rotate, skewX or skewY.` / `The SVG gives <element> the <attribute> "<value>", which is not a color: use a CSS color, none or currentColor.` / `The SVG gives <element> a <attribute> under 0, which SVG does not allow.` / `The SVG gives <element> an odd count of numbers as points: each point is two numbers.` |
| An object made from SVG with a size not above 0 | The <height or width> of an object made from SVG is a number of scene units over 0, and it is <value>. |
| An image address that is empty, longer than `MAX_IMAGE_ADDRESS`, or that could reach another place | An image needs an address: give a data:image address or a relative one. / The address of the image is more than 8388608 characters: give a smaller picture, or a relative address. / The address of the image holds a backslash, a control character or space at an end, which a browser could read as another address. / The address of the image has the scheme "<scheme>:", and an image is drawn only from a data:image address of a PNG, JPEG, GIF, WebP, AVIF or SVG picture, or from a relative address: nothing is fetched from another place. / The address of the image starts with //, which names another host: give a relative address, or a data:image address. |
| An image with no `alt`, or a size not above 0 | An image needs alt: the words that say what it shows, or "" for a picture that only decorates. / The <width or height> of an image is a number of scene units over 0, and it is <value>. |
| A tip of no length, a tip at the start of an arrow that has one tip, or an arrow of no length | The tip has no length: its point and its base are one point. / The arrow has no tip at its start: make it with DoubleArrow, or with the option double. / The arrow has no length, so a tip on it has no direction: give it two ends that differ. |
| A `Polygram`, a `ConvexHull` or an `ArcPolygon` with too few corners, or an arc too short | A group of corners of a Polygram has 2 corners or more, and one has <count>. / A convex hull needs three points or more that are not on one line. / An ArcPolygon has 2 corners or more, and it was given <count>. / An arc of radius <radius> cannot join two corners <distance> apart: give a radius of at least <half>. |
| `VDict.get` or `VDict.removeKey` of a name it does not have | The VDict has nothing named "<key>": its names are <names>. |

## History

| Date | What changed |
|---|---|
| 2026-12-11 | `COLOR_WORDS` and `documentPaint`: the words of the theme a document writes, resolved by the renderer. |
| 2026-12-11 | Every new address of an image is checked, and TeX refuses `\href`, `\style` and `\cssId`, which the engine never writes; `\class` stays for the parts of a formula. |
| 2026-12-11 | `applyWave` says what it does to a `Text`, found by the showroom. |
| 2026-12-11 | Correction: `showSubmobjectsOneByOne` leaves the last member alone at the end; it used to give the group every member back. Found by the specimen `creation-subsets` of the showroom. |
| 2026-12-11 | First written, with the engine ([the note](../verification/2026-12-11-the-animation-engine.md)). |
