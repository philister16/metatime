# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).
While the version is below `1.0.0`, breaking changes may occur in minor releases.

## [Unreleased]

## [0.3.0] - 2026-12-23

This entry collects the M1–M5 overhaul that turned the project from an untested
prototype into a tested, typed, packaged, and specified library. The reference
library now implements the **[Metatime specification](SPEC.md) v1.1**.

### Added

- **Observer presentation (SPEC v1.1 / RFC-0001).** The reading now carries a
  `dayDelta` (−1, 0, or +1 — the host observer's local Gregorian date minus the metatime
  UTC day), and `render({ localize: true })` appends the `(+1)`/`(-1)` day-shift annotation
  to the day field when the reading is shifted (`09(+1).65.00`), leaving canonical strings
  untouched. A new `flipclick(offsetMinutes?)` helper returns a locality's directional
  flipclick (`>62.50`, `<16.66`), with a `verbose` long form for announcements. `SPEC.md`
  gains a normative §9 *Presentation to an observer* and conformance clause 6; RFC-0001 is
  Accepted. The dev demo's timezone converter gains a per-zone flipclick column and a
  `localize` toggle.
- **`now(date)` converts an arbitrary instant.** `now` now accepts an optional `Date`
  (defaulting to the current moment) and throws a `TypeError` on an invalid one — so the
  public API can convert any date, not just the present. The dev demo gains a timezone
  converter that shows a single instant across curated zones: the metatime is identical in
  every row (UTC-anchored) while local clocks differ, and a Δday badge reveals where a
  zone's local date is ±1 off the metatime (UTC) day.
- **Normative, versioned specification** — [`SPEC.md`](SPEC.md) v1.0, split out of the
  README: units, UTC-0 anchoring, date model, truncation rounding, notation grammar,
  and the full UTC↔Metatime conversion tables.
- **Date model** — a complete timestamp is the UTC Gregorian ISO date plus the intraday
  Metatime reading; the `days` field is documented as a UTC day-of-month convenience,
  not a durable date.
- Standalone [`LICENSE`](LICENSE) (MIT) and this `CHANGELOG.md`.
- Test suite (vitest) pinning `getMetatime` against the spec conversion table and
  boundary sweeps, and `render` across every style and width, including fake-timer
  tests for the clock (immediate first tick, drift correction, cancellation, validation).
- Strict typing surface: named `now`/`clock`/`stop` exports alongside the default, plus
  re-exported `MetatimeTime`, `MetatimeFormatting`, `MetatimeConfig`, `MetatimeInterface`,
  and `MovementHandle` types.
- Packaging: `exports` map (`import`/`require`/`types`), `module`/`unpkg`/`jsdelivr`
  fields, `sideEffects: false`, `files`, and a `prepublishOnly` build+test gate.
- Continuous integration (GitHub Actions) running lint + typecheck + test + build on Node 20 & 22.

### Changed

- **Conversion is now exact.** `getMetatime` uses integer arithmetic
  (`floor(ms × 10 ÷ 864)`) with uniform truncation, instead of float division by the
  non-representable `86.4` with mixed rounding modes.
- **The clock no longer drifts.** `movement` is a self-adjusting `setTimeout` that fires
  immediately and re-aligns to the next `precision` boundary each tick, replacing the old
  `setInterval`.
- **Invalid input fails loudly.** `render` throws `TypeError`/`SyntaxError` on malformed
  `display` templates (previously segments were silently dropped); `movement` throws
  `RangeError` for a non-finite or ≤ 0 `precision`.
- **Padding honors any width.** `render` zero-pads to the number of repeated letters in a
  segment (e.g. `ccc` → three digits), not just width 2.
- Toolchain modernized: TypeScript 5.x with `strict: true`, ESLint 9 flat config +
  Prettier, and the webpack stack replaced by tsup (build) and Vite (dev demo).
- README rewritten as a library-only document that points to `SPEC.md`, with every code
  example corrected and verified against the built package.

### Fixed

- README doc/code mismatches: the erroneous `render` example output, `day` vs `days`,
  the stale `lib/browser.js` CDN path (now `lib/main.global.js`), the phantom `now()`
  config parameter, and the outdated `precision >= 1` / `clearInterval` descriptions.
- The emitted `lib/main.d.ts` no longer leaks `NodeJS`/`/// <reference types="node" />`
  onto consumers.

### Breaking

- `now()` no longer accepts a configuration argument (it never used one).
- `clock()` returns an opaque `MovementHandle` (with `cancel()`), not a timer id; pass it
  to `stop()`.
- The browser IIFE global `Metatime` is now the module namespace (`{ default, now, clock,
  stop, flipclick }`). Named calls like `Metatime.now()` are unchanged; the default object is also at
  `Metatime.default`.

## [0.2.1]

- Initial published baseline (webpack UMD build, inline MIT license in the README, no
  test/lint/CI).

[Unreleased]: https://github.com/philister16/metatime/compare/v0.3.0...HEAD
[0.3.0]: https://github.com/philister16/metatime/compare/v0.2.1...v0.3.0
[0.2.1]: https://github.com/philister16/metatime/releases/tag/v0.2.1
