# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Metatime is both a **specification** (in `README.md`) and a **reference library** for a decimal timekeeping system aimed at the metaverse. It replaces sexagesimal UTC (hours/minutes/seconds) with a base-10 scheme derived from a Gregorian day. Timezone-free: everything is anchored to UTC-0 midnight.

The unit hierarchy (memorize this — it drives all the math):

- 1 day = 100 **clicks** (1 click = 864,000 ms = 14m 24s)
- 1 click = 100 **ticks** (1 tick = 8,640 ms ≈ 8.64s)
- 1 tick = 100 **blicks** (1 blick = 86.4 ms)

A day is 1,000,000 blicks = 86,400,000 ms, identical to a UTC day, which is why the two systems interconvert cleanly. When changing conversion logic, cross-check against the UTC↔Metatime table in `README.md`.

## Commands

- `npm run dev` — Vite dev server on port 9000 with live reload, serving the `demo/` demo (which imports `src/main.ts` directly)
- `npm run build` — tsup production build emitting `lib/main.js` (CJS), `lib/main.mjs` (ESM), `lib/main.global.js` (IIFE, browser global `Metatime`), and `lib/main.d.ts` (+ sourcemaps)
- `npm test` — vitest, runs `test/*.test.ts`; `npm run test:watch` for watch mode
- `npm run lint` — ESLint (flat config, `eslint.config.mjs`) over the repo; `npm run format` runs Prettier `--write`

Tests are the safety net for the conversion math — run them after touching `time.ts` or `formatting.ts`. `time.test.ts` pins `getMetatime` against the README conversion table plus boundary/ms sweeps; `formatting.test.ts` pins `render` across styles and widths. Lint is ESLint 9 + `typescript-eslint` (non-type-checked `recommended`) with `eslint-config-prettier`; `.js`/`.cjs` build files (e.g. `webpack.config.js`) are linted as CommonJS Node. TypeScript is on **5.x with `strict: true`**; the tsconfig sets `skipLibCheck: true` and `"types": []` (the library uses only DOM/ES globals, so `ReturnType<typeof setInterval>` resolves to `number` and no `NodeJS`/`/// <reference types="node" />` leaks into the emitted `.d.ts`). `@types/node` is now unpinned (`^22`); it's only used by the build tooling, not the library types.

## Docs (`docs/`)

- `docs/ROADMAP.md` — the sequenced improvement plan (M1–M3 done: tests + correctness, typing + toolchain, packaging + publish pipeline; M4–M5 pending: runtime quality, spec overhaul). Each milestone carries a copy-paste prompt; those prompts reference `docs/ROADMAP.md` by path.
- `docs/roadmap.html` — self-contained, dependency-free visualization of the roadmap (open directly in a browser; no server). Its KPI numbers, milestone statuses, and findings chart are hand-maintained copies of ROADMAP.md content — **when a milestone lands or findings change, update ROADMAP.md and roadmap.html together**, and re-check both light and dark rendering.

**Keep this file updated.** Whenever a change alters a fact stated here (commands, build outputs, structure, milestone status), edit CLAUDE.md in the same session — a stale fact here misleads every future session.

## Build architecture

`tsup.config.ts` (esbuild-based) builds the single `src/main.ts` entry into three formats plus declarations, all in `lib/` (target `es2018`, unminified with sourcemaps, `clean: true` wipes `lib/` first). Because `package.json` has no `"type"` field, tsup picks these extensions:

- `lib/main.js` — **CJS** (keeps the historical `main` filename)
- `lib/main.mjs` — **ESM**
- `lib/main.global.js` — **IIFE**, browser global `Metatime` (`globalName: 'Metatime'`)
- `lib/main.d.ts` — bundled declarations (clean of `NodeJS`/node references because tsconfig sets `"types": []` + `skipLibCheck`)

**Packaging (`package.json`).** `main`→CJS, `module`→ESM, `types`→d.ts, `unpkg`/`jsdelivr`→IIFE for CDN. The `exports` map resolves `import`→`.mjs`, `require`→`.js`, `types`→`.d.ts` (plus `./package.json`). `sideEffects: false` lets bundlers tree-shake; `files: ["lib"]` ships only the build (README/LICENSE are auto-included). `prepublishOnly` runs `npm run build && npm test`, so a clean checkout can't publish stale or broken output. `package-lock.json` is committed, so CI uses `npm ci`.

