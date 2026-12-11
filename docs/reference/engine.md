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
animations, the rate functions, the paints and the constants, then the errors. The list is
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

## Animations

Every animation takes `AnimationOptions`, `{ runTime?, rateFunc?, lagRatio? }`: one second,
`smooth`, and no lag by default. `lagRatio` starts each inner object later than the one
before by that share of the time one takes.

| Group | Functions | What they do |
|---|---|---|
| Creation | `create`, `uncreate`, `drawBorderThenFill`, `write`, `unwrite`, `showIncreasingSubsets`, `showSubmobjectsOneByOne`, `addTextLetterByLetter`, `removeTextLetterByLetter` | Draw a path along its length, or undo it; draw the outline then fill (two seconds); write a text letter by letter or a group piece by piece (one second, two from 15 pieces); letter by letter at 0.06 seconds a character (`SECONDS_PER_CHARACTER`) |
| Fading and growing | `fadeIn(m, { shift?, scale?, targetPosition? })`, `fadeOut`, `growFromPoint`, `growFromCenter`, `growFromEdge`, `growArrow`, `spinInFromNothing` | Bring an object in or take it out; `fadeOut` takes it off the stage at the end |
| Transform | `transform(m, target, { pathArc? })`, `replacementTransform`, `transformFromCopy`, `clockwiseTransform`, `counterclockwiseTransform`, `fadeTransform`, `moveToTarget`, `restore`, `applyFunction`, `applyPointwiseFunction`, `applyMatrix`, `applyComplexFunction`, `fadeToColor`, `scaleInPlace`, `shrinkToCenter` | Turn an object into another, point by point and in look. `replacementTransform` leaves the target on the stage in its place; `fadeTransform` crossfades two objects that cannot morph, such as a text and a shape |
| Movement | `rotate(m, angle?, { aboutPoint?, axis? })`, `rotating`, `moveAlongPath(m, path)`, `homotopy((point, t) => point, m)`, `maintainPositionRelativeTo`, `updateFromFunc`, `updateFromAlphaFunc` | Turn along the arc, not straight; follow a path; move each point by a function of time |
| Composition | `animationGroup(animations)`, `laggedStart(animations, { lagRatio? })`, `laggedStartMap(make, group)`, `succession(animations)` | Together; each later than the one before (0.05 by default); one after the other, each from where the one before left |
| Builder | `mobject.animate`, `animateWith(mobject, options)` | The methods called after it, as one transform |

The classes behind them (`Animation`, `Transform`, `ReplacementTransform`, `Create`,
`DrawBorderThenFill`, `ShowIncreasingSubsets`, `AnimationGroup`, `Succession`,
`FadeTransform`) are exported to write an animation of your own: override
`interpolateSubmobject` or `interpolate`, and capture what you need in `begin`.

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

Each error says what is wrong and what to do. These are the errors of the core of the engine; the errors of the coordinate systems, TeX, solids and indication are listed with their groups. The tests of the engine check the messages.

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

## History

| Date | What changed |
|---|---|
| 2026-12-11 | First written, with the engine ([the note](../verification/2026-12-11-the-animation-engine.md)). |
