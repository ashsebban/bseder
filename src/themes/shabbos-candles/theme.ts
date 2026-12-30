import { defineTheme } from "../define";

// By day, silver and candles: the silver is what you do, and candle white with a little gold is what you know. By night the candles are lit:
// their light is on everything you do, on the deep violet blue of a sky after sunset. A progress bar is a candle, with its flame.
export default defineTheme({
  name: "Shabbos Candles", description: "Silver and white by day, candles lighting up the home at night", art: "moves", counter: true, tip: true,
  layout: 2, button: "shine", bar: "glow", size: "thick", page: "glow",
  light: {
    page: "#EEF1F6", card: "#FFFFFF", text: "#3C4158", main: "#DDE2EB", second: "#FBEBC4", glow: "#FBFCFE",
    mainShades: ["#C9D0DC", "#F6F8FB", "#C3CBD8"],
    words: "#59617C", bars: "#F3D188",
    adjust: { link: "#59617C", "success-solid": "#F3D188", "success-soft": "#FDF5E0", "highlight-1-soft": "#E6EAF3", "highlight-2-soft": "#FDF3DA", border: "#DEE3EC" },
  },
  dark: {
    page: "#150F3A", card: "#271E5A", text: "#FBF7FF", main: "#FFF0C9", second: "#FFD98E", glow: "#4A3690",
    mainShades: ["#FFE4A8", "#FFF9E6", "#FFE2A2"],
    adjust: { "highlight-1-soft": "#443785", "highlight-2-soft": "#3A2E78", border: "#443A82" },
  },
});
