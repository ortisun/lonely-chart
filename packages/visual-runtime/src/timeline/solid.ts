// The camera of a solid scene in motion, as Manim's ThreeDScene: an animation that moves the
// camera to a direction, a rotation that goes on by itself while the scene plays, the small
// swing that gives the illusion of depth, and objects that turn to face the camera. Each is
// written so that the frame at a time depends only on the state recorded at the start of its
// step and on that time: a rotation is a function of the time, never small steps added up.
import { Animation, type AnimationOptions, clamp01 } from "../animation/animation.ts";
import { currentRecording } from "../environment.ts";
import { type Matrix3, type Vec3, add, apply, lerp, multiply, sub } from "../math/vec.ts";
import { type Clock, Mobject, type Updater } from "../mobject/mobject.ts";
import { type AmbientRotation, CameraFrame, type Orientation, checkOrientation } from "./camera.ts";

/** Where `moveCamera` takes the camera: angles, a zoom, a focal distance and a center. */
export interface CameraMove extends Orientation {
  /** The point the camera looks at, or an object whose center it looks at. */
  readonly frameCenter?: Vec3 | Mobject;
}

/** What `moveCamera` accepts. */
export interface MoveCameraOptions extends AnimationOptions {
  /**
   * Turn each angle the short way, by less than half a turn. Off by default, as in Manim:
   * the angles go from the values they have to the values given, so `theta` from `0` to
   * `2 * PI` takes the camera once around the scene.
   */
  readonly shortestPath?: boolean;
}

const ANGLES = ["phi", "theta", "gamma"] as const;
const NUMBERS = ["phi", "theta", "gamma", "zoom", "focalDistance"] as const;

/** The angle that reaches the same direction as `to` from `from` by less than half a turn. */
function shortWay(from: number, to: number): number {
  const turn = 2 * Math.PI;
  const delta = ((((to - from) % turn) + turn + Math.PI) % turn) - Math.PI;
  return from + delta;
}

class MoveCamera extends Animation {
  private from: Record<string, number> = {};
  private to: Record<string, number> = {};
  private startPoints: readonly Vec3[] = [];
  private shift: Vec3 = [0, 0, 0];
  private startTime = 0;

  constructor(
    private readonly camera: CameraFrame,
    private readonly move: CameraMove,
    private readonly shortest: boolean,
    options: AnimationOptions,
  ) {
    super(camera, options);
  }

  override begin(): void {
    // A camera that is moved looks at a solid scene from now on.
    this.camera.solid = true;
    const values = this.camera.getOrientation() as unknown as Record<string, number>;
    this.from = { ...values };
    this.to = { ...values };
    for (const name of NUMBERS) {
      const wanted = this.move[name];
      if (wanted === undefined) continue;
      const angle = (ANGLES as readonly string[]).includes(name);
      this.to[name] = angle && this.shortest ? shortWay(values[name] as number, wanted) : wanted;
    }
    const target = this.move.frameCenter;
    const place = target instanceof Mobject ? target.getCenter() : target;
    this.startPoints = this.camera.points;
    this.shift = place ? sub(place, this.camera.getCenter()) : [0, 0, 0];
    this.startTime = currentRecording()?.time ?? 0;
    super.begin();
  }

  override interpolate(alpha: number): void {
    if (!this.starting) throw new Error("The animation has not begun: play it on a stage.");
    const t = this.rateFunc(clamp01(alpha));
    const values: Record<string, number> = { ...this.camera.values };
    for (const name of NUMBERS) {
      const a = this.from[name] as number;
      values[name] = a + ((this.to[name] as number) - a) * t;
    }
    this.camera.values = values;
    const by = lerp([0, 0, 0], this.shift, t);
    this.camera.points = this.startPoints.map((point) => add(point, by));
    // An ambient rotation waits while the camera is moved, and goes on from where the move
    // leaves the camera: its clock is kept at the time of the move.
    const ambient = this.camera.ambientRotations;
    const now = this.startTime + clamp01(alpha) * this.runTime;
    const kept: Partial<Record<"theta" | "phi" | "gamma", AmbientRotation>> = {};
    for (const [name, rotation] of Object.entries(ambient) as Array<["theta" | "phi" | "gamma", AmbientRotation]>) kept[name] = { rate: rotation.rate, at: now };
    if (Object.keys(kept).length > 0) this.camera.ambientRotations = kept;
  }
}

/**
 * Move the camera to look from a direction, as Manim's `move_camera`. The angles, the zoom
 * and the focal distance go from the values they have to the values given, together, and
 * the center of the frame moves to `frameCenter`. The angles go the long way when the
 * values say so, so that a full turn can be asked; `shortestPath: true` turns each angle by
 * less than half a turn instead.
 *
 * @example
 * stage.play(moveCamera(stage.camera, { phi: 75 * DEGREES, theta: 30 * DEGREES }, { runTime: 3 }));
 *
 * @throws Error when a number is not finite, or the zoom or the focal distance is not more
 * than 0.
 */
