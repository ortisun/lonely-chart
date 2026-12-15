// Generated from packages/contracts/plan.schema.json by scripts/generate.mjs.
// Do not edit: change the Rust types of crates/lcl/src/lowering/ and run `pnpm contracts`.

/**
 * An expression as the plan carries it: a number, a signal, or an operator or a function applied to values, which the runtime evaluates at the time of each frame.
 *
 * This interface was referenced by `Plan`'s JSON-Schema
 * via the `definition` "Expression".
 */
export type Expression =
  | {
      /**
       * Its value.
       */
      number: number;
    }
  | {
      /**
       * The identifier of the signal.
       */
      signal: string;
    }
  | {
      /**
       * The values it is applied to, in order.
       */
      args: Expression[];
      /**
       * `+`, `-`, `*`, `/`, `%`, `^`, `neg` for a minus sign before a value, `<`, `<=`,
       * `>`, `>=`, `==`, `!=`, or the name of a function of [`FUNCTIONS`].
       */
      op: string;
    };
/**
 * An action placed on the timeline of its scene.
 *
 * This interface was referenced by `Plan`'s JSON-Schema
 * via the `definition` "Step".
 */
export type Step = {
  /**
   * How long the action lasts, in milliseconds.
   */
  durationMs: number;
  /**
   * How the action moves through its duration.
   */
  easing: "linear" | "ease-in" | "ease-out" | "ease-in-out";
  /**
   * The path of the action of the document that wrote this step, as a transaction names
   * it: `stories/main/scenes/two-hosts/actions/#2`, or
   * `stories/main/scenes/two-hosts/actions/#3/together/actions/#1` inside a group. The
   * compiler always gives it; a step that no text wrote, such as one an engine timeline
   * stages, has none.
   */
  source?: string | null;
  /**
   * The time the action starts, from the start of the scene, in milliseconds.
   */
  startMs: number;
} & Step1;
export type Step1 =
  | {
      action: "reveal";
      /**
       * What appears.
       */
      targets: string[];
    }
  | {
      action: "hide";
      /**
       * What disappears.
       */
      targets: string[];
    }
  | {
      action: "spotlight";
      /**
       * What is drawn attention to.
       */
      targets: string[];
    }
  | {
      action: "fade";
      /**
       * What fades.
       */
      targets: string[];
      /**
       * The opacity at the end, from 0 to 1.
       */
      to: number;
    }
  | {
      action: "move";
      /**
       * What moves.
       */
      targets: string[];
      /**
       * The point it moves to, in scene units.
       *
       * @minItems 2
       * @maxItems 2
       */
      to: [number, number];
    }
  | {
      action: "zoom";
      /**
       * What the camera frames.
       */
      targets: string[];
    }
  | {
      action: "pan";
      /**
       * What the camera moves to.
       */
      targets: string[];
    }
  | {
      action: "transition";
      /**
       * For a dive or a rise, the region of the hook, `[x, y, width, height]` in scene
       * units of the view the dive starts from and the rise returns to.
       *
       * @minItems 4
       * @maxItems 4
       */
      anchor?: [number, number, number, number] | null;
      /**
       * How the change is drawn.
       */
      effect: "morph" | "crossfade" | "zoom" | "cut" | "dive" | "rise";
      /**
       * The view before, when it is known when compiling.
       */
      from?: string | null;
      /**
       * For a morph, the entities that both views show, in the order of the new view.
       */
      matched: string[];
      reduced: Reduced;
      /**
       * The view after.
       */
      to: string;
    }
  | {
      action: "open-hook";
      /**
       * The hook.
       */
      hook: string;
      /**
       * The view the hook belongs to.
       */
      view: string;
    }
  | {
      action: "close-hook";
      /**
       * The hook.
       */
      hook: string;
      /**
       * The view the hook belongs to.
       */
      view: string;
    }
  | {
      action: "set-state";
      /**
       * The state it takes.
       */
      state: string;
      /**
       * The entity.
       */
      target: string;
    }
  | {
      action: "set";
      /**
       * The signal.
       */
      signal: string;
      /**
       * The value it takes: a number, or an expression evaluated when the step starts.
       */
      to: number | Binding | string | PropertyValue[];
    };
