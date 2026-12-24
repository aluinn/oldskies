import { GeoMoon, Observer, ObserverVector, Vector } from 'astronomy-engine';
import type { AstroTime } from 'astronomy-engine';
import type { Place } from './horizon';
import { earthToSun, toEcliptic } from './positions';
import { degreesBetween, sub, type Vec3 } from './vec';

/**
 * Where the Moon is from a place on the ground. The Moon is so close that standing in London
 * or in Sydney shifts it by up to two of its own widths, so the place matters here.
 */
export function placeToMoon(time: AstroTime, place: Place): Vec3 {
  const observer = new Observer(place.latitude, place.longitude, 0);
  const v = sub(GeoMoon(time), ObserverVector(time, observer, false));
  return toEcliptic(new Vector(v.x, v.y, v.z, time));
}

/** How much of the Moon's face is lit, from 0 (new) to 1 (full). */
export function moonLitFraction(time: AstroTime, place: Place): number {
  const fromSun = degreesBetween(placeToMoon(time, place), earthToSun(time));
  return (1 - Math.cos((fromSun * Math.PI) / 180)) / 2;
}
