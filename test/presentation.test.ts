import { describe, it, expect } from 'vitest';
import { flipclick } from '../src/presentation';

describe('flipclick', () => {
    // Reference flipclicks from SPEC §9 / RFC-0001 §5.3, tick precision, truncated.
    // [label, offsetMinutes (east-positive), clicks, ticks, direction]
    const cases: Array<[string, number, number, number, '>' | '<' | null]> = [
        ['UTC', 0, 0, 0, null],
        ['Berlin (summer, +2)', 120, 91, 66, '>'],
        ['Kolkata (+5:30)', 330, 77, 8, '>'],
        ['Shanghai (+8)', 480, 66, 66, '>'],
        ['Tokyo (+9)', 540, 62, 50, '>'],
        ['Auckland (winter, +12)', 720, 50, 0, '>'],
        ['Kiritimati (+14)', 840, 41, 66, '>'],
        ['New York (summer, −4)', -240, 16, 66, '<'],
        ['New York (winter, −5)', -300, 20, 83, '<'],
        ['Honolulu (−10)', -600, 41, 66, '<'],
        ['Baker Island (−12)', -720, 50, 0, '<'],
    ];

    it.each(cases)('computes the flipclick for %s', (_label, offset, clicks, ticks, direction) => {
        const f = flipclick(offset);
        expect(f).toMatchObject({ clicks, ticks, direction });
    });

    it('resolves value collisions with the direction glyph', () => {
        // Auckland (+12) and Baker Island (−12) both read 50.00.
        expect(flipclick(720).render()).toBe('>50.00');
        expect(flipclick(-720).render()).toBe('<50.00');
        // Kiritimati (+14) and Honolulu (−10) both read 41.66.
        expect(flipclick(840).render()).toBe('>41.66');
        expect(flipclick(-600).render()).toBe('<41.66');
    });

    it('sets delta to +1 east, -1 west, 0 at UTC', () => {
        expect(flipclick(540).delta).toBe(1);
        expect(flipclick(-240).delta).toBe(-1);
        expect(flipclick(0).delta).toBe(0);
    });

    it('renders the compact directional form by default', () => {
        expect(flipclick(540).render()).toBe('>62.50');
        expect(flipclick(-240).render()).toBe('<16.66');
    });

    it('renders the verbose form with the redundant delta marker', () => {
        expect(flipclick(540).render({ verbose: true })).toBe('>62.50 (+1)');
        expect(flipclick(-240).render({ verbose: true })).toBe('<16.66 (-1)');
    });

    it('renders UTC with neither glyph nor marker', () => {
        expect(flipclick(0).render()).toBe('00.00');
        expect(flipclick(0).render({ verbose: true })).toBe('00.00');
    });

    it('honors display width and blick precision', () => {
        // Berlin in summer: 91 at click, 91.66 at tick, 91.66.66 at blick precision.
        expect(flipclick(120).render({ display: 'cc.tt.bb' })).toBe('>91.66.66');
    });

    it('defaults to the host offset when called with no argument', () => {
        const f = flipclick();
        expect(f.clicks).toBeGreaterThanOrEqual(0);
        expect(f.clicks).toBeLessThanOrEqual(99);
        expect([-1, 0, 1]).toContain(f.delta);
    });

    it('throws a RangeError for a non-finite offset', () => {
        expect(() => flipclick(NaN)).toThrow(RangeError);
        expect(() => flipclick(Infinity)).toThrow(RangeError);
        // @ts-expect-error — exercising the runtime guard with a wrong type
        expect(() => flipclick('540')).toThrow(RangeError);
    });

    it('throws a SyntaxError when the display template contains a day segment', () => {
        // A flipclick has no day field — a `d` segment would render the synthetic 0.
        expect(() => flipclick(540).render({ display: 'dd.cc.tt' })).toThrow(SyntaxError);
        expect(() => flipclick(540).render({ display: 'd.cc' })).toThrow(/no day field/);
    });
});
