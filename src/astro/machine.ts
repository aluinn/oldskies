import { isInner, type Planet } from './planets';
import { add, lerp, scale, ZERO, type Vec3 } from './vec';

export interface Arrow {
  tail: Vec3;
  head: Vec3;
}

/** A circle that carries something round, and how far it has been turned about the pole. */
export interface Circle {
  centre: Vec3;
  turn: number;
}

/**
 * One planet's machinery, with Earth at the origin.
 *
 * There are only two arrows, earth→sun and sun→planet, and each always keeps its own length
 * and direction. Ptolemy lays them end to end one way round, Copernicus the other. The circles
 * are the paths those arrows trace.
 */
export interface Machine {
  /** The earth→sun arrow, which goes round once a year. */
  yearArrow: Arrow;
  /** The sun→planet arrow, which goes round once in the planet's own time. */
  planetArrow: Arrow;
  yearCircle: Circle;
  planetCircle: Circle;
  /** The end of the two arrows. This never moves as the machine is rebuilt. */
  planet: Vec3;
}

/** toCopernicus: 0 is Ptolemy's machine, 1 is Copernicus's, and between them is the swipe. */
export function buildMachine(
  planet: Planet,
  earthToSun: Vec3,
  sunToPlanet: Vec3,
  toCopernicus: number,
): Machine {
  const t = toCopernicus;
  const from = (tail: Vec3, arrow: Vec3): Arrow => ({ tail, head: add(tail, arrow) });
  // A circle carries its arrow's head in Ptolemy. In Copernicus the year circle is Earth's
  // orbit and carries the tail instead, so it turns half way round as it slides over.
  const turn = Math.PI * t;

  if (isInner(planet)) {
    // Mercury and Venus: the big circle already carries the yearly motion, so the arrows are in
    // Copernicus's order from the start. Only the big circle moves, to become Earth's orbit.
    const yearArrow = from(ZERO, earthToSun);
    const planetArrow = from(earthToSun, sunToPlanet);
    return {
      yearArrow,
      planetArrow,
      yearCircle: { centre: scale(earthToSun, t), turn },
      planetCircle: { centre: earthToSun, turn: 0 },
      planet: planetArrow.head,
    };
  }

  // Mars, Jupiter and Saturn: the two arrows change places, sliding without turning.
  const planetArrow = from(scale(earthToSun, t), sunToPlanet);
  const yearArrow = from(scale(sunToPlanet, 1 - t), earthToSun);
  return {
    yearArrow,
    planetArrow,
    yearCircle: { centre: lerp(sunToPlanet, earthToSun, t), turn },
    planetCircle: { centre: scale(earthToSun, t), turn: 0 },
    planet: add(earthToSun, sunToPlanet),
  };
}
