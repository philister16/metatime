# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Metatime is both a **specification** (in `SPEC.md`) and a **reference library** (documented in `README.md`) for a decimal timekeeping system aimed at the metaverse. It replaces sexagesimal UTC (hours/minutes/seconds) with a base-10 scheme derived from a Gregorian day. Timezone-free: everything is anchored to UTC-0 midnight. (As of M5 the spec and the library docs are separate files — `SPEC.md` is normative and versioned **1.1**; `README.md` documents only this JS implementation and states which spec version it implements.) Spec **1.1** added §9 *Presentation to an observer* (the `dayDelta` day-shift annotation and the flipclick), landing RFC-0001.

The unit hierarchy (memorize this — it drives all the math):

- 1 day = 100 **clicks** (1 click = 864,000 ms = 14m 24s)
- 1 click = 100 **ticks** (1 tick = 8,640 ms ≈ 8.64s)
- 1 tick = 100 **blicks** (1 blick = 86.4 ms)

A day is 1,000,000 blicks = 86,400,000 ms, identical to a UTC day, which is why the two systems interconvert cleanly. When changing conversion logic, cross-check against the UTC↔Metatime table in `SPEC.md` (§7).

## Commands

Tests are the safety net for the conversion math — run them after touching `time.ts`, `formatting.ts`, or `presentation.ts`. `time.test.ts` pins `getMetatime` against the SPEC §7 conversion table plus boundary/ms sweeps (and that `dayDelta ∈ {−1,0,+1}`); `formatting.test.ts` pins `render` across styles and widths, including the `localize` annotation; `presentation.test.ts` pins `flipclick` against the SPEC §9.4.3 reference table (offsets are east-positive minutes, so the suite is host-TZ-independent); `day-delta.test.ts` pins `dayDelta` to concrete values by setting `process.env.TZ = 'Asia/Tokyo'` at the top of the file (Node honors the runtime TZ change; Vitest isolates the file so it doesn't leak). Lint is ESLint 9 + `typescript-eslint` (non-type-checked `recommended`) with `eslint-config-prettier`; `.js`/`.cjs` build files (e.g. `webpack.config.js`) are linted as CommonJS Node. TypeScript is on **5.x with `strict: true`**, checked by `npm run typecheck` (`tsc --noEmit`, also run in CI); the tsconfig targets `es2018` (keep it in step with `target` in `tsup.config.ts`) and sets `skipLibCheck: true` and `"types": []` (the library uses only DOM/ES globals, so `ReturnType<typeof setInterval>` resolves to `number` and no `NodeJS`/`/// <reference types="node" />` leaks into the emitted `.d.ts`). `@types/node` is now unpinned (`^22`); it's only used by the build tooling, not the library types.

- `SPEC.md` — the **normative, versioned (1.1)** Metatime specification: units, UTC-0 anchoring, date model (a clock, not a calendar — durable timestamps pair the UTC ISO date with the intraday reading; the `days` day-of-month field is a display convenience only), truncation rounding, notation grammar, UTC↔Metatime tables, **§9 observer presentation** (day-shift annotation + flipclick, from RFC-0001), and a conformance section (clause 6 covers §9). Split out of the README in M5; §9 added in v1.1. `time.ts`/`formatting.ts`/`presentation.ts` are the reference implementation of §6/§3/§9 — keep them and the spec in sync.
- `README.md` — documents **only the JS library** (install, usage, API reference, types) and states it implements SPEC.md v1.1. Every code example in it is verified against the built package (see below). No spec/notation theory lives here anymore — it links to `SPEC.md`.

## Docs (`docs/`)

- `docs/RFC-0001-observer-presentation.md` — **Accepted**, merged into SPEC.md v1.1 (§9 *Presentation to an observer*, amended §5.1, conformance clause 6): the `(+1)`/`(-1)` day-shift annotation, "unmarked = universal", the **flipclick**. Kept as the design rationale; the spec is now the normative source.
- `docs/ROADMAP.md` — the sequenced improvement plan (M1–M5 all done: tests + correctness, typing + toolchain, packaging + publish pipeline, runtime quality, spec overhaul; plus a "Beyond the roadmap" note for the RFC-0001 landing). Each milestone carries a copy-paste prompt; those prompts reference `docs/ROADMAP.md` by path.
- `docs/KNOWN-ISSUES.md` — deferred issues/backlog with rationale (currently the four unactioned findings from the RFC-0001 code review: host-TZ `dayDelta` under SSR, the required-`dayDelta` type story, the pre-existing `now()` guard, and a `flipclick` micro-cleanup).
- `docs/roadmap.html` — self-contained, dependency-free visualization of the roadmap (open directly in a browser; no server). Its KPI numbers, milestone statuses, and findings chart are hand-maintained copies of ROADMAP.md content — **when a milestone lands or findings change, update ROADMAP.md and roadmap.html together**, and re-check both light and dark rendering.

**Keep this file updated.** Whenever a change alters a fact stated here (commands, build outputs, structure, milestone status), edit CLAUDE.md in the same session — a stale fact here misleads every future session.

## Build architecture

**Browser global shape (changed in M3).** The old webpack UMD used `libraryExport: 'default'`, so the global `Metatime` *was* the default object. tsup's IIFE exposes the module **namespace** instead — `{ default, now, clock, stop, flipclick }`. Because M2 added named `now`/`clock`/`stop` exports, `Metatime.now()`/`.clock()`/`.stop()` still work identically; the default object is additionally reachable at `Metatime.default`. Same story for a CJS `require('metatime')`: named methods work directly, `.default` is the object.

**Dev demo.** `demo/index.html` imports `render` from `../src/formatting.ts` directly so it can feed a *per-zone* `dayDelta` — the bound `now().render` only knows the host's delta.

## Code structure (`src/`)

- `time.ts` — `getMetatime(date)`: the core conversion. Reads UTC ms-since-midnight and truncates to whole blicks using exact integer math (`Math.floor(ms * 10 / 864)`, since 1 blick = 864/10 ms), then splits with `%`/`÷` by 100. Never use float division by `86.4` here — it's not float-representable and caused boundary off-by-ones. Rounding rule is uniform truncation. Also computes `dayDelta` (SPEC §9): the **host** observer's local Gregorian date minus the UTC date (`Math.round((Date.UTC(localY,localM,localD) − Date.UTC(utcY,utcM,utcD)) / 86_400_000)`), always −1/0/+1 — an instant/calendar-date comparison, never reading-vs-reading (§9.4.4).
- `presentation.ts` — RFC-0001 / SPEC §9 constructs. `flipclick(offsetMinutes = -new Date().getTimezoneOffset())`: the reading of a locality's local midnight (`flip_ms = ((1440 − offsetMinutes) mod 1440) × 60000`, truncated via `getMetatime`), returned with `direction` (`>` east / `<` west / `null` at UTC±0), `delta`, and a directional `render` (`>62.50`, `verbose` → `>62.50 (+1)`; default display `cc.tt`). `FlipclickFormatting` is `MetatimeFormatting` minus `localize` (a flipclick has no day field); a `display` with a `d` segment throws `SyntaxError`. Throws `RangeError` on a non-finite offset. Note `dayDelta` (SPEC §9) is **host-timezone-based** by design (RFC §10 — the observer is the rendering host), so it's inert under SSR/UTC servers; annotate client-side or drive it from an explicit offset. `offsetMinutes` is **east-positive** (Tokyo +540), i.e. the negation of JS `getTimezoneOffset()`.
- `formatting.ts` — `render(time, formatting)`: turns a `MetatimeTime` into a string. A `display` template (default `'cc.tt'`) uses letters `d`/`c`/`t`/`b`; **repetition count = forced digit width** (`cc` → zero-padded to 2). Letters map to fields via `UNIT_KEYS`. **Invalid templates throw** (M4): a non-string/empty `display` → `TypeError`; an empty segment (`'cc..tt'`, `'.cc'`), an unknown letter (`'xx'`), or a mixed-letter segment (`'ct'`) → `SyntaxError` — no more silent segment-dropping. `style` picks the joiner: `standard` → `.`, `units` → space + `dx`/`cx`/`tx`/`bx` suffixes (from ``` `${letter}x` ```), `bulky` → no separator. **`localize: true`** (SPEC §9) appends the day-shift annotation (`(+1)`/`(-1)`) to the **day segment only** when `time.dayDelta` (default `?? 0`) is non-zero — after the `dx` descriptor in `units` style; templates without a `d` field or with `dayDelta === 0` are unaffected.

Data flows one direction: `main` calls `getMetatime` (time.ts) to produce a plain object, then `render` (formatting.ts) stringifies it on demand. Keep that separation — computation in `time.ts`, presentation in `formatting.ts`.

## Conventions

Metatime strings use a full stop `.` as separator (deliberately distinct from UTC's colon) and are written largest-to-smallest unit: `days.clicks.ticks.blicks`. When editing `render` or the spec, keep the library output consistent with the normative notation rules in `SPEC.md` (§3).
