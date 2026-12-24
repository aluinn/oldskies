import { AdditiveBlending, BufferAttribute, BufferGeometry, Points, ShaderMaterial } from 'three';
import type { Star } from '../astro/stars';
import { BELOW_GROUND, shared, SKY_RADIUS } from './shared';

/** Star colours are real but faint to the eye, so they are kept close to white. */
function starColour(index: number): [number, number, number] {
  const t = Math.max(-0.3, Math.min(1.8, index));
  if (t < 0.4) {
    const cool = (0.4 - t) / 0.7;
    return [0.93 - 0.18 * cool, 0.95 - 0.08 * cool, 1];
  }
  const warm = (t - 0.4) / 1.4;
  return [1, 0.95 - 0.2 * warm, 0.92 - 0.42 * warm];
}

export function createStarField(stars: Star[]): Points {
  const positions = new Float32Array(stars.length * 3);
  const colours = new Float32Array(stars.length * 3);
  const magnitudes = new Float32Array(stars.length);
  stars.forEach(({ direction, colour, magnitude }, i) => {
    positions.set([direction.x * SKY_RADIUS, direction.y * SKY_RADIUS, direction.z * SKY_RADIUS], i * 3);
    colours.set(starColour(colour), i * 3);
    magnitudes[i] = magnitude;
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setAttribute('aColour', new BufferAttribute(colours, 3));
  geometry.setAttribute('aMagnitude', new BufferAttribute(magnitudes, 1));

  const material = new ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { ...shared },
    vertexShader: /* glsl */ `
      ${BELOW_GROUND}
      uniform float uPixelRatio;
      attribute vec3 aColour;
      attribute float aMagnitude;
      varying vec3 vColour;
      varying float vAlpha;
      void main() {
        // 0 for the faintest star here, 1 for Sirius.
        float glow = clamp((5.0 - aMagnitude) / 6.4, 0.0, 1.0);
        vColour = aColour;
        // Pulled back, only the belt of sky the planets move through is kept.
        float belt = 1.0 - smoothstep(0.10, 0.24, abs(normalize(position).z));
        float kept = mix(1.0, 0.75 * belt, smoothstep(0.05, 0.7, uLift));
        vAlpha = mix(0.32, 1.0, pow(glow, 0.8)) * aboveGround(position) * kept;
        gl_PointSize = uPixelRatio * (1.9 + 6.2 * pow(glow, 1.7));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColour;
      varying float vAlpha;
      void main() {
        float r = length(gl_PointCoord - 0.5) * 2.0;
        float light = (1.0 - smoothstep(0.25, 1.0, r));
        gl_FragColor = vec4(vColour * light * vAlpha, 1.0);
      }
    `,
  });
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = -50;
  return points;
}
