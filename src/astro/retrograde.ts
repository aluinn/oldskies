import { Body, MakeTime, Observer, SearchHourAngle } from 'astronomy-engine';
import type { Place } from './horizon';
import type { Planet } from './planets';
import { earthToPlanet } from './positions';

const DAY = 86_400_000;

function longitude(planet: Planet, when: number): number {
  const v = earthToPlanet(planet, MakeTime(new Date(when)));
  return (Math.atan2(v.y, v.x) * 180) / Math.PI;
}

/**
 * How fast the planet moves against the stars along the ecliptic, degrees per day.
 * Negative means it is going backwards.
 */
export function dailyMotion(planet: Planet, date: Date): number {
  const half = DAY / 4;
  const change = longitude(planet, date.getTime() + half) - longitude(planet, date.getTime() - half);
  return (((change + 540) % 360) - 180) * 2;
}

export interface Interval {
  start: Date;
  end: Date;
}

/** When the planet goes backwards between two dates. Intervals are cut off at the ends. */
export function backwardIntervals(planet: Planet, from: Date, to: Date, step = 2): Interval[] {
  const isBackward = (when: number) => dailyMotion(planet, new Date(when)) < 0;
  const turning = (before: number, after: number): Date => {
    const was = isBackward(before);
    while (after - before > DAY / 100) {
      const middle = (before + after) / 2;
      if (isBackward(middle) === was) before = middle;
      else after = middle;
    }
    return new Date(after);
  };

  const found: Interval[] = [];
  let backward = isBackward(from.getTime());
  let start = from;
  for (let t = from.getTime(); t < to.getTime(); t += step * DAY) {
    const next = Math.min(t + step * DAY, to.getTime());
    if (isBackward(next) === backward) continue;
    const turn = turning(t, next);
    if (backward) found.push({ start, end: turn });
    else start = turn;
    backward = !backward;
  }
  if (backward) found.push({ start, end: to });
  return found;
}

/** The first time after `from` that the planet is at its highest over a place. */
export function highestAfter(planet: Planet, from: Date, place: Place): Date {
  const observer = new Observer(place.latitude, place.longitude, 0);
  return SearchHourAngle(Body[planet], observer, 0, from, 1).time.date;
}

/** The night Mars stops and turns back, from docs/geometry.md. */
export const MARS_TURNS_BACK = { year: 2027, month: 0, day: 10 };
