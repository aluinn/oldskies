/** One full turn of the stars, in ordinary days: about four minutes short of 24 hours. */
export const STAR_DAY = 0.99726957;
const MILLISECONDS = 86_400_000;

export interface Span {
  name: string;
  days: number;
}

export const SPANS: Span[] = [
  { name: '30 days', days: 30 },
  { name: '6 months', days: 183 },
  { name: '2 years', days: 730 },
];

/** How long pressing play takes to cross the whole span, in seconds. */
const CROSSING = 22;

/**
 * The time being shown. Left alone, it is simply now.
 *
 * When you move it, it counts in star days from a fixed moment. After any whole number of star
 * days the stars are back in the same place, so they hold still while the planets wander.
 * It always comes to rest on a whole star day, so a paused sky is a real one.
 */
export class Clock {
  playing = false;
  spanIndex = 1;
  /** Where the scrubber starts, in star days from the fixed moment. */
  from = 0;
  private held: Date | null = null;
  private moved = 0;
  private resting = true;

  constructor(private readonly now: () => Date = () => new Date()) {}

  get live(): boolean {
    return this.held === null;
  }

  /** The moment that sets which way is up. It stays fixed while the days run. */
  get anchor(): Date {
    return this.held ?? this.now();
  }

  /** Star days from the fixed moment. */
  get offset(): number {
    return this.moved;
  }

  get date(): Date {
    return this.dateAt(this.moved);
  }

  get span(): Span {
    return SPANS[this.spanIndex];
  }

  get to(): number {
    return this.from + this.span.days;
  }

  /** Days shown per second while playing. */
  get speed(): number {
    return this.span.days / CROSSING;
  }

  dateAt(offset: number): Date {
    return new Date(this.anchor.getTime() + offset * STAR_DAY * MILLISECONDS);
  }

  goLive(): void {
    this.held = null;
    this.moved = 0;
    this.from = 0;
    this.playing = false;
    this.resting = true;
  }

  /** Hold a chosen moment, with the scrubber starting some days before it. */
  jumpTo(moment: Date, daysBefore: number): void {
    this.held = moment;
    this.moved = 0;
    this.from = -daysBefore;
    this.playing = false;
    this.resting = true;
  }

  /** Move by hand. Call release() when the hand lets go. */
  scrub(offset: number): void {
    this.held ??= this.now();
    this.playing = false;
    this.resting = true;
    this.moved = Math.max(this.from, Math.min(this.to, offset));
  }

  release(): void {
    this.resting = false;
  }

  play(): void {
    this.held ??= this.now();
    if (this.moved >= this.to - 0.5) this.moved = this.from;
    this.playing = true;
  }

  pause(): void {
    this.playing = false;
    this.resting = false;
  }

  nextSpan(): void {
    this.spanIndex = (this.spanIndex + 1) % SPANS.length;
    if (this.moved > this.to) this.from = Math.round(this.moved - this.span.days / 2);
  }

  tick(seconds: number): void {
    if (this.playing) {
      this.moved = Math.min(this.to, this.moved + this.speed * seconds);
      if (this.moved >= this.to) this.pause();
    } else if (!this.resting) {
      const whole = Math.round(this.moved);
      this.moved += (whole - this.moved) * (1 - Math.exp(-seconds * 9));
      if (Math.abs(whole - this.moved) < 0.002) {
        this.moved = whole;
        this.resting = true;
      }
    }
  }
}
