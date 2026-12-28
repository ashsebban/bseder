# Mikvahs

- **Women's:** mikvah.org's directory, near any place. If it can't be reached, our own list.
- **Men's and keilim:** our own list, Manhattan for now.

## mikvah.org

They gave us their directory and agreed to our plan on December 27, 2026. Their terms:

- "Powered by mikvah.org", ideally with their logo, clearly on every screen that shows their listings.
- No ads or purchases on those screens, and nothing we sell uses their listings.
- If Beseder earns over $2,000 a year, they'll ask for a small fee. Tell them when it gets close, and before charging for anything else.
- **The addresses we ask are private.** They are Railway variables, `MIKVAH_SEARCH_URL` (with `{lat}` and `{lng}`) and
  `MIKVAH_DETAILS_URL` (with `{id}`). Never put them in this repo, which is public, or in a pull request. Anyone who wants
  them should ask mikvah.org.
- They look before it opens. Until `MIKVAH_DIRECTORY_OPEN` is `yes` in Railway, only admins see it.
- Send corrections people report to admin@mikvah.org right away.

How it works: the browser asks our server, and our server asks mikvah.org for the area, rounded to about half a mile. Answers
are saved for a day by area, never by person. Searches go in the body of the request, so they don't end up in server logs.
Where one of theirs is at the same door as one we checked, our hours and booking link are shown with it.

## Our own list

It is `src/features/mikvahs/content/mikvahs.ts`. A wrong address or time here can
really hurt someone, so the page says where each listing came from, when we read it, and to check
with the mikvah before going.

## Adding or updating one

1. Use the mikvah's own page or its shul's page. Not another directory: they disagree with each
   other, and copying one needs its permission.
2. Copy only what that page says. If it contradicts itself, use the narrower hours. If it leaves
   something out, say so or leave it out.
3. Set `checkedOn` to the day you read it. If there is no such page, or it is down, set `missing`
   instead: only admins see that listing.
4. Read the pages again every few months and update `checkedOn`.

If a mikvah would rather not be listed, delete it.

## Rules

- Never list a door code, even if a shul's website publishes it.
- Don't save searches or visits, or write anyone's location in a log.

## Who sees what

- Women: women's and keilim. Men: men's and keilim. Admins: everything, their own first.
- The usual bottom bar has Mikvahs for women and Shuls for men. Anyone can change theirs in Settings, Appearance, Main menu.
  That choice stays on the device and is never sent to us. `src/lib/nav-tabs.ts` has the pages and the usual four.

## Adding an appointment

`lib/appointment.ts` saves it as a plain calendar item, plus one called "Drive · 0.9 mi" if she wants the drive blocked off. A woman's
says only "Appointment", with no name or address, unless she picks "Mikvah": calendars get shared, and plans can be copied to
Google. The drive is a guess from distance and doesn't leave the browser. She can open the same trip in Google Maps and put in the time she
sees there. We can't read it from Google ourselves: that needs their paid service, which would send Google every trip.
