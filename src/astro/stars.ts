import rows from '../data/stars.json';
import { vec, type Vec3 } from './vec';

export interface Star {
  /** Direction in the ecliptic frame. Stars are too far away for their distance to matter. */
  direction: Vec3;
  /** Smaller is brighter. The faintest star here is magnitude 5. */
  magnitude: number;
  /** Colour index: below 0 is blue-white, above 1.5 is orange. */
  colour: number;
  name?: string;
}

const RADIANS = Math.PI / 180;
// The tilt between Earth's equator and its orbit, J2000.
const TILT = 23.4392911 * RADIANS;

export function starDirection(rightAscension: number, declination: number): Vec3 {
  const ra = rightAscension * RADIANS;
  const dec = declination * RADIANS;
  const x = Math.cos(dec) * Math.cos(ra);
  const y = Math.cos(dec) * Math.sin(ra);
  const z = Math.sin(dec);
  return vec(x, y * Math.cos(TILT) + z * Math.sin(TILT), z * Math.cos(TILT) - y * Math.sin(TILT));
}

export const STARS: Star[] = (rows as [number, number, number, number, string?][]).map(
  ([ra, dec, magnitude, colour, name]) => ({
    direction: starDirection(ra, dec),
    magnitude,
    colour,
    name,
  }),
);
