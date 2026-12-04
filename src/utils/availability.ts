// Pure domain logic for the Smart Campus room availability checker.
// No React, no I/O: the same rules can be reproduced in a low-code tool
// (e.g. Appsmith) by translating these functions 1:1.

export type Interval = { start: number; end: number };

export type AvailabilityInput = {
  startRaw: string;
  endRaw: string;
  now: number;
  blocked: boolean;
  bookings: Interval[];
};

// Contract: `available` is the boolean decision, `code` is a stable machine
// reason code, `message` is the user-visible feedback.
export type AvailabilityResult = {
  available: boolean;
  code: 'AVAILABLE' | 'VALIDATION' | 'PAST_START' | 'TOO_LONG' | 'OVERLAP' | 'ROOM_BLOCKED';
  message: string;
};

export const MIN_PER_DAY = 1440;
export const MAX_DURATION = 120;

// Fixed fictional data (per spec). No backend, no network.
export const FIXED_NOW = 540; // 09:00
export const FIXED_BOOKINGS: Interval[] = [{ start: 600, end: 660 }]; // 10:00-11:00

export function minutesToHHMM(m: number): string {
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return `${h.toString().padStart(2, '0')}:${mm.toString().padStart(2, '0')}`;
}

function isIntegerString(s: string): boolean {
  const trimmed = s.trim();
  if (trimmed === '') return false;
  return /^-?\d+$/.test(trimmed);
}

// Layer 1: input validation (AC6). Returns either the parse error or the
// parsed integers.
type ParseResult =
  | { ok: true; start: number; end: number }
  | { ok: false; message: string };

function parseRange(startRaw: string, endRaw: string): ParseResult {
  if (!isIntegerString(startRaw) || !isIntegerString(endRaw)) {
    return {
      ok: false,
      message:
        'Start and end times must be non-empty integer minutes (e.g. 600 for 10:00).',
    };
  }

  const start = parseInt(startRaw.trim(), 10);
  const end = parseInt(endRaw.trim(), 10);

  if (!(0 <= start && start < end && end <= MIN_PER_DAY)) {
    if (end <= start) {
      return {
        ok: false,
        message: `End time must be after start time. You entered start=${start}, end=${end}.`,
      };
    }
    return {
      ok: false,
      message: `Times must satisfy 0 <= start < end <= ${MIN_PER_DAY}. You entered start=${start}, end=${end}.`,
    };
  }

  return { ok: true, start, end };
}

// Layer 2: availability calculation. `start`/`end` are pre-validated integers.
type Code = AvailabilityResult['code'];

type Decision = { available: boolean; code: Code };

function calculateAvailability(
  start: number,
  end: number,
  now: number,
  blocked: boolean,
  bookings: Interval[],
): Decision {
  if (blocked) {
    return { available: false, code: 'ROOM_BLOCKED' };
  }

  if (start <= now) {
    return { available: false, code: 'PAST_START' };
  }

  const duration = end - start;
  if (duration > MAX_DURATION) {
    return { available: false, code: 'TOO_LONG' };
  }

  for (const b of bookings) {
    // Touching endpoints (e.g. 600-660 and 660-720) do NOT overlap.
    if (start < b.end && end > b.start) {
      return { available: false, code: 'OVERLAP' };
    }
  }

  return { available: true, code: 'AVAILABLE' };
}

const CALC_MESSAGES: Record<
  AvailabilityResult['code'],
  (ctx: { start: number; end: number; now: number; bookings: Interval[] }) => string
> = {
  VALIDATION: () => 'Invalid input.',
  ROOM_BLOCKED: () => 'Room 301 is currently blocked and cannot be booked.',
  PAST_START: ({ start, now }) =>
    `Start time must be strictly after the current time (now=${minutesToHHMM(now)} / ${now}). Start=${minutesToHHMM(start)} (${start}) is not allowed.`,
  TOO_LONG: ({ start, end }) => {
    const duration = end - start;
    return `Duration is ${duration} minutes, which exceeds the ${MAX_DURATION}-minute maximum. Please reduce the booking duration to ${MAX_DURATION} minutes or less.`;
  },
  OVERLAP: ({ start, end, bookings }) => {
    const b = bookings.find((x) => start < x.end && end > x.start);
    return `Overlaps existing booking ${minutesToHHMM(b!.start)}-${minutesToHHMM(b!.end)}.`;
  },
  AVAILABLE: () => 'Room 301 is free for the requested time.',
};

