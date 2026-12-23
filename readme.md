# Metatime

A tiny, dependency-free JavaScript library for **Metatime** — a decimal, timezone-free timekeeping system for the digital age. It divides a day into 100 *clicks*, each click into 100 *ticks*, and each tick into 100 *blicks*, all anchored to UTC-0 midnight so the reading is the same everywhere on Earth.

This library implements the **[Metatime specification](SPEC.md) v1.1**. For the time system itself — units, notation, the date model, observer presentation, and the UTC conversion tables — read [SPEC.md](SPEC.md). This README documents only the library.

> **In short:** 1 day = 100 clicks · 1 click = 100 ticks · 1 tick = 100 blicks · 1 click = 14 min 24 s. `00:00 UTC` = `00.00`.

## Installation

### Browser (CDN)

Load the IIFE bundle from a CDN; it exposes a global `Metatime`:

```html
<script src="https://unpkg.com/metatime/lib/main.global.js"></script>

<script>
  // The global `Metatime` exposes the same methods as the module.
  const time = Metatime.now();
  console.log(time); // { days: 8, clicks: 20, ticks: 95, blicks: 99, dayDelta: 0, render: [Function] }
</script>
```

### npm

```bash
npm install metatime --save
```

```javascript
// ESM — named imports (recommended)
import { now, clock, stop, flipclick } from 'metatime';
import * as Metatime from 'metatime'; // or grab the whole namespace

// CommonJS
const Metatime = require('metatime');
const { now, clock, stop, flipclick } = require('metatime');
```

Named methods (`now`, `clock`, `stop`, `flipclick`) and the default export both work in every build; the CDN global `Metatime` is the module namespace, so `Metatime.now()` resolves to the same `now`.

## Usage

