# The cookbook

Two places: **My kitchen**, where someone's own recipes and cookbooks are, and later **Browse**, where people publish theirs. Built in small
steps. Each one works by itself, and nothing is built before a page needs it.

## What is saved

| Table | What it is |
| --- | --- |
| `recipes` | One recipe, as JSON (`recipeSchema`). `seenBy` says who can see it, and `basedOn` which recipe it is someone's own version of |
| `recipe_stars` | Who starred what. Beseder's own recipes can be starred too |
| `cookbooks` | A name, a look, `seenBy`, and the ids of its recipes in order. A recipe can be in several |

## Rules

- Everything someone can see comes from `kitchen()` in `cookbook/server/kitchen.ts`. A new way to see a recipe goes in `visible`, and nowhere else.
- Nobody changes someone else's recipe. "Make my own version" makes a new one with `basedOn`, and the original stays as it is.
- An original that was deleted or turned private isn't named anymore. The version made from it stays.
- A private dish is never in a cookbook other people can see.
- Sections and groups, such as Mains and Chicken, aren't saved. `lib/sections.ts` works them out from the course, the name and the
  ingredients, so a better rule fixes every recipe at once.

- Beseder's own recipes are in `content/starter.ts`, in our own words, and everybody has them. They come after a person's own in every row. Change
  the words of one freely, but keep its id: stars and people's cookbooks point to it.

## Steps

1. **Done:** groups, `basedOn`, and a kashrus check that reads the name.
2. **Done:** My kitchen has a row for each section, a page for a section with its groups, and search on a page of its own. The cards are plain on
   purpose: how they look comes last.
3. Browse, free only. It needs: a third `seenBy` for everyone, pages of results from the database instead of all at once (so title, course and
   kind become columns), Report, and hiding for admins.
4. Selling. It needs: prices, purchases, payouts to chefs, refunds and terms. Someone who bought a cookbook sees its recipes through `visible`.
