// The canvas region: the scene drawn by the runtime and the renderer in a `div` React never
// renders into (design 10, decision 2). It shows the end of the first scene of the first story,
// outlines what is selected, and is the select and move tool of design 2, decision 3: a click
// selects, Shift adds or removes, a drag moves what is selected and becomes one transaction at
// the drop, Tab goes from object to object, the arrows nudge, and Escape lets go (design 10,
// decision 12). With one box selected, its eight handles resize it, Shift keeping its
// proportions from a corner.
import type { Plan } from "@lonely-chart/contracts";
import { type Handle, HANDLES, type Renderer, createRenderer, themeFromTokens } from "@lonely-chart/renderer-svg";
import { type Frame, PlanIndex, frameAt, objectsAt } from "@lonely-chart/visual-runtime";
import { useEffect, useRef } from "react";

/** How far, in pixels on screen, a press must travel before it is a drag and not a click. */
export const DRAG_THRESHOLD_PIXELS = 3;

/** How far an arrow nudges what is selected, in scene units, and with Shift. */
export const NUDGE = 1;
export const NUDGE_FAR = 10;

/** A move under way: the plan to draw while it goes on, and the edit at its end. */
export interface MoveSession {
  /** The plan with what is moved moved by `dx`, `dy` scene units, to draw before the drop. */
  preview(dx: number, dy: number): Plan;
  /** The one edit of the move. */
  commit(dx: number, dy: number): void;
}

/** A resize under way, from one handle: the plan to draw while it goes on, and the edit at its end. */
export interface ResizeSession {
  /** The plan with the box resized by a drag of `dx`, `dy` scene units, keeping its proportions with `keepRatio`. */
  preview(dx: number, dy: number, keepRatio: boolean): Plan;
  /** The one edit of the resize. */
  commit(dx: number, dy: number, keepRatio: boolean): void;
}

/** What the canvas draws: a plan, the story and scene of it, and the tokens of the theme. */
export interface CanvasProps {
  readonly plan: Plan;
  readonly story: string;
  readonly scene: string;
  readonly tokens: unknown;
  readonly label: string;
  /** The keys of the nodes to outline as selected. */
  readonly selected?: readonly string[];
  /**
   * Told the key of the node picked, or null for nothing, with the view on screen; `additive`
   * when Shift adds the node to the selection or takes it out.
   */
  readonly onPick?: (key: string | null, view: string | null, additive: boolean) => void;
  /** Asked to move these nodes; null when one of them cannot move, which the studio says. */
  readonly onMoveStart?: (keys: readonly string[], view: string | null) => MoveSession | null;
  /** The key of the box whose handles are drawn, or null for none. */
  readonly handles?: string | null;
  /** Asked to resize the box `key` from `handle`; null when it cannot be resized, which the studio says. */
  readonly onResizeStart?: (key: string, handle: Handle, view: string | null) => ResizeSession | null;
}

interface Press {
  readonly pointer: number;
  /** The handle pressed, for a resize, or null for a press on a node or the empty canvas. */
  readonly handle: Handle | null;
  resizing: ResizeSession | null;
  readonly key: string | null;
  readonly shift: boolean;
  readonly x: number;
  readonly y: number;
  /** Scene units for one pixel on screen. */
  readonly scale: number;
  readonly keys: readonly string[];
  moving: MoveSession | null;
  dragged: boolean;
}

