import { getMetatime, MetatimeTime } from "./time";
import { MetatimeFormatting, render } from "./formatting";
import { movement, stop, MovementHandle } from "./movement";
import { flipclick, FlipDirection, FlipclickFormatting, FlipclickReading } from "./presentation";

// Describes the time object the user can interact with
export interface MetatimeInterface {
    days: number,
    clicks: number,
    ticks: number,
    blicks: number,
    // Observer-presentation day shift (SPEC §9 / RFC-0001): −1, 0, or +1. Drives
    // the `(+1)`/`(-1)` annotation when `render` is called with `localize: true`.
    dayDelta: number,
    render: (formatting?: MetatimeFormatting) => string
}

// Describes the configuration object
export interface MetatimeConfig {
    precision?: number,
}

/**
 * Build the return object that the user can interact with
 * @param metatime An object of the type metatime interface
 * @returns A metatimetime type object for the user to interact with
 */
function createPublicAPI(metatime: MetatimeTime): MetatimeInterface {
    return {
        ...metatime,
        render: (formatting?: MetatimeFormatting) => render(metatime, formatting)
    }
}

/**
 * Creates a clock and streams the time in metatime formatting until stopped.
 * The callback fires immediately (synchronously) and then on every `precision` boundary.
 * @param callback Runs on every clock update and gets passed the current metatime object
 * @param options Configuration object (`precision` in ms, default 1000)
 * @returns A MovementHandle — pass it to `stop` to cancel (not `clearInterval`)
 */
function clock(callback: (time: MetatimeInterface) => void, options?: MetatimeConfig): MovementHandle {
    const { precision = 1000 } = options ?? {};
    return movement(precision, () => {
        const metatime = getMetatime(new Date());
        callback(createPublicAPI(metatime));
    });
}

/**
 * Converts a date to a metatime object. Defaults to the current moment.
 * @param date The date to convert (defaults to `new Date()`, i.e. now)
 * @returns A metatime object with days, clicks, ticks, blicks and a render method
 * @throws {TypeError} If `date` is not a valid `Date` instance
 */
function now(date: Date = new Date()): MetatimeInterface {
    if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
        throw new TypeError("now(date) expects a valid Date instance");
    }
    return createPublicAPI(getMetatime(date));
}

const Metatime = {
    clock,
    stop,
    now,
    flipclick
}

export { now, clock, stop, flipclick };
export type { MetatimeTime, MetatimeFormatting, MovementHandle };
export type { FlipDirection, FlipclickFormatting, FlipclickReading };
export default Metatime;