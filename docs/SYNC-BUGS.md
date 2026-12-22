# Planner sync: known bugs (found 2026-12-22)

Found while checking PR #1's claims against `main`. Each one was reproduced in a browser
against the production build and a test database, unless marked otherwise. Delete each
entry once it is fixed, and this file once they all are.

## 1. The planner overwrites the server with stale data (fix first)

`src/features/calendar/hooks/use-calendar-data.ts` sends the planner's whole goal and session
lists to `PUT /api/goals` and `/api/assignments`:

- 2 seconds after loading and after any change,
- whenever the tab is hidden (`visibilitychange`), which includes switching apps on a phone,
- on `beforeunload` (`sendBeacon`).

None of these send `X-Sync-Revision`, so the server's stale-write check never applies.
Reproduced: the phone has the planner open, the laptop adds a goal, the phone switches away,
and the laptop's goal is deleted. Anything added or changed on another device while a planner
tab is open is at risk.

Fix: save the way `src/features/goals/hooks/use-goals-sync.ts` already does. Send the revision
stamp, send only snapshots that changed since the last acknowledged save, flush only unsaved
changes when the tab is hidden, and on a 409 show the sync error and reload from the server.
No database change. Write browser tests for switching away, reloading, closing and two devices
first, and see them fail on the current code.

## 2. A second same-day session is refused, silently

On a phone, "Plan a goal" → "Add more" on a goal with a number target puts a second session
on the same day. The server refuses the whole snapshot ("Two assignments for the same goal and
day", from `@@unique([goalId, date])`), and no error is shown. If both taps come within about
a second, neither session is saved. Failing test: `e2e/planner-sessions.test.mjs`.

Fix: decide whether two same-day sessions are allowed. If yes, drop the unique constraint
(a migration) and let `planAssignmentRows` accept them. If no, stop the UI from offering
"Add more" for the same day.

## 3. Dragging a recurring item onto the timeline isn't saved (from reading the code)

`setScheduledTime` keeps the temporary `generated:` id; the browser treats the row as worth
saving, but `app/api/assignments/route.ts` skips every `generated:` id. Give the row a real id
when it is scheduled.

## 4. An added minyan stays on the device, and loses its shul

`src/features/shuls/lib/add-minyan-to-calendar.ts` only writes browser storage. Nothing reaches
the server until the planner is opened on that device, and `location` (shul name and address)
has no database column, so it is dropped even then.

## 5. A custom location (ZIP / My location) isn't saved to the account

`customLocation` and `missedBehavior` aren't in `toPersistedCalendarPreferences` and have no
columns. On a new device the location resolves to nothing, so there are no zmanim.

## Minor

- A malformed goals snapshot returns 500 instead of 400. Nothing is lost.
- Onboarding starter goals probably stay in the browser until the planner first saves. Not
  tested, because the sign-up screens have changed since PR #1.

## Already fixed on `main` (PR #1's tests pass)

Empty save before loading; failed loading overwriting data; a deleted goal coming back from
the cache; a stale completion redoing a reopening; completion and undo; profile edits and
account deletion; goal details and milestones; soft delete and restore. Cross-account
overwrites aren't possible (IDs are scoped per account; tested).

## PR #1

Don't merge it. It is 121 commits behind `main`, with about 48 conflicts in 20 files. Close it
once the bugs above are fixed.
