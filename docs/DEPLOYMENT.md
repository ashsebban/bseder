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
`BETA_GOOGLE_RECOVERY_EMAIL`. Optional: `MAPBOX_ACCESS_TOKEN` (live drive
times on the Shuls page), `RESEND_API_KEY` (email).

## Rolling back

In Railway, open the service's Deployments tab, pick the last good deployment
and choose Rollback. Then fix the problem on `main` with a new commit.
