import type { Recipe } from "./recipe";
import { groupOf } from "./sections";

/** The drawings in public/dishes. */
export type Picture = "bagels" | "baked" | "brisket" | "brownies" | "burger" | "cake" | "challah" | "cheesecake" | "chicken" | "cholent" | "compote" | "cookies" | "covered" | "dip-beige" | "dip-green" | "dip-red" | "dips" | "drumsticks" | "duck" | "eggs" | "fish" | "iced-coffee" | "kugel" | "latkes" | "lemon-bars" | "lemonade" | "loaf" | "meatballs" | "pancakes" | "pasta" | "pastries" | "pie" | "pizza" | "potatoes" | "rice" | "salad" | "salad-chopped" | "salad-slaw" | "salmon" | "schnitzel" | "sorbet" | "soup" | "soup-brown" | "soup-green" | "soup-orange" | "stew" | "vegetables";
/** By its name, the first that fits. The more exact ones come first: a cheesecake before a cake, and chicken soup before chicken. */
const BY_NAME: readonly [RegExp, Picture][] = [
  [/\b(?:squash|butternut|carrot|tomato|lentil|pumpkin|sweet potato)\b.*\bsoup/i, "soup-orange"], [/\b(?:pea|broccoli|zucchini|spinach|asparagus)\b.*\bsoup/i, "soup-green"], [/\b(?:mushroom|barley|beef|bean|onion)\b.*\bsoup/i, "soup-brown"],
  [/\bslaw\b|\bcoleslaw\b|\bcabbage salad\b/i, "salad-slaw"], [/\bisraeli salad\b|\bcucumber\b.*\bsalad|\btabb?ouleh?\b|\bchopped salad\b/i, "salad-chopped"],
  [/\bsoup|\bmatz(?:ah?|o) balls?\b|\bkneidl/i, "soup"], [/\bsalad/i, "salad"], [/\bchall?ah?s?\b/i, "challah"], [/\bcholent|\bchamin\b/i, "cholent"], [/\bpizza|\bcalzone/i, "pizza"],
  [/\bcheesecake/i, "cheesecake"], [/\bpancakes?\b|\bblintz|\bcrepes?\b|\bwaffles?\b/i, "pancakes"], [/\blemon bars?\b/i, "lemon-bars"], [/\bbrownies?\b|\bblondies?\b|\bbars\b/i, "brownies"], [/\bcookies?\b|\bbiscotti\b/i, "cookies"],
  [/\bbabka|\bbread\b|\bhoney cake\b|\bloaf cake\b|\bmandel(?:brot|bread)|\bpound cake\b/i, "loaf"], [/\bcake|\bmuffin|\btorte\b/i, "cake"], [/\bsorbet|\bice cream\b|\bices\b|\bpopsicle/i, "sorbet"], [/\bcompote|\bapplesauce|\bfruit salad\b/i, "compote"],
  [/\bcoffee|\blatte\b|\bcappuccino/i, "iced-coffee"], [/\bbagels?\b/i, "bagels"], [/\bshakshuka|\beggs?\b|\bomelet|\bfrittata/i, "eggs"],
  [/\bburgers?\b/i, "burger"], [/\bmeatballs?\b|\bkofta\b/i, "meatballs"], [/\bschnitzel|\bcutlets?\b|\bfish sticks\b|\bnuggets\b/i, "schnitzel"], [/\bduck/i, "duck"], [/\bsalmon|\blox\b/i, "salmon"],
  [/\bshepherd.?s pie\b|\blasagna|\bparmesan\b|\bparmigiana|\bmoussaka/i, "baked"], [/\bkugel/i, "kugel"], [/\blatkes?\b|\bfritters?\b/i, "latkes"], [/\bfranks?\b|\bknish|\bbourekas?\b|\bburekas?\b|\begg rolls?\b|\brugelach\b|\bcigars\b/i, "pastries"],
  [/\bpies?\b|\bquiche|\bcrisp\b|\bcobbler|\bcrumble\b|\btarts?\b/i, "pie"], [/\bbrisket|\bcorned beef\b|\bpastrami|\bturkey breast\b|\blondon broil\b|\broast beef\b/i, "brisket"],
  [/\bstew|\bpepper steak\b|\bgoulash|\bchili\b|\bcabbage\b|\bsesame chicken\b/i, "stew"], [/\b(?:chicken|drumsticks?)\b.*\brice\b|\bapricot chicken\b|\bwings\b|\bdrumsticks?\b|\bpulled chicken\b|\bsheet pan\b/i, "drumsticks"],
  [/\bchicken|\bcornish hen|\bturkey/i, "chicken"], [/\bziti|\bpasta|\bmacaroni|\bmac\b|\bpenne|\bspaghetti|\bgnocchi|\bravioli|\bnoodles? (?!kugel)|\blo mein\b|\bvarnishkes/i, "pasta"],
  [/\brice|\bcouscous|\bquinoa|\bfarro|\bkasha|\borzo/i, "rice"], [/\bpotato|\bfries\b/i, "potatoes"], [/\bfish|\btilapia|\btuna|\bcod\b|\bflounder/i, "fish"],
];
const BY_GROUP: Record<string, Picture> = { Chicken: "chicken", Beef: "brisket", "Ground meat": "meatballs", "Duck and turkey": "duck", "Lamb and veal": "stew", Pasta: "pasta", Pizza: "pizza", Fish: "fish", Cholent: "cholent", Kugels: "kugel", Potatoes: "potatoes", "Rice and grains": "rice", Vegetables: "vegetables", "Cookies and bars": "cookies", Cakes: "cake", "Pies and crisps": "pie", Frozen: "sorbet", "Eggs and pancakes": "eggs", Bagels: "bagels", Drinks: "lemonade" };
const BY_COURSE: Record<Recipe["course"], Picture> = { Challah: "challah", Fish: "fish", Soup: "soup", Dips: "dips", Salads: "salad", Main: "covered", Cholent: "cholent", Sides: "vegetables", Dessert: "cookies", Cake: "cake", Bagels: "bagels", Eggs: "eggs", Juice: "lemonade", Other: "covered" };
/** A dip is its color, whatever is in its name: a red pepper dip isn't stuffed peppers. */
const DIPS: readonly [RegExp, Picture][] = [[/\bfranks?\b|\bknish|\bb[ou]u?re?kas?\b|\begg rolls?\b|\bcigars\b/i, "pastries"], [/\bhummus|\btahini|\btechina|\bbaba|\beggplant/i, "dip-beige"], [/\bguacamole|\bavocado|\bdill|\bolive|\bpesto|\bschug/i, "dip-green"], [/\bmatbucha|\bsalsa|\btomato|\bpepper|\bharissa/i, "dip-red"]];
/** These are plainly meat, so a dairy or pareve dish never gets one, whatever its name says. A vegetable stew gets the mushroom soup. */
const MEAT: Partial<Record<Picture, Picture | null>> = { chicken: null, drumsticks: null, brisket: null, duck: null, stew: "soup-brown" };
/** What a dish looks like, more or less. Stands in for a photo, and nothing about it is saved. Without a clue it's a covered pot: better no guess than a wrong one. */
export function pictureOf(dish: Pick<Recipe, "title" | "course" | "kind" | "ingredients">): Picture {
  const fits = (picture?: Picture) => !picture || dish.kind === "meat" || !(picture in MEAT) ? picture : MEAT[picture] ?? undefined;
  const rules = dish.course === "Dips" ? DIPS : BY_NAME, group = groupOf(dish);
  return fits(rules.find(([words]) => words.test(dish.title))?.[1]) ?? fits(group === "Meatless" ? (dish.kind === "dairy" ? "baked" : "vegetables") : BY_GROUP[group ?? ""]) ?? BY_COURSE[dish.course];
}
