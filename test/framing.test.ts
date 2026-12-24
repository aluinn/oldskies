import { PerspectiveCamera } from 'three';
import { describe, expect, it } from 'vitest';
import { PLANETS } from '../src/astro/planets';
import { scale, vec, ZERO } from '../src/astro/vec';
import { radiusFor, widthFor } from '../src/scene/camera-rig';
import { coveredBy, EARTH_AHEAD, framePicture } from '../src/scene/framing';
import { overlookPose } from '../src/scene/lift';
import { applyPose, project } from '../src/scene/pose';
import { SKY_RADIUS } from '../src/scene/shared';

const SCREENS = [
  [390, 844], [360, 640], [412, 915], [768, 1024], // Upright phones and a tablet.
  [844, 390], [1280, 800], [1920, 1080], // On its side, a laptop, a big screen.
] as const;
const ahead = vec(0, 1, 0);

describe('framing the view from above', () => {
  it.each(SCREENS)('%i by %i: Earth, the machine and the dot on the sky all miss the controls', (w, h) => {
    const { left, bottom } = coveredBy(w, h);
    for (const planet of PLANETS) {
      const reach = radiusFor(planet);
      const { across, pan } = framePicture({ wide: widthFor(planet), reach, tilt: 58 }, w, h);
      const pose = overlookPose({ target: scale(ahead, -EARTH_AHEAD), ahead, side: 1, tilt: 58, across, pan }, w, h);
      const camera = new PerspectiveCamera(60, 1, 0.005, 400);
      applyPose(camera, pose, w, h);
      const rim = [vec(-reach, 0, 0), vec(reach, 0, 0), vec(0, -reach, 0)];
      for (const at of [ZERO, scale(ahead, SKY_RADIUS), ...rim]) {
        const spot = project(at, camera, w, h);
        expect(spot.x).toBeGreaterThan(left);
        expect(spot.x).toBeLessThan(w);
        expect(spot.y).toBeGreaterThan(20);
        // The near rim comes towards you, so it may dip a little into the controls.
        expect(spot.y).toBeLessThan(h - bottom + 60);
      }
    }
  });
});
