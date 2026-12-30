import type { Cookbook } from "../lib/books";

/** Beseder's own cookbooks, so every one of its recipes (starter.ts) is in at least one. Keep the ids: people's kitchens point to them. */
type Book = Pick<Cookbook, "id" | "name" | "cover" | "lettering" | "about" | "recipeIds">;
const book = (id: string, name: string, cover: Book["cover"], lettering: Book["lettering"], about: string, dishes: string): Book =>
  ({ id: "beseder-" + id, name, cover, lettering, about, recipeIds: dishes.trim().split(/\s+/).map(d => "sample-" + d) });
export const BESEDER_BOOKS: readonly Book[] = [
  book("friday-night", "Friday Night", "wheat", "classic", "The whole meal, from challah to compote.", `
    classic-challah honey-challah-rolls lemon-dill-salmon moroccan-fish baked-gefilte-fish chicken-soup matzah-balls roast-chicken-potatoes apricot-chicken sweet-brisket
    roast-turkey-breast orange-glazed-duck glazed-corned-beef lamb-stew-apricots potato-kugel noodle-kugel carrot-tzimmes roasted-potatoes kasha-varnishkes fruit-compote`),
  book("shabbos-day", "Shabbos Day", "olives", "hand", "Cholent, and everything that goes on the table around it.", `
    classic-cholent vegetarian-cholent sephardi-chamin pull-apart-garlic-challah hummus matbucha babaganoush dill-dip olive-dip guacamole franks-in-blanks potato-knishes
    israeli-salad cucumber-dill-salad crunchy-cabbage-salad coleslaw moroccan-carrot-salad quinoa-tabbouleh pasta-salad`),
  book("weeknights", "Weeknight Suppers", "peppers", "round", "For the nights when it just has to get on the table.", `
    honey-mustard-chicken chicken-schnitzel sheet-pan-shawarma chicken-and-rice sesame-chicken bbq-pulled-chicken beef-stew sweet-sour-meatballs unstuffed-cabbage pepper-steak
    shepherds-pie grilled-burgers teriyaki-salmon crispy-baked-fish vegetable-lo-mein rice-pilaf garlic-green-beans roasted-cauliflower-tahini couscous-vegetables`),
  book("soup-pot", "The Soup Pot", "mushrooms", "type", "Big pots for cold nights. Most of them freeze well.", `
    chicken-soup matzah-balls butternut-squash-soup mushroom-barley-soup split-pea-soup red-lentil-soup meat-and-bean-soup creamy-broccoli-soup`),
  book("milchig-night", "Milchig Night", "lemons", "round", "Pasta, pizza and plenty of cheese.", `
    baked-ziti homemade-pizza mac-and-cheese eggplant-parmesan spinach-mushroom-quiche penne-vodka creamy-broccoli-soup beet-feta-salad classic-cheesecake iced-coffee`),
  book("slow-mornings", "Slow Mornings", "daisies", "hand", "Sunday breakfast, and something cold to drink with it.", `
    shakshuka fluffy-pancakes homemade-bagels potato-latkes banana-bread iced-coffee mint-lemonade`),
  book("something-sweet", "Something Sweet", "cherries", "classic", "Cookies, cakes and one good sorbet. Nearly all of it pareve.", `
    chocolate-chip-cookies fudgy-brownies chocolate-cake marble-cake honey-cake chocolate-babka mandelbrot lemon-bars apple-crisp strawberry-sorbet banana-bread classic-cheesecake`),
];
