# Workflow and data pipeline tests

Playwright runs against the production Next.js server and an isolated MySQL 8
database. Tests use real credential sign-in and assert browser behavior, API
responses, database rows, and fresh-browser reads. Test accounts use unique
`example.test` addresses.

| Workflow | Checks |
| --- | --- |
| Accounts | Signup, onboarding, profile edits, deletion and invalidated access |
| Password reset | Expired tokens, valid reset, token reuse and new-password login |
| Goals | Metadata, hierarchy, active days, exclusions, milestone removal, edit, delete/restore |
| Isolation | Foreign goal/milestone/assignment IDs rejected; built-in goals independent per account |
| Planner | Multiple same-day sessions, partial completion, generated occurrences, skip, reschedule and location/group metadata |
| Atomic sync | Goals and assignments commit together or both roll back; changed-account snapshots rejected |
| Browser sync | Delayed/failed hydration preserves server data; stale deleted/completed records cannot override server state |
| Progress | Binary completion/undo and numeric edits persist through navigation and fresh browsers |
| Preferences | Server wins stale cache; coordinates, timezone, time format and missed behavior persist |
| Shuls | Minyan schedule and location commit before success and remain visible on another device |

Unit tests cover the supporting transforms, parsing, timezone lookup, session
actions, queue ordering/retry, and failed provider requests.

## Run locally

```sh
docker run --rm -d --name bseder-e2e-mysql \
  -p 127.0.0.1:33306:3306 -e MYSQL_ROOT_PASSWORD=e2e-root-password \
  -e MYSQL_DATABASE=bseder_e2e -e MYSQL_USER=bseder -e MYSQL_PASSWORD=e2e-password mysql:8.0
export DATABASE_URL='mysql://bseder:e2e-password@127.0.0.1:33306/bseder_e2e'
npm ci
npx playwright install chromium
npm run build
npm run test:e2e
docker stop bseder-e2e-mysql
```

Wait until MySQL accepts connections. The test command checks for a local
`*_e2e` database before applying migrations. Records remain in that disposable
database until it is removed. Failures retain screenshots/traces under
`test-results/` and an HTML report under `playwright-report/`; CI uploads them.

## Boundaries

The Shuls search, map/weather and ZIP lookup responses are deterministic browser
fixtures; the application APIs and database writes after those boundaries are
real. Live external provider availability, Google OAuth and actual email
delivery are not exercised. Mail success/failure has mocked provider tests.
Full snapshots do not perform revision-based merging of simultaneous device
edits or existing-record offline conflicts. Long-distance Shuls search timezone
estimation needs separate DST/midnight coverage.
