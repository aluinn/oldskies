import { describe, expect, it } from 'vitest';
import { Pace } from '../src/scene/pace';

const draw = (pace: Pace, times: number, seconds: number) => {
  let drops = 0;
  for (let i = 0; i < times; i++) if (pace.note(seconds)) drops++;
  return drops;
};

describe('keeping up on a slower phone', () => {
  it('stays sharp while pictures come quickly', () => {
    const pace = new Pace();
    expect(draw(pace, 600, 1 / 60)).toBe(0);
    expect(pace.ratio).toBe(2);
  });

  it('draws fewer pixels when it falls behind, and stops at a floor', () => {
    const pace = new Pace();
    expect(draw(pace, 50, 1 / 25)).toBe(1);
    expect(pace.ratio).toBe(1.5);
    expect(draw(pace, 1000, 1 / 25)).toBe(1);
    expect(pace.ratio).toBeGreaterThanOrEqual(1);
  });

  it('is not fooled by one stutter, or by coming back from the background', () => {
    const pace = new Pace();
    for (let i = 0; i < 500; i++) pace.note(i % 50 === 0 ? 0.1 : 1 / 60);
    draw(pace, 49, 3);
    expect(pace.ratio).toBe(2);
  });
});
