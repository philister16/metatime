# Metatime Roadmap

This document maps the current state of the project (the "unknown unknowns"), sequences the work into five milestones, and gives you a ready-to-use prompt for each. It was produced from a full audit of the code, build pipeline, and spec in July 2026.

**The meta-lesson first:** none of the individual problems below is the real issue. The real issue is that the project had *no tests, no lint, no CI* — no mechanism that could ever tell you something was wrong. Every bug and every doc/code mismatch listed here accumulated silently because nothing was checking. That's why Milestone 1 builds the safety net before anything else: every later change gets cheaper and safer once it exists.

---

## 1. State of the project

### Correctness (fixed in M1)

- **`getMetatime` used float math with mixed rounding.** `ms % 86.4` is not exact in floating point (86.4 has no binary representation), and blicks used `Math.ceil` while ticks used `Math.floor`. At boundaries this could produce `blicks === 100` — an out-of-range value the spec says can't exist. *Why it matters:* the conversion function is the entire point of a reference implementation; if it's wrong at boundaries, the "reference" is wrong. Fixed by working in exact integers: 1 blick = 864/10 ms, so `Math.floor(ms * 10 / 864)` is exact, then `%`/`÷` by 100. The rounding rule is now uniform truncation.
- **`padTime` only handled width 2.** The spec promises "the number of subsequent letters defines the number of forced digits," but `ccc` silently rendered unpadded. Fixed: arbitrary widths pad correctly.
- **`now(options)` accepted a config and silently ignored it** (the merge was commented out). Fixed by removing the parameter — an honest signature beats a lying one. (`precision` only ever meant something for `clock()`.) This is a breaking change; fine pre-1.0, and the README gets synced in M5.

### Typing & toolchain (fixed in M2)

- ~~`tsconfig.json` has **`strict` off** (only `noImplicitAny`).~~ Fixed: `strict: true` on TS 5.x, compiling clean. The one real hole it exposed — an optional `precision?: number` flowing into a required `number` param — is fixed properly (destructured default, no `!`/`as`). `skipLibCheck: true` and `"types": []` were added so third-party `.d.ts` conflicts don't block the build and the library resolves against DOM/ES globals only.
- ~~Callbacks are typed as **`Function`** and `stop` takes **`any`**; `NodeJS.Timer` leaks a Node-only type.~~ Fixed: the `clock` callback is `(time: MetatimeInterface) => void`, `render` is `(formatting?: MetatimeFormatting) => string`, and `movement`/`stop` use `ReturnType<typeof setInterval>` — which, with `"types": []`, emits `number` in the `.d.ts` so no `NodeJS`/`/// <reference types="node" />` reaches consumers. (M4 later replaced this alias with an opaque `MovementHandle` object when `movement` moved to a self-rescheduling `setTimeout`.)
- ~~**`MetatimeTime` and `MetatimeFormatting` are unreachable by consumers.**~~ Fixed: `main.ts` re-exports `MetatimeTime`, `MetatimeFormatting`, `MetatimeConfig`, and `MetatimeInterface`, and adds named `now`/`clock`/`stop` exports alongside the default.
- ~~TypeScript 4.5 and the 2021 webpack stack are several major versions behind.~~ TypeScript is on 5.x and `@types/node` is unpinned (`^22`). ESLint 9 (flat config) + `typescript-eslint` + Prettier now run via `npm run lint`. (The webpack stack itself is replaced in M3.)

### Packaging (M3) — *the most broken layer*

- **A clean-checkout `npm publish` produces a broken package.** `lib/` is gitignored and there's no `prepublishOnly` hook, so `main` and `types` point at files that only exist if you remembered to build first — nothing enforces it.
- **The emitted `lib/main.d.ts` leaks `/// <reference types="node" />`** onto every consumer (browser users included) because `movement.ts` returns `NodeJS.Timer`, and callbacks surface as bare `Function`. The declared default export also interacts awkwardly with the UMD `libraryExport: 'default'` runtime shape depending on the consumer's interop settings. M2's typing fixes resolve the first two; M3's bundler swap settles the module shape.
- **UMD-only output.** No ESM build, no `exports` map, no `sideEffects: false` — modern bundlers can't tree-shake it, and Node ESM consumers can't `import` it cleanly. `lib/browser.js` is built but no package field (`unpkg`/`browser`) references it.
- No `files` field, so `src/`, `webpack.config.js`, and `tsconfig.json` all ship in the tarball as bloat.
- *Why it matters:* packaging bugs are invisible to you (your dev setup works) and hit only your users. This is the classic library-author blind spot.

