import { describe, expect, it } from 'vitest';
import { correctAim, followCompass, phoneAim } from '../src/astro/phone';
import { dot, length, type Vec3 } from '../src/astro/vec';

// Simulated sensor values. Real phones still need a real test.
const altitude = (v: Vec3) => (Math.asin(v.z) * 180) / Math.PI;
const azimuth = (v: Vec3) => ((Math.atan2(v.x, v.y) * 180) / Math.PI + 360) % 360;

describe('pointing the phone', () => {
  it('faces the horizon to the north when held upright', () => {
    const { forward, up } = phoneAim({ alpha: 0, beta: 90, gamma: 0 });
    expect(altitude(forward)).toBeCloseTo(0);
    expect(forward.y).toBeCloseTo(1);
    expect(up.z).toBeCloseTo(1);
  });

  it('looks up when tipped back, and at the ground when flat', () => {
    expect(altitude(phoneAim({ alpha: 0, beta: 130, gamma: 0 }).forward)).toBeCloseTo(40);
    expect(altitude(phoneAim({ alpha: 0, beta: 0, gamma: 0 }).forward)).toBeCloseTo(-90);
  });

  it('turns east as alpha runs backwards', () => {
    expect(azimuth(phoneAim({ alpha: 270, beta: 90, gamma: 0 }).forward)).toBeCloseTo(90);
    expect(azimuth(phoneAim({ alpha: 180, beta: 120, gamma: 0 }).forward)).toBeCloseTo(180);
  });

  it('keeps the sky upright in landscape', () => {
    // Top edge turned to the left, screen facing you, looking at the horizon.
    const reading = { alpha: 0, beta: 0, gamma: -90 };
    const { forward, up } = phoneAim(reading, 90);
    expect(altitude(forward)).toBeCloseTo(0);
    expect(up.z).toBeCloseTo(1);
  });

  it('always gives two unit directions at right angles', () => {
    for (let i = 0; i < 200; i++) {
      const reading = { alpha: i * 37, beta: ((i * 53) % 360) - 180, gamma: ((i * 29) % 180) - 90 };
      const { forward, up } = correctAim(phoneAim(reading, (i % 4) * 90), { azimuth: i, altitude: i % 9 });
      expect(length(forward)).toBeCloseTo(1, 9);
      expect(length(up)).toBeCloseTo(1, 9);
      expect(dot(forward, up)).toBeCloseTo(0, 9);
    }
  });
});

describe('lining up', () => {
  it('moves the aim by exactly the saved amount', () => {
    const aim = phoneAim({ alpha: 0, beta: 120, gamma: 0 });
    const { forward } = correctAim(aim, { azimuth: 12, altitude: -3 });
    expect(azimuth(forward)).toBeCloseTo(12);
    expect(altitude(forward)).toBeCloseTo(27);
  });
});

describe('the iPhone compass', () => {
  const reading = { alpha: 100, beta: 45, gamma: 0 };
  it('finds north from the first reading', () => {
    // The top edge points to 200 by the compass but to 260 (that is, -100) by alpha.
    const turn = followCompass(null, reading, 200)!;
    const aim = correctAim(phoneAim({ ...reading, beta: 90 }), { azimuth: turn, altitude: 0 });
    expect(azimuth(aim.forward)).toBeCloseTo(200);
  });

  it('settles on a steady heading without jumping', () => {
    let turn = followCompass(null, reading, 200);
    const first = followCompass(turn, reading, 210)!;
    expect(Math.abs(first - turn!)).toBeLessThan(0.5);
    for (let i = 0; i < 300; i++) turn = followCompass(turn, reading, 210);
    expect(turn).toBeCloseTo(-50, 1);
  });

  it('crosses north without spinning the long way round', () => {
    const turn = followCompass(179, { alpha: 0, beta: 40, gamma: 0 }, -179 + 360)!;
    expect(Math.abs(Math.abs(turn) - 179)).toBeLessThan(0.2);
  });

  it('ignores the compass when the phone is near upright', () => {
    expect(followCompass(20, { alpha: 0, beta: 95, gamma: 0 }, 200)).toBe(20);
  });
});
