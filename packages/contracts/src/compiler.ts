// Generated from packages/contracts/compiler.schema.json by scripts/generate.mjs.
// Do not edit: change the Rust types of crates/lcl-wasm/src/lib.rs and run `pnpm contracts`.

/**
 * One change of a document.
 *
 * A path is made of segments joined by `/`. In a mapping, a segment is a key. In a list, it
 * is the name of an item (its `id`, or for an appearance its entity or relation, or for a
 * list of names the name itself), or `#n` for the item at position `n`, counted from 1.
 *
 * This interface was referenced by `Compiled`'s JSON-Schema
 * via the `definition` "Operation".
 */
export type Operation =
  | {
      op: "set";
      /**
       * What to change, such as `model/entities/pod/title`.
       */
      path: string;
      /**
       * The new value.
       */
      value:
        | {
            text: string;
          }
        | {
            source: string;
          }
        | {
            written: string;
          };
    }
  | {
      op: "add";
      /**
       * The list, such as `model/entities`.
       */
      path: string;
      /**
       * Where it goes, counted from 1; at the end when absent.
       */
      position?: number | null;
      /**
       * The item.
       */
      value:
        | {
            text: string;
          }
        | {
            source: string;
          }
        | {
            written: string;
          };
    }
  | {
      op: "remove";
      /**
       * What to remove.
       */
      path: string;
    }
  | {
      op: "move";
      /**
       * The item.
       */
      path: string;
      /**
       * Where it goes, counted from 1; at the end when absent.
       */
      position?: number | null;
      /**
       * The list it goes to.
       */
      to: string;
    }
  | {
      /**
       * The identifier it has.
       */
      from: string;
      op: "rename";
      /**
       * The identifier it takes.
       */
      to: string;
    }
  | {
      /**
       * The byte, or the unit, after the last one replaced.
       */
      end: number;
      op: "splice";
      /**
       * The first byte replaced, or the first unit of UTF-16 when the transaction counts
       * in units ([`Options::utf16`]).
       */
      start: number;
      /**
       * The text put in their place.
       */
      text: string;
    };
/**
 * One change of a patch, which replaces a whole part of the plan found by its identifier.
 * Each part has the form `plan.schema.json` gives it.
 *
 * This interface was referenced by `Compiled`'s JSON-Schema
 * via the `definition` "PatchChange".
 */
export type PatchChange =
  | {
      change: "plan";
      /**
       * The plan.
       */
      plan: {
        [k: string]: unknown;
      };
    }
  | {
      change: "document";
      /**
       * The document.
       */
      document: {
        [k: string]: unknown;
      };
    }
  | {
      change: "model";
      /**
       * The model.
       */
      model: {
        [k: string]: unknown;
      };
    }
  | {
      change: "view";
      /**
       * The view.
       */
      view: {
        [k: string]: unknown;
      };
    }
  | {
      /**
       * The appearance.
       */
      appearance: {
        [k: string]: unknown;
      };
      change: "appearance";
      /**
       * The view that holds it.
       */
      view: string;
    }
  | {
      change: "story";
      /**
       * The story.
       */
      story: {
        [k: string]: unknown;
      };
    }
  | {
      change: "scene";
      /**
       * The scene.
       */
      scene: {
        [k: string]: unknown;
      };
      /**
       * The story that holds it.
       */
      story: string;
    };
/**
 * The severity of a diagnostic.
 *
 * This interface was referenced by `Compiled`'s JSON-Schema
 * via the `definition` "Level".
 */
