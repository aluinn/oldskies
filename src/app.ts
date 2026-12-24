import { Vector3 } from 'three';
import { fromAltAz, LONDON, toAltAz, type AltAz, type HorizonFrame, type Place } from './astro/horizon';
import { PLANETS, type Planet } from './astro/planets';
import { horizonAt, skyAt, type Sky } from './astro/sky';
import { STARS } from './astro/stars';
import { normalize, scale, type Vec3 } from './astro/vec';
import { createBackdrop } from './scene/backdrop';
import { Disc } from './scene/disc';
import { PlanetDots } from './scene/planet-dots';
import { lookFov, lookRotation, type ScreenPoint } from './scene/pose';
import { shared, SKY_RADIUS } from './scene/shared';
import { Stage } from './scene/stage';
import { createStarField } from './scene/star-field';
import { Labels } from './ui/labels';

const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
const NAMED_STARS = STARS.filter((star) => star.name);

export class App {
  readonly stage: Stage;
  place: Place = LONDON;
  focus: Planet = 'Mars';
  look: AltAz = { altitude: 30, azimuth: 180 };
  sky: Sky;
  horizon: HorizonFrame;
  private readonly dots = new PlanetDots();
  private readonly sun = new Disc('sun');
  private readonly moon = new Disc('moon');
  private readonly labels: Labels;

  constructor(canvas: HTMLCanvasElement, labelLayer: HTMLElement) {
    this.stage = new Stage(canvas);
    this.labels = new Labels(labelLayer);
    this.stage.scene.add(
      createBackdrop(),
      createStarField(STARS),
      this.sun.object,
      this.moon.object,
      this.dots.object,
    );
    const now = new Date();
    this.sky = skyAt(now, this.place);
    this.horizon = horizonAt(now, this.place);
  }

  get now(): Date {
    return new Date();
  }

  /** Turn to face the chosen planet, or south if it is below the horizon. */
  faceFocus(): void {
    const at = toAltAz(this.sky.earthToPlanet[this.focus], this.horizon);
    this.look = at.altitude > 5 ? at : { altitude: 30, azimuth: 180 };
  }

  frame(): void {
    const { stage, focus } = this;
    this.sky = skyAt(this.now, this.place);
    this.horizon = horizonAt(this.now, this.place);
    const { up } = this.horizon;
    shared.uZenith.value.set(up.x, up.y, up.z);

    stage.aim({
      position: new Vector3(),
      rotation: lookRotation(this.look, this.horizon),
      fov: lookFov(stage.width, stage.height),
    });
    this.dots.update((planet) => this.sky.earthToPlanet[planet], focus);
    this.sun.update(this.sky.earthToSun, this.sky.earthToSun, stage.camera, stage.height);
    this.moon.update(this.sky.toMoon, this.sky.earthToSun, stage.camera, stage.height);
    this.placeLabels();
    stage.render();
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
    labels.place('Moon', 'planet', onSky(this.sky.toMoon), 0.7 * dimmed(this.sky.toMoon), 14, 8);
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
