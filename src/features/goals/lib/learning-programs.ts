// Stable goal keys. Daf Yomi predates the Hebcal integration.
export const PROGRAMS = [
  ["daf-yomi", "Daf Yomi", "Gemara & Mishnah", "One daf a day"],
  ["dirshuAmudYomi", "Amud Yomi · Dirshu", "Gemara & Mishnah", "One amud a day"],
  ["dafWeekly", "Daf a Week", "Gemara & Mishnah", "One daf each week"],
  ["yerushalmi-vilna", "Yerushalmi Yomi · Vilna", "Gemara & Mishnah", "Vilna edition"],
  ["yerushalmi-schottenstein", "Yerushalmi Yomi · Schottenstein", "Gemara & Mishnah", "Schottenstein pagination"],
  ["mishnaYomi", "Mishnah Yomis", "Gemara & Mishnah", "Two mishnayos a day"],
  ["perekYomi", "Perek Yomi", "Gemara & Mishnah", "One perek of Mishnah a day"],
  ["dirshuDafHalacha", "Daf Hayomi B’Halacha", "Halacha", "Dirshu · Mishnah Berurah"],
  ["rambam1", "Rambam · One perek", "Halacha", "One chapter a day"],
  ["rambam3", "Rambam · Three perakim", "Halacha", "Three chapters a day"],
  ["seferHaMitzvot", "Sefer Hamitzvos", "Halacha", "Rambam’s daily mitzvos"],
  ["kitzurShulchanAruch", "Kitzur Shulchan Aruch", "Halacha", "Daily se’ifim"],
  ["arukhHaShulchanYomi", "Aruch Hashulchan Yomi", "Halacha", "One portion a day"],
  ["nachYomi", "Nach Yomi", "Tanach", "One perek of Nach a day"],
  ["tanakhYomi", "Tanach Yomi", "Tanach", "Tanach in one year"],
  ["929", "929 · Tanach B’yachad", "Tanach", "Sunday through Thursday"],
  ["psalms", "Tehillim Yomi", "Tanach", "Finish each Hebrew month"],
  ["chofetzChaim", "Chofetz Chaim", "Mussar", "Hilchos shemiras halashon"],
  ["shemiratHaLashon", "Shemiras Halashon", "Mussar", "Daily mussar on speech"],
  ["tanyaYomi", "Tanya Yomi", "Chassidus", "Tanya in one year"],
] as const;

export type LearningKey = typeof PROGRAMS[number][0];
export const learningKeys = PROGRAMS.map(([key]) => key);
export const learningId = (key: LearningKey) => key === "daf-yomi" ? "__pack_daf_yomi__" : `__learn_${key}__`;