/** The scene, drawn at the end of its steps, filling its region. */
export function Canvas({ plan, story, scene, tokens, label, selected = NONE, onPick, onMoveStart, handles = null, onResizeStart }: CanvasProps) {
  const stage = useRef<HTMLDivElement>(null);
  const drawing = useRef<{ renderer: Renderer; svg: SVGSVGElement } | null>(null);
  const shown = useRef<{ frame: Frame; index: PlanIndex; position: { story: string; path: string[]; timeMs: number } } | null>(null);
  // The latest props, for the listeners that live as long as the element.
  const latest = useRef({ selected, onPick, onMoveStart, plan, handles, onResizeStart });
  latest.current = { selected, onPick, onMoveStart, plan, handles, onResizeStart };

  const size = () => {
    const host = stage.current;
    return { width: host?.clientWidth || 960, height: host?.clientHeight || 540 };
  };
  const paint = (frame: Frame) => {
    if (!drawing.current) return;
    const { width, height } = size();
    drawing.current.renderer.setViewport(width, height);
    drawing.current.renderer.render(frame);
  };

  // The renderer, kept while the plan changes, so an edit redraws without a new element.
  useEffect(() => {
    const host = stage.current;
    if (!host) return undefined;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("role", "img");
    host.replaceChildren(svg);
    drawing.current = { renderer: createRenderer(svg, themeFromTokens(tokens)), svg };
    const resized = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => shown.current && paint(shown.current.frame));
    resized?.observe(host);
    return () => {
      resized?.disconnect();
      drawing.current = null;
      host.replaceChildren();
    };
  }, [tokens]);

  useEffect(() => {
    drawing.current?.svg.setAttribute("aria-label", label);
  }, [label, tokens]);

  useEffect(() => {
    if (!drawing.current) return;
    const index = new PlanIndex(plan);
    const durationMs = plan.stories.find((each) => each.id === story)?.scenes.find((each) => each.id === scene)?.durationMs ?? 0;
    const position = { story, path: [scene], timeMs: durationMs };
    const frame = frameAt(index, position);
    shown.current = { frame, index, position };
    drawing.current.renderer.setSelection(latest.current.selected);
    drawing.current.renderer.setHandles(latest.current.handles);
    paint(frame);
  }, [plan, story, scene, tokens]);

  useEffect(() => {
    if (!drawing.current || !shown.current) return;
    drawing.current.renderer.setSelection(selected);
    drawing.current.renderer.setHandles(handles);
    paint(shown.current.frame);
  }, [selected, handles]);

  // The pointer: a press on a node selects it, a drag moves what is selected.
  useEffect(() => {
    const host = stage.current;
    if (!host) return undefined;
    let press: Press | null = null;
    let frameRequest = 0;
    const view = () => shown.current?.frame.view ?? null;
    const scaleOf = () => {
      const camera = shown.current?.frame.camera;
      const { width, height } = size();
      if (!camera) return 1;
      // The scene fits its element and keeps its proportions, as `xMidYMid meet` draws it.
      return Math.max(camera.width / width, camera.height / height);
    };
    const down = (event: PointerEvent) => {
      if (event.button !== 0) return;
      const pressed = (event.target as Element).closest("[data-handle]")?.getAttribute("data-handle");
      const handle = HANDLES.find((each) => each === pressed) ?? null;
      if (handle && latest.current.handles) {
        const key = latest.current.handles;
        press = { pointer: event.pointerId, handle, resizing: null, key, shift: event.shiftKey, x: event.clientX, y: event.clientY, scale: scaleOf(), keys: [key], moving: null, dragged: false };
        host.setPointerCapture?.(event.pointerId);
        return;
      }
      const key = (event.target as Element).closest("[data-key]")?.getAttribute("data-key") ?? null;
      const { selected: now, onPick: pick } = latest.current;
      let keys = now;
      if (key !== null && !now.includes(key)) {
        pick?.(key, view(), event.shiftKey);
        keys = event.shiftKey ? [...now, key] : [key];
      }
      press = { pointer: event.pointerId, handle: null, resizing: null, key, shift: event.shiftKey, x: event.clientX, y: event.clientY, scale: scaleOf(), keys, moving: null, dragged: false };
      host.setPointerCapture?.(event.pointerId);
    };
    const move = (event: PointerEvent) => {
      if (!press || event.pointerId !== press.pointer || press.key === null) return;
      const pixels = Math.hypot(event.clientX - press.x, event.clientY - press.y);
      if (!press.dragged) {
        if (pixels < DRAG_THRESHOLD_PIXELS) return;
        press.dragged = true;
        if (press.handle) press.resizing = latest.current.onResizeStart?.(press.key, press.handle, view()) ?? null;
        else press.moving = latest.current.onMoveStart?.(press.keys, view()) ?? null;
      }
      const { moving, resizing } = press;
      if ((!moving && !resizing) || !shown.current) return;
      const dx = (event.clientX - press.x) * press.scale;
      const dy = (event.clientY - press.y) * press.scale;
      const keep = event.shiftKey;
      const position = shown.current.position;
      cancelAnimationFrame(frameRequest);
      frameRequest = requestAnimationFrame(() => {
        const next = resizing ? resizing.preview(dx, dy, keep) : moving?.preview(dx, dy);
        if (next) paint(frameAt(new PlanIndex(next), position));
      });
    };
    const up = (event: PointerEvent) => {
      if (!press || event.pointerId !== press.pointer) return;
      const done = press;
      press = null;
      cancelAnimationFrame(frameRequest);
      if (done.dragged) {
        const dx = (event.clientX - done.x) * done.scale;
        const dy = (event.clientY - done.y) * done.scale;
        if (done.resizing) done.resizing.commit(dx, dy, event.shiftKey);
        else if (done.moving) done.moving.commit(dx, dy);
        else if (shown.current) paint(shown.current.frame);
        return;
      }
      // A click on a handle changes nothing.
      if (done.handle) return;
      const { selected: now, onPick: pick } = latest.current;
      // A click without a drag: the empty canvas lets go; a node already selected is taken out
      // with Shift, or becomes the only one without it.
      if (done.key === null) {
        if (!done.shift) pick?.(null, view(), false);
      } else if (done.keys === now && now.includes(done.key)) {
        pick?.(done.key, view(), done.shift);
      }
    };
    const cancel = () => {
      press = null;
      cancelAnimationFrame(frameRequest);
      if (shown.current) paint(shown.current.frame);
    };
    host.addEventListener("pointerdown", down);
    host.addEventListener("pointermove", move);
    host.addEventListener("pointerup", up);
    host.addEventListener("pointercancel", cancel);
    return () => {
      host.removeEventListener("pointerdown", down);
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerup", up);
      host.removeEventListener("pointercancel", cancel);
    };
  }, []);

  // The keys of the canvas region: Tab from object to object, the arrows to nudge, Escape to let
  // go, and a second Escape to let Tab leave the canvas (design 10, decision 12).
  useEffect(() => {
    const region = stage.current?.closest<HTMLElement>("main, [data-canvas-region]");
    if (!region) return undefined;
    let leaving = false;
    const view = () => shown.current?.frame.view ?? null;
    const keydown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented || !shown.current) return;
      // Only the canvas itself: a button of a banner in the region keeps its own keys.
      if (event.target !== region && !stage.current?.contains(event.target as Node)) return;
      const { selected: now, onPick: pick, onMoveStart: start } = latest.current;
      if (event.key === "Tab") {
        if (leaving) return;
        const objects = objectsAt(shown.current.index, shown.current.position).map((object) => object.key);
        if (objects.length === 0) return;
        const last = now.at(-1);
        const at = last === undefined ? -1 : objects.indexOf(last);
        const next = at < 0 ? (event.shiftKey ? objects.length - 1 : 0) : (at + (event.shiftKey ? objects.length - 1 : 1)) % objects.length;
        event.preventDefault();
        pick?.(objects[next] ?? null, view(), false);
        return;
      }
      if (event.key === "Escape") {
        if (now.length > 0) {
          event.preventDefault();
          pick?.(null, view(), false);
        } else leaving = true;
        return;
      }
      const step = event.shiftKey ? NUDGE_FAR : NUDGE;
      const nudge = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[event.key];
      if (nudge && now.length > 0) {
        event.preventDefault();
        start?.(now, view())?.commit(nudge[0] ?? 0, nudge[1] ?? 0);
      }
    };
    const focusin = () => {
      leaving = false;
    };
    region.addEventListener("keydown", keydown);
    region.addEventListener("focusin", focusin);
    return () => {
      region.removeEventListener("keydown", keydown);
      region.removeEventListener("focusin", focusin);
    };
  }, []);

  return <div ref={stage} className="studio-stage" />;
}

const NONE: readonly string[] = [];
