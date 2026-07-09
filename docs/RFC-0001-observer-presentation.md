# Metatime RFC-0001 — Observer Presentation: the Day-Shift Annotation and the Flipclick

| | |
| --- | --- |
| **Status** | Accepted — merged into [SPEC.md](../SPEC.md) v1.1 (§9 *Presentation to an observer*, amended §5.1, conformance clause 6) |
| **Targets** | [The Metatime Specification](../SPEC.md), version 1.0 |
| **Proposes** | A new normative top-level section, *Presentation to an observer*, plus one new conformance clause (final section numbering is editorial, at merge time) |
| **Author** | Philipp |
| **Date** | 2026-07-09 |

The keywords MUST, MUST NOT, SHOULD, and MAY are used in the sense of [RFC 2119](https://www.rfc-editor.org/rfc/rfc2119).

---

## Abstract

Metatime's intraday reading (clicks, ticks, blicks) is universal: two observers anywhere on Earth read the same value at the same instant. An observer's local Gregorian calendar date, however, can differ from the metatime (UTC) day by one day, because metatime's single day boundary — UTC-0 midnight — falls in the middle of most people's local day. SPEC.md 1.0 acknowledges this ambiguity (§1.3, §5.1) but gives renderers no vocabulary for it.

This RFC supplies that vocabulary. It specifies how a conforming implementation presents metatime to a human observer, built on one anchor rule — **unmarked readings are universal** — and two constructs:

1. The **day-shift annotation** `(+1)` / `(-1)`: a renderer-side marker, appended to the day field, telling the observer how their local calendar date relates to the displayed metatime day.
2. The **flipclick**: the metatime reading at which a locality's local calendar date advances, written directionally (`>62.50`, `<16.66`) — one number and one glyph are all an observer needs to know about where they are in order to read metatime dates correctly.

Canonical timestamps (§5 of SPEC.md) are unchanged by this proposal. Machine-facing forms remain second priority by design; this RFC is human-readable-first.

---

## 1. Motivation *(non-normative)*

Consider a meeting scheduled for `09.65.00` — metatime day 9, 65 clicks (15:36 UTC). Every invitee, everywhere, receives that identical string; that is metatime working as intended. But 65 clicks is 00:36 *on the 10th* by Tokyo's wall calendar. An invitee in Tokyo who glances at their local calendar sees the 10th, while the invite says the 9th — and metatime 1.0 gives their clock no way to explain the discrepancy.

The naive fix — rendering the observer's local date instead — is worse: Tokyo's display would say `10.65.00` against an invite saying `09.65.00`, reintroducing exactly the cross-referencing confusion that metatime exists to eliminate, and silently breaking the guarantee that a metatime string means the same thing to everyone.

This RFC takes the opposite approach. The displayed day number **never changes** — it is always the metatime day, identical to the canonical string. Localization is purely additive: the observer's device MAY append an annotation, `09(+1).65.00`, read as "the metatime 9th; *your* calendar says one day later." The base number stays universal; the annotation is personal; stripping the annotation always recovers the canonical string.

Two properties of this notation are deliberate:

- **The lazy arithmetic reading is the correct one.** A human who reads `09(+1)` as "nine plus one" computes 10 — which *is* their local day-of-month. The notation self-evaluates to the right answer.
- **One reading rule suffices for all of metatime.** *Plain numbers are the same for everyone; a bracketed `(+1)` or `(-1)` means "adjust the day by this to get your calendar."*

The annotation toggles at a fixed, learnable point in the day: the observer's **flipclick**. A Tokyo resident who knows "my flipclick is 62.50" knows everything location-specific there is to know: before 62.50 clicks their calendar agrees with the metatime day; from 62.50 on, it runs one ahead. For the meeting at 65 clicks, that is precisely the knowledge needed to show up at the right time. And because the flipclick is written *directionally* — `>62.50` for Tokyo, `<16.66` for New York in summer (§5.2) — it is a complete, standalone fact: a flight attendant can announce the metatime and the arrival locality's flipclick, and every passenger knows both when their calendar day changes and in which direction.

---

## 2. Terminology *(normative)*

- **Metatime day** — the UTC Gregorian calendar date of an instant; the date part of the canonical timestamp (SPEC.md §5). Identical for all observers.
- **Observer** — a human (or the device rendering for them) situated in a locality.
- **Locality** — a place with a UTC offset (a timezone in the conventional sense; metatime itself remains timezone-free — the locality matters only at render time).
- **Day shift (Δ)** — for an observer at an instant: Δ = (observer's local Gregorian date) − (metatime day), measured in calendar days. Δ is always **−1, 0, or +1** (UTC offsets span −12 to +14, i.e. less than ±24 h).
- **Day-shift annotation** — the rendered form of a non-zero Δ: `(+1)` or `(-1)`, appended to the day field (§4).
- **Localized rendering** — a display of a metatime reading produced *for a specific observer*, which carries the annotation when Δ ≠ 0. Contrast **canonical form**, which is observer-independent and never annotated.
- **Flipclick** — the metatime reading, truncated per SPEC.md §6, of the instant of a locality's local midnight (§5). Written directionally: `>62.50` (east, `(+1)` applies from the flipclick on) or `<16.66` (west, `(-1)` applies before it) (§5.2).

---

## 3. Design principles *(normative)*

1. **Unmarked = universal.** A day field without an annotation is always the metatime (UTC) day. All intraday fields (clicks, ticks, blicks) are universal in every context and MUST NOT be localized.
2. **The base number never changes.** A localized rendering displays the *metatime* day, never the observer's local day-of-month. Localization only appends.
3. **Localization is a rendering concern.** The annotation exists only at display time, computed by the rendering device from its own locality. It MUST NOT appear in stored, transmitted, or canonical timestamps.
4. **The full ISO form is always canonical UTC.** The durable timestamp of SPEC.md §5 (`YYYY-MM-DD cc.tt[.bb]`) MUST NOT be localized or annotated. Only the short day-of-month display form (SPEC.md §5.1) participates in localization.
5. **Humans read readings; machines compare instants.** Display-facing constructs (annotation, flipclick) are defined in metatime readings; the computations behind them are defined on exact instants (§5.4).

---

## 4. The day-shift annotation *(normative)*

### 4.1 Rules

A rendering MAY be localized for an observer. A localized rendering that includes a day field:

- MUST append the annotation `(+1)` or `(-1)` to the day field when Δ ≠ 0;
- MUST omit the annotation when Δ = 0;
- MUST display the metatime day as the day number (never the local day-of-month).

A rendering that is not localized (canonical) MUST NOT carry an annotation. Consequently an unannotated string is either canonical or localized-with-Δ=0 — and those are indistinguishable because they are identical.

### 4.2 Meaning

The annotation denotes a shift of **one calendar day**, not integer addition on the day-of-month field. Evaluating *day + Δ* as arithmetic yields the observer's local day-of-month whenever both dates fall within the same month — which is every day except at month boundaries. Across a month boundary the calendar-day semantics govern:

- `31(+1).97.91` in a 31-day month → the observer's local date is the **1st of the following month** (there is no 32nd);
- `01(-1).08.33` → the observer's local date is the **last day of the preceding month** (30th, 31st, 28th, or 29th as the calendar dictates).

### 4.3 Notation and styles

Standard style — annotation follows the day field, before the separator:

```
09.65.00        canonical, or localized where Δ = 0
09(+1).65.00    the metatime 9th; the observer's local calendar says the 10th
09(-1).08.33    the metatime 9th; the observer's local calendar says the 8th
```

Units style — annotation follows the day descriptor: `9dx(+1) 65cx 00tx`.

Bulky style — annotation in place, where its brackets incidentally act as a separator: `09(+1)6500`.

### 4.4 Grammar

```abnf
annotated-day   = day [annotation]
day             = 1*2DIGIT
annotation      = "(" sign "1" ")"
sign            = "+" / "-"

localized-short = annotated-day "." clicks "." ticks ["." blicks]
clicks          = 2DIGIT
ticks           = 2DIGIT
blicks          = 2DIGIT
```

The delta digit is fixed at `1` because Δ ∈ {−1, 0, +1} (§2) and Δ = 0 is expressed by omission.

---

## 5. The flipclick *(normative)*

### 5.1 Definition

The **flipclick** of a locality is the metatime reading, truncated per SPEC.md §6, of the instant of that locality's local midnight:

```
flip_ms   = ((24 − offsetHours) mod 24) × 3,600,000
flipclick = the SPEC.md §6 truncated reading of flip_ms
```

Like any metatime reading, the flipclick is quotable at any field precision: Berlin in summer (UTC+2) has flipclick 91 at click precision, 91.66 at tick precision, 91.66.66 at blick precision. It does not need a different name at different widths, just as `20.95` does not.

### 5.2 Directional notation

Communicated standalone, a bare flipclick value is ambiguous: Kiritimati (UTC+14) and Honolulu (UTC−10) share flipclick 41.66, as do UTC+12 and UTC−12 at 50.00. A traveler told only "the local flipclick is 41.66" cannot know whether to add or subtract a day. The flipclick is therefore written **directionally**:

```
>62.50    Tokyo: readings from the flipclick to end of day carry (+1)
<16.66    New York (summer): readings before the flipclick carry (-1)
```

The angle glyph is a mnemonic, not a strict inequality operator; its semantics are defined on instants:

- `>F` — Δ = +1 on the interval **[flip instant, end of metatime day)**. Localities east of UTC.
- `<F` — Δ = −1 on the interval **[start of metatime day, flip instant)**. Localities west of UTC.

(For `<F` the strict reading happens to be mathematically exact; for `>F` the interval is closed at the flip — "at or after." This definition, not the glyph, is normative. At reading granularity the distinction is moot for most localities anyway, since the flip instant is generally mid-blick (§6); machines use §5.4.)

Because annotation after a flipclick is always `(+1)` and before is always `(-1)` (§5.3), the direction glyph alone fully determines both *when* the annotation applies and *what* it is. The delta MAY be appended redundantly — `>62.50 (+1)` — and this long form is RECOMMENDED where the audience cannot be assumed to know the convention (announcements, signage); the compact form is canonical for tables and clock displays. UTC±0 localities never annotate and have no directional flipclick.

```abnf
flipclick-notation = dir clicks "." ticks ["." blicks] [SP "(" sign "1" ")"]
dir                = ">" / "<"
```

### 5.3 The reading rule

The annotation toggles exactly at the observer's flipclick:

- A locality **east** of UTC (positive offset) carries `(+1)` from its flipclick until the end of the metatime day, and no annotation before it.
- A locality **west** of UTC (negative offset) carries `(-1)` from the start of the metatime day until its flipclick, and no annotation after it.
- A locality at UTC±0 is never annotated (its flipclick is 00.00.00, the metatime rollover itself).

The directional flipclick is therefore the entirety of an observer's location knowledge in metatime: one number and one glyph.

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

Note how the direction glyph resolves the value collisions: Auckland `>50.00` vs Baker Island `<50.00`, Kiritimati `>41.66` vs Honolulu `<41.66`.

### 5.4 Computation requirement

Because the flip instant is generally not blick-aligned (§6), implementations MUST determine Δ by comparing **instants**, not truncated readings:

- either compare the observer's local Gregorian date with the UTC Gregorian date of the same instant, or
- equivalently, compare milliseconds-since-UTC-midnight against `flip_ms`.

Implementations MUST NOT decide the annotation by comparing a truncated reading against a truncated flipclick: the flip can occur mid-blick, so the reading equal to the flipclick spans instants on both sides of the flip (for Berlin in summer, blick 91.66.66 spans 79,199,942.4–79,200,028.8 ms while the flip is at exactly 79,200,000 ms). The flipclick is for humans; the millisecond comparison is for machines.

---

## 6. Precision: the thirds limitation *(normative note)*

One hour is 10,000⁄24 = 416.6̅ ticks — a repeating decimal, because 24 carries a factor of 3 that base 10 cannot express. Consequently a locality's local midnight is representable exactly in metatime **iff its UTC offset is a whole multiple of 3 hours** (…, −12, −9, −6, −3, 0, +3, +6, +9, +12, …). All other localities — including UTC+1, UTC+2, UTC−5, and every half-hour zone — have flip instants that are not click-, tick-, or even blick-aligned; their flipclicks are truncated readings of an instant that falls mid-blick.

This is one of the few places the sexagesimal legacy leaks into the decimal system. It is harmless at human precision (a tick-precision flipclick is accurate to within 8.64 s, against a concept whose practical use is "which day is it") but it is why §5.4 forbids reading-vs-reading comparison in implementations.

---

## 7. Worked examples *(non-normative)*

All values below are machine-verified against the reference implementation's conversion rules.

### 7.1 A meeting invite

Canonical invite: **`2026-07-09 65.00`**, short form `09.65.00` (metatime day 9, 65 clicks = 15:36 UTC). Each device localizes:

| Observer | Flipclick | 65.00 vs flipclick | Renders | Local wall clock |
| --- | --- | --- | --- | --- |
| Tokyo (+9) | >62.50 | past it → +1 | `09(+1).65.00` | 00:36, July 10 |
| Auckland (+12) | >50.00 | past it → +1 | `09(+1).65.00` | 03:36, July 10 |
| Berlin (+2, summer) | >91.66 | before it → no mark | `09.65.00` | 17:36, July 9 |
| New York (−4, summer) | <16.66 | past it → no mark | `09.65.00` | 11:36, July 9 |
| Honolulu (−10) | <41.66 | past it → no mark | `09.65.00` | 05:36, July 9 |

Nobody performed offset arithmetic. Tokyo's device applied one known number — and a Tokyo human seeing `09(+1)` reads "nine plus one: the 10th, my calendar" and shows up half a click after their midnight.

### 7.2 Near the flip

`09.97.91` (23:30 UTC on metatime day 9):

- London (summer, flipclick >95.83): 97.91 is past it → `09(+1).97.91` — local 00:30 on the 10th.
- New York (summer): unannotated — local 19:30 on the 9th.

### 7.3 West of UTC, early in the metatime day

`09.08.33` (02:00 UTC on metatime day 9), New York (summer, flipclick <16.66): 08.33 is before it → `09(-1).08.33` — local 22:00 on the **8th**. "Nine minus one: still the 8th for me."

### 7.4 Month boundary

Canonical `2026-07-31 97.91`, rendered in Tokyo: `31(+1).97.91`. The observer's local date is **2026-08-01** (08:30 local) — the annotation shifts the calendar day; it does not manufacture a "32nd" (§4.2).

### 7.5 Arrival announcement

A plane lands in Tokyo at metatime `65.00`. The cabin announcement needs exactly two facts:

> *"Local metatime is sixty-five — flipclick greater-than sixty-two fifty, plus one."* (`65.00 · flipclick >62.50 (+1)`)

Every passenger now knows: the universal time is 65.00 (as it was at departure — it never changed), and since 65.00 is past `>62.50`, the local calendar is one day ahead of the metatime day for the rest of this metatime day. A passenger continuing to Honolulu (`<41.66`) hears at that arrival that 65.00 is past the flipclick on the `<` side — no annotation, local calendar agrees with the metatime day. Same time everywhere; one number-and-glyph per place.

---

## 8. DST and non-whole-hour localities *(non-normative)*

A locality's flipclick is a function of its current UTC offset, so it moves when the offset moves:

- **DST**: Berlin's flipclick is 91.66 in summer (UTC+2) and 95.83 in winter (UTC+1); New York's is 16.66 in summer and 20.83 in winter. "Your one number" is one number *per offset regime*, changing twice a year where DST is observed.
- **Half- and quarter-hour zones**: Kolkata (+5:30) flips at 77.08; Nepal (+5:45) and similar zones likewise get non-round flipclicks. The system handles them identically; only the memorability suffers.

Renderers that compute Δ per §5.4 from the platform's local calendar (rather than from a stored offset) get DST transitions for free.

---

## 9. Proposed amendments to SPEC.md *(normative once accepted)*

1. **Insert a new top-level normative section** — *Presentation to an observer* — containing §§2–6 of this RFC (terminology entries for *metatime day*, *day shift*, *annotation*, and *flipclick* may live in the section or in a spec-wide terminology block, editor's choice). Suggested placement: between the current §5 (Date model) and §6 (Rounding), or after §7; exact numbering is editorial.
2. **Amend §5.1** (day-of-month convenience field) with a cross-reference: the short form MAY be localized per the new section; the full ISO form of §5 never is.
3. **Add a conformance clause to §9**:
   > 6. Where it renders localized displays, follows §*P*: the displayed day is the metatime day; the `(+1)`/`(-1)` annotation is present exactly when the observer's local Gregorian date differs from the metatime day, computed by instant comparison; and the full ISO form is never localized.
4. **Version**: these additions are backward-compatible (canonical forms and all 1.0 rules are unchanged), suggesting SPEC.md version **1.1**.

---

## 10. Reference implementation notes *(non-normative)*

The JS reference library can implement this RFC with zero dependencies — no timezone database is required, because the host environment already knows the observer's locality:

- **Δ without a tz database**: compare the local and UTC calendar dates of the same `Date` — e.g. `(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) − Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())) / 86_400_000` — which is exactly −1, 0, or +1 and is correct across month and year boundaries.
- **Data model**: `MetatimeTime` gains `dayDelta` (and optionally `localDays`) so the annotation is available to any renderer.
- **Formatting**: a render option (e.g. `localize: true`) applies the annotation *by rule* — templates stay unchanged (`dd.cc.tt`), and the annotation appears exactly when `dayDelta ≠ 0`, matching §4.1's MUST/MUST-omit pair. A template-letter approach is rejected: it would let templates express non-conforming combinations.
- **Demo**: the dev harness's hand-rolled Δday column becomes a first-class library feature; a flipclick readout per zone is a natural addition to the timezone-converter card.

These notes sketch intent only; API design is out of scope for this RFC.

---

## 11. Open questions

1. **Parsing**: should the library (and a future RFC) define parsing of annotated strings, or is the annotation write-only display sugar? (Current lean: write-only; canonical forms are the parse target.)
2. **Flipclick discovery**: should implementations expose the observer's current flipclick programmatically (e.g. `flipclick()`), and should clock UIs be encouraged to display it?
3. **Sub-day scheduling ergonomics**: whether invites should conventionally carry the full ISO form with the short form as display (current lean: yes — §5 already implies it).
4. **Leap seconds**: inherited stance from SPEC.md 1.0 (day = 86,400,000 ms as reported by the host clock); restating it in the presentation section may be worthwhile.

---

## 12. References

- [SPEC.md — The Metatime Specification, v1.0](../SPEC.md) (normative target)
- [RFC 2119 — Key words for use in RFCs to Indicate Requirement Levels](https://www.rfc-editor.org/rfc/rfc2119)
- [Decimal time](https://en.wikipedia.org/wiki/Decimal_time) (background)