export type Level = "error" | "warning" | "info";
/**
 * The two spellings of LCL ([decision record 39]). Both read into the same tree.
 *
 * ```
 * use lcl::Syntax;
 *
 * assert_eq!(Syntax::of_path("story/document.lcl.xml".as_ref()), Some(Syntax::Xml));
 * assert_eq!(Syntax::of_path("story/document.lcl".as_ref()), Some(Syntax::Yaml));
 * assert_eq!(Syntax::of_path("notes.xml".as_ref()), None);
 * assert_eq!(Syntax::of_text("\u{feff}  <lcl/>"), Syntax::Xml);
 * assert_eq!(Syntax::of_text("lcl: 1.0\n"), Syntax::Yaml);
 * assert_eq!(Syntax::Xml.stem("document.lcl.xml"), Some("document"));
 * ```
 *
 * [decision record 39]: https://github.com/ortisun/lonely-chart/blob/develop/docs/architecture/decisions/0039-xml-is-the-primary-syntax-of-lcl-and-its-xsd-the-normative-contract.md
 *
 * This interface was referenced by `Compiled`'s JSON-Schema
 * via the `definition` "Syntax".
 */
export type Syntax = "yaml" | "xml";
/**
 * A value an operation writes.
 *
 * This interface was referenced by `Compiled`'s JSON-Schema
 * via the `definition` "Value".
 */
export type Value =
  | {
      text: string;
    }
  | {
      source: string;
    }
  | {
      written: string;
    };

/**
 * The answer of [`compile()`], for its schema: [`compile()`] writes it directly, with the
 * text of the plan placed as `lonely-chart build` writes it, never parsed again.
 */
export interface Compiled {
  /**
   * Every diagnostic of the passes that ran, in the order of their spans.
   */
  diagnostics: Reported[];
  /**
   * The plan, as `lonely-chart build` writes it, or `null` when a diagnostic is an error.
   */
  plan: {} | null;
}
/**
 * A diagnostic, with its places given in the ways an editor needs them.
 *
 * This interface was referenced by `Compiled`'s JSON-Schema
 * via the `definition` "Reported".
 */
export interface Reported {
  /**
   * The stable code, such as `LCL-P008`.
   */
  code: string;
  end: Place;
  /**
   * The text that replaces the part from `start` to `end`, when the repair is certain.
   */
  fix: string | null;
  /**
   * What is wrong and what to do.
   */
  message: string;
  /**
   * The path of the innermost key or item that holds the start, as a transaction names
   * it, such as `views/cluster/appearances/web-1/at`, so that a canvas and a storyboard can
   * mark what it is about; `null` outside every key.
   */
  path: string | null;
  /**
   * Other parts of the source that explain it.
   */
  related: RelatedPlace[];
  /**
   * How much it matters.
   */
  severity: "error" | "warning" | "info";
  start: Place3;
}
/**
 * Where it ends, after its last character.
 */
export interface Place {
  /**
   * The column, from 1, in characters.
   */
  column: number;
  /**
   * The offset in units of UTF-16, as a JavaScript string counts: `source.slice(index)`.
   */
  index: number;
  /**
   * The line, from 1.
   */
  line: number;
  /**
   * The offset in bytes of UTF-8, as the compiler counts.
   */
  offset: number;
}
/**
 * A related part of the source, with why it is related.
 *
 * This interface was referenced by `Compiled`'s JSON-Schema
 * via the `definition` "RelatedPlace".
 */
export interface RelatedPlace {
  end: Place1;
  /**
   * Why it is related.
   */
  message: string;
  start: Place2;
}
/**
 * Where it ends.
 */
export interface Place1 {
  /**
   * The column, from 1, in characters.
   */
  column: number;
  /**
   * The offset in units of UTF-16, as a JavaScript string counts: `source.slice(index)`.
   */
  index: number;
  /**
   * The line, from 1.
   */
  line: number;
  /**
   * The offset in bytes of UTF-8, as the compiler counts.
   */
  offset: number;
}
/**
 * Where it starts.
 */
export interface Place2 {
  /**
   * The column, from 1, in characters.
   */
  column: number;
  /**
   * The offset in units of UTF-16, as a JavaScript string counts: `source.slice(index)`.
   */
  index: number;
  /**
   * The line, from 1.
   */
  line: number;
  /**
   * The offset in bytes of UTF-8, as the compiler counts.
   */
  offset: number;
}
/**
 * Where the part of the source it is about starts.
 */
