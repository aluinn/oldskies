import { toAltAz, type HorizonFrame } from './horizon';
import type { Planet } from './planets';
import type { Sky } from './sky';
import type { Vec3 } from './vec';

export type Landmark = 'Moon' | Planet;

/** The planets from brightest to faintest. Mercury is too low and brief to steer by. */
const BRIGHT: Planet[] = ['Venus', 'Jupiter', 'Mars', 'Saturn'];

export const landmarkDirection = (sky: Sky, landmark: Landmark): Vec3 =>
  landmark === 'Moon' ? sky.toMoon : sky.earthToPlanet[landmark];

/**
 * Something bright to line the phone up with: the Moon if it is up, otherwise the brightest
 * planet that is. Never the Sun, because nobody should be told to look at it.
 */
export function findLandmark(sky: Sky, frame: HorizonFrame): Landmark | null {
  const height = (landmark: Landmark) => toAltAz(landmarkDirection(sky, landmark), frame).altitude;
  if (height('Moon') > 5) return 'Moon';
  return BRIGHT.find((planet) => height(planet) > 10) ?? null;
}
