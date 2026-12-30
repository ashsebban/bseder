import { defineTheme } from "../define";

// Deep space: the violet is what you do, the blue glow is what you know.
export default defineTheme({
  name: "Galaxy", description: "Violet space and blue starlight", art: true,
  layout: 2, page: "glow",
  light: {
    page: "#F0ECFB", card: "#FEFDFF", text: "#33285C", main: "#6C4CBC", second: "#A3DEEC", glow: "#E9DDF6",
  },
  dark: {
    page: "#110C2A", card: "#241B4A", text: "#F4F0FF", main: "#B69BF8", second: "#8ADFEE", glow: "#33205E",
  },
});
