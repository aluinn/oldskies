import type { EdgePointer } from '../scene/finder';
import { el } from './dom';

/** A small arrow at the edge of the screen, naming what lies that way. */
export class FinderArrow {
  readonly element: HTMLButtonElement;
  private readonly name = el('span');
  private readonly arrow = el('i', { attributes: { 'aria-hidden': 'true' } });

  constructor(onClick: () => void) {
    this.element = el('button', { class: 'finder', onClick }, this.arrow, this.name);
    this.element.hidden = true;
  }

  show(to: EdgePointer | null, name: string): void {
    this.element.hidden = !to;
    if (!to) return;
    if (this.name.textContent !== name) {
      this.name.textContent = name;
      this.element.setAttribute('aria-label', `Turn to ${name}`);
    }
    this.element.style.transform = `translate(${to.x.toFixed(1)}px, ${to.y.toFixed(1)}px) translate(-50%, -50%)`;
    this.arrow.style.transform = `rotate(${to.angle.toFixed(1)}deg)`;
  }
}
