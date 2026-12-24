import type { Arrow, Machine } from './machine';
import type { Planet } from './planets';
import { add, dot, lerp, normalize, scale, sub, type Vec3 } from './vec';

/**
 * How long to draw a pull of strength 1 (the Sun's pull at Earth's distance), in astronomical
 * units. One scale is used for every arrow in a picture, chosen so the watched planet's own
 * arrow is easy to see.
 */
const ARROW_SCALE: Record<Planet, number> = {
  Mercury: 0.016,
  Venus: 0.12,
  Mars: 0.71,
  Jupiter: 42,
  Saturn: 260,
};

/** The Sun's pull on something, as an arrow towards the Sun. It falls as the square of distance. */
export function sunPull(fromSun: Vec3, watched: Planet): Vec3 {
  const strength = 1 / dot(fromSun, fromSun);
  return scale(normalize(fromSun), -strength * ARROW_SCALE[watched]);
}

/** An arrow that would reach past the Sun does not fit in the picture, so it is left out. */
export const pullFits = (fromSun: Vec3, watched: Planet): boolean => {
  const pull = sunPull(fromSun, watched);
  return dot(pull, pull) < 0.81 * dot(fromSun, fromSun);
};

const between = (a: Arrow, b: Arrow, t: number): Arrow => ({
  tail: lerp(a.tail, b.tail, t),
  head: lerp(a.head, b.head, t),
});

/**
 * Turn Copernicus's two lines into Newton's two pulls. The line from the Sun to the planet
 * shrinks back to the planet and grows again as a pull towards the Sun. Earth gets one too.
 * Then, for Einstein, both shrink to nothing.
 */
export function pullArrows(machine: Machine, watched: Planet, toNewton: number, toEinstein: number) {
  const sun = machine.yearArrow.head;
  const kept = 1 - toEinstein;
  const onPlanet = scale(sunPull(sub(machine.planet, sun), watched), kept);
  const onEarth = scale(sunPull(scale(sun, -1), watched), kept);
  const earth = machine.yearArrow.tail;
  return {
    planet: between(machine.planetArrow, { tail: machine.planet, head: add(machine.planet, onPlanet) }, toNewton),
    earth: between(machine.yearArrow, { tail: earth, head: add(earth, onEarth) }, toNewton),
  };
}
