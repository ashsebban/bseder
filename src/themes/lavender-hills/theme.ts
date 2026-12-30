import { defineTheme } from "../define";

// Violet for the fields, and the lilac-pink of a Provence sky. Sage is only for stems and small dots: as a big tile at night it
// turned into a forest.
export default defineTheme({
  name: "Lavender Hills", description: "Valensole, Provence · Blush skies and violet fields", art: "moves", counter: true, // lavender
  layout: 2, tick: "picture",
  light: {
    page: "#F1EAFD", card: "#FFFFFF", text: "#38285F", main: "#6D48C8", second: "#D3AAF2", extra: "#5E9270",
    tile: { background: "linear-gradient(#E3CDFA, #E3CDFA)", picture: "#6D48C8" },
    adjust: { progress: "#A068DE", info: "#7A3DB0", success: "#7A3DB0", "success-solid": "#8B4FCB", border: "#E1D6F5" },
  },
  dark: {
    page: "#17123D", card: "#2A2160", text: "#F7F1FF", main: "#B9A2FF", second: "#F3BFEF", extra: "#A9D6B4",
    tile: { background: "linear-gradient(#5E3BA6, #5E3BA6)", picture: "#FFD3F1" },
    adjust: { border: "#4A3D8C", "highlight-1-soft": "#443590", "highlight-2-soft": "#4A2F86" },
  },
});