export interface Place3 {
  /**
   * The column, from 1, in characters.
   */
  column: number;
  /**
   * The offset in units of UTF-16, as a JavaScript string counts: `source.slice(index)`.
   */
  index: number;
  /**
   * The line, from 1.
   */
  line: number;
  /**
   * The offset in bytes of UTF-8, as the compiler counts.
   */
  offset: number;
}
/**
 * A transaction that was applied.
 *
 * This interface was referenced by `Compiled`'s JSON-Schema
 * via the `definition` "Applied".
 */
export interface Applied {
  /**
   * The diagnostics of the document as it is now.
   */
  diagnostics: Reported[];
  inverse: Transaction;
  /**
   * What changed in the plan since the last plan that compiled, or `null` when the
   * document has an error and the canvas keeps the last plan.
   */
  patch: PatchChange[] | null;
  /**
   * The splices it made, in the order they apply, each on the text the one before left:
   * a copy of the text that replays them stays equal to the document.
   */
  splices: Operation[];
}
/**
 * The transaction that undoes it, to send back for an undo.
 */
export interface Transaction {
  /**
   * The operations, in the order they apply. Each sees the document as the ones before it
   * left it.
   */
  operations: Operation[];
}
/**
 * The answer of [`Editing::apply`]: exactly one of its two fields is given.
 *
 * This interface was referenced by `Compiled`'s JSON-Schema
 * via the `definition` "ApplyAnswer".
 */
export interface ApplyAnswer {
  /**
   * The transaction was applied.
   */
  applied: Applied | null;
  /**
   * The transaction was refused, and the document is unchanged.
   */
  refused: Refused | null;
}
/**
 * A transaction that was refused.
 *
 * This interface was referenced by `Compiled`'s JSON-Schema
 * via the `definition` "Refused".
 */
export interface Refused {
  /**
   * What went wrong and what to do, in words for a person.
   */
  message: string;
  /**
   * The position of the operation refused, counted from 1, or 0 for the result as a whole.
   */
  operation: number;
  /**
   * The messages of the errors of the parse, when the result could not be read.
   */
  problems: string[];
}
/**
 * The answer of [`asset_imports`]: what the document imports of each official set, without
 * the drawings, so a drawer that keeps the sets learns after each edit which are imported.
 *
 * This interface was referenced by `Compiled`'s JSON-Schema
 * via the `definition` "AssetImports".
 */
export interface AssetImports {
  /**
   * The sets, in the order of [`AssetSets`].
   */
  sets: SetImport[];
}
/**
 * What a document imports of one official set.
 *
 * This interface was referenced by `Compiled`'s JSON-Schema
 * via the `definition` "SetImport".
 */
export interface SetImport {
  /**
   * The alias its assets are written after, as in [`OfferedSet`].
   */
  alias: string;
  /**
   * True when the document imports it.
   */
  imported: boolean;
  /**
   * Its name, such as `lonely-chart/shapes`.
   */
  name: string;
}
/**
 * The answer of [`asset_sets`]: every official asset set, for the drawer of a studio.
 *
 * This interface was referenced by `Compiled`'s JSON-Schema
 * via the `definition` "AssetSets".
 */
export interface AssetSets {
  /**
   * The sets, in the order the compiler holds them.
   */
  sets: OfferedSet[];
}
/**
 * An asset set as a drawer offers it.
 *
 * This interface was referenced by `Compiled`'s JSON-Schema
 * via the `definition` "OfferedSet".
 */
export interface OfferedSet {
  /**
   * The alias its assets are written after: the one the document imports it under, otherwise
   * the part of the name after the last `/`.
   */
  alias: string;
  /**
   * Its assets, in the order of its manifest; none while the set is not loaded.
   */
  assets: OfferedAsset[];
  /**
   * True when the document already imports it, so placing an asset adds no import.
   */
  imported: boolean;
  /**
   * True when the compiler has its drawings. A page gives them with [`crate::provide_set`]
   * when a document imports the set or a drawer opens; until then `assets` is empty
   * (decision record 42).
   */
  loaded: boolean;
  /**
   * Its name, as an import writes it, such as `lonely-chart/shapes`.
   */
  name: string;
  /**
   * The version the compiler holds, which a new import asks for.
   */
  version: string;
}
/**
 * An asset as a drawer offers it: what it shows, its license, and its drawing as paths.
 *
 * This interface was referenced by `Compiled`'s JSON-Schema
 * via the `definition` "OfferedAsset".
 */
