import { SKY_RADIUS } from './shared';

/** Parts of the screen given over to words and controls, in pixels. */
export interface Covered {
  left: number;
  bottom: number;
}

/**
 * Upright, the controls sit along the bottom. On a wide screen they sit at the left. This is a
 * fixed allowance, not a measurement, so the picture never shifts when the words change.
 */
export function coveredBy(width: number, height: number): Covered {
  return width > height ? { left: Math.min(380, width * 0.46), bottom: 0 } : { left: 0, bottom: 300 };
}

export interface Framing {
  /** Scene units across the whole screen. */
  across: number;
  /** How far to slide the picture, in scene units, to centre it in the space left over. */
  pan: [right: number, up: number];
}

/** Earth sits this far in front of the middle of the picture. */
export const EARTH_AHEAD = 1.4;
const TOP = 60;
const GAP = 10;

/**
 * Fit the machine, and the planet's dot on the sky behind it, into the space beside the controls.
 * wide: scene units that must fit across. reach: how far the machine extends behind Earth.
 */
export function framePicture(
  { wide, reach, tilt }: { wide: number; reach: number; tilt: number },
  width: number,
  height: number,
): Framing {
  const { left, bottom } = coveredBy(width, height);
  const flattened = Math.sin((tilt * Math.PI) / 180);
  const above = (SKY_RADIUS + EARTH_AHEAD + 0.5) * flattened;
  const below = (reach - EARTH_AHEAD) * flattened;
  const room = height - bottom - TOP - GAP;
  const perPixel = Math.max(wide / (width - left), (above + below) / room);
  const top = TOP + (room - (above + below) / perPixel) / 2;
  return {
    across: perPixel * width,
    pan: [-(left / 2) * perPixel, above - (height / 2 - top) * perPixel],
  };
}
