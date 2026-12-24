import { describe, expect, it } from 'vitest';
import { dragLook } from '../src/ui/drag-look';

describe('dragging the sky', () => {
  const from = { altitude: 0, azimuth: 180 };
  it('moves the sky with the finger', () => {
    expect(dragLook(from, 100, 0, 80, 800).azimuth).toBeCloseTo(170);
    expect(dragLook(from, 0, 100, 80, 800).altitude).toBeCloseTo(10);
  });
  it('wraps past north and stops at the top of the sky', () => {
    expect(dragLook({ altitude: 0, azimuth: 2 }, 100, 0, 80, 800).azimuth).toBeCloseTo(352);
    expect(dragLook(from, 0, 5000, 80, 800).altitude).toBe(89);
  });
});
