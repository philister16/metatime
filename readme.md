# Metatime

A tiny, dependency-free JavaScript library for **Metatime** — a decimal, timezone-free timekeeping system for the digital age. It divides a day into 100 *clicks*, each click into 100 *ticks*, and each tick into 100 *blicks*, all anchored to UTC-0 midnight so the reading is the same everywhere on Earth.

This library implements the **[Metatime specification](SPEC.md) v1.0**. For the time system itself — units, notation, the date model, and the UTC conversion tables — read [SPEC.md](SPEC.md). This README documents only the library.

> **In short:** 1 day = 100 clicks · 1 click = 100 ticks · 1 tick = 100 blicks · 1 click = 14 min 24 s. `00:00 UTC` = `00.00`.

## Installation

### Browser (CDN)

Load the IIFE bundle from a CDN; it exposes a global `Metatime`:

```html
<script src="https://unpkg.com/metatime/lib/main.global.js"></script>

<script>
  // The global `Metatime` exposes the same methods as the module.
  const time = Metatime.now();
  console.log(time); // { days: 8, clicks: 20, ticks: 95, blicks: 99, render: [Function] }
</script>
```

### npm

```bash
npm install metatime --save
```

```javascript
// ESM — named imports (recommended)
import { now, clock, stop } from 'metatime';
import * as Metatime from 'metatime'; // or grab the whole namespace

// CommonJS
const Metatime = require('metatime');
const { now, clock, stop } = require('metatime');
```

Named methods (`now`, `clock`, `stop`) and the default export both work in every build; the CDN global `Metatime` is the module namespace, so `Metatime.now()` resolves to the same `now`.

## Usage

The library exposes three methods: `now()`, `clock()` and `stop()`.

```javascript
import { now, clock, stop } from 'metatime';

// Get the current metatime
const time = now();
console.log(time); // { days: 8, clicks: 20, ticks: 95, blicks: 99, render: [Function] }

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

The library returns intraday time only (`clicks`/`ticks`/`blicks`), plus a `days` field that is the **UTC day-of-month** — a short-form convenience, *not* a durable date (see [SPEC §5](SPEC.md#5-date-model-normative)). For a storable, sortable timestamp, pair the reading with the UTC ISO date:

```javascript
const time = now();
const stamp = `${new Date().toISOString().slice(0, 10)} ${time.render()}`;
console.log(stamp); // e.g. "2026-07-08 20.95"
```

## API reference

### `now([date])`

Converts a date to a metatime object. Called with no argument it returns the **current** time; pass a `Date` to convert an arbitrary instant. Metatime is anchored to UTC-0, so the reading is derived from the date's UTC components.

```javascript
const time = now();
console.log(time); // { days: 8, clicks: 20, ticks: 95, blicks: 99, render: [Function] }

// Convert an arbitrary instant (12:00:00 UTC → exactly midday → click 50):
const noon = now(new Date('2026-01-08T12:00:00Z'));
console.log(noon.render()); // "50.00"
```

**Parameters:**

- `date` *(optional `Date`)* — the instant to convert; defaults to `new Date()`. Throws a `TypeError` if it is not a valid `Date`.

**Returns:** a [`MetatimeInterface`](#metatimeinterface).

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

### `MovementHandle`

An opaque handle returned by `clock()`. Pass it to `stop()` to cancel; do not use it as a timer id. It exposes a single method:

- `cancel()` — cancels the pending tick and stops rescheduling.

## Contributing & development

- `npm run dev` — Vite dev server (port 9000) serving the `demo/`.
- `npm run build` — tsup build into `lib/` (CJS, ESM, IIFE, and `.d.ts`).
- `npm test` — vitest suite pinning the conversion and formatting logic.
- `npm run lint` / `npm run format` — ESLint 9 (flat config) and Prettier.

See [docs/ROADMAP.md](docs/ROADMAP.md) for the project history and roadmap, and [CHANGELOG.md](CHANGELOG.md) for release notes.

## License

MIT © 2022 Philipp S. Nueesch. See [LICENSE](LICENSE).
