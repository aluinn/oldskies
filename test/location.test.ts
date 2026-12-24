import { describe, expect, it } from 'vitest';
import { LONDON } from '../src/astro/horizon';
import { findPlace } from '../src/ui/location';

const fake = (respond: Geolocation['getCurrentPosition']) =>
  ({ getCurrentPosition: respond }) as unknown as Geolocation;

describe('finding where you are', () => {
  it('uses the phone when it answers', async () => {
    const result = await findPlace(
      fake((ok) => ok({ coords: { latitude: -33.9, longitude: 151.2 } } as GeolocationPosition)),
    );
    expect(result).toEqual({
      place: { latitude: -33.9, longitude: 151.2, name: 'Your location' },
      found: true,
    });
  });

  it('falls back to London when refused', async () => {
    const result = await findPlace(fake((_ok, no) => no?.({ code: 1 } as GeolocationPositionError)));
    expect(result).toEqual({ place: LONDON, found: false });
  });

  it('falls back to London when the browser has no location at all', async () => {
    expect((await findPlace(undefined)).place).toBe(LONDON);
  });
});
