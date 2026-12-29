import { defineTheme } from "../define";

// By day the hills are what you do and the sky is what you know. By night you are up in the heavens.
export default defineTheme({
  name: "Earth & Heaven", description: "Green hills, high heavens", art: true,
  light: {
    page: "#EEF5EA", card: "#FDFFFC", text: "#20402B", do: "#3C784A", know: "#B3D9F2", glow: "#D4E9F6",
    change: { progress: "primary", info: "primary", success: "primary", "success-solid": "primary", "highlight-2": "primary" },
  },
  dark: {
    page: "#0B1733", card: "#1A2D56", text: "#F1F6FF", do: "#93BCFC", know: "#E2EEFF", glow: "#2A4478",
  },
});
