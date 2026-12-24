import { PerspectiveCamera, Quaternion, Vector3 } from 'three';
import { add, cross, dot, normalize, scale, vec, type Vec3 } from '../astro/vec';
import { facing, type Pose } from './pose';

/** The view from above: where it looks, how steeply and from how far. */
export interface Overlook {
  /** The point in the middle of the picture. */
  target: Vec3;
  /** Which way is up the screen, level with the planets. Usually from Earth towards the planet. */
  ahead: Vec3;
  /** +1 to rise to the north side of the planets, -1 for the south. */
  side: number;
  /** Degrees above the plane the planets move in. 90 is straight down. */
  tilt: number;
  /** How many scene units fit across the screen at the target. */
  across: number;
  /** Slide the whole picture, in scene units, without changing the angle. */
  pan?: [right: number, up: number];
}

const POLE = vec(0, 0, 1);
const LIFTED_FOV = 32;
const RADIANS = Math.PI / 180;

/** Keep a direction level with the plane the planets move in. */
export function levelled(direction: Vec3): Vec3 {
  return normalize(vec(direction.x, direction.y, 0));
}

/**
 * Which side of the planets to rise to. Go the way that is already up on screen, so the picture
 * lifts instead of rolling over. From London that is north, from Sydney south.
 */
export function sideOf(up: Vec3): number {
  return dot(up, POLE) >= 0 ? 1 : -1;
}

export function overlookPose(view: Overlook, width: number, height: number): Pose {
  const tilt = view.tilt * RADIANS;
  const pole = scale(POLE, view.side);
  const back = add(scale(view.ahead, -Math.cos(tilt)), scale(pole, Math.sin(tilt)));
  const halfAcross = Math.tan((LIFTED_FOV * RADIANS) / 2) * (width / height);
  const distance = view.across / 2 / halfAcross;
  const up = add(scale(view.ahead, Math.sin(tilt)), scale(pole, Math.cos(tilt)));
  const [panRight, panUp] = view.pan ?? [0, 0];
  const pan = add(scale(cross(up, back), panRight), scale(up, panUp));
  const at = add(add(view.target, pan), scale(back, distance));
  return {
    position: new Vector3(at.x, at.y, at.z),
    rotation: facing(scale(back, -1), up),
    fov: LIFTED_FOV,
  };
}

const smooth = (t: number): number => t * t * (3 - 2 * t);

/**
 * Part way between standing on Earth and looking down on everything. 0 is your own view, exactly.
 *
 * The camera first backs away behind you, and only then swings over the top. That way the thing
 * you were looking at stays in the picture the whole way up.
 */
export function liftPose(ground: Pose, above: Pose, lift: number): Pose {
  if (lift <= 0) return ground;
  if (lift >= 1) return above;
  const travel = lift ** 1.7;
  const swing = smooth(Math.min(1, lift * 1.05));
  const near = new Vector3().copy(ground.position);
  const fov = 2 * Math.atan(Math.exp(
    Math.log(Math.tan((ground.fov * RADIANS) / 2)) * (1 - swing) +
    Math.log(Math.tan((above.fov * RADIANS) / 2)) * swing,
  )) / RADIANS;
  return {
    position: near.lerp(above.position, travel),
    rotation: new Quaternion().slerpQuaternions(ground.rotation, above.rotation, swing),
    fov,
  };
}

/** For tests: is a point inside the picture? */
export function isInPicture(point: Vec3, camera: PerspectiveCamera): boolean {
  const p = new Vector3(point.x, point.y, point.z).applyMatrix4(camera.matrixWorldInverse);
  if (p.z >= 0) return false;
  p.applyMatrix4(camera.projectionMatrix);
  return Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1;
}

