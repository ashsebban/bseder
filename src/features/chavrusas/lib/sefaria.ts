import { bookmark, MASECHTOS, type Unit } from "./learning";

// Sefaria's spelling, where it differs from ours. Each was checked against its own list in December 2026.
const GEMARA: Record<string, string> = {
  Berachos: "Berakhot", Shabbos: "Shabbat", Taanis: "Taanit", Yevamos: "Yevamot", Kesubos: "Ketubot", "Bava Basra": "Bava Batra", Makkos: "Makkot", Shevuos: "Shevuot",
  Horayos: "Horayot", Menachos: "Menachot", Bechoros: "Bekhorot", Arachin: "Arakhin", Kerisus: "Keritot",
};
/** Chofetz Chaim isn't here: we count it in the pages of a printed sefer, which Sefaria doesn't have. */
const OTHERS: Record<string, [title: string, unit: Unit]> = {
  "Kitzur Shulchan Aruch": ["Kitzur Shulchan Arukh", "siman"], "Mesillas Yesharim": ["Mesillat Yesharim", "perek"],
  "Tanya · Likkutei Amarim": ["Tanya, Part I; Likkutei Amarim", "perek"], "Pirkei Avos": ["Pirkei Avot", "perek"],
  "Mishnah Berurah": ["Shulchan Arukh, Orach Chayim", "siman"], // with the Mishnah Berurah beside it
};
const page = (title: string, place: string, beside?: string) => `https://www.sefaria.org/${encodeURIComponent(title.replaceAll(" ", "_"))}.${place}?lang=bi${beside ? `&with=${beside}` : ""}`;

/** How long each sefer is, from @hebcal/learning: mishnayos in each perek, and perakim. Passed in because the unit tests can't load its files. */
export interface Lengths { mishnah: Record<string, number[]>; tanach: Record<string, number> }

/** The place they're holding at, on Sefaria. Null for a sefer or a way of counting it doesn't have. */
export function sefariaUrl(subject: string, unit: Unit, covered: number, { mishnah, tanach }: Lengths): string | null {
  const at = bookmark(subject, unit, covered), isPerek = unit === "perek" || unit === "chapter";
  if (Object.hasOwn(MASECHTOS, subject)) return unit === "amud" || unit === "daf" ? page(GEMARA[subject] ?? subject, unit === "daf" ? `${at}a` : at) : null;
  if (Object.hasOwn(OTHERS, subject)) { const [title, counted] = OTHERS[subject]!; return counted === unit || (counted === "perek" && isPerek) ? page(title, at, subject === "Mishnah Berurah" ? "Mishnah_Berurah" : undefined) : null; }
  if (Object.hasOwn(tanach, subject)) return isPerek && covered < tanach[subject]! ? page(subject === "Nachum" ? "Nahum" : subject, at) : null;
  const name = subject.replace(/^Mishnah /, ""), chapters = name !== subject && Object.hasOwn(mishnah, name) ? mishnah[name]! : null;
  if (!chapters) return null;
  const title = name === "Avot" ? "Pirkei Avot" : name === "Taanit" ? "Mishnah Ta'anit" : subject;
  if (isPerek) return covered < chapters.length ? page(title, at) : null;
  if (unit !== "mishna") return null;
  let left = covered;
  for (const [i, size] of chapters.entries()) { if (left < size) return page(title, `${i + 1}.${left + 1}`); left -= size; }
  return null;
}