### API & runtime quality (fixed in M4)

- ~~**The clock drifts.**~~ Fixed: `movement.ts` is now a self-adjusting `setTimeout` — each tick recomputes `delay = precision - (Date.now() % precision)`, so fires stay pinned to wall-clock boundaries and drift can't accumulate. Plain `setInterval` (which coalesced under load) is gone.
- ~~**`clock()` doesn't fire immediately.**~~ Fixed: `movement` fires the callback synchronously on start, then schedules the next boundary.
- ~~**Invalid `display` templates fail silently.**~~ Fixed: `render` throws — `TypeError` on a non-string/empty template, `SyntaxError` on an empty segment, an unknown letter (`'xx'`), or a mixed-letter segment (`'ct'`).
- ~~**`clock(cb, { precision: undefined })` becomes a 0ms busy-loop.**~~ Fixed: the destructure default maps `undefined` → 1000ms, and `movement` throws a `RangeError` for any non-finite or `<= 0` precision.

### Spec (M5)

- **Spec and library docs are one document with no boundary.** A reader can't tell what's normative (the time system) from what's one implementation's API (the `display` template language). The `dx/cx/tx/bx` suffixes read as spec-level notation but are only reachable via `style: 'units'`.
- **The spec has no version.** There's no way to say "library 0.3.0 implements spec 1.0" — which matters the moment anyone else writes an implementation (the whole point of publishing a spec).
- **No epoch or date model.** `days` is the day-of-month from `getUTCDate()`, so `08.20.95` is ambiguous across months and years, and the field resets on the 1st. The spec needs to decide what a metatime *date* is.
- **No rounding rule.** M1 implemented truncation; the spec should say so normatively.
- **Doc/code mismatches:** the README shows named imports (`import { now } from 'metatime'`) that don't exist; the `render` example on ~line 260 shows output (`99bx`) the given template can't produce; the API table says `day` while the code says `days`; `now()` no longer takes options as of M1.
- No standalone `LICENSE` file (inline MIT text only — GitHub and npm tooling won't detect it reliably).

---

## 2. Milestones

Sequencing rationale: safety net first (M1), then compiler rigor (M2) because strict-mode fixes change the emitted declarations, then packaging (M3) so what you publish reflects the fixed types, then runtime polish (M4), then the spec rewrite (M5) last so it documents a settled API instead of a moving target.

### ✅ M1 — Safety net + correctness *(done)*

Vitest installed with `npm test` / `npm run test:watch`; table-driven tests pin `getMetatime` against the README conversion table plus boundary sweeps, and `render` against every style and width. Fixed: integer-math conversion (uniform truncation), arbitrary-width padding, `now()` signature honesty.

### ✅ M2 — Typing & toolchain *(done)*

**Goal:** the compiler catches the next bug before a test does.
**Done when:** `strict: true` compiles clean, TS is on 5.x, all public types are importable from the package entry, named exports exist alongside the default, and lint runs in one command.
**Shipped:** `strict: true` on TypeScript 5.x compiling clean (`skipLibCheck` + `"types": []` keep the build DOM/ES-only); typed `clock` callback and `render`, portable `ReturnType<typeof setInterval>` with no `NodeJS`/node-reference leak in the emitted `.d.ts`; `MetatimeTime`/`MetatimeFormatting`/`MetatimeConfig`/`MetatimeInterface` re-exported plus named `now`/`clock`/`stop`; ESLint 9 flat config + `typescript-eslint` + Prettier via `npm run lint`. Tests (19) and build stay green.

> **Prompt:** Execute Milestone 2 from docs/ROADMAP.md: upgrade TypeScript to 5.x, turn on `"strict": true` in tsconfig and fix every resulting error properly (no `as any` escapes). Replace the `Function` callback types in src/main.ts with a typed signature, replace `stop(movement: any)` and `NodeJS.Timer` in src/movement.ts with `ReturnType<typeof setInterval>`. Re-export `MetatimeTime`, `MetatimeFormatting`, and `MetatimeConfig` from src/main.ts and add named exports for `now`, `clock`, `stop` alongside the default export. Add ESLint (flat config) + Prettier with a `lint` script. Run the tests and the build to verify nothing regressed, and update CLAUDE.md where it describes the old setup.

### ✅ M3 — Packaging & publish pipeline *(done)*

**Goal:** a clean checkout can `npm publish` a package that actually works for CJS, ESM, browser, and TypeScript consumers.
**Done when:** `npm pack --dry-run` shows a tarball containing working `main`/`module`/`types`/`exports` targets and nothing else; CI runs tests + build on every push.
**Shipped:** webpack replaced by **tsup** emitting `lib/main.js` (CJS), `lib/main.mjs` (ESM), `lib/main.global.js` (IIFE global `Metatime`), and clean `lib/main.d.ts`. `package.json` gained an `exports` map (`import`/`require`/`types`), `module`/`unpkg`/`jsdelivr` fields, `sideEffects: false`, `files: ["lib"]`, and `prepublishOnly: build && test`. The dev demo moved to **Vite** (`demo/index.html` importing `src/main.ts`); the whole webpack stack was removed. GitHub Actions (`.github/workflows/ci.yml`) runs lint + test + build on Node 20 & 22 per push/PR. Verified: `npm pack --dry-run` ships only `lib/**` + `package.json` + readme; a packed tarball imports cleanly from both CJS `require` and ESM `import` (default + named exports resolve). The IIFE global is now the module namespace, so `Metatime.now()` still works via the named exports.

> **Prompt:** Execute Milestone 3 from docs/ROADMAP.md: replace the webpack library build with tsup emitting ESM, CJS, and an IIFE browser bundle plus .d.ts declarations into lib/. Add a proper `exports` map, `files`, `sideEffects: false`, and an `unpkg` field to package.json, plus `prepublishOnly` running build and tests. Keep a working dev demo (move src/index.html to a Vite-based dev script or keep webpack-dev-server for dev only). Add a GitHub Actions workflow that runs tests and build on push. Verify with `npm pack --dry-run` and by importing the built package from both a CJS `require` and an ESM `import` smoke script. Update CLAUDE.md's build-architecture section.

### ✅ M4 — API & runtime quality *(done)*

**Goal:** the clock behaves like a clock and bad input fails loudly.
**Done when:** the clock fires immediately, stays aligned to boundaries over time, invalid display templates throw, and tests cover all of it (use vitest fake timers).
**Shipped:** `movement.ts` rewritten as a self-adjusting `setTimeout` — fires immediately, then recomputes `delay = precision - (Date.now() % precision)` each tick so it stays boundary-aligned and never drifts; `precision` is validated (`RangeError` on non-finite/`<= 0`, so `undefined`/`0`/negatives can't busy-loop). The handle is now an opaque `MovementHandle` with `cancel()` (the old `IntervalHandle = ReturnType<typeof setInterval>` alias is gone, since a raw timer id goes stale on reschedule); `stop` calls `cancel()`. `render` throws on bad `display` templates (`TypeError`/`SyntaxError`). Fake-timer tests (37 total) prove immediate first tick, boundary alignment/drift correction, `stop` cancellation (including from inside the callback, with no stray timer), resilience to a throwing callback, the precision guard, and every validation error. Lint + build stay green.

> **Prompt:** Execute Milestone 4 from docs/ROADMAP.md: rewrite src/movement.ts to use a self-adjusting setTimeout that fires immediately on start and re-aligns each tick to the next precision boundary so it can't drift; guard against `precision: undefined` or <= 0. Make `render` throw a descriptive error on unknown display segment letters or malformed templates. Add tests using vitest's fake timers to prove immediate first tick, drift correction, and the new validation errors. Run all tests to verify.

### ✅ M5 — Spec overhaul *(done)*

**Goal:** the spec becomes a normative, versioned document any third party could implement from, and the library docs stop lying.
**Done when:** SPEC.md v1.0 exists and is self-sufficient; readme.md documents only the library and every example in it actually runs.
**Shipped:** `SPEC.md` v1.0 split out of the README — normative units, UTC-0 anchoring, **date model**, truncation rounding, notation grammar, and the full UTC↔Metatime tables, with RFC-2119 keywords and a conformance section. **Date model decided (Option 1):** Metatime is a clock, not a calendar — a complete timestamp is the UTC Gregorian ISO date + the intraday reading; the `days` field is documented as a UTC day-of-month convenience, not a durable date (no code change). README rewritten as a library-only document that states it implements spec v1.0, with every example corrected and **verified by running it against the built library** (`render()` → `20.95`, `dd.cc.tt.bb`+`units` → `08dx 20cx 95tx 99bx`, etc.). Fixed all doc/code mismatches (`day`→`days`, stale `lib/browser.js`→`lib/main.global.js`, phantom `now()` options, `clearInterval`/`precision >= 1` descriptions). Added standalone `LICENSE` (MIT) and `CHANGELOG.md`. Tests (37) and lint stay green.

> **Prompt:** Execute Milestone 5 from docs/ROADMAP.md: split the current readme.md into a normative SPEC.md (units, notation grammar, rounding rule = truncation, epoch/date model, spec version 1.0) and a library-focused readme.md that states which spec version it implements. In the spec, decide and document the date model (current code exposes day-of-month, which is ambiguous — propose options first and ask me before committing). Fix all doc/code mismatches: named imports now exist (after M2), correct the render example output, fix `day` vs `days`, remove `now()` options. Add a standalone LICENSE file and a CHANGELOG.md. Verify every code example in the docs by actually running it against the built library.

### ⬦ Beyond the roadmap — RFC-0001, observer presentation *(landed)*

Net-new **feature** work, not an audit finding — the M1–M5 audit (21 findings) stays fully closed. RFC-0001 was accepted and merged into **SPEC.md v1.1** (new §9 *Presentation to an observer* + conformance clause 6): metatime's reading is universal, but an observer's local calendar *date* can be ±1 day off the metatime (UTC) day, so the reading now carries a `dayDelta` (−1/0/+1), `render({ localize: true })` appends the `(+1)`/`(-1)` day-shift annotation, and `flipclick(offsetMinutes?)` returns a locality's directional flip reading (`>62.50`/`<16.66`). Zero new dependencies; canonical/durable forms unchanged (backward-compatible, hence a spec minor). The dev demo's timezone converter gained a per-zone flipclick column and a `localize` toggle. A high-effort `/code-review` pass followed; two findings were fixed and four deferred with rationale in [`docs/KNOWN-ISSUES.md`](KNOWN-ISSUES.md).

---

## 3. How to prompt Claude effectively on this project

What made this roadmap possible is also what makes any individual session go well:

1. **State the goal, not the mechanism.** "Make the clock not drift" beats "change line 8 of movement.ts". You know the *what*; let the audit/exploration find the *how*. If you already know the mechanism you want, say both.
2. **Reference this roadmap.** "Execute Milestone 3 from docs/ROADMAP.md" carries all the context above into a fresh session. One milestone per session keeps changes reviewable.
3. **Use plan mode for multi-file work.** Anything touching 3+ files or changing public API: start in plan mode (shift+tab) so you approve the approach before code changes. Typo-level fixes don't need it.
4. **Demand verification, every time.** End prompts with "run the tests and the build to verify" — and for packaging work, "verify by importing the built package," because packaging bugs don't show up in tests. If Claude reports success without showing a passing command, ask for it.
5. **Review with tools, not vibes.** After a milestone lands, run `/code-review` before committing. For a bigger sweep, `/code-review high`.
6. **Keep CLAUDE.md true.** It's loaded into every session; a stale fact there ("no test runner") actively misleads future sessions. Every milestone prompt above includes updating it — keep that habit for your own changes too.
7. **When you don't know where to start, ask for an audit, not a fix.** "Explore X and report what's fragile" (the origin of this document) surfaces unknown unknowns; "fix X" only ever addresses known knowns.
8. **Name your constraints.** Pre-1.0 breaking changes OK? Zero runtime dependencies a hard rule? Say so — otherwise Claude guesses conservatively.
