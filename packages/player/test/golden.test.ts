// @vitest-environment jsdom
// Every golden presentation plays from its first scene to its last and back on the player's
// own clock, with the same frame at every checkpoint on every run: the first criterion that
// closes any milestone (the roadmap, "What closes any milestone").
import { afterEach, beforeEach, describe, expect, inject, test } from "vitest";

import type { Plan, Scene, Story } from "@lonely-chart/contracts";
import { themeFromTokens } from "@lonely-chart/renderer-svg";
import { type Frame, PlanIndex, frameAt, onlyNext } from "@lonely-chart/visual-runtime";

import tokens from "../../../libraries/themes/light/tokens.json" with { type: "json" };
import { Player } from "../src/player.ts";

/** The golden presentations of `examples/golden/`, by the name the plans are built under. */
const GOLDEN = ["osi-model"];

/** The time between two animation frames at 60 frames a second, in milliseconds. */
const FRAME_MS = 1000 / 60;

const theme = themeFromTokens(tokens);

/** A place where the story can be restored exactly: a declared checkpoint or a scene's end. */
interface Checkpoint {
  readonly scene: string;
  readonly path: readonly string[];
  readonly timeMs: number;
  readonly id: string;
}

/** The path the story plays by itself from its first scene, taking the first way at a choice. */
function storyPath(story: Story): Scene[] {
  const byId = new Map(story.scenes.map((scene) => [scene.id, scene]));
  const path: Scene[] = [];
  for (let scene = story.scenes[0]; scene && !path.includes(scene); ) {
    path.push(scene);
    const next = onlyNext(scene) ?? scene.choices[0]?.scene;
    scene = next === undefined ? undefined : byId.get(next);
  }
  return path;
}

function checkpointsOf(path: readonly Scene[]): Checkpoint[] {
  const found: Checkpoint[] = [];
  path.forEach((scene, at) => {
    const ids = path.slice(0, at + 1).map((item) => item.id);
    const times = [...scene.checkpoints.map((checkpoint) => ({ id: checkpoint.id, atMs: checkpoint.atMs }))];
    times.push({ id: scene.id, atMs: scene.durationMs });
    for (const { id, atMs } of times.sort((a, b) => a.atMs - b.atMs)) {
      found.push({ scene: scene.id, path: ids, timeMs: atMs, id });
    }
  });
  return found;
}

/** A frame as text, with every number rounded to a thousandth so the snapshot reads well. */
function serialize(frame: Frame): string {
  return JSON.stringify(frame, (_key, value: unknown) => (typeof value === "number" ? Math.round(value * 1000) / 1000 : value), 1);
}

// The clock of the test: animation frames run only when the test gives a time.
let frames: FrameRequestCallback[] = [];
let now = 0;
function tick(ms: number): void {
  now += ms;
  const waiting = frames;
  frames = [];
  for (const callback of waiting) callback(now);
}

let roots: HTMLElement[] = [];
let players: Player[] = [];

beforeEach(() => {
  frames = [];
  now = 0;
  globalThis.requestAnimationFrame = (callback) => frames.push(callback);
  globalThis.cancelAnimationFrame = () => {
    frames = [];
  };
  globalThis.ResizeObserver = class {
    observe(): void {}
    disconnect(): void {}
    unobserve(): void {}
  };
  // A stage of 1280 by 720 pixels, so labels are drawn as on a screen.
  HTMLElement.prototype.getBoundingClientRect = () => ({ x: 0, y: 0, width: 1280, height: 720, top: 0, left: 0, right: 1280, bottom: 720, toJSON: () => ({}) });
});

afterEach(() => {
  for (const player of players) player.dispose();
  for (const root of roots) root.remove();
  players = [];
  roots = [];
});

function open(plan: Plan): { player: Player; canvas: SVGSVGElement } {
  const root = document.createElement("div");
  document.body.append(root);
  const player = new Player(root, plan, theme, { reducedMotion: false });
  roots.push(root);
  players.push(player);
  return { player, canvas: root.querySelector(".lc-stage svg") as SVGSVGElement };
}

