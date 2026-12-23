# The mikvah list

The list is `src/features/mikvahs/content/mikvahs.ts`. A wrong address or time here can really
hurt someone, so nobody but an admin sees a listing until it is confirmed.

## Confirming one

1. Call the number. Say you're with Beseder and want to list them correctly, and ask if that's OK.
2. Check the name, who it's for, the address and door, phone, hours, booking and fee, and go through
   the listing's `ask` questions.
3. Fix the listing and set `confirmedOn` to the day of the call. Call again every six months.

If they'd rather not be listed, delete the listing.

## Rules

- Take details from the mikvah's own site or its shul, not from another directory. mikvah.org and
  ShulGo listings need their permission first.
- Never list a door code, even if a shul's website publishes it.
- Don't save searches or visits, and don't send anyone's location to the server.

## Going live

When the first listings are confirmed, show the link to everyone in `user-menu.tsx`. The plan is
for women to get Mikvah in the bottom bar, with Shuls in the top-right menu, and for men to get a
Shuls / Mikvahs switch on the Shuls page.
