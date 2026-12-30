import { defineTheme } from "../define";

// Crimson and blush. Roses have green leaves, so there is a little green, but only on leaves, streaks and small dots.
// Missed is plum, because red would look like done.
export default defineTheme({
  name: "Rose Garden", description: "Sissinghurst, England · Blush pink and crimson", art: "moves", plus: true, counter: true, tip: true, // roses
  layout: 2, size: "thick", tick: "picture",
  light: {
    page: "#FDE6EB", card: "#FFFFFF", text: "#541B33", main: "#C4204B", second: "#F78FAA", extra: "#4C8F55",
    tile: { background: "linear-gradient(#FFC4D1, #FFC4D1)", picture: "#C4204B" },
    missed: "#6E2150",
    adjust: { "card-soft": "#FFF0F3", info: "#A01C4C", "highlight-1-soft": "#FFDDE5", "highlight-2": "#24592F", "missed-solid": "#7D2459" },
  },
  dark: {
    page: "#240C26", card: "#43183C", text: "#FFF0F4", main: "#FF7A97", second: "#FFC3D0", extra: "#A6DFAC",
    tile: { background: "linear-gradient(#8A1D52, #8A1D52)", picture: "#FFD3DD" },
    missed: "#6A2A7C",
    adjust: { "highlight-1-soft": "#7A1F49", "highlight-2-soft": "#5E1C50", "highlight-2": "#A6DFAC", "missed-solid": "#D28BE0" },
  },
});
