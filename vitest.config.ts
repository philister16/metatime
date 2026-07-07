import { defineConfig } from 'vitest/config';

// Kept separate from vite.config.ts so Vitest does NOT inherit the dev demo's
// `root: 'demo'` — with a vitest config present, vite.config.ts is ignored for
// tests, and vitest resolves from the project root (finding test/*.test.ts).
export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
  },
});
