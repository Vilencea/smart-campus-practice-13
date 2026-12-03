# Smart Campus Room Availability Checker

Software Engineering Practice #13

## Description
A room availability checker using fictional booking data.

## Technologies
- React
- TypeScript
- Vite
- Vitest

## Installation
npm ci
npm run dev

## Testing
npm test
npm run typecheck
npm run build

## Baseline Results
- Unit tests: 25/25 passed
- TypeScript: passed
- Production build: passed

## Booking Rules
- Start time must be in the future.
- Duration must be between 1 and 120 minutes.
- Overlapping bookings are unavailable.
- Blocked rooms are unavailable.
- Existing bookings remain unchanged.