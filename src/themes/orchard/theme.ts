import { defineTheme } from "../define";

// Pomegranate for what you do, date honey for what you know. The checkmarks are both, taking turns.
export default defineTheme({
  name: "Orchard", description: "Ruby pomegranate and date honey", art: "moves", counter: true, pair: true, // pomegranates and dates
  layout: 2, add: "second", shape: "circle", bar: "twist", size: "thick", tick: "both", card: "edge", corners: "round", page: "both",
  light: { page: "#FCE5D8", card: "#FFFCF8", text: "#5E1F2C", main: "#CF4260", second: "#C98749" },
  dark: {
    page: "#280916", card: "#48152C", text: "#FFF1E8", main: "#D4627D", second: "#C18859",
    adjust: { "highlight-1-soft": "#6E2145" }, // rose this dark is brown, so it leans to plum
  },
});
