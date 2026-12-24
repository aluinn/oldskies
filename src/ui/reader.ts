import { button, el } from './dom';

/** A page of short notes over the sky, such as what is simplified. */
export class Reader {
  readonly sheet = el('section', { class: 'sheet reader', attributes: { hidden: '' } });

  constructor() {
    addEventListener('keydown', (event) => event.key === 'Escape' && this.close());
  }

  open(title: string, parts: [heading: string, text: string][]): void {
    const close = button('Close', () => this.close());
    this.sheet.setAttribute('aria-label', title);
    this.sheet.replaceChildren(
      el('h2', { text: title }),
      ...parts.map(([heading, text]) => el('p', {}, el('b', { text: heading }), el('br'), text)),
      close,
    );
    this.sheet.hidden = false;
    this.sheet.scrollTop = 0;
    close.focus({ preventScroll: true });
  }

  close(): void {
    this.sheet.hidden = true;
  }
}
