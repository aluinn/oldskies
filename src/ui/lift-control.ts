/** Higher is quicker. Pulling back takes about two seconds, so you can see where you went. */
const STIFFNESS = 3.4;

/** How far you have pulled back: 0 is your own view from Earth, 1 is right above. */
export class LiftControl {
  value = 0;
  target = 0;
  /** With reduced motion, cut between the two instead of flying. */
  calm = false;
  /** 1 normally; dips to 0 and back when cutting. */
  fade = 1;
  private speed = 0;
  private held: number | null = null;

  get isUp(): boolean {
    return this.target === 1;
  }

  grab(): void {
    this.held = this.value;
    this.speed = 0;
  }

  /**
   * ratio: how far apart the fingers are now, compared with when they landed. Pinching either
   * way does the one thing it can do: leave the ground, or come back to it.
   */
  pinch(ratio: number): void {
    if (this.held === null || this.calm) return;
    const amount = Math.min(1, Math.abs(Math.log2(ratio)) * 0.9);
    this.value = this.target === 1 ? Math.max(0, this.held - amount) : Math.min(1, this.held + amount);
  }

  release(ratio: number): void {
    if (this.held === null) return;
    const meant = this.calm ? Math.abs(Math.log2(ratio)) > 0.3 : Math.abs(this.value - this.target) > 0.18;
    this.held = null;
    if (meant) this.toggle();
  }

  toggle(): void {
    this.goTo(this.isUp ? 0 : 1);
  }

  goTo(target: 0 | 1): void {
    this.held = null;
    this.target = target;
    if (!this.calm || this.value === target) return;
    this.value = target;
    this.speed = 0;
    this.fade = 0;
  }

  /** Mouse wheel or trackpad: away from you pulls back. */
  wheel(amount: number): void {
    if (this.calm) return this.goTo(amount > 0 ? 1 : 0);
    this.value = Math.max(0, Math.min(1, this.value + amount / 700));
    this.target = amount > 0 ? 1 : 0;
  }

  tick(seconds: number): void {
    this.fade = Math.min(1, this.fade + seconds * 3);
    if (this.held !== null) return;
    const steps = Math.max(1, Math.ceil(seconds / 0.008));
    const dt = seconds / steps;
    for (let i = 0; i < steps; i++) {
      this.speed += (STIFFNESS * STIFFNESS * (this.target - this.value) - 2 * STIFFNESS * this.speed) * dt;
      this.value += this.speed * dt;
    }
    this.value = Math.max(0, Math.min(1, this.value));
    if (Math.abs(this.target - this.value) < 0.0005 && Math.abs(this.speed) < 0.005) {
      this.value = this.target;
      this.speed = 0;
    }
  }
}
