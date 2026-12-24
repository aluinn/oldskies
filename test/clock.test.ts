import { describe, expect, it } from 'vitest';
import { Clock } from '../src/astro/clock';
import { LONDON, toAltAz } from '../src/astro/horizon';
import { horizonAt } from '../src/astro/sky';
import { STARS } from '../src/astro/stars';

const NOW = new Date('2026-12-24T22:00:00Z');
const clock = () => new Clock(() => NOW);

describe('the clock', () => {
  it('shows now until it is moved', () => {
    expect(clock().live).toBe(true);
    expect(clock().date).toEqual(NOW);
  });

  it('plays to the end of the span and stops there', () => {
    const c = clock();
    c.play();
    for (let i = 0; i < 60 * 30; i++) c.tick(1 / 60);
    expect(c.playing).toBe(false);
    expect(c.offset).toBe(183);
  });

  it('comes to rest on a whole star day', () => {
    const c = clock();
    c.scrub(10.4);
    c.release();
    for (let i = 0; i < 120; i++) c.tick(1 / 60);
    expect(c.offset).toBe(10);
  });

  it('really does bring the stars back to the same place', () => {
    const c = clock();
    const before = toAltAz(STARS[0].direction, horizonAt(c.date, LONDON));
    c.scrub(100);
    const after = toAltAz(STARS[0].direction, horizonAt(c.date, LONDON));
    expect(after.altitude).toBeCloseTo(before.altitude, 1);
    expect(after.azimuth).toBeCloseTo(before.azimuth, 1);
  });

  it('keeps to the scrubber, which can start before a chosen moment', () => {
    const c = clock();
    c.jumpTo(new Date('2027-01-10T03:00:00Z'), 40);
    c.scrub(-400);
    expect(c.offset).toBe(-40);
    c.scrub(400);
    expect(c.offset).toBe(143);
  });

  it('returns to now', () => {
    const c = clock();
    c.scrub(50);
    c.goLive();
    expect(c.live).toBe(true);
    expect(c.date).toEqual(NOW);
  });

  it('keeps the shown day inside the scrubber when the span changes', () => {
    const c = clock();
    c.scrub(150);
    c.nextSpan(); // 2 years
    c.nextSpan(); // 30 days
    expect(c.offset).toBeGreaterThanOrEqual(c.from);
    expect(c.offset).toBeLessThanOrEqual(c.to);
  });
});
