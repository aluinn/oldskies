import { describe, expect, it } from 'vitest';
import { add, cross, degreesBetween, lerp, sub, turnAboutPole, vec } from '../src/astro/vec';

describe('vectors', () => {
  it('adds, subtracts and blends', () => {
    expect(add(vec(1, 2, 3), vec(1, 1, 1))).toEqual(vec(2, 3, 4));
    expect(sub(vec(1, 2, 3), vec(1, 1, 1))).toEqual(vec(0, 1, 2));
    expect(lerp(vec(0, 0, 0), vec(4, 2, 0), 0.5)).toEqual(vec(2, 1, 0));
  });

  it('follows the right-hand rule', () => {
    expect(cross(vec(1, 0, 0), vec(0, 1, 0))).toEqual(vec(0, 0, 1));
  });

  it('measures very small angles', () => {
    const arcsecond = Math.PI / 180 / 3600;
    expect(degreesBetween(vec(1, 0, 0), vec(1, arcsecond, 0)) * 3600).toBeCloseTo(1, 6);
  });

  it('turns about the pole', () => {
    const turned = turnAboutPole(vec(1, 0, 5), Math.PI / 2);
    expect(turned.x).toBeCloseTo(0);
    expect(turned.y).toBeCloseTo(1);
    expect(turned.z).toBe(5);
  });
});
