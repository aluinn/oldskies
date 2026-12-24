import { MakeTime } from 'astronomy-engine';
import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { fromAltAz, horizonFrame, LONDON } from '../src/astro/horizon';
import { phoneAim } from '../src/astro/phone';
import { applyPose, lookFov, lookRotation, phoneRotation, project } from '../src/scene/pose';

const W = 390;
const H = 844;
const frame = horizonFrame(MakeTime(new Date('2027-01-10T01:00:00Z')), LONDON);
const lookAt = (altitude: number, azimuth: number) => {
  const camera = new PerspectiveCamera(60, 1, 0.01, 100);
  const pose = {
    position: new Vector3(),
    rotation: lookRotation({ altitude, azimuth }, frame),
    fov: lookFov(W, H),
  };
  applyPose(camera, pose, W, H);
  return (alt: number, az: number) => project(fromAltAz({ altitude: alt, azimuth: az }, frame), camera, W, H);
};

describe('looking around', () => {
  it('puts what you face in the middle of the screen', () => {
    const at = lookAt(40, 180)(40, 180);
    expect(at.x).toBeCloseTo(W / 2, 6);
    expect(at.y).toBeCloseTo(H / 2, 6);
    expect(at.inFront).toBe(true);
  });

  it('shows west to the right of south, and higher things higher up', () => {
    const see = lookAt(40, 180);
    expect(see(40, 190).x).toBeGreaterThan(W / 2);
    expect(see(50, 180).y).toBeLessThan(H / 2);
  });

  it('knows what is behind you', () => {
    expect(lookAt(20, 180)(20, 0).inFront).toBe(false);
  });

  it('still works looking straight up', () => {
    const at = lookAt(90, 180)(90, 0);
    expect(at.x).toBeCloseTo(W / 2, 3);
    expect(at.y).toBeCloseTo(H / 2, 3);
  });
});

describe('pointing a phone', () => {
  it('shows the same sky as looking that way by hand', () => {
    // Facing south (alpha 180), tipped back to look 40 degrees up.
    const pointed = phoneRotation(phoneAim({ alpha: 180, beta: 130, gamma: 0 }), frame);
    const byHand = lookRotation({ altitude: 40, azimuth: 180 }, frame);
    expect(pointed.angleTo(byHand)).toBeCloseTo(0, 6);
  });
});