/**
 * The value of a property of a view or an appearance, typed by the schema of LCL: a number (an angle in degrees, a duration in milliseconds), an expression with its tree, a text (a color, a choice or a text), or a list (a point, a size, a region or a range).
 *
 * This interface was referenced by `Plan`'s JSON-Schema
 * via the `definition` "PropertyValue".
 */
export type PropertyValue = number | Binding | string | PropertyValue[];
/**
 * How strong a claim is. The player says that a claim is cited as such, never that it is
 * verified: the compiler checks the form of evidence, not its truth.
 *
 * This interface was referenced by `Plan`'s JSON-Schema
 * via the `definition` "Claim".
 */
export type Claim =
  "source-backed" | "test-backed" | "documented" | "inferred" | "unverified" | "observed";
/**
 * How an action moves through its duration.
 *
 * This interface was referenced by `Plan`'s JSON-Schema
 * via the `definition` "Easing".
 */
export type Easing = "linear" | "ease-in" | "ease-out" | "ease-in-out";
/**
 * How a transition between two views is drawn.
 *
 * This interface was referenced by `Plan`'s JSON-Schema
 * via the `definition` "Effect".
 */
export type Effect = "morph" | "crossfade" | "zoom" | "cut" | "dive" | "rise";
/**
 * What a record of evidence points at.
 *
 * This interface was referenced by `Plan`'s JSON-Schema
 * via the `definition` "EvidenceKind".
 */
export type EvidenceKind = "source" | "interface" | "test" | "document" | "capture";
/**
 * How a hook opens its view.
 *
 * This interface was referenced by `Plan`'s JSON-Schema
 * via the `definition` "HookKind".
 */
export type HookKind = "image" | "view" | "dive";

/**
 * The compiled plan of a Lonely Chart Language document: the scene description and the execution plan.
 */
export interface Plan {
  /**
   * The drawings of the asset sets that appearances place, each once; absent when none
   * does (decision record 35).
   */
  assets?: Asset[];
  document: Document;
  /**
   * The records of evidence that entities and relations cite, in the order written.
   */
  evidence: Evidence[];
  /**
   * The images the hooks show, each once, by path: what each is, never its bytes; absent
   * when none does (design 30, decision 18).
   */
  images?: Image[];
  model: Model;
  /**
   * The version of the form of the plan.
   */
  plan: number;
  /**
   * The repositories the evidence points into, in the order written.
   */
  repositories: Repository[];
  /**
   * The stories of the document, in the order written.
   */
  stories: Story[];
  /**
   * The views of the document, in the order written.
   */
  views: View[];
}
/**
 * The drawing of an asset that an appearance places with `asset` (decision record 35): its
 * name as the document writes it, where it comes from, and its paths, which the renderer
 * fits into the box of the appearance.
 *
 * This interface was referenced by `Plan`'s JSON-Schema
 * via the `definition` "Asset".
 */
export interface Asset {
  /**
   * The text a story that shows it must show, for an asset under CC BY 4.0.
   */
  attribution?: string | null;
  /**
   * For a badge, the name it shows and its color, drawn by the renderer in the frame of
   * the drawing, which has no paths (decision record 41); absent for a drawing.
   */
  badge?: Badge | null;
  drawing: Drawing;
  /**
   * The name the appearances write, `alias.identifier`, such as `infrastructure.server`.
   */
  id: string;
  /**
   * Its license, as an SPDX identifier.
   */
  license: string;
  /**
   * For the mark of a product, its owner and the color the player draws it in, never the
   * theme's (decision record 38); absent for a drawing in the theme's color.
   */
  mark?: Mark | null;
  /**
   * The asset set it comes from, such as `lonely-chart/infrastructure`.
   */
  set: string;
  /**
   * What it shows, which the outline and a screen reader read.
   */
  title: string;
  /**
   * The version of the set the compiler holds.
   */
  version: string;
}
/**
 * A badge: a product shown by its name, in the theme's typeface, on its brand color, which
 * draws no logo (decision record 41). The renderer fills the frame of the badge's drawing
 * with the color and writes the name in black or white, whichever reads on it.
 *
 * This interface was referenced by `Plan`'s JSON-Schema
 * via the `definition` "Badge".
 */
