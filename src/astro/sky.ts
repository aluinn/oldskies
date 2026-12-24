import { MakeTime } from 'astronomy-engine';
import { horizonFrame, type HorizonFrame, type Place } from './horizon';
import { placeToMoon } from './moon';
import { PLANETS, type Planet } from './planets';
import { earthToSun, sunToPlanet } from './positions';
import { add, type Vec3 } from './vec';

/** Everything overhead at one moment. */
export interface Sky {
  earthToSun: Vec3;
  sunToPlanet: Record<Planet, Vec3>;
  earthToPlanet: Record<Planet, Vec3>;
  toMoon: Vec3;
}

export function skyAt(date: Date, place: Place): Sky {
  const time = MakeTime(date);
  const sun = earthToSun(time);
  const fromSun = {} as Record<Planet, Vec3>;
  const fromEarth = {} as Record<Planet, Vec3>;
  for (const planet of PLANETS) {
    fromSun[planet] = sunToPlanet(planet, time);
    fromEarth[planet] = add(sun, fromSun[planet]);
  }
  return { earthToSun: sun, sunToPlanet: fromSun, earthToPlanet: fromEarth, toMoon: placeToMoon(time, place) };
}

export const horizonAt = (date: Date, place: Place): HorizonFrame => horizonFrame(MakeTime(date), place);
