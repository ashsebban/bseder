import { defineTheme } from "../define";

// Water: the deep teal of the Kinneret, and the pale aqua at its edge.
export default defineTheme({
  name: "Tiberias", description: "Morning on the Kinneret", art: true, counter: true, // sailboats
  light: {
    page: "#E3F5F5", card: "#FFFFFF", text: "#12465A", do: "#0E7C92", know: "#9ADFDC",
    gradient: ["#63C9C9", "#9ADFDC 50%", "#DCF7F1"],
    tile: { background: "linear-gradient(165deg, #A6E4E1, #C9F0EC 55%, #FFF1DC)", picture: "#0E7C92" },
    change: { progress: "#2FA7AC", info: "#0B5F69", success: "#0B5F69", "success-solid": "#12808B", "highlight-1-soft": "#D0EAF2", "highlight-2": "#0B5F69", border: "#CDE9E9" },
  },
  dark: {
    page: "#07233A", card: "#10395A", text: "#F0FCFC", do: "#62CDE4", know: "#AEEFE3",
    gradient: ["#6BD3CB", "#AEEFE3 50%", "#E6FBF5"],
    tile: { background: "linear-gradient(165deg, #1F8A9A, #186C85 55%, #14527A)", picture: "#C8F5EB" },
    missed: "#7A4668",
    change: { border: "#22557A", "highlight-1-soft": "#17557A", "highlight-2-soft": "#15506F" },
  },
});
