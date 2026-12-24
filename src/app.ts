import { Vector3 } from 'three';
import { Clock } from './astro/clock';
import { fromAltAz, LONDON, toAltAz, type HorizonFrame, type Place } from './astro/horizon';
import { findLandmark, landmarkDirection, type Landmark } from './astro/landmark';
import { reach } from './astro/nesting';
import { PLANETS, type Planet } from './astro/planets';
import { backwardIntervals, highestAfter, MARS_TURNS_BACK } from './astro/retrograde';
import { horizonAt, skyAt, type Sky } from './astro/sky';
import { STARS } from './astro/stars';
import { Track } from './astro/track';
import { add, length, normalize, scale, ZERO, type Vec3 } from './astro/vec';
import { blendAt } from './astro/views';
import { createBackdrop } from './scene/backdrop';
import { Disc } from './scene/disc';
import { PlanetDots } from './scene/planet-dots';
import { PlanetMachine, type MachineLook } from './scene/planet-machine';
import { pointTowards, type EdgePointer, type Inset } from './scene/finder';
import { lookFov, type ScreenPoint } from './scene/pose';
import { findRingSpot } from './scene/ring-label';
import { shared, SKY_RADIUS } from './scene/shared';
import { Stage } from './scene/stage';
import { SkyTrail } from './scene/sky-trail';
import { createStarField } from './scene/star-field';
import { Aim } from './ui/aim';
import { Labels } from './ui/labels';
import { Swipe } from './ui/swipe';

const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
/** The watched planet's farthest reach is always drawn this big, inside the sky at 12.5. */
const MACHINE_SIZE = 10;
/** Room taken by the words and controls along the bottom, in pixels. Names fade out above it. */
const DECK_HEIGHT = 285;
const NAMED_STARS = STARS.filter((star) => star.name);

export class App {
  readonly stage: Stage;
  place: Place = LONDON;
  focus: Planet = 'Mars';
  readonly aim = new Aim();
  readonly clock = new Clock();
  readonly swipe = new Swipe();
  /** The thing being lined up with, while that is happening. */
  landmark: Landmark | null = null;
  sky: Sky;
  horizon: HorizonFrame;
  private readonly dots = new PlanetDots();
  private readonly sun = new Disc('sun');
  private readonly moon = new Disc('moon');
  private readonly trail = new SkyTrail();
  private readonly machines = PLANETS.map((planet) => new PlanetMachine(planet));
  private readonly labels: Labels;
  private track: Track;
  private trailShown = 0;
  /** 1 normally. Drops to 0 while days run, when the Moon would only flash past. */
  private moonShown = 1;

  constructor(canvas: HTMLCanvasElement, labelLayer: HTMLElement) {
    this.stage = new Stage(canvas);
    this.labels = new Labels(labelLayer, () => this.stage.height - DECK_HEIGHT);
    this.stage.scene.add(
      createBackdrop(),
      createStarField(STARS),
      this.sun.object,
      this.moon.object,
      this.trail.object,
      ...this.machines.map((machine) => machine.object),
      this.dots.object,
    );
    const now = new Date();
    this.sky = skyAt(now, this.place);
    this.horizon = horizonAt(now, this.place);
    this.track = new Track(this.focus, now);
  }

  /** Go to the night Mars turns back, face the loop it will draw, and let the days run. */
  jumpToMars(play: boolean): void {
    const { year, month, day } = MARS_TURNS_BACK;
    this.focus = 'Mars';
    this.clock.spanIndex = 1;
    this.clock.jumpTo(highestAfter('Mars', new Date(year, month, day), this.place), 45);
    this.horizon = horizonAt(this.clock.anchor, this.place);
    this.trackFocus();
    const [loop] = backwardIntervals('Mars', this.clock.date, this.clock.dateAt(this.clock.to));
    const days = (loop.end.getTime() - loop.start.getTime()) / 86_400_000;
    const middle = this.track.between(0, days).reduce((sum, p) => add(sum, normalize(p.earthToPlanet)), ZERO);
    this.aim.turnTo(middle, this.horizon);
    if (play) this.clock.play();
  }

  /** Keep the track that matches the chosen planet and the clock's fixed moment. */
  private trackFocus(): Track {
    const { anchor, live } = this.clock;
    const age = Math.abs(anchor.getTime() - this.track.anchor.getTime());
    // While live, the fixed moment creeps forward. A minute's difference cannot be seen.
    if (this.track.planet !== this.focus || age > (live ? 60_000 : 0)) {
      this.track = new Track(this.focus, anchor);
    }
    return this.track;
  }

  /** Start facing the chosen planet, or south if it is below the horizon. */
  faceFocus(): void {
    const direction = this.sky.earthToPlanet[this.focus];
    const isUp = toAltAz(direction, this.horizon).altitude > 5;
    const south = fromAltAz({ altitude: 30, azimuth: 180 }, this.horizon);
    this.aim.turnTo(isUp ? direction : south, this.horizon, true);
  }

  startAligning(): Landmark | null {
    this.landmark = findLandmark(this.sky, this.horizon);
    if (this.landmark) this.aim.startAligning();
    return this.landmark;
  }

  finishAligning(result: 'save' | 'reset' | 'cancel'): void {
    this.aim.finishAligning(result);
    if (!this.aim.aligning) this.landmark = null;
  }

  /** What the edge-of-screen arrow should name, and where it lies. */
  get wanted(): { name: string; direction: Vec3 } {
    const name = this.landmark ?? this.focus;
    return { name, direction: landmarkDirection(this.sky, name) };
  }

