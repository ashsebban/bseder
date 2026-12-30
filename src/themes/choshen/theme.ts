import { defineTheme } from "../define";

// The twelve stones: a button is an amethyst set in gold, and what you know is the pale light inside it. The checkmarks are stones, and
// a progress bar is plain gold, so they stand out. A bar full of stones is there to pick, but next to all this it was too much.
export default defineTheme({
  name: "Choshen", description: "Twelve stones, set in gold", art: true, counter: true, pair: true, ownBar: true, // stones
  layout: 2, button: "frame", add: "ring", tick: "both", page: "glow",
  light: {
    page: "#F3EFE8", card: "#FFFFFF", text: "#2E2857", main: "#5A41AE", second: "#D9D0F6", glow: "#E9E3F8",
    words: "main", bars: "#E0B04A",
    adjust: { "highlight-1-soft": "#EAE4FB", "highlight-2-soft": "#F8ECCF", border: "#E6E0EE" },
  },
  dark: {
    page: "#15122E", card: "#28224B", text: "#F4F1FF", main: "#B7A0F6", second: "#DCD2FF", glow: "#332A62",
    bars: "#E9BE5E",
    adjust: { "highlight-1-soft": "#42367A", "highlight-2-soft": "#3A3068", border: "#443B72" },
  },
});
