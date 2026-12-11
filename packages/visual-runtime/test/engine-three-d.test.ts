import { describe, expect, test } from "vitest";

import {
  BLUE,
  DEGREES,
  FOREGROUND,
  type Mark,
  ORIGIN,
  OUT,
  PI,
  type PathMark,
  RIGHT,
  Square,
  TAU,
  type TextMark,
  Text,
  UP,
  VIEW_HEIGHT,
  VIEW_WIDTH,
  create,
  rate,
  record,
  resolvePaint,
  vec,
} from "../src/index.ts";
import { Dodecahedron, Icosahedron, Octahedron, Polyhedron, Tetrahedron } from "../src/mobject/polyhedra.ts";
import { Arrow3D, Cone, Cube, Cylinder, Dot3D, Line3D, MAX_SURFACE_FACES, Prism, Sphere, Surface, ThreeDVMobject, Torus } from "../src/mobject/three-d.ts";
import { CameraFrame, LIGHT_SOURCE, flatProjection } from "../src/timeline/camera.ts";
import {
  begin3dIllusionCameraRotation,
  beginAmbientCameraRotation,
  fixInOrientation,
  moveCamera,
  stop3dIllusionCameraRotation,
  stopAmbientCameraRotation,
  unfixInOrientation,
} from "../src/timeline/solid.ts";

/** The colors of a theme, enough to resolve the paints of these tests. */
const COLORS = { "category.blue": "#0072b2", "category.gray": "#8a8a8a", canvas: "#ffffff", "text.default": "#1a1a1a" };

const lightness = (paint: Parameters<typeof resolvePaint>[0]): number => {
  const hex = resolvePaint(paint, COLORS);
  return [1, 3, 5].reduce((sum, at) => sum + Number.parseInt(hex.slice(at, at + 2), 16), 0);
};

const paths = (marks: readonly Mark[]): PathMark[] => marks.filter((mark): mark is PathMark => mark.kind === "path");

