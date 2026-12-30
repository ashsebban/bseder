// The covers of the mini cookbooks. Each is a small tile in public/cookbooks that repeats, drawn for Beseder. They are pictures of
// real things, so they keep their own colors in every theme, a little dimmer at night. "theme" is the exception: it is painted in the theme's colors. `ribbon` is the bookmark, `size` is how big a tile is on a small book.
export const COVERS = {
  cherries: { name: "Cherries", ribbon: "#C93C51", size: 56 },
  lemons: { name: "Lemons", ribbon: "#E0A92E", size: 56 },
  daisies: { name: "Daisies", ribbon: "#F1BE45", size: 56 },
  hearts: { name: "Hearts", ribbon: "#B9574B", size: 44 },
  pomegranates: { name: "Pomegranates", ribbon: "#A93A4C", size: 56 },
  mushrooms: { name: "Mushrooms", ribbon: "#D2664F", size: 56 },
  olives: { name: "Olives", ribbon: "#6B3F55", size: 56 },
  wheat: { name: "Wheat", ribbon: "#D9A94E", size: 56 },
  peppers: { name: "Chili peppers", ribbon: "#D8503F", size: 56 },
  utensils: { name: "Whisks and spoons", ribbon: "#E0B77C", size: 56 },
  gingham: { name: "Gingham", ribbon: "#4F7560", size: 24 },
  stripes: { name: "Stripes", ribbon: "#B4553F", size: 24 },
  theme: { name: "Matches my theme", ribbon: "rgb(var(--color-brand-strong))", size: 52 },
  stars: { name: "Stars", ribbon: "#F4CB64", size: 56 },
} as const;
export type Cover = keyof typeof COVERS;
export const COVER_IDS = Object.keys(COVERS) as [Cover, ...Cover[]];
export const isCover = (id: string): id is Cover => id in COVERS;

/** The ones to choose from. The stars are for the Starred book. */
export const CHOICES = COVER_IDS.filter(c => c !== "stars");
/** The writing on the label. `sizes` are for short names, longer ones, and the longest that fit, in px. The font files are in lettering.css. */
export const LETTERINGS = {
  classic: { name: "Classic", family: "ui-serif, Georgia, serif", weight: 600, sizes: [15, 12.5, 11], line: 1.15 },
  hand: { name: "Handwritten", family: "'Beseder Hand', cursive", weight: 700, sizes: [21, 17.5, 15.5], line: 0.95 },
  round: { name: "Round", family: "'Beseder Round', ui-rounded, sans-serif", weight: 600, sizes: [15.5, 13, 11.5], line: 1.1 },
  type: { name: "Typewriter", family: "'Beseder Type', ui-monospace, monospace", weight: 400, sizes: [14.5, 12, 11], line: 1.15 },
} as const;
export type Lettering = keyof typeof LETTERINGS;
export const LETTERING_IDS = Object.keys(LETTERINGS) as [Lettering, ...Lettering[]];
export const isLettering = (id: string): id is Lettering => id in LETTERINGS;
/** As long as a name can be and still be read on a little label. */
export const MAX_NAME = 32;
/** How big to write a name so all of it fits: by its longest word, and by how much there is. */
export function labelSize(name: string, lettering: Lettering): number {
  const longest = Math.max(...name.trim().split(/\s+/).map(w => w.length)), [big, middle, small] = LETTERINGS[lettering].sizes;
  return longest > 12 || name.length > 26 ? small : longest > 9 || name.length > 18 ? middle : big;
}

/** Names to start from, each with a cover and lettering that go with it. */
export const IDEAS: readonly { name: string; cover: Cover; lettering: Lettering }[] = [
  { name: "Favorites", cover: "cherries", lettering: "classic" }, { name: "Mom’s dishes", cover: "daisies", lettering: "hand" }, { name: "Things to try", cover: "lemons", lettering: "round" },
  { name: "Experiments", cover: "mushrooms", lettering: "type" }, { name: "Shabbos", cover: "wheat", lettering: "classic" }, { name: "Quick suppers", cover: "peppers", lettering: "round" },
];
/** A new book gets one the shelf doesn't have yet. */
export const nextCover = (used: readonly Cover[]): Cover => CHOICES.find(c => !used.includes(c)) ?? CHOICES[used.length % CHOICES.length]!;
