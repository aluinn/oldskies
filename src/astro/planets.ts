/** The five planets you can see without a telescope, in order from the Sun. */
export const PLANETS = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'] as const;
export type Planet = (typeof PLANETS)[number];

/** Closer to the Sun than Earth is. */
export const isInner = (planet: Planet): boolean => planet === 'Mercury' || planet === 'Venus';

/** Days to go once round the Sun. */
export const ORBIT_DAYS: Record<Planet | 'Earth', number> = {
  Mercury: 87.969,
  Venus: 224.701,
  Earth: 365.256,
  Mars: 686.98,
  Jupiter: 4332.589,
  Saturn: 10759.22,
};
