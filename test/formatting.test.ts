import { describe, it, expect } from 'vitest';
import { render } from '../src/formatting';
import { MetatimeTime } from '../src/time';

const time: MetatimeTime = { days: 8, clicks: 20, ticks: 95, blicks: 99, dayDelta: 0 };
const smallTime: MetatimeTime = { days: 8, clicks: 5, ticks: 7, blicks: 3, dayDelta: 0 };

describe('render', () => {
    it('defaults to cc.tt in standard style', () => {
        expect(render(time)).toBe('20.95');
    });

    it('zero-pads to the segment width', () => {
        expect(render(smallTime, { display: 'cc.tt' })).toBe('05.07');
        expect(render(smallTime, { display: 'dd.cc.tt.bb' })).toBe('08.05.07.03');
    });

    it('renders width 1 without padding', () => {
        expect(render(time, { display: 'd.cc.tt' })).toBe('8.20.95');
    });

    it('honors widths greater than 2', () => {
        expect(render(smallTime, { display: 'ccc.ttt' })).toBe('005.007');
        expect(render(time, { display: 'bbbb' })).toBe('0099');
    });

    it('renders the units style with suffixes and spaces', () => {
        expect(render(time, { display: 'd.cc.tt', style: 'units' })).toBe('8dx 20cx 95tx');
        expect(render(time, { display: 'dd.cc.tt.bb', style: 'units' })).toBe('08dx 20cx 95tx 99bx');
    });

    it('renders the bulky style without separators', () => {
        expect(render(time, { display: 'cc.tt', style: 'bulky' })).toBe('2095');
    });

    it('is case-insensitive on the display template', () => {
        expect(render(time, { display: 'CC.TT' })).toBe('20.95');
    });

    it('throws on unknown display segment letters', () => {
        expect(() => render(time, { display: 'xx.tt' })).toThrow(/unknown display segment letter/);
        expect(() => render(time, { display: 'zz' })).toThrow(SyntaxError);
        expect(() => render(time, { display: 'cc.qq' })).toThrow(/unknown display segment letter/);
    });

    it('throws on mixed-letter segments', () => {
        expect(() => render(time, { display: 'ct' })).toThrow(/malformed display segment/);
        expect(() => render(time, { display: 'cc.tx' })).toThrow(/malformed display segment/);
    });

    it('throws on empty segments and empty templates', () => {
        expect(() => render(time, { display: 'cc..tt' })).toThrow(/empty segment/);
        expect(() => render(time, { display: '.cc' })).toThrow(/empty segment/);
        expect(() => render(time, { display: 'cc.' })).toThrow(/empty segment/);
        expect(() => render(time, { display: '' })).toThrow(TypeError);
    });
});

describe('render — localized day-shift annotation (SPEC §9 / RFC-0001)', () => {
    // Meeting reading from RFC §7.1: metatime day 9, 65 clicks.
    const shifted: MetatimeTime = { days: 9, clicks: 65, ticks: 0, blicks: 0, dayDelta: 1 };
    const behind: MetatimeTime = { days: 9, clicks: 8, ticks: 33, blicks: 0, dayDelta: -1 };
    const aligned: MetatimeTime = { days: 9, clicks: 65, ticks: 0, blicks: 0, dayDelta: 0 };

    it('appends (+1) to the day field for a positive shift', () => {
        expect(render(shifted, { display: 'dd.cc.tt', localize: true })).toBe('09(+1).65.00');
    });

    it('appends (-1) to the day field for a negative shift', () => {
        expect(render(behind, { display: 'dd.cc.tt', localize: true })).toBe('09(-1).08.33');
    });

    it('omits the annotation when dayDelta is 0 (indistinguishable from canonical)', () => {
        expect(render(aligned, { display: 'dd.cc.tt', localize: true })).toBe('09.65.00');
        expect(render(aligned, { display: 'dd.cc.tt' })).toBe('09.65.00');
    });

    it('omits the annotation when localize is not set even if shifted', () => {
        expect(render(shifted, { display: 'dd.cc.tt' })).toBe('09.65.00');
    });

    it('omits the annotation when the template has no day field', () => {
        expect(render(shifted, { display: 'cc.tt', localize: true })).toBe('65.00');
    });

    it('places the annotation after the descriptor in units style', () => {
        expect(render(shifted, { display: 'd.cc.tt', style: 'units', localize: true }))
            .toBe('9dx(+1) 65cx 00tx');
    });

    it('places the annotation in the concatenated position in bulky style', () => {
        expect(render(shifted, { display: 'dd.cc.tt', style: 'bulky', localize: true }))
            .toBe('09(+1)6500');
    });

    it('marks a month-boundary reading — the (+1) is a fixed one-day shift, not a "32nd"', () => {
        const eom: MetatimeTime = { days: 31, clicks: 97, ticks: 91, blicks: 0, dayDelta: 1 };
        expect(render(eom, { display: 'dd.cc.tt', localize: true })).toBe('31(+1).97.91');
    });

    it('renders defensively when handed a bare object without dayDelta', () => {
        // @ts-expect-error — exercising the `?? 0` guard with a partial object
        expect(render({ days: 9, clicks: 65, ticks: 0, blicks: 0 }, { display: 'dd.cc.tt', localize: true }))
            .toBe('09.65.00');
    });
});
