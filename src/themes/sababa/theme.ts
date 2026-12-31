import { defineTheme } from "../define";

// A day at the beach: the sun is what you do, and the sea is what you know, on sand. The + is the umbrella. The blue is the sea in its picture,
// near Challah's kitchen blue but not the same. By day thin things are sea blue, because thin yellow disappears.
export default defineTheme({
  name: "Sababa", description: "Sun, sea and sand", art: "moves", plus: true, counter: true, tip: true, // beach balls
  layout: 2, add: "picture", page: "glow",
  light: {
    page: "#FCF5E6", card: "#FFFEFA", text: "#173E57", main: "#FFD23F", second: "#A6D8F0", glow: "#FCE9B8",
    words: "#1C6C9C", bars: "#4FA9D4",
    adjust: { link: "#1C6C9C", "highlight-1-soft": "#FFF0C2", "highlight-2-soft": "#DDEFF9", border: "#F0E3CC" },
  },
  dark: {
    page: "#0E2137", card: "#1B3753", text: "#F3F9FF", main: "#FBDB82", second: "#7FC6EA", glow: "#2F4560",
    adjust: { "highlight-1-soft": "#3F4C5E", "highlight-2-soft": "#28567A", border: "#34567A" },
  },
});