export function checkAvailability(input: AvailabilityInput): AvailabilityResult {
  const { startRaw, endRaw, now, blocked, bookings } = input;

  const parsed = parseRange(startRaw, endRaw);
  if (!parsed.ok) {
    return { available: false, code: 'VALIDATION', message: parsed.message };
  }

  const decision = calculateAvailability(
    parsed.start,
    parsed.end,
    now,
    blocked,
    bookings,
  );

  const message = CALC_MESSAGES[decision.code]({
    start: parsed.start,
    end: parsed.end,
    now,
    bookings,
  });

  return { ...decision, message };
}

// The eight spec test cases (T1-T8), executable from the UI panel and Vitest.
export type SpecCase = {
  id: string;
  name: string;
  input: Omit<AvailabilityInput, 'now' | 'bookings'> & { now?: number; bookings?: Interval[] };
  expected: { available: boolean; code: AvailabilityResult['code'] };
};

// T8 inspects the fixture after the run; it is checked in runSpecSuite.
export const SPEC_CASES: SpecCase[] = [
  {
    id: 'T1',
    name: 'Valid free interval',
    input: { startRaw: '660', endRaw: '720', blocked: false },
    expected: { available: true, code: 'AVAILABLE' },
  },
  {
    id: 'T2',
    name: 'Overlapping booking',
    input: { startRaw: '630', endRaw: '690', blocked: false },
    expected: { available: false, code: 'OVERLAP' },
  },
  {
    id: 'T3',
    name: 'Blocked room',
    input: { startRaw: '660', endRaw: '720', blocked: true },
    expected: { available: false, code: 'ROOM_BLOCKED' },
  },
  {
    id: 'T4',
    name: 'Duration of 0 minutes',
    input: { startRaw: '660', endRaw: '660', blocked: false },
    expected: { available: false, code: 'VALIDATION' },
  },
  {
    id: 'T5',
    name: 'Duration of 121 minutes',
    input: { startRaw: '660', endRaw: '781', blocked: false },
    expected: { available: false, code: 'TOO_LONG' },
  },
  {
    id: 'T6',
    name: 'Past start time',
    input: { startRaw: '480', endRaw: '540', blocked: false },
    expected: { available: false, code: 'PAST_START' },
  },
  {
    id: 'T7',
    name: 'Adjacent non-overlapping interval',
    input: { startRaw: '660', endRaw: '720', blocked: false },
    expected: { available: true, code: 'AVAILABLE' },
  },
];

export type SpecResult = SpecCase & {
  actual: { available: boolean; code: AvailabilityResult['code'] };
  passed: boolean;
  message: string;
};

function snapshotBookings(bookings: Interval[]): string {
  return JSON.stringify(bookings);
}

export function runSpecSuite(): SpecResult[] {
  const before = snapshotBookings(FIXED_BOOKINGS);

  const results = SPEC_CASES.map((c) => {
    const result = checkAvailability({
      startRaw: c.input.startRaw,
      endRaw: c.input.endRaw,
      now: c.input.now ?? FIXED_NOW,
      blocked: c.input.blocked,
      bookings: c.input.bookings ?? FIXED_BOOKINGS,
    });
    const actual = { available: result.available, code: result.code };
    return {
      ...c,
      actual,
      passed:
        actual.available === c.expected.available &&
        actual.code === c.expected.code,
      message: result.message,
    };
  });

  // T8: the fixture must be unchanged after all checks ran.
  const t8Passed = snapshotBookings(FIXED_BOOKINGS) === before;
  results.push({
    id: 'T8',
    name: 'Existing booking data remains unchanged after checks',
    input: { startRaw: '-', endRaw: '-', blocked: false },
    expected: { available: true, code: 'AVAILABLE' },
    actual: { available: t8Passed, code: 'AVAILABLE' },
    passed: t8Passed,
    message: t8Passed
      ? `Fixture unchanged: ${JSON.stringify(FIXED_BOOKINGS)}`
      : 'Fixture was mutated during the run.',
  });

  return results;
}
