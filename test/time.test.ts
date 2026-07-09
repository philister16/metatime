import { describe, it, expect } from 'vitest';
import { getMetatime } from '../src/time';

/** Builds a Date at a given UTC wall-clock time on a fixed reference day. */
function utc(hours: number, minutes: number, seconds: number, ms = 0): Date {
    return new Date(Date.UTC(2026, 0, 8, hours, minutes, seconds, ms));
}

describe('getMetatime', () => {
    // Fixtures taken from the UTC ↔ Metatime table in readme.md ("Timezones" section).
    // The table lists cumulative ticks; as object fields ticks/blicks are 0-99 remainders.
    const tableCases: Array<[string, Date, { clicks: number, ticks: number, blicks: number }]> = [
        ['00:00:00', utc(0, 0, 0), { clicks: 0, ticks: 0, blicks: 0 }],
        ['00:14:24', utc(0, 14, 24), { clicks: 1, ticks: 0, blicks: 0 }],
        ['01:12:00', utc(1, 12, 0), { clicks: 5, ticks: 0, blicks: 0 }],
        ['02:24:00', utc(2, 24, 0), { clicks: 10, ticks: 0, blicks: 0 }],
        ['06:00:00', utc(6, 0, 0), { clicks: 25, ticks: 0, blicks: 0 }],
        ['12:00:00', utc(12, 0, 0), { clicks: 50, ticks: 0, blicks: 0 }],
        ['18:00:00', utc(18, 0, 0), { clicks: 75, ticks: 0, blicks: 0 }],
        ['23:45:36', utc(23, 45, 36), { clicks: 99, ticks: 0, blicks: 0 }],
    ];

    it.each(tableCases)('converts UTC %s per the readme table', (_label, date, expected) => {
        expect(getMetatime(date)).toMatchObject(expected);
    });

    it('returns the UTC day of the month as days', () => {
        expect(getMetatime(utc(12, 0, 0)).days).toBe(8);
    });

    it('always reports a dayDelta in {-1, 0, +1} (SPEC §9 / RFC-0001)', () => {
        for (let h = 0; h < 24; h++) {
            expect([-1, 0, 1]).toContain(getMetatime(utc(h, 0, 0)).dayDelta);
        }
    });

    it('handles sub-click offsets (1 tick = 8.64s, 1 blick = 86.4ms)', () => {
        // 8,640 ms = exactly 1 tick
        expect(getMetatime(utc(0, 0, 8, 640))).toMatchObject({ clicks: 0, ticks: 1, blicks: 0 });
        // 86.4 ms rounds down to 86 ms in Date, still blick 0; 87 ms is blick 1
        expect(getMetatime(utc(0, 0, 0, 86))).toMatchObject({ clicks: 0, ticks: 0, blicks: 0 });
        expect(getMetatime(utc(0, 0, 0, 87))).toMatchObject({ clicks: 0, ticks: 0, blicks: 1 });
    });

    it('rolls over unit boundaries by truncation', () => {
        // 1 ms before the first blick boundary
        expect(getMetatime(utc(0, 0, 0, 86)).blicks).toBe(0);
        // 1 ms before the first tick boundary (8,640 ms)
        expect(getMetatime(utc(0, 0, 8, 639))).toMatchObject({ clicks: 0, ticks: 0, blicks: 99 });
        // 1 ms before the first click boundary (864,000 ms = 00:14:24)
        expect(getMetatime(utc(0, 14, 23, 999))).toMatchObject({ clicks: 0, ticks: 99, blicks: 99 });
        // last representable ms of the day
        expect(getMetatime(utc(23, 59, 59, 999))).toMatchObject({ clicks: 99, ticks: 99, blicks: 99 });
    });

    it('never produces out-of-range units across ms sweeps', () => {
        // Every ms of the first and last tick of the day, where the old float
        // math (% 86.4 with Math.ceil) could produce blicks === 100.
        const msValues: number[] = [];
        for (let ms = 0; ms < 8640; ms++) msValues.push(ms);
        for (let ms = 86400000 - 8640; ms < 86400000; ms++) msValues.push(ms);
        // Plus a coarse stride across the whole day.
        for (let ms = 0; ms < 86400000; ms += 8639) msValues.push(ms);

        const dayStart = Date.UTC(2026, 0, 8);
        for (const ms of msValues) {
            const { clicks, ticks, blicks } = getMetatime(new Date(dayStart + ms));
            expect(clicks).toBeGreaterThanOrEqual(0);
            expect(clicks).toBeLessThanOrEqual(99);
            expect(ticks).toBeGreaterThanOrEqual(0);
            expect(ticks).toBeLessThanOrEqual(99);
            expect(blicks).toBeGreaterThanOrEqual(0);
            expect(blicks).toBeLessThanOrEqual(99);
            // Recombining must land within the truncated blick (86.4 ms = 864/10 ms).
            const totalBlicks = clicks * 10000 + ticks * 100 + blicks;
            expect(totalBlicks * 864).toBeLessThanOrEqual(ms * 10);
            expect((totalBlicks + 1) * 864).toBeGreaterThan(ms * 10);
        }
    });
});