/** The nodes drawn, without the ring of the keyboard. */
const drawing = (canvas: SVGSVGElement) => canvas.querySelector(":scope > g")?.outerHTML ?? "";

describe.each(GOLDEN)("the golden presentation %s", (name) => {
  const json = inject("plans")[name];
  if (!json) throw new Error(`no plan ${name}`);
  const plan = JSON.parse(json) as Plan;
  const index = new PlanIndex(plan);
  const story = plan.stories[0] as Story;
  const path = storyPath(story);
  const checkpoints = checkpointsOf(path);

  test("gives the same frame at every checkpoint on every run", async () => {
    const frames = checkpoints.map((checkpoint) => ({
      checkpoint: `${checkpoint.scene} at ${checkpoint.timeMs} ms (${checkpoint.id})`,
      frame: JSON.parse(serialize(frameAt(index, { story: story.id, path: checkpoint.path, timeMs: checkpoint.timeMs }))) as unknown,
    }));
    await expect(`${JSON.stringify(frames, null, 1)}\n`).toMatchFileSnapshot(`./golden/${name}.checkpoints.json`);
  });

  test("plays to its last scene and back on the player's clock, drawing at each checkpoint what a jump draws", () => {
    const { player, canvas } = open(plan);
    const reference = open(plan);
    /** What a player that jumps straight to a position draws there. */
    const direct = (scenePath: readonly string[], timeMs: number) => {
      reference.player.jump(scenePath.at(-1) as string);
      reference.player.seek(timeMs);
      return drawing(reference.canvas);
    };
    /** Run the clock in frames of 60 a second, landing exactly on `timeMs` of the current scene. */
    const runTo = (target: number, backward: boolean) => {
      for (;;) {
        const left = backward ? player.current.timeMs - target : target - player.current.timeMs;
        if (left <= FRAME_MS) {
          tick(left);
          return;
        }
        tick(FRAME_MS);
      }
    };

    // Forward: the clock starts with a first frame that moves no time.
    player.play();
    tick(0);
    let compared = 0;
    for (const checkpoint of checkpoints) {
      expect(player.current.path).toEqual(checkpoint.path);
      runTo(checkpoint.timeMs, false);
      // Landing on a scene's end goes on to the next scene at its start, except at the end.
      const atEnd = checkpoint === checkpoints.at(-1);
      const { path: nowPath, timeMs } = player.current;
      expect(drawing(canvas)).toBe(direct(nowPath, timeMs));
      if (atEnd) expect(player.current).toMatchObject({ path: checkpoint.path, timeMs: checkpoint.timeMs, playing: false });
      compared += 1;
    }
    expect(player.current.path).toEqual(path.map((scene) => scene.id));
    // The stage is large enough that labels are drawn, so they are compared too.
    expect(drawing(canvas)).toContain("</text>");

    // Backward: past the start of a scene the clock goes on from the end of the scene before.
    player.setReverse(true);
    player.play();
    tick(0);
    for (const checkpoint of [...checkpoints].reverse().slice(1)) {
      if (player.current.path.length > checkpoint.path.length) {
        // Back across the start of a scene: the end of the scene before is the checkpoint.
        runTo(0, true);
        expect(player.current).toMatchObject({ path: checkpoint.path, timeMs: checkpoint.timeMs });
      } else {
        runTo(checkpoint.timeMs, true);
      }
      expect(drawing(canvas)).toBe(direct(player.current.path, player.current.timeMs));
      compared += 1;
    }
    runTo(0, true);
    expect(player.current).toMatchObject({ path: [path[0]?.id], timeMs: 0, playing: false });
    expect(drawing(canvas)).toBe(direct(player.current.path, 0));
    expect(compared).toBe(2 * checkpoints.length - 1);
  });
});