export function moveCamera(camera: CameraFrame, orientation: CameraMove, options: MoveCameraOptions = {}): Animation {
  const { frameCenter, ...angles } = orientation;
  checkOrientation(angles);
  if (frameCenter !== undefined && !(frameCenter instanceof Mobject) && !frameCenter.every((value) => Number.isFinite(value))) {
    throw new Error("The frameCenter of moveCamera must be a point of finite coordinates or an object.");
  }
  return new MoveCamera(camera, orientation, options.shortestPath ?? false, options);
}

/** What an ambient rotation of the camera accepts. */
export interface AmbientRotationOptions {
  /** How fast the angle turns, in radians a second: 0.02 by default, as in Manim. */
  readonly rate?: number;
  /** The angle that turns: `theta` by default, which takes the camera around the z axis. */
  readonly about?: "theta" | "phi" | "gamma";
}

/** The one updater of every ambient rotation: it sets each angle from its time. */
const ambientUpdater: Updater<CameraFrame> = (camera: CameraFrame, clock: Clock): void => {
  const values: Record<string, number> = { ...camera.values };
  const next: Partial<Record<"theta" | "phi" | "gamma", AmbientRotation>> = {};
  for (const [name, rotation] of Object.entries(camera.ambientRotations) as Array<["theta" | "phi" | "gamma", AmbientRotation]>) {
    // The angle recorded at `at`, turned for the time since: a function of the time.
    values[name] = (values[name] ?? 0) + rotation.rate * (clock.time - rotation.at);
    next[name] = { rate: rotation.rate, at: clock.time };
  }
  camera.values = values;
  camera.ambientRotations = next;
};

const ROTATION_ANGLES: ReadonlySet<string> = new Set(ANGLES);

function checkAbout(about: string): void {
  if (!ROTATION_ANGLES.has(about)) throw new Error(`An ambient rotation turns phi, theta or gamma, not \`${about}\`.`);
}

/**
 * Start turning the camera by itself, as Manim's `begin_ambient_camera_rotation`: the angle
 * turns at a rate in radians a second while the timeline plays, waits, and plays other
 * animations, until {@link stopAmbientCameraRotation}. The camera looks at a solid scene
 * from now on.
 *
 * @example
 * stage.camera.setOrientation({ phi: 75 * DEGREES, theta: 30 * DEGREES });
 * beginAmbientCameraRotation(stage.camera, { rate: 0.2 });
 * stage.wait(5); // the camera goes one radian around the scene
 * stopAmbientCameraRotation(stage.camera);
 *
 * @throws Error when the angle is not phi, theta or gamma, or the rate is not a finite number.
 */
export function beginAmbientCameraRotation(camera: CameraFrame, options: AmbientRotationOptions = {}): CameraFrame {
  const about = options.about ?? "theta";
  const rate = options.rate ?? 0.02;
  checkAbout(about);
  if (!Number.isFinite(rate)) throw new Error("The rate of an ambient rotation must be a finite number, in radians a second.");
  camera.solid = true;
  const at = currentRecording()?.time ?? 0;
  camera.ambientRotations = { ...camera.ambientRotations, [about]: { rate, at } };
  if (!camera.updaters.some((entry) => entry.run === (ambientUpdater as Updater<never>))) camera.addUpdater(ambientUpdater);
  return camera;
}

/**
 * Stop an ambient rotation of the camera: the angle stays where it is now. Without an angle,
 * every ambient rotation stops.
 *
 * @example
 * stopAmbientCameraRotation(stage.camera);
 *
 * @throws Error when the camera has no ambient rotation of that angle, or none at all.
 */
export function stopAmbientCameraRotation(camera: CameraFrame, about?: "theta" | "phi" | "gamma"): CameraFrame {
  if (about !== undefined) checkAbout(about);
  const running = camera.ambientRotations;
  if (about === undefined ? Object.keys(running).length === 0 : running[about] === undefined) {
    throw new Error(`The camera has no ambient rotation${about === undefined ? "" : ` of ${about}`} to stop: start one with beginAmbientCameraRotation.`);
  }
  const rest = { ...running };
  if (about === undefined) {
    for (const name of ANGLES) delete rest[name];
  } else {
    delete rest[about];
  }
  camera.ambientRotations = rest;
  if (Object.keys(rest).length === 0) camera.removeUpdater(ambientUpdater);
  return camera;
}

/** What the illusion of depth accepts. */
export interface IllusionOptions {
  /** How fast the camera swings, in radians of its cycle a second: 1 by default. */
  readonly rate?: number;
  /** The `phi` the camera swings about: the one it has by default. */
  readonly originPhi?: number;
  /** The `theta` the camera swings about: the one it has by default. */
  readonly originTheta?: number;
}

/**
 * Swing the camera a little around the direction it looks from, as Manim's
 * `begin_3dillusion_camera_rotation`: `theta` goes 0.2 radians each side and `phi` up to 0.2
 * radians above, so a still solid seems to stand out of the screen. It goes on until
 * {@link stop3dIllusionCameraRotation}.
 *
 * @example
 * begin3dIllusionCameraRotation(stage.camera, { rate: 2 });
 * stage.wait(PI);
 * stop3dIllusionCameraRotation(stage.camera);
 *
 * @throws Error when the camera swings already, or a number is not finite.
 */
