import { defineTheme } from "../define";

// By day, cream and silver: a table that is set and waiting. Silver is what you do, and candle wax is what you know. At night it is dark and
// still, the near black of a midnight sky, and the candles are the only light: warm at the top of the page, and fading as it gets further from them. Not
// purple: that is Havdalah. And the light is cream and rose where it fades, because dark orange is brown. A progress bar is a candle, with its flame.
export default defineTheme({
  name: "Shabbos Candles", description: "Cream and silver by day, candlelight in the dark at night", art: "moves", counter: true, tip: true,
  layout: 2, button: "shine", bar: "glow", size: "thick", page: "glow",
  light: {
    page: "#FAF4E6", card: "#FFFEFA", text: "#3D3C44", main: "#DEE0E5", second: "#F7E8C8", glow: "#FFFFFF",
    mainShades: ["#CBCED6", "#F8F8FA", "#C6C9D2"],
    words: "#62606B", bars: "#EBCB90",
    adjust: { link: "#62606B", "success-solid": "#F0D49E", "success-soft": "#FBF3E0", "highlight-1-soft": "#EFEEEE", "highlight-2-soft": "#FAF0DA", border: "#E9E3D6" },
  },
  dark: {
    page: "#05070F", card: "#0F1322", text: "#FFF8EA", main: "#FFEBC6", second: "#FFD596", glow: "#4A3F48",
    mainShades: ["#FFDDA6", "#FFF9E8", "#FFDBA0"],
    adjust: { "highlight-1-soft": "#262B40", "highlight-2-soft": "#1C2134", border: "#272C40" },
  },
});
