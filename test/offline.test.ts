import { describe, expect, it, vi } from 'vitest';
import { workerSource } from '../scripts/offline.mjs';

type Handler = (event: Record<string, unknown>) => void;

/** Run the generated worker with stand-ins for the parts a browser would give it. */
function start(files: string[], kept: string[]) {
  const handlers: Record<string, Handler> = {};
  const self = {
    addEventListener: (name: string, handler: Handler) => (handlers[name] = handler),
    location: { origin: 'https://sky.test' },
    skipWaiting: vi.fn(),
    clients: { claim: vi.fn() },
  };
  const addAll = vi.fn(async (_requests: { url: string }[]) => {});
  const caches = {
    open: vi.fn(async () => ({ addAll })),
    keys: async () => kept,
    delete: vi.fn(async (_name: string) => true),
    match: vi.fn(async (wanted: unknown) => (wanted === './' ? 'kept page' : undefined)),
  };
  const fetch = vi.fn(async () => 'from the network');
  const Request = class {
    constructor(readonly url: string) {}
  };
  new Function('self', 'caches', 'fetch', 'Request', workerSource(files, 'new'))(self, caches, fetch, Request);
  return { handlers, addAll, caches, fetch };
}

describe('the offline worker', () => {
  it('keeps every file it is given', async () => {
    const { handlers, addAll } = start(['./', 'a.js'], []);
    let work: unknown;
    handlers.install({ waitUntil: (promise: unknown) => (work = promise) });
    await work;
    expect(addAll.mock.calls[0][0].map(({ url }) => url)).toEqual(['./', 'a.js']);
  });

  it('clears its own old copies and leaves other caches alone', async () => {
    const { handlers, caches } = start([], ['oldskies-old', 'oldskies-new', 'something-else']);
    let work: unknown;
    handlers.activate({ waitUntil: (promise: unknown) => (work = promise) });
    await work;
    expect(caches.delete.mock.calls.flat()).toEqual(['oldskies-old']);
  });

  it('opens the kept page without the network, and never touches other sites', async () => {
    const { handlers, fetch } = start([], []);
    const respondWith = vi.fn();
    const page = { method: 'GET', mode: 'navigate', url: 'https://sky.test/?from=home' };
    handlers.fetch({ request: page, respondWith });
    expect(await respondWith.mock.calls[0][0]).toBe('kept page');
    expect(fetch).not.toHaveBeenCalled();

    handlers.fetch({ request: { ...page, url: 'https://elsewhere.test/' }, respondWith });
    expect(respondWith).toHaveBeenCalledTimes(1);
  });
});
