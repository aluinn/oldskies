import { BufferAttribute, BufferGeometry, Group, Mesh, ShaderMaterial, Vector3 } from 'three';
import { lerp, type Vec3 } from '../astro/vec';
import { Ribbon } from './ribbon';
import { BELOW_GROUND, shared } from './shared';
import { STROKE_VERTEX } from './stroke-vertex.glsl';
import { STYLES } from './styles.glsl';
import { KEEP_BRIGHTEST } from './trail-line';

const PIECES = 18;

/** A straight arm with a head, drawn in whichever style is showing. */
export class ArrowLine {
  readonly object = new Group();
  private readonly ribbon = new Ribbon(PIECES + 1);
  private readonly rod: ShaderMaterial;
  private readonly head: ShaderMaterial;

  constructor(headSize = 1) {
    this.rod = new ShaderMaterial({
      ...KEEP_BRIGHTEST,
      uniforms: { ...shared, uReach: { value: 5 }, uNearby: { value: 10 }, uAlpha: { value: 0 } },
      vertexShader: STROKE_VERTEX,
      fragmentShader: /* glsl */ `
        ${STYLES}
        uniform float uAlpha;
        varying float vAcross, vAlong, vNearness, vDim;
        flat varying float vLength;
        flat varying vec2 vPart;
        void main() {
          float t = vLength > 0.0 ? clamp(vAlong / vLength, 0.0, 1.0) : 0.0;
          float over = max(-vAlong, vAlong - vLength);
          bool outerEnd = (vAlong < 0.0 && vPart.x < 0.001) || (vAlong > vLength && vPart.y > 0.999);
          if (over > 0.6 && !outerEnd) discard;
          float off = over > 0.6 ? length(vec2(over, vAcross)) : abs(vAcross);
          float part = mix(vPart.x, vPart.y, t);
          gl_FragColor = vec4(styledRod(off, vAcross, part * 400.0, vNearness, 1.0 - part) * uAlpha * vDim, 1.0);
        }
      `,
    });
    this.head = new ShaderMaterial({
      ...KEEP_BRIGHTEST,
      uniforms: {
        ...shared,
        uTail: { value: new Vector3() },
        uTip: { value: new Vector3() },
        uAlpha: { value: 0 },
        uSize: { value: headSize },
      },
      vertexShader: /* glsl */ `
        ${BELOW_GROUND}
        uniform vec3 uTail, uTip, uScreen;
        uniform float uPixelRatio, uSize;
        varying vec2 vAt;
        varying float vShown;
        void main() {
          vec4 tail = viewMatrix * vec4(uTail, 1.0);
          vec4 tip = viewMatrix * vec4(uTip, 1.0);
          const float EYE = -0.02;
          if (tip.z > EYE) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
          if (tail.z > EYE) tail = mix(tip, tail, (EYE - tip.z) / (tail.z - tip.z));
          vec4 a = projectionMatrix * tail;
          vec4 b = projectionMatrix * tip;
          vec2 middle = uScreen.xy * 0.5;
          vec2 from = a.xy / a.w * middle;
          vec2 to = b.xy / b.w * middle;
          float size = length(to - from);
          vec2 along = size > 0.0001 ? (to - from) / size : vec2(1.0, 0.0);
          vec2 across = vec2(-along.y, along.x);
          // An arrow seen end on is just a dot, so its head fades away.
          vShown = smoothstep(10.0, 34.0, size / uPixelRatio) * mix(0.35, 1.0, aboveGround(uTip - cameraPosition));
          // The tip stops 5 pixels short, so it points at the planet without covering it.
          vAt = vec2(position.x * 16.0 - 1.0, position.y * 8.0);
          vec2 at = to + (along * (vAt.x - 19.0) + across * vAt.y) * uSize * uPixelRatio;
          gl_Position = vec4(at / middle, 0.0, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        ${STYLES}
        uniform float uAlpha;
        varying vec2 vAt;
        varying float vShown;
        void main() {
          // vAt.x runs from 0 at the back of the head to 14 at its tip.
          float halfWidth = 5.2 * (1.0 - vAt.x / 14.0);
          float inside = min(halfWidth - abs(vAt.y), vAt.x);
          float soft = 0.7 / uPixelRatio;
          float solid = smoothstep(-soft, soft, inside);
          float rough = smoothstep(-soft, soft, inside - 1.3 * noise(vAt * 0.9));
          float open = solid * max(1.0 - smoothstep(0.5, 1.0, inside), line(abs(fract(vAt.x * 0.45) - 0.5) * 2.2, 0.35) * step(vAt.y, 0.0));
          vec3 colour = uStyle.x * mix(BRASS_DARK, BRASS_LIGHT, 0.55 + 0.45 * step(0.0, vAt.y)) * solid
            + uStyle.y * INK * rough + uStyle.z * PLATE * open + uStyle.w * COLD * solid * 0.4;
          gl_FragColor = vec4(colour * uAlpha * vShown, 1.0);
        }
      `,
    });
    const corners = new BufferGeometry();
    corners.setAttribute('position', new BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3));
    corners.setIndex([0, 1, 2, 0, 2, 3]);
    for (const [geometry, material, order] of [
      [this.ribbon.geometry, this.rod, 12],
      [corners, this.head, 14],
    ] as const) {
      const mesh = new Mesh(geometry, material);
      mesh.frustumCulled = false;
      mesh.renderOrder = order;
      this.object.add(mesh);
    }
  }

  place(tail: Vec3, head: Vec3, alpha: number, nearby: number): void {
    this.object.visible = alpha > 0.004;
    if (!this.object.visible) return;
    this.ribbon.fill(PIECES + 1, (i, set) => {
      const p = lerp(tail, head, i / PIECES);
      set(p.x, p.y, p.z, i / PIECES);
    });
    this.rod.uniforms.uAlpha.value = alpha;
    this.rod.uniforms.uNearby.value = nearby;
    this.head.uniforms.uAlpha.value = alpha;
    this.head.uniforms.uTail.value.set(tail.x, tail.y, tail.z);
    this.head.uniforms.uTip.value.set(head.x, head.y, head.z);
  }
}
