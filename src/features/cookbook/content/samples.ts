import type { Recipe } from "../lib/recipe";
import { groupOf } from "../lib/sections";
import { STARTER } from "./starter";

// The first ones, from when the cookbook was new. The rest are in starter.ts, with the rules for writing more.
const made: Omit<Recipe, "seenBy" | "stars" | "starred">[] = [
  {
    id: "sample-chicken-soup", from: "sample", title: "Friday Night Chicken Soup", course: "Soup", kind: "meat", serves: 8, minutes: 150,
    ingredients: ["3 lb chicken pieces, bone in", "4 carrots", "3 celery stalks", "2 onions", "1 parsnip", "4 garlic cloves", "1 bunch dill", "1 tbsp kosher salt", "1/2 tsp black pepper", "12 cups water"],
    steps: [
      "Put the chicken in a large pot, cover it with the water and bring it to a boil. Skim off the foam.",
      "Peel the carrots, parsnip, onions and garlic. Cut the vegetables into big pieces and add them with the salt and pepper.",
      "Lower the heat, cover, and simmer gently for 2 hours. The chicken should be falling off the bone and at least 165°F inside.",
      "Add the dill for the last 10 minutes, then take it out.",
      "Strain it if you like it clear. Return the carrots and shredded chicken to the pot, and add salt to taste.",
    ],
    note: "Make it a day ahead. Once it’s cold, the fat lifts right off the top.",
  },
  {
    id: "sample-honey-mustard-chicken", from: "sample", title: "Honey Mustard Sheet Pan Chicken", course: "Main", kind: "meat", serves: 6, minutes: 65,
    ingredients: ["6 chicken legs, bone in", "1 1/2 lb baby potatoes", "2 red onions", "1/4 cup honey", "1/4 cup Dijon mustard", "3 garlic cloves", "2 tbsp olive oil", "1 tsp paprika", "1 tsp kosher salt"],
    steps: [
      "Heat the oven to 400°F and line a large sheet pan.",
      "Halve the potatoes and cut the onions into wedges. Toss them on the pan with half of the oil and half of the salt.",
      "Mince the garlic and mix it with the honey, mustard, paprika, and the rest of the oil and salt.",
      "Lay the chicken on the vegetables and brush the sauce over it.",
      "Roast for 45 to 50 minutes, until the chicken is browned and at least 165°F in the thickest part.",
    ],
    note: "",
  },
  {
    id: "sample-chocolate-cake", from: "sample", title: "One Bowl Chocolate Cake", course: "Dessert", kind: "pareve", serves: 12, minutes: 50,
    ingredients: ["2 cups flour", "1 3/4 cups sugar", "3/4 cup cocoa powder", "2 tsp baking soda", "1 tsp salt", "2 eggs", "1 cup oat milk", "1/2 cup vegetable oil", "2 tsp vanilla", "1 cup hot water"],
    steps: [
      "Heat the oven to 350°F and grease a 9 by 13 inch pan.",
      "Whisk the flour, sugar, cocoa, baking soda and salt in a big bowl.",
      "Add the eggs, oat milk, oil and vanilla, and whisk until smooth.",
      "Stir in the hot water. The batter will be thin.",
      "Bake for 30 to 35 minutes, until a toothpick in the middle comes out clean. Let it cool in the pan.",
    ],
    note: "Check that the oat milk is marked pareve.",
  },
];
/** One from each group in turn, so a row starts with a chicken, a fish and a brisket and not with five fish. */
function mixed<T extends Pick<Recipe, "title" | "course" | "ingredients">>(dishes: readonly T[]): T[] {
  const groups = new Map<string, T[]>();
  for (const d of dishes) { const name = groupOf(d) ?? d.course; groups.set(name, [...groups.get(name) ?? [], d]); }
  const piles = [...groups.values()];
  return Array.from({ length: Math.max(...piles.map(p => p.length)) }, (_, turn) => piles.flatMap(p => p[turn] ?? [])).flat();
}
/** Everything by Beseder, which everybody has. */
export const SAMPLES: Recipe[] = [...made, ...mixed(STARTER)].map(r => ({ ...r, seenBy: "shared", stars: 0, starred: false, far: true }));
