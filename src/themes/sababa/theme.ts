import { defineTheme } from "../define";

// A day at the beach: the sun is what you do, and the clear shallow sea is what you know, on sand. The + is the umbrella. By day thin things are
// sea blue, because thin yellow disappears.
export default defineTheme({
  name: "Sababa", description: "Sea, sand and sun", art: "moves", plus: true, counter: true, tip: true, // shells
  layout: 2, add: "picture", tick: "picture", page: "glow",
  light: {
    page: "#FCF5E6", card: "#FFFEFA", text: "#11414F", main: "#FFD03A", second: "#98DFE6", glow: "#FFEFB8",
    words: "#0B6478", bars: "#3FBACB",
    adjust: { link: "#0B6478", "highlight-1-soft": "#FFF0BF", "highlight-2-soft": "#D8F2F4", border: "#F0E3CC" },
  },
  dark: {
    page: "#05303D", card: "#0F4A5A", text: "#F2FCFC", main: "#FFDA66", second: "#7FDCE6", glow: "#1C5F6C",
    adjust: { "highlight-1-soft": "#2B5F63", "highlight-2-soft": "#1B6474", border: "#226474" },
  },
});
