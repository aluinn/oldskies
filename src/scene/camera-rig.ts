import { drawnSize, reach } from '../astro/nesting';
import { ORBIT_DAYS, type Planet } from '../astro/planets';
import { add, dot, length, lerp, normalize, scale, sub, ZERO, type Vec3 } from '../astro/vec';
import { EARTH_AHEAD, framePicture } from './framing';
import { levelled, liftPose, overlookPose, sideOf } from './lift';
import type { Pose } from './pose';

/** The watched planet's farthest reach is always drawn this big, inside the sky at 12.5. */
export const MACHINE_SIZE = 10;

/** Scene units per astronomical unit when watching a planet. */
export const unitsFor = (watched: Planet): number => MACHINE_SIZE / reach(watched).farthest;

/** The radius of the machine's biggest circle, in scene units: the orbit, or Earth's if larger. */
export function radiusFor(watched: Planet): number {
  // Kepler's rule gives the size of an orbit from the length of its year.
  const orbit = (ORBIT_DAYS[watched] / ORBIT_DAYS.Earth) ** (2 / 3);
  return Math.max(1, orbit) * unitsFor(watched);
}

/** How wide a picture shows the whole orbit, in scene units. */
export const widthFor = (watched: Planet): number => 2.3 * radiusFor(watched);

export interface RigInput {
  ground: Pose;
  up: Vec3;
  watched: Planet;
  toPlanet: Vec3;
  earthToSun: Vec3;
  toCopernicus: number;
  lift: number;
  /** True while days are passing, by play or by scrubbing. */
  timeMoving: boolean;
  seconds: number;
  width: number;
  height: number;
}

/**
 * Holds the camera when you pull back.
 *
 * It never moves because of a swipe. It moves only with time: in Ptolemy it stays with Earth,
 * and in Copernicus it stays with the Sun, so that Earth is the one that travels.
 */
export class CameraRig {
  tilt = 58;
  private ahead: Vec3 | null = null;
  private slide = ZERO;
  private widening = 1;
  private lastSun: Vec3 | null = null;

  /** Face the picture a new way, such as towards the loop Mars is about to draw. */
  faceNext(direction: Vec3): void {
    this.ahead = levelled(direction);
    this.slide = ZERO;
    this.widening = 1;
    this.lastSun = null;
  }

  pose(input: RigInput): Pose {
    const { ground, lift, toPlanet, earthToSun, toCopernicus, watched, width, height } = input;
    const size = unitsFor(watched);
    if (lift <= 0 || !this.ahead) this.faceNext(toPlanet);
    const ahead = this.ahead!;

    if (this.lastSun && input.timeMoving) {
      const moved = scale(sub(earthToSun, this.lastSun), size * toCopernicus);
      this.slide = add(this.slide, moved);
      // Back in Ptolemy, drift home to Earth, but only while everything is moving anyway.
      const home = (1 - toCopernicus) * (1 - Math.exp(-input.seconds * 1.2));
      this.slide = lerp(this.slide, ZERO, home);
      this.makeRoom(input, size);
    }
    this.lastSun = earthToSun;
    if (lift <= 0) return ground;

    const { tilt } = this;
    const { across, pan } = framePicture(
      { wide: widthFor(watched) * this.widening, reach: radiusFor(watched) * this.widening, tilt },
      width,
      height,
    );
    const above = overlookPose(
      { target: add(scale(ahead, -EARTH_AHEAD), this.slide), ahead, side: sideOf(input.up), tilt, across, pan },
      width,
      height,
    );
    return liftPose(ground, above, lift);
  }

  /** Widen the picture when the planet wanders towards its edge. */
  private makeRoom({ toPlanet, watched, seconds, toCopernicus }: RigInput, size: number): void {
    const ahead = this.ahead!;
    const at = sub(scale(toPlanet, size * drawnSize(watched, watched, toCopernicus)), this.slide);
    const forward = dot(at, ahead);
    const sideways = length(sub(vecLevel(at), scale(ahead, forward)));
    const needed = Math.max(1, (sideways * 2.35) / widthFor(watched), (-forward * 2.6) / widthFor(watched));
    this.widening += (needed - this.widening) * (1 - Math.exp(-seconds * 2));
  }
}

const vecLevel = (v: Vec3): Vec3 => scale(normalize({ x: v.x, y: v.y, z: 0 }), Math.hypot(v.x, v.y));
