import { MetatimeTime } from "./time";

// Describes the styling options
export interface MetatimeFormatting {
    display?: string,
    style?: 'standard' | 'units' | 'bulky',
    // When true, append the observer-presentation day-shift annotation
    // (`(+1)`/`(-1)`) to the day field when the reading's `dayDelta` is
    // non-zero (SPEC §9 / RFC-0001 §4). Templates without a day field, and
    // readings with `dayDelta === 0`, are unaffected.
    localize?: boolean
}

// Default styling
const defaultOptions = {
    display: 'cc.tt',
    style: 'standard'
};

// Maps a display-template letter to the MetatimeTime field it renders.
const UNIT_KEYS = { d: 'days', c: 'clicks', t: 'ticks', b: 'blicks' } as const;
type UnitLetter = keyof typeof UNIT_KEYS;

/**
 * Pads a number to a fixed number of digits, i.e. 001 or 01 or 1
 * @param time The time number to be padded
 * @param digits The number of digits the time number should take
 * @returns A time number with a fixed number of digits
 */
function padTime(time: number, digits: number): string {
    let paddedTime = '' + time;

    while (paddedTime.length < digits) {
        paddedTime = '0' + paddedTime;
    }
    return paddedTime;
}

/**
 * 
 * @param time the time as a MetatimeInterface
 * @param formatting An optional object with the formatting options.
 * @returns A formatted string showing the metatime
 */
export function render(time: MetatimeTime, formatting?: MetatimeFormatting): string {
    const finalFormatting = { ...defaultOptions, ...formatting }
    const { display, style, localize } = finalFormatting;

    if (typeof display !== 'string' || display.length === 0) {
        throw new TypeError(
            `metatime: display template must be a non-empty string, received ${JSON.stringify(display)}`
        );
    }

    // The day-shift annotation (SPEC §9 / RFC-0001): appended to the day field
    // only when localizing and the reading is shifted from the metatime day.
    const dayDelta = time.dayDelta ?? 0;
    const annotation = localize && dayDelta !== 0 ? (dayDelta > 0 ? '(+1)' : '(-1)') : '';

    const segments = display.toLowerCase().split('.');
    const formattedSegments = segments.map(segment => {
        if (segment.length === 0) {
            throw new SyntaxError(
                `metatime: malformed display template "${display}" — contains an empty segment`
            );
        }
        const letter = segment[0] as UnitLetter;
        if (!(letter in UNIT_KEYS)) {
            throw new SyntaxError(
                `metatime: unknown display segment letter "${segment[0]}" in template "${display}" (expected one of d, c, t, b)`
            );
        }
        if (![...segment].every(char => char === letter)) {
            throw new SyntaxError(
                `metatime: malformed display segment "${segment}" in template "${display}" — each segment must repeat a single unit letter (d, c, t, or b)`
            );
        }
        return padTime(time[UNIT_KEYS[letter]], segment.length)
            + (style === 'units' ? `${letter}x` : '')
            + (letter === 'd' ? annotation : '');
    });

    const joint = style === 'units' ? ' ' : style === 'bulky' ? '' : '.';
    return formattedSegments.join(joint);
}