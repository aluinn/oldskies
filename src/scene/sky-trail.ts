import type { TrackPoint } from '../astro/track';
import { normalize } from '../astro/vec';
import { SKY_RADIUS } from './shared';
import { TrailLine } from './trail-line';

/** The planet's path across the sky. It is the same line whichever view is showing. */
export class SkyTrail {
  private readonly line = new TrailLine(460, '#ffb48c', 1.6);
  readonly object = this.line.object;
  private drawn = '';

  update(points: TrackPoint[], today: number, alpha: number): void {
    const first = points[0]?.day ?? 0;
    const last = points[points.length - 1]?.day ?? 0;
    const length = Math.max(1, last - first);
    const key = `${first}:${last}:${points[0]?.earthToPlanet.x}`;
    if (key !== this.drawn) {
      this.drawn = key;
      this.line.ribbon.fill(points.length, (i, set) => {
        const d = normalize(points[i].earthToPlanet);
        set(d.x * SKY_RADIUS, d.y * SKY_RADIUS, d.z * SKY_RADIUS, (points[i].day - first) / length);
      });
    }
    // One dot every five days, whatever the length of the trail.
    this.line.style(alpha, (today - first) / length, length / 5, SKY_RADIUS);
  }
}
