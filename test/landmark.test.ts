import { describe, expect, it } from 'vitest';
import { LONDON } from '../src/astro/horizon';
import { findLandmark } from '../src/astro/landmark';
import { horizonAt, skyAt } from '../src/astro/sky';

const landmark = (when: string) => {
  const date = new Date(when);
  return findLandmark(skyAt(date, LONDON), horizonAt(date, LONDON));
};

describe('choosing something to line up with', () => {
  it('uses the Moon when it is up', () => {
    // JPL has the Moon 32 degrees up at Greenwich at this moment.
    expect(landmark('2027-01-18T00:00:00Z')).toBe('Moon');
  });

  it('uses a bright planet when the Moon is down', () => {
    // JPL has the Moon below the horizon, Venus only 8 degrees up, and Jupiter 46 degrees up.
    expect(landmark('2027-06-18T18:00:00Z')).toBe('Jupiter');
  });
});
