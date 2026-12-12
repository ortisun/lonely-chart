// The components the golden presentations use, as the showroom lists them: each component of
// a library or of a document, its states, and how a thing of it reads in each one. A new
// library enters by itself when a golden presentation imports it.
import type { Plan } from "@lonely-chart/contracts";
import { stateLabel } from "@lonely-chart/visual-runtime";

/** One state of a component, with the label a thing of it shows. */
export interface ShownState {
  readonly name: string;
  readonly text: string;
  /** What the player draws for the example thing in this state, as "web-1: Pending". */
  readonly label: string;
}

/** One component, with the golden presentation that uses it and its states. */
export interface ShownComponent {
  readonly id: string;
  readonly title: string;
  /** The identifier of the first golden presentation that uses it. */
  readonly story: string;
  /** The name its first thing writes as the text of its appearance, or null when none does. */
  readonly example: string | null;
  readonly states: readonly ShownState[];
}

/**
 * The components of the golden presentations, each once, in the order of the presentations
 * and then of their plans. The example thing is the first entity of the component whose
 * appearance writes a text.
 *
 * @example
 * shownComponents([{ id: "kubernetes-internals", plan }])[0];
 * // { id: "kubernetes.pod", title: "Pod", story: "kubernetes-internals", example: "web-1",
 * //   states: [{ name: "pending", text: "Pending", label: "web-1: Pending" }, ...] }
 */
export function shownComponents(stories: readonly { readonly id: string; readonly plan: unknown }[]): ShownComponent[] {
  const shown = new Map<string, ShownComponent>();
  for (const story of stories) {
    const plan = story.plan as Plan;
    for (const component of plan.model.components) {
      if (shown.has(component.id)) continue;
      const entities = new Set(plan.model.entities.filter((entity) => entity.component === component.id).map((entity) => entity.id));
      const appearances = plan.views.flatMap((view) => view.appearances);
      const named = appearances.find((appearance) => appearance.entity && entities.has(appearance.entity) && typeof appearance.properties["text"] === "string");
      const example = named ? (named.properties["text"] as string) : null;
      shown.set(component.id, {
        id: component.id,
        title: component.title ?? component.id,
        story: story.id,
        example,
        states: component.states.map((state) => {
          const text = state.text ?? state.name;
          return { name: state.name, text, label: stateLabel(example, text) };
        }),
      });
    }
  }
  return [...shown.values()];
}
