# Practice #12 — Compare Code-based and Low-code Solutions

Smart Campus Room Availability Checker. This document maps the existing
code-based implementation to the requirements of Software Engineering
Practice #12 so the same functionality can be reproduced in a low-code tool
such as Appsmith.

## User story

As a student, I want to check whether Room 301 is free for a requested time
slot, so that I know whether I can use the room before planning a study
session. The room has fixed fictional opening data: a known "now" time and a
read-only list of existing bookings. The checker tells me Available or
Unavailable with an understandable reason, and never modifies any booking.

## Acceptance criteria

- **AC1** — Start time must be in the future (strictly after the fixed "now",
  09:00 / minute 540).
- **AC2** — Duration must be greater than zero and at most 120 minutes.
- **AC3** — Overlapping bookings must return Unavailable. Touching endpoints
  (e.g. 10:00-11:00 and 11:00-12:00) are NOT overlaps.
- **AC4** — A blocked room must return Unavailable.
- **AC5** — Display a clear availability decision without modifying existing
  bookings.
- **AC6** — Invalid input must receive understandable feedback.

## Input and output contract

Input (all plain values, no objects required):

| Field       | Type    | Meaning                                   |
| ----------- | ------- | ----------------------------------------- |
| `startRaw`  | string  | Start time in integer minutes after midnight, e.g. `"600"` for 10:00 |
| `endRaw`    | string  | End time in integer minutes after midnight |
| `now`       | number  | Current time in minutes (fixed at 540)     |
| `blocked`   | boolean | Whether the room is blocked                |
| `bookings`  | list    | Existing bookings, each `{ start, end }` in minutes |

Output — one object with three fields:

| Field       | Type    | Values |
| ----------- | ------- | ------ |
| `available` | boolean | The decision |
| `code`      | string  | `AVAILABLE`, `VALIDATION`, `PAST_START`, `TOO_LONG`, `OVERLAP`, `ROOM_BLOCKED` |
| `message`   | string  | The visible feedback sentence |

Rule order matters and is identical to what a low-code implementation should
follow: blocked room first (AC4), then input validation (AC6), then past
start (AC1), then duration (AC2), then overlap (AC3), then available.

## Existing fictional booking data

- Now: `540` minutes = 09:00
- Existing bookings (read-only, never mutated):
  - Booking 1: `600-660` minutes = 10:00-11:00

## Eight-case test results

Real execution: `npm test` (Vitest) and the on-page Test Results panel run
the identical `runSpecSuite()` function. Results from the latest run — 8/8
PASS (25/25 tests in the full suite).

| ID  | Case | Expected | Actual | Status | Observed message |
| --- | ---- | -------- | ------ | ------ | ---------------- |
| T1  | Valid free interval | Available · AVAILABLE | Available · AVAILABLE | PASS | Room 301 is free for the requested time. |
| T2  | Overlapping booking | Unavailable · OVERLAP | Unavailable · OVERLAP | PASS | Overlaps existing booking 10:00-11:00. |
| T3  | Blocked room | Unavailable · ROOM_BLOCKED | Unavailable · ROOM_BLOCKED | PASS | Room 301 is currently blocked and cannot be booked. |
| T4  | Duration of 0 minutes | Unavailable · VALIDATION | Unavailable · VALIDATION | PASS | End time must be after start time. You entered start=660, end=660. |
| T5  | Duration of 121 minutes | Unavailable · TOO_LONG | Unavailable · TOO_LONG | PASS | Duration is 121 minutes, which exceeds the 120-minute maximum. |
| T6  | Past start time | Unavailable · PAST_START | Unavailable · PAST_START | PASS | Start time must be strictly after the current time (now=09:00 / 540). Start=08:00 (480) is not allowed. |
| T7  | Adjacent non-overlapping interval | Available · AVAILABLE | Available · AVAILABLE | PASS | Room 301 is free for the requested time. |
| T8  | Existing booking data remains unchanged after checks | unchanged fixture | unchanged fixture | PASS | Fixture unchanged: `[{"start":600,"end":660}]` |

Case inputs (minutes): T1 660-720; T2 630-690; T3 660-720 with room blocked;
T4 660-660; T5 660-781; T6 480-540; T7 660-720 after booking 1 (touches its
end); T8 snapshot of the fixture before and after running T1-T7.

## Security checklist

- [x] All user inputs validated. Start/end must be integer strings; parsed
      with a strict `/^-?\d+$/` check before any arithmetic.
- [x] No unsafe HTML rendering. The UI renders strings as React text nodes
      only; no `dangerouslySetInnerHTML`, no `eval`, no inline HTML.
- [x] No secrets or API keys exposed. The app is fully client-side with no
      network calls; nothing is sent anywhere.
- [x] Dependencies reviewed. Runtime dependencies are React, React DOM, and
      the icon set in `src/components/icons.tsx`; `npm audit` reports known
      advisories in transitive dev dependencies only (Vite tooling), none
      reachable from the deployed app bundle.
- [x] No authentication, payments, or production database, per the practice
      constraints.

## Implementation details

Three layers, one file per concern, so each can be re-implemented 1:1 in a
low-code tool:

1. **Input validation** — `parseRange` in `src/utils/availability.ts`
   (AC6). Pure; returns either a parse error message or the two integers.
2. **Availability calculation** — `calculateAvailability` in the same file
   (AC1-AC4). Pure; takes pre-validated integers plus `now`, `blocked`,
   `bookings`; returns `{ available, code }`. Never mutates `bookings`.
3. **Presentation** — `src/App.tsx`. React page that renders the status
   cards, the read-only booking list, the form, the decision panel, and the
   Test Results panel. Messages come only from the pure module's `message`
   field, rendered as text.

`runSpecSuite` in the pure module drives the on-page Test Results panel;
`src/App.test.ts` drives Vitest. Both execute the same eight cases, so the
panel shows real results, not canned text.

### Code-based vs low-code comparison (what to port to Appsmith)

| Concern | Code-based (this repo) | Low-code equivalent (Appsmith) |
| --- | --- | --- |
| Validation | `parseRange` function | JS object or inline expressions in widget validators |
| Rules | `calculateAvailability` function | JS object function returning `{ available, code }` |
| Fixture | `FIXED_BOOKINGS` constant | Fixed array literal or a read-only table widget |
| Decision UI | React result panel | Text widget bound to the JS function's `message` |
| Test panel | `runSpecSuite` + table widget | JS function looping the eight cases into a table widget |

The rules are deterministic (fixed `now`, no Date.now(), no randomness), so
the same eight cases produce the same eight results in either environment.

## Known limitations

- One room only, with a hard-coded name in messages.
- `now` is fixed at 09:00 for reproducibility; real time is not used.
- Bookings cannot be created, edited, or persisted; the fixture is read-only.
- Times are minutes after midnight only; no date support, no overnight spans
  past 24:00 (`end` must be at most 1440).
- The Test Results panel and Vitest cover the same eight cases; browser
  rendering of the panel itself is not covered by automated tests.
