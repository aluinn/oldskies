import type { AltAz } from '../astro/horizon';

/** Turn a drag in pixels into a new direction, so the sky follows your finger. */
export function dragLook(from: AltAz, dx: number, dy: number, fov: number, height: number): AltAz {
  const perPixel = fov / height;
  const altitude = Math.max(-89, Math.min(89, from.altitude + dy * perPixel));
  // Near the top of the sky the same drag has to turn you further round.
  const spread = Math.max(0.25, Math.cos((from.altitude * Math.PI) / 180));
  const azimuth = (((from.azimuth - (dx * perPixel) / spread) % 360) + 360) % 360;
  return { altitude, azimuth };
}
