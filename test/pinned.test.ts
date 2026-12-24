import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { LONDON, toAltAz } from '../src/astro/horizon';
import { buildMachine } from '../src/astro/machine';
import { drawnSize } from '../src/astro/nesting';
import { PLANETS } from '../src/astro/planets';
import { horizonAt, skyAt } from '../src/astro/sky';
import { normalize, scale } from '../src/astro/vec';
import { blendAt, LAST_VIEW } from '../src/astro/views';
import { applyPose, lookFov, lookRotation, project } from '../src/scene/pose';
import { SKY_RADIUS } from '../src/scene/shared';

const [W, H] = [390, 844];
const DATES = ['2026-12-24T22:00:00Z', '2027-01-10T03:00:00Z', '2027-02-19T00:00:00Z', '2027-08-01T21:00:00Z'];

// The promise the whole app rests on. Both ends of it are measured on screen: the dot drawn on
// the sky, and the tip of the machinery drawn behind it.
describe('planets stay pinned while you swipe', () => {
  it.each(DATES)('%s: every planet shifts by less than a pixel through all the views', (when) => {
    const date = new Date(when);
    const sky = skyAt(date, LONDON);
    const horizon = horizonAt(date, LONDON);
    const camera = new PerspectiveCamera(60, 1, 0.005, 400);
    for (const planet of PLANETS) {
      const real = sky.earthToPlanet[planet];
      const at = toAltAz(real, horizon);
      // Face a little to one side, so the planet is not in the easy spot at the centre.
      const rotation = lookRotation({ altitude: at.altitude - 11, azimuth: at.azimuth + 9 }, horizon);
      applyPose(camera, { position: new Vector3(), rotation, fov: lookFov(W, H) }, W, H);
      const dot = project(scale(normalize(real), SKY_RADIUS), camera, W, H);
      expect(dot.inFront).toBe(true);

      let worst = 0;
      for (let position = 0; position <= LAST_VIEW; position += 0.01) {
        const { toCopernicus } = blendAt(position);
        const machine = buildMachine(planet, sky.earthToSun, sky.sunToPlanet[planet], toCopernicus);
        for (const watched of PLANETS) {
          const size = 3.7 * drawnSize(planet, watched, toCopernicus);
          const tip = project(scale(machine.planet, size), camera, W, H);
          worst = Math.max(worst, Math.hypot(tip.x - dot.x, tip.y - dot.y));
        }
      }
      expect(worst).toBeLessThan(1);
    }
  });
});
