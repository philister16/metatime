# Known issues & backlog

Tracked issues not yet actioned, with enough context to pick up later. Newest batch first.

---

## From the RFC-0001 code review (2026-07-09, `/code-review high`)

The observer-presentation review surfaced six findings. Two were fixed on the branch
(the SSR/host-timezone caveat is now documented, and `flipclick.render` rejects day
templates); the four below were deferred with a rationale. See the review run for full
detail: `subagents/workflows/wf_d9d457ea-1a3/journal.jsonl`.

### KI-1 — `dayDelta` is host-timezone-based, so `localize` is inert under SSR *(design, low priority)*

**Where:** `src/time.ts` (`getDayDelta`).
**What:** `getDayDelta` reads the host's local calendar fields (`getFullYear/Month/Date`),
so `dayDelta` — and therefore the `(+1)`/`(-1)` annotation — reflects the *server's*
timezone. On a UTC-hosted server or during SSR it is always `0`; the annotation never
appears for the actual end-user.
**Status:** By design per RFC-0001 §10 / SPEC §9.4.4 (the observer *is* the rendering
host). Documented as a limitation in the README ("Server-side rendering") and CLAUDE.md.
Recorded here because the design ceiling is real.
**Future option (needs an API/spec decision, not a bug fix):** offer an
observer-explicit path — e.g. an overload that takes a UTC offset (as `flipclick` already
does) and computes `dayDelta`/the annotation from it, so server-rendered output can be
correct for a known observer. Out of scope for the 1.1 landing; would be an additive minor.

### KI-2 — Required `dayDelta` on the public `MetatimeTime` type *(minor, decide before 1.0)*

**Where:** `src/time.ts` (`MetatimeTime` interface), `src/formatting.ts` (`render`'s `?? 0`).
**What:** `MetatimeTime` (re-exported publicly) gained a **required** `dayDelta`, narrowing
the old 4-field contract; a downstream consumer constructing a `{ days, clicks, ticks,
blicks }` literal now fails to typecheck (TS2741). Meanwhile `render` guards the field with
`?? 0`, so the type (required) and the runtime (tolerates absent) disagree.
**Status:** Kept required — it is honest for consumers *reading* `now()`'s output, where the
field always exists; `?? 0` is deliberate JS-side robustness. Acceptable pre-1.0 (the
CHANGELOG already flags breaking changes below 1.0.0), and constructing a `MetatimeTime`
literal is an unusual use (`render` is not a public export).
**Future decision:** at the 1.0 API freeze, settle the type/runtime story deliberately —
either keep required and drop the `?? 0`, or make it `dayDelta?: number`. Note it in the
CHANGELOG whichever way.

### KI-3 — `now()`'s `TypeError` guard is backward-incompatible *(pre-existing, intentional)*

**Where:** `src/main.ts` (`now(date)` validation).
**What:** `now()` previously took no args and ignored any incidental argument; the
`instanceof Date`/`NaN` guard now throws for untyped JS callers that pass a stray value
(e.g. `now(0)`, `now(event)` from a `.map`).
**Status:** Not introduced by RFC-0001 — shipped with the earlier `now(date)` work and
already listed under **Breaking** in `CHANGELOG.md`. Loud validation is the intended M4-era
behavior. Listed for completeness; no action planned.

### KI-4 — `flipclick` computes and discards a host-TZ `dayDelta` *(micro-cleanup, negligible)*

**Where:** `src/presentation.ts` (`flipclick` → `getMetatime`).
**What:** `flipclick` calls `getMetatime` only to split blicks, but `getMetatime` also runs
`getDayDelta` (two `Date.UTC` constructions + six host-locale getters) and the result is
immediately discarded.
**Status:** Negligible — not a hot path (called once per zone at render time). Deferred.
**Future option:** extract a pure blicks-splitting helper (`splitBlicks(ms)`) shared by
`getMetatime` and `flipclick`, so the latter skips the `dayDelta` computation.

---

### Not tracked (reviewed and dismissed)

- **Hardcoded `(+1)`/`(-1)` magnitude** (`src/formatting.ts`): spec-correct — SPEC §9.3
  fixes the delta digit at `1` because Δ ∈ {−1, 0, +1} is an invariant `getMetatime` never
  violates. Changing it would require a spec change, and there is no valid input that reaches it.
