import { PerspectiveCamera } from 'three';
import { describe, expect, it } from 'vitest';
import { vec } from '../src/astro/vec';
import { findRingSpot, type NamedRing } from '../src/scene/ring-label';

const camera = new PerspectiveCamera(60, 390 / 844, 0.01, 100);
camera.position.set(0, 0, 10); // Looking down on the ring.
camera.updateMatrixWorld();
const circle = Array.from({ length: 121 }, (_, i) => {
  const angle = (i / 120) * Math.PI * 2;
  return vec(Math.cos(angle), Math.sin(angle), 0);
});
const ring = (across: number): NamedRing => ({
  name: 'ring', points: circle, centre: vec(0, 0, 0), turn: 0, size: 2, across,
});

describe('naming a ring', () => {
  it('finds a point on the ring at the place asked for', () => {
    const spot = findRingSpot(ring(0.6), camera, 390, 844, 0, 0)!;
    expect(spot.x).toBeCloseTo(234);
    const focal = 422 / Math.tan(Math.PI / 6);
    const fromCentre = Math.hypot(spot.x - 195, spot.y - 422) * (10 / focal);
    expect(fromCentre).toBeCloseTo(2, 1);
  });

  it('gives up when the ring does not reach that part of the screen', () => {
    expect(findRingSpot({ ...ring(0.95), size: 0.5 }, camera, 390, 844, 0, 0)).toBeNull();
    expect(findRingSpot(ring(0.5), camera, 390, 844, 420, 424)).toBeNull();
  });
});
