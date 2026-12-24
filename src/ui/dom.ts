interface Options {
  class?: string;
  text?: string;
  /** What a screen reader says, when the visible text is not enough. */
  label?: string;
  onClick?: () => void;
  attributes?: Record<string, string>;
}

/** Make an element in one line. */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  options: Options = {},
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (options.class) node.className = options.class;
  if (options.text !== undefined) node.textContent = options.text;
  if (options.label) node.setAttribute('aria-label', options.label);
  if (options.onClick) node.addEventListener('click', options.onClick);
  if (tag === 'button') node.setAttribute('type', 'button');
  for (const [name, value] of Object.entries(options.attributes ?? {})) node.setAttribute(name, value);
  node.append(...children);
  return node;
}

export const button = (text: string, onClick: () => void, kind = ''): HTMLButtonElement =>
  el('button', { class: `button ${kind}`.trim(), text, onClick });
