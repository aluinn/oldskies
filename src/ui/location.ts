import { LONDON, type Place } from '../astro/horizon';

export type LocationResult = { place: Place; found: boolean };

/**
 * Ask the phone where it is. The answer is used here, on the device, and never stored or sent.
 * If it is refused, missing or slow, use London.
 */
export function findPlace(geolocation: Geolocation | undefined = globalThis.navigator?.geolocation): Promise<LocationResult> {
  const london: LocationResult = { place: LONDON, found: false };
  if (!geolocation) return Promise.resolve(london);
  return new Promise((resolve) => {
    geolocation.getCurrentPosition(
      ({ coords }) =>
        resolve({
          place: { latitude: coords.latitude, longitude: coords.longitude, name: 'Your location' },
          found: true,
        }),
      () => resolve(london),
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 3_600_000 },
    );
  });
}
