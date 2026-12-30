import { defineTheme } from "../define";

// A golden field under an open sky. Dark gold is brown, so gold is only ever bright, and words are the blue of the sky.
export default defineTheme({
  name: "Wheat & Barley", description: "Golden fields under an open sky", art: true, counter: true, pair: true, // wheat and barley
  layout: 2, fill: "gradient",
  light: {
    page: "#FFF5D6", card: "#FFFEF9", text: "#1D3B5E", main: "#FFC83D", second: "#6CC0F0",
    secondShades: ["#56B1EA", "#86CDF5", "#CDEBFC"],
    tile: { background: "linear-gradient(165deg, #BFE5FB, #E2F3FD 60%, #FFF0BF)", picture: "#1F78B8" },
    words: "#1A6AA6",
    adjust: { link: "#1A6AA6", progress: "#2F93D6", "success-solid": "#2380C0", "highlight-1-soft": "#FFEAA6", border: "#F1E4B8" },
  },
  dark: {
    page: "#0A2338", card: "#123A58", text: "#F6FBFF", main: "#FFD35C", second: "#8FD6FF",
    secondShades: ["#5DBBF2", "#8FD6FF", "#D6F1FF"],
    tile: { background: "linear-gradient(165deg, #2B7DB5, #1D5B89 60%, #174A72)", picture: "#FFD35C" },
    adjust: { border: "#2A5C80", "highlight-1-soft": "#1F5479", "highlight-2-soft": "#1B4E73" },
  },
});
