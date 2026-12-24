import { MakeTime } from 'astronomy-engine';
import { Vector3 } from 'three';
import './style.css';
import { horizonFrame, LONDON, type AltAz } from './astro/horizon';
import { STARS } from './astro/stars';
import { createBackdrop } from './scene/backdrop';
import { lookFov, lookRotation } from './scene/pose';
import { shared } from './scene/shared';
import { Stage } from './scene/stage';
import { createStarField } from './scene/star-field';
import { dragLook } from './ui/drag-look';

const canvas = document.querySelector<HTMLCanvasElement>('#sky')!;
const stage = new Stage(canvas);
stage.scene.add(createBackdrop(), createStarField(STARS));

let look: AltAz = { altitude: 30, azimuth: 180 };
canvas.addEventListener('pointermove', (event) => {
  if (!event.buttons) return;
  look = dragLook(look, event.movementX, event.movementY, stage.camera.fov, stage.height);
});

function frame(): void {
  const horizon = horizonFrame(MakeTime(new Date()), LONDON);
  shared.uZenith.value.set(horizon.up.x, horizon.up.y, horizon.up.z);
  stage.aim({
    position: new Vector3(),
    rotation: lookRotation(look, horizon),
    fov: lookFov(stage.width, stage.height),
  });
  stage.render();
  requestAnimationFrame(frame);
}
frame();
