import { VIEWS, type View } from '../astro/views';
import { CARDS } from '../data/cards';
import { VIEW_TEXT } from '../data/view-text';
import type { Planet } from '../astro/planets';
import { el } from './dom';

/** The row of names. The one you are on sits at the left, and the next ones wait beside it. */
export class ViewStrip {
  readonly element: HTMLElement;
  /** Swiping here always changes the view, even when dragging the sky means looking around. */
  readonly row = el('div', { class: 'strip' });
  private readonly names: HTMLButtonElement[];
  private readonly line = el('p', { class: 'line', attributes: { 'aria-live': 'polite' } });
  private readonly note = el('p', { class: 'note' });
  private readonly card = el('div', { class: 'card', attributes: { 'aria-live': 'polite', hidden: '' } });
  private readonly more = el('button', { class: 'more', text: 'More', onClick: () => this.read(true) });
  private readonly less = el('button', { class: 'more', text: 'Less', onClick: () => this.read(false) });
  /** At the end you pick an answer, and it takes you back there. */
  private readonly answers = el('div', { class: 'answers', label: 'Which one did you see?', attributes: { role: 'group' } });
  private readonly back: HTMLButtonElement;
  private readonly next: HTMLButtonElement;
  private offsets: number[] = [];
  private shown = -1;
  private about: Planet | null = null;
  /** While recording, only the name you are on is shown. */
  clean = false;

  constructor(private readonly goTo: (view: number) => void) {
    this.names = VIEWS.map((view, i) => {
      return el('button', { class: 'name', text: VIEW_TEXT[view].name, onClick: () => goTo(i) });
    });
    const film = el('div', { class: 'film' }, ...this.names);
    this.row.append(film);
    this.back = el('button', { class: 'step', label: 'Previous view', text: '‹', onClick: () => goTo(this.shown - 1) });
    this.next = el('button', { class: 'step', label: 'Next view', text: '›', onClick: () => goTo(this.shown + 1) });
    this.element = el(
      'section',
      { class: 'views', label: 'Explanations' },
      el('div', { class: 'strip-row' }, this.row, this.back, this.next),
      this.line,
      this.card,
      this.answers,
      this.note,
    );
    this.answers.append(
      ...VIEWS.slice(1, 5).map((view, i) => el('button', { class: 'answer', text: VIEW_TEXT[view].name, onClick: () => goTo(i + 1) })),
    );
    this.element.addEventListener('keydown', (event) => event.key === 'Escape' && this.read(false));
    addEventListener('resize', () => (this.offsets = []));
    void document.fonts?.ready.then(() => (this.offsets = []));
    addEventListener('keydown', (event) => {
      if (event.target instanceof HTMLInputElement) return;
      if (event.key === 'ArrowRight') this.goTo(Math.min(VIEWS.length - 1, this.shown + 1));
      if (event.key === 'ArrowLeft') this.goTo(Math.max(0, this.shown - 1));
    });
  }

  /** Open or close the card. It stays open while you swipe, so you can compare. */
  read(open: boolean): void {
    if (this.card.hidden !== open) return;
    this.card.hidden = !open;
    this.line.hidden = open;
    document.body.classList.toggle('reading', open);
    (open ? this.less : this.more).focus({ preventScroll: true });
  }

  private fillCard(view: View): void {
    const parts = CARDS[view].parts.map(([heading, text]) => el('p', {}, el('b', { text: heading }), ' ', text));
    parts[parts.length - 1].append(' ', this.less);
    this.card.replaceChildren(...parts);
  }

  /** running: whether days are passing by themselves. */
  update(position: number, planet: Planet, running: boolean): void {
    if (!this.offsets.length) this.offsets = this.names.map((name) => name.offsetLeft);
    const near = Math.max(0, Math.min(VIEWS.length - 1, Math.floor(position)));
    const far = Math.min(VIEWS.length - 1, near + 1);
    const share = Math.max(0, Math.min(1, position - near));
    const x = this.offsets[near] * (1 - share) + this.offsets[far] * share;
    this.row.firstElementChild!.setAttribute('style', `transform: translateX(${(-x).toFixed(1)}px)`);
    this.names.forEach((name, i) => {
      const distance = Math.min(1, Math.abs(i - position));
      name.style.opacity = (1 - (this.clean ? 1 : 0.68) * distance).toFixed(3);
    });

    const now = Math.round(Math.max(0, Math.min(VIEWS.length - 1, position)));
    if (now !== this.shown || planet !== this.about) {
      this.shown = now;
      this.about = planet;
      const text = VIEW_TEXT[VIEWS[now]];
      this.line.replaceChildren(...(text.year ? [el('span', { class: 'year', text: text.year })] : []), text.line(planet), ' ', this.more);
      this.fillCard(VIEWS[now]);
      this.names.forEach((name, i) => name.setAttribute('aria-current', String(i === now)));
      this.back.disabled = now === 0;
      this.next.disabled = now === VIEWS.length - 1;
      document.body.dataset.view = VIEWS[now];
    }
    const { note: usual, noteWhileRunning } = VIEW_TEXT[VIEWS[now]];
    const note = (running && noteWhileRunning) || usual(planet);
    if (this.note.textContent !== note) this.note.textContent = note;
  }
}
