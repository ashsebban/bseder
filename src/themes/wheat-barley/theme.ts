import { defineTheme } from "../define";

// Only grain: ripe wheat is what you do, and pale barley is what you know. No sky blue, which next to gold looked like a sports
// team, and no green, which looked like grass.
export default defineTheme({
  name: "Wheat & Barley", description: "Ripe wheat and pale barley", art: true, counter: true, pair: true, // wheat and barley
  layout: 2, shape: "circle", fill: "gradient", bar: "rind", size: "thick", tick: "both", card: "edge", corners: "round", page: "both",
  light: {
    page: "#FBF1DA", card: "#FFFDF7", text: "#4A3517", main: "#F2B637", second: "#FEF2D4",
    secondShades: ["#F6DD9F", "#FAE9BD", "#FEF5E0"],
    tile: { background: "linear-gradient(165deg, #F3E2B8, #FBF1D8 60%, #F9E3AE)", picture: "#8A5B0C" },
    words: "#84560A", bars: "#BE8A30",
    adjust: { link: "#84560A", "highlight-1-soft": "#FBE4AC", "highlight-2-soft": "#F8EBCB", border: "#EEDFBB" },
  },
  dark: {
    page: "#1E1912", card: "#322A1D", text: "#FBF2DE", main: "#EFBF62", second: "#E3D2A6",
    secondShades: ["#CFBB87", "#E3D2A6", "#F3E8CB"],
    adjust: { "highlight-1-soft": "#4D4129", "highlight-2-soft": "#453B28", border: "#554932" },
  },
});
