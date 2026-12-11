// The timelines of the gallery, in the order the page lists them. Each one shows a part of
// the animation engine and is recorded and checked by the tests of the player.
import { camera } from "./camera.ts";
import { derivative } from "./derivative.ts";
import type { GalleryEntry } from "./entry.ts";
import { follow } from "./follow.ts";
import { formula } from "./formula.ts";
import { network } from "./network.ts";
import { pythagoras } from "./pythagoras.ts";
import { shapes } from "./shapes.ts";
import { solids } from "./solids.ts";

export type { GalleryEntry } from "./entry.ts";

/** Every timeline of the gallery. */
export const GALLERY: readonly GalleryEntry[] = [shapes, pythagoras, camera, follow, derivative, formula, solids, network];