The library exposes four methods: `now()`, `clock()`, `stop()` and `flipclick()` (covered under [Localized display](#localized-display-observer-presentation)).

```javascript
import { now, clock, stop } from 'metatime';

// Get the current metatime
const time = now();
console.log(time); // { days: 8, clicks: 20, ticks: 95, blicks: 99, dayDelta: 0, render: [Function] }

// Render it as a formatted string (default is clicks.ticks)
console.log(time.render()); // "20.95"

// Format the rendered string — widths and unit descriptors
console.log(time.render({ display: 'dd.cc.tt.bb', style: 'units' })); // "08dx 20cx 95tx 99bx"
console.log(time.render({ display: 'dd.cc.tt.bb' }));                  // "08.20.95.99"

// Start a clock: fires immediately, then on every `precision` boundary (default 1000 ms)
const handle = clock(current => {
  console.log(current.render()); // "20.95" ... "20.96" ... "20.97" ...
});

// Stop it — pass the handle back to `stop`
const button = document.querySelector('button');
button.addEventListener('click', () => {
  stop(handle);
});
```

### Durable timestamps

The library returns intraday time only (`clicks`/`ticks`/`blicks`), plus a `days` field that is the **UTC day-of-month** — a short-form convenience, *not* a durable date (see [SPEC §5](SPEC.md#5-date-model-normative)). For a storable, sortable timestamp, pair the reading with the UTC ISO date, taking both from the same `Date` so they cannot disagree around UTC midnight:

```javascript
const date = new Date();
const stamp = `${date.toISOString().slice(0, 10)} ${now(date).render()}`;
console.log(stamp); // e.g. "2026-07-08 20.95"
```

### Localized display (observer presentation)

Metatime's intraday reading is the same everywhere, but an observer's local calendar **date** can be ±1 day off the metatime (UTC) day, because the single UTC-0 boundary falls mid-day for most localities. Per [SPEC §9](SPEC.md#9-presentation-to-an-observer-normative), the reading carries a `dayDelta` (−1, 0, or +1 for the **host** environment), and `render({ localize: true })` appends a `(+1)`/`(-1)` day-shift annotation — *only* when the template has a day field and the reading is shifted. The base number stays the universal metatime day; stripping the annotation always recovers the canonical string.

```javascript
// An instant that is still "today" in UTC but already "tomorrow" locally:
const t = now(someInstant);
console.log(t.dayDelta);                                      // 1  (host is east of UTC here)
console.log(t.render({ display: 'dd.cc.tt', localize: true })); // "09(+1).65.00"
console.log(t.render({ display: 'dd.cc.tt' }));                  // "09.65.00" (canonical, unmarked)
```

> **Server-side rendering:** `dayDelta` reflects the **host** environment's timezone (per [SPEC §9.4.4](SPEC.md#9-presentation-to-an-observer-normative), the observer *is* the rendering device). On a UTC-hosted server or during SSR, `dayDelta` is always `0` and the annotation never appears — the observer there is the server, not the end-user. Compute the annotation **client-side** where the host locality matches the observer, or drive it explicitly from the observer's offset (e.g. via [`flipclick(offsetMinutes)`](#flipclickoffsetminutes), which the dev demo uses to annotate arbitrary zones).

The **flipclick** is the reading at which a locality's calendar day flips, written directionally so a bare value can't be ambiguous:

```javascript
import { flipclick } from 'metatime';

flipclick(540).render();               // ">62.50"        Tokyo (UTC+9)
flipclick(-240).render();              // "<16.66"        New York (summer, UTC−4)
flipclick(540).render({ verbose: true }); // ">62.50 (+1)" long form for announcements
flipclick().render();                  // the host's own flipclick
```

## API reference

### `now([date])`

Converts a date to a metatime object. Called with no argument it returns the **current** time; pass a `Date` to convert an arbitrary instant. Metatime is anchored to UTC-0, so the reading is derived from the date's UTC components.

```javascript
const time = now();
console.log(time); // { days: 8, clicks: 20, ticks: 95, blicks: 99, dayDelta: 0, render: [Function] }

// Convert an arbitrary instant (12:00:00 UTC → exactly midday → click 50):
const noon = now(new Date('2026-01-08T12:00:00Z'));
console.log(noon.render()); // "50.00"
```

**Parameters:**

- `date` *(optional `Date`)* — the instant to convert; defaults to `new Date()`. Throws a `TypeError` if it is not a valid `Date`.

**Returns:** a [`MetatimeInterface`](#metatimeinterface).

### `flipclick([offsetMinutes])`

Computes a locality's **flipclick** — the reading at which its local calendar day advances — written directionally (see [SPEC §9.4](SPEC.md#9-presentation-to-an-observer-normative)).

```javascript
import { flipclick } from 'metatime';

const tokyo = flipclick(540);
console.log(tokyo);              // { clicks: 62, ticks: 50, blicks: 0, direction: '>', delta: 1, render: [Function] }
console.log(tokyo.render());     // ">62.50"
console.log(tokyo.render({ verbose: true, display: 'cc.tt.bb' })); // ">62.50.00 (+1)"
```

**Parameters:**

- `offsetMinutes` *(optional `number`)* — the locality's UTC offset in minutes, **east-positive** (Tokyo `+540`, New York `−300`). Defaults to the host's current offset (`-new Date().getTimezoneOffset()`). Throws a `RangeError` if not finite.

**Returns:** a [`FlipclickReading`](#flipclickreading).

### `clock(callback[, config])`

Starts a self-adjusting clock. The callback fires **immediately** (synchronously, before `clock` returns) and then on every wall-clock multiple of `precision`. Because each tick re-aligns to the next boundary, the clock does not drift.

```javascript
const handle = clock(current => {
  console.log(current.render());
}, { precision: 1000 });
```

**Parameters:**

- `callback` *(function)* — called with the current [`MetatimeInterface`](#metatimeinterface) on every tick.
- `config` *(optional [`MetatimeConfig`](#metatimeconfig))* — clock options.

**Returns:** a [`MovementHandle`](#movementhandle). Pass it to `stop`.

### `stop(handle)`

Stops a running clock. It cancels the pending tick and prevents any further rescheduling (it is **not** a `clearInterval` wrapper). A nullish handle is tolerated (no-op).

```javascript
stop(handle);
```

**Parameters:**

- `handle` *([`MovementHandle`](#movementhandle))* — the handle returned by `clock`.

### `render([formatting])`

A method on every [`MetatimeInterface`](#metatimeinterface) (returned by `now()` and passed to the `clock` callback). Turns the time into a formatted string.

```javascript
render([formatting: MetatimeFormatting]): string
```

**Parameters:**

- `formatting` *(optional [`MetatimeFormatting`](#metatimeformatting))* — display template and style.

An invalid `display` template throws rather than silently dropping fields: a non-string or empty template throws `TypeError`; an empty segment (`'cc..tt'`), an unknown letter (`'xx'`), or a mixed-letter segment (`'ct'`) throws `SyntaxError`.

## Types

### `MetatimeInterface`

The object returned by `now()` and passed to the `clock` callback.

| Property | Type       | Values | Description                                                                             |
| -------- | ---------- | ------ | --------------------------------------------------------------------------------------- |
| `days`   | `number`   | ≥ 1    | UTC day-of-month. A short-form convenience, not a durable date — see [SPEC §5](SPEC.md#5-date-model-normative). |
| `clicks` | `number`   | 0–99   | Metatime clicks.                                                                        |
| `ticks`  | `number`   | 0–99   | Metatime ticks.                                                                         |
| `blicks` | `number`   | 0–99   | Metatime blicks.                                                                        |
| `dayDelta` | `number` | −1, 0, +1 | Observer day shift: the **host's** local Gregorian date minus the metatime (UTC) day. Drives the `localize` annotation — see [SPEC §9](SPEC.md#9-presentation-to-an-observer-normative). |
| `render` | `function` | —      | Formats the time as a string; see [`render()`](#renderformatting).                      |

### `MetatimeConfig`

Options for `clock()`.

| Property               | Type     | Values                       | Description                                                                                              |
| ---------------------- | -------- | ---------------------------- | -------------------------------------------------------------------------------------------------------- |
| `precision` (optional) | `number` | finite, > 0 (default `1000`) | Clock tick granularity in milliseconds. A non-finite or ≤ 0 value throws `RangeError`; `undefined` falls back to `1000`. |

### `MetatimeFormatting`

Options for `render()`.

| Property             | Type     | Values                                | Description                                                                                                                                                                             |
| -------------------- | -------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `display` (optional) | `string` | default `'cc.tt'`                     | A template of unit letters — `d` (days), `c` (clicks), `t` (ticks), `b` (blicks) — separated by `.`. The count of repeated letters in a segment is the forced digit width, so `cc` pads clicks to two digits (`09`, `10`). Invalid templates throw. |
| `style` (optional)   | `string` | `'standard'` (default), `'units'`, `'bulky'` | Joiner between fields: `standard` uses `.`; `units` uses spaces with `dx`/`cx`/`tx`/`bx` descriptors; `bulky` concatenates with no separator. |
| `localize` (optional) | `boolean` | default `false` | When `true`, appends the `(+1)`/`(-1)` day-shift annotation to the day field when `dayDelta ≠ 0` (SPEC §9). No effect on templates without a day field, or when `dayDelta === 0`. |

### `FlipclickReading`

The object returned by [`flipclick()`](#flipclickoffsetminutes).

| Property    | Type       | Values                 | Description                                                                 |
| ----------- | ---------- | ---------------------- | --------------------------------------------------------------------------- |
| `clicks`    | `number`   | 0–99                   | Clicks of the local-midnight reading.                                       |
| `ticks`     | `number`   | 0–99                   | Ticks of the reading.                                                       |
| `blicks`    | `number`   | 0–99                   | Blicks of the reading.                                                      |
| `direction` | `string`   | `'>'`, `'<'`, `null`   | `>` east of UTC (annotation applies from the flipclick on), `<` west, `null` at UTC±0. |
| `delta`     | `number`   | −1, 0, +1              | The annotation that applies on the marked side.                             |
| `render`    | `function` | —                      | Directional string, e.g. `">62.50"`. Accepts `MetatimeFormatting` (minus `localize`) plus `verbose?: boolean` (appends the redundant `(+1)`/`(-1)`); default display is `cc.tt`. A flipclick has no day field, so a `display` template containing a `d` segment throws `SyntaxError`. |

### `MovementHandle`

An opaque handle returned by `clock()`. Pass it to `stop()` to cancel; do not use it as a timer id. It exposes a single method:

- `cancel()` — cancels the pending tick and stops rescheduling.

## Contributing & development

- `npm run dev` — Vite dev server (port 9000) serving the `demo/`.
- `npm run build` — tsup build into `lib/` (CJS, ESM, IIFE, and `.d.ts`).
- `npm test` — vitest suite pinning the conversion and formatting logic.
- `npm run lint` / `npm run format` — ESLint 9 (flat config) and Prettier.
- `npm run typecheck` — `tsc --noEmit` over `src/`.

See [docs/ROADMAP.md](docs/ROADMAP.md) for the project history and roadmap, and [CHANGELOG.md](CHANGELOG.md) for release notes.

## License

MIT © 2022 Philipp S. Nueesch. See [LICENSE](LICENSE).
