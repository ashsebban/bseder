import { defineTheme } from "../define";

// The Friday kitchen: the blue tiles are what you do, the golden challah is what you know. By day thin things are tile blue, because
// thin gold turns brown.
export default defineTheme({
  name: "Challah", description: "Friday kitchen · golden braids and blue tiles", art: "moves", counter: true,
  layout: 2, bar: "picture", size: "thick", tick: "picture", page: "glow",
  light: {
    glow: "#FFF6E2", page: "#F9EFDC", card: "#FFFCF5", text: "#22344D", main: "#2F6396", second: "#F7D290",
    tile: { background: "linear-gradient(#F8DBA6, #F8DBA6)", picture: "#2F6396" },
    words: "#28547F", bars: "#E2A552",
    adjust: { "success-solid": "#E9B467", "success-soft": "#FCF0DA", border: "#EDDFC6" },
  },
  dark: {
    glow: "#2A4066", page: "#13213A", card: "#1F3252", text: "#FFF1DC", main: "#8FBBE6", second: "#F5C988",
    tile: { background: "linear-gradient(#2F527F, #2F527F)", picture: "#F5C988" },
    adjust: { border: "#2F4870" },
  },
});
