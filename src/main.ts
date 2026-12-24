import './style.css';
import { App } from './app';
import { AlignPanel } from './ui/align-panel';
import { el } from './ui/dom';
import { FinderArrow } from './ui/finder-arrow';
import { onGesture, type Handlers } from './ui/gestures';
import { findPlace } from './ui/location';
import { Menu, type MenuItem } from './ui/menu';
import { Notice } from './ui/notice';
import { startSensors, type SensorResult } from './ui/phone-sensors';
import { createStartScreen } from './ui/start-screen';
import { TimeBar } from './ui/time-bar';
import { ViewStrip } from './ui/view-strip';

const find = <T extends Element>(selector: string): T => document.querySelector<T>(selector)!;

const canvas = find<HTMLCanvasElement>('#sky');
const app = new App(canvas, find<HTMLElement>('#labels'));
app.faceFocus();

const notice = new Notice();
const SENSOR_NEWS: Record<Exclude<SensorResult, 'working'>, string> = {
  'no-compass': 'No compass found. Open the menu and line up with the Moon to set north.',
  refused: 'Motion sensors are off, so drag the sky to look around.',
  missing: 'No motion sensors here, so drag the sky to look around.',
};

async function usePhone(): Promise<void> {
  // The sensor request has to come first: iPhones only allow it directly after a tap.
  const started = startSensors((sample) => app.aim.sense(sample, screen.orientation?.angle ?? 0));
  void usePlace();
  const result = await started;
  if (result === 'working' || result === 'no-compass') app.aim.mode = 'phone';
  if (result !== 'working') notice.say(SENSOR_NEWS[result], 7);
}

async function usePlace(): Promise<void> {
  const { place, found } = await findPlace();
  app.place = place;
  if (!found) notice.say('No location, so this is the sky over London.');
}

const alignPanel = new AlignPanel({
  save: () => finishAligning('save'),
  reset: () => app.finishAligning('reset'),
  cancel: () => finishAligning('cancel'),
});

function finishAligning(result: 'save' | 'cancel'): void {
  app.finishAligning(result);
  alignPanel.close();
  document.body.classList.remove('aligning');
  if (result === 'save') notice.say('Lined up. This is remembered on this phone.');
}

function startAligning(): void {
  if (app.aim.mode === 'hand') return notice.say('This is for pointing your phone. Turn on the motion sensors first.');
  const landmark = app.startAligning();
  if (!landmark) return notice.say('Nothing bright enough is up right now. Try again when the Moon is out.');
  alignPanel.open(landmark);
  document.body.classList.add('aligning');
}

const calm = matchMedia('(prefers-reduced-motion: reduce)');

const timeBar = new TimeBar(app.clock, {
  goLive: () => app.clock.goLive(),
  jump: () => app.jumpToMars(!calm.matches),
});

const { swipe } = app;
swipe.calm = calm.matches;
calm.addEventListener('change', () => (swipe.calm = calm.matches));
const strip = new ViewStrip((view) => swipe.goTo(view));

const swiping: Handlers = {
  start: () => swipe.grab(),
  move: (_dx, _dy, totalX) => swipe.drag(totalX / app.stage.width),
  end: (speedX) => swipe.release(speedX / app.stage.width),
};
/** Dragging the sky looks around, unless pointing the phone already does that. */
const lookByHand = () => app.aim.mode === 'hand' || app.aim.aligning;
let swipingSky = false;

const menu = new Menu((): MenuItem[] => [
  app.aim.mode === 'phone'
    ? { text: 'Look around by hand', run: () => void (app.aim.mode = 'hand') }
    : { text: 'Point my phone at the sky', hint: 'Asks to use the motion sensors', run: () => void usePhone() },
  { text: 'Line up with the Moon', hint: 'Fixes a compass that is a few degrees out', run: startAligning },
]);

const finder = new FinderArrow(() => app.aim.turnTo(app.wanted.direction, app.horizon));

find('#ui').append(
  el('header', { class: 'top' }, menu.toggle),
  finder.element,
  el('div', { class: 'deck' }, strip.element, timeBar.element),
  alignPanel.element,
  menu.sheet,
  notice.element,
  createStartScreen({ usePhone: () => void usePhone(), useHand: () => void usePlace() }),
);

onGesture(strip.row, swiping);
onGesture(canvas, {
  start: () => {
    swipingSky = !lookByHand();
    if (swipingSky) swiping.start?.();
  },
  move: (dx, dy, totalX, totalY) => {
    if (swipingSky) swiping.move?.(dx, dy, totalX, totalY);
    else app.aim.drag(dx, dy, app.stage.camera.fov, app.stage.height);
  },
  end: (speedX, speedY) => swipingSky && swiping.end?.(speedX, speedY),
});

function step(seconds: number): void {
  app.frame(seconds);
  timeBar.update(app.focus);
  const running = 'While time runs, the sky holds still and the Moon is hidden.';
  strip.update(swipe.position, app.focus, app.clock.playing ? running : '');
  finder.show(app.arrow({ side: 52, top: 90, bottom: 300 }), app.wanted.name);
}

let last = performance.now();
function loop(now: number): void {
  step(Math.min(0.1, (now - last) / 1000));
  last = now;
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// While developing, the browser console can reach the app: try oldskies.jumpToMars(true).
// run(2) steps two seconds at once, for a browser window that is hidden and running slowly.
if (import.meta.env.DEV) {
  const run = (seconds: number) => {
    for (let t = 0; t < seconds; t += 1 / 60) step(1 / 60);
  };
  Object.assign(window, { oldskies: app, run });
}
