import { BufferAttribute, BufferGeometry, NormalBlending, Points, ShaderMaterial, Vector3 } from 'three';
import type { PerspectiveCamera } from 'three';
import { normalize, type Vec3 } from '../astro/vec';
import { BELOW_GROUND, shared, SKY_RADIUS } from './shared';

/** The Sun and Moon are both about half a degree wide. They are drawn this many times larger. */
export const DISC_ENLARGED = 3;
const TRUE_WIDTH_DEGREES = 0.52;

/** The Sun or Moon: a round disc, lit from the direction of the Sun. */
export class Disc {
  readonly object: Points;
  private readonly material: ShaderMaterial;
  private readonly position = new BufferAttribute(new Float32Array(3), 3);

  constructor(kind: 'sun' | 'moon') {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', this.position);
    this.material = new ShaderMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: NormalBlending,
      uniforms: {
        ...shared,
        uSize: { value: 10 },
        uAlpha: { value: 1 },
        uSunlight: { value: new Vector3(0, 0, 1) },
        uIsSun: { value: kind === 'sun' ? 1 : 0 },
      },
      vertexShader: /* glsl */ `
        ${BELOW_GROUND}
        uniform float uPixelRatio, uSize, uIsSun;
        varying float vDim;
        void main() {
          vDim = mix(0.4, 1.0, aboveGround(position));
          gl_PointSize = uPixelRatio * uSize * mix(1.3, 5.0, uIsSun);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uSunlight;
        uniform float uSize, uAlpha, uIsSun;
        varying float vDim;
        void main() {
          vec2 p = (gl_PointCoord - 0.5) * vec2(2.0, -2.0) * mix(1.3, 5.0, uIsSun);
          float r = length(p);
          float edge = 2.0 / uSize;
          float disc = 1.0 - smoothstep(1.0 - edge, 1.0 + edge * 0.3, r);
          if (uIsSun > 0.5) {
            float halo = 0.42 * exp(-max(r - 1.0, 0.0) * 1.5) * (1.0 - smoothstep(2.5, 5.0, r));
            gl_FragColor = vec4(vec3(1.0, 0.94, 0.80), max(disc, halo) * uAlpha * vDim);
          } else {
            vec3 surface = vec3(p, sqrt(max(0.0, 1.0 - r * r)));
            float lit = smoothstep(-0.05, 0.12, dot(surface, uSunlight));
            vec3 colour = mix(vec3(0.105, 0.115, 0.13), vec3(0.93, 0.92, 0.87), lit);
            gl_FragColor = vec4(colour * vDim, disc * uAlpha);
          }
        }
      `,
    });
    this.object = new Points(geometry, this.material);
    this.object.frustumCulled = false;
    this.object.renderOrder = 45;
  }

  update(direction: Vec3, toSun: Vec3, camera: PerspectiveCamera, height: number, alpha = 1): void {
    const d = normalize(direction);
    this.position.setXYZ(0, d.x * SKY_RADIUS, d.y * SKY_RADIUS, d.z * SKY_RADIUS);
    this.position.needsUpdate = true;
    const perDegree = height / 2 / Math.tan((camera.fov * Math.PI) / 360) * (Math.PI / 180);
    const { uSize, uAlpha, uSunlight } = this.material.uniforms;
    uSize.value = Math.max(9, TRUE_WIDTH_DEGREES * DISC_ENLARGED * perDegree);
    uAlpha.value = alpha;
    this.object.visible = alpha > 0.004;

    // The Sun's direction as seen across the disc: right, up, and out towards the viewer.
    const towards = new Vector3(-d.x, -d.y, -d.z);
    const up = new Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
    const right = new Vector3().crossVectors(up, towards).normalize();
    up.crossVectors(towards, right);
    const s = normalize(toSun);
    const sun = new Vector3(s.x, s.y, s.z);
    uSunlight.value.set(sun.dot(right), sun.dot(up), sun.dot(towards));
  }
}
