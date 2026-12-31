import { defineTheme } from "../define";

// The curtain of the Mishkan, woven of techelet, argaman, tola'at shani and white linen (Shemos 26:31): the three dyes together are what you
// do, and the gold of its hooks and pillars is what you know. Only a big button runs through all three, as the curtain does. Words and thin things are one color, argaman, which is the
// middle one. A progress bar and the + are a cord of the three wools.
export default defineTheme({
  name: "Parochet", description: "Techelet, argaman, tola'at shani and linen, on hooks of gold", art: true, plus: true, counter: true, // skeins of wool
  layout: 2, button: "gradient", add: "picture", bar: "picture", size: "thick", card: "edge",
  light: {
    page: "#FAF5EB", card: "#FFFEFB", text: "#2C2348", main: "#6B3585", second: "#F6D994",
    mainShades: ["#2450B4", "#6F3689", "#AE2A40"], secondShades: ["#EDBF62", "#F6D994", "#FCEBC4"], words: "main", bars: "#E3B552",
  },
  dark: {
    page: "#110D20", card: "#231B3C", text: "#FBF6FF", main: "#8A47A8", second: "#F6D691",
    mainShades: ["#2F5FD0", "#8544A2", "#C4364E"], secondShades: ["#F0BE68", "#F6D691", "#FFEBC2"],
  },
});