export interface OfferedAsset {
  /**
   * The text a story that shows it must show, or `null`.
   */
  attribution: string | null;
  /**
   * For a badge, the name it shows and its color, or `null` for a drawing.
   */
  badge: OfferedBadge | null;
  drawing: OfferedDrawing;
  /**
   * Its identifier in the set; a document writes `<alias>.<id>`.
   */
  id: string;
  /**
   * Its SPDX license.
   */
  license: string;
  /**
   * For the mark of a product, its owner and the color a drawer draws it in, or `null`
   * for a drawing in the theme's color.
   */
  mark: OfferedMark | null;
  /**
   * The words a search finds it by.
   */
  tags: string[];
  /**
   * What it shows, in words.
   */
  title: string;
}
/**
 * The form of [`lcl::assets::Badge`] in the answers of the compiler, under a name of its own
 * for the reason [`OfferedDrawing`] gives.
 *
 * This interface was referenced by `Compiled`'s JSON-Schema
 * via the `definition` "OfferedBadge".
 */
export interface OfferedBadge {
  /**
   * The product's brand color, `#` and six uppercase hexadecimal digits, or absent for a
   * badge drawn in the theme's colors.
   */
  color: string | null;
  /**
   * The name the badge shows.
   */
  name: string;
}
/**
 * Its drawing, the same as a plan carries; a badge's holds only its frame.
 */
export interface OfferedDrawing {
  /**
   * Its paths, in the order of the file.
   */
  paths: OfferedPath[];
  /**
   * The width of its strokes in the file.
   */
  stroke_width: number;
  /**
   * The `viewBox` of its file: x, y, width, height.
   *
   * @minItems 4
   * @maxItems 4
   */
  view_box: [number, number, number, number];
}
/**
 * The form of [`lcl::assets::AssetPath`] in the answers of the compiler.
 *
 * This interface was referenced by `Compiled`'s JSON-Schema
 * via the `definition` "OfferedPath".
 */
export interface OfferedPath {
  /**
   * Path data of the absolute commands `M`, `L`, `C` and `Z` only.
   */
  d: string;
  /**
   * True when it is filled by the rule `evenodd`.
   */
  even_odd: boolean | null;
  /**
   * The color it is filled with, in a drawing that keeps its colors (decision record 46).
   */
  fill: string | null;
  /**
   * The opacity of its fill, when less than 1.
   */
  fill_opacity: number | null;
  /**
   * True when the path is filled with the color of the drawing.
   */
  filled: boolean;
  /**
   * The color it is stroked with, in a drawing that keeps its colors.
   */
  stroke: string | null;
  /**
   * The opacity of its stroke, when less than 1.
   */
  stroke_opacity: number | null;
  /**
   * The width of its stroke in the units of the `viewBox`, in a drawing that keeps its colors.
   */
  stroke_width: number | null;
  /**
   * True when the path is stroked with the color of the drawing.
   */
  stroked: boolean;
}
/**
 * The form of [`lcl::assets::Mark`] in the answers of the compiler, under a name of its own
 * for the reason [`OfferedDrawing`] gives.
 *
 * This interface was referenced by `Compiled`'s JSON-Schema
 * via the `definition` "OfferedMark".
 */
export interface OfferedMark {
  /**
   * The color the mark is drawn in: `#` and six uppercase hexadecimal digits.
   */
  color: string;
  /**
   * The address of the owner's rules for the mark, when it publishes them.
   */
  guidelines: string | null;
  /**
   * The company or foundation that owns the mark, when its set records it.
   */
  owner: string | null;
}
/**
 * The answer of [`Editing::describe`].
 *
 * This interface was referenced by `Compiled`'s JSON-Schema
 * via the `definition` "Described".
 */
