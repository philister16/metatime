import { describe, it, expect } from 'vitest';
import { render } from '../src/formatting';
import { MetatimeTime } from '../src/time';

const time: MetatimeTime = { days: 8, clicks: 20, ticks: 95, blicks: 99 };
const smallTime: MetatimeTime = { days: 8, clicks: 5, ticks: 7, blicks: 3 };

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
