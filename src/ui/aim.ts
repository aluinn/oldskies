import { Quaternion } from 'three';
import { toAltAz, type AltAz, type HorizonFrame } from '../astro/horizon';
import { correctAim, followCompass, NO_OFFSET, phoneAim, type AimOffset, type PhoneAim } from '../astro/phone';
import type { Vec3 } from '../astro/vec';
import { lookRotation, phoneRotation } from '../scene/pose';
import { dragLook } from './drag-look';
import type { SensorSample } from './phone-sensors';
import { loadOffset, saveOffset } from './saved-offset';

/** When turning to something, leave it this many degrees above the middle, clear of the controls. */
export const SIT_HIGH = 11;

/** How far a planet may wander from there before the view turns to follow, in degrees. */
const SLACK = 15;

/** Decides which way you are facing: by dragging, or by pointing the phone. */
export class Aim {
  mode: 'hand' | 'phone' = 'hand';
  look: AltAz = { altitude: 30, azimuth: 180 };
  /** Set while lining up, before it is saved. */
  aligning = false;
  private offset = loadOffset();
  private before: AimOffset = this.offset;
  private pointed: PhoneAim | null = null;
  private compassTurn: number | null = null;
  private shown: Quaternion | null = null;
  private goal: AltAz | null = null;
  /** With reduced motion, face things at once instead of turning to them. */
  calm = false;

  /** Take in a sensor reading. */
  sense(sample: SensorSample, screenAngle: number): void {
    if (sample.heading !== null) {
      this.compassTurn = followCompass(this.compassTurn, sample.reading, sample.heading);
    }
    this.pointed = phoneAim(sample.reading, screenAngle);
  }

  drag(dx: number, dy: number, fov: number, height: number): void {
    this.goal = null;
    if (this.mode === 'hand') {
      this.look = dragLook(this.look, dx, dy, fov, height);
    } else if (this.aligning) {
      const perPixel = fov / height;
      this.offset = {
        azimuth: this.offset.azimuth - dx * perPixel,
        altitude: Math.max(-30, Math.min(30, this.offset.altitude + dy * perPixel)),
      };
    }
  }

  /** Turn towards something, when aiming by hand. */
  turnTo(direction: Vec3, frame: HorizonFrame, atOnce = this.calm): void {
    if (this.mode === 'phone') return;
    const at = toAltAz(direction, frame);
    const target = { ...at, altitude: Math.max(-89, at.altitude - SIT_HIGH) };
    if (atOnce) this.look = target;
    this.goal = atOnce ? null : target;
  }

  /** While time runs, turn only when the planet has wandered well away from the middle. */
  follow(direction: Vec3, frame: HorizonFrame, seconds: number): void {
    if (this.mode === 'phone' || this.goal) return;
    const at = toAltAz(direction, frame);
    const level = Math.max(0.3, Math.cos((at.altitude * Math.PI) / 180));
    const across = (((at.azimuth - this.look.azimuth + 540) % 360) - 180) * level;
    const above = at.altitude - SIT_HIGH - this.look.altitude;
    const away = Math.hypot(across, above);
    if (away < SLACK) return;
    const share = ((away - SLACK) / away) * (1 - Math.exp(-seconds * 4));
    this.look = {
      altitude: Math.max(-89, Math.min(89, this.look.altitude + above * share)),
      azimuth: (this.look.azimuth + (across / level) * share + 360) % 360,
    };
  }

  startAligning(): void {
    this.before = this.offset;
    this.aligning = true;
  }

  finishAligning(result: 'save' | 'reset' | 'cancel'): void {
    if (result === 'reset') this.offset = NO_OFFSET;
    else if (result === 'cancel') this.offset = this.before;
    if (result !== 'cancel') saveOffset(this.offset);
    if (result !== 'reset') this.aligning = false;
  }

  rotation(frame: HorizonFrame, seconds: number): Quaternion {
    if (this.mode === 'phone' && this.pointed) {
      const azimuth = (this.compassTurn ?? 0) + this.offset.azimuth;
      const target = phoneRotation(correctAim(this.pointed, { ...this.offset, azimuth }), frame);
      // Ease towards each reading, which hides the shake of the sensors.
      if (!this.shown) this.shown = target;
      else this.shown.slerp(target, 1 - Math.exp(-seconds * 14));
      return this.shown.clone();
    }
    this.shown = null;
    if (this.goal) this.easeToGoal(seconds);
    return lookRotation(this.look, frame);
  }

  private easeToGoal(seconds: number): void {
    const { goal, look } = this;
    if (!goal) return;
    const share = 1 - Math.exp(-seconds * 5);
    const turn = ((goal.azimuth - look.azimuth + 540) % 360) - 180;
    this.look = {
      altitude: look.altitude + (goal.altitude - look.altitude) * share,
      azimuth: (look.azimuth + turn * share + 360) % 360,
    };
    if (Math.abs(turn) < 0.05 && Math.abs(goal.altitude - look.altitude) < 0.05) this.goal = null;
  }
}

