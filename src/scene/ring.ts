import { Mesh, ShaderMaterial } from 'three';
import type { OrbitPath } from '../astro/orbit-path';
import type { Vec3 } from '../astro/vec';
import { Ribbon } from './ribbon';
import { shared } from './shared';
import { STROKE_VERTEX } from './stroke-vertex.glsl';
import { STYLES } from './styles.glsl';
import { KEEP_BRIGHTEST } from './trail-line';

export interface RingLook {
  alpha: number;
  /** How much of the ring has been drawn, spreading both ways from what it carries. */
  drawn: number;
  /** How far round the thing it carries is, from 0 to 1. */
  carried: number;
  /** 1 when the marks on the rim travel with what it carries, 0 when they stay put. */
  turning: number;
  /** The middling distance from the eye, for drawing near parts heavier. */
  nearby: number;
  /** 1 for the watched planet. Below a half, the ring is one thin plain line. */
  weight?: number;
}

/** A deferent, epicycle or orbit. plain rings are the faint ideal circles. */
export class Ring {
  readonly object: Mesh;
  private readonly ribbon: Ribbon;
  private readonly material: ShaderMaterial;

  constructor(plain = false) {
    this.ribbon = new Ribbon(260);
    this.material = new ShaderMaterial({
      ...KEEP_BRIGHTEST,
      uniforms: {
        ...shared,
        uReach: { value: plain ? 2 : 8 },
        uNearby: { value: 10 },
        uAlpha: { value: 0 },
        uDrawn: { value: 1 },
        uCarried: { value: 0 },
        uTurning: { value: 0 },
        uWeight: { value: 1 },
      },
      defines: plain ? { PLAIN: '' } : {},
      vertexShader: STROKE_VERTEX,
      fragmentShader: /* glsl */ `
        ${STYLES}
        uniform float uAlpha, uDrawn, uCarried, uTurning, uWeight;
        varying float vAcross, vAlong, vNearness, vDim;
        flat varying float vLength;
        flat varying vec2 vPart;
        flat varying float vCorner;
        void main() {
          float t = vLength > 0.0 ? clamp(vAlong / vLength, 0.0, 1.0) : 0.0;
          // Stretches overlap a little at their ends. Trim that, except round tight corners.
          float over = max(-vAlong, vAlong - vLength);
          if (over > 0.4 && (vCorner < 0.5 || vAlong < 0.0)) discard;
          float off = over > 0.4 ? length(vec2(over, vAcross)) : abs(vAcross);
          float turn = mix(vPart.x, vPart.y, t);
          float perPixel = abs(vPart.y - vPart.x) / max(vLength, 0.001);
          float away = abs(fract(turn - uCarried + 0.5) - 0.5) * 2.0;
          float shown = uAlpha * vDim * (1.0 - smoothstep(uDrawn - 0.04, uDrawn, away * 0.96));
          if (shown < 0.003) discard;
          #ifdef PLAIN
            float dots = smoothstep(0.3, 0.5, abs(fract(turn * 90.0) - 0.5) * 2.0);
            vec3 colour = styleColour() * line(off, 0.35) * dots;
          #else
            vec3 colour = uWeight < 0.5 ? styleColour() * line(off, 0.5) * 0.75 : styledRing(off, -vAcross, turn, turn - uCarried * uTurning, perPixel, vNearness, away);
          #endif
          gl_FragColor = vec4(colour * shown, 1.0);
        }
      `,
    });
    this.object = new Mesh(this.ribbon.geometry, this.material);
    this.object.frustumCulled = false;
    this.object.renderOrder = plain ? 9 : 10;
    this.object.visible = false;
  }

  trace(points: Vec3[], along: OrbitPath['along']): void {
    this.ribbon.fill(points.length, (i, set) => set(points[i].x, points[i].y, points[i].z, along[i]));
  }

  /** Put the ring somewhere in the scene, at a size, turned about the pole. */
  place(centre: Vec3, turn: number, size: number, look: RingLook): void {
    this.object.position.set(centre.x, centre.y, centre.z);
    this.object.rotation.set(0, 0, turn);
    this.object.scale.setScalar(size);
    const { uAlpha, uDrawn, uCarried, uTurning, uNearby, uWeight } = this.material.uniforms;
    uAlpha.value = look.alpha;
    uDrawn.value = look.drawn;
    uCarried.value = look.carried;
    uTurning.value = look.turning;
    uNearby.value = look.nearby;
    uWeight.value = look.weight ?? 1;
    this.object.visible = look.alpha > 0.004 && look.drawn > 0.004;
  }
}
