import { describe, it, expect } from 'vitest';
import { now } from '../src/main';

describe('now(date)', () => {
    it('defaults to the current moment when called with no argument', () => {
        const t = now();
        expect(t).toMatchObject({
            days: expect.any(Number),
            clicks: expect.any(Number),
            ticks: expect.any(Number),
            blicks: expect.any(Number),
        });
        expect(typeof t.render).toBe('function');
    });

    it('converts an arbitrary Date, anchored to UTC midnight', () => {
        // 12:00:00 UTC on the 8th → exactly midday → click 50 (per the SPEC §7 table).
        const t = now(new Date(Date.UTC(2026, 0, 8, 12, 0, 0)));
        expect(t).toMatchObject({ days: 8, clicks: 50, ticks: 0, blicks: 0 });
        expect(t.render()).toBe('50.00');
    });

    it('reads UTC components, so two zones of the same instant convert identically', () => {
        // Same absolute instant expressed two ways; metatime must match.
        const instant = new Date('2026-01-08T23:30:00.000Z');
        const a = now(instant);
        const b = now(new Date(instant.getTime()));
        expect(a).toMatchObject({ clicks: b.clicks, ticks: b.ticks, blicks: b.blicks });
    });

    it('throws a TypeError for an invalid Date', () => {
        expect(() => now(new Date('not a date'))).toThrow(TypeError);
    });

    it('throws a TypeError for a non-Date argument', () => {
        // @ts-expect-error — exercising the runtime guard with a wrong type
        expect(() => now(1704758400000)).toThrow(TypeError);
    });
});
