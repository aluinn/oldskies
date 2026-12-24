import { CustomBlending, MaxEquation, Mesh, OneFactor, ShaderMaterial } from 'three';
import { Ribbon } from './ribbon';
import { rgb, shared } from './shared';
import { STROKE_VERTEX } from './stroke-vertex.glsl';

/**
 * Where lines cross or overlap, keep the brighter one instead of adding them up. This is what
 * lets many see-through stretches join into one clean line.
 */
export const KEEP_BRIGHTEST = {
  transparent: true,
  depthTest: false,
  depthWrite: false,
  blending: CustomBlending,
  blendEquation: MaxEquation,
  blendSrc: OneFactor,
  blendDst: OneFactor,
} as const;

/** A planet's path: solid where it has been, dotted where it is going. */
export class TrailLine {
  readonly object: Mesh;
  readonly ribbon: Ribbon;
  private readonly material: ShaderMaterial;

  /** closed: a loop with no beginning or end, so nothing fades. */
  constructor(capacity: number, colour: string, width: number, closed = false) {
    this.ribbon = new Ribbon(capacity);
    this.material = new ShaderMaterial({
      ...KEEP_BRIGHTEST,
      uniforms: {
        ...shared,
        uReach: { value: width / 2 + 1 },
        uNearby: { value: 10 },
        uColour: { value: rgb(colour) },
        uWidth: { value: width },
        uNow: { value: 0.5 },
        uAlpha: { value: 0 },
        uDots: { value: 100 },
      },
      defines: closed ? { CLOSED: '' } : {},
      vertexShader: STROKE_VERTEX,
      fragmentShader: /* glsl */ `
        uniform vec3 uColour;
        uniform float uWidth, uNow, uAlpha, uDots;
        varying float vAcross, vAlong, vNearness, vDim;
        flat varying float vLength;
        flat varying vec2 vPart;
        void main() {
          float t = vLength > 0.0 ? clamp(vAlong / vLength, 0.0, 1.0) : 0.0;
          float off = length(vec2(vAlong - t * vLength, vAcross));
          float part = mix(vPart.x, vPart.y, t);
          bool past = part <= uNow;
          float width = uWidth * (past ? 1.0 : 0.8);
          float ink = 1.0 - smoothstep(width * 0.5 - 0.5, width * 0.5 + 0.5, off);
          float age = past ? mix(0.3, 1.0, smoothstep(uNow - 0.6, uNow, part)) : 0.42;
          if (!past) ink *= smoothstep(0.25, 0.5, abs(fract(part * uDots) - 0.5) * 2.0);
          #ifdef CLOSED
            age = 1.0;
            float ends = 1.0;
          #else
            float ends = smoothstep(0.0, 0.05, part) * smoothstep(1.0, 0.95, part);
          #endif
          gl_FragColor = vec4(uColour * ink * age * ends * uAlpha * vDim, 1.0);
        }
      `,
    });
    this.object = new Mesh(this.ribbon.geometry, this.material);
    this.object.frustumCulled = false;
    this.object.renderOrder = 20;
  }

  /** now: how far along the line the planet is. dots: how many dots the whole line would hold. */
  style(alpha: number, now: number, dots: number, nearby: number): void {
    const { uAlpha, uNow, uDots, uNearby } = this.material.uniforms;
    uAlpha.value = alpha;
    uNow.value = now;
    uDots.value = dots;
    uNearby.value = nearby;
    this.object.visible = alpha > 0.004;
  }
}
