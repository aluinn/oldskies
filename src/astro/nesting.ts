import type { Planet } from './planets';

/** Average distance from the Sun and how far from a circle, for working out nearest and farthest. */
const ORBIT: Record<Planet, [size: number, squash: number]> = {
  Mercury: [0.387, 0.206],
  Venus: [0.723, 0.007],
  Mars: [1.524, 0.093],
  Jupiter: [5.203, 0.048],
  Saturn: [9.537, 0.054],
};
const EARTH_NEAR = 0.983;
const EARTH_FAR = 1.017;

export interface Reach {
  nearest: number;
  farthest: number;
}

/** The closest and farthest each body gets to Earth, in astronomical units. */
export function reach(body: Planet | 'Sun'): Reach {
  if (body === 'Sun') return { nearest: EARTH_NEAR, farthest: EARTH_FAR };
  const [size, squash] = ORBIT[body];
  const near = size * (1 - squash);
  const far = size * (1 + squash);
  return {
    nearest: size > 1 ? near - EARTH_FAR : EARTH_NEAR - far,
    farthest: far + EARTH_FAR,
  };
}

/** Ptolemy's order outwards from Earth. The Sun sits between Venus and Mars. */
const ORDER: (Planet | 'Sun')[] = ['Mercury', 'Venus', 'Sun', 'Mars', 'Jupiter', 'Saturn'];

/**
 * Ptolemy's method fixes the shape of each planet's machine but not its size, so each one can
 * be scaled until it just fits outside the one before. Scaling a machine about Earth cannot
 * move its planet on the sky.
 */
const NESTED = (() => {
  const sizes = {} as Record<Planet | 'Sun', number>;
  let filled = 0.05;
  for (const body of ORDER) {
    const { nearest, farthest } = reach(body);
    sizes[body] = filled / nearest;
    filled = farthest * sizes[body];
  }
  return sizes;
})();

/**
 * How large to draw a body's machine. The planet being watched is always drawn at true size, so
 * it never moves. The others go from their nested size to true size as Ptolemy becomes Copernicus.
 */
export function drawnSize(body: Planet | 'Sun', watched: Planet, toCopernicus: number): number {
  const nested = NESTED[body] / NESTED[watched];
  return nested ** (1 - toCopernicus);
}
