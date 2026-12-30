import { readIngredient } from "./ingredient";
import type { Course, Recipe } from "./recipe";

/**
 * The cookbook by section, the way people look for food: Mains, and inside it Chicken or Cholent. A recipe only saves its course.
 * The rest is worked out here from its words, so a better rule fixes every recipe at once and nothing has to be filled in.
 */
interface Rule { name: string; words: RegExp }
interface SectionRule { id: string; name: string; courses: readonly Course[]; /** A course that is a group by itself. */ whole?: Partial<Record<Course, string>>; /** The first that fits. */ groups?: readonly Rule[] }
const SECTIONS: readonly SectionRule[] = [
  { id: "mains", name: "Mains", courses: ["Main", "Cholent", "Fish"], whole: { Cholent: "Cholent", Fish: "Fish" }, groups: [
    { name: "Duck and turkey", words: /\b(ducks?|turkey|goose)\b/i }, { name: "Meatballs and ground meat", words: /\b(meatballs?|meatloaf|burgers?|kebabs?|kofta|stuffed (?:cabbage|peppers?)|ground (?:beef|meat|chicken|turkey|veal))\b/i },
    { name: "Chicken", words: /\b(chicken|schnitzel|pargiyot|cornish hens?|drumsticks?)\b/i }, { name: "Beef", words: /\b(beef|brisket|steaks?|ribs?|rib ?eye|roast|flanken|pastrami|corned|london broil)\b/i }, { name: "Lamb and veal", words: /\b(lamb|veal)\b/i },
    { name: "Pasta", words: /\b(pasta|lasagna|spaghetti|macaroni|mac|ziti|noodles?|gnocchi|ravioli|lo mein|penne|rigatoni|fettuccine|linguine)\b/i }, { name: "Pizza", words: /\b(pizza|calzones?|flatbread)\b/i }, { name: "Fish", words: /\b(fish|salmon|tuna|tilapia|cod|flounder|halibut)\b/i }, { name: "Meatless", words: /\b(tofu|lentils?|chickpeas?|beans?|eggplant|quiche|vegetarian|vegan)\b/i },
  ] },
  { id: "soups", name: "Soups", courses: ["Soup"] },
  { id: "dips", name: "Dips and appetizers", courses: ["Dips"] },
  { id: "salads", name: "Salads", courses: ["Salads"] },
  { id: "sides", name: "Sides", courses: ["Sides"], groups: [
    { name: "Kugels", words: /\bkugels?\b/i }, { name: "Potatoes", words: /\b(potato(?:es)?|latkes?|fries)\b/i }, { name: "Rice and grains", words: /\b(rice|couscous|quinoa|farro|barley|kasha|farfel|orzo|bulgur)\b/i },
    { name: "Vegetables", words: /\b(carrots?|tzimmes|broccoli|cauliflower|green beans|squash|zucchini|asparagus|beets?|cabbage|mushrooms?|brussels sprouts|eggplant|vegetables?|corn|peas)\b/i },
  ] },
  { id: "challah", name: "Challah", courses: ["Challah"] },
  { id: "desserts", name: "Desserts", courses: ["Dessert", "Cake"], whole: { Cake: "Cakes" }, groups: [
    { name: "Cookies and bars", words: /\b(cookies?|brownies?|blondies?|bars?|biscotti|rugelach|mandel(?:brot|bread)|hamantasch\w*)\b/i }, { name: "Cakes", words: /\b(cakes?|cupcakes?|muffins?|babka|cheesecake)\b/i }, { name: "Pies and crisps", words: /\b(pies?|crisp|cobbler|crumble|tarts?|galette)\b/i },
    { name: "Frozen", words: /\b(ice cream|sorbet|frozen|popsicles?|ices)\b/i },
  ] },
  { id: "breakfast", name: "Breakfast and drinks", courses: ["Eggs", "Bagels", "Juice"], whole: { Eggs: "Eggs and pancakes", Bagels: "Bagels", Juice: "Drinks" } },
  { id: "other", name: "Everything else", courses: ["Other"] },
];
export const sectionName = (id: string | null) => SECTIONS.find(s => s.id === id)?.name;
/** For the ones no rule fits. */
export const MORE = "More";

type Dish = Pick<Recipe, "title" | "course" | "ingredients">;
const sectionFor = (course: Course) => SECTIONS.find(s => s.courses.includes(course))!;
/** The name says it best. Without a clue there, the first ingredient that fits a group decides. */
export function groupOf({ title, course, ingredients }: Dish): string | null {
  const { whole, groups } = sectionFor(course);
  if (whole?.[course]) return whole[course]!;
  if (!groups) return null;
  const fits = (text: string) => groups.find(g => g.words.test(text))?.name;
  // "1 tbsp chicken soup powder" doesn't make it a chicken dish, and frozen strawberries don't make it ice cream.
  const main = ingredients.map(i => readIngredient(i).item.replace(/\bfrozen\b/i, "")).filter(i => !/\b(broth|stock|soup|powder|seasoning|sauce|oil|spices?|vinegar|flour)\b/i.test(i));
  return fits(title) ?? main.map(fits).find(Boolean) ?? MORE;
}

export interface Group<T> { name: string; dishes: T[] }
export interface Section<T> { id: string; name: string; dishes: T[]; /** Empty when the section isn't split up. */ groups: Group<T>[] }
/** Only sections and groups with something in them, and the fullest group first. Dishes keep the order they come in. */
export function sectionsOf<T extends Dish>(recipes: readonly T[]): Section<T>[] {
  return SECTIONS.flatMap(({ id, name, courses, whole, groups }) => {
    const dishes = recipes.filter(r => courses.includes(r.course));
    if (!dishes.length) return [];
    const placed = dishes.map(d => [groupOf(d), d] as const), order = [...new Set([...groups?.map(g => g.name) ?? [], ...Object.values(whole ?? {}), MORE])];
    return [{ id, name, dishes, groups: order.map(g => ({ name: g, dishes: placed.filter(([group]) => group === g).map(([, d]) => d) })).filter(g => g.dishes.length)
      .sort((a, b) => Number(a.name === MORE) - Number(b.name === MORE) || b.dishes.length - a.dishes.length) }];
  });
}
