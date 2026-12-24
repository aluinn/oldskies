// Makes the app work without a connection. After each build this writes sw.js, a small service
// worker that keeps a copy of every file the app needs.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';

/** Only used when a link is shared, so there is no need to keep them on the phone. */
const NOT_KEPT = ['share.png', '.DS_Store'];

export function workerSource(files, version) {
  return `const KEEP = 'oldskies-${version}';
const FILES = ${JSON.stringify(files)};

self.addEventListener('install', (event) => {
  // Ask the network for fresh copies, not the browser's own cache.
  const fresh = FILES.map((file) => new Request(file, { cache: 'reload' }));
  event.waitUntil(caches.open(KEEP).then((cache) => cache.addAll(fresh)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  const clear = (names) => Promise.all(names.filter((n) => n.startsWith('oldskies-') && n !== KEEP).map((n) => caches.delete(n)));
  event.waitUntil(caches.keys().then(clear).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  const wanted = request.mode === 'navigate' ? './' : request;
  event.respondWith(caches.match(wanted, { ignoreSearch: true, ignoreVary: true }).then((kept) => kept ?? fetch(request)));
});
`;
}

export function offline() {
  return {
    name: 'oldskies-offline',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const built = Object.values(bundle);
      // Only the modern font format is kept. No phone that can run this needs the older one.
      const names = built.map((file) => file.fileName).filter((name) => !name.endsWith('.woff') && name !== 'index.html');
      const publicFiles = readdirSync('public').filter((name) => !NOT_KEPT.includes(name));
      const hash = createHash('sha256');
      for (const file of built) hash.update(file.fileName).update(file.type === 'chunk' ? file.code : file.source);
      for (const name of publicFiles) hash.update(readFileSync(`public/${name}`));
      const files = ['./', ...[...names, ...publicFiles].sort()];
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: workerSource(files, hash.digest('hex').slice(0, 12)) });
    },
  };
}
