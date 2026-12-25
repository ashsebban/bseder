# How Beseder's pages work

Every page follows these, so that learning one teaches you the rest. Calendar and Goals follow them
now. Shuls, Mikvahs, Shabbos, Settings and Admin are next.

## What stays while you scroll (phones)

- One slim bar at the top says **where you are**, with the control you'd need while scrolling. Use
  `PageBar` (`src/components/ui/page-bar.tsx`), and `pageBar` on `AppNav` so the logo scrolls away.
- The tabs at the bottom always stay. Everything else scrolls.

| Page | In the bar |
|---|---|
| Calendar | The date, and back / Today / next |
| Goals | My goals / Progress |
| Shuls | The day and the tefillah |
| Shabbos | Candle lighting |
| Others | The page's name |

## Adding things

- **+** (`AddButton`) means "add something of mine". Only Calendar and Goals have it, always bottom right.
- **Tap an item** to give it a time or change it. That is never under the +.
- **Add to calendar** is only for something found elsewhere in the app, such as a minyan.
- Lists with their own box to type in, such as Shabbos shopping, say **Add**.
- "New" is for making something. Don't also use "Create".

## Look

- Page title: `text-xl font-bold`, `md:text-2xl`. Section title: `text-sm` or `text-base`, bold.
- Nothing smaller than 11px. 11px is for labels in tight grids; text people read is `text-sm` or more.
- Corners: `rounded-lg` for things you tap or type in, `rounded-2xl` for cards and sheets,
  `rounded-full` for pills and round things.
- Choosing between views of a page: `SegmentedTabs`. The theme draws the chosen one.
- Colors that only decorate or tell things apart follow the theme: `brand-soft` with `text-brand`, and
  `accent-soft` with `text-accent`. `warning`, amber and orange don't change with the theme, so they are
  only for something that needs attention.
- One filled `bg-brand` button for each thing being asked. Others are `secondary` or plain.
- Sheets: `ResponsiveDialog`. The grey background is `bg-surfaceMuted`; `bg-surface-muted` does nothing.
- Anything you tap is at least 44px tall on a phone (`min-h-11`).
