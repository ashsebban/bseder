import { defineTheme } from "../define";

// Crimson and blush. Roses have green leaves, so there is a little green, but only on leaves, streaks and small dots.
// Missed is plum, because red would look like done.
export default defineTheme({
  name: "Rose Garden", description: "Sissinghurst, England · Blush pink and crimson", art: true, counter: true, // roses
  light: {
    page: "#FDE6EB", card: "#FFFFFF", text: "#541B33", do: "#C4204B", know: "#F78FAA", extra: "#4C8F55",
    tile: { background: "linear-gradient(165deg, #FF9FB6, #FFC4D1 55%, #FFDCE4)", picture: "#C4204B" },
    missed: "#6E2150",
    change: { "card-soft": "#FFF0F3", info: "#A01C4C", "highlight-1-soft": "#FFDDE5", "highlight-2": "#24592F", "missed-solid": "#7D2459", "on-holiday": "#8F1C42" },
  },
  dark: {
    page: "#240C26", card: "#43183C", text: "#FFF0F4", do: "#FF7A97", know: "#FFC3D0", extra: "#A6DFAC",
    tile: { background: "linear-gradient(165deg, #C52A5B, #8A1D52 60%, #5E1C50)", picture: "#FFD3DD" },
    missed: "#6A2A7C",
    change: { "highlight-1-soft": "#7A1F49", "highlight-2-soft": "#5E1C50", holiday: "#A3245A", "on-holiday": "#FFF0F4", "highlight-2": "#A6DFAC", "missed-solid": "#D28BE0" },
  },
});
