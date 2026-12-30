# The cookbook

Two places: **My kitchen**, with what someone wrote, starred or put in a cookbook of theirs, and **Browse**, with what others made: Beseder's own cookbooks, and the ones people publish. Built in small
steps. Each one works by itself, and nothing is built before a page needs it.

## What is saved

| Table | What it is |
| --- | --- |
| `recipes` | One recipe, as JSON (`recipeSchema`). `seenBy` says who can see it, and `basedOn` which recipe it is someone's own version of |
| `recipe_stars` | Who starred what. Beseder's own recipes can be starred too |
| `cookbooks` | A name, a look, `seenBy`, and the ids of its recipes in order. A recipe can be in several |
| `cookbook_adds` | Which cookbooks by others someone put in their kitchen. All the dishes in one come along |

## Rules

- Everything someone can see comes from `kitchen()` in `cookbook/server/kitchen.ts`. A new way to see a recipe goes in `visible`, and nowhere else.
- Publishing is about a cookbook, never a single recipe. A published one is `shared` too, has only its writer's own recipes in it, and shows the name they
  chose (`byline`), never their account's. Taking it down (`publishedAt`) leaves it with whoever added it. Private, deleted, or hidden by an admin
  (`hiddenAt`): gone for everyone. All of that is `open` in `kitchen.ts`.
- `far` marks what comes from Browse, on a recipe and on a cookbook. Someone they share a plan with is never far.
- Reports go to the messages on the admin page. An admin hides a cookbook from its own page.
- Nobody changes someone else's recipe. "Make my own version" makes a new one with `basedOn`, and the original stays as it is.
- An original that was deleted or turned private isn't named anymore. The version made from it stays.
- A private dish is never in a cookbook other people can see.
- Sections and groups, such as Mains and Chicken, aren't saved. `lib/sections.ts` works them out from the course, the name and the
  ingredients, so a better rule fixes every recipe at once.

- A dish leads back to its cookbook: the first one by whoever wrote it (`homesOf` in `lib/books.ts`). Every recipe of Beseder's is in at least one of the
  cookbooks in `content/beseder-books.ts`, and a test checks that.
- Beseder's own recipes are in `content/starter.ts`, in our own words, and everybody has them. They are in Browse, and in the kitchen
  of whoever starred one, put it in a cookbook, or added the cookbook it is in. Change the words of one freely, but keep its id: stars and people's cookbooks point to it.

- Finding is the same everywhere: `components/finder.tsx`, with `lib/find.ts` behind it. Words, or narrowing down from meat to mains to chicken, or
  both. A new place with dishes in it uses `Narrow`, not filters of its own.

- A dish has no photo yet, so `lib/picture.ts` picks a drawing from `public/dishes` by its name. A new drawing is an SVG there, 200 by 160, and a
  line in that file. The tests check that each one exists and is used.

## Steps

1. **Done:** groups, `basedOn`, and a kashrus check that reads the name.
2. **Done:** My kitchen has a row for each section, a page for a section with its groups, and search on a page of its own. Browse is there too, with only Beseder's own recipes in it so far.
3. **Done:** Browse, free only. Anyone can publish a cookbook. It shows the newest 60 at once (`MAX_BROWSE`). Before there are more than that, it needs
   pages of results from the database, so title, course and kind become columns.
4. Selling. It needs: prices, purchases, payouts to chefs, refunds and terms. Someone who bought a cookbook sees its recipes through `visible`.
