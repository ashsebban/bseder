# How Beseder's pages work

Every page follows these, so that learning one teaches you the rest.

## What stays while you scroll (phones)

- One slim bar at the top says **where you are**, with the control you'd need while scrolling. Use
  `PageBar` (`src/components/ui/page-bar.tsx`), and `pageBar` on `AppNav` so the logo scrolls away.
- The menu at the bottom always stays: four pages, and **More** for the rest. Everyone has one list of pages, and the first four
  are the menu, so arranging it can't lose a page. It is arranged in one place, `more-sheet.tsx`, which opens from More, from
  Settings, and by holding the menu. A new page goes in `src/lib/nav-tabs.ts` and starts under More.
- Everything else scrolls. The exception is a calendar **day** on phones: its timeline fills the screen and scrolls by itself,
  opening at the current time. Goals, zmanim, the quote and notes are one row of small buttons above it, each opening a
  sheet. A new daily extra goes in that row (`day-tools.tsx`), never in a box above the timeline.

| Page | In the bar |
|---|---|
| Calendar | The date, and back / Today / next |
| Goals | My goals / Progress |
| Shuls | The day and the tefillah |
| Shabbos | Candle lighting |
| Chavrusas | New, or the person's name and a pencil |
| People | New, or the person's name and a pencil |
| Cookbook | New, or the recipe's name |
| Mikvahs | The page's name and the place |
| Settings | The page's name, and back |
| Admin | The page's name, and back. On the overview, refresh. On Usage, the days it covers |
| Others | The page's name |

## Adding things

- **+** (`AddButton`) means "add something of mine". Only Calendar and Goals have it, always bottom right.
- **Tap an item** to give it a time or change it. That is never under the +.
- **Add to calendar** is only for something found elsewhere in the app, such as a minyan.
- Lists with their own box to type in, such as Shabbos shopping, say **Add**.
- After **Add to calendar**, say so with `useCalendarToast` (`src/components/ui/toast.tsx`), so it looks the same everywhere: what, when, and See it.
- "New" is for making something. Don't also use "Create".

## Look

- The header picture stays clear. The logo, the light and dark button and the profile picture are the only things on it on a
  phone. The menu under the profile picture is for the account: Settings, Admin, Sign out. Pages are never in it.
- Holding is a shortcut nobody can see (`useHold`), so there is always another way. Holding the header picture opens the themes,
  which are in Settings too. Holding the light and dark button does the same, and opens the theme builder for an admin.
- For now an admin can try a new logo (`src/features/logos`), from Settings or by tapping the one in the header, with an opening that shrinks into the header. After that, a tap slides the name out from behind the logo and it goes back by itself, so the picture stays clear. Holding the logo opens the choices. The whole opening plays once a day, and after that a short one. Only his eyes and mouth ever move on Rimon, who has no idea he is upside down (`lib/rimon-story.ts`). It takes the colors of the theme and of the header picture behind it, or keeps its own (`lib/logo-colors.ts`, `content/pictures.ts`). It changes only
  their device. When one is chosen, make it `BesederLogo` and delete that folder.
- Page title: `text-xl font-bold`, `md:text-2xl`. Section title: `text-sm` or `text-base`, bold.
- Nothing smaller than 11px. 11px is for labels in tight grids; text people read is `text-sm` or more.
- Corners: `rounded-lg` for things you tap or type in, `rounded-2xl` for cards and sheets,
  `rounded-full` for pills and round things.
- Choosing between views of a page: `SegmentedTabs`. The theme draws the chosen one.
- Colors: see below. Never a fixed one such as `bg-amber-100`, `text-slate-500` or `bg-white`.
- A place, such as a shul or a mikvah: `IconLinks` for directions, call and website, `PlaceButton` for where we're looking, and
  `milesText` for how far.
- The bar at the top: `PageHeader`, with the name, back, and one thing on the right.
- Chavrusas are about two people and a sefer, not attendance. `Pair` is the two of them, `OpenSefer` is where they're holding and what they
  learned last, `SeferCover` and `Shelf` are for what they finished (`src/features/chavrusas/components/sefer.tsx`). Places and titles of
  sefarim are in `font-serif`. Say the place ("9b to 10b"), not only how much. Changing one session is behind a tap, never a row of buttons.
