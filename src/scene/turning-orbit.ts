import { Mesh, ShaderMaterial } from 'three';
import { axisOf, drawnTurnPerOrbit, turnAbout } from '../astro/curvature';
import { orbitPath } from '../astro/orbit-path';
import type { Vec3 } from '../astro/vec';
import { Ribbon } from './ribbon';
import { shared } from './shared';
import { STROKE_VERTEX } from './stroke-vertex.glsl';
import { KEEP_BRIGHTEST } from './trail-line';

const LAPS = 14;
const YEAR = 86_400_000 * 365;

/**
 * Mercury's last few trips round the Sun, each turned a little back from the one after it. The
 * newest is its true orbit, so Mercury itself stays exactly where it really is.
 */
export class TurningOrbit {
  readonly object: Mesh;
  private readonly ribbon: Ribbon;
  private readonly material: ShaderMaterial;
  private tracedFor = NaN;
  /** The oldest lap, for its name. */
  oldest: Vec3[] = [];

  constructor() {
    this.ribbon = new Ribbon(LAPS * 122);
    this.material = new ShaderMaterial({
      ...KEEP_BRIGHTEST,
      uniforms: { ...shared, uReach: { value: 1.6 }, uNearby: { value: 10 }, uAlpha: { value: 0 } },
      vertexShader: `#define PEN_UP(from, to) (from < 0.0 || to < 0.0)\n${STROKE_VERTEX}`,
      fragmentShader: /* glsl */ `
        uniform float uAlpha, uPixelRatio;
        varying float vAcross, vAlong, vDim, vFromCentre;
        flat varying float vLength;
        flat varying vec2 vPart;
        void main() {
          if (max(-vAlong, vAlong - vLength) > 0.4) discard;
          float soft = 0.6 / uPixelRatio;
          float ink = 1.0 - smoothstep(0.4 - soft, 0.4 + soft, abs(vAcross));
          // Brighter where the orbit comes closest to the Sun, because that is the part to watch.
          float close = 1.0 - smoothstep(0.307, 0.36, vFromCentre);
          float bright = mix(0.2, 1.0, close) * mix(0.75, 0.2, vPart.x);
          gl_FragColor = vec4(vec3(0.72, 0.88, 0.97) * ink * bright * uAlpha * vDim, 1.0);
        }
      `,
    });
    this.object = new Mesh(this.ribbon.geometry, this.material);
    this.object.frustumCulled = false;
    this.object.renderOrder = 8;
    this.object.visible = false;
  }

  private trace(date: Date): void {
    if (Math.abs(date.getTime() - this.tracedFor) < 2 * YEAR) return;
    this.tracedFor = date.getTime();
    const path = orbitPath('Mercury', date, 120);
    const axis = axisOf(path);
    const turn = drawnTurnPerOrbit();
    const lap = (back: number) => path.points.map((p) => turnAbout(p, axis, -turn * back));
    const laps = Array.from({ length: LAPS }, (_, i) => lap(i + 1));
    this.oldest = laps[LAPS - 1];
    this.ribbon.fill(LAPS * 122, (i, set) => {
      const back = Math.floor(i / 122);
      const step = i % 122;
      if (step === 121) return set(0, 0, 0, -1);
      const { x, y, z } = laps[back][step];
      set(x, y, z, back / LAPS);
    });
  }

  update(date: Date, sun: Vec3, size: number, alpha: number, nearby: number): void {
    this.object.visible = alpha > 0.004;
    if (!this.object.visible) return;
    this.trace(date);
    this.object.position.set(sun.x, sun.y, sun.z);
    this.object.scale.setScalar(size);
    this.material.uniforms.uAlpha.value = alpha;
    this.material.uniforms.uNearby.value = nearby;
  }
}
