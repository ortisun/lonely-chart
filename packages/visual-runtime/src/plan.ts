import type {
  Appearance,
  Asset,
  Component,
  Entity,
  Plan,
  PropertyValue,
  Relation,
  Scene,
  Story,
  View,
} from "@lonely-chart/contracts";

/** The version of the form of a plan that this runtime reads (decision record 10). */
export const PLAN_VERSION = 0;

/** The size of a view that names none, in scene units. */
export const DEFAULT_VIEW_SIZE: readonly [number, number] = [1920, 1080];

/** A point in scene units, `[x, y]`, with y growing downward. */
export type Point = readonly [number, number];

/** A rectangle in scene units: its corner, then its width and height. */
export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/**
 * A plan with its parts found by identifier. Building it reads the plan once; every frame
 * then looks parts up in constant time.
 */
export class PlanIndex {
  readonly plan: Plan;
  private readonly views = new Map<string, View>();
  private readonly appearances = new Map<string, Map<string, Appearance>>();
  private readonly entities = new Map<string, Entity>();
  private readonly relations = new Map<string, Relation>();
  private readonly components = new Map<string, Component>();
  private readonly assets = new Map<string, Asset>();
  private readonly stories = new Map<string, Story>();

  /** The addresses of the images the page carries, by path; see {@link PlanIndex.imageAddress}. */
  private readonly images: ReadonlyMap<string, string>;

  /**
   * @param options.images The `data:` address of each image the page carries, by its path,
   *   which the player made from bytes it checked: never an address a plan wrote
   *   (design 30, decision 18).
   */
  constructor(plan: Plan, options: { readonly images?: ReadonlyMap<string, string> } = {}) {
    if (plan.plan !== PLAN_VERSION) {
      throw new PlanVersionError(plan.plan);
    }
    this.plan = plan;
    this.images = options.images ?? new Map();
    for (const view of plan.views) {
      this.views.set(view.id, view);
      this.appearances.set(view.id, new Map(view.appearances.map((a) => [a.name, a])));
    }
    for (const entity of plan.model.entities) this.entities.set(entity.id, entity);
    for (const relation of plan.model.relations) this.relations.set(relation.id, relation);
    for (const component of plan.model.components) this.components.set(component.id, component);
    for (const asset of plan.assets ?? []) this.assets.set(asset.id, asset);
    for (const story of plan.stories) this.stories.set(story.id, story);
  }


  /** The address of the image at `path` that the page carries, or undefined without it. */
  imageAddress(path: string): string | undefined {
    return this.images.get(path);
  }

  view(id: string | null | undefined): View | undefined {
    return id == null ? undefined : this.views.get(id);
  }

  appearance(view: string, name: string): Appearance | undefined {
    return this.appearances.get(view)?.get(name);
  }

  entity(id: string): Entity | undefined {
    return this.entities.get(id);
  }

  relation(id: string): Relation | undefined {
    return this.relations.get(id);
  }

  component(id: string | null | undefined): Component | undefined {
    return id == null ? undefined : this.components.get(id);
  }

  /** The drawing of an asset an appearance places, by the name it writes (decision record 35). */
  asset(id: string | null | undefined): Asset | undefined {
    return id == null ? undefined : this.assets.get(id);
  }

  story(id: string): Story {
    const story = this.stories.get(id);
    if (!story) {
      throw new Error(`The plan has no story \`${id}\`.`);
    }
    return story;
  }

  scene(story: Story, id: string): Scene {
    const scene = story.scenes.find((candidate) => candidate.id === id);
    if (!scene) {
      throw new Error(`The story \`${story.id}\` has no scene \`${id}\`.`);
    }
    return scene;
  }

  /** The size of a view, in scene units. */
  size(view: string | null | undefined): Point {
    const found = this.view(view);
    // A Mermaid view grows when its diagram needs more room (design 23).
    return point(found?.properties["size"]) ?? (found?.size ? [found.size[0], found.size[1]] : DEFAULT_VIEW_SIZE);
  }

  /** The keys of the appearances a view shows, in the order they are drawn. */
  keysOf(view: string | null | undefined): string[] {
    const found = this.view(view);
    return found ? found.appearances.map((appearance) => keyOf(found.id, appearance)) : [];
  }

