# The mikvah list

The list is `src/features/mikvahs/content/mikvahs.ts`. A wrong address or time here can
really hurt someone, so the page says where each listing came from, when we read it, and to check
with the mikvah before going.

## Adding or updating one

1. Use the mikvah's own page or its shul's page. Not another directory: they disagree with each
   other, and mikvah.org and ShulGo listings need their permission first.
2. Copy only what that page says. If it contradicts itself, use the narrower hours. If it leaves
   something out, say so or leave it out.
3. Set `checkedOn` to the day you read it. If there is no such page, or it is down, set `missing`
   instead: only admins see that listing.
4. Read the pages again every few months and update `checkedOn`.

If a mikvah would rather not be listed, delete it.

## Rules

- Never list a door code, even if a shul's website publishes it.
- Don't save searches or visits, and don't send anyone's location to the server.

## Next

The link is in the top-right menu. The plan is for women to get Mikvah in the bottom bar, with
Shuls in the top-right menu, and for men to get a Shuls / Mikvahs switch on the Shuls page.