  arrow(inset: Inset): EdgePointer | null {
    const { camera, width, height } = this.stage;
    return pointTowards(scale(normalize(this.wanted.direction), SKY_RADIUS), camera, width, height, inset);
  }

  frame(seconds: number): void {
    const { stage, focus } = this;
    const { clock } = this;
    clock.tick(seconds);
    this.swipe.tick(seconds);
    this.sky = skyAt(clock.date, this.place);
    this.horizon = horizonAt(clock.anchor, this.place);
    if (clock.playing) this.aim.follow(this.sky.earthToPlanet[focus], this.horizon, seconds);
    this.ease(seconds);
    const { up } = this.horizon;
    shared.uZenith.value.set(up.x, up.y, up.z);

    stage.aim({
      position: new Vector3(),
      rotation: this.aim.rotation(this.horizon, seconds),
      fov: lookFov(stage.width, stage.height),
    });
    this.dots.update((planet) => this.sky.earthToPlanet[planet], focus);
    this.sun.update(this.sky.earthToSun, this.sky.earthToSun, stage.camera, stage.height);
    this.moon.update(this.sky.toMoon, this.sky.earthToSun, stage.camera, stage.height, this.moonShown);
    this.updateTrail();
    this.updateMachines();
    this.placeLabels();
    stage.render();
  }

  private ease(seconds: number): void {
    const towards = (value: number, goal: number, rate: number) =>
      value + (goal - value) * (1 - Math.exp(-seconds * rate));
    this.trailShown = towards(this.trailShown, this.clock.live ? 0 : 1, 4);
    this.moonShown = towards(this.moonShown, this.clock.playing ? 0 : 1, 6);
  }

  private updateTrail(): void {
    const { offset, from, to } = this.clock;
    // At most about seven months each way, so a long span does not wrap the sky in string.
    const points = this.trackFocus().between(Math.max(from, offset - 220), Math.min(to, offset + 220));
    this.trail.update(points, offset, this.trailShown);
  }

  private updateMachines(): void {
    const { position, fade } = this.swipe;
    const blend = blendAt(position);
    shared.uStyle.value.set(...blend.style);
    const size = MACHINE_SIZE / reach(this.focus).farthest;
    for (const machine of this.machines) {
      const watched = machine.planet === this.focus;
      const look: MachineLook = {
        toCopernicus: blend.toCopernicus,
        size,
        alpha: watched ? Math.min(1, blend.machine * 2.5) * fade : 0,
        // Arriving from the bare sky, the circles are drawn on, starting at the planet.
        drawn: Math.min(1, Math.max(0, position)),
        nearby: length(this.sky.earthToPlanet[machine.planet]) * size,
      };
      const { earthToSun, sunToPlanet } = this.sky;
      machine.update(this.clock.date, earthToSun, sunToPlanet[machine.planet], look);
      if (watched) this.nameRings(machine, look);
    }
  }

  /** Name the circles once the view has settled. Half way through a swipe they have no name. */
  private nameRings(machine: PlanetMachine, look: MachineLook): void {
    const { camera, width, height } = this.stage;
    const { position } = this.swipe;
    const settled = Math.max(0, 1 - Math.abs(position - Math.round(position)) * 5);
    const used = new Set<string>();
    for (const ring of machine.names(look)) {
      const spot = look.alpha > 0.05 && settled > 0 ? findRingSpot(ring, camera, width, height, 90, DECK_HEIGHT + 15) : null;
      if (!spot) continue;
      used.add(ring.name);
      this.labels.place(ring.name, 'machine', spot, look.alpha * settled * 0.9, 0, ring.below ? 11 : -27);
    }
    this.labels.hideOthers('machine', used);
  }

  private placeLabels(): void {
    const { stage, labels, horizon } = this;
    const onSky = (direction: Vec3) => stage.toScreen(scale(normalize(direction), SKY_RADIUS));
    const dimmed = (direction: Vec3) => (toAltAz(direction, horizon).altitude < 0 ? 0.4 : 1);
    const taken: ScreenPoint[] = [];
    for (const planet of PLANETS) {
      const direction = this.sky.earthToPlanet[planet];
      const strength = planet === this.focus ? 1 : 0.7;
      const at = onSky(direction);
      if (at.inFront) taken.push(at);
      labels.place(planet, 'planet', at, strength * dimmed(direction), 12, 6);
    }
    labels.place('Sun', 'planet', onSky(this.sky.earthToSun), 0.7 * dimmed(this.sky.earthToSun), 14, 8);
    labels.place('Moon', 'planet', onSky(this.sky.toMoon), 0.7 * dimmed(this.sky.toMoon) * this.moonShown, 14, 8);
    for (const star of NAMED_STARS) {
      const above = toAltAz(star.direction, horizon).altitude > 0;
      const at = onSky(star.direction);
      // A star gives up its name when a planet is close enough to need the room.
      const crowded = taken.some((p) => Math.abs(p.x - at.x) < 90 && Math.abs(p.y - at.y) < 40);
      labels.place(star.name!, 'star', at, above && !crowded ? 0.5 : 0, 7, 3);
    }
    COMPASS.forEach((name, i) => {
      const direction = fromAltAz({ altitude: 0, azimuth: i * 45 }, horizon);
      labels.place(name, 'compass', onSky(direction), name.length === 1 ? 0.85 : 0.5, 0, 8);
    });
  }
}
