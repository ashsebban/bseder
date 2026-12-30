import { defineTheme } from "../define";

// The bag from the makolet: the chocolate is what you do, the bag's blue is around it. By day the blue is too pale for thin things.
export default defineTheme({
  name: "Choco B'Sakit", description: "Chocolate milk in a bag", art: "moves", tip: true,
  layout: 2, button: "frame", add: "ring", shape: "circle", bar: "stripes", size: "thick", card: "edge", corners: "round", page: "stripes",
  light: {
    page: "#FCF4EC", card: "#FFFDFA", text: "#472A20", main: "#8B503F", second: "#AFD6F0", glow: "#F3E3D2",
    words: "main", bars: "main",
  },
  dark: {
    page: "#2A1A1C", card: "#432B2E", text: "#FFF1E6", main: "#EBB797", second: "#AED8F4", glow: "#573630",
    adjust: { "highlight-2-soft": "#45495C" }, // a dark blue this strong looks like ink on chocolate
  },
});
