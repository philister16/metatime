import { defineConfig } from 'tsup';

// Emits, from the single `src/main.ts` entry (no `"type"` field in package.json):
//   lib/main.js         — CJS  (keeps the historical `main` filename)
//   lib/main.mjs        — ESM
//   lib/main.global.js  — IIFE, global `Metatime`
//   lib/main.d.ts       — bundled declarations
// The dts stays clean of NodeJS/node references because tsconfig sets
// `"types": []` + `skipLibCheck` (see CLAUDE.md).
export default defineConfig({
  entry: { main: 'src/main.ts' },
  format: ['esm', 'cjs', 'iife'],
  globalName: 'Metatime',
  dts: true,
  clean: true,
  sourcemap: true,
  minify: false, // library is ~1 KB; keep output readable, let consumers minify
  target: 'es2018',
  outDir: 'lib',
});
