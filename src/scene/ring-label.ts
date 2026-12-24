import type { PerspectiveCamera } from 'three';
import { add, length, scale, sub, turnAboutPole, vec, type Vec3 } from '../astro/vec';
import { project, type ScreenPoint } from './pose';

/** A ring somewhere in the scene, and what to call it. */
export interface NamedRing {
  name: string;
  points: Vec3[];
  centre: Vec3;
  turn: number;
  size: number;
  /** Where across the screen the name should sit, from 0 to 1. */
  across: number;
  /** Write the name under the line instead of over it. */
  below?: boolean;
}

/**
 * Find where a ring crosses one upright line on the screen, and put its name there. If it
 * crosses more than once, use the part nearest to you. Returns null when there is no good spot.
 */
export function findRingSpot(
  ring: NamedRing,
  camera: PerspectiveCamera,
  width: number,
  height: number,
  top: number,
  bottom: number,
): ScreenPoint | null {
  const eye = vec(camera.position.x, camera.position.y, camera.position.z);
  const wanted = ring.across * width;
  let best: ScreenPoint | null = null;
  let nearest = Infinity;
  let before: { at: ScreenPoint; distance: number } | null = null;
  for (const point of ring.points) {
    const place = add(ring.centre, scale(turnAboutPole(point, ring.turn), ring.size));
    const at = project(place, camera, width, height);
    const distance = length(sub(place, eye));
    if (before?.at.inFront && at.inFront && (before.at.x - wanted) * (at.x - wanted) <= 0) {
      const share = (wanted - before.at.x) / (at.x - before.at.x || 1);
      const y = before.at.y + (at.y - before.at.y) * share;
      if (y > top && y < height - bottom && distance < nearest) {
        nearest = distance;
        best = { x: wanted, y, inFront: true };
      }
    }
    before = { at, distance };
  }
  return best;
}
