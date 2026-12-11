// The camera of a timeline: the frame it shows, as an object that is moved, scaled and
// animated like any other, and the direction it looks from for a solid scene. It turns a
// point of the scene into a point of the frame the renderer draws. The conventions are the
// ones of Manim's ThreeDCamera, so that a scene written for Manim looks the same here: the
// scene is turned by `Rz(gamma) Rx(-phi) Rz(-theta - 90°)` about the center of the frame, a
// nearer point looks larger by `focalDistance / (focalDistance - z)`, and the light is a
// point of the scene that stays where it is when the camera turns.
import type { Projection } from "../marks.ts";
import { FRAME_HEIGHT, FRAME_WIDTH, type Matrix3, ORIGIN, OUT, RIGHT, type Vec3, apply, dot, multiply, neg, norm, normalize, rotationMatrix, scale, sub } from "../math/vec.ts";
import { Mobject, type Updater } from "../mobject/mobject.ts";
import { type Paint, mixPaint } from "../paint.ts";

/** The width of the frame a timeline draws into, in the units of the renderer. */
export const VIEW_WIDTH = 1920;
/** The height of the frame a timeline draws into, in the units of the renderer. */
export const VIEW_HEIGHT = 1080;

/**
 * The direction a camera looks from, for a solid scene. The camera sits on a sphere around
 * the center of its frame, at the angle `phi` down from the z axis and the angle `theta`
 * around it from the x axis, and looks at the center.
 */
export interface Orientation {
  /**
   * The angle down from the z axis, in radians. At 0 the camera looks straight down at the
   * plane; at a quarter turn it looks along the plane and the z axis points up the screen.
   */
  readonly phi?: number;
  /**
   * The angle around the z axis from the x axis, in radians: a quarter turn clockwise by
   * default, which leaves the x axis to the right and the y axis up. A greater angle turns
   * the scene clockwise on the screen, as the camera goes around it counterclockwise.
   */
  readonly theta?: number;
  /** The roll of the camera about the line it looks along, in radians: the picture turns counterclockwise. */
  readonly gamma?: number;
  /** How many times larger everything is drawn. */
  readonly zoom?: number;
  /**
   * The distance of the eye from the center of the frame, in scene units: 20 by default.
   * A point at the depth `z` toward the eye is drawn `focalDistance / (focalDistance - z)`
   * times larger, so a smaller distance is a wider lens.
   */
  readonly focalDistance?: number;
}

const DEFAULTS = { phi: 0, theta: -Math.PI / 2, gamma: 0, zoom: 1, focalDistance: 20 };

/** The names of the numbers of an orientation. */
const ORIENTATION_NAMES: ReadonlySet<string> = new Set(Object.keys(DEFAULTS));

/**
 * Check the numbers of an orientation before a camera takes them.
 *
 * @throws Error when a name is not one of an orientation, a number is not finite, or the zoom
 * or the focal distance is not more than 0.
 */
export function checkOrientation(orientation: Orientation): void {
  for (const [name, value] of Object.entries(orientation)) {
    if (value === undefined) continue;
    if (!ORIENTATION_NAMES.has(name)) throw new Error(`An orientation has no \`${name}\`: use phi, theta, gamma, zoom or focalDistance.`);
    if (typeof value !== "number" || !Number.isFinite(value)) throw new Error(`The \`${name}\` of an orientation must be a finite number, in radians for an angle.`);
    if ((name === "zoom" || name === "focalDistance") && value <= 0) throw new Error(`The \`${name}\` of an orientation must be more than 0.`);
  }
}

/** An angle of the camera that turns by itself, at a rate, since a time. */
export interface AmbientRotation {
  /** How fast the angle turns, in radians a second. */
  readonly rate: number;
  /** The time of the timeline, in seconds, the angle was last set at. */
  readonly at: number;
}

/**
 * Where the light of a solid scene is, as in Manim: the point `[-7, -9, 10]` of the scene,
 * to the left (x), toward the front (y, the side a camera at `theta = -90°` looks from) and
 * high above the plane (z). Seen with `phi = 70°` it is above the viewer's left shoulder.
 * It is a point of the scene and stays where it is when the camera turns, so a solid seen
 * from all around is lit on one side; a face is lit by the direction from its own place to
 * the light.
 */
export const LIGHT_SOURCE: Vec3 = [-7, -9, 10];

/**
 * The frame of the camera. Move it to pan, scale it to zoom, turn it to roll, and set its
 * orientation to look at a solid scene from an angle.
 *
 * @example
 * stage.play(stage.camera.animate.scale(0.5).moveTo(dot)); // zoom in on the dot
 */
