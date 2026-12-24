import { MakeTime } from 'astronomy-engine';
import { describe, expect, it } from 'vitest';
import { earthToPlanet } from '../src/astro/positions';
import { Track } from '../src/astro/track';
import { degreesBetween } from '../src/astro/vec';

describe("a planet's track", () => {
  const anchor = new Date('2027-01-10T03:00:00Z');
  const track = new Track('Mars', anchor);

  it('passes through the real position at the fixed moment', () => {
    const real = earthToPlanet('Mars', MakeTime(anchor));
    expect(degreesBetween(track.at(0).earthToPlanet, real)).toBeLessThan(1e-9);
  });

  it('gives whole days inside the range asked for', () => {
    expect(track.between(-1.5, 2.2).map((p) => p.day)).toEqual([-1, 0, 1, 2]);
    expect(track.between(3, 2)).toEqual([]);
  });

  it('does each day only once', () => {
    expect(track.at(5)).toBe(track.at(5));
  });
});
