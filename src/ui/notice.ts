import { el } from './dom';

/** One short line of news at a time. If two things happen at once, they take turns. */
export class Notice {
  readonly element = el('p', { class: 'notice', attributes: { role: 'status', 'aria-live': 'polite' } });
  private readonly waiting: { text: string; seconds: number }[] = [];
  private busy = false;

  say(text: string, seconds = 4.5): void {
    if (this.element.textContent === text && this.busy) return;
    this.waiting.push({ text, seconds });
    if (!this.busy) this.next();
  }

  private next(): void {
    const item = this.waiting.shift();
    this.busy = !!item;
    if (!item) return;
    this.element.textContent = item.text;
    this.element.classList.add('shown');
    setTimeout(() => {
      this.element.classList.remove('shown');
      setTimeout(() => this.next(), 350);
    }, item.seconds * 1000);
  }
}
