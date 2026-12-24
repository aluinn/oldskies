import type { ScreenPoint } from '../scene/pose';

export type LabelStyle = 'planet' | 'star' | 'compass' | 'machine' | 'body';

/** Names pinned to things in the sky. They are ordinary text, so they stay sharp. */
export class Labels {
  private readonly made = new Map<string, { label: HTMLElement; width: number }>();

  /** room: the left edge and the floor of the free part of the screen. Names fade before leaving it. */
  constructor(
    private readonly parent: HTMLElement,
    private readonly room: () => { left: number; floor: number },
  ) {}

  /** Put a name at a place on screen. An alpha of 0 hides it. */
  place(text: string, style: LabelStyle, at: ScreenPoint, alpha: number, dx = 0, dy = 0): void {
    const key = `${style}:${text}`;
    let entry = this.made.get(key);
    if (!entry) {
      const label = document.createElement('span');
      label.className = `label label-${style}`;
      label.textContent = text;
      label.setAttribute('aria-hidden', 'true');
      this.parent.append(label);
      entry = { label, width: 0 };
      this.made.set(key, entry);
    }
    const { label } = entry;
    const shown = at.inFront && alpha > 0.01 && Math.abs(at.x) < 4000 && Math.abs(at.y) < 4000;
    const { left, floor } = this.room();
    const clear = Math.max(0, Math.min(1, (floor - at.y - dy) / 24, left > 0 ? (at.x + dx - left) / 24 : 1));
    label.style.opacity = shown ? (alpha * clear).toFixed(2) : '0';
    if (!shown) return;
    let x = at.x + dx;
    if (style === 'machine' || style === 'body') {
      // Fonts arrive late, so measure again until the width is known.
      entry.width ||= label.offsetWidth;
      if (at.x < innerWidth) x = Math.min(x, innerWidth - entry.width - 10);
    }
    label.style.transform = `translate(${x.toFixed(1)}px, ${(at.y + dy).toFixed(1)}px)`;
  }

  /** Hide every name of one kind except the ones just placed. */
  hideOthers(style: LabelStyle, keep: Set<string>): void {
    for (const [key, { label }] of this.made) {
      const [kind, text] = key.split(':');
      if (kind === style && !keep.has(text)) label.style.opacity = '0';
    }
  }
}
