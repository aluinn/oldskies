import { PerspectiveCamera } from 'three';
import { describe, expect, it } from 'vitest';
import { vec } from '../src/astro/vec';
import { pointTowards } from '../src/scene/finder';

const camera = new PerspectiveCamera(80, 390 / 844, 0.01, 100); // Faces -z.
const inset = { side: 40, top: 80, bottom: 240 };
const towards = (x: number, y: number, z: number) => pointTowards(vec(x, y, z), camera, 390, 844, inset);

describe('the arrow to something off screen', () => {
  it('is not needed when the thing is in view', () => {
    expect(towards(0, 1, -10)).toBeNull();
  });

  it('points left or right along the edges', () => {
    const right = towards(10, 0, -1)!;
    expect(right.x).toBeCloseTo(350);
    expect(right.angle).toBeCloseTo(90);
    expect(towards(-10, 0, -1)!.x).toBeCloseTo(40);
  });

  it('points up, and copes with things behind you', () => {
    expect(towards(0, 10, -1)!.angle).toBeCloseTo(0);
    const behind = towards(3, 0, 10)!;
    expect(behind.x).toBeCloseTo(350);
    expect(behind.angle).toBeCloseTo(90);
  });

  it('keeps clear of controls standing at the left', () => {
    const left = pointTowards(vec(-10, 0, -1), camera, 390, 844, { ...inset, left: 100 })!;
    expect(left.x).toBeCloseTo(140);
    // On screen, but behind the controls.
    expect(pointTowards(vec(-3, 1, -10), camera, 390, 844, { ...inset, left: 100 })).not.toBeNull();
  });

  it('always stays inside the open part of the screen', () => {
    for (let i = 0; i < 360; i += 7) {
      const t = (i * Math.PI) / 180;
      const p = towards(Math.cos(t) * 20, Math.sin(t) * 20, 5)!;
      expect(p.x).toBeGreaterThanOrEqual(39.9);
      expect(p.x).toBeLessThanOrEqual(350.1);
      expect(p.y).toBeGreaterThanOrEqual(79.9);
      expect(p.y).toBeLessThanOrEqual(604.1);
    }
  });
});
