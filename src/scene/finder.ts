import { Vector3, type PerspectiveCamera } from 'three';
import type { Vec3 } from '../astro/vec';

export interface EdgePointer {
  x: number;
  y: number;
  /** Which way the arrow points, degrees clockwise from straight up. */
  angle: number;
}

export interface Inset {
  side: number;
  /** Pixels taken up by controls standing at the left. */
  left?: number;
  top: number;
  bottom: number;
}

const point = new Vector3();

/**
 * If something is off screen, say where on the screen's edge to draw an arrow towards it.
 * Returns null when it is already in view.
 */
export function pointTowards(
  at: Vec3,
  camera: PerspectiveCamera,
  width: number,
  height: number,
  inset: Inset,
): EdgePointer | null {
  point.set(at.x, at.y, at.z).applyMatrix4(camera.matrixWorldInverse);
  const focal = height / 2 / Math.tan((camera.fov * Math.PI) / 360);
  const depth = -point.z;
  const left = inset.left ?? 0;
  if (depth > 0) {
    const x = width / 2 + (point.x / depth) * focal;
    const y = height / 2 - (point.y / depth) * focal;
    if (x > left && x < width && y > 0 && y < height - inset.bottom + 20) return null;
  }
  const size = Math.hypot(point.x, point.y) || 1;
  const dx = point.x / size;
  const dy = -point.y / size;
  // Walk from the middle of the open sky to the edge of a box inside the screen.
  const midX = (left + width) / 2;
  const midY = (inset.top + height - inset.bottom) / 2;
  const reachX = (width - midX - inset.side) / Math.max(1e-6, Math.abs(dx));
  const reachY = ((height - inset.bottom - inset.top) / 2) / Math.max(1e-6, Math.abs(dy));
  const reach = Math.min(reachX, reachY);
  return {
    x: midX + dx * reach,
    y: midY + dy * reach,
    angle: (Math.atan2(dx, -dy) * 180) / Math.PI,
  };
}
