import { defineTheme } from "../define";

// The silver candlesticks are what you do, the candlelight is what you know. By day thin things are the pewter in the silver's shadows,
// because thin silver and thin candlelight both disappear on ivory.
export default defineTheme({
  name: "Shabbos Candles", description: "Silver and ivory by day, a home filled with candlelight by night", art: true, counter: true,
  light: {
    glow: "#FFE9B8", page: "#FBF3E3", card: "#FFFDF8", text: "#463F50", do: "#DEE1E8", know: "#F9E1A6",
    gradient: ["#F3CF7C", "#F9E1A6 50%", "#FEF1D0"],
    tile: { background: "linear-gradient(165deg, #FEF2D2, #F9E1A6)", picture: "#5B5570" },
    change: { link: "#5B5570", progress: "#5B5570", info: "#5B5570", success: "#5B5570", "success-solid": "#F6D88F", "success-soft": "#FCEFD0", "highlight-2": "#5B5570", "highlight-1-soft": "#F0ECF6", border: "#ECE0CB" },
  },
  dark: {
    glow: "#7A5470", page: "#2A1938", card: "#3F2A52", text: "#FFF5E6", do: "#E3E6EE", know: "#FFDF9F",
    gradient: ["#F8C873", "#FFDF9F 50%", "#FFF0CF"],
    tile: { background: "linear-gradient(165deg, #8A5480, #683F6C 60%, #50325C)", picture: "#FFDF9F" },
    change: { "highlight-1-soft": "#553A70", border: "#594070" },
  },
});
