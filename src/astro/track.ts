import { MakeTime } from 'astronomy-engine';
import { STAR_DAY } from './clock';
import type { Planet } from './planets';
import { earthToSun, sunToPlanet } from './positions';
import { add, type Vec3 } from './vec';

export interface TrackPoint {
  day: number;
  earthToSun: Vec3;
  sunToPlanet: Vec3;
  earthToPlanet: Vec3;
}

/**
 * Where a planet is on each star day around a fixed moment. Days are worked out once and kept,
 * so a trail can slide along without repeating the sums.
 */
export class Track {
  private readonly known = new Map<number, TrackPoint>();

  constructor(
    readonly planet: Planet,
    readonly anchor: Date,
  ) {}

  at(day: number): TrackPoint {
    let point = this.known.get(day);
    if (!point) {
      const time = MakeTime(new Date(this.anchor.getTime() + day * STAR_DAY * 86_400_000));
      const sun = earthToSun(time);
      const planet = sunToPlanet(this.planet, time);
      point = { day, earthToSun: sun, sunToPlanet: planet, earthToPlanet: add(sun, planet) };
      this.known.set(day, point);
    }
    return point;
  }

  /** Every whole star day from one day to another. */
  between(from: number, to: number): TrackPoint[] {
    const first = Math.ceil(from);
    const count = Math.max(0, Math.floor(to) - first + 1);
    return Array.from({ length: count }, (_, i) => this.at(first + i));
  }
}
