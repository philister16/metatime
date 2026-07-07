import { getMetatime, MetatimeTime } from "./time";
import { MetatimeFormatting, render } from "./formatting";
import { movement, stop, IntervalHandle } from "./movement";

// Describes the time object the user can interact with
export interface MetatimeInterface {
    days: number,
    clicks: number,
    ticks: number,
    blicks: number,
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
 * Creates a clock and streams the time in metatime formatting until stopped
 * @param callback Runs on every clock update and gets passed the current metatime object
 * @param options Configuration object
 * @returns A reference to a JS interval
 */
function clock(callback: (time: MetatimeInterface) => void, options?: MetatimeConfig): IntervalHandle {
    const { precision = 1000 } = options ?? {};
    return movement(precision, () => {
        const metatime = getMetatime(new Date());
        callback(createPublicAPI(metatime));
    });
}

/**
 * Returns the current time as a metatime object
 * @returns A metatime object with days, clicks, ticks, blicks and a render method
 */
function now(): MetatimeInterface {
    return createPublicAPI(getMetatime(new Date()));
}

const Metatime = {
    clock,
    stop,
    now
}

export { now, clock, stop };
export type { MetatimeTime, MetatimeFormatting, IntervalHandle };
export default Metatime;