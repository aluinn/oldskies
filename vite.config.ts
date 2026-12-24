import { defineConfig } from 'vitest/config';
import { offline } from './scripts/offline.mjs';
import { shareLink } from './scripts/share-link.mjs';

export default defineConfig({
  // Relative paths, so the built site works from any folder or host.
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
  plugins: [shareLink(), offline()],
  test: { include: ['test/**/*.test.ts'] },
});
