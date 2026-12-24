import { describe, expect, it, vi } from 'vitest';
import { startSensors, type SensorSample, type SensorWindow } from '../src/ui/phone-sensors';

// Stand-ins for real phones. They follow the documented behaviour of each kind of browser.
const fire = (phone: EventTarget, type: string, values: object) =>
  phone.dispatchEvent(Object.assign(new Event(type), values));

function fakePhone(sensor: unknown): SensorWindow {
  const phone = new EventTarget() as SensorWindow;
  phone.DeviceOrientationEvent = sensor;
  return phone;
}

const tilt = { alpha: 10, beta: 50, gamma: 0 };

describe('starting the sensors', () => {
  it('asks permission on an iPhone and reads its compass', async () => {
    const ask = vi.fn(async () => 'granted');
    const phone = fakePhone({ requestPermission: ask });
    const samples: SensorSample[] = [];
    const started = startSensors((s) => samples.push(s), phone, 50);
    await Promise.resolve();
    await Promise.resolve();
    fire(phone, 'deviceorientation', { ...tilt, absolute: false, webkitCompassHeading: 123, webkitCompassAccuracy: 10 });
    expect(await started).toBe('working');
    expect(ask).toHaveBeenCalledOnce();
    expect(samples[0].heading).toBe(123);
  });

  it('reports a refusal, or a request that throws', async () => {
    const refused = fakePhone({ requestPermission: async () => 'denied' });
    expect(await startSensors(() => {}, refused, 20)).toBe('refused');
    const thrown = fakePhone({ requestPermission: async () => Promise.reject(new Error('no tap')) });
    expect(await startSensors(() => {}, thrown, 20)).toBe('refused');
  });

  it('prefers the north-based readings on Android', async () => {
    const phone = fakePhone({});
    const samples: SensorSample[] = [];
    const started = startSensors((s) => samples.push(s), phone, 50);
    fire(phone, 'deviceorientationabsolute', { ...tilt, absolute: true });
    fire(phone, 'deviceorientation', { ...tilt, alpha: 200, absolute: false });
    expect(await started).toBe('working');
    expect(samples).toHaveLength(1);
    expect(samples[0].absolute).toBe(true);
  });

  it('says when there is motion but no compass', async () => {
    const phone = fakePhone({});
    const started = startSensors(() => {}, phone, 20);
    fire(phone, 'deviceorientation', { ...tilt, absolute: false });
    expect(await started).toBe('no-compass');
  });

  it('gives up on a laptop, which has the feature but no sensor', async () => {
    const laptop = fakePhone({});
    const started = startSensors(() => {}, laptop, 20);
    fire(laptop, 'deviceorientation', { alpha: null, beta: null, gamma: null, absolute: false });
    expect(await started).toBe('missing');
    expect(await startSensors(() => {}, fakePhone(undefined), 20)).toBe('missing');
  });
});
