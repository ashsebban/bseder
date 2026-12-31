import { defineTheme } from "../define";

// Matza is flour, water and fire, and nothing else, so the theme has only their colors: flour white behind everything, char for what you do,
// and baked matza for what you know. It stays pale: golden would be Wheat & Barley. At night it is the inside of the oven, with the matza bright in it.
export default defineTheme({
  name: "Matza", description: "Flour, water and fire: pale matza, charred at the edges", art: "moves", counter: true, texture: true, // matzos
  layout: 2, shape: "circle", fill: "texture", bar: "picture", size: "thick", tick: "picture", card: "edge",
  light: {
    page: "#F6F3EB", card: "#FFFFFD", text: "#2D2622", main: "#40352F", second: "#F2E3C2",
    tile: { background: "linear-gradient(#F2E3C2, #F2E3C2)", picture: "#40352F" },
    words: "#75563A", bars: "#DDBC88",
    adjust: { link: "#75563A", "success-solid": "#E8CFA0", "success-soft": "#F8F0DE", "highlight-1-soft": "#EFEAE0", "highlight-2-soft": "#F7EDD8", border: "#E4DDCE" },
  },
  dark: {
    page: "#131110", card: "#25201D", text: "#F8F1E3", main: "#F2E2C0", second: "#E3C48F",
    tile: { background: "linear-gradient(#40362F, #40362F)", picture: "#F2E2C0" },
    adjust: { border: "#463C35", "highlight-1-soft": "#41362F", "highlight-2-soft": "#352D28" },
  },
});