export class CameraFrame extends Mobject {
  /**
   * True once the camera was given an orientation, even the default one: from then on the
   * scene is drawn with perspective and ordered by depth.
   */
  solid = false;
  /**
   * The angles that turn by themselves, set by `beginAmbientCameraRotation` in
   * `timeline/solid.ts`. Replaced, never changed in place.
   */
  ambientRotations: Readonly<Partial<Record<"theta" | "phi" | "gamma", AmbientRotation>>> = {};
  /** The updater of the illusion of depth set by `begin3dIllusionCameraRotation`, or null. */
  illusion: Updater<CameraFrame> | null = null;

  constructor() {
    super();
    this.points = [ORIGIN, [FRAME_WIDTH / 2, 0, 0], [0, FRAME_HEIGHT / 2, 0]];
    this.values = { ...DEFAULTS };
  }

  /** The width of what the camera shows, in scene units. */
  getFrameWidth(): number {
    return 2 * norm(sub(this.points[1] as Vec3, this.points[0] as Vec3));
  }

  /** The height of what the camera shows, in scene units. */
  getFrameHeight(): number {
    return 2 * norm(sub(this.points[2] as Vec3, this.points[0] as Vec3));
  }

  override getCenter(): Vec3 {
    return this.points[0] as Vec3;
  }

  override getBoundingBox(): { min: Vec3; max: Vec3 } {
    const center = this.getCenter();
    const w = this.getFrameWidth() / 2;
    const h = this.getFrameHeight() / 2;
    return { min: [center[0] - w, center[1] - h, center[2]], max: [center[0] + w, center[1] + h, center[2]] };
  }

  /**
   * Look at the scene from a direction. Only the angles given change. The camera is solid
   * from this call on, so `setOrientation({})` asks for perspective and for the order of
   * depth while the camera still looks straight down at the plane.
   *
   * @example
   * stage.camera.setOrientation({ phi: 70 * DEGREES, theta: -45 * DEGREES });
   *
   * @throws Error when a number is not finite, or the zoom or the focal distance is not more
   * than 0.
   */
  setOrientation(orientation: Orientation): this {
    checkOrientation(orientation);
    const values = { ...this.values };
    for (const [name, value] of Object.entries(orientation)) {
      if (typeof value === "number") values[name] = value;
    }
    this.values = values;
    this.solid = true;
    return this;
  }

  /**
   * The direction the camera looks from now, with every number.
   *
   * @example
   * stage.camera.getOrientation().theta; // -PI / 2 for a camera that was never turned
   */
  getOrientation(): Required<Orientation> {
    return {
      phi: this.getValue("phi"),
      theta: this.getValue("theta"),
      gamma: this.getValue("gamma"),
      zoom: this.getValue("zoom"),
      focalDistance: this.getValue("focalDistance"),
    };
  }

  /**
   * True when the camera looks at a solid scene: it was given an orientation, or one of its
   * angles is not the default. Depth then orders what is drawn, and a nearer point looks
   * larger. A camera that is not solid draws the plane as it is, whatever the z of a point.
   */
  isSolid(): boolean {
    return this.solid || this.getValue("phi") !== DEFAULTS.phi || this.getValue("theta") !== DEFAULTS.theta || this.getValue("gamma") !== DEFAULTS.gamma;
  }

  /** A camera on its way to or from an orientation is solid all the way, so nothing jumps when it starts. */
  protected override interpolateLook(from: Mobject, to: Mobject, _alpha: number): void {
    if (from instanceof CameraFrame && to instanceof CameraFrame) this.solid = from.solid || to.solid;
  }

  /** Move and scale the frame to show some objects, with a margin around them. */
  autoZoom(mobjects: readonly Mobject[], margin = 0.5): this {
    if (mobjects.length === 0) return this;
    const box = new Mobject().add(...mobjects).getBoundingBox();
    const width = box.max[0] - box.min[0] + 2 * margin;
    const height = box.max[1] - box.min[1] + 2 * margin;
    const factor = Math.max(width / this.getFrameWidth(), height / this.getFrameHeight());
    return this.scale(factor).moveTo([(box.min[0] + box.max[0]) / 2, (box.min[1] + box.max[1]) / 2, 0]);
  }

