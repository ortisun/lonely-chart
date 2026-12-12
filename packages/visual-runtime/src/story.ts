import type { Scene, Story } from "@lonely-chart/contracts";

/**
 * The scenes from the first one to a scene, by the fewest steps along `next`: the path a
 * viewer who jumps to that scene is taken to have followed. Undefined when no path leads to
 * it.
 */
export function pathTo(story: Story, sceneId: string): string[] | undefined {
  const first = story.scenes[0];
  if (!first) return undefined;
  const byId = new Map(story.scenes.map((scene) => [scene.id, scene]));
  const previous = new Map<string, string | null>([[first.id, null]]);
  const queue = [first.id];
  while (queue.length > 0) {
    const id = queue.shift() as string;
    if (id === sceneId) {
      const path: string[] = [];
      for (let at: string | null = id; at !== null; at = previous.get(at) ?? null) {
        path.unshift(at);
      }
      return path;
    }
    for (const next of byId.get(id)?.next ?? []) {
      if (!previous.has(next)) {
        previous.set(next, id);
        queue.push(next);
      }
    }
  }
  return undefined;
}

/** The scene a story plays after one with a single way on, or undefined at a choice or the end. */
export function onlyNext(scene: Scene): string | undefined {
  return scene.choices.length === 0 && scene.next.length === 1 ? scene.next[0] : undefined;
}

/**
 * The name a viewer reads for a scene: its title, or else its identifier as words.
 *
 * @example
 * sceneTitle({ id: "what-tcp-ip-implements", title: "What TCP/IP implements" }); // "What TCP/IP implements"
 * sceneTitle({ id: "two-hosts", title: null }); // "Two hosts"
 */
export function sceneTitle(scene: Pick<Scene, "id" | "title">): string {
  if (scene.title) return scene.title;
  const words = scene.id.replaceAll("-", " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}
