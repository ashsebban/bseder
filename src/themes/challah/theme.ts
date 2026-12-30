import { defineTheme } from "../define";

// The Friday kitchen: the blue tiles are what you do, the golden challah is what you know. By day thin things are tile blue, because
// thin gold turns brown.
export default defineTheme({
  name: "Challah", description: "Friday kitchen · golden braids and blue tiles", art: true, counter: true,
  layout: 2, fill: "gradient", bar: "picture", size: "thick", tick: "picture", page: "glow",
  light: {
    glow: "#FFF6E2", page: "#F9EFDC", card: "#FFFCF5", text: "#22344D", main: "#2F6396", second: "#F7D290",
    secondShades: ["#EFB968", "#F7D290", "#FDE9C4"],
    tile: { background: "linear-gradient(165deg, #FCE9C2, #F6CF8A)", picture: "#2F6396" },
    words: "#28547F", bars: "main",
    adjust: { "success-solid": "#28547F", "success-soft": "#E1ECF6", border: "#EDDFC6" },
  },
  dark: {
    glow: "#2A4066", page: "#13213A", card: "#1F3252", text: "#FFF1DC", main: "#8FBBE6", second: "#F5C988",
    secondShades: ["#E3A85F", "#F5C988", "#FDE3B8"],
    tile: { background: "linear-gradient(165deg, #3E6A9C, #2F527F 60%, #27456D)", picture: "#F5C988" },
    adjust: { border: "#2F4870" },
  },
});
