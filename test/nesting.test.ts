import { describe, expect, it } from 'vitest';
import { LONDON } from '../src/astro/horizon';
import { drawnSize, reach } from '../src/astro/nesting';
import { PLANETS } from '../src/astro/planets';
import { skyAt } from '../src/astro/sky';
import { length } from '../src/astro/vec';

const ORDER = ['Mercury', 'Venus', 'Sun', 'Mars', 'Jupiter', 'Saturn'] as const;

describe("Ptolemy's nested sizes", () => {
  it('fits each machine exactly outside the one before', () => {
    for (const watched of PLANETS) {
      for (let i = 1; i < ORDER.length; i++) {
        const inside = reach(ORDER[i - 1]).farthest * drawnSize(ORDER[i - 1], watched, 0);
        const outside = reach(ORDER[i]).nearest * drawnSize(ORDER[i], watched, 0);
        expect(outside).toBeCloseTo(inside, 9);
      }
    }
  });

  it('uses true sizes for Copernicus, and always for the planet being watched', () => {
    for (const body of ORDER) expect(drawnSize(body, 'Mars', 1)).toBe(1);
    for (const t of [0, 0.3, 0.7, 1]) expect(drawnSize('Mars', 'Mars', t)).toBe(1);
  });

  it('knows how near and far the planets really come', () => {
    for (let i = 0; i < 400; i++) {
      const sky = skyAt(new Date(Date.UTC(2020, 0, 1 + i * 11)), LONDON);
      for (const planet of PLANETS) {
        const distance = length(sky.earthToPlanet[planet]);
        expect(distance).toBeGreaterThan(reach(planet).nearest * 0.97);
        expect(distance).toBeLessThan(reach(planet).farthest * 1.01);
      }
    }
  });
});
