// The section Edits of the showroom: a golden presentation before and after the patch of a
// drag, which must move the one box it names and leave every other part of the plan as it was.
import { describe, expect, inject, test } from "vitest";

import type { Plan } from "@lonely-chart/contracts";
import { PlanIndex, frameAt } from "@lonely-chart/visual-runtime";

import { DRAG_DISTANCE, dragOfFirstBox } from "../src/showroom/edits.ts";

describe("the drag of the showroom", () => {
  for (const name of ["osi-model", "kubernetes-internals"]) {
    test(`moves one box of ${name} and nothing else`, () => {
      const plan = JSON.parse(inject("plans")[name] as string) as Plan;
      const drag = dragOfFirstBox(plan);
      if (!drag) throw new Error(`no drag in ${name}`);
      expect(drag.operation).toMatch(/^set views\/[^/]+\/appearances\/[^/]+\/at \[-?\d+(\.\d+)?, -?\d+(\.\d+)?\]$/);
      expect(drag.patch).toHaveLength(1);
      expect(drag.after.model).toBe(plan.model);
      expect(drag.after.stories).toBe(plan.stories);
      const position = { story: drag.story, path: [drag.scene], timeMs: Number.MAX_SAFE_INTEGER };
      const before = frameAt(new PlanIndex(plan), position).nodes;
      const after = frameAt(new PlanIndex(drag.after), position).nodes;
      const moved = after.filter((node) => {
        const was = before.find((other) => other.key === node.key);
        return was && (was.x !== node.x || was.y !== node.y);
      });
      expect(moved.map((node) => node.key)).toEqual([drag.key]);
      const was = before.find((node) => node.key === drag.key);
      expect((moved[0]?.x ?? 0) - (was?.x ?? 0)).toBeCloseTo(DRAG_DISTANCE, 6);
    });
  }
});
