/**
 * A handle to a running clock. Opaque to consumers — pass it to `stop` to cancel.
 *
 * The timer reschedules itself on every tick, so the pending `setTimeout` id changes
 * each cycle; a raw id would go stale after the first reschedule. This stable handle
 * tracks the *current* pending timeout internally and exposes a single `cancel`.
 */
export interface MovementHandle {
    /** Cancels the pending tick and prevents any further rescheduling. */
    cancel(): void;
}

/**
 * Starts a self-adjusting clock that fires `callback` immediately and then on every
 * wall-clock multiple of `precision`. Because each tick recomputes its delay from
 * `Date.now()`, the schedule re-aligns to the next boundary every cycle and cannot
 * accumulate drift (unlike `setInterval`, which coalesces and lags under load).
 * @param precision The interval between ticks in milliseconds; must be a finite number > 0
 * @param callback A function called immediately (synchronously, before this returns) and then on every boundary
 * @returns A handle you can pass to `stop`
 */
export function movement(precision: number, callback: () => void): MovementHandle {
    if (typeof precision !== 'number' || !Number.isFinite(precision) || precision <= 0) {
        throw new RangeError(
            `metatime: clock precision must be a finite number greater than 0, received ${precision}`
        );
    }

    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    let cancelled = false;

    const scheduleNext = () => {
        const now = Date.now();
        // Delay to the next multiple of `precision`; recomputing from `now` every
        // tick self-corrects any lag so fires stay pinned to boundaries.
        const delay = precision - (now % precision);
        timeoutId = setTimeout(tick, delay);
    };

    function tick() {
        if (cancelled) return;
        // Reschedule in `finally` so a throwing callback can't permanently freeze the
        // clock (plain `setInterval` kept firing across throws); the `cancelled` guard
        // still lets a callback `stop()` the clock without leaving a stray timer behind.
        try {
            callback();
        } finally {
            if (!cancelled) scheduleNext();
        }
    }

    // Paint immediately — synchronously, before this function returns — then align
    // every subsequent tick to the next boundary. A callback that stops the clock on
    // this first fire skips the reschedule; a throw here aborts start-up cleanly
    // (no un-cancellable timer is left running).
    callback();
    if (!cancelled) scheduleNext();

    return {
        cancel() {
            cancelled = true;
            if (timeoutId !== undefined) {
                clearTimeout(timeoutId);
                timeoutId = undefined;
            }
        }
    };
}

/**
 * Stops a running clock
 * @param movement A handle returned by `movement`
 */
export function stop(movement: MovementHandle): void {
    // Tolerate a nullish handle (parity with the old `clearInterval`, which no-ops on
    // undefined) so defensive `stop(maybeHandle)` calls don't throw.
    movement?.cancel();
}
