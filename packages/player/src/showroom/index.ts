// The showroom: a specimen of every capability of the animation engine and every asset. The
// golden presentations come from `virtual:golden-stories`, compiled when the page is built.
// The assets enter by themselves, read from the folders of the repository; a specimen is
// added here by hand, and the test of the showroom refuses a name of the engine that no
// specimen shows.
import { camera } from "./specimens/camera.ts";
import { composition } from "./specimens/composition.ts";
import { creation } from "./specimens/creation.ts";
import { fields } from "./specimens/fields.ts";
import { files } from "./specimens/files.ts";
import { geometry } from "./specimens/geometry.ts";
import { graphs } from "./specimens/graphs.ts";
import { indication } from "./specimens/indication.ts";
import { layout } from "./specimens/layout.ts";
import { motion } from "./specimens/motion.ts";
import { numbers } from "./specimens/numbers.ts";
import { plots } from "./specimens/plots.ts";
import { solids } from "./specimens/solids.ts";
import { tex } from "./specimens/tex.ts";
import { text } from "./specimens/text.ts";
import { transform } from "./specimens/transform.ts";
import type { Specimen } from "./entry.ts";

export { AREAS, type Area } from "./areas.ts";
export type { AreaId, Specimen } from "./entry.ts";

/** Every specimen, area by area, in the order of `AREAS`. */
export const SPECIMENS: readonly Specimen[] = [
  ...geometry,
  ...text,
  ...creation,
  ...transform,
  ...motion,
  ...composition,
  ...numbers,
  ...plots,
  ...fields,
  ...tex,
  ...layout,
  ...solids,
  ...camera,
  ...graphs,
  ...indication,
  ...files,
];

/** An asset of an asset set, as a file the page shows. */
export interface ShowroomAsset {
  /** The name of the set, the name of its folder under `libraries/assets/`. */
  readonly set: string;
  /** The name of the file, without `.svg`. */
  readonly id: string;
  readonly url: string;
}

const assetFiles = import.meta.glob<string>("../../../../libraries/assets/*/*.svg", { query: "?url", import: "default", eager: true });

/** Every SVG file of the asset sets, set by set, in the order of their names. */
export const ASSETS: readonly ShowroomAsset[] = Object.entries(assetFiles)
  .map(([path, url]) => {
    const parts = path.split("/");
    return { set: parts.at(-2) as string, id: (parts.at(-1) as string).replace(/\.svg$/, ""), url };
  })
  .sort((a, b) => a.set.localeCompare(b.set) || a.id.localeCompare(b.id));
