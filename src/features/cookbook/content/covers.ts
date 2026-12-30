// The covers of the mini cookbooks. Each is a small tile in public/cookbooks that repeats, drawn for Beseder. They are pictures of
// real things, so they keep their own colors in every theme. `ribbon` is the bookmark, `size` is how big a tile is on a small book.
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
  stars: { name: "Stars", ribbon: "#F4CB64", size: 56 },
} as const;
export type Cover = keyof typeof COVERS;
export const COVER_IDS = Object.keys(COVERS) as [Cover, ...Cover[]];
export const isCover = (id: string): id is Cover => id in COVERS;

/** The ones to choose from. The stars are for the Starred book. */
export const CHOICES = COVER_IDS.filter(c => c !== "stars");
/** Names to start from, each with a cover that goes with it. */
export const IDEAS: readonly { name: string; cover: Cover }[] = [
  { name: "Favorites", cover: "cherries" }, { name: "Mom’s dishes", cover: "daisies" }, { name: "Things to try", cover: "lemons" },
  { name: "Experiments", cover: "mushrooms" }, { name: "Shabbos", cover: "wheat" }, { name: "Quick suppers", cover: "peppers" },
];
/** A new book gets one the shelf doesn't have yet. */
export const nextCover = (used: readonly Cover[]): Cover => CHOICES.find(c => !used.includes(c)) ?? CHOICES[used.length % CHOICES.length]!;
