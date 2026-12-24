import { MakeTime } from 'astronomy-engine';
import { describe, expect, it } from 'vitest';
import { angleBetween, orbitPath } from '../src/astro/orbit-path';
import { PLANETS } from '../src/astro/planets';
import { sunToPlanet } from '../src/astro/positions';
import { length, sub, vec } from '../src/astro/vec';

const around = new Date('2027-01-10T03:00:00Z');

describe('the path an arrow traces', () => {
  it.each(PLANETS)('goes steadily once round for %s', (planet) => {
    const { along, points } = orbitPath(planet, around);
    for (let i = 1; i < along.length; i++) expect(along[i]).toBeGreaterThan(along[i - 1]);
    expect(points[0]).toBe(points[points.length - 1]);
  });

  it('passes through where the planet really is', () => {
    const { points } = orbitPath('Mars', around);
    const real = sunToPlanet('Mars', MakeTime(around));
    expect(Math.min(...points.map((p) => length(sub(p, real))))).toBeLessThan(1e-9);
  });

  it('is nearly a circle for Earth, and visibly off-centre for Mars', () => {
    const uneven = (body: 'Year' | 'Mars') => {
      const radii = orbitPath(body, around).points.map(length);
      return Math.max(...radii) / Math.min(...radii);
    };
    expect(uneven('Year')).toBeLessThan(1.04);
    expect(uneven('Mars')).toBeGreaterThan(1.19);
  });

  it('draws the ideal circle at one steady distance', () => {
    const { ideal, averageRadius } = orbitPath('Mars', around);
    for (const p of ideal) expect(length(p)).toBeCloseTo(averageRadius, 9);
  });

  it('measures how far round', () => {
    expect(angleBetween(vec(1, 0, 0), vec(0, 1, 0))).toBeCloseTo(0.25);
    expect(angleBetween(vec(1, 0, 0), vec(0, -1, 0))).toBeCloseTo(0.75);
  });
});
