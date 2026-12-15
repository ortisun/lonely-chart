/// <reference types="vite/client" />
// The page imports its styles and the files of the repository through Vite: the client types
// give `import.meta.glob` and the modules of styles and of addresses.

declare module "virtual:golden-stories" {
  import type { Plan } from "@lonely-chart/contracts";
  import type { Finding } from "./showroom/stories.ts";
  /**
   * A story compiled when the page was built, with what the didactic pass found in it, the
   * pictures of its captures, and in `images` the `data:` address of each picture its hooks
   * show, by path.
   */
  type Compiled = {
    readonly id: string;
    readonly title: string;
    readonly plan: Plan;
    readonly findings: readonly Finding[];
    readonly pictures: Readonly<Record<string, string>>;
    readonly images: Readonly<Record<string, string>>;
  };
  /** Every golden presentation of `examples/golden/`, compiled when the page was built. */
  export const STORIES: ReadonlyArray<Compiled>;
  /** The fixtures of `tests/fixtures/valid/` that the showroom shows laid out, compiled with the stories. */
  export const LAYOUTS: ReadonlyArray<Compiled>;
  /** The references of the diagram gallery, `libraries/diagrams/`, compiled with the stories. */
  export const DIAGRAMS: ReadonlyArray<Compiled>;
  /** The documents whose claims cite evidence, `REPOSITORY_DOCUMENTS`, compiled with the stories. */
  export const REPOSITORIES: ReadonlyArray<Compiled>;
  /** The canvases drawn with assets of an imported set, `ASSET_FIXTURES`, compiled with the stories. */
  export const PLACED: ReadonlyArray<Compiled>;
  /** The canvases whose places are expressions of signals, `BINDING_FIXTURES`, compiled with the stories. */
  export const BOUND: ReadonlyArray<Compiled>;
  /** The drawings whose hooks open views and pictures beside them and dive into them, `HOOK_FIXTURES`, compiled with the stories. */
  export const HOOKED: ReadonlyArray<Compiled>;
}

declare module "virtual:studio-controls" {
  import type { RenderedSpecimen } from "@lonely-chart/design-system/specimens";
  /** Every control of the design system, with the markup of each state, rendered when the page was built. */
  export const CONTROLS: ReadonlyArray<RenderedSpecimen>;
  /** Every state of the shell of the studio around a golden presentation, with its plan. */
  export const SHELL: { readonly plans: ReadonlyArray<import("@lonely-chart/contracts").Plan>; readonly states: ReadonlyArray<import("@lonely-chart/studio/specimens").RenderedShellState> };
  /** Every state of the home page of the studio, with the plan of each template and the scene its picture shows. */
  export const HOME: {
    readonly templates: ReadonlyArray<{ readonly id: string; readonly picture: string; readonly plan: import("@lonely-chart/contracts").Plan }>;
    readonly states: ReadonlyArray<import("@lonely-chart/studio/specimens").RenderedHomeState>;
  };
  /** The editor of a presentation in its two states, compiled when the page was built (design 28). */
  export const PRESENTATION_EDIT: {
    readonly compiling: import("./showroom/presentation-edit.ts").EditorState;
    readonly failing: import("./showroom/presentation-edit.ts").EditorState;
  };
}
