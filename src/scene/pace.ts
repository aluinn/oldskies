/** Pixels drawn per screen pixel, from sharpest to quickest. */
const STEPS = [2, 1.5, 1.15];
/** Slower than about 40 pictures a second for this many in a row counts as struggling. */
const SLOW = 1 / 42;
const WINDOW = 50;

/** Watches how fast pictures are being drawn, and asks for fewer pixels if the phone struggles. */
export class Pace {
  private step = 0;
  private count = 0;
  private total = 0;

  get ratio(): number {
    return STEPS[this.step];
  }

  /** Note one picture. Returns true when the ratio has just dropped. */
  note(seconds: number): boolean {
    // A long gap means the app was in the background, not that it is slow.
    if (seconds > 0.2) {
      this.count = this.total = 0;
      return false;
    }
    this.count++;
    this.total += seconds;
    if (this.count < WINDOW) return false;
    const slow = this.total / this.count > SLOW;
    this.count = this.total = 0;
    if (!slow || this.step === STEPS.length - 1) return false;
    this.step++;
    return true;
  }
}