/** The center of a path's data, in the frame. */
const centerOf = (d: string): [number, number] => {
  const values = (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
  const xs = values.filter((_, at) => at % 2 === 0);
  const ys = values.filter((_, at) => at % 2 === 1);
  return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
};

const camera = (orientation: Parameters<CameraFrame["setOrientation"]>[0] = {}): CameraFrame => new CameraFrame().setOrientation(orientation);

describe("the projection of a solid scene follows Manim's camera", () => {
  const unit = VIEW_WIDTH / vec.FRAME_WIDTH;

  test("with phi = 0 and theta = -90° a point keeps its x and y", () => {
    const projection = camera({ phi: 0, theta: -90 * DEGREES }).projection();
    const [x, y, z] = projection.project([2, 1, 0]);
    expect(x).toBeCloseTo(VIEW_WIDTH / 2 + 2 * unit, 6);
    expect(y).toBeCloseTo(VIEW_HEIGHT / 2 - unit, 6);
    expect(z).toBeCloseTo(0, 9);
  });

  test("with phi = 90° the z axis points up the screen and y goes away from the eye", () => {
    const projection = camera({ phi: 90 * DEGREES }).projection();
    const up = projection.project([0, 0, 1]);
    expect(up[0]).toBeCloseTo(VIEW_WIDTH / 2, 6);
    expect(up[1]).toBeLessThan(VIEW_HEIGHT / 2);
    expect(projection.project([0, 1, 0])[2]).toBeCloseTo(-1, 9);
  });

  test("theta turns the scene about the z axis, clockwise on the screen as it grows", () => {
    // A quarter turn more than the default: the x axis points down the screen.
    const projection = camera({ theta: 0 }).projection();
    const [x, y] = projection.project([1, 0, 0]);
    expect(x).toBeCloseTo(VIEW_WIDTH / 2, 6);
    expect(y).toBeCloseTo(VIEW_HEIGHT / 2 + unit, 6);
  });

  test("gamma rolls the picture counterclockwise", () => {
    const projection = camera({ gamma: 90 * DEGREES }).projection();
    const [x, y] = projection.project([1, 0, 0]);
    expect(x).toBeCloseTo(VIEW_WIDTH / 2, 6);
    expect(y).toBeCloseTo(VIEW_HEIGHT / 2 - unit, 6);
  });

  test("a nearer point looks larger by focalDistance / (focalDistance - z), and zoom scales", () => {
    const projection = camera({ focalDistance: 10 }).projection();
    const near = projection.project([1, 0, 5]);
    expect(near[0] - VIEW_WIDTH / 2).toBeCloseTo(unit * (10 / (10 - 5)), 6);
    expect(near[2]).toBeCloseTo(5, 9);
    const far = projection.project([1, 0, -10]);
    expect(far[0] - VIEW_WIDTH / 2).toBeCloseTo(unit * (10 / 20), 6);
    const zoomed = camera({ zoom: 2 }).projection();
    expect(zoomed.project([1, 0, 0])[0] - VIEW_WIDTH / 2).toBeCloseTo(2 * unit, 6);
    expect(zoomed.unit).toBeCloseTo(2 * unit, 6);
  });

  test("a camera that was never turned draws the plane as it is, whatever the z", () => {
    const flat = new CameraFrame();
    expect(flat.isSolid()).toBe(false);
    expect(flat.projection().project([1, 0, 5])).toEqual(flatProjection().project([1, 0, 5]));
    expect(camera().isSolid()).toBe(true);
  });

  test("the rotation is Manim's Rz(gamma) Rx(-phi) Rz(-theta - 90°)", () => {
    const frame = camera({ phi: 60 * DEGREES, theta: 20 * DEGREES, gamma: 10 * DEGREES });
    const expected = vec.multiply(vec.rotationMatrix(10 * DEGREES, OUT), vec.multiply(vec.rotationMatrix(-60 * DEGREES, RIGHT), vec.rotationMatrix(-20 * DEGREES - PI / 2, OUT)));
    frame.rotation().forEach((row, i) => row.forEach((value, j) => expect(value).toBeCloseTo(expected[i]?.[j] as number, 12)));
  });
});

describe("the light", () => {
  test("is a point of the scene: a face toward it is lighter than one away", () => {
    const projection = camera({ phi: 70 * DEGREES, theta: -45 * DEGREES }).projection();
    const toward = vec.normalize(LIGHT_SOURCE);
    const lit = projection.shade(BLUE, toward, ORIGIN);
    const plain = lightness(BLUE);
    expect(lightness(lit)).toBeGreaterThan(plain);
    // A face seen from the camera, on the right, that looks a little down and away from the
    // light on the left.
    const away = projection.shade(BLUE, vec.normalize([1, 0, -0.3]), ORIGIN);
    expect(lightness(away)).toBeLessThan(plain);
    // The two sides of a face are one: the side the eye sees is the one lit.
    expect(projection.shade(BLUE, vec.normalize([-1, 0, 0.3]), ORIGIN)).toEqual(away);
  });

  test("moves a face toward white by half the cube of its facing, and toward black by a quarter", () => {
    const projection = new CameraFrame().projection();
    const at: vec.Vec3 = [0, 0, 0];
    const toward = vec.normalize(vec.sub(LIGHT_SOURCE, at));
    expect(projection.shade("#000000", toward, at)).toBe("#808080");
    // A face that looks straight at the camera and across from the light, seen from the front.
    const facing = vec.dot(OUT, toward);
    const expected = Math.round(255 * 0.5 * facing ** 3);
    expect(Number.parseInt((projection.shade("#000000", OUT, at) as string).slice(1, 3), 16)).toBe(expected);
  });

  test("lights a cube's faces by their direction from any side, and a cube is the same lit when the camera turns", () => {
    const front = camera({ phi: 70 * DEGREES, theta: -60 * DEGREES }).projection();
    const back = camera({ phi: 70 * DEGREES, theta: 120 * DEGREES }).projection();
    const top = new ThreeDVMobject({ fillColor: BLUE, fillOpacity: 1 }).setPointsAsCorners([
      [-1, -1, 1],
      [1, -1, 1],
      [1, 1, 1],
      [-1, 1, 1],
      [-1, -1, 1],
    ]);
    const a = top.toMark(front, "top") as PathMark;
    const b = top.toMark(back, "top") as PathMark;
    expect(resolvePaint(a.fill, COLORS)).toBe(resolvePaint(b.fill, COLORS));
    expect(lightness(a.fill)).toBeGreaterThan(lightness(BLUE));
  });
});

describe("the order of a solid scene", () => {
  test("a translucent cube seen from an angle draws the faces toward the camera last", () => {
    const timeline = record((stage) => {
      stage.camera.setOrientation({ phi: 70 * DEGREES, theta: -60 * DEGREES });
      const cube = new Cube();
      cube.name = "cube";
      stage.add(cube);
    });
    const marks = paths(timeline.frameAt(0).marks);
    expect(marks).toHaveLength(6);
    // The camera is in front (negative y), above (positive z) and to the right (positive x).
    const order = marks.map((mark) => mark.key);
    const at = (side: number) => order.indexOf(`cube/${side}`);
    // Sides: 0 in, 1 out, 2 left, 3 right, 4 up, 5 down.
    for (const near of [1, 3, 5]) {
      for (const far of [0, 2, 4]) expect(at(near), `side ${near} over side ${far}`).toBeGreaterThan(at(far));
    }
  });

  test("an opaque closed solid leaves out the faces that look away, and a translucent one draws them", () => {
    const opaque = record((stage) => {
      stage.camera.setOrientation({ phi: 70 * DEGREES, theta: -60 * DEGREES });
      stage.add(new Cube({ fillOpacity: 1 }));
    });
    expect(paths(opaque.frameAt(0).marks)).toHaveLength(3);
    const sphere = record((stage) => {
      stage.camera.setOrientation({ phi: 60 * DEGREES });
      stage.add(new Sphere());
    });
    const drawn = paths(sphere.frameAt(0).marks).length;
    expect(drawn).toBeGreaterThan(24 * 12 * 0.35);
    expect(drawn).toBeLessThan(24 * 12 * 0.65);
  });

  test("the faces of every solid look outward", () => {
    const solids = [new Sphere(), new Torus(), new Cylinder(), new Cone({ showBase: true }), new Cube(), new Prism(), new Dodecahedron(), new Icosahedron(), new Octahedron(), new Tetrahedron()];
    for (const solid of solids) {
      const center = solid.getCenter();
      for (const face of solid.getFamily()) {
        if (!(face instanceof ThreeDVMobject) || face.points.length === 0) continue;
        const shape = face.getFaceCenter();
        let outward = vec.sub(shape, center);
        if (solid instanceof Torus) {
          // Out of the tube, not out of the whole ring.
          const ring = vec.scale(vec.normalize([shape[0], shape[1], 0]), 3);
          outward = vec.sub(shape, ring);
        }
        expect(vec.dot(face.getUnitNormal(), outward), solid.constructor.name).toBeGreaterThan(0);
      }
    }
  });
});

describe("the camera in motion", () => {
  test("moveCamera moves every angle together and the scene with it", () => {
    let frame!: CameraFrame;
    const timeline = record((stage) => {
      frame = stage.camera;
      stage.add(new Dot3D({ point: [1, 0, 0] }));
      stage.play(moveCamera(stage.camera, { phi: 60 * DEGREES, theta: 0, zoom: 2 }, { rateFunc: rate.linear, runTime: 2 }));
    });
    timeline.seek(1000);
    expect(frame.getValue("phi")).toBeCloseTo(30 * DEGREES, 9);
    expect(frame.getValue("theta")).toBeCloseTo(-45 * DEGREES, 9);
    expect(frame.getValue("zoom")).toBeCloseTo(1.5, 9);
    timeline.seek(2000);
    expect(frame.getOrientation()).toMatchObject({ theta: 0, zoom: 2 });
    expect(JSON.stringify(timeline.frameAt(700))).toBe(JSON.stringify(timeline.frameAt(700)));
  });

  test("moveCamera goes the long way as Manim, or the short way when asked, and moves the center", () => {
    let frame!: CameraFrame;
    const timeline = record((stage) => {
      frame = stage.camera;
      const square = new Square().shift([2, 1, 0]);
      stage.add(square);
      stage.play(moveCamera(stage.camera, { theta: 260 * DEGREES }, { rateFunc: rate.linear }));
      stage.play(moveCamera(stage.camera, { theta: -90 * DEGREES, frameCenter: square }, { rateFunc: rate.linear, shortestPath: true }));
    });
    timeline.seek(500);
    expect(frame.getValue("theta")).toBeCloseTo(85 * DEGREES, 9);
    timeline.seek(1500);
    // From 260° to -90° the short way is +10° across 270°: halfway is 265°.
    expect(frame.getValue("theta")).toBeCloseTo(265 * DEGREES, 9);
    expect(frame.getCenter()[0]).toBeCloseTo(1, 9);
    timeline.seek(2000);
    expect(frame.getValue("theta")).toBeCloseTo(270 * DEGREES, 9);
    expect(frame.getCenter()).toEqual([2, 1, 0]);
  });

  test("an ambient rotation gives the same frame after seeking, and stops where it is", () => {
    let frame!: CameraFrame;
    const timeline = record((stage) => {
      frame = stage.camera;
      stage.camera.setOrientation({ phi: 70 * DEGREES, theta: 0 });
      stage.add(new Cube({ fillOpacity: 1 }));
      beginAmbientCameraRotation(stage.camera, { rate: 0.5 });
      stage.wait(2);
      stage.play(create(new Square().shift(UP)));
      stopAmbientCameraRotation(stage.camera);
      stage.wait(1);
    });
    const times = [0, 400, 1999, 2000, 2500, 3000, 3500, 4000];
    const first = times.map((time) => JSON.stringify(timeline.frameAt(time)));
    for (const time of [...times].reverse()) expect(JSON.stringify(timeline.frameAt(time)), `at ${time} ms`).toBe(first[times.indexOf(time)]);
    timeline.seek(1000);
    expect(frame.getValue("theta")).toBeCloseTo(0.5, 9);
    timeline.seek(2500);
    expect(frame.getValue("theta")).toBeCloseTo(1.25, 9);
    timeline.seek(3000);
    expect(frame.getValue("theta")).toBeCloseTo(1.5, 9);
    timeline.seek(4000);
    expect(frame.getValue("theta")).toBeCloseTo(1.5, 9);
    expect(first[6]).toBe(first[7]);
  });

  test("an ambient rotation waits while moveCamera plays, and goes on from where it leaves the camera", () => {
    let frame!: CameraFrame;
    const timeline = record((stage) => {
      frame = stage.camera;
      beginAmbientCameraRotation(stage.camera, { rate: 1, about: "gamma" });
      stage.wait(1);
      stage.play(moveCamera(stage.camera, { gamma: 0 }));
      stage.wait(1);
    });
    timeline.seek(1000);
    expect(frame.getValue("gamma")).toBeCloseTo(1, 9);
    timeline.seek(2000);
    expect(frame.getValue("gamma")).toBeCloseTo(0, 9);
    timeline.seek(2500);
    expect(frame.getValue("gamma")).toBeCloseTo(0.5, 9);
  });

  test("the illusion of depth swings theta and phi about where they were, and stops", () => {
    let frame!: CameraFrame;
    const timeline = record((stage) => {
      frame = stage.camera;
      stage.camera.setOrientation({ phi: 60 * DEGREES, theta: 0 });
      begin3dIllusionCameraRotation(stage.camera, { rate: 1 });
      stage.wait(PI);
      stop3dIllusionCameraRotation(stage.camera);
      stage.wait(1);
    });
    timeline.seek((PI / 2) * 1000);
    expect(frame.getValue("theta")).toBeCloseTo(0.2, 6);
    expect(frame.getValue("phi")).toBeCloseTo(60 * DEGREES - 0.1, 6);
    timeline.seek(PI * 1000 + 500);
    expect(frame.getValue("theta")).toBeCloseTo(0, 6);
    expect(frame.getValue("phi")).toBeCloseTo(60 * DEGREES - 0.2, 6);
  });

  test("a title fixed in the frame does not move when the camera turns, and is drawn over the scene", () => {
    const timeline = record((stage) => {
      stage.camera.setOrientation({ phi: 70 * DEGREES });
      const sphere = new Sphere({ radius: 2 });
      sphere.name = "sphere";
      const title = new Text("A sphere").toEdge(UP).fixInFrame();
      title.name = "title";
      stage.add(title, sphere);
      stage.play(moveCamera(stage.camera, { theta: 90 * DEGREES, phi: 30 * DEGREES }));
    });
    const title = (time: number) => timeline.frameAt(time).marks.find((mark) => mark.key === "title") as TextMark;
    expect(title(0).matrix).toEqual(title(500).matrix);
    expect(title(0).matrix).toEqual(title(1000).matrix);
    expect(timeline.frameAt(500).marks.at(-1)?.key).toBe("title");
    const sphere = (time: number) => timeline.frameAt(time).marks.filter((mark) => mark.key.startsWith("sphere/")).map((mark) => (mark as PathMark).d);
    expect(sphere(0)).not.toEqual(sphere(1000));
  });

  test("a label fixed in orientation moves with the scene and always faces the camera", () => {
    let label!: Text;
    const timeline = record((stage) => {
      stage.camera.setOrientation({ phi: 70 * DEGREES, theta: -30 * DEGREES });
      label = new Text("z").moveTo([0, 0, 3]);
      label.name = "label";
      fixInOrientation(label, stage.camera);
      stage.add(label);
      stage.play(moveCamera(stage.camera, { theta: 120 * DEGREES }));
      expect(() => fixInOrientation(label, stage.camera)).toThrow("already");
    });
    for (const time of [0, 300, 700, 1000]) {
      const mark = timeline.frameAt(time).marks.find((item) => item.key === "label") as TextMark;
      // Upright and not sheared: the text is drawn as it was made, only scaled by distance.
      expect(mark.matrix[1]).toBeCloseTo(0, 4);
      expect(mark.matrix[2]).toBeCloseTo(0, 4);
      expect(mark.matrix[0]).toBeCloseTo(mark.matrix[3], 4);
      expect(label.getCenter()[2]).toBeCloseTo(3, 9);
    }
    unfixInOrientation(label);
    expect(() => unfixInOrientation(label)).toThrow("does not face");
  });
});

describe("the solids", () => {
  test("a surface has the faces its resolution gives, lit and with a thin stroke", () => {
    const surface = new Surface((u, v) => [u, v, u * v], { uRange: [-1, 1], vRange: [-2, 2], resolution: [4, 6] });
    expect(surface.getFaces()).toHaveLength(24);
    expect(new Surface((u, v) => [u, v, 0]).getFaces()).toHaveLength(32 * 32);
    const face = surface.getFaces()[0] as ThreeDVMobject;
    expect(face.shaded).toBe(true);
    expect(face.fillOpacity).toBe(1);
    expect(face.strokeWidth).toBe(0.5);
    // A checkerboard of two blues, unless a color is given.
    expect(surface.getFaces()[0]?.fillPaint).not.toEqual(surface.getFaces()[1]?.fillPaint);
    expect(surface.getFaces()[0]?.fillPaint).toEqual(surface.getFaces()[7]?.fillPaint);
    const plain = new Surface((u, v) => [u, v, 0], { resolution: 2, fillColor: FOREGROUND });
    expect(new Set(plain.getFaces().map((item) => item.fillPaint)).size).toBe(1);
    // A surface of z = f(x, y) looks up.
    expect(face.getUnitNormal()[2]).toBeGreaterThan(0);
  });

  test("setFillByValue colors the faces along an axis", () => {
    const surface = new Surface((u, v) => [u, v, u], { uRange: [0, 1], vRange: [0, 1], resolution: [4, 1] });
    surface.setFillByValue(["#000000", "#ffffff"]);
    const shades = surface.getFaces().map((face) => Number.parseInt((face.fillPaint as string).slice(1, 3), 16));
    expect(shades[0]).toBe(0);
    expect(shades[3]).toBe(255);
    expect(shades[1]).toBeGreaterThan(0);
    expect(shades[2]).toBeGreaterThan(shades[1] as number);
    surface.setFillByValue(
      [
        ["#000000", 0],
        ["#ffffff", 2],
      ],
      { axis: 0 },
    );
    // The first face is at x = 0.125: a sixteenth of the way.
    expect(Number.parseInt((surface.getFaces()[0]?.fillPaint as string).slice(1, 3), 16)).toBe(Math.round(255 / 16));
    surface.setFillByValue(["#000000", "#ffffff"], { axis: 2, coordinates: (point) => [point[0], point[1], point[2] * 10], range: [0, 10] });
    expect(Number.parseInt((surface.getFaces()[0]?.fillPaint as string).slice(1, 3), 16)).toBe(Math.round(255 * 0.125));
  });

  test("each solid has the size Manim gives it", () => {
    const sphere = new Sphere({ radius: 2, center: [1, 0, 0] });
    expect(sphere.getWidth()).toBeCloseTo(4, 1);
    expect(sphere.getDepth()).toBeCloseTo(4, 6);
    expect(sphere.getCenter()[0]).toBeCloseTo(1, 6);
    expect(sphere.getFaces()).toHaveLength(24 * 12);
    const dot = new Dot3D({ point: [0, 0, 1] });
    expect(dot.getDepth()).toBeCloseTo(0.16, 6);
    expect(dot.getFaces()).toHaveLength(64);
    expect((dot.getFaces()[0] as ThreeDVMobject).fillPaint).toBe(FOREGROUND);
    const cube = new Cube({ sideLength: 3 });
    expect([cube.getWidth(), cube.getHeight(), cube.getDepth()]).toEqual([3, 3, 3]);
    const prism = new Prism();
    expect([prism.getWidth(), prism.getHeight(), prism.getDepth()]).toEqual([3, 2, 1]);
    const torus = new Torus();
    expect(torus.getWidth()).toBeCloseTo(8, 1);
    expect(torus.getDepth()).toBeCloseTo(2, 6);
    expect(torus.getFaces()).toHaveLength(576);
    const cylinder = new Cylinder({ radius: 0.5, height: 3, direction: RIGHT });
    expect(cylinder.getWidth()).toBeCloseTo(3, 6);
    expect(cylinder.getHeight()).toBeCloseTo(1, 6);
    expect(cylinder.getDirection()[0]).toBeCloseTo(1, 9);
    cylinder.setDirection(UP);
    expect(cylinder.getHeight()).toBeCloseTo(3, 6);
    const cone = new Cone({ baseRadius: 1, height: 2, direction: UP, showBase: true });
    expect(cone.getEnd()).toEqual([0, 0, 0]);
    expect(cone.getStart()[1]).toBeCloseTo(-2, 9);
    expect(cone.getHeight()).toBeCloseTo(2, 6);
    cone.setDirection(RIGHT);
    expect(cone.getStart()[0]).toBeCloseTo(-2, 9);
  });

  test("a line of a solid scene is a stroke as wide as Manim's cylinder, and an arrow ends in a cone", () => {
    const line = new Line3D([0, 0, 0], [1, 1, 1]);
    expect(line.strokeWidth).toBeCloseTo(4, 9);
    expect(line.getLength()).toBeCloseTo(Math.sqrt(3), 9);
    const across = Line3D.perpendicularTo(new Line3D(ORIGIN, RIGHT), [0.5, 1, 0], 2);
    expect(vec.dot(across.getUnitVector(), RIGHT)).toBeCloseTo(0, 9);
    expect(across.getLength()).toBeCloseTo(2, 9);
    const along = Line3D.parallelTo(line, [0, 0, 5], 2);
    expect(Math.abs(vec.dot(along.getUnitVector(), line.getUnitVector()))).toBeCloseTo(1, 9);
    const arrow = new Arrow3D(ORIGIN, [0, 0, 2]);
    expect(arrow.getEnd()[2]).toBeCloseTo(2, 9);
    expect(arrow.points.at(-1)?.[2]).toBeCloseTo(1.7, 9);
    expect(arrow.tip.getDirection()[2]).toBeCloseTo(1, 9);
    // Seen end on, the tip is still drawn: a cone, not a flat triangle.
    const timeline = record((stage) => {
      const pointer = new Arrow3D(ORIGIN, [0, 0, 2]);
      pointer.name = "arrow";
      stage.add(pointer);
    });
    expect(paths(timeline.frameAt(0).marks).filter((mark) => mark.key.startsWith("arrow/")).length).toBeGreaterThan(4);
  });

  test("the regular polyhedra have equal edges and flat faces that look out", () => {
    const solids: Array<[Polyhedron, number, number]> = [
      [new Tetrahedron(2), 4, 6],
      [new Octahedron(2), 8, 12],
      [new Icosahedron(2), 20, 30],
      [new Dodecahedron(2), 12, 30],
    ];
    for (const [solid, faces, edges] of solids) {
      expect(solid.faces.submobjects).toHaveLength(faces);
      expect(solid.getEdges()).toHaveLength(edges);
      for (const [a, b] of solid.getEdges()) expect(vec.distance(solid.vertexCoords[a] as vec.Vec3, solid.vertexCoords[b] as vec.Vec3)).toBeCloseTo(2, 9);
    }
    // Faces listed in either order are turned to look out.
    const pyramid = new Polyhedron(
      [
        [1, 1, 0],
        [-1, 1, 0],
        [-1, -1, 0],
        [1, -1, 0],
        [0, 0, 1.5],
      ],
      [
        [0, 1, 2, 3],
        [0, 1, 4],
        [2, 1, 4],
        [2, 3, 4],
        [0, 3, 4],
      ],
    );
    expect((pyramid.faces.submobjects[0] as ThreeDVMobject).getUnitNormal()[2]).toBeCloseTo(-1, 9);
    for (const face of pyramid.faces.submobjects.slice(1)) expect((face as ThreeDVMobject).getUnitNormal()[2]).toBeGreaterThan(0);
  });
});

describe("the frame of a turning solid scene is quick to make", () => {
  test("a sphere and a torus turning, at their default resolutions", () => {
    const timeline = record((stage) => {
      stage.camera.setOrientation({ phi: 70 * DEGREES, theta: -45 * DEGREES });
      stage.add(new Sphere({ radius: 1.5 }).shift([-3, 0, 0]), new Torus({ majorRadius: 2, minorRadius: 0.6 }).shift([3, 0, 0]));
      beginAmbientCameraRotation(stage.camera, { rate: TAU / 10 });
      stage.wait(10);
    });
    const frames = 60;
    timeline.frameAt(0);
    const start = performance.now();
    for (let at = 0; at < frames; at += 1) timeline.frameAt((at * 10_000) / frames);
    const each = (performance.now() - start) / frames;
    console.log(`a frame of a turning sphere and torus: ${each.toFixed(2)} ms, ${timeline.frameAt(5000).marks.length} marks`);
    expect(each).toBeLessThan(16);
  });
});

describe("what a solid scene refuses", () => {
  test("every error names what is wrong", () => {
    expect(() => new CameraFrame().setOrientation({ zoom: 0 })).toThrow("`zoom`");
    expect(() => new CameraFrame().setOrientation({ phi: Number.NaN })).toThrow("finite");
    expect(() => new CameraFrame().setOrientation({ fov: 1 } as never)).toThrow("no `fov`");
    expect(() => moveCamera(new CameraFrame(), { focalDistance: -1 })).toThrow("more than 0");
    expect(() => moveCamera(new CameraFrame(), { frameCenter: [Number.POSITIVE_INFINITY, 0, 0] })).toThrow("frameCenter");
    expect(() => beginAmbientCameraRotation(new CameraFrame(), { about: "zoom" as never })).toThrow("not `zoom`");
    expect(() => beginAmbientCameraRotation(new CameraFrame(), { rate: Number.NaN })).toThrow("finite");
    expect(() => stopAmbientCameraRotation(new CameraFrame())).toThrow("no ambient rotation");
    const turning = beginAmbientCameraRotation(new CameraFrame(), { about: "phi" });
    expect(() => stopAmbientCameraRotation(turning, "theta")).toThrow("of theta");
    expect(() => stop3dIllusionCameraRotation(new CameraFrame())).toThrow("does not swing");
    const swinging = begin3dIllusionCameraRotation(new CameraFrame());
    expect(() => begin3dIllusionCameraRotation(swinging)).toThrow("swings already");
    expect(() => new Surface((u, v) => [u, v, 1 / u], { uRange: [0, 1] })).toThrow("u = 0");
    expect(() => new Surface((u, v) => [u, v, 0], { resolution: 0 })).toThrow("resolution");
    expect(() => new Surface((u, v) => [u, v, 0], { resolution: [1000, 1000] })).toThrow(String(MAX_SURFACE_FACES));
    expect(() => new Surface((u, v) => [u, v, 0], { uRange: [1, 1] })).toThrow("uRange");
    expect(() => new Surface((u, v) => [u, v, 0]).setFillByCheckerboard([])).toThrow("one paint");
    expect(() => new Surface((u, v) => [u, v, 0]).setFillByValue([])).toThrow("one color");
    expect(() => new Surface((u, v) => [u, v, 0]).setFillByValue([BLUE], { axis: 3 as never })).toThrow("axis");
    expect(() =>
      new Surface((u, v) => [u, v, 0]).setFillByValue([
        [BLUE, 1],
        [BLUE, 0],
      ]),
    ).toThrow("grow");
    expect(() => new Surface((u, v) => [u, v, 0]).setFillByValue([BLUE, FOREGROUND], { range: [1, 1] })).toThrow("range");
    expect(() => new Sphere({ radius: 0 })).toThrow("radius of a sphere");
    expect(() => new Cube({ sideLength: -1 })).toThrow("side of a cube");
    expect(() => new Prism({ dimensions: [1, 0, 1] })).toThrow("dimensions");
    expect(() => new Cone({ direction: [0, 0, 0] })).toThrow("direction of a cone");
    expect(() => new Cylinder({ height: 0 })).toThrow("height of a cylinder");
    expect(() => new Torus({ minorRadius: -1 })).toThrow("minorRadius");
    expect(() => new Line3D(ORIGIN, RIGHT, { thickness: 0 })).toThrow("thickness");
    expect(() => Line3D.perpendicularTo(new Line3D(ORIGIN, RIGHT), [2, 0, 0])).toThrow("on the line");
    expect(() => new Arrow3D(ORIGIN, ORIGIN)).toThrow("two different points");
    expect(() => new Polyhedron([ORIGIN, RIGHT, UP], [[0, 1, 2]])).toThrow("four corners");
    const corners: vec.Vec3[] = [ORIGIN, RIGHT, UP, OUT];
    expect(() => new Polyhedron(corners, [[0, 1]])).toThrow("fewer than three");
    expect(() => new Polyhedron(corners, [[0, 1, 7]])).toThrow("corner 7");
    expect(() => new Polyhedron(corners, [[0, 1, 1]])).toThrow("twice");
    expect(() => new Polyhedron([...corners, [1, 1, 1]], [[0, 1, 4, 2]])).toThrow("not flat");
    expect(() => new Tetrahedron(0)).toThrow("edgeLength");
  });
});
