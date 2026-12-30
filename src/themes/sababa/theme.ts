import { defineTheme } from "../define";

// A day at the beach: the sea is what you do, the coral of a shell is what you know. A progress bar has the stripes of a beach towel.
export default defineTheme({
  name: "Sababa", description: "Sea, sand and sun", art: true, counter: true, tip: true, // shells
  layout: 2, shape: "circle", bar: "stripes", size: "thick", tick: "picture", page: "glow",
  light: {
    page: "#FCF5E6", card: "#FFFEFA", text: "#173E57", main: "#1C6C9C", second: "#FFCDBB", glow: "#F7E6C2",
    words: "main", bars: "#F4937A",
    adjust: { "highlight-1-soft": "#DDEEF8", "highlight-2-soft": "#FFE6DC", border: "#F0E3CC" },
  },
  dark: {
    page: "#0E2137", card: "#1B3753", text: "#F3F9FF", main: "#7FC6EA", second: "#FFBFA9", glow: "#2F4560",
    bars: "#F79C84",
    adjust: { "highlight-1-soft": "#28567A", "highlight-2-soft": "#3F4568", border: "#34567A" },
  },
});
