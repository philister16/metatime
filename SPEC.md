# The Metatime Specification

**Version:** 1.1
**Status:** Stable
**Anchor:** UTC-0 midnight (timezone-free)

Metatime is a decimal timekeeping system for a globalized, timezone-free world. It replaces the sexagesimal division of the day (hours, minutes, seconds) with a base-10 scheme, while keeping the Gregorian day as its largest unit so the two systems interconvert exactly.

This document is the **normative** specification. Any implementation that claims to implement "Metatime 1.1" MUST conform to the sections marked *(normative)*. Sections marked *(non-normative)* are background, rationale, and recommendations.

The keywords MUST, MUST NOT, SHOULD, and MAY are used in the sense of [RFC 2119](https://www.rfc-editor.org/rfc/rfc2119).

---

## 1. Scope and rationale *(non-normative)*

### 1.1 Metatime is a clock, not a calendar

Metatime decimalizes the **time within a day**. It does **not** define a new calendar: the day remains the Gregorian day, and the date remains the Gregorian date (see §5). Keeping the Gregorian day as the largest unit is deliberate — it is what lets Metatime and UTC interconvert cleanly (§7).

This mirrors historical [decimal time systems](https://en.wikipedia.org/wiki/Decimal_time) (the French Republican clock, earlier Chinese systems), which likewise decimalized the day while leaving the calendar in place.

### 1.2 Why a new time system

In a world of distributed teams and shared virtual spaces ("the metaverse"), people increasingly meet online across geographic boundaries. Coordinating time across timezones is error-prone: scheduling a call requires knowing the meeting's timezone, your own timezone, and how to add the offset — and the result can land on a different calendar day depending on where you are.

Consider Bob in Manhattan (UTC−5) scheduling a call for "2pm." Alice in Singapore (UTC+8) must add 13 hours to know it is 1am *the next day* for her. Three data points and an arithmetic step, just to answer "when."

One fix is "UTC everywhere," but that clashes with local habits (we associate 6–9am with morning). Metatime instead offers a single, universal, decimal reading of the day that is the same everywhere on Earth: **50 clicks is 50 clicks in Manhattan, Singapore, and the metaverse alike.** Only the mapping to a local wall clock differs, and that mapping is fixed, not per-event.

### 1.3 Living with a single day boundary

Because Metatime anchors every day to UTC-0 midnight (§4), the Metatime day rolls over at the same instant worldwide — an instant that falls in the *middle* of many people's local day. This is a feature (time is absolute), but it means a bare intraday reading can be ambiguous about *which* calendar day it belongs to for a given observer. §5 defines how dates resolve that.

An organization MAY define **time cycles** over Metatime for local convention (§8) without breaking the universality of the underlying time.

---

## 2. Units *(normative)*

Metatime divides one day into three nested decimal units:

- 1 **day** = 100 **clicks**
- 1 **click** = 100 **ticks**
- 1 **tick** = 100 **blicks**

Therefore 1 day = 10,000 ticks = 1,000,000 blicks.

| in →<br>of ↓ | day      | clicks | ticks  | blicks    |
| ------------ | -------- | ------ | ------ | --------- |
| day          | 1        | 100    | 10,000 | 1,000,000 |
| click        | 0.01     | 1      | 100    | 10,000    |
| tick         | 0.0001   | 0.01   | 1      | 100       |
| blick        | 0.000001 | 0.0001 | 0.01   | 1         |

### 2.1 Exact durations *(normative)*

Because a day is exactly 86,400,000 milliseconds (identical to a UTC day), each unit has an exact duration in milliseconds:

- 1 click = **864,000 ms** (14 min 24 s)
- 1 tick = **8,640 ms** (8.64 s)
- 1 blick = **86.4 ms**

A conforming implementation MUST treat these durations as exact. In particular, 1 blick = 864 ⁄ 10 ms; implementations SHOULD compute in integer arithmetic (e.g. `blicks = ms × 10 ÷ 864`) rather than dividing by the non-representable float `86.4` (§6).

### 2.2 Field ranges *(normative)*

Within a day, the fields have these ranges:

| Field  | Range   |
| ------ | ------- |
| clicks | 0 – 99  |
| ticks  | 0 – 99  |
| blicks | 0 – 99  |

No field may equal 100: a value that would reach 100 carries into the next-larger unit. (See §6 for why truncation guarantees this.)

---

## 3. Numerals and notation *(normative)*

Metatime is written **largest unit to smallest**: `days.clicks.ticks.blicks`.

- The unit separator MUST be a full stop `.` — deliberately distinct from UTC's colon `:`, so `20.95` (Metatime) is never confused with `20:95` (which is not even a valid clock time).
- Fields MAY be zero-padded to a fixed width. Common forms:
  - `cc.tt` → clicks and ticks, e.g. `20.95`
  - `dd.cc.tt` → with day-of-month, e.g. `08.20.95`
  - `dd.cc.tt.bb` → with blicks (e.g. a stopwatch), e.g. `08.20.95.80`

### 3.1 Unit descriptors *(normative)*

Instead of the full-stop separator, each field MAY be tagged with a lower-case unit descriptor:

| Unit   | Descriptor |
| ------ | ---------- |
| day    | `dx`       |
| clicks | `cx`       |
| ticks  | `tx`       |
| blicks | `bx`       |

Descriptors MUST be lower-case. Example: `8dx 20cx 95tx`.

### 3.2 Concatenated form *(normative)*

When clicks and ticks are shown together, the separator MAY be omitted, giving the total number of ticks elapsed in the day: `20.95` → `2095` (2095 ticks). The full-stop form is the preferred, canonical notation; the concatenated form is a convenience.

---

## 4. Anchoring *(normative)*

Metatime has **no timezones**. Every day is anchored to **UTC-0 midnight**:

> `00:00:00 UTC` = `00.00` Metatime

The intraday time is a pure function of the milliseconds elapsed since the most recent UTC-0 midnight. Two observers anywhere on Earth reading Metatime at the same instant MUST get the same clicks/ticks/blicks.

---

## 5. Date model *(normative)*

A **Metatime timestamp** locates an instant. It has two parts:

1. **Date** — the **UTC Gregorian calendar date**, in ISO 8601 form `YYYY-MM-DD`. Metatime does not redefine the calendar; the date is simply the UTC date at the instant in question.
2. **Time of day** — the Metatime intraday reading (`clicks.ticks.blicks`, §3), computed per §4 and §6.

A complete, unambiguous timestamp is the two parts together, e.g.:

> `2026-07-08 20.95` — 20 clicks 95 ticks into 8 July 2026 (UTC)

An ISO date sorts lexically and is unambiguous across months and years; the Metatime portion handles the sub-day resolution. Implementations that need a durable, sortable, or storable timestamp MUST pair the intraday reading with the UTC ISO date.

### 5.1 The day-of-month convenience field

For short intraday notation it is often useful to prefix the **UTC day-of-month** (1–31), e.g. `08.20.95`. This field exists because Metatime's single UTC-0 day boundary (§4) falls mid-day for many observers, so a bare `20.95` can be ambiguous about which local calendar day it belongs to; the day-of-month gives a lightweight hint.

This field is a **display convenience only**. It is NOT a durable timestamp: it is ambiguous beyond the current month, it resets on the 1st, and it MUST NOT be relied upon for ordering, storage, or duration arithmetic. For any of those, use the full ISO-date form of §5.

When rendered *for a specific observer*, this short day-of-month form MAY carry the day-shift annotation of §9 (which resolves exactly the "which local calendar day" ambiguity noted above). The full ISO form of §5 MUST NOT be localized or annotated.

---

## 6. Rounding *(normative)*

Metatime readings are produced by **truncation** (rounding toward zero) to whole blicks. Given `ms`, the milliseconds elapsed since UTC-0 midnight (`0 ≤ ms < 86,400,000`):

```
totalBlicks = floor(ms × 10 ÷ 864)
blicks      = totalBlicks mod 100
ticks       = floor(totalBlicks ÷ 100) mod 100
clicks      = floor(totalBlicks ÷ 10000)
```

Truncation MUST be applied uniformly to every field — implementations MUST NOT mix rounding modes (e.g. ceil blicks but floor ticks), which can produce an out-of-range `blicks === 100` at boundaries. Working in integers (`× 10 ÷ 864`) keeps the computation exact and avoids float error from dividing by `86.4`.

---

## 7. Conversion between UTC and Metatime *(normative reference)*

Because 1 day = 86,400,000 ms in both systems, conversion is exact. The tables below are reference values; the definition is §6.

### 7.1 One unit in the other system

|       | Clicks    | Ticks     | Blicks      | Milliseconds |
| ----- | --------- | --------- | ----------- | ------------ |
| day   | 100       | 10,000    | 1,000,000   | 86,400,000   |
| hour  | ~4.167    | ~416.667  | ~41,666.667 | 3,600,000    |
| min   | ~0.06944  | ~6.944    | ~694.444    | 60,000       |
| sec   | ~0.001157 | ~0.1157   | ~11.574074  | 1,000        |

|       | days     | hours    | minutes | seconds | milliseconds |
| ----- | -------- | -------- | ------- | ------- | ------------ |
| Click | 0.01     | 0.24     | 14.4    | 864     | 864,000      |
| Tick  | 0.0001   | 0.0024   | 0.144   | 8.64    | 8,640        |
| Blick | 0.000001 | 0.000024 | 0.00144 | 0.0864  | 86.4         |

Handy approximations *(non-normative)*:

- 1 click ≈ 14 min 24 s
- 1 tick ≈ 8.64 s
- 10 clicks ≈ 2.4 hours
- 25 clicks = exactly 6 hours (100 clicks = 24 hours)

### 7.2 UTC → Metatime, every click of the day

| UTC      | Clicks | Ticks |
| -------- | ------ | ----- |
| 00:00:00 | 0      | 0     |
| 00:14:24 | 1      | 100   |
| 00:28:48 | 2      | 200   |
| 00:43:12 | 3      | 300   |
| 00:57:36 | 4      | 400   |
| 01:12:00 | 5      | 500   |
| 01:26:24 | 6      | 600   |
| 01:40:48 | 7      | 700   |
| 01:55:12 | 8      | 800   |
| 02:09:36 | 9      | 900   |
| 02:24:00 | 10     | 1000  |
| 02:38:24 | 11     | 1100  |
| 02:52:48 | 12     | 1200  |
| 03:07:12 | 13     | 1300  |
| 03:21:36 | 14     | 1400  |
| 03:36:00 | 15     | 1500  |
| 03:50:24 | 16     | 1600  |
| 04:04:48 | 17     | 1700  |
| 04:19:12 | 18     | 1800  |
| 04:33:36 | 19     | 1900  |
| 04:48:00 | 20     | 2000  |
| 05:02:24 | 21     | 2100  |
| 05:16:48 | 22     | 2200  |
| 05:31:12 | 23     | 2300  |
| 05:45:36 | 24     | 2400  |
| 06:00:00 | 25     | 2500  |
| 06:14:24 | 26     | 2600  |
| 06:28:48 | 27     | 2700  |
| 06:43:12 | 28     | 2800  |
| 06:57:36 | 29     | 2900  |
| 07:12:00 | 30     | 3000  |
| 07:26:24 | 31     | 3100  |
| 07:40:48 | 32     | 3200  |
| 07:55:12 | 33     | 3300  |
| 08:09:36 | 34     | 3400  |
| 08:24:00 | 35     | 3500  |
| 08:38:24 | 36     | 3600  |
| 08:52:48 | 37     | 3700  |
| 09:07:12 | 38     | 3800  |
| 09:21:36 | 39     | 3900  |
| 09:36:00 | 40     | 4000  |
| 09:50:24 | 41     | 4100  |
| 10:04:48 | 42     | 4200  |
| 10:19:12 | 43     | 4300  |
| 10:33:36 | 44     | 4400  |
| 10:48:00 | 45     | 4500  |
| 11:02:24 | 46     | 4600  |
| 11:16:48 | 47     | 4700  |
| 11:31:12 | 48     | 4800  |
| 11:45:36 | 49     | 4900  |
| 12:00:00 | 50     | 5000  |
| 12:14:24 | 51     | 5100  |
| 12:28:48 | 52     | 5200  |
| 12:43:12 | 53     | 5300  |
| 12:57:36 | 54     | 5400  |
| 13:12:00 | 55     | 5500  |
| 13:26:24 | 56     | 5600  |
| 13:40:48 | 57     | 5700  |
| 13:55:12 | 58     | 5800  |
| 14:09:36 | 59     | 5900  |
| 14:24:00 | 60     | 6000  |
| 14:38:24 | 61     | 6100  |
| 14:52:48 | 62     | 6200  |
| 15:07:12 | 63     | 6300  |
| 15:21:36 | 64     | 6400  |
| 15:36:00 | 65     | 6500  |
| 15:50:24 | 66     | 6600  |
| 16:04:48 | 67     | 6700  |
| 16:19:12 | 68     | 6800  |
| 16:33:36 | 69     | 6900  |
| 16:48:00 | 70     | 7000  |
| 17:02:24 | 71     | 7100  |
| 17:16:48 | 72     | 7200  |
| 17:31:12 | 73     | 7300  |
| 17:45:36 | 74     | 7400  |
| 18:00:00 | 75     | 7500  |
| 18:14:24 | 76     | 7600  |
| 18:28:48 | 77     | 7700  |
| 18:43:12 | 78     | 7800  |
| 18:57:36 | 79     | 7900  |
| 19:12:00 | 80     | 8000  |
| 19:26:24 | 81     | 8100  |
| 19:40:48 | 82     | 8200  |
| 19:55:12 | 83     | 8300  |
| 20:09:36 | 84     | 8400  |
| 20:24:00 | 85     | 8500  |
| 20:38:24 | 86     | 8600  |
| 20:52:48 | 87     | 8700  |
| 21:07:12 | 88     | 8800  |
| 21:21:36 | 89     | 8900  |
| 21:36:00 | 90     | 9000  |
| 21:50:24 | 91     | 9100  |
| 22:04:48 | 92     | 9200  |
| 22:19:12 | 93     | 9300  |
| 22:33:36 | 94     | 9400  |
| 22:48:00 | 95     | 9500  |
| 23:02:24 | 96     | 9600  |
| 23:16:48 | 97     | 9700  |
| 23:31:12 | 98     | 9800  |
| 23:45:36 | 99     | 9900  |

---

## 8. Time cycles *(non-normative)*

Because Metatime is universal and timezone-free, an organization or individual MAY define **time cycles** as a local convention layered on top of it. A cycle is just a named click range. For example:

- A team's meeting window: clicks 45–65.
- A person's sleep / do-not-disturb cycle: clicks 5–30.

Time itself stays absolute (50 clicks is 50 clicks everywhere); only the cycles differ. Someone in the US might sleep around 20 clicks while someone in Asia is already at work; around 60 clicks the roles reverse. Cycles are a recommendation only and are not part of the normative specification.

---

## 9. Presentation to an observer *(normative)*

Metatime's intraday reading (clicks, ticks, blicks) is universal: two observers anywhere read the same value at the same instant (§4). An observer's local Gregorian calendar **date**, however, can differ from the metatime (UTC) day by one day, because the single day boundary — UTC-0 midnight — falls in the middle of most people's local day (§1.3, §5.1). This section defines how an implementation presents metatime to a human observer, on one anchor rule — **unmarked readings are universal** — and two constructs: the **day-shift annotation** and the **flipclick**. Canonical and durable forms (§3, §5) are unchanged by this section.

### 9.1 Terminology

- **Metatime day** — the UTC Gregorian calendar date of an instant; the date part of the canonical timestamp (§5). Identical for all observers.
- **Observer** — a human (or the device rendering for them) situated in a locality.
- **Locality** — a place with a UTC offset (a timezone in the conventional sense; metatime itself remains timezone-free — the locality matters only at render time).
- **Day shift (Δ)** — for an observer at an instant: Δ = (observer's local Gregorian date) − (metatime day), in calendar days. Δ is always **−1, 0, or +1** (UTC offsets span −12…+14, i.e. less than ±24 h).
- **Day-shift annotation** — the rendered form of a non-zero Δ: `(+1)` or `(-1)`, appended to the day field (§9.3).
- **Localized rendering** — a display produced *for a specific observer*, carrying the annotation when Δ ≠ 0. Contrast **canonical form**, which is observer-independent and never annotated.
- **Flipclick** — the reading, truncated per §6, of the instant of a locality's local midnight (§9.4). Written directionally: `>62.50` or `<16.66`.

### 9.2 Design principles

1. **Unmarked = universal.** A day field without an annotation is always the metatime (UTC) day. All intraday fields (clicks, ticks, blicks) are universal in every context and MUST NOT be localized.
2. **The base number never changes.** A localized rendering displays the *metatime* day, never the observer's local day-of-month. Localization only appends.
3. **Localization is a rendering concern.** The annotation exists only at display time, computed by the rendering device from its own locality. It MUST NOT appear in stored, transmitted, or canonical timestamps.
4. **The full ISO form is always canonical UTC.** The durable timestamp of §5 (`YYYY-MM-DD cc.tt[.bb]`) MUST NOT be localized or annotated. Only the short day-of-month display form (§5.1) participates in localization.
5. **Humans read readings; machines compare instants.** Display-facing constructs (annotation, flipclick) are defined in metatime readings; the computations behind them are defined on exact instants (§9.4.4).

### 9.3 The day-shift annotation

A rendering MAY be localized for an observer. A localized rendering that includes a day field:

- MUST append the annotation `(+1)` or `(-1)` to the day field when Δ ≠ 0;
- MUST omit the annotation when Δ = 0;
- MUST display the metatime day as the day number (never the local day-of-month).

A rendering that is not localized (canonical) MUST NOT carry an annotation. Consequently an unannotated string is either canonical or localized-with-Δ=0 — indistinguishable because they are identical.

The annotation denotes a shift of **one calendar day**, not integer addition on the day-of-month field. Evaluating *day + Δ* as arithmetic yields the observer's local day-of-month whenever both dates fall in the same month — every day except at month boundaries, where calendar-day semantics govern: `31(+1).97.91` in a 31-day month → the local date is the **1st of the following month** (there is no 32nd); `01(-1).08.33` → the **last day of the preceding month**.

**Notation.** Standard style — the annotation follows the day field, before the separator:

```
09.65.00        canonical, or localized where Δ = 0
09(+1).65.00    the metatime 9th; the observer's local calendar says the 10th
09(-1).08.33    the metatime 9th; the observer's local calendar says the 8th
```

Units style — annotation follows the day descriptor: `9dx(+1) 65cx 00tx`. Bulky style — annotation in place, its brackets incidentally acting as a separator: `09(+1)6500`.

```abnf
annotated-day   = day [annotation]
day             = 1*2DIGIT
annotation      = "(" sign "1" ")"
sign            = "+" / "-"

localized-short = annotated-day "." clicks "." ticks ["." blicks]
```

The delta digit is fixed at `1` because Δ ∈ {−1, 0, +1} and Δ = 0 is expressed by omission.

### 9.4 The flipclick

#### 9.4.1 Definition

The **flipclick** of a locality is the reading, truncated per §6, of the instant of that locality's local midnight:

```
flip_ms   = ((24 − offsetHours) mod 24) × 3,600,000
flipclick = the §6 truncated reading of flip_ms
```

Like any reading it is quotable at any field precision: Berlin in summer (UTC+2) has flipclick 91 at click precision, 91.66 at tick precision, 91.66.66 at blick precision.

#### 9.4.2 Directional notation

A bare flipclick value is ambiguous: Kiritimati (UTC+14) and Honolulu (UTC−10) both read 41.66, as do UTC+12 and UTC−12 at 50.00. The flipclick is therefore written **directionally**:

```
>62.50    Tokyo: readings from the flipclick to end of day carry (+1)
<16.66    New York (summer): readings before the flipclick carry (-1)
```

The angle glyph is a mnemonic, not a strict inequality operator; its semantics are defined on instants:

- `>F` — Δ = +1 on the interval **[flip instant, end of metatime day)**. Localities east of UTC.
- `<F` — Δ = −1 on the interval **[start of metatime day, flip instant)**. Localities west of UTC.

The delta MAY be appended redundantly — `>62.50 (+1)` — and this long form is RECOMMENDED where the audience cannot be assumed to know the convention (announcements, signage); the compact form is canonical for tables and clock displays. UTC±0 localities never annotate and have no directional flipclick.

```abnf
flipclick-notation = dir clicks "." ticks ["." blicks] [SP "(" sign "1" ")"]
dir                = ">" / "<"
```

#### 9.4.3 The reading rule

The annotation toggles exactly at the observer's flipclick:

- A locality **east** of UTC (positive offset) carries `(+1)` from its flipclick until the end of the metatime day, and no annotation before it.
- A locality **west** of UTC (negative offset) carries `(-1)` from the start of the metatime day until its flipclick, and no annotation after it.
- A locality at UTC±0 is never annotated (its flipclick is 00.00.00, the rollover itself).

Reference flipclicks (tick precision, truncated):

| Locality | Offset | Flipclick | Exact? |
| --- | --- | --- | --- |
| UTC | 0 | — | yes |
| London (summer) | +1 | >95.83 | no |
| Berlin (summer) | +2 | >91.66 | no |
| Kolkata | +5:30 | >77.08 | no |
| Shanghai | +8 | >66.66 | no |
| Tokyo | +9 | >62.50 | yes |
| Auckland (winter) | +12 | >50.00 | yes |
| Kiritimati | +14 | >41.66 | no |
| New York (summer) | −4 | <16.66 | no |
| New York (winter) | −5 | <20.83 | no |
| Los Angeles (summer) | −7 | <29.16 | no |
| Honolulu | −10 | <41.66 | no |
| Baker Island | −12 | <50.00 | yes |

The direction glyph resolves the value collisions: Auckland `>50.00` vs Baker Island `<50.00`, Kiritimati `>41.66` vs Honolulu `<41.66`.

#### 9.4.4 Computation requirement

Because the flip instant is generally not blick-aligned (§9.5), implementations MUST determine Δ by comparing **instants**, not truncated readings:

- either compare the observer's local Gregorian date with the UTC Gregorian date of the same instant, or
- equivalently, compare milliseconds-since-UTC-midnight against `flip_ms`.

Implementations MUST NOT decide the annotation by comparing a truncated reading against a truncated flipclick: the flip can occur mid-blick, so the reading equal to the flipclick spans instants on both sides of it (for Berlin in summer, blick 91.66.66 spans 79,199,942.4–79,200,028.8 ms while the flip is at exactly 79,200,000 ms). The flipclick is for humans; the millisecond comparison is for machines.

### 9.5 Precision: the thirds limitation

One hour is 10,000 ⁄ 24 = 416.6̅ ticks — a repeating decimal, because 24 carries a factor of 3 that base 10 cannot express. Consequently a locality's local midnight is representable exactly in metatime **iff its UTC offset is a whole multiple of 3 hours** (…, −6, −3, 0, +3, +6, +9, +12, …). All other localities — including UTC+1, UTC−5, and every half-hour zone — have flip instants that are not blick-aligned; their flipclicks are truncated readings of an instant that falls mid-blick. This is harmless at human precision (a tick-precision flipclick is accurate to within 8.64 s) but it is why §9.4.4 forbids reading-vs-reading comparison in implementations.

---

## 10. Conformance *(normative)*

An implementation conforms to **Metatime 1.1** if it:

1. Uses the unit hierarchy and exact durations of §2.
2. Anchors intraday time to UTC-0 midnight (§4).
3. Produces readings by uniform truncation per §6, keeping every field in 0–99.
4. Where it emits or parses notation, follows §3 (full-stop separator, largest-to-smallest order, optional descriptors).
5. Where it emits durable timestamps, uses the date model of §5 (UTC ISO date + intraday reading), and does not treat the day-of-month convenience field as a durable date.
6. Where it renders localized displays, follows §9: the displayed day is the metatime day; the `(+1)`/`(-1)` annotation is present exactly when the observer's local Gregorian date differs from the metatime day, computed by instant comparison (§9.4.4); and the full ISO form is never localized.

An implementation MAY conform to clauses 1–5 alone (it renders no localized displays); conformance to clause 6 (§9) is required only of implementations that do.

---

*Metatime is released under the MIT License; see [LICENSE](LICENSE). The reference JavaScript implementation and its API are documented in [readme.md](readme.md).*
