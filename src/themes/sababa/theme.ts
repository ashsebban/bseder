import { defineTheme } from "../define";

// A day at the beach: the sea is what you do, the sand and the sun are what you know, as in its picture. The + is the umbrella.
export default defineTheme({
  name: "Sababa", description: "Sea, sand and sun", art: "moves", plus: true, counter: true, tip: true, // shells
  layout: 2, add: "picture", tick: "picture", page: "glow",
  light: {
    page: "#FCF5E6", card: "#FFFEFA", text: "#173E57", main: "#1C6C9C", second: "#FBDD90", glow: "#F7E6C2",
    words: "main", bars: "#F3C75C",
    adjust: { "highlight-1-soft": "#DDEEF8", "highlight-2-soft": "#FDEFC8", border: "#F0E3CC" },
  },
  dark: {
    page: "#0E2137", card: "#1B3753", text: "#F3F9FF", main: "#7FC6EA", second: "#FBDB92", glow: "#2F4560",
    bars: "#F6CF78",
    adjust: { "highlight-1-soft": "#28567A", "highlight-2-soft": "#3F4568", border: "#34567A" },
  },
});
