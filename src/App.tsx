import { useMemo, useState } from 'react';
import {
  DoorClosed,
  Clock,
  CheckCircle2,
  XCircle,
  Lock,
  Unlock,
  ListChecks,
  Play,
} from '@/components/icons';
import {
  checkAvailability,
  minutesToHHMM,
  runSpecSuite,
  type SpecResult,
  FIXED_NOW,
  FIXED_BOOKINGS,
  MAX_DURATION,
  MIN_PER_DAY,
} from '@/utils/availability';

function App() {
  const [startRaw, setStartRaw] = useState('');
  const [endRaw, setEndRaw] = useState('');
  const [blocked, setBlocked] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [specResults, setSpecResults] = useState<SpecResult[] | null>(null);

  const result = useMemo(
    () =>
      checkAvailability({
        startRaw,
        endRaw,
        now: FIXED_NOW,
        blocked,
        bookings: FIXED_BOOKINGS,
      }),
    [startRaw, endRaw, blocked],
  );

  const showResult = submitted;
  const allPassed = specResults?.every((r) => r.passed) ?? false;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto w-full max-w-md px-4 py-8 sm:py-12">
        <header className="mb-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-600 text-white shadow-sm">
              <DoorClosed className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-semibold leading-tight tracking-tight">
                Room Availability Checker
              </h1>
              <p className="text-sm text-slate-500">Smart Campus · Room 301</p>
            </div>
          </div>
        </header>

        {/* Status cards */}
        <section className="mb-6 grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
            <div className="flex items-center gap-2 text-slate-500">
              <Clock className="h-4 w-4" />
              <span className="text-xs font-medium uppercase tracking-wide">Now</span>
            </div>
            <p className="mt-1 text-lg font-semibold tabular-nums">
              {minutesToHHMM(FIXED_NOW)}
            </p>
          </div>

          <div
            className={`rounded-xl border p-3 shadow-sm transition-colors ${
              blocked
                ? 'border-rose-200 bg-rose-50'
                : 'border-emerald-200 bg-emerald-50'
            }`}
          >
            <div
              className={`flex items-center gap-2 ${
                blocked ? 'text-rose-600' : 'text-emerald-600'
              }`}
            >
              {blocked ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4" />}
              <span className="text-xs font-medium uppercase tracking-wide">Room state</span>
            </div>
            <p
              className={`mt-1 text-lg font-semibold ${
                blocked ? 'text-rose-700' : 'text-emerald-700'
              }`}
            >
              {blocked ? 'Blocked' : 'Open'}
            </p>
          </div>
        </section>

        {/* Existing bookings (read-only) */}
        <section className="mb-6 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="mb-3 flex items-center gap-2 text-slate-700">
            <ListChecks className="h-4 w-4 text-slate-500" />
            <h2 className="text-sm font-semibold">Existing bookings (read-only)</h2>
          </div>
          <ul className="space-y-2">
            {FIXED_BOOKINGS.map((b, i) => (
              <li
                key={i}
                className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm tabular-nums"
              >
                <span className="text-slate-500">Booking {i + 1}</span>
                <span className="font-medium text-slate-800">
                  {minutesToHHMM(b.start)}–{minutesToHHMM(b.end)}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-slate-400">
            This list is fixed and cannot be modified from this page.
          </p>
        </section>

        {/* Form */}
        <section className="mb-6 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSubmitted(true);
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-slate-600">
                  Start (min after midnight)
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={startRaw}
                  onChange={(e) => {
                    setStartRaw(e.target.value);
                    setSubmitted(false);
                  }}
                  placeholder="e.g. 660"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-slate-600">
                  End (min after midnight)
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={endRaw}
                  onChange={(e) => {
                    setEndRaw(e.target.value);
                    setSubmitted(false);
                  }}
                  placeholder="e.g. 720"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                />
              </label>
            </div>

            <p className="text-xs text-slate-400">
              Times are integer minutes (0–{MIN_PER_DAY}). Max duration {MAX_DURATION} min.
              Start must be strictly after now ({minutesToHHMM(FIXED_NOW)}).
            </p>

            <label className="flex cursor-pointer items-center gap-2 rounded-lg bg-slate-50 px-3 py-2">
              <input
                type="checkbox"
                checked={blocked}
                onChange={(e) => {
                  setBlocked(e.target.checked);
                  setSubmitted(false);
                }}
                className="h-4 w-4 rounded border-slate-300 text-rose-600 focus:ring-rose-200"
              />
              <span className="text-sm text-slate-700">Room blocked</span>
            </label>

            <button
              type="submit"
              className="w-full rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-200"
            >
              Check availability
            </button>
          </form>
        </section>

        {/* Result */}
        {showResult && (
          <section
            className={`mb-6 rounded-xl border p-4 shadow-sm transition-colors ${
              result.available
                ? 'border-emerald-200 bg-emerald-50'
                : 'border-rose-200 bg-rose-50'
            }`}
          >
            <div className="flex items-start gap-3">
              {result.available ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 flex-shrink-0 text-emerald-600" />
              ) : (
                <XCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-rose-600" />
              )}
              <div className="min-w-0">
                <p
                  className={`text-base font-semibold ${
                    result.available ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  {result.available ? 'Available' : 'Unavailable'}
                </p>
                <p
                  className={`mt-1 text-sm break-words ${
                    result.available ? 'text-emerald-700/90' : 'text-rose-700/90'
                  }`}
                >
                  {result.message}
                </p>
              </div>
            </div>
          </section>
        )}

        {/* Test Results panel (Practice #12) */}
        <section className="mb-6 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-slate-700">
              <Play className="h-4 w-4 text-slate-500" />
              <h2 className="text-sm font-semibold">Test Results (T1–T8)</h2>
            </div>
            <button
              type="button"
              onClick={() => setSpecResults(runSpecSuite())}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-sky-100"
            >
              Run tests
            </button>
          </div>

          {specResults && (
            <>
              <p
                className={`mt-3 rounded-lg px-3 py-2 text-sm font-semibold ${
                  allPassed
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-rose-50 text-rose-700'
                }`}
              >
                {allPassed
                  ? 'All tests passed'
                  : 'Some tests failed — see details below'}
              </p>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="text-slate-500">
                      <th className="py-1.5 pr-2 font-medium">ID</th>
                      <th className="py-1.5 pr-2 font-medium">Case</th>
                      <th className="py-1.5 pr-2 font-medium">Expected</th>
                      <th className="py-1.5 pr-2 font-medium">Actual</th>
                      <th className="py-1.5 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="tabular-nums">
                    {specResults.map((r) => (
                      <tr key={r.id} className="border-t border-slate-100">
                        <td className="py-1.5 pr-2 font-medium text-slate-800">{r.id}</td>
                        <td className="py-1.5 pr-2 text-slate-700">{r.name}</td>
                        <td className="py-1.5 pr-2 text-slate-500">
                          {r.expected.available ? 'Available' : 'Unavailable'} ·{' '}
                          {r.expected.code}
                        </td>
                        <td className="py-1.5 pr-2 text-slate-500">
                          {r.actual.available ? 'Available' : 'Unavailable'} ·{' '}
                          {r.actual.code}
                        </td>
                        <td
                          className={`py-1.5 font-semibold ${
                            r.passed ? 'text-emerald-600' : 'text-rose-600'
                          }`}
                        >
                          {r.passed ? 'PASS' : 'FAIL'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
          <p className="mt-3 text-xs text-slate-400">
            Runs the same deterministic rules used by the form above, in this browser.
          </p>
        </section>

        <footer className="mt-8 text-center text-xs text-slate-400">
          Fictional data · availability check only · no bookings are created
        </footer>
      </div>
    </div>
  );
}

export default App;
