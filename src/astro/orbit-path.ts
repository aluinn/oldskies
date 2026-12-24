import { MakeTime } from 'astronomy-engine';
import { ORBIT_DAYS, type Planet } from './planets';
import { earthToSun, sunToPlanet } from './positions';
import { add, cross, length, normalize, scale, ZERO, type Vec3 } from './vec';

const DAY = 86_400_000;
const FULL_TURN = Math.PI * 2;

/**
 * The true path one arrow traces in one trip round, taken from modern positions. It is slightly
 * squashed and off-centre, which is why the app also draws a faint ideal circle.
 */
export interface OrbitPath {
  points: Vec3[];
  /** How far round each point is, from 0 to 1. The last point closes the loop. */
  along: number[];
  /** A perfect circle of the same average size, centred on the arrow's tail. */
  ideal: Vec3[];
  averageRadius: number;
}

/** 'Year' is the path of the earth→sun arrow. A planet's is the path of its sun→planet arrow. */
export function orbitPath(body: Planet | 'Year', around: Date, count = 240): OrbitPath {
  const period = ORBIT_DAYS[body === 'Year' ? 'Earth' : body] * DAY;
  const start = around.getTime() - period / 2;
  const points = Array.from({ length: count }, (_, i) => {
    const time = MakeTime(new Date(start + (i / count) * period));
    return body === 'Year' ? earthToSun(time) : sunToPlanet(body, time);
  });

  const along = points.map((point) => angleBetween(points[0], point));
  points.push(points[0]);
  along.push(1);

  const averageRadius = points.reduce((sum, p) => sum + length(p), 0) / points.length;
  let axis = ZERO;
  for (let i = 1; i < points.length; i++) axis = add(axis, cross(points[i - 1], points[i]));
  const normal = normalize(axis);
  const across = normalize(cross(normal, points[0]));
  const outwards = cross(across, normal);
  const ideal = along.map((_, i) => {
    const angle = (i / count) * FULL_TURN;
    return add(
      scale(outwards, Math.cos(angle) * averageRadius),
      scale(across, Math.sin(angle) * averageRadius),
    );
  });
  return { points, along, ideal, averageRadius };
}

/** How far round from one direction to another, seen from above, as a share of a full turn. */
export function angleBetween(from: Vec3, to: Vec3): number {
  const angle = Math.atan2(to.y, to.x) - Math.atan2(from.y, from.x);
  return (((angle / FULL_TURN) % 1) + 1) % 1;
}
