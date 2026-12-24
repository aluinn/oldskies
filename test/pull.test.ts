import { describe, expect, it } from 'vitest';
import { LONDON } from '../src/astro/horizon';
import { buildMachine } from '../src/astro/machine';
import { orbitPath } from '../src/astro/orbit-path';
import { PLANETS } from '../src/astro/planets';
import { pullArrows, pullFits, sunPull } from '../src/astro/pull';
import { skyAt } from '../src/astro/sky';
import { degreesBetween, length, scale, sub, vec } from '../src/astro/vec';

const sky = skyAt(new Date('2027-02-04T02:00:00Z'), LONDON);

describe("Newton's pulls", () => {
  it('fall as the square of the distance', () => {
    const near = length(sunPull(vec(1, 0, 0), 'Mars'));
    expect(length(sunPull(vec(2, 0, 0), 'Mars'))).toBeCloseTo(near / 4, 12);
    expect(length(sunPull(vec(0, 3, 0), 'Mars'))).toBeCloseTo(near / 9, 12);
  });

  it('point straight at the Sun', () => {
    for (const planet of PLANETS) {
      const out = sky.sunToPlanet[planet];
      expect(degreesBetween(sunPull(out, planet), scale(out, -1))).toBeLessThan(1e-6);
    }
  });

  it('keep the watched arrow a readable length that stops short of the Sun', () => {
    for (const planet of PLANETS) {
      for (const out of orbitPath(planet, new Date('2027-02-04')).points) {
        const share = length(sunPull(out, planet)) / length(out);
        expect(share).toBeGreaterThan(0.12);
        expect(share).toBeLessThan(0.6);
        expect(pullFits(out, planet)).toBe(true);
      }
    }
    // At Jupiter's scale, Earth's arrow would reach far past the Sun.
    expect(pullFits(vec(1, 0, 0), 'Jupiter')).toBe(false);
  });
});

describe('from lines to pulls to nothing', () => {
  const machine = buildMachine('Mars', sky.earthToSun, sky.sunToPlanet.Mars, 1);
  it("starts as Copernicus's own lines", () => {
    const { planet, earth } = pullArrows(machine, 'Mars', 0, 0);
    expect(planet).toEqual(machine.planetArrow);
    expect(earth).toEqual(machine.yearArrow);
  });

  it('ends on the planet, whatever happens to the arrows', () => {
    const { planet } = pullArrows(machine, 'Mars', 1, 0);
    expect(planet.tail).toEqual(machine.planet);
  });

  it('vanishes for Einstein', () => {
    const { planet, earth } = pullArrows(machine, 'Mars', 1, 1);
    expect(length(sub(planet.head, planet.tail))).toBeLessThan(1e-12);
    expect(length(sub(earth.head, earth.tail))).toBeLessThan(1e-12);
  });
});
