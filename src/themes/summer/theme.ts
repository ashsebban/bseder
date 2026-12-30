import { defineTheme } from "../define";

// The lake in Tammuz: the water is what you do, the sun is what you know.
export default defineTheme({
  name: "Summer", description: "Bright water, golden meadow", art: true,
  layout: 2, fill: "gradient", page: "glow",
  light: {
    page: "#FFF8E6", card: "#FFFFFC", text: "#1C3F4C", main: "#0D7890", second: "#F9DD8E", glow: "#FDE9B4",
    words: "main", bars: "main",
    secondShades: ["#F3C75F", "#F9DD8E", "#FEF0C2"],
  },
  dark: {
    page: "#0C2138", card: "#183A5A", text: "#F2FAFF", main: "#6DD0E4", second: "#FFDD90", glow: "#2A4A60",
    secondShades: ["#F6C566", "#FFDD90", "#FFEFC4"],
  },
});
