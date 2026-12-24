import { PerspectiveCamera } from 'three';
import { describe, expect, it } from 'vitest';
import { vec } from '../src/astro/vec';
import { RingSpots, type NamedRing } from '../src/scene/ring-label';

const camera = new PerspectiveCamera(60, 390 / 844, 0.01, 100);
camera.position.set(0, 0, 10); // Looking down on the ring.
camera.updateMatrixWorld();
const circle = Array.from({ length: 121 }, (_, i) => {
  const angle = (i / 120) * Math.PI * 2;
  return vec(Math.cos(angle), Math.sin(angle), 0);
});
const ring = (across: number): NamedRing => ({
  role: 'ring', name: 'ring', points: circle, centre: vec(0, 0, 0), turn: 0, size: 2, across,
});

const area = { width: 390, height: 844, left: 0, top: 0, bottom: 844 };
const anywhere = () => true;

describe('naming a ring', () => {
  it('finds a point on the ring at the place asked for', () => {
    const spot = new RingSpots().find(ring(0.6), camera, area, anywhere)!;
    expect(spot.x).toBeCloseTo(234);
    const focal = 422 / Math.tan(Math.PI / 6);
    const fromCentre = Math.hypot(spot.x - 195, spot.y - 422) * (10 / focal);
    expect(fromCentre).toBeCloseTo(2, 1);
  });

  it('gives up when no part of the ring is in the usable area', () => {
    expect(new RingSpots().find(ring(0.5), camera, { ...area, top: 420, bottom: 424 }, anywhere)).toBeNull();
    const farOff = { ...ring(0.5), centre: vec(50, 0, 0) };
    expect(new RingSpots().find(farOff, camera, area, anywhere)).toBeNull();
  });

  it('finds another place when the ring does not reach the one asked for', () => {
    const spot = new RingSpots().find({ ...ring(0.95), size: 0.5 }, camera, area, anywhere)!;
    const focal = 422 / Math.tan(Math.PI / 6);
    expect(Math.hypot(spot.x - 195, spot.y - 422) * (10 / focal)).toBeCloseTo(0.5, 1);
  });

  it('moves along the ring when something is in the way, and then stays there', () => {
    const spots = new RingSpots();
    const moved = spots.find(ring(0.6), camera, area, (at) => Math.abs(at.x - 234) > 60)!;
    expect(Math.abs(moved.x - 234)).toBeGreaterThan(60);
    // The way is clear again, but hopping back would only distract.
    expect(spots.find(ring(0.6), camera, area, anywhere)!.x).toBeCloseTo(moved.x);
  });

  it('fades a name in after it has moved', () => {
    const spots = new RingSpots();
    spots.find(ring(0.6), camera, area, anywhere);
    expect(spots.fadeIn('ring', 0.1)).toBeCloseTo(0.4);
    expect(spots.fadeIn('ring', 1)).toBe(1);
    spots.find(ring(0.6), camera, area, (at) => Math.abs(at.x - 234) > 60);
    expect(spots.fadeIn('ring', 0.1)).toBeCloseTo(0.4);
  });

  it('leaves the name off when nowhere is clear', () => {
    expect(new RingSpots().find(ring(0.6), camera, area, () => false)).toBeNull();
  });
});
