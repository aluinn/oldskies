import { Vector3 } from 'three';
import { Clock } from './astro/clock';
import { fromAltAz, LONDON, toAltAz, type HorizonFrame, type Place } from './astro/horizon';
import { findLandmark, landmarkDirection, type Landmark } from './astro/landmark';
import { drawnSize } from './astro/nesting';
import { PLANETS, type Planet } from './astro/planets';
import { backwardIntervals, highestAfter, MARS_TURNS_BACK } from './astro/retrograde';
import { horizonAt, skyAt, type Sky } from './astro/sky';
import { STARS } from './astro/stars';
import { Track, type TrackPoint } from './astro/track';
import { add, length, lerp, normalize, scale, ZERO, type Vec3 } from './astro/vec';
import { blendAt } from './astro/views';
import { createBackdrop } from './scene/backdrop';
import { Disc } from './scene/disc';
import { PlanetDots } from './scene/planet-dots';
import { PlanetMachine, type MachineLook } from './scene/planet-machine';
import { CameraRig, unitsFor } from './scene/camera-rig';
import type { Covered } from './scene/framing';
import { pointTowards, type EdgePointer, type Inset } from './scene/finder';
import { lookFov, type ScreenPoint } from './scene/pose';
import { Overview, roomFor } from './scene/overview';
import { RingSpots } from './scene/ring-label';
import { shared, SKY_RADIUS } from './scene/shared';
import { SpacetimeGrid } from './scene/spacetime-grid';
import { Stage } from './scene/stage';
import { SkyTrail } from './scene/sky-trail';
import { createStarField } from './scene/star-field';
import { TurningOrbit } from './scene/turning-orbit';
import { Aim } from './ui/aim';
import { Labels } from './ui/labels';
import { LiftControl } from './ui/lift-control';
import { Swipe } from './ui/swipe';

const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
const NAMED_STARS = STARS.filter((star) => star.name);

export class App {
  readonly stage: Stage;
  place: Place = LONDON;
  focus: Planet = 'Mars';
  /** Room really taken by the words and controls just now. Names keep clear of it. */
  covered: Covered = { left: 0, bottom: 300 };
  readonly aim = new Aim();
  readonly clock = new Clock();
  readonly swipe = new Swipe();
  readonly lift = new LiftControl();
  readonly rig = new CameraRig();
  /** The thing being lined up with, while that is happening. */
  landmark: Landmark | null = null;
  sky: Sky;
  horizon: HorizonFrame;
  private readonly dots = new PlanetDots();
  private readonly sun = new Disc('sun');
  private readonly moon = new Disc('moon');
  private readonly trail = new SkyTrail();
  private readonly machines = PLANETS.map((planet) => new PlanetMachine(planet));
  private readonly overview = new Overview();
  private readonly ringSpots = new RingSpots();
  private readonly grid = new SpacetimeGrid();
  private readonly turning = new TurningOrbit();
  private readonly labels: Labels;
  private lastOffset = 0;
  private track: Track;
  private trailShown = 0;
  /** 1 normally. Drops to 0 while days run, when the Moon would only flash past. */
  private moonShown = 1;