export function begin3dIllusionCameraRotation(camera: CameraFrame, options: IllusionOptions = {}): CameraFrame {
  if (camera.illusion) throw new Error("The camera swings already: call stop3dIllusionCameraRotation first.");
  const rate = options.rate ?? 1;
  const phi = options.originPhi ?? camera.getValue("phi");
  const theta = options.originTheta ?? camera.getValue("theta");
  if (![rate, phi, theta].every((value) => Number.isFinite(value))) throw new Error("The rate and the angles of the illusion of depth must be finite numbers.");
  const swing: Updater<CameraFrame> = (frame, clock) => {
    const cycle = rate * clock.elapsed;
    frame.values = { ...frame.values, theta: theta + 0.2 * Math.sin(cycle), phi: phi + 0.1 * Math.cos(cycle) - 0.1 };
  };
  camera.solid = true;
  camera.illusion = swing;
  camera.addUpdater(swing);
  return camera;
}

/**
 * Stop the swing of the illusion of depth: the camera stays where it is now.
 *
 * @example
 * stop3dIllusionCameraRotation(stage.camera);
 *
 * @throws Error when the camera does not swing.
 */
export function stop3dIllusionCameraRotation(camera: CameraFrame): CameraFrame {
  if (!camera.illusion) throw new Error("The camera does not swing: start the illusion with begin3dIllusionCameraRotation.");
  camera.removeUpdater(camera.illusion);
  camera.illusion = null;
  return camera;
}

/** The fields an object keeps while it faces the camera. */
interface Facing {
  /** The rotation of the camera the points of the object were last turned for. */
  facingRotation?: Matrix3;
  /** The updater that turns the object, to take it away. */
  facingUpdater?: Updater<Mobject>;
}

function transpose(m: Matrix3): Matrix3 {
  return [
    [m[0][0], m[1][0], m[2][0]],
    [m[0][1], m[1][1], m[2][1]],
    [m[0][2], m[1][2], m[2][2]],
  ];
}

/** The mean of every point of a family: a point that a rotation about it does not move. */
function centroid(mobject: Mobject): Vec3 {
  let x = 0;
  let y = 0;
  let z = 0;
  let count = 0;
  for (const member of mobject.getFamily()) {
    for (const point of member.points) {
      x += point[0];
      y += point[1];
      z += point[2];
      count += 1;
    }
  }
  return count === 0 ? mobject.getCenter() : [x / count, y / count, z / count];
}

/** Turn an object about its centroid so that it faces a camera, from the turn it had. */
function face(mobject: Mobject, camera: CameraFrame): void {
  const state = mobject as unknown as Facing;
  const now = camera.rotation();
  const before = state.facingRotation;
  // The object was turned by the inverse of `before`; undo that and turn by the inverse of
  // `now`, so that the camera's rotation leaves it as it was drawn.
  const change = before ? multiply(transpose(now), before) : transpose(now);
  const pivot = centroid(mobject);
  mobject.applyFunction((point) => add(apply(change, sub(point, pivot)), pivot));
  state.facingRotation = now;
}

/**
 * Keep an object facing the camera while it moves with the scene, as Manim's
 * `add_fixed_orientation_mobjects`: a label of an axis stays upright and readable from any
 * direction, and stays where it is in the scene. The object is turned about the mean of its
 * points at every frame, by the inverse of the camera's rotation, so it is drawn as it was
 * made. Unlike Manim it is still drawn smaller when it is farther, as everything is; and
 * while an animation of its own plays it keeps the turn it had when the animation began.
 *
 * @example
 * const label = new Text("z").moveTo([0, 0, 3.4]);
 * fixInOrientation(label, stage.camera);
 * stage.add(label);
 *
 * @throws Error when the object faces the camera already.
 */
export function fixInOrientation<T extends Mobject>(mobject: T, camera: CameraFrame): T {
  const state = mobject as unknown as Facing;
  if (state.facingUpdater) throw new Error("The object faces the camera already: call unfixInOrientation first.");
  const updater: Updater<Mobject> = (target) => face(target, camera);
  face(mobject, camera);
  state.facingUpdater = updater;
  mobject.addUpdater(updater);
  return mobject;
}

/**
 * Let an object turn with the scene again, keeping the turn it has now.
 *
 * @example
 * unfixInOrientation(label);
 *
 * @throws Error when the object does not face the camera.
 */
export function unfixInOrientation<T extends Mobject>(mobject: T): T {
  const state = mobject as unknown as Facing;
  const updater = state.facingUpdater;
  if (!updater) throw new Error("The object does not face the camera: fixInOrientation makes it.");
  mobject.removeUpdater(updater);
  delete state.facingUpdater;
  delete state.facingRotation;
  return mobject;
}
