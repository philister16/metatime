// Pin the host timezone BEFORE importing anything that touches Date, so
// getMetatime's dayDelta (which depends on the host's local calendar date,
// SPEC §9 / RFC-0001 §10) is deterministic. Node honors a runtime change to
// process.env.TZ on the next Date operation; Vitest isolates test files, so
// this does not leak into the other suites.
process.env.TZ = 'Asia/Tokyo';

import { describe, it, expect } from 'vitest';
import { getMetatime } from '../src/time';
import { now } from '../src/main';

describe('dayDelta (host = Asia/Tokyo, UTC+9)', () => {
    it('is +1 when Tokyo local date runs one day ahead of the metatime (UTC) day', () => {
        // 2026-07-09 15:36 UTC = 2026-07-10 00:36 in Tokyo → local date is +1.
        const t = getMetatime(new Date('2026-07-09T15:36:00Z'));
        expect(t.dayDelta).toBe(1);
        expect(t.days).toBe(9); // `days` stays the metatime (UTC) day, never the local one
    });

    it('is 0 when the Tokyo local date equals the UTC date', () => {
        // 2026-07-09 03:00 UTC = 2026-07-09 12:00 Tokyo → same calendar day.
        expect(getMetatime(new Date('2026-07-09T03:00:00Z')).dayDelta).toBe(0);
    });

    it('surfaces on the now() interface and drives the localized annotation', () => {
        const t = now(new Date('2026-07-09T15:36:00Z'));
        expect(t.dayDelta).toBe(1);
        expect(t.render({ display: 'dd.cc.tt', localize: true })).toBe('09(+1).65.00');
    });
});
