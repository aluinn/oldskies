/** Report one-finger (or mouse) drags on an element, in CSS pixels. */
export function onDrag(element: HTMLElement, move: (dx: number, dy: number) => void): void {
  let active: number | null = null;
  let x = 0;
  let y = 0;
  element.addEventListener('pointerdown', (event) => {
    if (active !== null) return;
    active = event.pointerId;
    x = event.clientX;
    y = event.clientY;
    element.setPointerCapture(event.pointerId);
  });
  element.addEventListener('pointermove', (event) => {
    if (event.pointerId !== active) return;
    move(event.clientX - x, event.clientY - y);
    x = event.clientX;
    y = event.clientY;
  });
  const end = (event: PointerEvent) => {
    if (event.pointerId === active) active = null;
  };
  element.addEventListener('pointerup', end);
  element.addEventListener('pointercancel', end);
}
