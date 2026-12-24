import { MakeTime } from 'astronomy-engine';
import { describe, expect, it } from 'vitest';
import { fromAltAz, horizonFrame, LONDON, toAltAz, type Place } from '../src/astro/horizon';
import type { Planet } from '../src/astro/planets';
import { earthToPlanet, earthToSun } from '../src/astro/positions';
import { degreesBetween } from '../src/astro/vec';

// Known values from NASA JPL Horizons, a separate source from the library the app uses.
// Site: Greenwich, 0.0 E 51.4769 N, 46 m. Apparent azimuth and altitude, airless.
const GREENWICH: Place = { latitude: 51.4769, longitude: 0, name: 'Greenwich' };
const TIMES = ['2026-10-12T00:00:00Z', '2027-01-18T00:00:00Z', '2027-06-18T18:00:00Z'];
const JPL: Record<'Sun' | Planet, [azimuth: number, altitude: number][]> = {
  Sun: [[4.761355, -45.759712], [355.364578, -59.090549], [284.876376, 18.283556]],
  Mercury: [[327.282841, -53.703285], [335.846161, -56.900983], [277.286335, 20.560903]],
  Venus: [[339.431405, -58.243108], [66.375515, -41.117723], [295.458063, 7.613092]],
  Mars: [[62.483078, 3.339686], [120.271, 35.386383], [193.377081, 44.290897]],
  Jupiter: [[54.379562, -7.480978], [135.614095, 45.362739], [225.535477, 45.621217]],
  Saturn: [[192.591048, 39.606388], [284.97157, -9.798799], [328.898433, -26.135534]],
};

describe('altitude and azimuth', () => {
  const cases = Object.entries(JPL).flatMap(([body, rows]) =>
    rows.map(([azimuth, altitude], i) => ({ body, when: TIMES[i], azimuth, altitude })),
  );

  it.each(cases)('$body at $when matches JPL Horizons', ({ body, when, azimuth, altitude }) => {
    const time = MakeTime(new Date(when));
    const frame = horizonFrame(time, GREENWICH);
    const direction = body === 'Sun' ? earthToSun(time) : earthToPlanet(body as Planet, time);
    const known = fromAltAz({ azimuth, altitude }, frame);
    // 0.02 degrees is a tenth of a pixel on a phone.
    expect(degreesBetween(direction, known)).toBeLessThan(0.02);
    expect(toAltAz(direction, frame).altitude).toBeCloseTo(altitude, 1);
  });

  it('turns angles into directions and back', () => {
    const frame = horizonFrame(MakeTime(new Date(TIMES[0])), LONDON);
    const back = toAltAz(fromAltAz({ altitude: 31, azimuth: 212 }, frame), frame);
    expect(back.altitude).toBeCloseTo(31, 9);
    expect(back.azimuth).toBeCloseTo(212, 9);
  });
});
