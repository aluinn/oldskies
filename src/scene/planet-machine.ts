import { Group } from 'three';
import { buildMachine, type Machine } from '../astro/machine';
import { angleBetween, orbitPath, type OrbitPath } from '../astro/orbit-path';
import { isInner, type Planet } from '../astro/planets';
import { pullArrows, pullFits, sunPull } from '../astro/pull';
import { add, length, scale, sub, type Vec3 } from '../astro/vec';
import { ArrowLine } from './arrow';
import { Marker } from './marker';
import type { NamedRing } from './ring-label';
import { Rails } from './rails';
import { Ring } from './ring';

export interface MachineLook {
  toCopernicus: number;
  /** The two lines turn into two pulls, and then the pulls shrink away. */
  toNewton: number;
  toEinstein: number;
  /** Scene units per astronomical unit, for this planet. */
  size: number;
  alpha: number;
  /** How much of the circles has been drawn, from 0 to 1. */
  drawn: number;
  nearby: number;
  /** 0 on the ground, 1 seen from above. */
  lift: number;
  /** False for the planets in the background, which are drawn lightly and without arrows. */
  watched: boolean;
}

const YEAR = 86_400_000 * 365;
const FAN = 12;

/** The circles and arrows that carry one planet, turning from Ptolemy's into Copernicus's. */
export class PlanetMachine {
  readonly object = new Group();
  machine: Machine | null = null;
  private readonly yearRing = new Ring();
  private readonly planetRing = new Ring();
  private readonly yearIdeal = new Ring(true);
  private readonly planetIdeal = new Ring(true);
  private readonly yearArrow = new ArrowLine();
  private readonly planetArrow = new ArrowLine();
  private readonly pivot = new Marker('ring', 3.2);
  private readonly rails = new Rails();
  /** The pull at evenly spaced times round the orbit, so you can see it grow and shrink. */
  private readonly fan = Array.from({ length: FAN }, () => new ArrowLine(0.6));
  private paths: { year: OrbitPath; planet: OrbitPath; around: number } | null = null;

  constructor(readonly planet: Planet) {
    this.object.add(
      this.yearIdeal.object,
      this.planetIdeal.object,
      this.yearRing.object,
      this.planetRing.object,
      this.yearArrow.object,
      this.planetArrow.object,
      this.pivot.object,
      this.rails.object,
      ...this.fan.map((arrow) => arrow.object),
    );
  }

  private fanOut(at: (v: Vec3) => Vec3, alpha: number, nearby: number): void {
    const { points } = this.paths!.planet;
    const { planetCircle, planet } = this.machine!;
    this.fan.forEach((arrow, i) => {
      const out = points[Math.round((i / FAN) * (points.length - 1))];
      const on = add(planetCircle.centre, out);
      // Leave out the one that would lie on top of the planet's own arrow.
      const clear = Math.min(1, Math.max(0, (length(sub(on, planet)) / length(out)) * 5 - 0.6));
      arrow.place(at(on), at(add(on, sunPull(out, this.planet))), alpha * clear, nearby);
    });
  }

  /** Orbits change so slowly that one tracing is good for years. */
  private trace(date: Date): { year: OrbitPath; planet: OrbitPath } {
    if (!this.paths || Math.abs(date.getTime() - this.paths.around) > 2 * YEAR) {
      const year = orbitPath('Year', date);
      const planet = orbitPath(this.planet, date);
      this.paths = { year, planet, around: date.getTime() };
      this.yearRing.trace(year.points, year.along);
      this.yearIdeal.trace(year.ideal, year.along.map((_, i) => i / (year.along.length - 1)));
      this.planetRing.trace(planet.points, planet.along);
      this.planetIdeal.trace(planet.ideal, planet.along.map((_, i) => i / (planet.along.length - 1)));
    }
    return this.paths;
  }

