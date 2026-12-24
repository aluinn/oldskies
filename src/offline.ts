/** Keep a copy of the app on the phone, so it opens without a connection after the first visit. */
export function keepForOffline(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  // If this fails the app still works, just not offline.
  addEventListener('load', () => void navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
