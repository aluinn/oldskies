import type { Landmark } from '../astro/landmark';
import { button, el } from './dom';

interface Choices {
  save: () => void;
  reset: () => void;
  cancel: () => void;
}

/** "Line up with the Moon": a ring in the middle of the screen, and what to do with it. */
export class AlignPanel {
  readonly element = el('section', { class: 'align', label: 'Line up the compass', attributes: { hidden: '' } });
  private readonly heading = el('h2');
  private readonly steps = el('p');

  constructor({ save, reset, cancel }: Choices) {
    this.element.append(
      el('div', { class: 'ring', attributes: { 'aria-hidden': 'true' } }),
      el(
        'div',
        { class: 'align-text' },
        this.heading,
        this.steps,
        el('div', { class: 'buttons' }, button('Save', save, 'solid'), button('Reset', reset), button('Cancel', cancel)),
      ),
    );
  }

  open(landmark: Landmark): void {
    const name = landmark === 'Moon' ? 'the Moon' : landmark;
    this.heading.textContent = `Line up with ${name}`;
    this.steps.textContent =
      `Point the back of your phone straight at the real ${landmark === 'Moon' ? 'Moon' : landmark}. ` +
      `Then drag the sky until the drawn one sits in the ring. Phone compasses are often several degrees out.`;
    this.element.hidden = false;
  }

  close(): void {
    this.element.hidden = true;
  }
}
