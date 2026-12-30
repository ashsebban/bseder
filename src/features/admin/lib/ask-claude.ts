// What the theme builder copies: the line for a theme's form, and a whole request for Claude.
import { slug, type Form } from "../../../themes/define";
import { PARTS, plain, type TryOut } from "../../../themes/menu";

const MODES = ["light", "dark"] as const;
/** The line for the theme's form. */
export function describe(form: Form, tryOut: TryOut) {
  const now = { ...form, ...tryOut };
  const colors = MODES.flatMap(m => { const c = tryOut.colors?.[m]; return c ? [`${m} main: "${c.main}"${c.second ? `, second: "${c.second}"` : ""}`] : []; });
  const blend = MODES.filter(m => tryOut.blend?.[m] !== undefined).map(m => `${m} blend: ${JSON.stringify(tryOut.blend![m])}`);
  return `${form.name}: ` + [`layout: ${now.layout}`, ...PARTS.filter(p => now[p] && now[p] !== plain(p)).map(p => `${p}: "${now[p]}"`), ...colors, ...blend].join(", ");
}

type Request = { label: string; words: string; /** Drawings to make, in the theme's picture folder. */ draws?: string[]; /** The finish that shows them. */ choose?: string; /** It changes the header picture. */ header?: true };
export const REQUESTS = {
  colors: { label: "Match colors to the picture", words: "Match the colors to the illustration. Take the main and second color from what is drawn in the header, for day and for night." },
  picture: { label: "Match the picture to colors", words: "Match the illustration to the colors. Repaint the header picture so it goes with the theme's main and second color. Keep what is in it and its shapes.", header: true },
  bar: { label: "Draw a progress bar", words: "Draw a progress bar for this theme: a small drawing that repeats along it.", draws: ["bar-light.svg", "bar-dark.svg"], choose: 'bar: "picture"' },
  tick: { label: "Draw a checkmark", words: "Draw a checkmark for this theme: a little picture that means done. It has to be clear at 24 pixels.", draws: ["tick.svg"], choose: 'tick: "picture"' },
  add: { label: "Draw a + button", words: "Draw a + button for this theme: a drawing with a middle dark enough for a white +.", draws: ["add.svg"], choose: 'add: "picture" and plus: true' },
  page: { label: "Draw a background", words: "Draw a background for this theme: a faint drawing that repeats behind the page, with words still easy to read on it.", draws: ["page.svg"], choose: 'page: "picture"' },
} as const satisfies Record<string, Request>;
export type RequestName = keyof typeof REQUESTS;

/** Everything Claude needs to start, so nobody has to explain which theme it was. `art`: the files of the header picture. */
export function askClaude({ form, tryOut, dark, wants, words, art }: { form: Form; tryOut: TryOut; dark: boolean; wants: RequestName[]; words: string; art: string[] }) {
  const folder = slug(form.name), asked: Request[] = wants.map(w => REQUESTS[w]), changed = Object.keys(tryOut), own = words.trim();
  const files = [
    `src/themes/${folder}/theme.ts (its colors, layout and finishes)`,
    ...asked.flatMap(r => (r.draws ?? []).map(d => `public/themes/${folder}/${d} (then ${r.choose} in theme.ts)`)),
    ...(asked.some(r => r.header) ? art.map(a => `public${a.replace(/^https?:\/\/[^/]+/, "").replace(/\?.*/, "")} (the header picture)`) : []),
  ];
  return [
    `Beseder theme request: ${form.name}, looking at it by ${dark ? "night" : "day"}.`,
    "What I want:\n" + [...asked.map(r => r.words), ...(own ? [own] : [])].map(w => `- ${w}`).join("\n"),
    changed.length ? `My changes in the theme builder, to keep (${changed.join(", ")}). The whole design is now:\n${describe(form, tryOut)}` : `I haven't changed anything in the theme builder. The design is:\n${describe(form, tryOut)}`,
    "Files to change:\n" + files.map(f => `- ${f}`).join("\n"),
    "Read docs/DESIGN.md first. Keep words readable, by day and by night. Show me pictures of both before anything goes live, and ask before you merge.",
  ].join("\n\n");
}
