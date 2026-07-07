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

- `npm run dev` — webpack dev server on port 9000 with live reload (uses the `dev-server` config, serves `src/index.html`)
- `npm run build` — production build emitting `lib/main.js` (Node/UMD), `lib/browser.js` (browser/UMD, global `Metatime`), and per-module `.d.ts` files
- `npm test` — vitest, runs `test/*.test.ts`; `npm run test:watch` for watch mode
- `npm run lint` — ESLint (flat config, `eslint.config.mjs`) over the repo; `npm run format` runs Prettier `--write`

Tests are the safety net for the conversion math — run them after touching `time.ts` or `formatting.ts`. `time.test.ts` pins `getMetatime` against the README conversion table plus boundary/ms sweeps; `formatting.test.ts` pins `render` across styles and widths. Lint is ESLint 9 + `typescript-eslint` (non-type-checked `recommended`) with `eslint-config-prettier`; `.js`/`.cjs` build files (e.g. `webpack.config.js`) are linted as CommonJS Node. TypeScript is on **5.x with `strict: true`**; the tsconfig sets `skipLibCheck: true` and `"types": []` (the library uses only DOM/ES globals, so `ReturnType<typeof setInterval>` resolves to `number` and no `NodeJS`/`/// <reference types="node" />` leaks into the emitted `.d.ts`). `@types/node` is now unpinned (`^22`); it's only used by the build tooling, not the library types.

## Docs (`docs/`)

- `docs/ROADMAP.md` — the sequenced improvement plan (M1–M2 done: tests + correctness, typing + toolchain; M3–M5 pending: packaging, runtime quality, spec overhaul). Each milestone carries a copy-paste prompt; those prompts reference `docs/ROADMAP.md` by path.
- `docs/roadmap.html` — self-contained, dependency-free visualization of the roadmap (open directly in a browser; no server). Its KPI numbers, milestone statuses, and findings chart are hand-maintained copies of ROADMAP.md content — **when a milestone lands or findings change, update ROADMAP.md and roadmap.html together**, and re-check both light and dark rendering.

**Keep this file updated.** Whenever a change alters a fact stated here (commands, build outputs, structure, milestone status), edit CLAUDE.md in the same session — a stale fact here misleads every future session.

## Build architecture

`webpack.config.js` exports an **array of three configs** that share `generalConfig` (entry `src/main.ts`, ts-loader):

- `node` — `target: node`, emits `lib/main.js`, UMD with `libraryExport: default`
- `browser` — `target: web`, emits `lib/browser.js`, UMD exposed as global `Metatime`
- `dev-server` — extends `browser`, adds the HTML plugin for local dev

`libraryExport: 'default'` means consumers get the default export directly (the `Metatime` object), not `.default`. `package.json` points `main`/`types` at `lib/main.js` / `lib/main.d.ts`. TypeScript targets ES5 with `es6` modules and emits declarations.

## Code structure (`src/`)

The public surface is a single default-exported object with three methods, assembled in `main.ts`. `main.ts` also provides **named exports** (`now`, `clock`, `stop`) alongside the default, and re-exports the public types `MetatimeTime`, `MetatimeFormatting`, `MetatimeConfig`, `MetatimeInterface`, and `IntervalHandle` so consumers can type against them. (The UMD builds still only expose the default object as global `Metatime`; the named/type exports serve ESM + TypeScript consumers — module-shape work is M3.)

- `main.ts` — public API (`now()`, `clock()`, `stop()`). Wraps raw time objects via `createPublicAPI`, which spreads the `MetatimeTime` and attaches a bound `render` method. `MetatimeConfig.precision` (default 1000ms) controls clock interval granularity; `clock` destructures it with a default (`const { precision = 1000 } = options ?? {}`). The `clock` callback is typed `(time: MetatimeInterface) => void` and `render` as `(formatting?: MetatimeFormatting) => string` — no more bare `Function`.
- `time.ts` — `getMetatime(date)`: the core conversion. Reads UTC ms-since-midnight and truncates to whole blicks using exact integer math (`Math.floor(ms * 10 / 864)`, since 1 blick = 864/10 ms), then splits with `%`/`÷` by 100. Never use float division by `86.4` here — it's not float-representable and caused boundary off-by-ones. Rounding rule is uniform truncation.
- `movement.ts` — thin wrappers over `setInterval` / `clearInterval` (`movement` / `stop`), typed with a shared `IntervalHandle = ReturnType<typeof setInterval>` alias (no `NodeJS.Timer`, no `any`). `clock` in `main.ts` also annotates its return as `IntervalHandle` — keep them the *same* alias, not a resolved type: annotating both keeps the handle lazy so it resolves consistently (`number` in the browser, `NodeJS.Timeout` under @types/node). Letting `clock`'s return infer instead resolves it to a concrete `number` that then mismatches `stop`'s param in a Node consumer.
- `formatting.ts` — `render(time, formatting)`: turns a `MetatimeTime` into a string. A `display` template (default `'cc.tt'`) uses letters `d`/`c`/`t`/`b`; **repetition count = forced digit width** (`cc` → zero-padded to 2). `style` picks the joiner: `standard` → `.`, `units` → space + `dx`/`cx`/`tx`/`bx` suffixes, `bulky` → no separator.

Data flows one direction: `main` calls `getMetatime` (time.ts) to produce a plain object, then `render` (formatting.ts) stringifies it on demand. Keep that separation — computation in `time.ts`, presentation in `formatting.ts`.

## Conventions

Metatime strings use a full stop `.` as separator (deliberately distinct from UTC's colon) and are written largest-to-smallest unit: `days.clicks.ticks.blicks`. When editing `render` or the spec, keep the library output consistent with the notation rules documented in `README.md`.