  /**
   * The key of what a reference names. A reference is a name in the current view, a view and
   * a name joined by `/`, or an entity or a relation that the current view does not show.
   */
  resolve(reference: string, currentView: string | null): string {
    const slash = reference.indexOf("/");
    if (slash > 0) {
      const view = reference.slice(0, slash);
      const appearance = this.appearance(view, reference.slice(slash + 1));
      return appearance ? keyOf(view, appearance) : reference;
    }
    if (currentView) {
      const appearance = this.appearance(currentView, reference);
      if (appearance) return keyOf(currentView, appearance);
    }
    if (this.entities.has(reference) || this.relations.has(reference)) {
      return reference;
    }
    for (const view of this.plan.views) {
      const appearance = this.appearance(view.id, reference);
      if (appearance) return keyOf(view.id, appearance);
    }
    return reference;
  }

  /**
   * The keys of the members of a group of a view, in the order written, or none when the key
   * is not a group of that view (design 6).
   */
  members(view: string | null | undefined, key: string): string[] {
    const found = this.view(view);
    const group = found?.appearances.find((appearance) => keyOf(found.id, appearance) === key);
    if (!found || !group?.members) return [];
    return group.members.map((member) => this.resolve(member, found.id));
  }

  /** The text an entity shows in a state of its component. */
  stateText(entity: string, state: string): string {
    const component = this.component(this.entity(entity)?.component);
    const found = component?.states.find((candidate) => candidate.name === state);
    return found?.text ?? state;
  }

  /** The state an entity starts in, when it has a component. */
  initialState(entity: string): string | undefined {
    return this.component(this.entity(entity)?.component)?.initial ?? undefined;
  }
}

/** The error of a plan whose form this runtime does not read. */
export class PlanVersionError extends Error {
  readonly version: number;

  constructor(version: number) {
    super(
      `This plan has the form ${version}, and this player reads the form ${PLAN_VERSION}. Build the document again with the same version of lonely-chart as the player.`,
    );
    this.version = version;
  }
}

/**
 * The key that identifies what an appearance shows across views: its entity, otherwise its
 * relation, otherwise the view and its own name. Identity belongs to the model, so the same
 * entity has the same key in every view, which is what a morph matches.
 */
export function keyOf(view: string, appearance: Appearance): string {
  return appearance.entity ?? appearance.relation ?? `${view}/${appearance.name}`;
}

/**
 * Where an appearance stands: the `at` it writes, otherwise the place automatic layout gave
 * it in the plan (design 8).
 *
 * @example
 * appearanceAt({ properties: { at: [100, 200] } }); // [100, 200]
 * appearanceAt({ properties: {}, placed: { at: [600, 260], size: [200, 80] } }); // [600, 260]
 */
export function appearanceAt(appearance: Pick<Appearance, "properties" | "placed">): Point | undefined {
  return point(appearance.properties["at"]) ?? (appearance.placed ? [appearance.placed.at[0], appearance.placed.at[1]] : undefined);
}

/** The size of an appearance: the `size` it writes, otherwise the one automatic layout gave it. */
export function appearanceSize(appearance: Pick<Appearance, "properties" | "placed">): Point | undefined {
  return point(appearance.properties["size"]) ?? (appearance.placed ? [appearance.placed.size[0], appearance.placed.size[1]] : undefined);
}

/** A point `[x, y]` written as numbers, or nothing. An expression is not evaluated yet. */
export function point(value: PropertyValue | undefined): Point | undefined {
  if (
    Array.isArray(value) &&
    value.length === 2 &&
    typeof value[0] === "number" &&
    typeof value[1] === "number"
  ) {
    return [value[0], value[1]];
  }
  return undefined;
}

/** A property value read as a text, or `undefined` when it is not one. */
export function text(value: PropertyValue | undefined): string | undefined {
  return typeof value === "string" ? value : undefined;
}

/** A property value read as a number, or `undefined` when it is not one. */
export function number(value: PropertyValue | undefined): number | undefined {
  return typeof value === "number" ? value : undefined;
}
