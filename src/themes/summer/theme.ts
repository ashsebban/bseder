import { defineTheme } from "../define";

// The lake in Tammuz: the water is what you do, the sun is what you know.
export default defineTheme({
  name: "Summer", description: "Bright water, golden meadow", art: true,
  light: {
    page: "#FFF8E6", card: "#FFFFFC", text: "#1C3F4C", do: "#0D7890", know: "#F9DD8E", glow: "#FDE9B4",
    gradient: ["#F3C75F", "#F9DD8E 50%", "#FEF0C2"],
    tile: { background: "linear-gradient(165deg, #FEF0C2, #F9DD8E)", picture: "#0D7890" },
    change: { progress: "primary", info: "primary", success: "primary", "success-solid": "primary", "highlight-2": "primary" },
  },
  dark: {
    page: "#0C2138", card: "#183A5A", text: "#F2FAFF", do: "#6DD0E4", know: "#FFDD90", glow: "#2A4A60",
    gradient: ["#F6C566", "#FFDD90 50%", "#FFEFC4"],
  },
});
