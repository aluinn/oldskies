import { BufferAttribute, BufferGeometry, Points, ShaderMaterial, Vector3 } from 'three';
import type { Vec3 } from '../astro/vec';
import { BELOW_GROUND, rgb, shared } from './shared';
import { STYLES } from './styles.glsl';

/** A small round body inside the machine: Earth, the Sun, a planet, or a pivot. */
export class Marker {
  readonly object: Points;
  private readonly material: ShaderMaterial;

  /** kind: disc is solid, ring is hollow, rayed is the Sun. Without a colour it takes the style's. */
  constructor(kind: 'disc' | 'ring' | 'rayed', radius: number, colour?: string) {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(3), 3));
    this.material = new ShaderMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        ...shared,
        uRadius: { value: radius },
        uAlpha: { value: 0 },
        uColour: { value: colour ? rgb(colour) : new Vector3() },
        uStyled: { value: colour ? 0 : 1 },
        uKind: { value: { disc: 0, ring: 1, rayed: 2 }[kind] },
      },
      vertexShader: /* glsl */ `
        ${BELOW_GROUND}
        uniform float uPixelRatio, uRadius;
        varying float vDim;
        void main() {
          vec3 world = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
          vDim = mix(0.4, 1.0, aboveGround(world - cameraPosition));
          gl_PointSize = (uRadius * 5.0 + 4.0) * uPixelRatio;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        ${STYLES}
        uniform vec3 uColour;
        uniform float uRadius, uAlpha, uStyled, uKind;
        varying float vDim;
        void main() {
          vec2 p = (gl_PointCoord - 0.5) * (uRadius * 5.0 + 4.0);
          float r = length(p);
          vec3 colour = mix(uColour, styleColour(), uStyled);
          float solid = line(r, uRadius);
          float ink = solid;
          if (uKind > 1.5) {
            // Rays belong to the older pictures and fade in the later ones.
            float angle = atan(p.y, p.x) / 6.2832;
            float ray = line(abs(fract(angle * 12.0 + 0.5) - 0.5) / 12.0 * 6.2832 * r, 0.75 * (1.0 - (r - uRadius) / (uRadius * 1.4)));
            float rays = ray * step(uRadius + 2.0, r) * step(r, uRadius * 2.2);
            ink = max(solid, rays * (uStyle.x + uStyle.y + uStyle.z * 0.6));
          } else if (uKind > 0.5) {
            ink = line(abs(r - uRadius), 0.6);
          }
          if (ink * uAlpha < 0.004) discard;
          gl_FragColor = vec4(colour * vDim, ink * uAlpha);
        }
      `,
    });
    this.object = new Points(geometry, this.material);
    this.object.frustumCulled = false;
    this.object.renderOrder = 30;
    this.object.visible = false;
  }

  place(at: Vec3, alpha: number): void {
    this.object.position.set(at.x, at.y, at.z);
    this.material.uniforms.uAlpha.value = alpha;
    this.object.visible = alpha > 0.004;
  }
}
