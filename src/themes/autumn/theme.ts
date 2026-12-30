import { defineTheme } from "../define";

// The lake in Cheshvan: the maple is what you do, the golden leaves are what you know. Everything in it is a
// leaf: the checkmarks, and the fallen ones that fill a progress bar.
export default defineTheme({
  name: "Autumn", description: "Maple, gold and falling leaves", art: "moves", counter: true, // maple leaves
  layout: 2, bar: "picture", size: "thick", tick: "picture",
  light: {
    page: "#FCEFDC", card: "#FFFCF6", text: "#54281C", main: "#BE4322", second: "#F8C468", blend: ["#F8D3B4", "#FCEFDC", "#FCE0A4"],
    words: "main", bars: "#F2AE4C",
    adjust: { "highlight-1-soft": "#FBDDC6", "highlight-2-soft": "#FCE8BE", border: "#F2DCBE" },
  },
  dark: {
    page: "#2C1328", card: "#48223C", text: "#FFF0E2", main: "#FA9460", second: "#FFCF7C",
    bars: "#EFA648",
    adjust: { "highlight-1-soft": "#6A2F4E", "highlight-2-soft": "#5C2B4C", border: "#673A55" },
  },
});
