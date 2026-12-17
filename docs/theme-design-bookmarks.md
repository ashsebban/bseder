# Theme design bookmarks

Work deliberately set aside to come back to, with the thinking so far.

## Shabbos collection — rethink illustration and colour together (bookmarked December 16, 2026)

Status: paused. Do not iterate on palettes alone; the next pass must design the
illustration and the UI as one piece.

What we learned:
- Shabbos Candles' colours were tuned twice (silver/wax by day, candlelight by
  night, commit d29b0ff). Better, but the theme still does not feel resolved: the
  banner art (twin candlesticks on a lace band) and the app UI read as two
  separate things.
- The collection (Kiddush, Havdalah, Shabbos Candles, Challah) shares one set of
  variables in app/globals.css (--shabbos-canvas, --shabbos-primary,
  --shabbos-progress, --shabbos-nav, --beseder-custom-feature). Any rethink
  should treat the four as a family.
- Open questions: should each Shabbos theme show a moment (candle lighting,
  Kiddush at the table, the challah under its cover, Havdalah's braided flame)
  rather than an object on a band? Should the UI borrow materials from that
  moment (white tablecloth, silver, flame light, wine) so the app feels like the
  table itself?
- Existing pending notes for Kiddush and Havdalah artwork are in
  docs/theme-design-checkpoint-2026-12-15.md.

## Approach for every theme ("married" themes)

The illustration and the UI should feel inseparable:
1. Start from the illustration: what place and moment is it, what are its
   materials, light and colours?
2. Take the UI's colours from the artwork's own pixels, not generic tones.
3. Let the page continue the scene (sky, water, ground, light) so the header
   does not end abruptly.
4. Give the key UI moments (progress, completion, the active tab) a role that
   belongs to the scene.
5. If the art and UI cannot meet, change whichever one is wrong, or both.
