import { Vector3, Vector4 } from 'three';

/**
 * How far away the sky is drawn. It is only a backdrop: from Earth, at the centre, its size
 * makes no difference to where anything appears.
 */
export const SKY_RADIUS = 12.5;

/** Colours are written straight to the screen, so there is no colour-space conversion to undo. */
export function rgb(hex: string): Vector3 {
  const n = parseInt(hex.slice(1), 16);
  return new Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

/** Values that every shader reads from the same place. */
export const shared = {
  /** Straight up from where you stand. */
  uZenith: { value: new Vector3(0, 0, 1) },
  /** 0 looking up from Earth, 1 pulled right back. */
  uLift: { value: 0 },
  uPixelRatio: { value: 1 },
  /** Shares of the four drawing styles: brass, ink, engraving, light. */
  uStyle: { value: new Vector4(1, 0, 0, 0) },
  /** Screen size in device pixels. */
  uScreen: { value: new Vector3(1, 1, 0) },
};

/** Shader code that dims whatever is below your horizon, and stops doing so as you pull back. */
export const BELOW_GROUND = /* glsl */ `
  uniform vec3 uZenith;
  uniform float uLift;
  float aboveGround(vec3 direction) {
    float height = dot(normalize(direction), uZenith);
    return mix(mix(0.22, 1.0, smoothstep(-0.012, 0.004, height)), 1.0, uLift);
  }
`;
