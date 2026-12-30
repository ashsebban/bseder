import { defineTheme } from "../define";

// The end of Shabbos: the lavender is what you do, the flame is what you know. By day thin things are plum, because a thin flame turns brown.
export default defineTheme({
  name: "Havdalah", description: "Lavender besamim and sacred flame", art: "moves", counter: true, tip: true, // candles
  layout: 2, fill: "gradient", bar: "picture", size: "thick", page: "glow",
  light: {
    glow: "#FAE3BE", page: "#EDE3F6", card: "#FBF7FE", text: "#50365F", main: "#79549D", second: "#F7DA9C",
    secondShades: ["#F1C677", "#F7DA9C", "#FDEDCB"],
    tile: { background: "linear-gradient(165deg, #FCEBC4, #F6D796)", picture: "#79549D" },
    words: "#664784", bars: "main",
    adjust: { "success-solid": "#664784", "success-soft": "#EBDDF6", border: "#DECDEC" },
  },
  dark: {
    glow: "#4A2F66", page: "#190D32", card: "#30204F", text: "#F5E9FF", main: "#B49AEF", second: "#F8D694",
    secondShades: ["#F3C06A", "#F8D694", "#FFECC6"],
    tile: { background: "linear-gradient(165deg, #6B4FA8, #51388A 60%, #432C76)", picture: "#F8D694" },
    adjust: { border: "#48346F" },
  },
});
