import { describe, expect, it } from 'vitest';
import { LAST_VIEW } from '../src/astro/views';
import { Swipe } from '../src/ui/swipe';

const run = (swipe: Swipe, seconds: number) => {
  for (let t = 0; t < seconds; t += 1 / 60) swipe.tick(1 / 60);
};

describe('swiping between views', () => {
  it('follows the finger exactly while it is down', () => {
    const swipe = new Swipe();
    swipe.goTo(1);
    run(swipe, 4);
    swipe.grab();
    swipe.drag(-0.37);
    expect(swipe.position).toBeCloseTo(1.5, 2);
    run(swipe, 1);
    expect(swipe.position).toBeCloseTo(1.5, 2);
  });

  it('settles on the nearest view without overshooting', () => {
    const swipe = new Swipe();
    swipe.grab();
    swipe.drag(-0.5);
    swipe.release();
    let highest = 0;
    for (let t = 0; t < 4; t += 1 / 60) {
      swipe.tick(1 / 60);
      highest = Math.max(highest, swipe.position);
    }
    expect(swipe.position).toBe(1);
    expect(highest).toBeLessThanOrEqual(1.0001);
  });

  it('goes on to the next view after a quick flick, but only one', () => {
    const swipe = new Swipe();
    swipe.grab();
    swipe.drag(-0.1);
    swipe.release(-2);
    expect(swipe.target).toBe(1);
    run(swipe, 4);
    swipe.grab();
    swipe.drag(-3);
    swipe.release(-9);
    expect(swipe.target).toBe(2);
  });

  it('stops at both ends', () => {
    const swipe = new Swipe();
    swipe.grab();
    swipe.drag(1);
    swipe.release(5);
    expect(swipe.target).toBe(0);
    swipe.goTo(99);
    expect(swipe.target).toBe(LAST_VIEW);
  });

  it('fades instead of sliding when calm', () => {
    const swipe = new Swipe();
    swipe.calm = true;
    swipe.goTo(2);
    expect(swipe.position).toBe(2);
    expect(swipe.fade).toBe(0);
    run(swipe, 1);
    expect(swipe.fade).toBe(1);
  });

  it('is steady even at a very low frame rate', () => {
    const swipe = new Swipe();
    swipe.goTo(3);
    for (let i = 0; i < 60; i++) swipe.tick(0.1);
    expect(swipe.position).toBe(3);
  });
});
