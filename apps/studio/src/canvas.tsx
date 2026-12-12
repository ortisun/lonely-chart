// The canvas region: the scene drawn by the runtime and the renderer in a `div` React never
// renders into (design 10, decision 2). It shows the end of the first scene of the first story,
// read only, until the canvas tools of build step 7.
import type { Plan } from "@lonely-chart/contracts";
import { createRenderer, themeFromTokens } from "@lonely-chart/renderer-svg";
import { PlanIndex, frameAt } from "@lonely-chart/visual-runtime";
import { useEffect, useRef } from "react";

/** What the canvas draws: a plan, the story and scene of it, and the tokens of the theme. */
export interface CanvasProps {
  readonly plan: Plan;
  readonly story: string;
  readonly scene: string;
  readonly tokens: unknown;
  readonly label: string;
}

/** The scene, drawn at the end of its steps, filling its region. */
export function Canvas({ plan, story, scene, tokens, label }: CanvasProps) {
  const stage = useRef<HTMLDivElement>(null);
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
    const draw = () => {
      renderer.setViewport(host.clientWidth || 960, host.clientHeight || 540);
      renderer.render(frameAt(index, { story, path: [scene], timeMs: durationMs }));
    };
    draw();
    const resized = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(draw);
    resized?.observe(host);
    return () => {
      resized?.disconnect();
      host.replaceChildren();
    };
  }, [plan, story, scene, tokens, label]);
  return <div ref={stage} className="studio-stage" />;
}
