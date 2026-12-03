import { describe, expect, it } from 'vitest';
import {
  checkAvailability,
  runSpecSuite,
  FIXED_BOOKINGS,
  FIXED_NOW,
  type AvailabilityInput,
} from '@/utils/availability';

function check(
  startRaw: string,
  endRaw: string,
  overrides: Partial<AvailabilityInput> = {},
) {
  return checkAvailability({
    startRaw,
    endRaw,
    now: FIXED_NOW,
    blocked: false,
    bookings: FIXED_BOOKINGS,
    ...overrides,
  });
}

describe('blocked room', () => {
  it('rejects a valid time range when the room is blocked', () => {
    const result = check('700', '760', { blocked: true });
    expect(result.available).toBe(false);
    expect(result.code).toBe('ROOM_BLOCKED');
  });
});

describe('input format', () => {
  it.each([
    ['', '720'],
    ['660', ''],
    ['abc', '720'],
    ['660', '12.5'],
    ['6 60', '720'],
  ])('rejects non-integer input start=%j end=%j', (startRaw, endRaw) => {
    const result = check(startRaw, endRaw);
    expect(result.available).toBe(false);
    expect(result.code).toBe('VALIDATION');
  });

  it('accepts integers with surrounding whitespace', () => {
    expect(check(' 660 ', ' 720 ').available).toBe(true);
  });
});

describe('time range', () => {
  it('rejects end equal to start', () => {
    expect(check('700', '700').available).toBe(false);
  });

  it('rejects end before start', () => {
    expect(check('760', '700').available).toBe(false);
  });

  it('rejects a negative start', () => {
    expect(check('-30', '60', { now: -60 }).available).toBe(false);
  });

  it('rejects an end past the end of the day', () => {
    expect(check('1380', '1441').available).toBe(false);
  });

  it('accepts an end exactly at the end of the day', () => {
    expect(check('1380', '1440').available).toBe(true);
  });
});

describe('start must be after now', () => {
  it('rejects a start equal to now', () => {
    expect(check('540', '600').available).toBe(false);
  });

  it('rejects a start before now', () => {
    expect(check('500', '560').available).toBe(false);
  });

  it('accepts a start one minute after now', () => {
    expect(check('541', '600').available).toBe(true);
  });
});

describe('maximum duration', () => {
  it('accepts a 120 minute booking', () => {
    expect(check('660', '780').available).toBe(true);
  });

  it('rejects a 121 minute booking', () => {
    const result = check('660', '781');
    expect(result.available).toBe(false);
    expect(result.code).toBe('TOO_LONG');
  });
});

describe('overlap with existing bookings', () => {
  it('rejects a booking that exactly matches an existing one', () => {
    expect(check('600', '660').code).toBe('OVERLAP');
  });

  it('rejects a booking that overlaps the start of an existing one', () => {
    expect(check('590', '620').code).toBe('OVERLAP');
  });

  it('rejects a booking that overlaps the end of an existing one', () => {
    expect(check('650', '690').code).toBe('OVERLAP');
  });

  it('accepts a booking that starts exactly when an existing one ends', () => {
    expect(check('660', '720').available).toBe(true);
  });

  it('accepts a booking that ends exactly when an existing one starts', () => {
    expect(check('541', '600').available).toBe(true);
  });
});

describe('spec suite T1-T8', () => {
  it('runs all eight cases with every expectation met', () => {
    const results = runSpecSuite();
    expect(results).toHaveLength(8);
    const failed = results.filter((r) => !r.passed);
    expect(failed).toEqual([]);
  });

  it('keeps T7 adjacent interval after T2 overlapping one', () => {
    const results = runSpecSuite();
    const t2 = results.find((r) => r.id === 'T2');
    const t7 = results.find((r) => r.id === 'T7');
    expect(t2?.passed).toBe(true);
    expect(t7?.passed).toBe(true);
  });

  it('leaves the booking fixture unchanged', () => {
    expect(FIXED_BOOKINGS).toEqual([{ start: 600, end: 660 }]);
  });
});
