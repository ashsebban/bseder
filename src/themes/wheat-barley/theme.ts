import { defineTheme } from "../define";

// A golden field under an open sky. Dark gold is brown, so gold is only ever bright, and words are the blue of the sky.
export default defineTheme({
  name: "Wheat & Barley", description: "Golden fields under an open sky", art: true, counter: true, // wheat and barley
  light: {
    page: "#FFF5D6", card: "#FFFEF9", text: "#1D3B5E", do: "#FFC83D", know: "#6CC0F0",
    gradient: ["#56B1EA", "#86CDF5 50%", "#CDEBFC"],
    tile: { background: "linear-gradient(165deg, #BFE5FB, #E2F3FD 60%, #FFF0BF)", picture: "#1F78B8" },
    change: { link: "#1A6AA6", progress: "#2F93D6", info: "#1A6AA6", success: "#1A6AA6", "success-solid": "#2380C0", "highlight-1-soft": "#FFEAA6", "highlight-2": "#1A6AA6", border: "#F1E4B8" },
  },
  dark: {
    page: "#0A2338", card: "#123A58", text: "#F6FBFF", do: "#FFD35C", know: "#8FD6FF",
    gradient: ["#5DBBF2", "#8FD6FF 50%", "#D6F1FF"],
    tile: { background: "linear-gradient(165deg, #2B7DB5, #1D5B89 60%, #174A72)", picture: "#FFD35C" },
    change: { border: "#2A5C80", "highlight-1-soft": "#1F5479", "highlight-2-soft": "#1B4E73" },
  },
});
