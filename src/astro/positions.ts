import { Body, HelioVector, RotateVector, Rotation_EQJ_ECL, Vector } from 'astronomy-engine';
import type { AstroTime } from 'astronomy-engine';
import type { Planet } from './planets';
import { add, scale, vec, type Vec3 } from './vec';

/**
 * The two arrows from docs/geometry.md. All positions use one fixed frame: the plane of
 * Earth's orbit (ecliptic, J2000), distances in astronomical units, z towards the north pole
 * of that plane.
 */
const TO_ECLIPTIC = Rotation_EQJ_ECL();

export function toEcliptic(equatorial: Vector): Vec3 {
  const v = RotateVector(TO_ECLIPTIC, equatorial);
  return vec(v.x, v.y, v.z);
}

export const sunToPlanet = (planet: Planet, time: AstroTime): Vec3 =>
  toEcliptic(HelioVector(Body[planet], time));

export const earthToSun = (time: AstroTime): Vec3 =>
  scale(toEcliptic(HelioVector(Body.Earth, time)), -1);

/** Where the planet is seen from Earth. This one sum decides every planet's place on screen. */
export const earthToPlanet = (planet: Planet, time: AstroTime): Vec3 =>
  add(earthToSun(time), sunToPlanet(planet, time));
