import { Body, GeoVector, MakeTime } from 'astronomy-engine';
import { describe, expect, it } from 'vitest';
import { PLANETS } from '../src/astro/planets';
import { earthToPlanet, earthToSun, toEcliptic } from '../src/astro/positions';
import { degreesBetween, length } from '../src/astro/vec';

const days = Array.from({ length: 60 }, (_, i) => MakeTime(new Date(Date.UTC(2026, 0, 1 + i * 20))));

describe('planet directions', () => {
  // The app ignores the minutes light takes to arrive. This shows how little that matters:
  // under one arcminute, about the finest detail an eye can see.
  it.each(PLANETS)('%s is within an arcminute of its apparent place', (planet) => {
    for (const day of days) {
      const apparent = toEcliptic(GeoVector(Body[planet], day, true));
      expect(degreesBetween(earthToPlanet(planet, day), apparent) * 60).toBeLessThan(1);
    }
  });

  it('keeps the Sun about one astronomical unit away, in the plane of the ecliptic', () => {
    for (const day of days) {
      const sun = earthToSun(day);
      expect(length(sun)).toBeGreaterThan(0.98);
      expect(length(sun)).toBeLessThan(1.02);
      expect(Math.abs(sun.z)).toBeLessThan(0.001);
    }
  });
});
