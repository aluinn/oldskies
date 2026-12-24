import { describe, expect, it } from 'vitest';
import { NO_OFFSET } from '../src/astro/phone';
import { loadOffset, saveOffset } from '../src/ui/saved-offset';

function fakeStorage(): Storage {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
  } as unknown as Storage;
}

describe('the saved compass correction', () => {
  it('comes back after a reload', () => {
    const storage = fakeStorage();
    saveOffset({ azimuth: -7.5, altitude: 1 }, storage);
    expect(loadOffset(storage)).toEqual({ azimuth: -7.5, altitude: 1 });
  });

  it('starts at zero when nothing useful is saved', () => {
    const storage = fakeStorage();
    expect(loadOffset(storage)).toEqual(NO_OFFSET);
    storage.setItem('oldskies.compass', '{"azimuth":"east"}');
    expect(loadOffset(storage)).toEqual(NO_OFFSET);
    storage.setItem('oldskies.compass', 'not json');
    expect(loadOffset(storage)).toEqual(NO_OFFSET);
  });

  it('survives a browser that refuses to store anything', () => {
    const blocked = {
      getItem: () => { throw new Error('blocked'); },
      setItem: () => { throw new Error('blocked'); },
    } as unknown as Storage;
    expect(() => saveOffset(NO_OFFSET, blocked)).not.toThrow();
    expect(loadOffset(blocked)).toEqual(NO_OFFSET);
  });
});
