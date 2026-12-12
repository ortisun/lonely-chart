// The canvas region: the scene drawn by the runtime and the renderer in a `div` React never
// renders into (design 10, decision 2). It shows the end of the first scene of the first story,
// outlines what is selected and tells which node was clicked; it moves nothing until the
// canvas tools of build step 7.
import type { Plan } from "@lonely-chart/contracts";
import { type Renderer, createRenderer, themeFromTokens } from "@lonely-chart/renderer-svg";
import { type Frame, PlanIndex, frameAt } from "@lonely-chart/visual-runtime";
import { type MouseEvent, useEffect, useRef } from "react";

/** What the canvas draws: a plan, the story and scene of it, and the tokens of the theme. */
export interface CanvasProps {
  readonly plan: Plan;
  readonly story: string;
  readonly scene: string;
  readonly tokens: unknown;
  readonly label: string;
  /** The keys of the nodes to outline as selected. */
  readonly selected?: readonly string[];
  /** Told the key of the node clicked, or null for the empty canvas, with the view on screen. */
  readonly onPick?: (key: string | null, view: string | null) => void;
}

/** The scene, drawn at the end of its steps, filling its region. */
export function Canvas({ plan, story, scene, tokens, label, selected = NONE, onPick }: CanvasProps) {
  const stage = useRef<HTMLDivElement>(null);
  const drawing = useRef<{ renderer: Renderer; draw: () => void; frame: Frame } | null>(null);
  const shown = useRef(selected);
  shown.current = selected;
  useEffect(() => {
    const host = stage.current;
    if (!host) return undefined;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", label);
    host.replaceChildren(svg);
    const renderer = createRenderer(svg, themeFromTokens(tokens));
    const index = new PlanIndex(plan);
    const durationMs = plan.stories.find((each) => each.id === story)?.scenes.find((each) => each.id === scene)?.durationMs ?? 0;
    const frame = frameAt(index, { story, path: [scene], timeMs: durationMs });
    const draw = () => {
      renderer.setViewport(host.clientWidth || 960, host.clientHeight || 540);
      renderer.render(frame);
    };
    drawing.current = { renderer, draw, frame };
    renderer.setSelection(shown.current);
    draw();
    const resized = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(draw);
    resized?.observe(host);
    return () => {
      resized?.disconnect();
      drawing.current = null;
      host.replaceChildren();
    };
  }, [plan, story, scene, tokens, label]);
  useEffect(() => {
    if (!drawing.current) return;
    drawing.current.renderer.setSelection(selected);
    drawing.current.draw();
  }, [selected]);
  const pick = (event: MouseEvent<HTMLDivElement>) => {
    if (!onPick) return;
    const node = (event.target as Element).closest("[data-key]");
    onPick(node?.getAttribute("data-key") ?? null, drawing.current?.frame.view ?? null);
  };
  // The canvas is reached by keyboard as a region; what it selects by pointer, the code
  // selects by cursor, so a click here has its equal at the keyboard.
  return <div ref={stage} className="studio-stage" onClick={pick} />;
}

const NONE: readonly string[] = [];
