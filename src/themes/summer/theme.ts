import { defineTheme } from "../define";

// The lake in Tammuz: a cold ice pop is what you do, the sun is what you know, and the water is only behind them. The checkmarks are suns
// and ice pops, taking turns, and a progress bar has the stripes of a deck chair.
export default defineTheme({
  name: "Summer", description: "Sunshine, ice pops and cool water", art: true, counter: true, pair: true, // suns and ice pops
  layout: 2, shape: "circle", bar: "stripes", size: "thick", tick: "both", corners: "round",
  light: {
    page: "#FFF9E8", card: "#FFFFFC", text: "#21485A", main: "#CC4530", second: "#FFD772", blend: ["#CDEFF3", "#FFF9E8", "#FFEBB4"],
    words: "main", bars: "#FF9A4D",
    adjust: { "highlight-1-soft": "#FFE4D2", "highlight-2-soft": "#FFF0C2", border: "#F5E6C4" },
  },
  dark: {
    page: "#0C2843", card: "#18425F", text: "#FFF8EA", main: "#FF9E78", second: "#FFDC82",
    bars: "#FFB05E",
    adjust: { "highlight-1-soft": "#2B5A78", "highlight-2-soft": "#235070", border: "#33597A" },
  },
});
