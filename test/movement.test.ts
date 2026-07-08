import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { movement, stop } from '../src/movement';
import { clock } from '../src/main';

describe('movement', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.restoreAllMocks();
        vi.useRealTimers();
    });

    it('fires the callback immediately on start', () => {
        const cb = vi.fn();
        // No timers advanced yet — the first tick must have already happened synchronously.
        const handle = movement(1000, cb);
        expect(cb).toHaveBeenCalledTimes(1);
        stop(handle);
    });

    it('re-fires on every subsequent precision boundary', () => {
        vi.setSystemTime(0);
        const cb = vi.fn();
        const handle = movement(1000, cb);

        expect(cb).toHaveBeenCalledTimes(1); // immediate
        vi.advanceTimersByTime(1000);
        expect(cb).toHaveBeenCalledTimes(2);
        vi.advanceTimersByTime(3000);
        expect(cb).toHaveBeenCalledTimes(5);

        stop(handle);
    });

    it('aligns to wall-clock boundaries and corrects drift when starting off-boundary', () => {
        // Start at 1500ms with 1000ms precision: the next fire should land on 2000
        // (a multiple of precision), not 2500 (start + precision).
        vi.setSystemTime(1500);
        const fireTimes: number[] = [];
        const handle = movement(1000, () => fireTimes.push(Date.now()));

        expect(fireTimes).toEqual([1500]); // immediate fire

        vi.advanceTimersByTime(500); // -> 2000
        vi.advanceTimersByTime(1000); // -> 3000
        vi.advanceTimersByTime(1000); // -> 4000

        expect(fireTimes).toEqual([1500, 2000, 3000, 4000]);
        // Every fire after the immediate one sits exactly on a precision boundary.
        for (const t of fireTimes.slice(1)) {
            expect(t % 1000).toBe(0);
        }

        stop(handle);
    });

    it('re-aligns across a multi-boundary advance (not a fixed start+precision interval)', () => {
        // Start off-boundary at 1500ms. A naive `setTimeout(cb, precision)` would fire at
        // 2500/3500; boundary re-alignment must instead fire at 2000/3000 — so this case
        // actually distinguishes the correct delay math from a fixed interval.
        vi.setSystemTime(1500);
        const fireTimes: number[] = [];
        const handle = movement(1000, () => fireTimes.push(Date.now()));

        vi.advanceTimersByTime(2000); // 1500 -> 3500, crossing the 2000 and 3000 boundaries
        expect(fireTimes).toEqual([1500, 2000, 3000]);
        for (const t of fireTimes.slice(1)) {
            expect(t % 1000).toBe(0);
        }

        stop(handle);
    });

    it('leaves no stray timer when stopped from inside the callback', () => {
        vi.setSystemTime(0);
        // Holder lets the callback reference the handle that movement() hasn't returned yet.
        const box: { handle?: ReturnType<typeof movement> } = {};
        const cb = vi.fn(() => {
            // Stop the clock on the second (first scheduled) tick.
            if (cb.mock.calls.length === 2 && box.handle) stop(box.handle);
        });
        box.handle = movement(1000, cb);

        vi.advanceTimersByTime(1000); // immediate fire + one boundary tick, which stops it
        expect(cb).toHaveBeenCalledTimes(2);
        expect(vi.getTimerCount()).toBe(0); // the reschedule was skipped — no leaked timer

        vi.advanceTimersByTime(10000);
        expect(cb).toHaveBeenCalledTimes(2);
    });

    it('keeps ticking after a callback throws (no permanent freeze)', () => {
        vi.setSystemTime(0);
        let n = 0;
        const cb = vi.fn(() => {
            n += 1;
            if (n === 2) throw new Error('tick boom');
        });
        const handle = movement(1000, cb);

        expect(cb).toHaveBeenCalledTimes(1); // immediate fire is fine
        // The throwing tick propagates but must still schedule the next one.
        expect(() => vi.advanceTimersByTime(1000)).toThrow('tick boom');
        expect(cb).toHaveBeenCalledTimes(2);
        vi.advanceTimersByTime(1000);
        expect(cb).toHaveBeenCalledTimes(3); // clock survived the throw

        stop(handle);
    });

    it('tolerates stop() on a nullish handle', () => {
        expect(() => stop(undefined as unknown as ReturnType<typeof movement>)).not.toThrow();
    });

    it('stops firing after stop() is called', () => {
        vi.setSystemTime(0);
        const cb = vi.fn();
        const handle = movement(1000, cb);

        expect(cb).toHaveBeenCalledTimes(1);
        vi.advanceTimersByTime(1000);
        expect(cb).toHaveBeenCalledTimes(2);

        stop(handle);
        vi.advanceTimersByTime(10000);
        expect(cb).toHaveBeenCalledTimes(2); // no further calls
    });

    it.each([0, -5, NaN, Infinity, undefined])(
        'throws a RangeError for invalid precision %p',
        (precision) => {
            expect(() => movement(precision as number, vi.fn())).toThrow(RangeError);
            expect(() => movement(precision as number, vi.fn())).toThrow(/precision/);
        }
    );
});

describe('clock precision guard', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        vi.setSystemTime(0);
    });

    afterEach(() => {
        vi.restoreAllMocks();
        vi.useRealTimers();
    });

    it('defaults precision to 1000ms and does not busy-loop on precision: undefined', () => {
        const cb = vi.fn();
        const handle = clock(cb, { precision: undefined });

        expect(cb).toHaveBeenCalledTimes(1); // immediate, not a 0ms flood
        vi.advanceTimersByTime(999);
        expect(cb).toHaveBeenCalledTimes(1); // still nothing before the boundary
        vi.advanceTimersByTime(1); // -> 1000
        expect(cb).toHaveBeenCalledTimes(2);

        stop(handle);
    });

    it('propagates the RangeError for precision <= 0', () => {
        expect(() => clock(vi.fn(), { precision: 0 })).toThrow(RangeError);
        expect(() => clock(vi.fn(), { precision: -1 })).toThrow(/precision/);
    });
});
