import { add, cross, normalize, scale, vec, type Vec3 } from './vec';

/**
 * Turns phone sensor angles into a direction in the sky.
 * Ground axes here: x east, y north, z straight up.
 */
export interface Reading {
  /** Turn about the vertical, degrees anticlockwise. Its zero is north only on some phones. */
  alpha: number;
  /** Tilt front to back: 0 flat on a table, 90 held upright. */
  beta: number;
  /** Tilt side to side. */
  gamma: number;
}

/** Which way the back of the phone points, and which way is up on its screen. */
export interface PhoneAim {
  forward: Vec3;
  up: Vec3;
}

/** A correction saved by "line up with the Moon", in degrees. */
export interface AimOffset {
  azimuth: number;
  altitude: number;
}

export const NO_OFFSET: AimOffset = { azimuth: 0, altitude: 0 };
const RADIANS = Math.PI / 180;

export function phoneAim(reading: Reading, screenAngle = 0): PhoneAim {
  const [a, b, g] = [reading.alpha * RADIANS, reading.beta * RADIANS, reading.gamma * RADIANS];
  const [cA, sA, cB, sB, cG, sG] = [
    Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b), Math.cos(g), Math.sin(g),
  ];
  // The phone's own right, top and out-of-the-screen directions (W3C order: Z, then X, then Y).
  const right = vec(cA * cG - sA * sB * sG, cG * sA + cA * sB * sG, -cB * sG);
  const top = vec(-cB * sA, cA * cB, sB);
  const out = vec(cG * sA * sB + cA * sG, sA * sG - cA * cG * sB, cB * cG);
  const turn = screenAngle * RADIANS;
  return {
    forward: scale(out, -1),
    up: add(scale(top, Math.cos(turn)), scale(right, Math.sin(turn))),
  };
}

function turnClockwise(v: Vec3, degrees: number): Vec3 {
  const c = Math.cos(degrees * RADIANS);
  const s = Math.sin(degrees * RADIANS);
  return vec(v.x * c + v.y * s, v.y * c - v.x * s, v.z);
}

/** Swing the aim clockwise round the horizon and tip it up, by the saved correction. */
export function correctAim(aim: PhoneAim, offset: AimOffset): PhoneAim {
  const forward = turnClockwise(aim.forward, offset.azimuth);
  const up = turnClockwise(aim.up, offset.azimuth);
  const side = normalize(cross(forward, up));
  const c = Math.cos(offset.altitude * RADIANS);
  const s = Math.sin(offset.altitude * RADIANS);
  const above = cross(side, forward);
  return {
    forward: add(scale(forward, c), scale(above, s)),
    up: add(scale(above, c), scale(forward, -s)),
  };
}

const wrap = (degrees: number): number => ((((degrees + 180) % 360) + 360) % 360) - 180;

/**
 * iPhones measure alpha from wherever the phone happened to start, and give the compass
 * separately. This finds the turn between the two and follows it gently, so that a jumpy
 * compass does not shake the sky.
 *
 * The compass describes the top edge of the phone, which stops meaning anything near upright.
 * Readings are only trusted while the phone is tilted like something you are reading.
 */
export function followCompass(known: number | null, reading: Reading, heading: number): number | null {
  const readable = Math.abs(reading.beta) < 70 && Math.abs(reading.gamma) < 45;
  const turn = wrap(heading + reading.alpha);
  if (known === null) return turn;
  if (!readable) return known;
  return wrap(known + 0.04 * wrap(turn - known));
}
