# Deployment

B'Seder runs on Railway: project `pure-achievement`, service `beseder-beta`,
environment `production`, region us-west2.
Live URL: https://beseder-beta-production.up.railway.app

## How a deploy happens

Railway watches one GitHub branch. Every push to that branch builds and, if the
build passes, replaces the live app. **That branch should be `main`.** Work on a
separate branch, open a pull request, and merge it into `main` to ship.

Steps Railway runs (set in the Railway dashboard, service Settings):

| Step | Command | What it is for |
|---|---|---|
| Build | `npm ci && npx --no-install prisma generate && npm audit --audit-level=high && npm run typecheck && npm run test:unit && npm run build` | Installs, checks types, runs tests and builds. Any failure stops the deploy, so broken code never goes live. |
| Pre-deploy | `npx --no-install prisma migrate deploy` | Applies database migrations before the new version starts. |
| Start | `npm run start` | Runs the app. |
| Health check | `GET /api/health` (180 s timeout) | Railway only switches traffic once the database answers and required settings exist. |

GitHub Actions (`.github/workflows/security-checks.yml`) runs the same checks on
every pull request, so problems show up before merging.

## Settings the app needs

Set as Railway variables on the service: `DATABASE_URL`, `AUTH_SECRET`,
`AUTH_URL`/`NEXTAUTH_URL`, `AUTH_TRUST_HOST`, `AUTH_GOOGLE_ID`,
`AUTH_GOOGLE_SECRET`, `BETA_INVITE_ONLY`, `BETA_INVITE_CODE`,
`BETA_GOOGLE_RECOVERY_EMAIL`. `ADMIN_EMAIL` makes that person an admin the next time they sign in
with Google (removing it later doesn't undo that). Optional: `MAPBOX_ACCESS_TOKEN` (live drive
times on the Shuls page), `RESEND_API_KEY` (email),
`SHULGO_API_KEY` (minyan times from ShulGo; without it the app uses GoDaven),
`MIKVAH_SEARCH_URL` and `MIKVAH_DETAILS_URL` (mikvah.org’s directory; private, see `docs/MIKVAHS.md`; without them the app
shows only our own list) and `MIKVAH_DIRECTORY_OPEN` (`yes` shows it to everyone, not just admins),
`GOOGLE_CALENDAR_CLIENT_ID` and `GOOGLE_CALENDAR_CLIENT_SECRET` (showing people their Google
events; without them the app doesn't offer it).

Google Calendar uses its own Google Cloud project, not the one for Google sign-in: until Google
verifies an app that reads calendars it is limited to 100 people, and using that up can switch off
sign-in for the whole project. Its redirect address is `<site>/api/google-calendar/callback`, and
its scopes are `calendar.events.readonly` and `calendar.calendarlist.readonly`, plus
`calendar.app.created` for people who turn on copying their plans to Google. That one only reaches
calendars Beseder made. Copying is one way: nothing in that calendar is read back into the planner.

## Sign-in protections

- Sign-in, sign-up and password-reset attempts are limited per account and per visitor IP
  address (`src/lib/auth-rate-policy.ts`). There is no app-wide limit, so one person sending
  many wrong passwords can't lock everyone out. The IP comes from Railway's `X-Real-IP`
  header; if the app ever moves off Railway, check the new host sets it (or `X-Forwarded-For`).
- Changing or resetting a password signs out every other device. Each user has a
  `passwordVersion`; a login made before the latest change is refused.

## Watching how it's doing

Admin → **Usage** shows people, app calls, outside services against their free limits, the database's size and the server.
Admin → **Reviews** has one prompt for having any AI review the code, and every score so far. What it asks is in
`src/features/admin/content/review-areas.ts` and `src/features/admin/lib/review-prompt.ts`.
Admin → **Logs** lists crashes, at most one an hour for each kind. The full message is in Railway's logs.

- The counts are ours, in the `usage_counts` table: one row for each day and thing counted, kept 400 days.
  `src/features/usage/server/counter.ts` adds them up in memory and saves every 10 seconds, so a restart can lose a few seconds.
- They are totals, without who, and nothing about the Mikvahs page. The privacy page promises both.
- A new API route is counted if it uses `withApiHandler`. Give it a name in `src/features/usage/lib/names.ts`,
  where the outside services and their limits are too.
- Railway shows processor, memory, disk, cost and every request.

## When shul times are missing

Times come from ShulGo, and from GoDaven when ShulGo can't answer. Admin → Usage → Services shows both.

- **ShulGo sends a web page instead of times.** In December 2026 this happened on 6 of the servers Railway gave us and
  never on the others: a server either always got it or never did. Each deploy starts a new server, usually with another
  outgoing address, so it seems to depend on the address. `ShulGo unavailable` in the logs says what the page was.
  Never redeploy to get around it. The fix is asking ShulGo to let our key through, or an outgoing address that
  stays the same (Railway's Pro plan).
- **GoDaven times out.** It isn't an official API, so asking for their OK is in Admin → To do. Go easy on it: four requests
  at once for the whole app, and the list of shuls is kept for a week (`src/features/shuls/lib/godaven.ts`).

## Database backups

The live database is the `MySQL-2EPr` service (schema `beseder_beta`).
Railway's built-in backups need the Pro plan, so a small Railway Function,
`db-backup`, does it instead:

- Runs every day at 10:17 UTC (about 2 am Pacific).
- Saves a compressed SQL copy of every table to the `db-backups` bucket as
  `daily/YYYY-MM-DD.sql.gz`, with a `.json` file listing row counts.
- Keeps daily copies 30 days, and the copy from the 1st of each month for a year.
- Costs effectively nothing: the files are a few KB and bucket storage is
  $0.015 per GB per month.
- `archive/old-mysql-2026-12-17.sql.gz` is a permanent copy of the original
  `MySQL` database from before the app moved to `MySQL-2EPr`.

To check it ran: Railway → `db-backup` → Logs should end with
`backup finished`. To run it now: `db-backup` → Run now.

To restore: download the file from the bucket (Railway → `db-backups` → Files),
then `gunzip -c FILE.sql.gz | mysql -h HOST -P PORT -u USER -p`. Restore into a
new database first and check it before replacing anything.

## Rolling back

In Railway, open the service's Deployments tab, pick the last good deployment
and choose Rollback. Then fix the problem on `main` with a new commit.
