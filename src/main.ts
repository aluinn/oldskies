import './style.css';
import { App } from './app';
import { dragLook } from './ui/drag-look';
import { findPlace } from './ui/location';

const find = <T extends Element>(selector: string): T => document.querySelector<T>(selector)!;

const canvas = find<HTMLCanvasElement>('#sky');
const app = new App(canvas, find<HTMLElement>('#labels'));
app.faceFocus();

canvas.addEventListener('pointermove', (event) => {
  if (!event.buttons) return;
  const { camera, height } = app.stage;
  app.look = dragLook(app.look, event.movementX, event.movementY, camera.fov, height);
});

void findPlace().then(({ place }) => {
  app.place = place;
});

function loop(): void {
  app.frame();
  requestAnimationFrame(loop);
}
loop();

// Lets the owner poke at the app from the browser console while developing.
if (import.meta.env.DEV) Object.assign(window, { oldskies: app });
