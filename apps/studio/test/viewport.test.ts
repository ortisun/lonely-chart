// How the canvas looks at the scene: zoom under a point, pan, zoom to a box, within limits.
import { describe, expect, test } from "vitest";

import { centeredOn, FIT, inSight, panBy, viewedCamera, ZOOM_MAX, ZOOM_MIN, zoomAt, zoomLabel, zoomTo } from "../src/viewport.ts";

const camera = { x: 0, y: 0, width: 1920, height: 1080 };

describe("the view of the canvas", () => {
  test("shows the whole camera at 100%, and a part of it zoomed and moved", () => {
    expect(viewedCamera(camera, FIT)).toEqual(camera);
    expect(viewedCamera(camera, { zoom: 2, x: 100, y: 0 })).toEqual({ x: 580, y: 270, width: 960, height: 540 });
    expect(zoomLabel(FIT)).toBe("100%");
  });

  test("zooms under a point, which stays where it is on screen", () => {
    const view = zoomAt(FIT, camera, 2, [480, 270]);
    expect(view.zoom).toBe(2);
    const seen = viewedCamera(camera, view);
    // The point stands a quarter of the way across and down, before and after.
    expect([(480 - seen.x) / seen.width, (270 - seen.y) / seen.height]).toEqual([0.25, 0.25]);
  });

  test("keeps the zoom between a quarter and sixteen times", () => {
    expect(zoomAt(FIT, camera, 1000, [960, 540]).zoom).toBe(ZOOM_MAX);
    expect(zoomAt(FIT, camera, 0.001, [960, 540]).zoom).toBe(ZOOM_MIN);
  });

  test("pans by scene units, and zooms to a box with room around it", () => {
    expect(panBy({ zoom: 2, x: 0, y: 0 }, 40, -20)).toEqual({ zoom: 2, x: 40, y: -20 });
    // Transport, 400 by 100 at 760 and 490: 480 by 120 with its margins, so 4 times across.
    expect(zoomTo(camera, { x: 760, y: 490, width: 400, height: 100 })).toEqual({ zoom: 4, x: 0, y: 0 });
  });
});

describe("the minimap and find move the view", () => {
  const camera = { x: 0, y: 0, width: 1920, height: 1080 };

  test("a press on the minimap centers the view there, at the same zoom", () => {
    expect(centeredOn(camera, { zoom: 2, x: 0, y: 0 }, [1460, 540])).toEqual({ zoom: 2, x: 500, y: 0 });
    expect(viewedCamera(camera, centeredOn(camera, { zoom: 4, x: 0, y: 0 }, [240, 135]))).toEqual({ x: 0, y: 0, width: 480, height: 270 });
  });

  test("a thing found already in sight leaves the view as it is", () => {
    const view = { zoom: 2, x: 0, y: 0 };
    expect(inSight(camera, view, { x: 600, y: 400, width: 100, height: 100 })).toBe(view);
    expect(inSight(camera, FIT, { x: 0, y: 0, width: 1920, height: 1080 })).toBe(FIT);
  });

  test("a thing out of sight is centered at the same zoom, or zoomed out to when it is larger than the part shown", () => {
    expect(inSight(camera, { zoom: 4, x: 0, y: 0 }, { x: 100, y: 100, width: 200, height: 100 })).toEqual({ zoom: 4, x: -760, y: -390 });
    expect(inSight(camera, { zoom: 8, x: 0, y: 0 }, { x: 0, y: 0, width: 960, height: 100 })).toEqual(zoomTo(camera, { x: 0, y: 0, width: 960, height: 100 }));
  });
});