  /**
   * The matrix that turns the scene to how the camera looks at it: after it, x goes right
   * on the screen, y goes up and z comes toward the eye. It is Manim's
   * `Rz(gamma) Rx(-phi) Rz(-theta - 90°)`.
   *
   * @example
   * camera.setOrientation({ phi: 90 * DEGREES });
   * apply(camera.rotation(), OUT); // [0, 1, 0]: the z axis points up the screen
   */
  rotation(): Matrix3 {
    const turn = rotationMatrix(-this.getValue("theta") - Math.PI / 2, OUT);
    const tilt = rotationMatrix(-this.getValue("phi"), RIGHT);
    const roll = rotationMatrix(this.getValue("gamma"), OUT);
    return multiply(roll, multiply(tilt, turn));
  }

  /**
   * How this camera turns points of the scene into points of the frame, and how it lights a
   * face. The third number of a projected point is its depth toward the eye, in scene units
   * from the center of the frame.
   *
   * The light is {@link LIGHT_SOURCE}, and it follows Manim's `get_shaded_rgb`: with `d` the
   * dot product of the direction of the face and the direction from the face to the light,
   * the face moves toward white by `0.5 * d ** 3`, or toward black by half of that when `d`
   * is negative. Manim adds that amount to each channel; a paint here is a mix with
   * `#ffffff` or `#000000`, resolved by the theme, which moves each channel by that share of
   * the way to white or to black. The two agree for a black face lit and a white face in
   * shadow, and a mix is softer between: a channel at one half moves half as far.
   *
   * A face has two sides, and the one lit is the one the eye sees: a surface seen from
   * below is lit as its underside, where Manim lights the side its direction names. For a
   * closed solid, whose faces look outward, the two are the same.
   *
   * @example
   * const projection = stage.camera.projection();
   * projection.project([1, 0, 0]); // [1095, 540, 0] for the camera as it starts
   * projection.shade(BLUE, OUT, [0, 0, 1]); // BLUE mixed toward white: the light is above
   */
  projection(): Projection {
    const center = this.points[0] as Vec3;
    const right = sub(this.points[1] as Vec3, center);
    const up = sub(this.points[2] as Vec3, center);
    const halfWidth = norm(right);
    const halfHeight = norm(up);
    const ux = scale(right, 1 / halfWidth);
    const uy = scale(up, 1 / halfHeight);
    const solid = this.isSolid();
    const rotation = solid ? this.rotation() : null;
    const zoom = this.getValue("zoom");
    const focal = this.getValue("focalDistance");
    const kx = (VIEW_WIDTH / 2 / halfWidth) * zoom;
    const ky = (VIEW_HEIGHT / 2 / halfHeight) * zoom;
    return {
      unit: kx,
      project(point: Vec3): Vec3 {
        let v = sub(point, center);
        if (rotation) v = apply(rotation, v);
        let x = v[0] * ux[0] + v[1] * ux[1] + v[2] * ux[2];
        let y = v[0] * uy[0] + v[1] * uy[1] + v[2] * uy[2];
        const z = v[2];
        if (rotation) {
          // A point at the eye or behind it is kept just in front, so nothing divides by zero.
          const factor = focal / Math.max(focal - z, focal * 0.05);
          x *= factor;
          y *= factor;
        }
        return [VIEW_WIDTH / 2 + x * kx, VIEW_HEIGHT / 2 - y * ky, z];
      },
      shade(paint: Paint, given: Vec3, at: Vec3 = center): Paint {
        const normal = normalize(given, OUT);
        // The side of the face that is seen: the one whose direction goes toward the eye,
        // which is on the z axis of the camera at the focal distance.
        let seen = normal;
        if (rotation) {
          const place = apply(rotation, sub(at, center));
          const turned = apply(rotation, normal);
          if (turned[0] * -place[0] + turned[1] * -place[1] + turned[2] * (focal - place[2]) < 0) seen = neg(normal);
        } else if (normal[2] < 0) {
          seen = neg(normal);
        }
        const facing = dot(seen, normalize(sub(LIGHT_SOURCE, at)));
        const light = 0.5 * facing ** 3;
        return light >= 0 ? mixPaint(paint, "#ffffff", light) : mixPaint(paint, "#000000", -light / 2);
      },
    };
  }
}

/**
 * The projection of a camera that looks straight at the plane and was never moved: for what
 * is fixed in the frame. It lights nothing.
 *
 * @example
 * flatProjection().project([1, 1, 0]); // [1095, 405, 0]
 */
export function flatProjection(): Projection {
  const kx = VIEW_WIDTH / FRAME_WIDTH;
  const ky = VIEW_HEIGHT / FRAME_HEIGHT;
  return {
    unit: kx,
    project: (point: Vec3): Vec3 => [VIEW_WIDTH / 2 + point[0] * kx, VIEW_HEIGHT / 2 - point[1] * ky, point[2]],
    shade: (paint: Paint): Paint => paint,
  };
}