export interface Described {
  /**
   * What the part may hold, or `null` when the path names no part.
   */
  description: Description | null;
}
/**
 * What a part of a document may hold: the answer of [`describe`].
 *
 * This interface was referenced by `Compiled`'s JSON-Schema
 * via the `definition` "Description".
 */
export interface Description {
  /**
   * Every key the part allows, in the order of the canonical form.
   */
  keys: KeyDescription[];
  /**
   * The name of the part, as a message says it: `entity`, `appearance`, `scene`, or the
   * name of an action, such as `move`.
   */
  part: string;
  /**
   * The path of the part, as it was asked for.
   */
  path: string;
  /**
   * The spelling of the document, in which every `value` and `example` is written, and in
   * which a transaction's [`Value::Written`](crate::transaction::Value::Written) is read.
   */
  spelling: "yaml" | "xml";
}
/**
 * One key a part allows.
 *
 * This interface was referenced by `Compiled`'s JSON-Schema
 * via the `definition` "KeyDescription".
 */
export interface KeyDescription {
  /**
   * Whether it is one of the few keys that matter first, shown before the others. Every
   * key of an action is, since an action has few.
   */
  basic: boolean;
  /**
   * The words a `choice` takes; empty for any other type.
   */
  choices: string[];
  /**
   * A value of its type in the document's spelling, for the help of a field: `[760, 490]`
   * in YAML and `760, 490` in XML for a point; `null` for a text, and for a part or a list
   * of parts, which has no value of one line.
   */
  example: string | null;
  /**
   * The items of a list of parts, of actions or of texts, in their order, each with its
   * path and its name, so a list can be shown one item a row; empty when the part does not
   * write the list, and `null` for any other key.
   */
  items: ItemDescription[] | null;
  /**
   * The type of its value, in one word: `text`, `identifier`, `reference`, `number`,
   * `length`, `angle`, `color`, `boolean`, `point`, `size`, `choice`, `list`, `object` and
   * the others of the schema.
   */
  kind: string;
  /**
   * The key, as it is written.
   */
  name: string;
  /**
   * Whether the part needs it.
   */
  required: boolean;
  /**
   * Its value as the document writes it, or `null` when the part does not have it. YAML
   * gives the text of the value on its line, such as `[760, 490]` or `"#1f6feb"`; XML gives
   * the text of its attribute with its references replaced, such as `760, 490`,
   * `application message` or `#1f6feb`, or the text of its element for a sentence. A
   * transaction's `written` value takes the same text back.
   */
  value: string | null;
}
/**
 * One item of a list of parts, as [`KeyDescription::items`] gives it.
 *
 * This interface was referenced by `Compiled`'s JSON-Schema
 * via the `definition` "ItemDescription".
 */
export interface ItemDescription {
  /**
   * The path whose description gives the item's fields: the path of the item, or for an
   * action the path with the action's name, `stories/main/scenes/one/actions/#2/move`.
   */
  fields: string;
  /**
   * What names it, in the document's spelling: its `id`, `entity`, `relation`, `name`,
   * `label` or `title`; for an action, its target or the value of its first field, such as
   * `message` or `1s`; for a text, the text. `null` when nothing names it, as for
   * `together`.
   */
  name: string | null;
  /**
   * The name of its part, such as `choice` or `appearance`, or of its action, such as
   * `move`.
   */
  part: string;
  /**
   * The path of the item, which `move` and `remove` take: `stories/main/scenes/one/choices/#1`.
   */
  path: string;
  /**
   * The item as the document writes it, from column 0: its lines in YAML, its element in
   * XML. A transaction's `add` takes it back as a `written` value, to copy the item.
   */
  value: string;
}
/**
 * The answer of [`format()`].
 *
 * This interface was referenced by `Compiled`'s JSON-Schema
 * via the `definition` "Formatted".
 */