  constructor(canvas: HTMLCanvasElement, labelLayer: HTMLElement) {
    this.stage = new Stage(canvas);
    this.labels = new Labels(labelLayer, () => ({ left: this.covered.left, floor: this.stage.height - this.covered.bottom }));
    this.stage.scene.add(
      createBackdrop(),
      createStarField(STARS),
      this.sun.object,
      this.moon.object,
      this.trail.object,
      this.grid.object,
      this.turning.object,
      this.overview.object,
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
    this.rig.faceNext(middle);
    if (play) this.clock.play();
  }

  /** Tapping near a planet makes it the one whose machinery is shown. */
  watchNearest(x: number, y: number): void {
    let closest = 34;
    let found: Planet | null = null;
    const consider = (planet: Planet, at: ScreenPoint) => {
      const distance = Math.hypot(at.x - x, at.y - y);
      if (!at.inFront || distance >= closest) return;
      closest = distance;
      found = planet;
    };
    for (const planet of PLANETS) {
      const direction = normalize(this.sky.earthToPlanet[planet]);
      consider(planet, this.stage.toScreen(scale(direction, SKY_RADIUS)));
      const body = this.overview.spots.get(planet);
      if (body) consider(planet, this.stage.toScreen(body.at));
    }
    if (found) this.watch(found);
  }

  watch(planet: Planet): void {
    if (planet === this.focus) return;
    this.focus = planet;
    this.rig.faceNext(this.sky.earthToPlanet[planet]);
    this.aim.turnTo(this.sky.earthToPlanet[planet], this.horizon);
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
    this.lift.tick(seconds);
    const lift = this.lift.value;
    this.sky = skyAt(clock.date, this.place);
    this.horizon = horizonAt(clock.anchor, this.place);
    if (clock.playing) this.aim.follow(this.sky.earthToPlanet[focus], this.horizon, seconds);
    this.ease(seconds);
    const { up } = this.horizon;
    shared.uZenith.value.set(up.x, up.y, up.z);

    shared.uLift.value = lift;
    const timeMoving = clock.offset !== this.lastOffset;
    this.lastOffset = clock.offset;
    stage.aim(
      this.rig.pose({
        ground: {
          position: new Vector3(),
          rotation: this.aim.rotation(this.horizon, seconds),
          fov: lookFov(stage.width, stage.height),
        },
        up,
        watched: focus,
        toPlanet: this.sky.earthToPlanet[focus],
        earthToSun: this.sky.earthToSun,
        toCopernicus: blendAt(this.swipe.position).toCopernicus,
        lift,
        timeMoving,
        seconds,
        width: stage.width,
        height: stage.height,
      }),
    );
    this.dots.update((planet) => this.sky.earthToPlanet[planet], focus);
    this.sun.update(this.sky.earthToSun, this.sky.earthToSun, stage.camera, stage.height, 1 - lift);
    this.moon.update(this.sky.toMoon, this.sky.earthToSun, stage.camera, stage.height, this.moonShown * (1 - lift));
    this.updateTrail();
    this.updateMachines(seconds);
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
    this.trail.update(this.trailPoints(), this.clock.offset, this.trailShown);
  }

  /** At most about seven months each way, so a long span does not wrap the sky in string. */
  private trailPoints(): TrackPoint[] {
    const { offset, from, to } = this.clock;
    return this.trackFocus().between(Math.max(from, offset - 220), Math.min(to, offset + 220));
  }

  private updateMachines(seconds: number): void {
    const { clock, focus } = this;
    const { position, fade } = this.swipe;
    const blend = blendAt(position);
    shared.uStyle.value.set(...blend.style);
    const { toCopernicus, toNewton, toEinstein } = blend;
    const lift = this.lift.value;
    const units = unitsFor(this.focus);
    const showing = Math.min(1, blend.machine * 2.5) * fade;
    const away = this.stage.camera.position.length();
    // The other planets step back while the watched one's arrows change places.
    const stepBack = 1 - 0.7 * Math.sin(Math.PI * toCopernicus);
    let named: { machine: PlanetMachine; look: MachineLook } | null = null;
    for (const machine of this.machines) {
      const { planet } = machine;
      const watched = planet === this.focus;
      const size = units * drawnSize(planet, this.focus, toCopernicus);
      const look: MachineLook = {
        toCopernicus,
        toNewton,
        toEinstein,
        lift,
        size,
        watched,
        // The others only appear from above, and only when they fit inside the drawn sky.
        alpha: showing * (watched ? 1 : 0.7 * stepBack * lift * roomFor(planet, this.focus, units, toCopernicus)),
        // Arriving from the bare sky, the circles are drawn on, starting at the planet.
        drawn: Math.min(1, Math.max(0, position)),
        nearby: Math.max(length(this.sky.earthToPlanet[planet]) * size * (1 - lift), away * 0.95),
      };
      const { earthToSun, sunToPlanet } = this.sky;
      machine.update(this.clock.date, earthToSun, sunToPlanet[machine.planet], look);
      if (watched) named = { machine, look };
    }
    const sun = scale(this.sky.earthToSun, units);
    const nearby = Math.max(length(sun) * (1 - lift), away * 0.95);
    this.grid.update(sun, toEinstein, showing, lift, nearby);
    this.turning.update(clock.date, sun, units, toEinstein * showing * (focus === 'Mercury' ? 1 : lift), nearby);
    this.overview.update(this.sky, this.clock.date, {
      watched: this.focus,
      toCopernicus,
      toEinstein,
      size: units,
      lift,
      machine: showing,
      stepBack,
      nearby: away * 0.95,
      track: this.trailPoints(),
      today: this.clock.offset,
    });
    if (named) this.nameRings(named.machine, named.look, seconds);
  }

  /** Where the names of planets are on screen, roughly, so that other names can avoid them. */
  private namesInTheWay(): { x: number; y: number; wide: number }[] {
    const box = (name: string, at: ScreenPoint) => ({ x: at.x - 8, y: at.y + 6, wide: name.length * 9 + 28 });
    if (this.lift.value > 0.3) return [...this.overview.spots].map(([name, { at }]) => box(name, this.stage.toScreen(at)));
    const { earthToPlanet, earthToSun } = this.sky;
    return [...PLANETS.map((planet) => [planet, earthToPlanet[planet]] as const), ['Sun', earthToSun] as const]
      .map(([name, direction]) => ({ name, at: this.stage.toScreen(scale(normalize(direction), SKY_RADIUS)) }))
      .filter(({ at }) => at.inFront)
      .map(({ name, at }) => box(name, at));
  }

  /**
   * Name the circles. A name rides along with its circle as you swipe and changes half way over,
   * which is how you see that the epicycle has become Earth's orbit.
   */
  private nameRings(machine: PlanetMachine, look: MachineLook, seconds: number): void {
    const { camera, width, height } = this.stage;
    const { position } = this.swipe;
    const fromHalfWay = Math.abs(position - Math.floor(position) - 0.5);
    const named = Math.max(0, Math.min(1, (fromHalfWay - 0.04) * 9)) * look.drawn;
    const showing = look.alpha > 0.05;
    // Seen edge on, a name sits over or under its line. From above, it sits beside it.
    const beside = this.lift.value;
    const used = new Set<string>();
    const { left, bottom } = this.covered;
    const area = { width, height, left, top: Math.min(90, height * 0.12), bottom: height - (bottom > 0 ? bottom + 52 : 12) };
    const taken = this.namesInTheWay();
    // From above, keep names off the arrows as well.
    const { yearArrow, planetArrow } = machine.machine ?? {};
    for (const arrow of beside > 0.3 ? [yearArrow, planetArrow] : []) {
      for (const share of [0.2, 0.4, 0.6, 0.8]) {
        const at = arrow && this.stage.toScreen(scale(lerp(arrow.tail, arrow.head, share), look.size));
        if (at) taken.push({ x: at.x - 6, y: at.y, wide: 12 });
      }
    }
    for (const ring of showing ? machine.names(look) : []) {
      const wide = ring.name.length * 8 + 12;
      const dx = 13 * beside;
      const dy = (ring.below ? 11 : -27) * (1 - beside) - 8 * beside;
      const boxAt = (at: ScreenPoint) => ({ x: Math.min(at.x + dx, width - wide - 10), y: at.y + dy, wide });
      const clear = (at: ScreenPoint) => {
        const box = boxAt(at);
        return taken.every((p) => Math.abs(p.y - box.y) > 20 || box.x > p.x + p.wide || box.x + wide < p.x);
      };
      const spot = this.ringSpots.find(ring, camera, area, clear);
      if (!spot) continue;
      used.add(ring.name);
      taken.push(boxAt(spot));
      this.labels.place(ring.name, 'machine', spot, look.alpha * named * this.ringSpots.fadeIn(ring.role, seconds) * 0.9, dx, dy);
    }
    this.labels.hideOthers('machine', used);
  }

  private placeLabels(): void {
    const { stage, labels, horizon } = this;
    const onSky = (direction: Vec3) => stage.toScreen(scale(normalize(direction), SKY_RADIUS));
    const lift = this.lift.value;
    const ground = Math.max(0, 1 - lift * 3);
    const dimmed = (direction: Vec3) => (toAltAz(direction, horizon).altitude < 0 ? 0.4 : 1) * ground;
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
      labels.place(star.name!, 'star', at, above && !crowded ? 0.5 * ground : 0, 7, 3);
    }
    COMPASS.forEach((name, i) => {
      const direction = fromAltAz({ altitude: 0, azimuth: i * 45 }, horizon);
      labels.place(name, 'compass', onSky(direction), (name.length === 1 ? 0.85 : 0.5) * ground, 0, 8);
    });
    this.nameFromAbove(onSky(this.sky.earthToPlanet[this.focus]));
  }

  /** From above there are two of the planet: where it is, and where it seems to be. */
  private nameFromAbove(dot: ScreenPoint): void {
    const { labels, overview, stage, focus, lift } = this;
    const used = new Set<string>();
    // Names go down in order of importance, and a name with no room is left off.
    const order = [focus, 'Earth', 'Sun', ...PLANETS];
    const taken: ScreenPoint[] = [];
    for (const name of new Set(order)) {
      const spot = overview.spots.get(name);
      if (!spot) continue;
      const at = stage.toScreen(spot.at);
      if (taken.some((p) => Math.abs(p.y - at.y) < 19 && at.x - p.x < 100 && p.x - at.x < 60)) continue;
      taken.push(at);
      const text = name === 'Earth' ? 'Earth (you)' : name;
      used.add(text);
      labels.place(text, 'body', at, spot.alpha * (name === focus ? 1 : 0.75), 11, 4);
    }
    const seen = `${focus} on the sky`;
    used.add(seen);
    labels.place(seen, 'body', dot, Math.max(0, lift.value * 2 - 1), 13, -9);
    labels.hideOthers('body', used);
  }
}
