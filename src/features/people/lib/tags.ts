/** Few on purpose: how someone knows them, and what a host has to know. Anything else, people type themselves. */
export const TAG_IDEAS = [
  { group: "How you know them", tags: ["Family", "Friend", "Neighbor", "Rav", "From shul", "Work"] },
  { group: "Shabbos meals", tags: ["Host", "Guest"] },
  { group: "When they come", tags: ["Vegetarian", "Gluten free", "Stays over"] },
] as const;
const IDEAS: readonly string[] = TAG_IDEAS.flatMap(g => g.tags);
/** For planning a meal, so they are shown there and not in the list of people. */
export const VISIT_TAGS: readonly string[] = TAG_IDEAS[2].tags;
/** The app gives these by itself, from what people do together, so nobody has to keep them right. */
export const GIVEN_TAGS = ["Shares your plan", "Chavrusa", "Super host", "Super guest", "Past chavrusa"];
/** Host and Guest come by themselves after a meal too, but someone can say so before there was one. */
export const TAG_ORDER = ["Shares your plan", "Chavrusa", "Super host", "Super guest", "Host", "Guest", "Past chavrusa"];
export const isGiven = (tag: string) => GIVEN_TAGS.some(t => t.toLowerCase() === tag.trim().toLowerCase());
export const MAX_TAGS = 12;

/** The ones people made themselves. */
export const ownTags = (used: readonly string[]) => [...new Set(used)].filter(t => !IDEAS.includes(t) && !isGiven(t)).sort();
/** The tag as it is already written, so "neighbor" doesn't become a second one. */
export const spelled = (tag: string, used: readonly string[]) => [...used, ...IDEAS].find(t => t.toLowerCase() === tag.trim().toLowerCase()) ?? tag.trim();