- People (`src/features/people`) is the one place for anybody someone knows: a chavrusa, a guest, a neighbor. Another page that needs people picks
  from it with `useDirectory`, and never keeps a list of its own. What is written on a card is
  only ever shown to the one who wrote it, and says so. The one exception is what a guest can't eat (`toTell`): whoever shares the Shabbos plan sees it.
- Family is two things, kept apart. A household (`Family`) comes together: the people with cards and one number for everyone, so children need no card.
  A relation (`people/lib/relations.ts`) says who someone is, to you or to someone else, and reads right from both cards. A brother is a relation and never
  comes along because of it. What follows from relations is in `people/lib/guesses.ts`. What is true by
  definition, such as in-laws, aunts and cousins, just shows (`kinOf`) and is never saved. What is only likely (my brother's mother is my mother) is offered in
  `GuessSheet`, ticked, and never saved without a tap. Where it could be a stepparent, it asks.
- A swipe to the left on someone in People shows Call, Shabbos and Remove (`components/ui/swipe.tsx`). It is only a shortcut: all of it is on their card too. Guests are chosen by household: one row brings everyone, and under it is who of them is coming.
- A person looks the same on every page: `Face`, with the picture and name from their card. Only your own picture, and accounts in Admin, use `Avatar`.
  Everyone keeps one color, from their name. How many come with them is the small number on the face.
- Choosing people is always `PeoplePicker`, the same sheet on every page, opened from a + in a dashed circle. Never a box on the page to type a name in.
  When it is for several, tapping puts someone on or takes them off right away, and Done only closes it.
- A person in a list is one `PersonRow`: face and name, with nothing under the name. In People, one quiet `Tag` says who they are to you, such as
  Brother, Chavrusa, Super guest or Super host (three times or more). What they are doing this week is on their card. The exceptions are allergies when choosing guests, and two people with one name
  (`whichOne`). The line under a row starts at the name.
- A meal is at home or at someone's house (`host` on the meal). At home it has guests and a menu by course. Out, it has whose house, how to walk there, and
  what to bring. The dishes are the same list either way, so changing where never loses them.
- What you can do with a person or a recipe is one row of up to four `IconLinks` with `tiles`, with at most one filled button above it.
- Tags are in `people/lib/tags.ts`, each with an icon in `tag-icon.tsx`. Show one with `Tag`, and choose them with `Tags`. There are few on
  purpose: how someone knows them, and what a host has to know (`VISIT_TAGS`, shown when planning a meal). Add one only if most people would use it. Some are given by the app
  (`GIVEN_TAGS`), such as Chavrusa, and nobody can add or remove those by hand.
- Icons for people: `ContactRound` is People, `UserPlus` adds a person to something, `Share` sends an invite, `Users` is a group or something
  shared, and `BookOpen` is learning. An invite that was just made is `InviteLink`.
- How many of something: `Stepper`.
- Which ones to show, such as one store: `Chips`.
- The shopping list is one line for each thing: the amount quiet, the thing bold, and what it's for at the end. Its store, its recipe and
  taking it off are in the sheet that opens from its words, never as buttons on every line.
- Things to tick off: `TickList` and `AddBox`. A card: `Card`.
- Days: `dayText`. Times: `formatClockTime`, or `formatTimeInZone` for a zman. Always "4:19pm".
- One filled `bg-brand` button for each thing being asked. Others are `secondary` or plain.
- Sheets: `ResponsiveDialog`. While a phone's keyboard is open, its footer scrolls with the rest and it keeps the box being typed in
  in view. A form with more than a few boxes to type in is a page instead, such as New recipe: phones handle typing
  better there.
- Writing a recipe looks like reading one: both are made of `cookbook/components/recipe-page.tsx`, and `write-on.tsx` has the dashed
  lines to write on. No labels in boxes there. Recipe and cookbook names, and headings in a recipe, are the only
  `font-serif` in the cookbook.
- The covers of the mini cookbooks are pictures, so they keep their colors in every theme, dimmed a little at night. "Matches my theme" is
  painted in the theme's own colors. A new one is a tile in `public/cookbooks` and a line in `cookbook/content/covers.ts`. Keep them charming,
  and keep some that anyone would pick, such as the stripes.
- The lettering on a cookbook's label is one of the four in `covers.ts`, and is used only there. A cookbook's name is at most 32 letters, so
  all of it fits on the label in any of them.
- The cookbook has to work with hundreds of dishes and forty cookbooks. Dishes are in rows that slide sideways (`dish-row.tsx`), and the name of a
  row opens all of it. The arrow back returns to the dish they were looking at, down the page and along the row.
- A pasted recipe is sorted by plain rules (`cookbook/lib/paste.ts`), not by AI. They never fix an amount that could be two things: they point
  it out instead. When one sorts badly, add it to `tests/paste.test.ts` and change the rules until all of them pass.
- Cooking a recipe (`cooking-view.tsx`) covers the whole screen: big words, one step at a time, buttons a floury thumb can hit, and the
  screen stays on. Amounts for more people come from `scale` in `cookbook/lib/ingredient.ts`, which rounds to what can be measured.
- How the cookbook is put together, and what comes next, is in `docs/COOKBOOK.md`.
- A private dish is never in a cookbook other people can see. `cookbook/server/kitchen.ts` enforces it, coming in and going out.
- The grey background is `bg-surfaceMuted`; `bg-surface-muted` does nothing.
- Anything you tap is at least 44px tall on a phone (`min-h-11`).

## Colors

Pages use names. Each theme fills the names in, so a new theme never means changing a page.

**Two colors, two jobs.** The main color is for things you **do**: buttons, tabs, the day you picked, links, the + button.
The second is for things you **know**: the page you are on in the menu, times, progress, done. If it is both, such as a
minyan time you tap to choose, it is something you do.

| For | Use |
| --- | --- |
| Behind everything, cards, quiet areas | `bg-canvas`, `bg-surface`, `bg-surfaceMuted` |
| Words, quieter words | `text-text`, `text-text-muted` |
| Lines and card edges; boxes you type in or tick | `border-line`; `border-line-strong` |
| The main button; other buttons | `bg-brand text-onBrand`; `bg-button2 text-onButton2` |
| Links and icons you tap | `text-brand` |
| Times and other things you read, and their icons | `text-info`, on `bg-info-soft` |
| Things on the schedule | `bg-brand-wash` |
| Holidays on the calendar | `--color-holiday`, in `app/calendar-colors.css` |
| Telling things apart, decoration | `-soft` backgrounds with their words: `brand`, `accent`, `secondary` |
| Done | `bg-success text-onSuccess` for ticks and bars, `bg-success-soft text-success` for labels |
| Due soon; missed, errors, delete | the same with `warning`; the same with `destructive` |
| A progress bar | `ProgressBar` |
| Behind an open sheet | `bg-shade/40` |

`warning` only means something needs attention. For decoration use `accent`.

**A theme is three choices.** Nothing else is allowed, and tests check it.

1. **Palette:** its colors for day and for night. Page, card, text, `main` and `second`.
2. **Layout, 1 to 5:** where the colors go. One color, two colors, colored page, colored cards, or swapped.
3. **Finishes:** how things are painted. `button`, `add` (the color of the +), `shape` (its outline), `fill`, `bar`, `size` (how thick
   bars are), `tick`, `card`, `corners` and `page`.

The layouts and finishes are listed, with what each one does, in `src/themes/menu.ts`. This is all of Avatiach:

```ts
layout: 2, button: "rind", add: "ring", page: "glow",
light: { page: "#FDF0EE", card: "#FFFCFB", text: "#4C1C2A", main: "#C93349", second: "#B5DDA8", glow: "#E2F0D9", bars: "#459A5B" },
dark: { … },
```

- **Don't like how a theme looks?** Change its `layout` number, or one finish. Every palette can be read in every layout.
- **Try it first:** the theme builder, for admins, shows any theme in any layout and finish over the real app, on their own device
  only. Hold the light and dark button, or open it from Admin. "Copy design" gives the line for its form.
  Its Colors tab has the two colors, three sets from the header picture (`src/features/admin/lib/picture-colors.ts`) and the layout, in
  plain words, and Ask Claude copies a
  whole request with the theme, the changes and the files. When a design with other colors is made permanent, put them in the
  palette and look again at what was picked by hand to go with the old ones: shades, `words`, `bars`, `tile` and `adjust`.
- **Want something that isn't on the menu?** Add it to `menu.ts` and `finishes.css`, using the palette's colors, so every theme
  can have it. A theme's own `theme.css` only draws its header picture. It can't style a button, bar, card or checkmark.
- **A blended page:** `blend: ["#A8E8E9", "#E6D9FA", "#F5D6EB"]` in the palette for day or night fades two or three colors into
  each other behind the whole page, as in Galaxy by day. It is off unless a theme has one. Cards stay solid, and words that sit
  right on the page get darker or lighter until they read on every shade of it, which a test checks.
- **Pictures are choices too:** `counter: true` shows `counter.svg`, ten little pictures that fill in over the week. `tip: true`
  puts `tip.svg` at the end of progress bars. `bar: "picture"` repeats `bar-light.svg` and `bar-dark.svg` along them.
  `tick: "picture"` and `page: "picture"` (close together, like wrapping paper) use `tick.svg` and `page.svg`, which `scripts/themes/pictures.mjs` makes from
  `counter.svg`. `pair: true` says two drawings take turns in the counter, such as
  grapes and olives, and adds `picture2` and `both` to checkmarks and the page. `plus: true` says there is an `add.svg`, for `add: "picture"`.
- **Decide on purpose.** Plain is the start, and anything more needs a reason. The reasons are written in `tests/theme-tokens.test.ts`, which
  fails when a theme has one of these without one:
  - **The +** is a soft square, like the other buttons, so it looks like part of the app. It is a circle when the thing is round (fruit, a
    coin, the sun), and a leaf, a blossom or an arch only when that is what the theme is about. It has the main color, because adding is
    something you do. A ring around it is a rim the real thing has: a rind, the setting of a stone.
    It is a drawing when the thing, **seen from above**, has a middle for the sign: the wine in a cup, the pole of an umbrella, the jelly in a
    sufganiyah. Use one only if people know what it is in a second. Never four arms of one color, which is a cross.
  - **A gradient** is light. Metal, flame, water, sky, petals, silk and honey have it. Paint, cloth, stone, bread, leaves and the skin of a
    lemon don't. Only metal shines on a button. Flowers are flat too: their pictures already have all the shades.
  - **Colors come before the picture.** Ask what colors the thing itself has (matza is flour, char and pale dough), check that no other theme
    has that pair already, and only then draw a place that is made of those colors. Many nights are navy or purple, so a new one needs a
    reason to be.
  - **A header has one subject.** One large thing in the middle, finely shaded and with thin outlines, on a table or a runner, and a quiet
    background behind it: hills, or a wall. It is there once, also on a wide screen. It stands exactly in the middle
    of the page, day and night, and anything beside it stays clear of the name on the left (up to 125 on a phone 390 wide) and of the buttons
    on the right (from 292). A row of small things is busy, and on a phone it is only
    dots. A home can be full, but only the subject is bright.
  - **A color theme is about its color.** The scene supports the color and what it means, and never the other way around: with half-closed eyes
    you see only the color. In Techelet, Argaman and Tola'at Shani silk of the color runs across the whole header, the story stands quietly in
    the middle of it (`scripts/themes/dyes.py`). Each color has one symbol, and the +, the progress bar and the weekly count all repeat it:
    tzitzis, the royal seat, and the cord.
  - **The Shabbos themes are one house.** Challah is its kitchen, Kiddush its dining room, Havdalah its living room, and they share their
    furniture (`scripts/themes/home.py`), each in its own colors. A wall is never bare, and what is on it makes sense there: short curtains
    over a counter, long ones over a floor. The furniture stays quiet and fades further from the table.
  - **One drawing** is enough for checkmarks. Two take turns only when the theme is about two things.
  - **Plain** is right when the header picture or the checkmarks already say it. Each place has one idea: a bar has a pattern or a picture
    at its end, and both only when together they are one thing, such as a braided candle and its flame. The four defaults stay plain.
  - **A theme is about one thing**, and its picture, colors and drawings all come from that: Matza is only matza, Arba Minim is only the four, and
    each holy city is the city and its element (`scripts/themes/elements.py`). The candles are `candles.py`, and the Mishkan's metals `metals.py`.
  - **Safari is the phone most people have.** Check anything that moves in WebKit too: a sun that slides in Chrome can jump there.
- **Drawings:** `scripts/themes/drawings.py` draws the checkmarks, counters, tips and picture bars of the seasons and most others, and says which
  theme uses what. They have to be clear at the size of a fingernail: a long thin one, such as a whole stalk, disappears. Look at a repeating
  bar in the app, not only up close. Red and white slants are a candy cane, black and yellow ones are warning tape, and even rows of dots
  are a ruler. `scripts/themes/grain.py` makes the wood grain, which goes over any color.
- Progress bars are always `ProgressBar` from `src/components/ui`, so a theme's bar shows everywhere.

**Adding a theme.** One folder, named after it, such as `day-night` for Day & Night:

1. Copy `src/themes/fig/theme.ts` to `src/themes/<name>/theme.ts` and fill it in. `src/themes/define.ts` explains each line.
2. Add it to the list in `src/features/settings/content/themes.ts`. That is also the order people see.
3. Pictures go in `public/themes/<name>/`, because that is where the browser can reach them.
4. Only if it has a header picture: `theme.css` in its folder, added to `src/themes/themes.css`.

`src/features/settings/lib/theme-tokens.ts` works out every color the app uses from the palette and keeps words readable.

The four plain themes (Default Blue, Green, Purple and Black) are layout 1 with no finishes and no art, on purpose. Dots and
stripes on the page are there to use, but lightly: texture for no reason looked grainy.

If "done" would look like "missed", as red does in Tola'at Shani, change one of them in the form.

Themes that work the same way share one style file: `src/themes/bloom.css` for the flowers and `src/themes/horizon.css` for
pictures with a sky, where the sun sets and the moon rises: the Four Holy Cities (each sky is its element, from
`scripts/themes/city-skies.py`), and the Chagim (`scripts/themes/chagim.py`). The sun and moon are
flat, one color and small, like the drawings they hang over.

`src/themes/shabbos.css` is for the four Shabbos rooms. Their curtains and walls come from `scripts/themes/shabbos-curtains.py`, and
their ten little pictures are copied out of their own drawings by `scripts/themes/shabbos-counters.py`. The shape of the candles stays as it is.

**Switching between day and night.** The header fades from one to the other by itself (`src/themes/day-night.css`), so a new theme
needs nothing. A theme whose header moves on its own, such as a setting sun, goes on the list in that file so it isn't faded twice.

**Choosing a theme's colors.** Take all six from what its picture is about, not from a detail. Jerusalem is stone and gold, so
its tiles are too, even though the picture has a few green trees. It has a little fire, because it is the city of
fire: a color can come from what a theme means, even when the picture doesn't show it. Keep strong colors from
meeting: hot orange, brick red and strong yellow next to dark navy were tiring to look at. A theme should blend, so soften both sides. A test stops a second color that is too strong. Flowers have green leaves, so a flower theme can have a
little green, but as a small accent, not as its second color. When a theme is about one color, use two shades of it.

With `fill: "gradient"` the second color is a gradient, such as Jerusalem's candlelight. The menu, progress, done and holidays all follow.
Dark words go on top, because the gradient gets light at one end. Gold and honey need one too: a flat block of either looks orange or
brown. By day, say `words: "main", bars: "main"`, so times and thin lines use the main color.

Dark mode is the same place at night. Dark gold is brown, so a gold theme needs another color behind it: Jerusalem at night is
a deep blue sky with the city lit in gold, and every gold and orange on it is bright. The template does this by itself: behind a
warm color at night it uses the card's color, a little lighter.

**Last touches.** For a single color that is still not right, add it to `adjust`, under `light` or `dark` in its form. The names are in `TOKENS`:

```ts
adjust: { "secondary-button": "primary", "missed-solid": "#A03A5C" }
```

The first makes every secondary button look like the main one. The second gives missed its own red, and the words and
background for missed follow from it.

Add one only if someone would miss it. If two themes need the same one, it belongs in a layout or a finish.

**What keeps its own colors:** pictures of real things, such as the notes paper, a candle flame and the sky in Zmanim, and
the art in each theme's CSS.

Goals, Calendar and the shared parts in `src/components/ui` follow this, and `tests/theme-tokens.test.ts` checks them. Other
pages still have some fixed colors, which `app/globals.css` adjusts for dark mode. Add each folder to the test as it is done,
then delete the rules in `globals.css` that nothing needs.

## Settings

- One setting is one line: its name on the left, its control on the right (`settings-fields.tsx`). Two or three short answers
  show side by side; more open as a list.
- Add a description only when the name isn't enough, and keep it to a few words.
- Anything big, such as the themes, opens in a sheet.
