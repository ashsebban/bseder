import { defineTheme } from "../define";

// A cold slice of watermelon: the red is what you do, the rind is what you know. The buttons are slices.
// The bars stay green, because red ones would look like missed.
export default defineTheme({
  name: "Avatiach", description: "Watermelon in the shade", art: true, plus: true, tip: true,
  layout: 2, button: "rind", add: "ring", page: "glow",
  light: {
    page: "#FDF0EE", card: "#FFFCFB", text: "#4C1C2A", main: "#C93349", second: "#B5DDA8", glow: "#E2F0D9",
    bars: "#459A5B",
  },
  dark: {
    page: "#10281F", card: "#1D3F33", text: "#FFF1EC", main: "#FF8C8E", second: "#B0E2A8", glow: "#28503C",
  },
});
