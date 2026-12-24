import { describe, expect, it } from 'vitest';
import { LiftControl } from '../src/ui/lift-control';

const run = (lift: LiftControl, seconds: number) => {
  for (let t = 0; t < seconds; t += 1 / 60) lift.tick(1 / 60);
};

describe('pulling back and coming home', () => {
  it.each([0.4, 2.5])('lifts off with a pinch of %s, and a second pinch comes home', (ratio) => {
    const lift = new LiftControl();
    for (const end of [1, 0]) {
      const before = lift.value;
      lift.grab();
      lift.pinch(ratio);
      expect(Math.abs(lift.value - before)).toBeGreaterThan(0.5);
      lift.release(ratio);
      run(lift, 5);
      expect(lift.value).toBe(end);
    }
  });

  it('ignores a pinch too small to be meant', () => {
    const lift = new LiftControl();
    lift.grab();
    lift.pinch(1.08);
    lift.release(1.08);
    run(lift, 5);
    expect(lift.value).toBe(0);
  });

  it('still answers the button if a pinch was cut short and never let go', () => {
    const lift = new LiftControl();
    lift.goTo(1);
    run(lift, 5);
    lift.grab();
    lift.pinch(1.3);
    lift.goTo(0);
    run(lift, 5);
    expect(lift.value).toBe(0);
  });

  it('does the same from a button', () => {
    const lift = new LiftControl();
    lift.toggle();
    run(lift, 5);
    expect(lift.value).toBe(1);
    lift.toggle();
    run(lift, 5);
    expect(lift.value).toBe(0);
  });

  it('cuts with a fade when motion is reduced', () => {
    const lift = new LiftControl();
    lift.calm = true;
    lift.toggle();
    expect(lift.value).toBe(1);
    expect(lift.fade).toBe(0);
  });
});
