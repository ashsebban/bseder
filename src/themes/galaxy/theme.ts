import { defineTheme } from "../define";

// Deep space: the violet is what you do, the blue glow is what you know.
export default defineTheme({
  name: "Galaxy", description: "Violet space and blue starlight", art: true,
  light: {
    page: "#F0ECFB", card: "#FEFDFF", text: "#33285C", do: "#6C4CBC", know: "#A3DEEC", glow: "#E9DDF6",
  },
  dark: {
    page: "#110C2A", card: "#241B4A", text: "#F4F0FF", do: "#B69BF8", know: "#8ADFEE", glow: "#33205E",
  },
});