export interface Badge {
  /**
   * The product's brand color, `#` and six uppercase hexadecimal digits; absent for a
   * product the project names without a color, which is drawn in the theme's colors.
   */
  color?: string | null;
  /**
   * The name the badge shows, such as `PostgreSQL`.
   */
  name: string;
}
/**
 * Its frame and its paths.
 */
export interface Drawing {
  /**
   * Its paths, in the order of the file.
   */
  paths: AssetPath[];
  /**
   * The width of its strokes in the file, which keeps them that wide at any size.
   */
  stroke_width: number;
  /**
   * The `viewBox` of the file: `[x, y, width, height]`.
   *
   * @minItems 4
   * @maxItems 4
   */
  view_box: [number, number, number, number];
}
/**
 * One path of a drawing, in the coordinates of its `viewBox`.
 *
 * A drawing of a set whose manifest says `colors="kept"` gives each path its own paint, as
 * its file writes it (decision record 46): `fill` and `stroke` then hold its colors, and the
 * path is drawn in them rather than in the color of the drawing.
 *
 * This interface was referenced by `Plan`'s JSON-Schema
 * via the `definition` "AssetPath".
 */
export interface AssetPath {
  /**
   * The path data, in the absolute commands `M`, `L`, `C` and `Z` only.
   */
  d: string;
  /**
   * True when it is filled by the rule `evenodd` rather than `nonzero`.
   */
  even_odd?: boolean;
  /**
   * The color it is filled with, `#` and six uppercase hexadecimal digits, in a drawing
   * that keeps its colors.
   */
  fill?: string | null;
  /**
   * The opacity of its fill, from 0 to 1, when less than 1.
   */
  fill_opacity?: number | null;
  /**
   * True when the path is filled with the color of the drawing.
   */
  filled: boolean;
  /**
   * The color it is stroked with, in a drawing that keeps its colors.
   */
  stroke?: string | null;
  /**
   * The opacity of its stroke, from 0 to 1, when less than 1.
   */
  stroke_opacity?: number | null;
  /**
   * The width of its stroke in the units of the `viewBox`, in a drawing that keeps its
   * colors; the width of the drawing otherwise.
   */
  stroke_width?: number | null;
  /**
   * True when the path is stroked with the color of the drawing.
   */
  stroked: boolean;
}
/**
 * The mark of a product, a trademark of its owner, which is drawn as its owner draws it: in
 * the owner's color, never in the theme's (decision record 38).
 *
 * This interface was referenced by `Plan`'s JSON-Schema
 * via the `definition` "Mark".
 */
export interface Mark {
  /**
   * The color the mark is drawn in: `#` and six uppercase hexadecimal digits.
   */
  color: string;
  /**
   * The address of the owner's rules for the mark, when it publishes them.
   */
  guidelines?: string | null;
  /**
   * The company or foundation that owns the mark, such as `The Apache Software Foundation`,
   * when its set records it. The logos of `lonely-chart/logos` do not: Simple Icons, where
   * they come from, does not say who owns each (decision record 44).
   */
  owner?: string | null;
}
/**
 * What the document is.
 */
export interface Document {
  /**
   * The identifier of the document.
   */
  id: string;
  /**
   * The language of its text, such as `en`, when it names one.
   */
  language?: string | null;
  /**
   * The title of the document.
   */
  title: string;
}
/**
 * A record of evidence: what it points at, in which repository, and how strong a claim it
 * backs.
 *
 * This interface was referenced by `Plan`'s JSON-Schema
 * via the `definition` "Evidence".
 */
