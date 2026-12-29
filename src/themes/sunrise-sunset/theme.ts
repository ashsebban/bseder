import { defineTheme } from "../define";

// By day the lilac of early morning is what you do and the first light is what you know. By night, the rose of sunset and its glow.
export default defineTheme({
  name: "Sunrise & Sunset", description: "First light and last light", art: true,
  light: {
    page: "#F7F0F8", card: "#FFFDFE", text: "#432F5C", do: "#77569F", know: "#FBD6A4", glow: "#FBE3DC",
    gradient: ["#F4B76A", "#FBD6A4 50%", "#FEEBD0"],
    tile: { background: "linear-gradient(165deg, #FEEBD0, #FBD6A4)", picture: "#77569F" },
    change: { progress: "primary", info: "primary", success: "primary", "success-solid": "primary", "highlight-2": "primary" },
  },
  dark: {
    page: "#2B1430", card: "#47244B", text: "#FFF0F2", do: "#F0869E", know: "#FFCFA6", glow: "#6A2F50",
    gradient: ["#F8B07C", "#FFCFA6 50%", "#FFE7CF"],
  },
});
