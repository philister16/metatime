/**
 * A handle to a running interval. Kept as the lazy `ReturnType<typeof setInterval>`
 * alias (not a resolved type) so it stays consistent across every consumer
 * environment — `number` in the browser, `NodeJS.Timeout` under @types/node.
 */
export type IntervalHandle = ReturnType<typeof setInterval>;

/**
 * Returns a reference to an interval
 * @param precision The duration of the interval in milliseonds
 * @param callback A function that is called on every cycle
 * @returns A reference to the interval
 */
export function movement(precision: number, callback: () => void): IntervalHandle {
    return setInterval(callback, precision);
}

/**
 * Stops and destroys an interval
 * @param movement A reference to an interval
 */
export function stop(movement: IntervalHandle): void {
    clearInterval(movement);
}