export interface Evidence {
  /**
   * How strong a claim it backs.
   */
  claim: "source-backed" | "test-backed" | "documented" | "inferred" | "unverified" | "observed";
  /**
   * The identifier of the record.
   */
  id: string;
  /**
   * The picture of a capture, relative to the folder of the document that reads it.
   */
  image?: string | null;
  /**
   * What it points at.
   */
  kind: "source" | "interface" | "test" | "document" | "capture";
  /**
   * The first and the last line, from 1.
   *
   * @minItems 2
   * @maxItems 2
   */
  lines?: [number, number] | null;
  /**
   * A note for the reader.
   */
  note?: string | null;
  /**
   * The operation of an interface, such as `POST /payments`.
   */
  operation?: string | null;
  /**
   * The path of the file, relative to the repository's root.
   */
  path: string;
  /**
   * Where the element is in the picture, `[x, y, width, height]` in its pixels.
   *
   * @minItems 4
   * @maxItems 4
   */
  region?: [number, number, number, number] | null;
  /**
   * The identifier of the repository it points into.
   */
  repository: string;
  /**
   * The operations that acting on the element sent, in order.
   */
  requests?: string[] | null;
  /**
   * The revision it was read at, when it is not the repository's.
   */
  revision?: string | null;
  /**
   * The page of a capture, as an operation, such as `GET /`.
   */
  route?: string | null;
  /**
   * How a capture finds its element in the page, such as `[data-test="pay"]`.
   */
  selector?: string | null;
  /**
   * The last revision where it held, when it no longer does.
   */
  stale?: string | null;
  /**
   * The symbol of a source, such as `PaymentStore.save`.
   */
  symbol?: string | null;
  /**
   * The names of a test, from the outermost group to the test.
   */
  test?: string[] | null;
}
/**
 * An image a hook shows: its path in the package, its type and its size in pixels, read
 * from its header by the compiler (design 30, decision 17).
 *
 * This interface was referenced by `Plan`'s JSON-Schema
 * via the `definition` "Image".
 */
export interface Image {
  /**
   * Its height, in pixels.
   */
  height: number;
  /**
   * The path of the file, relative to the document's folder, as the hook writes it.
   */
  path: string;
  /**
   * Its type: `image/png`, `image/jpeg` or `image/webp`.
   */
  type: string;
  /**
   * Its width, in pixels.
   */
  width: number;
}
/**
 * The entities, relations and components that the views show.
 */
export interface Model {
  /**
   * The components the document declares, in the order written, then the components of
   * imported libraries that an entity uses, named `alias.identifier`, in the order of the
   * imports.
   */
  components: Component[];
  /**
   * The entities, in the order written.
   */
  entities: Entity[];
  /**
   * The relations, in the order written.
   */
  relations: Relation[];
  /**
   * The signals, in the order written: the values a `set` animates and an expression
   * reads.
   */
  signals: Signal[];
}
/**
 * A component: a kind of thing with states, such as a packet that gains headers.
 *
 * This interface was referenced by `Plan`'s JSON-Schema
 * via the `definition` "Component".
 */
export interface Component {
  /**
   * The identifier of the component.
   */
  id: string;
  /**
   * The state an entity starts in: the one the component names, otherwise its first.
   */
  initial?: string | null;
  /**
   * Its states, in the order written.
   */
  states: ComponentState[];
  /**
   * Its title.
   */
  title?: string | null;
}
/**
 * One state of a component.
 *
 * This interface was referenced by `Plan`'s JSON-Schema
 * via the `definition` "ComponentState".
 */
export interface ComponentState {
  /**
   * The name of the state.
   */
  name: string;
  /**
   * The text an entity shows in this state.
   */
  text?: string | null;
}
/**
 * A thing the model describes.
 *
 * This interface was referenced by `Plan`'s JSON-Schema
 * via the `definition` "Entity".
 */
