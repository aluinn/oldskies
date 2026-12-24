import { Group, Mesh, ShaderMaterial } from 'three';
import { gridExaggeration } from '../astro/curvature';
import type { Planet } from '../astro/planets';
import type { Vec3 } from '../astro/vec';
import { unitsFor } from './camera-rig';
import { Ribbon } from './ribbon';
import { shared } from './shared';
import { STROKE_VERTEX } from './stroke-vertex.glsl';
import { KEEP_BRIGHTEST } from './trail-line';

/** How far the grid is pulled in towards the Sun, in scene units. */
const GRID_BEND = 1.5;

/** How many times too strongly the grid is drawn bent. The app says this on screen. */
export const gridFactor = (watched: Planet): number => gridExaggeration(GRID_BEND / unitsFor(watched));

const HALF = 11.55; // Half the grid's width, in scene units.
const LINES = 29;
const PIECES = 72;
/** Rounds off the very middle. Any smaller and the lines would cross each other there. */
const SOFTEN = 1.25;
/** Height of the sheets seen from Earth. Level with your eye a grid would be just a line. */
const SHEET = 1.9;

/** One flat sheet of crossing lines. A point marked -1 lifts the pen between two lines. */
function sheet(height: number): Ribbon {
  const perLine = PIECES + 2;
  const ribbon = new Ribbon(LINES * 2 * perLine);
  ribbon.fill(LINES * 2 * perLine, (i, set) => {
    const line = Math.floor(i / perLine);
    const step = i % perLine;
    if (step === PIECES + 1) return set(0, 0, 0, -1);
    const across = -HALF + ((line % LINES) / (LINES - 1)) * HALF * 2;
    const along = -HALF + (step / PIECES) * HALF * 2;
    if (line < LINES) set(across, along, height, 1);
    else set(along, across, height, 1);
  });
  return ribbon;
}

/**
 * Curved spacetime, pictured as a grid drawn in towards the Sun. The lines bend within their own
 * sheet. There is deliberately no dip: nothing rolls downhill here.
 */
export class SpacetimeGrid {
  readonly object = new Group();
  private readonly level: ShaderMaterial;
  private readonly sheets: ShaderMaterial;

  constructor() {
    const material = () =>
      new ShaderMaterial({
        ...KEEP_BRIGHTEST,
        uniforms: {
          ...shared,
          uReach: { value: 1.5 },
          uNearby: { value: 10 },
          uAlpha: { value: 0 },
          uBend: { value: 0 },
        },
        vertexShader: /* glsl */ `
          uniform float uBend;
          vec3 bent(vec3 p) {
            float r = length(p);
            return p * (1.0 - uBend * r / (r * r + ${(SOFTEN * SOFTEN).toFixed(4)}));
          }
          #define PLACE(p) bent(p)
          #define PEN_UP(from, to) (from < 0.0 || to < 0.0)
          ${STROKE_VERTEX}
        `,
        fragmentShader: /* glsl */ `
          uniform float uAlpha, uPixelRatio;
          varying float vAcross, vAlong, vDim, vFromCentre;
          flat varying float vLength;
          void main() {
            float over = max(-vAlong, vAlong - vLength);
            if (over > 0.4) discard;
            float soft = 0.6 / uPixelRatio;
            float ink = 1.0 - smoothstep(0.35 - soft, 0.35 + soft, abs(vAcross));
            float edge = 1.0 - smoothstep(5.0, 11.0, vFromCentre);
            float bright = 0.24 + 0.4 * exp(-vFromCentre * 0.45);
            gl_FragColor = vec4(vec3(0.66, 0.82, 0.92) * ink * edge * bright * uAlpha * vDim, 1.0);
          }
        `,
      });
    this.level = material();
    this.sheets = material();
    for (const [height, shader] of [[0, this.level], [SHEET, this.sheets], [-SHEET, this.sheets]] as const) {
      const mesh = new Mesh(sheet(height).geometry, shader);
      mesh.frustumCulled = false;
      mesh.renderOrder = 5;
      this.object.add(mesh);
    }
    this.object.visible = false;
  }

  /** amount: 0 none, 1 fully bent. The flat grid arrives first, and then it bends. */
  update(sun: Vec3, amount: number, alpha: number, lift: number, nearby: number): void {
    this.object.visible = amount * alpha > 0.004;
    if (!this.object.visible) return;
    this.object.position.set(sun.x, sun.y, sun.z);
    const shown = Math.min(1, amount * 2.2) * alpha;
    const bend = Math.max(0, (amount - 0.35) / 0.65);
    this.level.uniforms.uAlpha.value = shown * lift;
    this.sheets.uniforms.uAlpha.value = 1.35 * shown * Math.max(0, 1 - lift * 1.6);
    for (const { uniforms } of [this.level, this.sheets]) {
      uniforms.uBend.value = GRID_BEND * bend * bend * (3 - 2 * bend);
      uniforms.uNearby.value = nearby;
    }
  }
}
