import { button, el } from './dom';

export interface MenuItem {
  text: string;
  hint?: string;
  run: () => void;
}

/** A plain list of the less-used controls. The list is rebuilt each time it opens. */
export class Menu {
  readonly toggle: HTMLButtonElement;
  readonly sheet = el('section', { class: 'sheet menu', label: 'Menu', attributes: { hidden: '' } });

  /** choices: a row of names to pick from, shown first. */
  constructor(
    private readonly items: () => MenuItem[],
    private readonly choices: () => { title: string; names: string[]; chosen: string; pick: (name: string) => void },
  ) {
    this.toggle = button('Menu', () => (this.sheet.hidden ? this.open() : this.close()), 'quiet');
    this.toggle.setAttribute('aria-expanded', 'false');
    addEventListener('keydown', (event) => event.key === 'Escape' && this.close());
  }

  private open(): void {
    const { title, names, chosen, pick } = this.choices();
    this.sheet.replaceChildren(
      el('p', { class: 'small', text: title }),
      el(
        'div',
        { class: 'choices', label: title, attributes: { role: 'group' } },
        ...names.map((name) =>
          el('button', {
            text: name,
            attributes: { 'aria-pressed': String(name === chosen) },
            onClick: () => {
              this.close();
              pick(name);
            },
          }),
        ),
      ),
      ...this.items().map(({ text, hint, run }) => {
        const row = el('button', {
          class: 'row',
          onClick: () => {
            this.close();
            run();
          },
        });
        row.append(el('span', { text }));
        if (hint) row.append(el('span', { class: 'small', text: hint }));
        return row;
      }),
      button('Close', () => this.close(), 'quiet'),
    );
    this.sheet.hidden = false;
    this.toggle.setAttribute('aria-expanded', 'true');
    this.sheet.querySelector('button')?.focus({ preventScroll: true });
  }

  close(): void {
    if (this.sheet.hidden) return;
    this.sheet.hidden = true;
    this.toggle.setAttribute('aria-expanded', 'false');
  }
}
