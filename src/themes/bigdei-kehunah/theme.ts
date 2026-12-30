import { defineTheme } from "../define";

// White linen and techelet. The checkmark is the kohen gadol's turban with the gold tzitz on it, and that is the only gold: next to this much
// blue, more of it looked like a sports team.
export default defineTheme({
  name: "Bigdei Kehunah", description: "White linen, techelet and the golden tzitz", art: true, counter: true, // the turban and its gold tzitz
  layout: 2, tick: "picture",
  light: {
    page: "#FAF7F0", card: "#FFFFFF", text: "#17325A", main: "#2358A8", second: "#C9DCF5",
    words: "main", bars: "main",
    adjust: { border: "#E4E3E0" },
  },
  dark: { page: "#0F2347", card: "#1D3866", text: "#F2F7FF", main: "#8FBAF2", second: "#D6E6FC" },
});
