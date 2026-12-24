import type { Reading } from '../astro/phone';

/** working: north is known. no-compass: motion works but north is a guess. */
export type SensorResult = 'working' | 'no-compass' | 'refused' | 'missing';

export interface SensorSample {
  reading: Reading;
  /** iPhones only: the compass heading of the top edge of the phone. */
  heading: number | null;
  /** True when alpha is already measured from north. */
  absolute: boolean;
}

type AppleEvent = DeviceOrientationEvent & { webkitCompassHeading?: number; webkitCompassAccuracy?: number };
type AskFirst = { requestPermission?: () => Promise<'granted' | 'denied'> };

/** The parts of the browser window that this file needs, so tests can stand in for a phone. */
export interface SensorWindow extends EventTarget {
  DeviceOrientationEvent?: unknown;
}

export function readSample(event: DeviceOrientationEvent): SensorSample | null {
  const { alpha, beta, gamma } = event;
  if (alpha === null || beta === null || gamma === null) return null;
  if (alpha === undefined || beta === undefined || gamma === undefined) return null;
  const { webkitCompassHeading: heading, webkitCompassAccuracy: accuracy } = event as AppleEvent;
  // iPhones report a negative accuracy when the compass is not ready.
  const usable = typeof heading === 'number' && heading >= 0 && (accuracy ?? 0) >= 0;
  return {
    reading: { alpha, beta, gamma },
    heading: usable ? heading : null,
    absolute: event.type === 'deviceorientationabsolute' || event.absolute === true,
  };
}

/**
 * Start listening. Must be called straight from a tap: iPhones refuse to ask for permission
 * otherwise. Resolves once a real reading arrives, or once it is clear none will.
 */
export async function startSensors(
  onSample: (sample: SensorSample) => void,
  target: SensorWindow = window as unknown as SensorWindow,
  patience = 1500,
): Promise<SensorResult> {
  const sensor = target.DeviceOrientationEvent as AskFirst | undefined;
  if (!sensor) return 'missing';
  if (typeof sensor.requestPermission === 'function') {
    try {
      if ((await sensor.requestPermission()) !== 'granted') return 'refused';
    } catch {
      return 'refused';
    }
  }

  return new Promise((resolve) => {
    let hasAbsolute = false;
    let hasRelative = false;
    const listen = (event: Event) => {
      const sample = readSample(event as DeviceOrientationEvent);
      if (!sample) return;
      const knowsNorth = sample.absolute || sample.heading !== null;
      // Android sends both kinds. Once the north-based one arrives, ignore the other.
      if (hasAbsolute && !knowsNorth) return;
      hasRelative = true;
      if (knowsNorth) hasAbsolute = true;
      onSample(sample);
      if (knowsNorth) resolve('working');
    };
    target.addEventListener('deviceorientationabsolute', listen);
    target.addEventListener('deviceorientation', listen);
    setTimeout(() => {
      if (hasAbsolute) return;
      if (hasRelative) return resolve('no-compass');
      target.removeEventListener('deviceorientationabsolute', listen);
      target.removeEventListener('deviceorientation', listen);
      resolve('missing');
    }, patience);
  });
}
