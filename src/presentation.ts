import { getMetatime } from "./time";
import { MetatimeFormatting, render } from "./formatting";

// The direction a locality's calendar day flips relative to the metatime (UTC)
// day: `>` east of UTC (carries `(+1)` from the flipclick on), `<` west of UTC
// (carries `(-1)` before it), `null` at UTC±0 (never annotated). SPEC §9 / RFC-0001 §5.
export type FlipDirection = '>' | '<' | null;

// Formatting for a flipclick's directional string. Reuses the base render
// options (minus `localize` — a flipclick has no day field) plus `verbose`,
// which appends the redundant `(+1)`/`(-1)` — RECOMMENDED for announcements/
// signage, while the compact form is canonical for tables.
export interface FlipclickFormatting extends Omit<MetatimeFormatting, 'localize'> {
    verbose?: boolean
}

// A locality's flipclick: the reading at which its local calendar date advances.
export interface FlipclickReading {
    clicks: number,
    ticks: number,
    blicks: number,
    direction: FlipDirection,
    delta: -1 | 0 | 1,
    render: (formatting?: FlipclickFormatting) => string
}

/**
 * The flipclick of a locality (SPEC §9 / RFC-0001 §5): the metatime reading,
 * truncated per SPEC §6, of the instant of that locality's local midnight,
 * written directionally so a bare value can't be ambiguous (Kiritimati and
 * Honolulu both read 41.66, but `>41.66` vs `<41.66` resolves the day).
 *
 * @param offsetMinutes The locality's UTC offset in minutes, **east-positive**
 *   (Tokyo `+540`, New York `−300`). Defaults to the host's current offset.
 *   Note JS `getTimezoneOffset()` is west-positive, hence the negation.
 * @returns A FlipclickReading with the reading, direction, delta and a
 *   directional `render`.
 * @throws {RangeError} If `offsetMinutes` is not a finite number.
 */
export function flipclick(offsetMinutes: number = -new Date().getTimezoneOffset()): FlipclickReading {
    if (typeof offsetMinutes !== 'number' || !Number.isFinite(offsetMinutes)) {
        throw new RangeError(
            `flipclick(offsetMinutes) expects a finite number, received ${JSON.stringify(offsetMinutes)}`
        );
    }

    // flip_ms = ((24 − offsetHours) mod 24) × 3,600,000, in minutes and kept
    // non-negative. Epoch ms 0 is UTC-0 midnight, so `flipMs` is exactly the
    // ms-since-midnight the SPEC §6 truncation expects.
    const flipMs = ((((1440 - offsetMinutes) % 1440) + 1440) % 1440) * 60000;
    const { clicks, ticks, blicks } = getMetatime(new Date(flipMs));

    const direction: FlipDirection = offsetMinutes > 0 ? '>' : offsetMinutes < 0 ? '<' : null;
    const delta: -1 | 0 | 1 = offsetMinutes > 0 ? 1 : offsetMinutes < 0 ? -1 : 0;

    return {
        clicks,
        ticks,
        blicks,
        direction,
        delta,
        render: (formatting?: FlipclickFormatting) => {
            const { verbose, ...base } = formatting ?? {};
            // A flipclick is an intraday reading with no day field; a day (`d`)
            // segment would render the synthetic 0. Reject it loudly (M4 ethos)
            // rather than emit a meaningless day.
            if (typeof base.display === 'string' && /d/i.test(base.display)) {
                throw new SyntaxError(
                    `metatime: a flipclick has no day field — display template "${base.display}" must not contain a day (d) segment`
                );
            }
            // The flipclick's own annotation is the directional glyph (+ optional
            // verbose marker), not the render's localize path — dayDelta is 0, so
            // localize (if a JS caller passes it) cannot produce a marker anyway.
            const reading = render(
                { days: 0, clicks, ticks, blicks, dayDelta: 0 },
                { display: 'cc.tt', ...base }
            );
            const mark = verbose && delta !== 0 ? ` ${delta > 0 ? '(+1)' : '(-1)'}` : '';
            return `${direction ?? ''}${reading}${mark}`;
        }
    };
}
