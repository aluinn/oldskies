import { Group } from 'three';
import { drawnSize, reach } from '../astro/nesting';
import { angleBetween, orbitPath, type OrbitPath } from '../astro/orbit-path';
import { PLANETS, type Planet } from '../astro/planets';
import type { Sky } from '../astro/sky';
import type { TrackPoint } from '../astro/track';
import { add, length, normalize, scale, ZERO, type Vec3 } from '../astro/vec';
import { Marker } from './marker';
import { PLANET_COLOUR } from './planet-dots';
import { Ring } from './ring';
import { SKY_RADIUS } from './shared';
import { TrailLine } from './trail-line';

export interface OverviewLook {
  watched: Planet;
  toCopernicus: number;
  toEinstein: number;
  /** Scene units per astronomical unit. */
  size: number;
  /** 0 on the ground, 1 pulled back. */
  lift: number;
  /** How much machinery is showing. */
  machine: number;
  /** Below 1, everything but the watched planet, the Sun and Earth is drawn more faintly. */
  stepBack: number;
  nearby: number;
  /** Whole days around now, and which one is now, for the path through space. */
  track: TrackPoint[];
  today: number;
}

/** Things you can only see from above: the bodies themselves, and the line of sight. */
export class Overview {
  readonly object = new Group();
  /** Where each body is drawn, for its name. Missing when it is not showing. */
  readonly spots = new Map<string, { at: Vec3; alpha: number }>();
  private readonly belt = new TrailLine(130, '#76858c', 1, true);
  private readonly sight = new TrailLine(24, '#f3efe4', 1.3, true);
  private readonly loop = new TrailLine(460, '#ffb48c', 1.4);
  private readonly sunRing = new Ring();
  private readonly earth = new Marker('disc', 5, '#8fb3c4');
  private readonly sun = new Marker('rayed', 6.5, '#ffe7b0');
  private readonly bodies = PLANETS.map((planet) => new Marker('disc', 3.6, PLANET_COLOUR[planet]));
  private yearPath: OrbitPath | null = null;

  constructor() {
    this.belt.ribbon.fill(121, (i, set) => {
      const angle = (i / 120) * Math.PI * 2;
      set(Math.cos(angle) * SKY_RADIUS, Math.sin(angle) * SKY_RADIUS, 0, i / 120);
    });
    this.object.add(
      this.belt.object,
      this.sunRing.object,
      this.loop.object,
      this.sight.object,
      this.earth.object,
      this.sun.object,
      ...this.bodies.map((body) => body.object),
    );
  }

  update(sky: Sky, date: Date, look: OverviewLook): void {
    this.object.visible = look.lift > 0.002;
    this.spots.clear();
    if (!this.object.visible) return;
    const { lift, machine, toCopernicus, nearby, watched, size } = look;
    // Nothing is drawn round your own head: these arrive once you have left the ground.
    const up = Math.max(0, Math.min(1, (lift - 0.12) / 0.5));

    this.belt.style(up * 0.55, 1, 1, nearby);
    this.show('Earth', this.earth, ZERO, up);
    this.drawSight(sky.earthToPlanet[watched], size, up, nearby);
    // For Einstein it would cover Mercury's turning orbit.
    this.drawLoop(sky.earthToSun, look, up * machine * (1 - look.toEinstein));

    const sunSize = size * drawnSize('Sun', watched, toCopernicus);
    const sunAt = scale(sky.earthToSun, sunSize);
    this.show('Sun', this.sun, sunAt, up * machine * insideSky(sunAt));
    this.drawSunRing(sky.earthToSun, date, sunSize, look, up * machine * look.stepBack);
    PLANETS.forEach((planet, i) => {
      const at = scale(sky.earthToPlanet[planet], size * drawnSize(planet, watched, toCopernicus));
      const strength = planet === watched ? 1 : 0.75 * look.stepBack;
      this.show(planet, this.bodies[i], at, up * machine * strength * roomFor(planet, watched, size, toCopernicus));
    });
  }

  private show(name: string, marker: Marker, at: Vec3, alpha: number): void {
    marker.place(at, alpha);
    if (alpha > 0.01) this.spots.set(name, { at, alpha });
  }

  /** From your eye, through the planet, to the dot you see. Solid as far as the planet. */
  private drawSight(toPlanet: Vec3, size: number, alpha: number, nearby: number): void {
    const direction = normalize(toPlanet);
    this.sight.ribbon.fill(21, (i, set) => {
      const p = scale(direction, (i / 20) * SKY_RADIUS);
      set(p.x, p.y, p.z, i / 20);
    });
    this.sight.style(alpha * 0.8, (length(toPlanet) * size) / SKY_RADIUS, 46, nearby);
  }

  /**
   * The planet's path through space. Measured from a still Earth it loops. As Ptolemy becomes
   * Copernicus the yearly part is taken out of it, and the very same path opens into an orbit.
   */
  private drawLoop(sunNow: Vec3, look: OverviewLook, alpha: number): void {
    const { track, today, toCopernicus: t, size, nearby } = look;
    const first = track[0]?.day ?? 0;
    const span = Math.max(1, (track[track.length - 1]?.day ?? 0) - first);
    this.loop.ribbon.fill(track.length, (i, set) => {
      const { day, earthToSun, sunToPlanet } = track[i];
      const year = add(scale(earthToSun, 1 - t), scale(sunNow, t));
      const p = scale(add(sunToPlanet, year), size);
      set(p.x, p.y, p.z, (day - first) / span);
    });
    this.loop.style(alpha, (today - first) / span, span / 5, nearby);
  }

  /** The Sun's own circle round Earth in Ptolemy. It too becomes Earth's orbit. */
  private drawSunRing(sun: Vec3, date: Date, size: number, look: OverviewLook, alpha: number): void {
    if (!this.yearPath) {
      this.yearPath = orbitPath('Year', date);
      this.sunRing.trace(this.yearPath.points, this.yearPath.along);
    }
    const { toCopernicus, nearby } = look;
    this.sunRing.place(scale(sun, toCopernicus * size), Math.PI * toCopernicus, size, {
      alpha: alpha * 0.7,
      drawn: 1,
      carried: angleBetween(this.yearPath.points[0], sun),
      turning: 0,
      nearby,
      weight: 0.35,
    });
  }
}

const clamp = (x: number): number => Math.max(0, Math.min(1, x));

/** The sky is drawn close in, so anything that would lie beyond it is left out. */
const insideSky = (at: Vec3): number => clamp((0.97 - length(at) / SKY_RADIUS) / 0.1);

/** Whether a planet's whole machine fits inside the drawn sky: 1 if it does, 0 if not. */
export function roomFor(planet: Planet, watched: Planet, units: number, toCopernicus: number): number {
  const farthest = reach(planet).farthest * units * drawnSize(planet, watched, toCopernicus);
  return planet === watched ? 1 : clamp((1.05 - farthest / SKY_RADIUS) / 0.1);
}
