import type { Clock } from '../astro/clock';
import { backwardIntervals, motionOf, type Motion } from '../astro/retrograde';
import type { Planet } from '../astro/planets';
import { button, el } from './dom';

interface Choices {
  goLive: () => void;
  jump: () => void;
}

const WORDS: Record<Motion, string> = {
  forwards: 'moving forwards',
  still: 'standing still',
  backwards: 'going backwards',
};
const PLAY = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 3l12 7-12 7z"/></svg>';
const PAUSE = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 3h4v14H4zM12 3h4v14h-4z"/></svg>';

const DAY = { day: 'numeric', month: 'short', year: 'numeric' } as const;
const DAY_ONLY = new Intl.DateTimeFormat('en-GB', DAY);
const WITH_TIME = new Intl.DateTimeFormat('en-GB', { ...DAY, hour: '2-digit', minute: '2-digit' });

/** The date, the scrubber, play, and the jump to Mars turning back. */
export class TimeBar {
  readonly element: HTMLElement;
  private readonly when = el('time');
  private readonly motion = el('span');
  private readonly play: HTMLButtonElement;
  private readonly slider = el('input', {
    class: 'slider',
    label: 'Date',
    attributes: { type: 'range', step: '0.1' },
  });
  private readonly span: HTMLButtonElement;
  /** One button with two jobs: go and see Mars turn back, or come back to now. */
  readonly jump: HTMLButtonElement;
  private tinted = '';
  private about: Planet | null = null;
  private wasPlaying: boolean | null = null;

  constructor(
    private readonly clock: Clock,
    { goLive, jump }: Choices,
  ) {
    this.play = el('button', { class: 'play', onClick: () => (clock.playing ? clock.pause() : clock.play()) });
    this.span = button('', () => clock.nextSpan(), 'quiet span');
    this.jump = button('', () => (clock.live ? jump() : goLive()));
    this.slider.addEventListener('input', () => clock.scrub(Number(this.slider.value)));
    this.slider.addEventListener('change', () => clock.release());
    this.slider.addEventListener('keydown', (event) => {
      const step = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[event.key];
      if (!step) return;
      event.preventDefault();
      clock.scrub(Math.round(clock.offset) + step);
    });
    this.element = el(
      'section',
      { class: 'time', label: 'Time' },
      el('p', { class: 'when' }, this.when, this.motion),
      el('div', { class: 'scrub' }, this.play, this.slider, this.span),
    );
  }

  update(focus: Planet): void {
    const { clock } = this;
    const { playing, date } = clock;
    if (playing !== this.wasPlaying) {
      this.wasPlaying = playing;
      this.play.innerHTML = playing ? PAUSE : PLAY;
      this.play.setAttribute('aria-label', playing ? 'Pause' : 'Play');
    }
    const settled = !playing && Number.isInteger(clock.offset);
    const text = (settled ? WITH_TIME : DAY_ONLY).format(date);
    if (this.when.textContent !== text || this.about !== focus) {
      this.about = focus;
      this.when.textContent = text;
      const motion = `${focus} is ${WORDS[motionOf(focus, date)]}`;
      this.motion.textContent = motion;
      this.slider.setAttribute('aria-valuetext', `${text}. ${motion}`);
    }
    const go = clock.live ? 'See Mars turn back' : 'Back to now';
    if (this.jump.textContent !== go) this.jump.textContent = go;
    this.span.textContent = clock.span.name;
    this.span.setAttribute('aria-label', `Scrubber covers ${clock.span.name}. Change`);
    this.slider.min = String(clock.from);
    this.slider.max = String(clock.to);
    this.slider.value = String(clock.offset);
    this.tint(focus);
  }

  /** Colour the stretch of the scrubber where the planet goes backwards. */
  private tint(focus: Planet): void {
    const { clock } = this;
    const from = clock.dateAt(clock.from);
    const to = clock.dateAt(clock.to);
    const key = `${focus}:${Math.round(from.getTime() / 3.6e6)}:${clock.span.days}`;
    if (key === this.tinted) return;
    this.tinted = key;
    const at = (date: Date) => ((date.getTime() - from.getTime()) / (to.getTime() - from.getTime())) * 100;
    const stops = backwardIntervals(focus, from, to).map(
      ({ start, end }) =>
        `var(--track) ${at(start).toFixed(2)}%, var(--back) ${at(start).toFixed(2)}%, ` +
        `var(--back) ${at(end).toFixed(2)}%, var(--track) ${at(end).toFixed(2)}%`,
    );
    const line = stops.length ? `linear-gradient(90deg, ${stops.join(', ')})` : 'none';
    this.slider.style.setProperty('--backwards', line);
  }
}