  /** The names of the two circles, for the view that is mostly showing. */
  names(look: MachineLook): NamedRing[] {
    if (!this.machine || !this.paths) return [];
    const { yearCircle, planetCircle } = this.machine;
    const inner = isInner(this.planet);
    const turning = this.planet === 'Mercury' && look.toEinstein > 0.5;
    const [year, planet] =
      look.toCopernicus > 0.5
        ? ["Earth's orbit", `${this.planet}'s ${turning ? 'turning ' : ''}orbit`]
        : [inner ? 'deferent' : 'epicycle', inner ? 'epicycle' : 'deferent'];
    const at = (v: Vec3) => scale(v, look.size);
    return [
      { role: 'year', name: year, points: this.paths.year.points, centre: at(yearCircle.centre), turn: yearCircle.turn, size: look.size, across: 0.76 },
      { role: 'planet', name: planet, points: this.paths.planet.points, centre: at(planetCircle.centre), turn: planetCircle.turn, size: look.size, across: 0.08, below: true },
    ];
  }

  update(date: Date, earthToSun: Vec3, sunToPlanet: Vec3, look: MachineLook): void {
    this.object.visible = look.alpha > 0.004;
    if (!this.object.visible) return;
    const { toCopernicus, toNewton, toEinstein, size, alpha, drawn, nearby, watched } = look;
    const paths = this.trace(date);
    const machine = buildMachine(this.planet, earthToSun, sunToPlanet, toCopernicus);
    this.machine = machine;
    const inner = isInner(this.planet);

    const year = angleBetween(paths.year.points[0], earthToSun);
    const planet = angleBetween(paths.planet.points[0], sunToPlanet);
    // On Ptolemy's small circle the marks travel with the planet, so you can see it turn.
    const small = 1 - toCopernicus;
    const weight = watched ? 1 : 0.35;
    const yearLook = { alpha, drawn, nearby, weight, carried: year, turning: inner ? 0 : small };
    const planetLook = { alpha, drawn, nearby, weight, carried: planet, turning: inner ? small : 0 };
    const { yearCircle, planetCircle } = machine;
    const at = (v: Vec3) => scale(v, size);
    this.yearRing.place(at(yearCircle.centre), yearCircle.turn, size, yearLook);
    this.planetRing.place(at(planetCircle.centre), planetCircle.turn, size, planetLook);
    // Perfect circles were the ideal until Kepler, so they fade as Newton arrives.
    const ideal = watched ? alpha * 0.6 * (1 - toNewton) : 0;
    this.yearIdeal.place(at(yearCircle.centre), yearCircle.turn, size, { ...yearLook, alpha: ideal });
    this.planetIdeal.place(at(planetCircle.centre), planetCircle.turn, size, { ...planetLook, alpha: ideal });

    const arms = watched ? alpha * Math.max(0, drawn * 2 - 1) * (1 - toEinstein) : 0;
    const arrows = pullArrows(machine, this.planet, toNewton, toEinstein);
    const earthFits = pullFits(scale(earthToSun, -1), this.planet);
    this.yearArrow.place(at(arrows.earth.tail), at(arrows.earth.head), arms * (earthFits ? 1 : 1 - toNewton), nearby);
    this.planetArrow.place(at(arrows.planet.tail), at(arrows.planet.head), arms, nearby);
    // The rails are only there while the arrows slide. Mercury's and Venus's arrows never do.
    const sliding = inner ? 0 : Math.sin(Math.PI * toCopernicus);
    this.rails.place(earthToSun, sunToPlanet, size, arms * sliding, nearby);
    this.fanOut(at, arms * Math.max(0, toNewton * 2 - 1) * look.lift * 0.4, nearby);
    // The pivot the small circle turns on. In Copernicus the Sun takes its place.
    const pivot = inner ? planetCircle.centre : yearCircle.centre;
    this.pivot.place(at(pivot), arms * small * (length(pivot) > 0 ? 1 : 0));
  }
}
