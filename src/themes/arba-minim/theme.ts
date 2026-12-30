import { defineTheme } from "../define";

// The four species: the lulav is what you do, the esrog is what you know. By day thin things are lulav green, because thin yellow disappears.
export default defineTheme({
  name: "Arba Minim", description: "The market before Sukkos: lulavim, esrogim, hadassim and aravos", art: "moves", counter: true, pair: true, // esrogim
  layout: 2, tick: "both",
  light: {
    page: "#EDF6E6", card: "#FDFFFA", text: "#143F2A", main: "#1E7D45", second: "#F6E06E",
    tile: { background: "linear-gradient(#F9EBA4, #F9EBA4)", picture: "#1E7D45" },
    words: "#17633A", bars: "#EBCB38",
    adjust: { "success-solid": "#EFD252", "success-soft": "#FBF5D2", border: "#D3E6CB" },
  },
  // The same table at night: a blue sky, soft green leaves and the esrog glowing.
  dark: {
    page: "#0A2142", card: "#17396A", text: "#F4FAF0", main: "#7FDC9C", second: "#FBE88C",
    tile: { background: "linear-gradient(#1A5F76, #1A5F76)", picture: "#FBE88C" },
    adjust: { border: "#2A5088", "highlight-1-soft": "#175A66", "highlight-2-soft": "#25508A" },
  },
});
