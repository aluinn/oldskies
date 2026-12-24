import { MakeTime } from 'astronomy-engine';
import { describe, expect, it } from 'vitest';
import { fromAltAz, horizonFrame, type Place } from '../src/astro/horizon';
import { moonLitFraction, placeToMoon } from '../src/astro/moon';
import { degreesBetween } from '../src/astro/vec';

const GREENWICH: Place = { latitude: 51.4769, longitude: 0, name: 'Greenwich' };

describe('the Moon', () => {
  // NASA JPL Horizons, Greenwich, apparent azimuth and altitude, airless.
  it.each([
    ['2026-10-12T00:00:00Z', 343.04288, -55.548241],
    ['2027-01-18T00:00:00Z', 267.502176, 32.556604],
    ['2027-06-18T18:00:00Z', 110.045784, -19.808744],
  ])('at %s matches JPL Horizons', (when, azimuth, altitude) => {
    const time = MakeTime(new Date(when));
    const frame = horizonFrame(time, GREENWICH);
    const known = fromAltAz({ azimuth, altitude }, frame);
    expect(degreesBetween(placeToMoon(time, GREENWICH), known)).toBeLessThan(0.02);
  });

  it('is nearly dark at new moon and nearly full at full moon', () => {
    // The total solar eclipse of 12 August 2026, and the full moon of 28 August 2026.
    expect(moonLitFraction(MakeTime(new Date('2026-08-12T17:45:00Z')), GREENWICH)).toBeLessThan(0.01);
    expect(moonLitFraction(MakeTime(new Date('2026-08-28T04:15:00Z')), GREENWICH)).toBeGreaterThan(0.99);
  });
});
