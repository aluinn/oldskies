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
  /** Where across the screen the name should sit if there is room, from 0 to 1. */
  across: number;
  /** Write the name under the line instead of over it. */
  below?: boolean;
}

/** Every point of a ring on screen, with how far away it is. */
type RingOnScreen = { at: ScreenPoint; distance: number }[];

function ringOnScreen(ring: NamedRing, camera: PerspectiveCamera, width: number, height: number): RingOnScreen {
  const eye = vec(camera.position.x, camera.position.y, camera.position.z);
  return ring.points.map((point) => {
    const place = add(ring.centre, scale(turnAboutPole(point, ring.turn), ring.size));
    return { at: project(place, camera, width, height), distance: length(sub(place, eye)) };
  });
}

/** Where the ring crosses one upright line on the screen. The part nearest to you wins. */
function crossing(ring: RingOnScreen, wanted: number, top: number, bottom: number): ScreenPoint | null {
  let best: ScreenPoint | null = null;
  let nearest = Infinity;
  for (let i = 1; i < ring.length; i++) {
    const { at: before } = ring[i - 1];
    const { at, distance } = ring[i];
    if (!before.inFront || !at.inFront || (before.x - wanted) * (at.x - wanted) > 0) continue;
    const share = (wanted - before.x) / (at.x - before.x || 1);
    const y = before.y + (at.y - before.y) * share;
    if (y > top && y < bottom && distance < nearest) {
      nearest = distance;
      best = { x: wanted, y, inFront: true };
    }
  }
  return best;
}

/** The part of the screen that names may use, in pixels. */
export interface LabelArea {
  width: number;
  height: number;
  left: number;
  top: number;
  bottom: number;
}

const ELSEWHERE = Array.from({ length: 13 }, (_, i) => 0.06 + i * 0.06);

/** Remembers where each ring's name went, so that names do not hop about from frame to frame. */
export class RingSpots {
  private readonly kept = new Map<string, number>();

  /**
   * Try the last place, then the preferred one, then anywhere that is clear. Returns null when
   * there is no good spot.
   */
  find(ring: NamedRing, camera: PerspectiveCamera, area: LabelArea, clear: (at: ScreenPoint) => boolean): ScreenPoint | null {
    const { width, height, left, top, bottom } = area;
    const drawn = ringOnScreen(ring, camera, width, height);
    for (const across of [this.kept.get(ring.name) ?? ring.across, ring.across, ...ELSEWHERE]) {
      const spot = crossing(drawn, left + across * (width - left), top, bottom);
      if (!spot || !clear(spot)) continue;
      this.kept.set(ring.name, across);
      return spot;
    }
    return null;
  }
}
