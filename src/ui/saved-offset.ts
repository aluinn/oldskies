import { NO_OFFSET, type AimOffset } from '../astro/phone';

const KEY = 'oldskies.compass';

/** The compass correction is kept on this device only. A browser that blocks storage still works. */
export function loadOffset(storage: Storage | undefined = safeStorage()): AimOffset {
  try {
    const saved = JSON.parse(storage?.getItem(KEY) ?? 'null') as Partial<AimOffset> | null;
    if (Number.isFinite(saved?.azimuth) && Number.isFinite(saved?.altitude)) {
      return { azimuth: saved!.azimuth!, altitude: saved!.altitude! };
    }
  } catch {
    // Unreadable: start again from no correction.
  }
  return NO_OFFSET;
}

export function saveOffset(offset: AimOffset, storage: Storage | undefined = safeStorage()): void {
  try {
    storage?.setItem(KEY, JSON.stringify(offset));
  } catch {
    // Private browsing can refuse. The correction still holds until the page closes.
  }
}

function safeStorage(): Storage | undefined {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}
