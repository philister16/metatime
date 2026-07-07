import { defineConfig } from 'vite';

// Dev-only demo server. Serves `demo/index.html`, which imports the library
// source (`../src/main.ts`) directly — Vite compiles the TS on the fly, so the
// demo always reflects the current source without a build step.
export default defineConfig({
  root: 'demo',
  server: {
    port: 9000,
    open: true,
    // demo/ imports from ../src, which is above the Vite root.
    fs: { allow: ['..'] },
  },
});