export interface Entity {
  /**
   * The component it is drawn with, whose states `set-state` changes.
   */
  component?: string | null;
  /**
   * Its description.
   */
  description?: string | null;
  /**
   * The identifiers of the records of evidence it rests on, empty when it cites none.
   */
  evidence: string[];
  /**
   * The identifier of the entity.
   */
  id: string;
  /**
   * Its title, which the outline of a scene reads.
   */
  title?: string | null;
}
/**
 * A relation between two entities.
 *
 * This interface was referenced by `Plan`'s JSON-Schema
 * via the `definition` "Relation".
 */
export interface Relation {
  /**
   * The identifiers of the records of evidence it rests on, empty when it cites none.
   */
  evidence: string[];
  /**
   * The entity it starts from.
   */
  from: string;
  /**
   * The identifier of the relation.
   */
  id: string;
  /**
   * The label drawn on it.
   */
  label?: string | null;
  /**
   * The entity it leads to.
   */
  to: string;
}
/**
 * A value that changes while a story plays: an input, which a `set` animates from its
 * initial value, or a derived signal, whose value is an expression of other signals.
 *
 * ```
 * let source = "lcl: 1.0\ndocument: {id: x, title: y}\nmodel:\n  signals:\n    - {id: h, initial: 1, range: [0.05, 1]}\n    - {id: twice, value: =h * 2}\n";
 * let plan = lcl::compile(source).plan.expect("no error");
 * let [h, twice] = &plan.model.signals[..] else { panic!("two signals") };
 * assert_eq!((h.initial, h.range), (Some(1.0), Some([0.05, 1.0])));
 * assert_eq!(twice.value.as_ref().map(|value| value.expression.as_str()), Some("=h * 2"));
 * ```
 *
 * This interface was referenced by `Plan`'s JSON-Schema
 * via the `definition` "Signal".
 */
export interface Signal {
  /**
   * The identifier of the signal, which an expression reads it by.
   */
  id: string;
  /**
   * The value of an input signal before any `set`; 0 when it writes none.
   */
  initial?: number | null;
  /**
   * The lowest and the highest value it is meant to take, as a slider would offer them.
   *
   * @minItems 2
   * @maxItems 2
   */
  range?: [number, number] | null;
  /**
   * The expression of a derived signal.
   */
  value?: Binding | null;
}
/**
 * A binding as the plan carries it: the expression as written, and its tree.
 *
 * This interface was referenced by `Plan`'s JSON-Schema
 * via the `definition` "Binding".
 */
export interface Binding {
  /**
   * The expression as the document writes it, with its `=`.
   */
  expression: string;
  tree: Expression;
}
/**
 * A repository the evidence points into, at the revision its claims were read at.
 *
 * This interface was referenced by `Plan`'s JSON-Schema
 * via the `definition` "Repository".
 */
export interface Repository {
  /**
   * The identifier of the repository.
   */
  id: string;
  /**
   * The full hash of the commit its claims were read at.
   */
  revision: string;
  /**
   * The folder of the repository that the paths of its evidence start from.
   */
  root?: string | null;
  /**
   * Its title.
   */
  title?: string | null;
  /**
   * The `https` address of its home page.
   */
  url?: string | null;
}
/**
 * The execution plan of one story.
 *
 * This interface was referenced by `Plan`'s JSON-Schema
 * via the `definition` "Story".
 */
export interface Story {
  /**
   * The identifier of the story.
   */
  id: string;
  /**
   * The scenes of the story, in the order written. The first one starts the story.
   */
  scenes: Scene[];
  /**
   * Its title, when it names one.
   */
  title?: string | null;
}
/**
 * One scene of a story, placed on its own timeline that starts at zero.
 *
 * This interface was referenced by `Plan`'s JSON-Schema
 * via the `definition` "Scene".
 */
