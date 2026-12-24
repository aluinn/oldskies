import { describe, expect, it } from 'vitest';
import { LONDON, toAltAz } from '../src/astro/horizon';
import { backwardIntervals, dailyMotion, highestAfter, motionOf } from '../src/astro/retrograde';
import { horizonAt, skyAt } from '../src/astro/sky';

const date = (text: string) => new Date(`${text}T00:00:00Z`);
const day = (d: Date) => d.toISOString().slice(0, 10);

describe('going backwards', () => {
  // The dates in docs/geometry.md.
  it.each([
    ['Mars', '2026-11-01', '2027-06-01', '2027-01-10', '2027-04-01'],
    ['Jupiter', '2026-11-01', '2027-06-01', '2026-12-13', '2027-04-13'],
  ] as const)('%s turns on the dates in the notes', (planet, from, to, start, end) => {
    const intervals = backwardIntervals(planet, date(from), date(to));
    expect(intervals).toHaveLength(1);
    expect(day(intervals[0].start)).toBe(start);
    expect(day(intervals[0].end)).toBe(end);
  });

  it('gives Mars the right direction before, during and after', () => {
    expect(dailyMotion('Mars', date('2026-12-01'))).toBeGreaterThan(0.1);
    expect(Math.abs(dailyMotion('Mars', date('2027-01-10')))).toBeLessThan(0.02);
    expect(dailyMotion('Mars', date('2027-02-19'))).toBeLessThan(-0.3);
    expect(dailyMotion('Mars', date('2027-05-01'))).toBeGreaterThan(0.1);
  });

  it('puts it into words', () => {
    expect(motionOf('Mars', date('2026-12-01'))).toBe('forwards');
    expect(motionOf('Mars', date('2027-01-10'))).toBe('still');
    expect(motionOf('Mars', date('2027-02-19'))).toBe('backwards');
  });

  it('cuts an interval off at the ends of the search', () => {
    const [only] = backwardIntervals('Mars', date('2027-02-01'), date('2027-02-20'));
    expect(only).toEqual({ start: date('2027-02-01'), end: date('2027-02-20') });
  });

  it('finds the hour Mars is highest over London', () => {
    const when = highestAfter('Mars', date('2027-01-10'), LONDON);
    expect(when.getTime() - date('2027-01-10').getTime()).toBeLessThan(86_400_000);
    const at = toAltAz(skyAt(when, LONDON).earthToPlanet.Mars, horizonAt(when, LONDON));
    expect(at.azimuth).toBeCloseTo(180, 0);
    expect(at.altitude).toBeGreaterThan(45);
  });
});
