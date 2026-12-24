import './style.css';
import { App } from './app';
import { PLANETS, type Planet } from './astro/planets';
import { CREDITS, SIMPLIFIED } from './data/simplified';
import { keepForOffline } from './offline';
import { AlignPanel } from './ui/align-panel';
import { button, el } from './ui/dom';
import { FinderArrow } from './ui/finder-arrow';
import { onGesture, type Handlers } from './ui/gestures';
import { findPlace } from './ui/location';
import { Menu, type MenuItem } from './ui/menu';
import { Notice } from './ui/notice';
import { Reader } from './ui/reader';
import { startSensors, type SensorResult } from './ui/phone-sensors';
import { createStartScreen } from './ui/start-screen';
import { TimeBar } from './ui/time-bar';
import { ViewStrip } from './ui/view-strip';

keepForOffline();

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

const { swipe, lift, rig } = app;
const setCalm = () => (swipe.calm = lift.calm = app.aim.calm = calm.matches);
setCalm();
calm.addEventListener('change', setCalm);
const strip = new ViewStrip((view) => swipe.goTo(view));

const swiping: Handlers = {
  start: () => swipe.grab(),
  move: (_dx, _dy, totalX) => swipe.drag(totalX / app.stage.width),
  end: (speedX) => swipe.release(speedX / app.stage.width),
};
const liftButton = button('Pull back', () => lift.toggle());
/** Dragging the sky looks around, unless pointing the phone already does that. */
const lookByHand = () => app.aim.aligning || (app.aim.mode === 'hand' && lift.target === 0 && !strip.clean);
/** What one finger on the sky is doing. From above, it is decided by which way it first moves. */
let doing: 'looking' | 'undecided' | 'swiping' | 'tilting' = 'looking';
let pinched = 1;

/** Hide the controls for a screen recording. The view's name and its honest note stay. */
function setClean(on: boolean): void {
  if (strip.clean === on) return;
  strip.clean = on;
  strip.read(false);
  document.body.classList.toggle('clean', on);
  measure();
  if (on) notice.say('Swipe anywhere. Tap to bring the controls back.', 2.5);
}
addEventListener('keydown', (event) => event.key === 'Escape' && setClean(false));

const reader = new Reader();
const menu = new Menu(
  (): MenuItem[] => [
    app.aim.mode === 'phone'
      ? { text: 'Look around by hand', run: () => void (app.aim.mode = 'hand') }
      : { text: 'Point my phone at the sky', hint: 'Asks to use the motion sensors', run: () => void usePhone() },
    { text: 'Line up with the Moon', hint: 'Fixes a compass that is a few degrees out', run: startAligning },
    { text: 'Hide the controls', hint: 'For recording the screen', run: () => setClean(true) },
    { text: 'What is simplified', run: () => reader.open('What is simplified', SIMPLIFIED) },
    { text: 'Credits and privacy', run: () => reader.open('Credits and privacy', CREDITS) },
  ],
  () => ({
    title: 'Watch',
    names: [...PLANETS],
    chosen: app.focus,
    pick: (name) => app.watch(name as Planet),
  }),
);

const finder = new FinderArrow(() => app.aim.turnTo(app.wanted.direction, app.horizon));

const tools = el('div', { class: 'tools' }, timeBar.jump, liftButton);
const deck = el('div', { class: 'deck' }, tools, strip.element, timeBar.element);
const measure = () => {
  // On a wide screen the deck stands at the left. style.css makes the same choice.
  const wide = innerWidth > innerHeight;
  app.covered = wide ? { left: strip.clean ? 0 : deck.offsetWidth, bottom: 0 } : { left: 0, bottom: deck.offsetHeight };
};
new ResizeObserver(measure).observe(deck);
addEventListener('resize', measure);

find('#ui').append(
  el('header', { class: 'top' }, menu.toggle),
  finder.element,
  deck,
  alignPanel.element,
  menu.sheet,
  reader.sheet,
  notice.element,
  createStartScreen({ usePhone: () => void usePhone(), useHand: () => void usePlace() }),
);

const tilt = (degrees: number) => (rig.tilt = Math.max(6, Math.min(89, rig.tilt + degrees)));
addEventListener('keydown', (event) => {
  if (!lift.isUp || event.target instanceof HTMLInputElement) return;
  if (event.key === 'ArrowUp') tilt(4);
  if (event.key === 'ArrowDown') tilt(-4);
});

onGesture(strip.row, swiping);
onGesture(canvas, {
  start: () => (doing = lookByHand() ? 'looking' : 'undecided'),
  move: (dx, dy, totalX, totalY) => {
    if (doing === 'undecided') {
      doing = lift.isUp && Math.abs(totalY) > Math.abs(totalX) ? 'tilting' : 'swiping';
      if (doing === 'swiping') swiping.start?.();
    }
    if (doing === 'swiping') swiping.move?.(dx, dy, totalX, totalY);
    else if (doing === 'tilting') tilt(dy * 0.22);
    else app.aim.drag(dx, dy, app.stage.camera.fov, app.stage.height);
  },
  end: (speedX, speedY) => doing === 'swiping' && swiping.end?.(speedX, speedY),
  tap: (x, y) => (strip.clean ? setClean(false) : app.watchNearest(x, y)),
  pinchStart: () => lift.grab(),
  pinch: (ratio) => lift.pinch((pinched = ratio)),
  pinchEnd: () => lift.release(pinched),
});
canvas.addEventListener('wheel', (event) => {
  event.preventDefault();
  lift.wheel(event.deltaY);
}, { passive: false });

/** Said once, the first time a machine is seen edge on from Earth. */
let hinted = false;
function hintToPullBack(): void {
  if (lift.isUp) hinted = true;
  if (hinted || strip.clean || Math.abs(swipe.position - 1) > 0.02) return;
  hinted = true;
  notice.say('You are inside the machine, so its circles look flat. Pull back to see them.', 6);
}

function step(seconds: number): void {
  app.frame(seconds);
  hintToPullBack();
  timeBar.update(app.focus);
  strip.update(swipe.position, app.focus, app.clock.playing);
  finder.show(lift.value > 0.02 || strip.clean ? null : app.arrow({ left: app.covered.left, side: 52, top: 80, bottom: app.covered.bottom + 62 }), app.wanted.name);
  const action = lift.isUp ? 'Back to Earth' : 'Pull back';
  if (liftButton.textContent !== action) liftButton.textContent = action;
  canvas.style.opacity = String(lift.fade);
}

let last = performance.now();
function loop(now: number): void {
  app.stage.keepPace((now - last) / 1000);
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
