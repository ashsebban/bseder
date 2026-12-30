import { readIngredient, writeIngredient } from "./ingredient";
import { recipeSchema, type Course, type Kind } from "./recipe";

/** What could be told from pasted words. Whatever isn't there wasn't found. */
export interface Pasted { title: string; course?: Course; kind?: Kind; serves?: number; minutes?: number; ingredients: string[]; steps: string[]; note: string; /** Ingredients that look misread. */ check: string[]; /** Lines that didn't seem to be part of the recipe. */ left: string[] }

// Plain rules, no guessing at amounts: a phone's text reader makes mistakes, and a wrong amount that looks right is worse than an odd one.
type Part = "top" | "ingredients" | "steps" | "note" | "skip";
const HEADINGS: readonly [Exclude<Part, "top">, RegExp][] = [
  ["ingredients", /^(?:the\s+)?(?:ingredients?(?:\s+list)?|you(?:['’]ll|\s+will)?\s+need|what\s+you(?:['’]ll)?\s+need)(?:\s*\([^)]*\))?\s*(?::|-|–|$)\s*/i],
  ["steps", /^(?:the\s+)?(?:(?:cooking\s+)?(?:directions?|instructions?|method|procedure|preparation|steps)|how\s+to\s+make(?:\s+(?:it|this))?|what\s+to\s+do)\s*(?::|-|–|$)\s*/i],
  ["note", /^(?:(?:chef|cook|recipe|baker)?(?:['’]?s)?\s*(?:notes?|tips?))\s*(?::|-|–|$)\s*/i],
  ["skip", /^(?:equipment|tools|nutrition(?:al)?(?:\s+(?:facts|info(?:rmation)?))?|did\s+you\s+make\s+this(?:\s+recipe)?|reviews?|comments?|related(?:\s+recipes)?|you\s+may\s+also\s+like)\s*(?::|\?|-|–|$)\s*/i],
];
const JUNK = /^(?:print(?:\s+recipe)?|pin(?:\s+(?:it|recipe))?|save(?:\s+recipe)?|share|jump\s+to.*|rate\s+this.*|[★☆⭐\s]+|[\d.]+\s+(?:from|stars?)\b.*|(?:cook\s+mode|prevent\s+your\s+screen).*|(?:1|2|3)x(?:\s*(?:1|2|3)x)*|us\s+customary.*|metric|advertisement|https?:\S+)$/i;
const VERBS = new Set("add arrange bake beat blend boil bring brush chill chop combine cook cool cover cut dice dip divide drain drizzle drop dust fill fold form fry garnish grate grease grill heat in knead lay layer leave let lift line lower make marinate mash measure melt mince mix moisten open peel pierce place pour prepare preheat press process puree push put reduce refrigerate remove repeat return rinse roast roll sauté saute sear scoop scrape scrub season separate serve set shape simmer slice skim soak spoon spray spread sprinkle squeeze start steam stir store strain stuff take taste thaw then thicken toast top toss transfer trim turn use using warm wash wait when whisk while wrap".split(" "));
const NUMBERED = /^(?:step\s*)?(\d{1,2})\s*[.):]\s+(?=\S)|^step\s*\d{1,2}\s*[-–:.]?\s*/i;
const ALONE = /^(?:step\s*)?\d{1,2}\s*[.):]?$/i;

/** Tidies one line, and undoes the misreadings that can only be one thing. */
function tidy(line: string): string {
  return line.replace(/[\u00a0\t]+/g, " ").replace(/⁄/g, "/").replace(/^\s*(?:(?:[-–—•·●○◦▪■*▢☐☑✓✔>]|#{1,4}|\[[ x]?\])\s*)+(?=\S)/i, "").replace(/\*+/g, "").replace(/\s+/g, " ").trim()
    .replace(/^[lI|](?=\s+(?:\d\/\d|[¼½¾⅓⅔⅛]|cups?|tsp|tbsp|teaspoons?|tablespoons?|lbs?|oz|cans?|large|small|medium)\b|\/\d)/, "1")
    .replace(/^([\d\s./¼½¾⅓⅔⅛-]*\d|[¼½¾⅓⅔⅛])\s*1b(s?)\b/, "$1 lb$2")
    // Old recipe cards: a big T is a tablespoon and a small one a teaspoon.
    .replace(/^([\d\s./¼½¾⅓⅔⅛-]*[\d¼½¾⅓⅔⅛])\s*(T|t|c|C)\.?\s+(?=[a-z])/i, (all, amount: string, letter: string) => letter === "T" ? `${amount} tbsp ` : letter === "t" ? `${amount} tsp ` : `${amount} cup `);
}
const wordsIn = (text: string) => text.split(/\s+/).filter(Boolean).length;
const hasAmount = (line: string) => !NUMBERED.test(line) && readIngredient(line).amount !== "" && readIngredient(line).item !== "";
const isIngredient = (line: string) => hasAmount(line) && wordsIn(line) <= 16 && !(wordsIn(line) > 8 && /[.!]$/.test(line)) && !DURATION_ONLY.test(line);
/** "POTATO KUGEL" is "Potato Kugel". */
const calm = (name: string) => name === name.toLowerCase() || name !== name.toUpperCase() ? name : name.toLowerCase().replace(/(^|[\s(-])\p{L}/gu, c => c.toUpperCase());
/** "1 cup" with nothing after it: the text reader put what it is on the next line. */
const isAmountOnly = (line: string) => !/[a-z]/i.test(line) || (readIngredient(line + " x").item === "x" && readIngredient(line + " x").unit !== "");
/**
 * "Mix the flour and the sugar." Long enough, or with a full stop, so "Cut carrots" on a list of ingredients isn't one.
 * Nobody can list every verb, so a sentence about "the onions" without an amount is one too: a list says "onions".
 */
const isStep = (line: string) => (!hasAmount(line) && wordsIn(line) >= 5 && /\S\s+(?:the|it|them)\s|[a-z)]\.\s+[A-Z]/.test(line) && !/^for\b/i.test(line)) || VERBS.has(line.toLowerCase().match(/^[a-zé]+/)?.[0] ?? "") && (wordsIn(line) >= 5 || (wordsIn(line) >= 2 && /[.!]$/.test(line)));

const TIME = String.raw`(?:(\d+(?:\.\d+)?|\d+\s+\d\/\d|\d\/\d)\s*(?:hours?|hrs?|h)\b)?\s*(?:and\s*|,\s*)?(?:(\d+)(?:\s*(?:-|–|to)\s*(\d+))?\s*(?:minutes?|mins?|m)\b)?`;
const DURATION_ONLY = new RegExp(`^(?=\\S)${TIME}$`, "i");
function minutesIn(text: string): number | undefined {
  const found = new RegExp(TIME, "i").exec(text.replace(/½/g, ".5").replace(/(\d)\s+\.5/, "$1.5").trim());
  if (!found || (!found[1] && !found[2])) return undefined;
  const hours = (found[1] ?? "0").split(/\s+/).reduce((n, p) => { const [a, b] = p.split("/").map(Number) as [number, number?]; return n + (b ? a / b : a); }, 0);
  return Math.round(hours * 60 + Number(found[3] ?? found[2] ?? 0)) || undefined;
}
interface Facts { serves?: number; kind?: Kind; total?: number; parts: number }
/** Takes "Serves 8" or "Prep: 20 min" and answers true, so it isn't also an ingredient or a step. */
function takeFact(text: string, facts: Facts): boolean {
  const serves = /^(?:(?:it\s+)?serves|servings?|yields?|feeds|makes|for)\s*:?\s*(?:about\s+)?(\d{1,3})(?:\s*(?:-|–|to)\s*(\d{1,3}))?\s*(?:servings?|people|persons?|portions?)?\.?$/i.exec(text) ?? /^(\d{1,3})(?:\s*(?:-|–|to)\s*(\d{1,3}))?\s+(?:servings|people|portions)$/i.exec(text);
  if (serves) { facts.serves ??= Number(serves[1]); return true; }
  const kind = /^(meat|fleishig|dairy|milchig|pareve|parve)$/i.exec(text)?.[1]?.toLowerCase();
  if (kind) { facts.kind = kind === "fleishig" ? "meat" : kind === "milchig" ? "dairy" : kind === "parve" ? "pareve" : kind as Kind; return true; }
  const timed = /^(?:(total|ready\s+in|prep(?:aration)?|cook(?:ing)?|bak(?:e|ing)|chill(?:ing)?|rest(?:ing)?|rising|active|inactive|additional|marinat(?:e|ing))\s*(?:time)?|time)\s*:?\s*(.+)$/i.exec(text), much = timed && DURATION_ONLY.test(timed[2]!.replace(/½/g, ".5").replace(/(\d)\s+\.5/, "$1.5")) ? minutesIn(timed[2]!) : DURATION_ONLY.test(text) ? minutesIn(text) : undefined;
  if (!much) return false;
  // Active time is part of the other times, not more of it.
  if (!timed?.[1] || /^(?:total|ready)/i.test(timed[1])) facts.total = much; else if (!/^active/i.test(timed[1])) facts.parts += much;
  return true;
}

const COURSE_NAMES: readonly [Course, RegExp][] = [
  ["Challah", /\bchall?ah?s?\b/i], ["Cholent", /\bcholent|\bchamin\b/i], ["Soup", /\bsoup|\bbroth\b|\bchowder\b|\bborscht\b/i], ["Dips", /\bdips?\b|\bhummus\b|\bguacamole\b|\bmatbucha\b|\bbaba ?gh?anoush\b|\bspread\b|\bappetizers?\b/i], ["Salads", /\bsalads?\b|\bslaw\b|\bcoleslaw\b/i], ["Bagels", /\bbagels?\b/i],
  ["Main", /\bshepherd.?s pie\b|\bpot pie\b/i], ["Sides", /\bkugels?\b|\btzimmes\b|\bfarfel\b|\bmashed\b|\blatkes?\b/i], ["Cake", /\bcakes?\b|\bbabka\b|\bcupcakes?\b|\bmuffins?\b/i], ["Dessert", /\bcookies?\b|\bbrownies?\b|\bpies?\b|\bcrisp\b|\bcobbler\b|\bmousse\b|\bice cream\b|\bcompote\b|\brugelach\b|\bpudding\b|\bbars\b/i],
  ["Fish", /\bfish\b|\bsalmon\b|\btuna\b|\btilapia\b|\bcod\b|\bflounder\b|\bherring\b/i], ["Eggs", /\beggs?\b|\bshakshuka\b|\bomelett?e\b|\bfrittata\b/i], ["Juice", /\bjuice\b|\bsmoothies?\b|\blemonade\b|\biced tea\b/i],
  ["Main", /\bchicken\b|\bbrisket\b|\bbeef\b|\bmeatballs?\b|\bschnitzel\b|\bturkey\b|\blamb\b|\bribs?\b|\bsteaks?\b|\broast\b|\blasagna\b|\bpizza\b|\bpasta\b|\bstir[- ]fry\b/i], ["Sides", /\brice\b/i],
];
const isMeasured = /^\d+\s*%\s*(?:cups?|tsp|tbsp|teaspoons?|tablespoons?|lbs?|oz|g|kg|ml)\b/i;
const sentences = (text: string) => text.split(/(?<=[a-z)\d][.!?])\s+(?=[A-Z])/);

/** Sorts a pasted recipe: from a phone's text reader, a message, a website, or Beseder's own Send button. */
export function readPasted(text: string): Pasted {
  const facts: Facts = { parts: 0 }, left: string[] = [], ingredients: string[] = [], steps: string[] = [], note: string[] = [];
  let title = "", part: Part = "top", group = "", afterGap = false, isNumbered = false, isNewStep = false;
  const addIngredient = (line: string) => {
    const last = ingredients.at(-1), item = line.replace(/[;,.]$/, "");
    // The text reader starts a new line wherever the paper did: "3 lb chicken pieces, bone" and then "in".
    if (last !== undefined && (/(?:[,(-]|\b(?:and|or|of|with))$/i.test(last) || (last.split("(").length > last.split(")").length) || /^(?:\(|and\b|or\b)/i.test(line)) && !hasAmount(line)) ingredients[ingredients.length - 1] = `${last} ${item}`;
    else if (last !== undefined && isAmountOnly(last)) ingredients[ingredients.length - 1] = `${last} ${item}`;
    else ingredients.push(/[,(-]$/.test(line) ? line : group ? `${item} (for the ${group})` : item);
  };
  const addStep = (line: string, starts: boolean) => {
    const last = steps.at(-1);
    if (last === undefined || starts || isNewStep) steps.push(line);
    else if (isNumbered || !/[.!?:)]$/.test(last) || /^[a-z]/.test(line)) steps[steps.length - 1] = last.replace(/([a-z])-$/, "$1") + (/[a-z]-$/.test(last) ? "" : " ") + line;
    else steps.push(line);
    isNewStep = false;
  };
  function read(raw: string) {
    const line = tidy(raw);
    if (!line) { afterGap = true; return; }
    const gap = afterGap;
    afterGap = false;
    for (const [to, words] of HEADINGS) {
      const found = words.exec(line);
      // "Steps" alone, "Ingredients:" with more behind it, but not "Notes on a sentence".
      if (!found) continue;
      part = to; group = ""; isNewStep = true;
      const rest = line.slice(found[0].length);
      if (rest) (to === "ingredients" ? rest.split(/[,;]\s*(?=[\d¼½¾⅓⅔⅛])/) : [rest]).forEach(read);
      return;
    }
    if (part === "skip") { left.push(line); return; }
    if (JUNK.test(line)) return;
    if (part !== "steps" && part !== "note") {
      const bits = line.split(/\s*[|•·]\s*|\s{2,}|,\s*(?=(?:serves|prep|cook|total)\b)/i).filter(Boolean), took = bits.filter(b => takeFact(b, facts));
      if (took.length === bits.length) return;
      if (took.length) { left.push(line); return; }
    }
    if (part === "steps" && /^(?:serves|servings|yields?|feeds|(?:prep|cook|total)\w*\s+time)\b/i.test(line) && takeFact(line, facts)) return;
    if (part === "note") { note.push(line); return; }
    if (!title && part === "top" && !isIngredient(line) && !NUMBERED.test(line)) { title = calm(line.replace(/\s*[:.]$/, "")); return; }
    if (part === "steps") {
      if (ALONE.test(line)) { isNewStep = isNumbered = true; return; }
      const number = NUMBERED.exec(line);
      if (number) { isNumbered = true; addStep(line.slice(number[0].length), true); return; }
      // A paragraph of its own under numbered steps is a note, the way Send writes it.
      if (isNumbered && gap && !isNewStep && /^[A-Z]/.test(line) && /[.!?)]$/.test(steps.at(-1) ?? "")) { part = "note"; note.push(line); return; }
      addStep(line, false);
      return;
    }
    if (NUMBERED.test(line) || isStep(line)) {
      // A numbered list of ingredients, unless the steps are what is numbered.
      const bare = line.replace(NUMBERED, "");
      if (part === "ingredients" && isIngredient(bare) && !isStep(bare)) { addIngredient(bare); return; }
      if (part === "ingredients" || ingredients.length || NUMBERED.test(line)) { part = "steps"; afterGap = false; read(line); return; }
    }
    const heading = /^(?:for\s+(?:the\s+)?)?([\p{L} ]{3,24}):$/iu.exec(line) ?? /^for\s+the\s+([\p{L} ]{3,24})$/iu.exec(line);
    if (heading && (part === "ingredients" || ingredients.length)) {
      const name = heading[1]!.trim().toLowerCase();
      // "Then add:" on an old card is something to do, not a part of the dish like "Sauce:".
      if (name.split(" ").some(w => VERBS.has(w) || w === "cream" && / together$/.test(name)) && !/^for\b/i.test(line)) { group = ""; left.push(line); } else group = name;
      return;
    }
    if (isIngredient(line) || /^[\d\s./¼½¾⅓⅔⅛-]+$/.test(line)) { part = "ingredients"; addIngredient(line); return; }
    if (part === "ingredients") {
      if (wordsIn(line) > 9 && /[.!]$/.test(line)) { part = "steps"; addStep(line, true); } else addIngredient(line);
      return;
    }
    left.push(line);
  }
  text.replace(/\r\n?/g, "\n").split("\n").forEach(read);
  const split = steps.length === 1 && sentences(steps[0]!).length > 2 ? sentences(steps[0]!) : steps.flatMap(s => s.length > 1000 ? sentences(s) : [s]);
  // "Preheat the oven." was the first line, and the recipe has no name.
  if (title && isStep(title) && !ingredients.length && split.length) { split.unshift(title); title = ""; }
  const written = ingredients.map(i => hasAmount(i) ? writeIngredient(readIngredient(i)) : i);
  const minutes = facts.total ?? (facts.parts || undefined), { serves: people, minutes: time } = recipeSchema.shape;
  return {
    title, course: COURSE_NAMES.find(([, words]) => words.test(title))?.[0], kind: facts.kind, serves: people.safeParse(facts.serves).success ? facts.serves : undefined, minutes: time.safeParse(minutes).success ? minutes : undefined,
    ingredients: written, steps: split, note: note.join("\n").slice(0, 1000), check: written.filter(i => isMeasured.test(i)), left,
  };
}
