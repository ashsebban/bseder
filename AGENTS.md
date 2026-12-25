<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Page design rules

Before adding or changing a page, a + button, a sheet or a top bar, read `docs/DESIGN.md`.

## Daily quotes

Before adding or changing a quote, read `docs/QUOTES.md`.

## Theme design rules

Themes should stay lightweight. Each one is a folder in `src/themes/` with a short form, `theme.ts`, and its pictures in `public/themes/<name>/` (see Adding a theme in `docs/DESIGN.md`). Themes not moved yet have six colors in `src/features/settings/content/themes.ts`, CSS in `app/*.css`, and sometimes an animated scene in `src/components/layout/*-scene.tsx`. Move one when you work on it.

- **Replace, don't layer.** When a theme's art or colours change, edit or delete the old rule and file in the same change. Do not add a newer "final" rule further down that overrides the old one, and do not use `!important` to win against an older rule of the same theme. Old layers keep showing through: during loading, in the picker, or in the other mode.
- **One picture per theme and mode.** The header placeholder, the animated scene (if any) and the picker tile must show the same design. If a theme has a scene, its CSS placeholder points at the scene's own file, so the swap from placeholder to scene is invisible (see `app/lichter.css`).
- **Dark mode uses dark art**, and light mode uses light art.
- **Delete what nothing shows.** Remove an art file once no rule references it, unless a generator in `scripts/themes/` reads it as source art.
- **Check by looking, not only by diffing.** Run `npm run themes:sheet` (see `scripts/themes/contact-sheet.mjs`) before and after a theme change, and look at the theme in both modes: every stage while loading, the settled header and the picker tile. A test that checks "nothing changed" also keeps existing mistakes.

## Sign-in changes

When changing sign-in, passwords, sessions, rate limits or settings saving (`src/lib/auth*.ts`, `src/lib/password-version.ts`, `src/features/auth/`, `src/features/settings/actions/`), run the browser tests in `e2e/` (setup steps at the top of `e2e/auth.test.mjs`); they also run on every pull request. If a change means a test must change, say why in the pull request rather than loosening the test.
