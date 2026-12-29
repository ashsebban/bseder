import { HDate } from "@hebcal/core";
import { getLeyningOnDate, type Aliyah, type Leyning } from "@hebcal/leyning";

export interface Aliya { name: string; where: string; url: string }
export interface Reading { aliyos: Aliya[]; whole: string; haftarah: { where: string; url: string } | null }

/** Our spelling of the books, which the library has in English. */
const BOOKS: Record<string, string> = {
  Genesis: "Bereishis", Exodus: "Shemos", Leviticus: "Vayikra", Numbers: "Bamidbar", Deuteronomy: "Devarim", Joshua: "Yehoshua", Judges: "Shoftim",
  "I Samuel": "Shmuel I", "II Samuel": "Shmuel II", "I Kings": "Melachim I", "II Kings": "Melachim II", Isaiah: "Yeshaya", Jeremiah: "Yirmiyah", Ezekiel: "Yechezkel",
  Hosea: "Hoshea", Joel: "Yoel", Amos: "Amos", Obadiah: "Ovadiah", Jonah: "Yonah", Micah: "Michah", Habakkuk: "Chavakuk", Zephaniah: "Tzefaniah", Zechariah: "Zechariah", Malachi: "Malachi",
};
const ALIYOS = ["Kohen", "Levi", "Shlishi", "Revi’i", "Chamishi", "Shishi", "Shevi’i"];

function range(a: Aliyah) {
  if (a.b === a.e) return { short: a.b, ref: a.b.replace(":", ".") };
  const [chapter] = a.b.split(":"), [endChapter, endVerse] = a.e.split(":");
  const end = chapter === endChapter ? endVerse! : a.e;
  return { short: `${a.b}–${end}`, ref: `${a.b}-${end}`.replaceAll(":", ".") };
}
const where = (a: Aliyah) => `${BOOKS[a.k] ?? a.k} ${range(a).short}`;
/** Hebrew and English side by side, with Rashi open when asked. */
const sefaria = (a: Aliyah, rashi = false) => `https://www.sefaria.org/${a.k.replaceAll(" ", "_")}.${range(a).ref}?lang=bi${rashi ? "&with=Rashi" : ""}`;

/** What is read on a day, or nothing if the library has no reading for it. */
export function readingOn(day: Date, isIsrael: boolean, isSephardi: boolean): Reading | null {
  const found = getLeyningOnDate(new HDate(day), isIsrael) as Leyning | undefined;
  const parts = ALIYOS.flatMap((name, i) => { const a = found?.fullkriyah?.[String(i + 1)]; return a ? [{ name, a }] : []; });
  if (!found || !parts.length) return null;
  const first = parts[0]!.a, last = parts.at(-1)!.a;
  const haft = [(isSephardi && found.seph) || found.haft].flat().filter((a): a is Aliyah => !!a);
  return {
    aliyos: parts.map(({ name, a }) => ({ name, where: where(a), url: sefaria(a, true) })),
    whole: sefaria(first.k === last.k ? { ...first, e: last.e } : first, true),
    haftarah: haft[0] ? { where: haft.map((a, i) => i && a.k === haft[0]!.k ? range(a).short : where(a)).join(", "), url: sefaria(haft[0]) } : null,
  };
}

// YUTorah's page for each parsha, only where we have seen the page. Add one after opening it.
const SHIURIM = new Set(["Shemot", "Vaera", "Bo", "Beshalach", "Yitro", "Mishpatim"]);
export const shiurimFor = (calendarName: string | undefined) => calendarName && SHIURIM.has(calendarName) ? `https://www.yutorah.org/categories/Parsha/${calendarName}` : null;
