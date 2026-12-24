import { ORBIT_DAYS } from './planets';
import type { OrbitPath } from './orbit-path';
import { add, cross, dot, normalize, scale, ZERO, type Vec3 } from './vec';

/** The extra turn of Mercury's orbit that Newton's theory leaves over, from docs/history.md. */
export const MERCURY_ARCSECONDS_PER_CENTURY = 43;
/** How much faster than life the app turns Mercury's orbit. Shown on screen. */
export const MERCURY_EXAGGERATION = 100_000;

const ARCSECOND = Math.PI / 180 / 3600;

/** How far Mercury's orbit is drawn to turn in each trip round the Sun, in radians. */
export function drawnTurnPerOrbit(): number {
  const orbits = (100 * 365.25) / ORBIT_DAYS.Mercury;
  return (MERCURY_ARCSECONDS_PER_CENTURY / orbits) * ARCSECOND * MERCURY_EXAGGERATION;
}

/** The direction an orbit turns about: straight out of its own plane. */
export function axisOf(path: OrbitPath): Vec3 {
  let sum = ZERO;
  for (let i = 1; i < path.points.length; i++) sum = add(sum, cross(path.points[i - 1], path.points[i]));
  return normalize(sum);
}

/** Turn a point about an axis through the Sun. */
export function turnAbout(point: Vec3, axis: Vec3, angle: number): Vec3 {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return add(add(scale(point, c), scale(cross(axis, point), s)), scale(axis, dot(axis, point) * (1 - c)));
}

/**
 * The size of the Sun's true effect on lengths near it: about 1.5 km, half its Schwarzschild
 * radius. Written in astronomical units.
 */
const SUN_BEND = 1.4766 / 149_597_870.7;

/** How many times too strongly the grid is bent, given the drawn bend in astronomical units. */
export function gridExaggeration(drawnBend: number): number {
  const exact = drawnBend / SUN_BEND;
  const step = 10 ** Math.floor(Math.log10(exact));
  return Math.round(exact / step) * step;
}
