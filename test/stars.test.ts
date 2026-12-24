import { MakeTime } from 'astronomy-engine';
import { describe, expect, it } from 'vitest';
import { horizonFrame, LONDON, toAltAz } from '../src/astro/horizon';
import { STARS, starDirection } from '../src/astro/stars';
import { degreesBetween, length } from '../src/astro/vec';

const named = (name: string) => STARS.find((star) => star.name === name)!;

describe('stars', () => {
  it('bundles only stars bright enough to see easily', () => {
    expect(STARS.length).toBeGreaterThan(1500);
    expect(Math.max(...STARS.map((star) => star.magnitude))).toBeLessThanOrEqual(5);
    expect(STARS[0].name).toBe('Sirius');
    for (const star of STARS) expect(length(star.direction)).toBeCloseTo(1, 9);
  });

  it('puts Regulus almost exactly on the ecliptic', () => {
    const { direction } = named('Regulus');
    expect((Math.asin(direction.z) * 180) / Math.PI).toBeCloseTo(0.46, 1);
  });

  it('keeps the pole star at the height of your latitude, due north', () => {
    const polaris = starDirection(37.955, 89.264);
    for (const hour of [0, 6, 12, 18]) {
      const frame = horizonFrame(MakeTime(new Date(Date.UTC(2027, 0, 10, hour))), LONDON);
      expect(Math.abs(toAltAz(polaris, frame).altitude - LONDON.latitude)).toBeLessThan(0.8);
    }
  });

  it("separates Orion's two brightest stars by the right angle", () => {
    const apart = degreesBetween(named('Betelgeuse').direction, named('Rigel').direction);
    expect(apart).toBeCloseTo(18.6, 1);
  });
});
