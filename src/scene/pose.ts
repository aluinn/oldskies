import { Matrix4, PerspectiveCamera, Quaternion, Vector3 } from 'three';
import { fromAltAz, type AltAz, type HorizonFrame } from '../astro/horizon';
import type { PhoneAim } from '../astro/phone';
import { add, cross, normalize, scale, type Vec3 } from '../astro/vec';

/** Where the camera is and which way it faces. */
export interface Pose {
  position: Vector3;
  rotation: Quaternion;
  /** Vertical field of view, degrees. */
  fov: number;
}

export function facing(forward: Vec3, up: Vec3): Quaternion {
  const f = normalize(forward);
  const right = normalize(cross(f, up));
  const u = cross(right, f);
  return new Quaternion().setFromRotationMatrix(
    new Matrix4().makeBasis(
      new Vector3(right.x, right.y, right.z),
      new Vector3(u.x, u.y, u.z),
      new Vector3(-f.x, -f.y, -f.z),
    ),
  );
}

/** Face a point in your own sky, keeping the horizon level. */
export function lookRotation(look: AltAz, frame: HorizonFrame): Quaternion {
  const up = fromAltAz({ altitude: look.altitude + 90, azimuth: look.azimuth }, frame);
  return facing(fromAltAz(look, frame), up);
}

/** A phone held upright shows about 42 degrees across, like looking through a window. */
export function lookFov(width: number, height: number): number {
  const aspect = width / height;
  if (aspect >= 1) return 55;
  const across = Math.tan((21 * Math.PI) / 180);
  return Math.min(80, (2 * Math.atan(across / aspect) * 180) / Math.PI);
}

export function applyPose(camera: PerspectiveCamera, pose: Pose, width: number, height: number): void {
  camera.position.copy(pose.position);
  camera.quaternion.copy(pose.rotation);
  camera.fov = pose.fov;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
}

export interface ScreenPoint {
  x: number;
  y: number;
  /** False when the point is behind the camera. */
  inFront: boolean;
}

const point = new Vector3();

/** Where a point in space lands on screen, in CSS pixels from the top left. */
export function project(at: Vec3, camera: PerspectiveCamera, width: number, height: number): ScreenPoint {
  point.set(at.x, at.y, at.z).applyMatrix4(camera.matrixWorldInverse);
  const inFront = point.z < 0;
  point.applyMatrix4(camera.projectionMatrix);
  return { x: ((point.x + 1) / 2) * width, y: ((1 - point.y) / 2) * height, inFront };
}

/** Face wherever the back of the phone points. The phone's axes are east, north, up. */
export function phoneRotation(aim: PhoneAim, frame: HorizonFrame): Quaternion {
  const place = (v: Vec3): Vec3 => add(add(scale(frame.east, v.x), scale(frame.north, v.y)), scale(frame.up, v.z));
  return facing(place(aim.forward), place(aim.up));
}
