import { defineTheme } from "../define";

// By day the hills are what you do and the sky is what you know. By night you are up in the heavens.
export default defineTheme({
  name: "Earth & Heaven", description: "Green hills, high heavens", art: "moves",
  layout: 2, page: "glow",
  light: {
    page: "#EEF5EA", card: "#FDFFFC", text: "#20402B", main: "#3C784A", second: "#B3D9F2", glow: "#D4E9F6",
    words: "main", bars: "main",
  },
  dark: {
    page: "#0B1733", card: "#1A2D56", text: "#F1F6FF", main: "#93BCFC", second: "#E2EEFF", glow: "#2A4478",
  },
});
