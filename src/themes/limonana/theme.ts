import { defineTheme } from "../define";

// Mint and lemon: the mint is what you do, the lemon is what you know.
export default defineTheme({
  name: "Limonana", description: "Frozen mint lemonade", art: true, plus: true, counter: true, pair: true, tip: true, // lemon and mint
  layout: 2, add: "picture", tick: "both", page: "glow",
  light: {
    page: "#EEF8EC", card: "#FDFFFB", text: "#12402F", main: "#1B7852", second: "#F5E27A", glow: "#F4F6CF",
    words: "main", bars: "#EACB3E",
  },
  dark: {
    page: "#09282E", card: "#13444B", text: "#EFFBF3", main: "#7DDDB0", second: "#F6E88C", glow: "#1D5C5C", missed: "#8A3F5E",
    adjust: { "highlight-1-soft": "#1D6166" }, // a dark leaf green turned swampy
  },
});
