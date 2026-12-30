import { defineTheme } from "../define";

// The Kiddush cup: the wine is what you do, the silver is what you know. By day thin things are wine, because thin silver disappears.
export default defineTheme({
  name: "Kiddush", description: "Merlot velvet and polished silver", art: "moves", plus: true, counter: true,
  layout: 2, button: "shine", add: "picture", fill: "gradient", bar: "rind", tick: "shine", card: "edge", page: "dots",
  light: {
    glow: "#F9D9E7", page: "#F4E4EC", card: "#FFFAFC", text: "#45243F", main: "#7C2F57", second: "#D9DEE8",
    words: "main", bars: "main",
    secondShades: ["#BCC4D2", "#F4F6FB", "#C9CFDA"],
    tile: { background: "linear-gradient(150deg, #C9CFDB, #F4F6FB 48%, #D3D8E2)", picture: "#7C2F57" },
    adjust: { "success-solid": "#D9DEE8", "success-soft": "#F6E3EC", border: "#E8D3DF" },
  },
  dark: {
    glow: "#5C3150", page: "#28122A", card: "#3E2140", text: "#F8EBF1", main: "#D08AAF", second: "#DFE3EC",
    secondShades: ["#BCC4D2", "#F4F6FB", "#C9CFDA"],
    tile: { background: "linear-gradient(165deg, #8A3A62, #6B2A4D 60%, #54243F)", picture: "#E6E9F1" },
    // Dark silver is gray and dark wine is brown, so behind things it is plum.
    adjust: { border: "#5A3459", "highlight-1-soft": "#6A2C5C", "highlight-2-soft": "#5A3F6B" },
  },
});