**Browser global shape (changed in M3).** The old webpack UMD used `libraryExport: 'default'`, so the global `Metatime` *was* the default object. tsup's IIFE exposes the module **namespace** instead — `{ default, now, clock, stop }`. Because M2 added named `now`/`clock`/`stop` exports, `Metatime.now()`/`.clock()`/`.stop()` still work identically; the default object is additionally reachable at `Metatime.default`. Same story for a CJS `require('metatime')`: named methods work directly, `.default` is the object.

**Dev demo.** `demo/index.html` imports `src/main.ts` as an ES module; `vite.config.ts` serves it via `npm run dev` (root `demo/`, port 9000, `server.fs.allow: ['..']` so it can reach `../src`). Vite/tsup replaced the entire webpack stack (webpack, ts-loader, html/clean-webpack-plugin, webpack-dev-server) in M3. `.github/workflows/ci.yml` runs lint + test + build on Node 20 & 22 for every push/PR.

## Code structure (`src/`)

The public surface is a single default-exported object with three methods, assembled in `main.ts`. `main.ts` also provides **named exports** (`now`, `clock`, `stop`) alongside the default, and re-exports the public types `MetatimeTime`, `MetatimeFormatting`, `MetatimeConfig`, `MetatimeInterface`, and `MovementHandle` so consumers can type against them. (The IIFE build exposes the module namespace as global `Metatime`, so `Metatime.now()` and friends resolve via the named exports; see Build architecture for the shape.)

- `main.ts` — public API (`now()`, `clock()`, `stop()`). Wraps raw time objects via `createPublicAPI`, which spreads the `MetatimeTime` and attaches a bound `render` method. `MetatimeConfig.precision` (default 1000ms) controls clock tick granularity; `clock` destructures it with a default (`const { precision = 1000 } = options ?? {}`), so `precision: undefined` falls back to 1000 (no busy-loop). The `clock` callback is typed `(time: MetatimeInterface) => void` and `render` as `(formatting?: MetatimeFormatting) => string` — no more bare `Function`. `clock` returns a `MovementHandle` (from `movement.ts`); `main.ts` re-exports that type.
- `time.ts` — `getMetatime(date)`: the core conversion. Reads UTC ms-since-midnight and truncates to whole blicks using exact integer math (`Math.floor(ms * 10 / 864)`, since 1 blick = 864/10 ms), then splits with `%`/`÷` by 100. Never use float division by `86.4` here — it's not float-representable and caused boundary off-by-ones. Rounding rule is uniform truncation.
- `movement.ts` — a **self-adjusting, boundary-aligned clock** (M4). `movement(precision, callback)` validates `precision` (throws `RangeError` unless a finite number `> 0` — catches `undefined`/`NaN`/`0`/negatives), fires `callback` **immediately**, then drives itself with `setTimeout`: each `tick` recomputes `delay = precision - (Date.now() % precision)`, so the next fire always lands on the next wall-clock multiple of `precision` and drift cannot accumulate (unlike the old plain `setInterval`). It returns a `MovementHandle` — an opaque object with `cancel()` — **not** a raw timer id, because the pending timeout changes every cycle and a raw id would go stale after the first reschedule. `stop(handle)` calls `handle.cancel()`, which flips a cancelled flag (so an in-flight tick won't reschedule) and clears the pending timeout. The old `IntervalHandle = ReturnType<typeof setInterval>` alias is gone.
- `formatting.ts` — `render(time, formatting)`: turns a `MetatimeTime` into a string. A `display` template (default `'cc.tt'`) uses letters `d`/`c`/`t`/`b`; **repetition count = forced digit width** (`cc` → zero-padded to 2). Letters map to fields via `UNIT_KEYS`. **Invalid templates throw** (M4): a non-string/empty `display` → `TypeError`; an empty segment (`'cc..tt'`, `'.cc'`), an unknown letter (`'xx'`), or a mixed-letter segment (`'ct'`) → `SyntaxError` — no more silent segment-dropping. `style` picks the joiner: `standard` → `.`, `units` → space + `dx`/`cx`/`tx`/`bx` suffixes (from ``` `${letter}x` ```), `bulky` → no separator.

Data flows one direction: `main` calls `getMetatime` (time.ts) to produce a plain object, then `render` (formatting.ts) stringifies it on demand. Keep that separation — computation in `time.ts`, presentation in `formatting.ts`.

## Conventions

Metatime strings use a full stop `.` as separator (deliberately distinct from UTC's colon) and are written largest-to-smallest unit: `days.clicks.ticks.blicks`. When editing `render` or the spec, keep the library output consistent with the notation rules documented in `README.md`.
