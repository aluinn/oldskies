import { BackSide, Mesh, ShaderMaterial, SphereGeometry } from 'three';
import { BELOW_GROUND, rgb, shared } from './shared';

/** The dark itself: night sky, a faint paling at the horizon, and the ground. */
export function createBackdrop(): Mesh {
  const material = new ShaderMaterial({
    side: BackSide,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      ...shared,
      uNight: { value: rgb('#080a0d') },
      uAir: { value: rgb('#141a1d') },
      uEarth: { value: rgb('#0c0c0a') },
      uLine: { value: rgb('#4a4a40') },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDirection;
      void main() {
        vDirection = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      ${BELOW_GROUND}
      uniform vec3 uNight, uAir, uEarth, uLine;
      varying vec3 vDirection;
      void main() {
        float height = dot(normalize(vDirection), uZenith);
        vec3 sky = mix(uAir, uNight, smoothstep(0.0, 0.42, height));
        vec3 ground = mix(uEarth, uNight * 0.7, smoothstep(0.0, -0.7, height));
        float edge = fwidth(height);
        vec3 seen = mix(ground, sky, smoothstep(-edge, edge, height));
        seen = mix(seen, uLine, 0.8 * (1.0 - smoothstep(0.0, 1.6 * edge, abs(height))));
        seen = mix(seen, uNight, smoothstep(0.0, 0.6, uLift));
        // A little noise hides the steps between very dark shades.
        float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
        gl_FragColor = vec4(seen + (grain - 0.5) / 255.0, 1.0);
      }
    `,
  });
  const mesh = new Mesh(new SphereGeometry(50, 48, 32), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -100;
  // The sky has no parallax: it goes wherever the camera goes.
  mesh.onBeforeRender = (_renderer, _scene, camera) => {
    mesh.position.setFromMatrixPosition(camera.matrixWorld);
    mesh.updateMatrixWorld();
    mesh.modelViewMatrix.multiplyMatrices(camera.matrixWorldInverse, mesh.matrixWorld);
  };
  return mesh;
}
