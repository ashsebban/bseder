import { defineTheme } from "../define";

// Jerusalem of gold, softly: white stone, candlelight gold and the blue of dusk. Nothing shouts. Hot orange, brick red and strong
// yellow next to dark navy were tiring to look at, so even the flames are golden.
export default defineTheme({
  name: "Jerusalem", description: "Jerusalem stone and gold", art: true, counter: true, // flames
  light: {
    page: "#FBF5E9", card: "#FFFEFB", text: "#3B4673", do: "#F2D793", know: "#FBE6B8",
    gradient: ["#F3D38C", "#FAE5B6 50%", "#FEF7E6"],
    tile: { background: "linear-gradient(165deg, #D5E2F6, #E9EFFA 55%, #FBF1DA)", picture: "#5468AE" },
    missed: "#EDC193",
    change: {
      link: "#4A5CA3", missed: "#98501F", progress: "#DDA94F", info: "#4A5CA3", success: "#4A5CA3", "success-solid": "#EBC375", "success-soft": "#FDF4DF",
      "highlight-2": "#4A5CA3", "highlight-2-soft": "#EEF2FB", "highlight-1-soft": "#FCEFD0", "card-soft": "#F5ECDA", border: "#EFE6D2", "on-nav": "#3B4673",
    },
  },
  dark: {
    page: "#1A2350", card: "#273263", text: "#F8F4EA", do: "#F3D999", know: "#FAE6BA",
    gradient: ["#EFCB86", "#F8E2B2 50%", "#FDF4DF"],
    tile: { background: "linear-gradient(165deg, #55649F, #43518B 55%, #364278)", picture: "#F8E2B2" },
    missed: "#6E659E",
    change: { missed: "#F0BC98", progress: "#F1CF8C", border: "#414D85", "card-soft": "#313D72", "highlight-1-soft": "#3B4880", "highlight-2-soft": "#374479", "on-nav": "#1F2856" },
  },
});
