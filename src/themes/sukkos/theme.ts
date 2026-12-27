import { defineTheme } from "../define";

// The four species: the lulav is what you do, the esrog is what you know. By day thin things are lulav green, because thin yellow disappears.
export default defineTheme({
  name: "Sukkos", description: "Fresh lulav and esrog", art: true, counter: true, // esrogim
  light: {
    page: "#EDF6E6", card: "#FDFFFA", text: "#143F2A", do: "#1E7D45", know: "#F7E582",
    gradient: ["#F2DA5C", "#F7E582 50%", "#FCF3BD"],
    tile: { background: "linear-gradient(165deg, #FDF5C4, #F6E584)", picture: "#1E7D45" },
    change: { progress: "#1E7D45", info: "#17633A", success: "#17633A", "success-solid": "#17633A", "success-soft": "#DDF1DF", "highlight-2": "#17633A", border: "#D3E6CB" },
  },
  // In the sukkah at night: a blue sky, green through the schach, and the esrog glowing.
  dark: {
    page: "#0A2142", card: "#17396A", text: "#F4FAF0", do: "#7FDC9C", know: "#FBE88C",
    gradient: ["#F0D45C", "#FBE88C 50%", "#FFF6C6"],
    tile: { background: "linear-gradient(165deg, #1E7F6B, #1A5F76 60%, #1B4A7A)", picture: "#FBE88C" },
    change: { border: "#2A5088", "highlight-1-soft": "#175A66", "highlight-2-soft": "#25508A" },
  },
});
