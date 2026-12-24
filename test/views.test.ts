import { describe, expect, it } from 'vitest';
import { blendAt } from '../src/astro/views';

describe('positions along the swipe', () => {
  it('shows no machinery at either end', () => {
    expect(blendAt(0).machine).toBe(0);
    expect(blendAt(5).machine).toBe(0);
    for (const stop of [1, 2, 3, 4]) expect(blendAt(stop).machine).toBe(1);
  });

  it('gives each stop its own style alone', () => {
    expect(blendAt(1).style).toEqual([1, 0, 0, 0]);
    expect(blendAt(2).style).toEqual([0, 1, 0, 0]);
    expect(blendAt(3).style).toEqual([0, 0, 1, 0]);
    expect(blendAt(4).style).toEqual([0, 0, 0, 1]);
  });

  it('always mixes the styles to a whole', () => {
    for (let p = 0; p <= 5; p += 0.05) {
      expect(blendAt(p).style.reduce((a, b) => a + b)).toBeCloseTo(1);
    }
  });
});
