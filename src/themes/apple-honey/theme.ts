import { defineTheme } from "../define";

// Rosh Hashanah: the apple is what you do, the honey is what you know. The page itself is honey by day and deep apple red at night.
// By day thin things are apple red, because thin honey turns brown.
// At night the buttons stay real apple red, and only links are lighter, so they can be read.
export default defineTheme({
  name: "Apple & Honey", description: "Apple red and golden honey", art: "moves", counter: true, pair: true, // apples
  layout: 2, shape: "circle", fill: "gradient", tick: "both",
  light: {
    page: "#FDEBC0", card: "#FFF9E9", text: "#5E1A26", main: "#B5333F", second: "#F9D27A",
    secondShades: ["#F0B94E", "#F9D27A", "#FDE8B4"],
    tile: { background: "linear-gradient(165deg, #FCE3A4, #F8CF78)", picture: "#B5333F" },
    words: "#8F2634", bars: "main",
    adjust: { "success-solid": "#8F2634", "success-soft": "#FBE0D2", border: "#F0DBAA", "card-soft": "#FDF0CF" },
  },
  dark: {
    page: "#380C1B", card: "#54172A", text: "#FFF1DA", main: "#C93A48", second: "#FFD683",
    secondShades: ["#F2BC58", "#FFD683", "#FFECC0"],
    tile: { background: "linear-gradient(165deg, #A83246, #86243A 60%, #6B1C32)", picture: "#FFD683" },
    adjust: { link: "#FF9F9A", border: "#75283C", "highlight-1-soft": "#74263A", "highlight-2-soft": "#6B2536" },
  },
});
