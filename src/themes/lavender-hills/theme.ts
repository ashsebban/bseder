import { defineTheme } from "../define";

// Violet for the fields, and the lilac-pink of a Provence sky. Sage is only for stems and small dots: as a big tile at night it
// turned into a forest.
export default defineTheme({
  name: "Lavender Hills", description: "Valensole, Provence · Blush skies and violet fields", art: true, counter: true, // lavender
  layout: 2, fill: "gradient", tick: "picture",
  light: {
    page: "#F1EAFD", card: "#FFFFFF", text: "#38285F", main: "#6D48C8", second: "#D3AAF2", extra: "#5E9270",
    secondShades: ["#B98CEB", "#D3AAF2", "#F6DDF5"],
    tile: { background: "linear-gradient(165deg, #CDB4F8, #E3CDFA 55%, #FBE1F1)", picture: "#6D48C8" },
    adjust: { progress: "#A068DE", info: "#7A3DB0", success: "#7A3DB0", "success-solid": "#8B4FCB", border: "#E1D6F5" },
  },
  dark: {
    page: "#17123D", card: "#2A2160", text: "#F7F1FF", main: "#B9A2FF", second: "#F3BFEF", extra: "#A9D6B4",
    secondShades: ["#C98BF0", "#EDB4F0", "#FFE0F3"],
    tile: { background: "linear-gradient(165deg, #8E5BD6, #6A3FB4 55%, #4C2F92)", picture: "#FFD3F1" },
    adjust: { border: "#4A3D8C", "highlight-1-soft": "#443590", "highlight-2-soft": "#4A2F86" },
  },
});
