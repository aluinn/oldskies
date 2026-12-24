import { button, el } from './dom';

interface Choices {
  usePhone: () => void;
  useHand: () => void;
}

/** The first thing you see. iPhones only share motion after a tap, so this asks for one. */
export function createStartScreen({ usePhone, useHand }: Choices): HTMLElement {
  const canPoint = matchMedia('(pointer: coarse)').matches;
  const screen = el('section', { class: 'start' });
  const leave = (then: () => void) => () => {
    then();
    screen.classList.add('gone');
    setTimeout(() => screen.remove(), 600);
  };
  const point = button('Point my phone at the sky', leave(usePhone), canPoint ? 'solid' : '');
  const drag = button('Look around by hand', leave(useHand), canPoint ? '' : 'solid');
  screen.append(
    el('h1', { text: 'Old Skies' }),
    el('p', { class: 'lead', text: 'One night sky. Four explanations of it.' }),
    el('div', { class: 'stack' }, ...(canPoint ? [point, drag] : [drag, point])),
    el('p', {
      class: 'small',
      text: 'Pointing uses your motion sensors. Both ways use your location, or London if you say no. Nothing leaves this device.',
    }),
  );
  return screen;
}
