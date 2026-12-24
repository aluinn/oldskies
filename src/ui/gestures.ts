/** Finger distances are in CSS pixels, speeds in pixels per second. */
export interface Handlers {
  start?: () => void;
  move?: (dx: number, dy: number, totalX: number, totalY: number) => void;
  end?: (speedX: number, speedY: number) => void;
  tap?: (x: number, y: number) => void;
  /** Two fingers: how far apart they are now compared with when they landed. */
  pinchStart?: () => void;
  pinch?: (ratio: number) => void;
  pinchEnd?: () => void;
}

const TAP_SLOP = 8;

/** One finger drags, a second finger pinches, and a touch that barely moves is a tap. */
export function onGesture(element: HTMLElement, handlers: Handlers): void {
  const fingers = new Map<number, { x: number; y: number }>();
  let startX = 0;
  let startY = 0;
  let moved = false;
  let pinching = false;
  let apart = 1;
  let recent: { x: number; y: number; time: number }[] = [];

  const spread = () => {
    const [a, b] = [...fingers.values()];
    return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
  };

  element.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (event.isPrimary && fingers.size > 0) {
      // A first finger means any others are gone, even if the phone never said they lifted.
      if (pinching) handlers.pinchEnd?.();
      pinching = false;
      fingers.clear();
    }
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (fingers.size === 1) {
      startX = event.clientX;
      startY = event.clientY;
      moved = false;
      recent = [{ x: startX, y: startY, time: event.timeStamp }];
      handlers.start?.();
    } else if (fingers.size === 2 && handlers.pinch) {
      if (!pinching) handlers.end?.(0, 0);
      pinching = true;
      moved = true;
      apart = spread();
      handlers.pinchStart?.();
    }
  });

  element.addEventListener('pointermove', (event) => {
    const finger = fingers.get(event.pointerId);
    if (!finger) return;
    const dx = event.clientX - finger.x;
    const dy = event.clientY - finger.y;
    finger.x = event.clientX;
    finger.y = event.clientY;
    if (pinching) {
      if (fingers.size >= 2) handlers.pinch?.(spread() / apart);
      return;
    }
    const totalX = event.clientX - startX;
    const totalY = event.clientY - startY;
    if (!moved && Math.hypot(totalX, totalY) > TAP_SLOP) {
      moved = true;
      // Only now, so that a plain tap still reaches a button underneath.
      element.setPointerCapture(event.pointerId);
    }
    recent = [...recent.filter((p) => event.timeStamp - p.time < 100), { x: event.clientX, y: event.clientY, time: event.timeStamp }];
    if (moved) handlers.move?.(dx, dy, totalX, totalY);
  });

  const lift = (event: PointerEvent) => {
    if (!fingers.delete(event.pointerId)) return;
    if (pinching) {
      if (fingers.size === 0) pinching = false;
      if (fingers.size === 1) handlers.pinchEnd?.();
      return;
    }
    const first = recent[0];
    const seconds = Math.max(0.016, (event.timeStamp - first.time) / 1000);
    const speed = (to: number, from: number) => (moved ? (to - from) / seconds : 0);
    handlers.end?.(speed(event.clientX, first.x), speed(event.clientY, first.y));
    if (!moved && event.type === 'pointerup') handlers.tap?.(event.clientX, event.clientY);
  };
  element.addEventListener('pointerup', lift);
  element.addEventListener('pointercancel', lift);
  // After a drag, do not also press whatever the finger started on.
  element.addEventListener(
    'click',
    (event) => {
      if (!moved) return;
      event.stopPropagation();
      event.preventDefault();
    },
    true,
  );
}
