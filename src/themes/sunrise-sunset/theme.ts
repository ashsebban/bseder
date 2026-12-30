import { defineTheme } from "../define";

// By day the lilac of early morning is what you do and the first light is what you know. By night, the rose of sunset and its glow.
export default defineTheme({
  name: "Sunrise & Sunset", description: "First light and last light", art: "moves",
  layout: 2, button: "shine", fill: "gradient", bar: "blend", card: "fade", page: "glow",
  light: {
    page: "#F7F0F8", card: "#FFFDFE", text: "#432F5C", main: "#77569F", second: "#FBD6A4", glow: "#FBE3DC",
    words: "main", bars: "main",
    secondShades: ["#F4B76A", "#FBD6A4", "#FEEBD0"],
  },
  dark: {
    page: "#2B1430", card: "#47244B", text: "#FFF0F2", main: "#F0869E", second: "#FFCFA6", glow: "#6A2F50",
    secondShades: ["#F8B07C", "#FFCFA6", "#FFE7CF"],
    adjust: { "highlight-1-soft": "#7A2F66" }, // rose this dark is brown, so it leans to plum
  },
});
