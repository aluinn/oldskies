import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { LONDON, toAltAz, type Place } from '../src/astro/horizon';
import { buildMachine } from '../src/astro/machine';
import { reach } from '../src/astro/nesting';
import { horizonAt, skyAt } from '../src/astro/sky';
import { normalize, scale, ZERO } from '../src/astro/vec';
import { blendAt, LAST_VIEW } from '../src/astro/views';
import { isInPicture, levelled, liftPose, overlookPose, sideOf } from '../src/scene/lift';
import { applyPose, lookFov, lookRotation, project, type Pose } from '../src/scene/pose';
import { SKY_RADIUS } from '../src/scene/shared';

const [W, H] = [390, 844];
const SYDNEY: Place = { latitude: -33.87, longitude: 151.2, name: 'Sydney' };

function scene(place: Place, when: string) {
  const date = new Date(when);
  const sky = skyAt(date, place);
  const horizon = horizonAt(date, place);
  const mars = sky.earthToPlanet.Mars;
  const at = toAltAz(mars, horizon);
  const ground: Pose = {
    position: new Vector3(),
    rotation: lookRotation({ ...at, altitude: at.altitude - 11 }, horizon),
    fov: lookFov(W, H),
  };
  const above = overlookPose(
    { target: scale(levelled(mars), 0.6), ahead: levelled(mars), side: sideOf(horizon.up), tilt: 58, across: 13 },
    W, H,
  );
  const size = 10 / reach('Mars').farthest;
  const camera = new PerspectiveCamera(60, 1, 0.005, 400);
  const see = (lift: number) => {
    applyPose(camera, liftPose(ground, above, lift), W, H);
    return camera;
  };
  return { sky, mars, ground, above, size, see };
}

describe('pulling back', () => {
  it('is exactly your own view at the bottom', () => {
    const { ground, above } = scene(LONDON, '2027-02-04T01:57:00Z');
    expect(liftPose(ground, above, 0)).toBe(ground);
  });

  it.each([LONDON, SYDNEY])('from $name, shows Earth, then Mars, then its dot on the sky, going up the screen', (place) => {
    const { mars, size, see } = scene(place, '2027-02-04T01:57:00Z');
    const camera = see(1);
    const earth = project(ZERO, camera, W, H);
    const planet = project(scale(mars, size), camera, W, H);
    const dot = project(scale(normalize(mars), SKY_RADIUS), camera, W, H);
    expect(earth.y).toBeGreaterThan(planet.y);
    expect(planet.y).toBeGreaterThan(dot.y);
    expect(dot.y).toBeGreaterThan(30);
    for (const p of [earth, planet, dot]) expect(p.x).toBeCloseTo(W / 2, 0);
  });

  it('keeps the planet you were looking at in the picture all the way up', () => {
    const { mars, see } = scene(LONDON, '2027-02-04T01:57:00Z');
    const dot = scale(normalize(mars), SKY_RADIUS);
    for (let lift = 0; lift <= 1; lift += 0.02) expect(isInPicture(dot, see(lift))).toBe(true);
  });

  it('keeps planet and dot pinned while you swipe, at any height', () => {
    const { sky, mars, size, see } = scene(LONDON, '2027-01-10T03:00:00Z');
    for (const lift of [0.2, 0.6, 1]) {
      const camera = see(lift);
      const planet = project(scale(mars, size), camera, W, H);
      for (let position = 0; position <= LAST_VIEW; position += 0.02) {
        const { toCopernicus } = blendAt(position);
        const machine = buildMachine('Mars', sky.earthToSun, sky.sunToPlanet.Mars, toCopernicus);
        const tip = project(scale(machine.planet, size), camera, W, H);
        expect(Math.hypot(tip.x - planet.x, tip.y - planet.y)).toBeLessThan(0.01);
      }
    }
  });
});
