import { defineTheme } from "../define";

// The lake in Teves: the deep ice is what you do, the snow is what you know.
export default defineTheme({
  name: "Winter", description: "Snow and blue ice", art: true,
  light: {
    page: "#F1F6FB", card: "#FFFFFF", text: "#1E3850", do: "#3B6A94", know: "#BCDDF0", glow: "#DCEBF6",
    change: { progress: "primary", info: "primary", success: "primary", "success-solid": "primary", "highlight-2": "primary" },
  },
  dark: {
    page: "#0E1F39", card: "#1B3759", text: "#F1F8FF", do: "#9BCBF6", know: "#E0F0FF", glow: "#2B4A70",
  },
});