export interface Formatted {
  /**
   * The errors of the parse that stop the formatter; empty when `text` is given.
   */
  diagnostics: Reported[];
  /**
   * The document in the canonical form, or `null` when the parser refuses it.
   */
  text: string | null;
}
/**
 * The answer of [`Editing::locate`]: where a path is written, or `null` fields when it
 * names nothing.
 *
 * This interface was referenced by `Compiled`'s JSON-Schema
 * via the `definition` "Located".
 */
export interface Located {
  /**
   * Where it ends.
   */
  end: Place4 | null;
  /**
   * Where the key or the item starts.
   */
  start: Place4 | null;
  /**
   * Its text as the value of a transaction writes it, which a copy pastes: the text
   * between `start` and `end` in a document of YAML, and the same part on one line of
   * YAML in a document of XML.
   */
  text: string | null;
}
/**
 * A place in the source.
 *
 * This interface was referenced by `Compiled`'s JSON-Schema
 * via the `definition` "Place".
 */
export interface Place4 {
  /**
   * The column, from 1, in characters.
   */
  column: number;
  /**
   * The offset in units of UTF-16, as a JavaScript string counts: `source.slice(index)`.
   */
  index: number;
  /**
   * The line, from 1.
   */
  line: number;
  /**
   * The offset in bytes of UTF-8, as the compiler counts.
   */
  offset: number;
}
/**
 * The answer of [`missing_sets`]: the sets a document imports whose drawings the compiler
 * does not have yet.
 *
 * This interface was referenced by `Compiled`'s JSON-Schema
 * via the `definition` "Missing".
 */
export interface Missing {
  /**
   * The names of the sets, in the order the document imports them.
   */
  sets: string[];
}
/**
 * The form of [`lcl::assets::Drawing`] in the answers of the compiler, under a name of its own
 * so that the TypeScript types of the plan and of the answers, exported together, do not
 * both declare `Drawing`. A test compares the two forms.
 *
 * This interface was referenced by `Compiled`'s JSON-Schema
 * via the `definition` "OfferedDrawing".
 */
export interface OfferedDrawing1 {
  /**
   * Its paths, in the order of the file.
   */
  paths: OfferedPath[];
  /**
   * The width of its strokes in the file.
   */
  stroke_width: number;
  /**
   * The `viewBox` of its file: x, y, width, height.
   *
   * @minItems 4
   * @maxItems 4
   */
  view_box: [number, number, number, number];
}
/**
 * The answer of [`Editing::path_at`].
 *
 * This interface was referenced by `Compiled`'s JSON-Schema
 * via the `definition` "PathAt".
 */
export interface PathAt {
  /**
   * The path of the innermost key or item that holds the place, or `null`.
   */
  path: string | null;
}
/**
 * The answer of [`provide_set`]: the name of the set given, or why it was refused.
 *
 * This interface was referenced by `Compiled`'s JSON-Schema
 * via the `definition` "Provided".
 */
export interface Provided {
  /**
   * The name of the set the compiler now has, such as `lonely-chart/icons`.
   */
  provided: string | null;
  /**
   * Why the bundle was refused, in words for a person.
   */
  refused: string | null;
}
/**
 * An ordered list of operations, applied whole or not at all.
 *
 * This interface was referenced by `Compiled`'s JSON-Schema
 * via the `definition` "Transaction".
 */
export interface Transaction1 {
  /**
   * The operations, in the order they apply. Each sees the document as the ones before it
   * left it.
   */
  operations: Operation[];
}
/**
 * A transaction as a studio sends it to [`Editing::apply`]. Every offset of a `splice` is
 * counted in units of UTF-16.
 *
 * This interface was referenced by `Compiled`'s JSON-Schema
 * via the `definition` "TransactionInput".
 */
export interface TransactionInput {
  /**
   * Accept a text that does not parse when every operation is a splice, as a code editor
   * needs while its author types (design 10, decision 6). Refused when absent.
   */
  acceptUnparsed?: boolean;
  /**
   * The operations, in the order they apply.
   */
  operations: Operation[];
}
