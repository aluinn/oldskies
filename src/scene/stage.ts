import { PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import type { Vec3 } from '../astro/vec';
import { Pace } from './pace';
import { applyPose, project, type Pose, type ScreenPoint } from './pose';
import { shared } from './shared';

/** The canvas, the camera and the size of the screen. */
export class Stage {
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(60, 1, 0.005, 400);
  width = 1;
  height = 1;
  private readonly renderer: WebGLRenderer;
  private readonly pace = new Pace();

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: 'low-power' });
    this.scene.matrixWorldAutoUpdate = true;
    this.resize();
    addEventListener('resize', () => this.resize());
  }

  resize(): void {
    this.width = Math.max(1, innerWidth);
    this.height = Math.max(1, innerHeight);
    // Beyond twice the pixels, phones slow down and nobody can see the gain.
    const ratio = Math.min(devicePixelRatio || 1, this.pace.ratio);
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(this.width, this.height, false);
    shared.uPixelRatio.value = ratio;
    shared.uScreen.value.set(this.width * ratio, this.height * ratio, 0);
  }

  /** Tell the stage how long the last picture took, so it can ease off on a slow phone. */
  keepPace(seconds: number): void {
    if (this.pace.note(seconds)) this.resize();
  }

  aim(pose: Pose): void {
    applyPose(this.camera, pose, this.width, this.height);
  }

  toScreen(point: Vec3): ScreenPoint {
    return project(point, this.camera, this.width, this.height);
  }

  render(): void {
    this.renderer.render(this.scene, this.camera);
  }
}
