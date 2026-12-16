// The magnet of a connection: the box that pulls the end of a connector dragged near it, the
// side whose middle fixes it, the copy a drop on no box adds, and the line drawn on the way.
import { describe, expect, test } from "vitest";

import { copyAt, MAGNET_PIXELS, portToward, previewRoute, pullAt, pulling } from "../src/magnet.ts";
import { SIDE_SNAP_PIXELS } from "../src/route.ts";

const A = { key: "a", box: { x: 0, y: 0, width: 100, height: 60 } };
const B = { key: "b", box: { x: 300, y: 0, width: 100, height: 60 } };
// Over A, as a box later in the view is drawn over it.
const C = { key: "c", box: { x: 50, y: 20, width: 100, height: 60 } };

describe("the box that pulls an end", () => {
  test("a box holding the point pulls it, the topmost first", () => {
    expect(pulling([A, B], [10, 10], MAGNET_PIXELS)?.key).toBe("a");
    expect(pulling([A, C], [60, 30], MAGNET_PIXELS)?.key).toBe("c");
  });

  test("a box pulls an end outside its outline within the reach, as Excalidraw binds an arrow", () => {
    expect(pulling([A, B], [112, 30], MAGNET_PIXELS)?.key).toBe("a");
    expect(pulling([A, B], [280, 30], MAGNET_PIXELS)?.key).toBe("b");
    expect(pulling([A, B], [200, 30], MAGNET_PIXELS)).toBeNull();
  });

  test("of two boxes near, the nearer outline pulls", () => {
    const D = { key: "d", box: { x: 130, y: 0, width: 100, height: 60 } };
    expect(pulling([A, D], [112, 30], MAGNET_PIXELS)?.key).toBe("a");
    expect(pulling([A, D], [124, 30], MAGNET_PIXELS)?.key).toBe("d");
  });

  test("a corner is measured from the corner, not along one axis", () => {
    expect(pulling([A], [116, 76], MAGNET_PIXELS)?.key).toBe("a");
    expect(pulling([A], [120, 80], MAGNET_PIXELS)).toBeNull();
  });
});

describe("the side that fixes an end", () => {
  test("near the middle of a side, the end is fixed to it", () => {
    expect(pullAt([A, B], [104, 32], MAGNET_PIXELS, SIDE_SNAP_PIXELS)).toMatchObject({ key: "a", side: "right" });
    expect(pullAt([A, B], [350, -10], MAGNET_PIXELS, SIDE_SNAP_PIXELS)).toMatchObject({ key: "b", side: "top" });
  });

  test("further in, the end is free and its route chooses the side", () => {
    expect(pullAt([A, B], [20, 10], MAGNET_PIXELS, SIDE_SNAP_PIXELS)).toMatchObject({ key: "a", side: null });
  });

  test("no box near, nothing pulls", () => {
    expect(pullAt([A, B], [200, 300], MAGNET_PIXELS, SIDE_SNAP_PIXELS)).toBeNull();
  });
});

describe("the copy a drop on no box adds", () => {
  test("it has the size of the box it comes from, its middle at the drop, its corner on the grid", () => {
    expect(copyAt({ x: 100, y: 100, width: 200, height: 100 }, [700, 513])).toEqual({ x: 600, y: 460, width: 200, height: 100 });
  });

  test("nearly level with its box, or straight below it, it stands level, off the grid or not", () => {
    const from = { x: 110, y: 100, width: 200, height: 100 };
    expect(copyAt(from, [215, 513], 12)).toMatchObject({ x: 110, y: 460 });
    expect(copyAt(from, [700, 158], 12)).toMatchObject({ x: 600, y: 100 });
    expect(copyAt(from, [240, 513], 12)).toMatchObject({ x: 140, y: 460 });
  });

  test("the side of the box it stands on names it", () => {
    expect(portToward(A.box, { x: 0, y: 300, width: 100, height: 60 })).toBe("s");
    expect(portToward(A.box, { x: -400, y: 10, width: 100, height: 60 })).toBe("w");
    expect(portToward(A.box, B.box)).toBe("e");
    expect(portToward(A.box, { x: 0, y: -300, width: 100, height: 60 })).toBe("n");
  });
});

describe("the line drawn while the connector is dragged", () => {
  test("it is the elbow the canvas draws once the connector is made", () => {
    expect(previewRoute(A.box, B.box, null, [])).toEqual([
      [100, 30],
      [294, 30],
    ]);
  });

  test("a fixed side is entered by its middle", () => {
    const route = previewRoute(A.box, B.box, "top", []);
    const last = route.at(-1);
    expect(last?.[0]).toBe(350);
    expect(last?.[1]).toBeLessThan(0);
  });
});
