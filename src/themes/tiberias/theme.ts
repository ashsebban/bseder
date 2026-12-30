import { defineTheme } from "../define";

// Tiberias is water: the deep teal of the Kinneret, and the pale aqua at its edge. A progress bar is waves, and the + is where a drop fell in.
export default defineTheme({
  name: "Tiberias", description: "City of water · morning on the Kinneret", art: "moves", plus: true, counter: true, // sailboats
  layout: 2, add: "picture", fill: "gradient", bar: "picture", size: "thick", tick: "picture",
  light: {
    page: "#E3F5F5", card: "#FFFFFF", text: "#12465A", main: "#0E7C92", second: "#9ADFDC",
    secondShades: ["#63C9C9", "#9ADFDC", "#DCF7F1"],
    tile: { background: "linear-gradient(165deg, #A6E4E1, #C9F0EC 55%, #FFF1DC)", picture: "#0E7C92" },
    words: "#0B5F69",
    adjust: { progress: "#2FA7AC", "success-solid": "#12808B", "highlight-1-soft": "#D0EAF2", border: "#CDE9E9" },
  },
  dark: {
    page: "#07233A", card: "#10395A", text: "#F0FCFC", main: "#62CDE4", second: "#AEEFE3",
    secondShades: ["#6BD3CB", "#AEEFE3", "#E6FBF5"],
    tile: { background: "linear-gradient(165deg, #1F8A9A, #186C85 55%, #14527A)", picture: "#C8F5EB" },
    missed: "#7A4668",
    adjust: { border: "#22557A", "highlight-1-soft": "#17557A", "highlight-2-soft": "#15506F" },
  },
});
