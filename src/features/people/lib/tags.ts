/** Tags to choose from. People can make their own too. Each has an icon in tag-icon.tsx. */
export const TAG_IDEAS = [
  { group: "Friends", tags: ["Close friend", "Friend", "Neighbor", "Roommate", "Yeshiva", "Seminary", "Camp", "Work"] },
  { group: "Family", tags: ["Parent", "Sibling", "Grandparent", "Cousin", "In-law", "Relative"] },
  { group: "Shul and learning", tags: ["From shul", "Rabbi", "Rebbetzin", "Teacher", "Shiur", "Gabbai"] },
  { group: "At the Shabbos table", tags: ["Always welcome", "Hosts us", "Stays over", "Great singer", "Dvar Torah", "Brings dessert", "Vegetarian"] },
  { group: "Good to know", tags: ["Babysitter", "Carpool", "Doctor", "Handyman", "Shadchan"] },
] as const;
/** Shown first, before opening the whole list. */
export const QUICK_TAGS = ["Friend", "Relative", "Neighbor", "From shul"];
/** The app gives these by itself, from what people do together, so nobody has to keep them right. */
export const GIVEN_TAGS = ["Shares your plan", "Chavrusa", "Super guest", "Shabbos guest", "Past chavrusa"];
export const isGiven = (tag: string) => GIVEN_TAGS.some(t => t.toLowerCase() === tag.trim().toLowerCase());
export const MAX_TAGS = 12;

/** Their own tags, then the ideas, with only what fits the words typed. A tag is in one place only. */
export function tagGroups(used: readonly string[], words: string): { group: string; tags: string[] }[] {
  const asked = words.trim().toLowerCase(), ideas = TAG_IDEAS.flatMap(g => g.tags) as string[], fits = (t: string, group: string) => !asked || t.toLowerCase().includes(asked) || group.toLowerCase().includes(asked);
  return [{ group: "Yours", tags: [...new Set(used)].filter(t => !ideas.includes(t) && !isGiven(t)).sort() }, ...TAG_IDEAS]
    .map(({ group, tags }) => ({ group, tags: [...tags].filter(t => fits(t, group)) })).filter(g => g.tags.length > 0);
}
/** The tag as it is already written, so "neighbor" doesn't become a second one. */
export const spelled = (tag: string, used: readonly string[]) => [...used, ...TAG_IDEAS.flatMap(g => g.tags)].find(t => t.toLowerCase() === tag.trim().toLowerCase()) ?? tag.trim();
