# Daily quotes

The list is `src/features/quotes/content/quotes.ts`. Everyone sees the same quote on the same day, and
each comes up once before any repeats. Fridays use the ones marked `friday`.

## Tags

An admin tags each quote on the admin page, under Quotes. The tags are in the database.

- **Unreviewed:** new, or its words changed since it was approved. Nobody sees it.
- **Reviewed:** an admin read it. People see it.
- **Confirmed:** a rabbi read it, and we keep his name. People see it.
- **Not using:** nobody sees it.

## Rules

- **Open the source and read it.** Quote sites credit things to famous people who never said them. Use
  a page that shows the text itself, or for modern people the book, date or interview.
- **Plain English, but only what it says.** Never cut a quote in a way that changes it. Stories are
  retold short, with nothing made up.
- **Our line (`note`) never explains what the quote means and never tells people what to do.** It is a
  joke, a question, or a small fact. If it explains, it has to come from someone: put his name in
  `noteBy`. A strong quote needs no line at all.
- **Life, not politics,** for modern Israeli voices.
- `voices` says who a quote speaks for, for when the mix follows someone's nusach or theme.