export interface Scene {
  /**
   * The checkpoints the scene declares, besides the one at its end.
   */
  checkpoints: Checkpoint[];
  /**
   * The choices the viewer is offered at its end, in the order written.
   */
  choices: Choice[];
  /**
   * The time from the start of the scene to its end, in milliseconds.
   */
  durationMs: number;
  /**
   * The scene whose end this scene starts from, instead of the end of the scene before
   * it, when it names one.
   */
  fromCheckpoint?: string | null;
  /**
   * The identifier of the scene, which is also the checkpoint at its end.
   */
  id: string;
  /**
   * The scenes this scene leads to: its `next`, its choices, or the scene after it.
   */
  next: string[];
  /**
   * The actions, each with its start and duration.
   */
  steps: Step[];
  /**
   * What a viewer reads as the scene's name, when it names one. The player names a scene
   * without a title after its identifier.
   */
  title?: string | null;
  /**
   * The view the scene starts in: the one it names, otherwise the one every path into it
   * leaves it in, when they agree.
   */
  view?: string | null;
}
/**
 * A checkpoint inside a scene: a state the player can restore exactly.
 *
 * This interface was referenced by `Plan`'s JSON-Schema
 * via the `definition` "Checkpoint".
 */
export interface Checkpoint {
  /**
   * Its time from the start of the scene, in milliseconds.
   */
  atMs: number;
  /**
   * The identifier of the checkpoint.
   */
  id: string;
}
/**
 * A choice offered at the end of a scene.
 *
 * This interface was referenced by `Plan`'s JSON-Schema
 * via the `definition` "Choice".
 */
export interface Choice {
  /**
   * What the viewer reads.
   */
  label: string;
  /**
   * The scene it leads to.
   */
  scene: string;
}
/**
 * What the player plays instead when the viewer asks for reduced motion.
 */
export interface Reduced {
  /**
   * How long it lasts, in milliseconds: 0 for a cut, [`REDUCED_DURATION_MS`] otherwise.
   */
  durationMs: number;
  /**
   * [`Effect::Cut`] or [`Effect::Crossfade`].
   */
  effect: "morph" | "crossfade" | "zoom" | "cut" | "dive" | "rise";
  /**
   * The entities to highlight in the new view.
   */
  highlight: string[];
}
/**
 * A view of the scene description.
 *
 * This interface was referenced by `Plan`'s JSON-Schema
 * via the `definition` "View".
 */
export interface View {
  /**
   * The appearances of the view, in the order written, which is the order they are drawn.
   * A Mermaid view lists the parts of its file instead (design 23): its boxes, then its
   * links, each either an appearance the document wrote or a part of the backdrop.
   */
  appearances: Appearance[];
  /**
   * The hooks of the view, in the order written (design 30, decision 11): what `open`
   * opens on it. Absent when it has none.
   */
  hooks?: Hook[];
  /**
   * The identifier of the view.
   */
  id: string;
  /**
   * `canvas`, `mermaid` or `image`.
   */
  kind: string;
  /**
   * Its other fields, such as `size` or `background`, typed by the schema, in the order of
   * the schema, then the keys it does not know in the order written.
   */
  properties: {
    [k: string]: PropertyValue;
  };
  /**
   * The size a Mermaid view takes when its diagram needs more room than 1920 by 1080, in
   * scene units, sixteen by nine. Absent for every other view, which is 1920 by 1080 or the
   * `size` it writes.
   *
   * @minItems 2
   * @maxItems 2
   */
  size?: [number, number] | null;
}
/**
 * One showing of an entity, a relation or a shape of its own, inside one view.
 *
 * This interface was referenced by `Plan`'s JSON-Schema
 * via the `definition` "Appearance".
 */
