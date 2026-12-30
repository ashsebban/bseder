import { defineTheme } from "../define";

// Only grain: ripe wheat is what you do, and pale barley is what you know. No sky blue, which next to gold looked like a sports
// team, and no green, which looked like grass. The checkmarks are only the
// heads, because a whole stalk is too thin to see that small.
export default defineTheme({
  name: "Wheat & Barley", description: "Ripe wheat and pale barley", art: "moves", counter: true, pair: true, tip: true, ownBar: true, // wheat and barley
  layout: 2, add: "second", shape: "circle", bar: "shine", size: "thick", tick: "both", card: "edge", corners: "round", page: "both",
  light: {
    page: "#FBF1DA", card: "#FFFDF7", text: "#4A3517", main: "#DFAF55", second: "#FEF2D4", blend: ["#E6DDC9", "#FBF1DA", "#F9D9A1"],
    words: "#84560A", bars: "main",
    adjust: { link: "#84560A", "highlight-1-soft": "#FBE4AC", "highlight-2-soft": "#F8EBCB", border: "#EEDFBB" },
  },
  dark: {
    page: "#1E1912", card: "#322A1D", text: "#FBF2DE", main: "#EFBF62", second: "#E3D2A6",
    adjust: { "highlight-1-soft": "#4D4129", "highlight-2-soft": "#453B28", border: "#554932" },
  },
});
