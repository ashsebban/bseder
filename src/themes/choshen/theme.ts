import { defineTheme } from "../define";

// Two of the twelve stones: amethyst is what you do, turquoise is what you know.
export default defineTheme({
  name: "Choshen", description: "Twelve stones, set in gold", art: true,
  layout: 2, page: "glow",
  light: {
    page: "#F2EEFB", card: "#FFFFFF", text: "#2F2957", main: "#6B4CB5", second: "#9FDFDC", glow: "#E3F2F4",
  },
  dark: {
    page: "#16132F", card: "#28234A", text: "#F3F0FF", main: "#B49CF4", second: "#86DEDA", glow: "#2F2A5C",
  },
});
