import type { ScreenPoint } from '../scene/pose';

export type LabelStyle = 'planet' | 'star' | 'compass' | 'machine';

/** Names pinned to things in the sky. They are ordinary text, so they stay sharp. */
export class Labels {
  private readonly made = new Map<string, HTMLElement>();

  /** floor: the height on screen where the controls begin. Names fade out before reaching it. */
  constructor(
    private readonly parent: HTMLElement,
    private readonly floor: () => number,
  ) {}

  /** Put a name at a place on screen. An alpha of 0 hides it. */
  place(text: string, style: LabelStyle, at: ScreenPoint, alpha: number, dx = 0, dy = 0): void {
    const key = `${style}:${text}`;
    let label = this.made.get(key);
    if (!label) {
      label = document.createElement('span');
      label.className = `label label-${style}`;
      label.textContent = text;
      label.setAttribute('aria-hidden', 'true');
      this.parent.append(label);
      this.made.set(key, label);
    }
    const shown = at.inFront && alpha > 0.01 && Math.abs(at.x) < 4000 && Math.abs(at.y) < 4000;
    const clear = Math.max(0, Math.min(1, (this.floor() - at.y - dy) / 24));
    label.style.opacity = shown ? (alpha * clear).toFixed(2) : '0';
    if (shown) label.style.transform = `translate(${(at.x + dx).toFixed(1)}px, ${(at.y + dy).toFixed(1)}px)`;
  }

  /** Hide every name of one kind except the ones just placed. */
  hideOthers(style: LabelStyle, keep: Set<string>): void {
    for (const [key, label] of this.made) {
      const [kind, text] = key.split(':');
      if (kind === style && !keep.has(text)) label.style.opacity = '0';
    }
  }
}
