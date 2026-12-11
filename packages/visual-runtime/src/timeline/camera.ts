// The camera of a timeline: the frame it shows, as an object that is moved, scaled and
// animated like any other, and the direction it looks from for a solid scene. It turns a
// point of the scene into a point of the frame the renderer draws.
import type { Projection } from "../marks.ts";
import { FRAME_HEIGHT, FRAME_WIDTH, type Matrix3, ORIGIN, OUT, RIGHT, type Vec3, apply, multiply, norm, normalize, rotationMatrix, scale, sub } from "../math/vec.ts";
import { Mobject } from "../mobject/mobject.ts";
import { type Paint, mixPaint } from "../paint.ts";

/** The width of the frame a timeline draws into, in the units of the renderer. */
export const VIEW_WIDTH = 1920;
/** The height of the frame a timeline draws into, in the units of the renderer. */
export const VIEW_HEIGHT = 1080;

/** The direction a camera looks from, for a solid scene. */
export interface Orientation {
  /** The angle down from the z axis, in radians: 0 looks straight at the plane. */
  readonly phi?: number;
  /** The angle around the z axis, in radians: a quarter turn clockwise by default. */
  readonly theta?: number;
  /** The roll of the camera about its own axis, in radians. */
  readonly gamma?: number;
  /** How much nearer things look than they are. */
  readonly zoom?: number;
  /** The distance of the eye from the screen, in scene units: smaller is a wider lens. */
  readonly focalDistance?: number;
}

const DEFAULTS = { phi: 0, theta: -Math.PI / 2, gamma: 0, zoom: 1, focalDistance: 20 };

/** The direction the light of a solid scene comes from, as the camera sees it. */
const LIGHT: Vec3 = normalize([-0.5, 0.7, 1]);

/**
 * The frame of the camera. Move it to pan, scale it to zoom, turn it to roll, and set its
 * orientation to look at a solid scene from an angle.
 *
 * @example
 * stage.play(stage.camera.animate.scale(0.5).moveTo(dot)); // zoom in on the dot
 */
export class CameraFrame extends Mobject {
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
   * Look at the scene from a direction. Only the angles given change.
   *
   * @example
   * stage.camera.setOrientation({ phi: 70 * DEGREES, theta: -45 * DEGREES });
   */
  setOrientation(orientation: Orientation): this {
    const values = { ...this.values };
    for (const [name, value] of Object.entries(orientation)) {
      if (typeof value === "number") values[name] = value;
    }
    this.values = values;
    return this;
  }

  /** True when the camera looks at the scene from an angle, so depth orders what is drawn. */
  isSolid(): boolean {
    return this.getValue("phi") !== DEFAULTS.phi || this.getValue("theta") !== DEFAULTS.theta || this.getValue("gamma") !== DEFAULTS.gamma;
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

  /** The matrix that turns the scene to how the camera looks at it. */
  rotation(): Matrix3 {
    const turn = rotationMatrix(-this.getValue("theta") - Math.PI / 2, OUT);
    const tilt = rotationMatrix(-this.getValue("phi"), RIGHT);
    const roll = rotationMatrix(this.getValue("gamma"), OUT);
    return multiply(roll, multiply(tilt, turn));
  }

  /** How this camera turns points of the scene into points of the frame. */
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
        const z = rotation ? v[2] : v[2];
        if (rotation) {
          // A point at the eye or behind it is kept just in front, so nothing divides by zero.
          const factor = focal / Math.max(focal - z, focal * 0.05);
          x *= factor;
          y *= factor;
        }
        return [VIEW_WIDTH / 2 + x * kx, VIEW_HEIGHT / 2 - y * ky, z];
      },
      shade(paint: Paint, normal: Vec3): Paint {
        let n = rotation ? apply(rotation, normal) : normal;
        if (n[2] < 0) n = scale(n, -1);
        const facing = n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2];
        // Lighter where the face looks at the light, darker where it looks away.
        const amount = 0.35 * facing ** 3;
        return amount >= 0 ? mixPaint(paint, "#ffffff", Math.min(amount, 0.5)) : mixPaint(paint, "#000000", Math.min(-amount, 0.5));
      },
    };
  }
}

/** The projection of a camera that looks straight at the plane: for what is fixed in the frame. */
export function flatProjection(): Projection {
  const kx = VIEW_WIDTH / FRAME_WIDTH;
  const ky = VIEW_HEIGHT / FRAME_HEIGHT;
  return {
    unit: kx,
    project: (point: Vec3): Vec3 => [VIEW_WIDTH / 2 + point[0] * kx, VIEW_HEIGHT / 2 - point[1] * ky, point[2]],
    shade: (paint: Paint): Paint => paint,
  };
}
