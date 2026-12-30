import { defineTheme } from "../define";

// The silver candlesticks are what you do, the candlelight is what you know. By day thin things are the pewter in the silver's shadows,
// because thin silver and thin candlelight both disappear on ivory.
export default defineTheme({
  name: "Shabbos Candles", description: "Silver and ivory by day, a home filled with candlelight by night", art: true, counter: true, tip: true,
  layout: 2, button: "shine", fill: "gradient", page: "glow",
  light: {
    glow: "#FFE9B8", page: "#FBF3E3", card: "#FFFDF8", text: "#463F50", main: "#DEE1E8", second: "#F9E1A6",
    mainShades: ["#CDD2DB", "#F6F7F9", "#BCC3CF"],
    secondShades: ["#F3CF7C", "#F9E1A6", "#FEF1D0"],
    tile: { background: "linear-gradient(165deg, #FEF2D2, #F9E1A6)", picture: "#5B5570" },
    words: "#5B5570", bars: "#5B5570",
    adjust: { link: "#5B5570", "success-solid": "#F6D88F", "success-soft": "#FCEFD0", "highlight-1-soft": "#F0ECF6", border: "#ECE0CB" },
  },
  dark: {
    glow: "#7A5470", page: "#2A1938", card: "#3F2A52", text: "#FFF5E6", main: "#E3E6EE", second: "#FFDF9F",
    mainShades: ["#C3C9D6", "#F6F7FB", "#CDD2DE"],
    secondShades: ["#F8C873", "#FFDF9F", "#FFF0CF"],
    tile: { background: "linear-gradient(165deg, #8A5480, #683F6C 60%, #50325C)", picture: "#FFDF9F" },
    adjust: { "highlight-1-soft": "#553A70", border: "#594070" },
  },
});
