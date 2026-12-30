import { defineTheme } from "../define";

// The boards of the Mishkan: acacia, oiled. Dark boards are what you do, light ones are what you know, and both have a grain.
export default defineTheme({
  name: "Atzei Shittim", description: "Warm, carved acacia wood", art: true, plus: true,
  layout: 2, button: "grain", add: "picture", fill: "grain", size: "thick", card: "edge", page: "grain",
  light: {
    page: "#EBD3AE", card: "#FFF9EF", text: "#472A13", main: "#95572A", second: "#DDAE74",
    words: "#8A4E22", bars: "#C08347",
    adjust: { link: "#8A4E22", "highlight-1-soft": "#F6DFBF", "highlight-2-soft": "#F5E3C8", border: "#E9D5B6" },
  },
  dark: {
    page: "#26170E", card: "#3D2718", text: "#FBEEDC", main: "#D79A5E", second: "#E9C594",
    adjust: { "highlight-1-soft": "#573A24", "highlight-2-soft": "#50351F", border: "#5E3F28" },
  },
});
