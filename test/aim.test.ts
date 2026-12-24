import { describe, expect, it } from 'vitest';
import { fromAltAz, horizonFrame, LONDON } from '../src/astro/horizon';
import { MakeTime } from 'astronomy-engine';
import { lookRotation } from '../src/scene/pose';
import { Aim, SIT_HIGH } from '../src/ui/aim';

const frame = horizonFrame(MakeTime(new Date('2027-01-10T01:00:00Z')), LONDON);
const facing = (altitude: number, azimuth: number) => lookRotation({ altitude, azimuth }, frame);
const degreesOff = (aim: Aim, altitude: number, azimuth: number) =>
  (aim.rotation(frame, 10).angleTo(facing(altitude, azimuth)) * 180) / Math.PI;

describe('aiming', () => {
  it('follows a drag by hand', () => {
    const aim = new Aim();
    aim.drag(0, 100, 80, 800);
    expect(aim.look.altitude).toBeCloseTo(40);
  });

  it('turns smoothly to something and stops there', () => {
    const aim = new Aim();
    aim.turnTo(fromAltAz({ altitude: 50, azimuth: 250 }, frame), frame);
    aim.rotation(frame, 0.016);
    expect(aim.look.azimuth).toBeLessThan(200);
    for (let i = 0; i < 200; i++) aim.rotation(frame, 0.016);
    expect(aim.look.azimuth).toBeCloseTo(250, 0);
    expect(aim.look.altitude).toBeCloseTo(50 - SIT_HIGH, 0);
  });

  it('faces things at once with reduced motion', () => {
    const aim = new Aim();
    aim.calm = true;
    aim.turnTo(fromAltAz({ altitude: 50, azimuth: 250 }, frame), frame);
    expect(aim.look.azimuth).toBeCloseTo(250, 0);
    expect(aim.look.altitude).toBeCloseTo(50 - SIT_HIGH, 0);
  });

  it('lets a planet wander a little before turning after it', () => {
    const aim = new Aim();
    aim.follow(fromAltAz({ altitude: 41, azimuth: 188 }, frame), frame, 1);
    expect(aim.look).toEqual({ altitude: 30, azimuth: 180 });
    for (let i = 0; i < 300; i++) aim.follow(fromAltAz({ altitude: 41, azimuth: 270 }, frame), frame, 0.016);
    expect(aim.look.azimuth).toBeGreaterThan(240);
    expect(aim.look.azimuth).toBeLessThan(262);
  });

  it('follows simulated Android sensors', () => {
    const aim = new Aim();
    aim.mode = 'phone';
    aim.sense({ reading: { alpha: 180, beta: 130, gamma: 0 }, heading: null, absolute: true }, 0);
    expect(degreesOff(aim, 40, 180)).toBeLessThan(0.01);
  });

  it('follows simulated iPhone sensors, whose alpha does not start at north', () => {
    const aim = new Aim();
    aim.mode = 'phone';
    aim.sense({ reading: { alpha: 20, beta: 45, gamma: 0 }, heading: 180, absolute: false }, 0);
    aim.sense({ reading: { alpha: 20, beta: 130, gamma: 0 }, heading: 180, absolute: false }, 0);
    expect(degreesOff(aim, 40, 180)).toBeLessThan(0.01);
  });

  it('lines up by dragging, and puts things back on cancel', () => {
    const aim = new Aim();
    aim.mode = 'phone';
    aim.sense({ reading: { alpha: 180, beta: 130, gamma: 0 }, heading: null, absolute: true }, 0);
    aim.startAligning();
    aim.drag(100, 0, 80, 800); // Ten degrees.
    expect(degreesOff(aim, 40, 170)).toBeLessThan(0.01);
    aim.finishAligning('cancel');
    expect(degreesOff(aim, 40, 180)).toBeLessThan(0.01);
    aim.drag(100, 0, 80, 800); // Not lining up, so a drag changes nothing.
    expect(degreesOff(aim, 40, 180)).toBeLessThan(0.01);
  });
});
