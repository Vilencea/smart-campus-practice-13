import { describe, expect, it } from 'vitest';
import {
  checkAvailability,
  FIXED_BOOKINGS,
  FIXED_NOW,
} from '@/utils/availability';

// Regression tests for booking duration validation (Issue #2).
// All bookings start at 11:00 (660), right after the fixed 10:00-11:00 booking.
const START = 660;

function checkDuration(minutes: number) {
  return checkAvailability({
    startRaw: String(START),
    endRaw: String(START + minutes),
    now: FIXED_NOW,
    blocked: false,
    bookings: FIXED_BOOKINGS,
  });
}

describe('booking duration regression (Issue #2)', () => {
  const fixtureBefore = JSON.stringify(FIXED_BOOKINGS);

  it('rejects a 0-minute booking as a validation error', () => {
    const result = checkDuration(0);
    expect(result.available).toBe(false);
    expect(result.code).toBe('VALIDATION');
  });

  it.each([1, 60, 120])('accepts a %i-minute booking', (minutes) => {
    const result = checkDuration(minutes);
    expect(result.available).toBe(true);
    expect(result.code).toBe('AVAILABLE');
  });

  it.each([121, 150])(
    'rejects a %i-minute booking as too long',
    (minutes) => {
      const result = checkDuration(minutes);
      expect(result.available).toBe(false);
      expect(result.code).toBe('TOO_LONG');
      expect(result.message).toContain(`${minutes} minutes`);
    },
  );

  it('explains the 120-minute limit and asks to reduce for 121 minutes', () => {
    const result = checkDuration(121);
    expect(result.message).toContain('120-minute maximum');
    expect(result.message).toContain('reduce');
  });

  it('leaves FIXED_BOOKINGS unchanged after the checks', () => {
    expect(JSON.stringify(FIXED_BOOKINGS)).toBe(fixtureBefore);
    expect(FIXED_BOOKINGS).toEqual([{ start: 600, end: 660 }]);
  });
});
