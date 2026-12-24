import { Group } from 'three';
import { add, lerp, scale, ZERO, type Vec3 } from '../astro/vec';
import { TrailLine } from './trail-line';

/**
 * The four sides that the two arrows slide along as Ptolemy becomes Copernicus. Two corners are
 * Earth and the planet, and neither of them moves. That is why the planet stays put.
 */
export class Rails {
  readonly object = new Group();
  private readonly sides = Array.from({ length: 4 }, () => new TrailLine(6, '#b9ad92', 1, true));

  constructor() {
    this.object.add(...this.sides.map((side) => side.object));
  }

  place(earthToSun: Vec3, sunToPlanet: Vec3, size: number, alpha: number, nearby: number): void {
    const [sun, pivot] = [scale(earthToSun, size), scale(sunToPlanet, size)];
    const planet = add(sun, pivot);
    const ends: [Vec3, Vec3][] = [[ZERO, sun], [sun, planet], [ZERO, pivot], [pivot, planet]];
    this.sides.forEach((side, i) => {
      side.ribbon.fill(5, (j, set) => {
        const p = lerp(ends[i][0], ends[i][1], j / 4);
        set(p.x, p.y, p.z, j / 4);
      });
      // Dotted all the way: "now" is before the start of the line.
      side.style(alpha, -1, 34, nearby);
    });
  }
}