export interface Appearance {
  /**
   * The entity it shows, if any.
   */
  entity?: string | null;
  /**
   * For a group, the names of its members in the order written: references to other
   * appearances of the same view (design 6). Absent for every other appearance.
   */
  members?: string[] | null;
  /**
   * The name a reference gives it after the view's identifier and a slash: its own `id`,
   * otherwise its entity, otherwise its relation.
   */
  name: string;
  /**
   * The part of a Mermaid file or of a drawing it draws (designs 23 and 30). Absent for
   * every appearance of a canvas or an image view.
   */
  part?: DiagramPart | null;
  /**
   * Where automatic layout put it, for a box of a canvas view that writes no `at`
   * (design 8). Absent for every other appearance, so `properties` keeps only what the
   * document wrote.
   */
  placed?: Placed | null;
  /**
   * Its other fields, such as `at` or `text`, typed by the schema, in the order of the
   * schema, then the keys it does not know in the order written: the order of the canonical
   * form, so formatting a document never changes its plan.
   */
  properties: {
    [k: string]: PropertyValue;
  };
  /**
   * The relation it shows, if any.
   */
  relation?: string | null;
  /**
   * The points a connector passes through, for a relation of a laid-out view whose two
   * boxes automatic layout placed (design 8): an orthogonal line from the side of the box
   * of its `from` to the side of the box of its `to`, in scene units. Absent for every
   * other appearance, and the player draws such a connector from edge to edge.
   */
  route?: [number, number][] | null;
}
/**
 * The part of a Mermaid file or of a drawing an appearance draws (designs 23 and 30): what
 * it is, its address in the file, and how it is drawn. Its place is in
 * [`Appearance::placed`] for a box, and in [`Appearance::route`] for a link.
 *
 * This interface was referenced by `Plan`'s JSON-Schema
 * via the `definition` "DiagramPart".
 */
export interface DiagramPart {
  /**
   * Its address in the file: in a Mermaid file the name of a node or a participant,
   * `from>to` or `from>to#n` for an edge or a message, `note-n` for the n-th note; in a
   * drawing the identifier its file gives it.
   */
  address: string;
  /**
   * True for a part no appearance of the document names: it is drawn from the first frame
   * of its view, and no action reaches it. A part the document names starts hidden, as
   * any appearance does, until a scene reveals it.
   */
  backdrop: boolean;
  /**
   * For a box whose notation gives its outline a meaning, as BPMN does: `thin`, `thick`,
   * `double`, `dashed`, `dotted` or `dashed-double`; absent for the theme's outline.
   */
  border?: string | null;
  /**
   * For a link, what its last end is drawn with: `arrow`, `open`, `triangle`,
   * `hollow-triangle`, `diamond`, `hollow-diamond`, `circle`, `hollow-circle`, `bar`,
   * `slash`, `cross` or `none`.
   */
  head?: string | null;
  /**
   * For a link, the names of the two appearances of this view it joins, from and to.
   *
   * @minItems 2
   * @maxItems 2
   */
  joins?: [string, string] | null;
  /**
   * `node`, `edge`, `participant`, `message` or `note`.
   */
  kind: string;
  /**
   * For a link of a drawing whose label stands along it, or a BPMN event, gateway or data
   * whose label stands under it, the box of its label.
   */
  label?: Placed | null;
  /**
   * For a participant, the length of its lifeline under its box, in scene units.
   */
  lifeline?: number | null;
  /**
   * For a link, how its line is drawn: `solid`, `dashed`, `dotted` or `thick`.
   */
  line?: string | null;
  /**
   * The markers of BPMN the part carries, in the order they are drawn, such as
   * `message-catch`, `exclusive`, `user-task` or `collapsed`; absent when it has none.
   */
  markers?: string[];
  /**
   * The shape of a box: `rectangle`, `rounded`, `ellipse`, `diamond`, `note`, `text`,
   * `frame`, `cylinder`, `circle`, `page` or `bracket`.
   */
  shape?: string | null;
  /**
   * The tags the drawing gives the part, in lowercase (design 30, decision 8); absent
   * when it has none.
   */
  tags?: string[];
  /**
   * For a link of a drawing, what its first end is drawn with, in the words of `head`;
   * absent when it is drawn with nothing.
   */
  tail?: string | null;
  /**
   * The text it shows: its label in the file, cleaned, otherwise its name. Absent for a
   * link with no label.
   */
  text?: string | null;
  /**
   * For a frame of a BPMN view, where it writes its title: `left`, along its left side, as
   * a pool or a lane, or `top`, as an expanded subprocess or a group, at the size of the
   * diagram's other labels. Absent for a frame of another drawing, titled at its top.
   */
  title?: string | null;
}
/**
 * The place and the size automatic layout gave a box (design 8), in scene units.
 *
 * This interface was referenced by `Plan`'s JSON-Schema
 * via the `definition` "Placed".
 */
