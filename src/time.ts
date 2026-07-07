/**
 * Describes the metatime spec where 1 day has 100 clicks, 1 click has 100 ticks
 * and 1 tick has 100 blicks (1 day = 1,000,000 blicks = 86,400,000 ms)
 */
export interface MetatimeTime {
    days: number,
    clicks: number,
    ticks: number,
    blicks: number
}

/**
 * Takes a date and returns the milliseconds lapsed since UTC midnight
 * @param date The current date as a JS date object
 * @returns The time lapsed since UTC midnight in milliseconds
 */
function getUTCTime(date: Date): { days: number, ms: number } {
    const d = date.getUTCDate();
    const h = date.getUTCHours();
    const m = date.getUTCMinutes();
    const s = date.getUTCSeconds();
    const ms = date.getUTCMilliseconds();
    return {
        days: d,
        ms: h * 3600000 + m * 60000 + s * 1000 + ms
    };
}

/**
 * Converts a date to metatime by truncating (rounding down) to whole blicks.
 * 1 blick = 86.4 ms = 864/10 ms, so ms * 10 / 864 stays in exact integer
 * arithmetic (ms < 86,400,000) and avoids float error from dividing by 86.4.
 * @param date The current date as a JS date object
 * @returns Metatime object with days, clicks, ticks and blicks
 */
export function getMetatime(date: Date): MetatimeTime {
    const { days, ms } = getUTCTime(date);
    const totalBlicks = Math.floor(ms * 10 / 864);
    const blicks = totalBlicks % 100;
    const ticks = Math.floor(totalBlicks / 100) % 100;
    const clicks = Math.floor(totalBlicks / 10000);
    return { days, clicks, ticks, blicks }
}