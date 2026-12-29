import { defineTheme } from "../define";

// A cold slice of watermelon: the red is what you do, the rind is what you know.
export default defineTheme({
  name: "Avatiach", description: "Watermelon in the shade", art: true,
  light: {
    page: "#FDF0EE", card: "#FFFCFB", text: "#4C1C2A", do: "#C93349", know: "#B5DDA8", glow: "#E2F0D9",
    change: { progress: "#459A5B", "success-solid": "#459A5B" },
  },
  dark: {
    page: "#10281F", card: "#1D3F33", text: "#FFF1EC", do: "#FF8C8E", know: "#B0E2A8", glow: "#28503C",
  },
});