export interface Placed {
  /**
   * Its top-left corner.
   *
   * @minItems 2
   * @maxItems 2
   */
  at: [number, number];
  /**
   * Its width and height: its own `size`, or the default of 200 by 80.
   *
   * @minItems 2
   * @maxItems 2
   */
  size: [number, number];
}
/**
 * A hook of a view: a region of it that opens another view, beside it in a callout or by a
 * dive into it (design 30, decisions 11 and 14).
 *
 * This interface was referenced by `Plan`'s JSON-Schema
 * via the `definition` "Hook".
 */
export interface Hook {
  /**
   * For a hook of kind `image` or `view`, where its callout stands, `[x, y, width, height]`
   * in scene units of its view, at the proportions of the image or the view it shows
   * (design 30, decision 15).
   *
   * @minItems 4
   * @maxItems 4
   */
  callout?: [number, number, number, number] | null;
  /**
   * The words written over the callout, if any.
   */
  caption?: string | null;
  /**
   * Its name, which `open` writes: its `id`, or the tag, part or appearance it hangs on.
   */
  id: string;
  /**
   * How it opens its view.
   */
  kind: "image" | "view" | "dive";
  /**
   * The region it hangs on, `[x, y, width, height]` in scene units of its view: the
   * smallest rectangle that holds every part it names.
   *
   * @minItems 4
   * @maxItems 4
   */
  region: [number, number, number, number];
  /**
   * The view it opens, or for a hook of kind `image` the path of the image it shows.
   */
  target: string;
}
/**
 * What the document is: its identifier, its title and its language.
 *
 * This interface was referenced by `Plan`'s JSON-Schema
 * via the `definition` "Document".
 */
export interface Document1 {
  /**
   * The identifier of the document.
   */
  id: string;
  /**
   * The language of its text, such as `en`, when it names one.
   */
  language?: string | null;
  /**
   * The title of the document.
   */
  title: string;
}
/**
 * A drawing read from an SVG: its frame and its paths.
 *
 * This interface was referenced by `Plan`'s JSON-Schema
 * via the `definition` "Drawing".
 */
export interface Drawing1 {
  /**
   * Its paths, in the order of the file.
   */
  paths: AssetPath[];
  /**
   * The width of its strokes in the file, which keeps them that wide at any size.
   */
  stroke_width: number;
  /**
   * The `viewBox` of the file: `[x, y, width, height]`.
   *
   * @minItems 4
   * @maxItems 4
   */
  view_box: [number, number, number, number];
}
/**
 * The model of the document, which every view shows a part of.
 *
 * This interface was referenced by `Plan`'s JSON-Schema
 * via the `definition` "Model".
 */
export interface Model1 {
  /**
   * The components the document declares, in the order written, then the components of
   * imported libraries that an entity uses, named `alias.identifier`, in the order of the
   * imports.
   */
  components: Component[];
  /**
   * The entities, in the order written.
   */
  entities: Entity[];
  /**
   * The relations, in the order written.
   */
  relations: Relation[];
  /**
   * The signals, in the order written: the values a `set` animates and an expression
   * reads.
   */
  signals: Signal[];
}
/**
 * The form of a transition that the player plays when the viewer, or the system, asks for
 * reduced motion (design 2, decision 7).
 *
 * Nothing moves in it: a cut stays a cut, and every other effect becomes a short crossfade
 * that highlights the entities a morph would have moved, so the viewer still sees what
 * becomes what.
 *
 * This interface was referenced by `Plan`'s JSON-Schema
 * via the `definition` "Reduced".
 */
export interface Reduced1 {
  /**
   * How long it lasts, in milliseconds: 0 for a cut, [`REDUCED_DURATION_MS`] otherwise.
   */
  durationMs: number;
  /**
   * [`Effect::Cut`] or [`Effect::Crossfade`].
   */
  effect: "morph" | "crossfade" | "zoom" | "cut" | "dive" | "rise";
  /**
   * The entities to highlight in the new view.
   */
  highlight: string[];
}
