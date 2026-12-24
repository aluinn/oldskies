import { LAST_VIEW } from '../astro/views';

const clamp = (x: number, low: number, high: number) => Math.max(low, Math.min(high, x));

/**
 * Where you are between the views. Your finger moves it directly, so you can hold the change
 * half way and look at it. When you let go it settles on the nearest view, or the next one if
 * you flicked.
 */
export class Swipe {
  position = 0;
  /** The view it is heading for. */
  target = 0;
  /** With reduced motion, views change with a fade instead of a slide. */
  calm = false;
  /** 1 normally; dips to 0 and back during a calm change. */
  fade = 1;
  private speed = 0;
  private held: number | null = null;

  get holding(): boolean {
    return this.held !== null;
  }

  grab(): void {
    this.held = this.position;
    this.speed = 0;
  }

  /** screens: how far the finger has gone since grab(), in screen widths. Left is negative. */
  drag(screens: number): void {
    if (this.held === null) return;
    // One view per swipe, with a little give at the ends.
    const start = Math.round(this.held);
    this.position = clamp(this.held - screens * 1.35, Math.max(-0.12, start - 1), Math.min(LAST_VIEW + 0.12, start + 1));
  }

  /** flick: finger speed on release, in screen widths per second. */
  release(flick = 0): void {
    if (this.held === null) return;
    const start = Math.round(this.held);
    const carried = Math.abs(flick) > 0.45 ? start - Math.sign(flick) : Math.round(this.position);
    this.target = clamp(carried, Math.max(0, start - 1), Math.min(LAST_VIEW, start + 1));
    this.held = null;
    if (this.calm) this.cut();
  }

  goTo(view: number): void {
    this.held = null;
    this.target = clamp(view, 0, LAST_VIEW);
    if (this.calm) this.cut();
  }

  private cut(): void {
    if (this.position !== this.target) this.fade = 0;
    this.position = this.target;
    this.speed = 0;
  }

  tick(seconds: number): void {
    this.fade = Math.min(1, this.fade + seconds * 3);
    if (this.held !== null) return;
    // A spring that never overshoots. Short steps keep it steady on a slow phone.
    const steps = Math.max(1, Math.ceil(seconds / 0.008));
    const dt = seconds / steps;
    for (let i = 0; i < steps; i++) {
      this.speed += (STIFFNESS * STIFFNESS * (this.target - this.position) - 2 * STIFFNESS * this.speed) * dt;
      this.position += this.speed * dt;
    }
    if (Math.abs(this.target - this.position) < 0.0004 && Math.abs(this.speed) < 0.004) {
      this.position = this.target;
      this.speed = 0;
    }
  }
}

/** Higher is quicker. At this value a change takes about a second and a half, slow enough to follow. */
const STIFFNESS = 4.2;
