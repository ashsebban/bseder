import { defineTheme } from "../define";

// Deep space: the violet is what you do, the blue glow is what you know. By day it is a pastel nebula, blended behind the page.
export default defineTheme({
  name: "Galaxy", description: "Violet space and blue starlight", art: true, counter: true, pair: true, // planets and stars
  layout: 2, shape: "circle", bar: "glow", tick: "both", page: "glow",
  light: {
    page: "#F0ECFB", card: "#FEFDFF", text: "#33285C", main: "#6C4CBC", second: "#A3DEEC", glow: "#E9DDF6", words: "#1F6F8C", bars: "#41A8C8",
    blend: ["#A8E8E9", "#E6D9FA", "#F5D6EB"], // aqua, lavender and pink
  },
  dark: {
    page: "#110C2A", card: "#241B4A", text: "#F4F0FF", main: "#B69BF8", second: "#8ADFEE", glow: "#33205E",
    adjust: { "highlight-1-soft": "#45338A", "highlight-2-soft": "#2C3E7C" },
  },
});
