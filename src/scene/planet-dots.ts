import {
  BufferAttribute, BufferGeometry, CustomBlending, OneFactor, OneMinusSrcAlphaFactor, Points, ShaderMaterial, Vector3,
} from 'three';
import { PLANETS, type Planet } from '../astro/planets';
import { normalize, type Vec3 } from '../astro/vec';
import { BELOW_GROUND, rgb, shared, SKY_RADIUS } from './shared';

export const PLANET_COLOUR: Record<Planet, string> = {
  Mercury: '#d2c8bb',
  Venus: '#fff4d8',
  Mars: '#ff9058',
  Jupiter: '#f6e3c2',
  Saturn: '#ead7a0',
};

/** The planets as dots on the sky. The dot's place never depends on which view is showing. */
export class PlanetDots {
  readonly object: Points;
  private readonly positions = new BufferAttribute(new Float32Array(PLANETS.length * 3), 3);
  private readonly glow = new BufferAttribute(new Float32Array(PLANETS.length), 1);

  constructor() {
    const colours = new Float32Array(PLANETS.length * 3);
    PLANETS.forEach((planet, i) => {
      const c: Vector3 = rgb(PLANET_COLOUR[planet]);
      colours.set([c.x, c.y, c.z], i * 3);
    });
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', this.positions);
    geometry.setAttribute('aColour', new BufferAttribute(colours, 3));
    geometry.setAttribute('aGlow', this.glow);
    const material = new ShaderMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      // The dot covers whatever is behind it, and only its glow is added. So a planet looks the
      // same with or without machinery.
      blending: CustomBlending,
      blendSrc: OneFactor,
      blendDst: OneMinusSrcAlphaFactor,
      uniforms: { ...shared },
      vertexShader: /* glsl */ `
        ${BELOW_GROUND}
        uniform float uPixelRatio;
        attribute vec3 aColour;
        attribute float aGlow;
        varying vec3 vColour;
        varying float vGlow, vSize, vDim;
        void main() {
          vColour = aColour;
          vGlow = aGlow;
          vDim = mix(0.45, 1.0, aboveGround(position));
          vSize = mix(26.0, 64.0, aGlow);
          gl_PointSize = uPixelRatio * vSize;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vColour;
        varying float vGlow, vSize, vDim;
        void main() {
          float r = length(gl_PointCoord - 0.5) * vSize; // distance from the centre, CSS pixels
          float radius = mix(2.3, 3.4, vGlow);
          float core = 1.0 - smoothstep(radius - 0.7, radius + 0.7, r);
          float halo = exp(-r / mix(3.2, 6.5, vGlow)) * (1.0 - smoothstep(vSize * 0.3, vSize * 0.5, r));
          vec3 light = mix(vColour, vec3(1.0), 0.12 * core) * core + vColour * halo * mix(0.35, 0.55, vGlow) * (1.0 - core);
          gl_FragColor = vec4(light * vDim, core);
        }
      `,
    });
    this.object = new Points(geometry, material);
    this.object.frustumCulled = false;
    this.object.renderOrder = 50;
  }

  update(direction: (planet: Planet) => Vec3, focus: Planet): void {
    PLANETS.forEach((planet, i) => {
      const d = normalize(direction(planet));
      this.positions.setXYZ(i, d.x * SKY_RADIUS, d.y * SKY_RADIUS, d.z * SKY_RADIUS);
      this.glow.setX(i, planet === focus ? 1 : 0.2);
    });
    this.positions.needsUpdate = true;
    this.glow.needsUpdate = true;
  }
}
