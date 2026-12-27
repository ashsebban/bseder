import { defineTheme } from "../define";

// Rosh Hashanah: the apple is what you do, the honey is what you know. By day thin things are apple red, because thin honey turns brown.
export default defineTheme({
  name: "Apple & Honey", description: "A sweet new year in the orchard", art: true, counter: true, // apples
  light: {
    page: "#FFF6E3", card: "#FFFEFA", text: "#5A1520", do: "#C42E3A", know: "#FAD98C",
    gradient: ["#F5C35F", "#FAD98C 50%", "#FEEFC6"],
    tile: { background: "linear-gradient(165deg, #FEF0C8, #FAD889)", picture: "#C42E3A" },
    change: { progress: "#C42E3A", info: "#9C2230", success: "#9C2230", "success-solid": "#9C2230", "success-soft": "#FDE6E4", "highlight-2": "#9C2230", border: "#F3E2C4" },
  },
  // The orchard at night, plum and violet, with the sliver of a new moon.
  dark: {
    page: "#23103D", card: "#3A1E5A", text: "#FFF4E6", do: "#FF8C96", know: "#FFDB8E",
    gradient: ["#F7C364", "#FFDB8E 50%", "#FFEFC8"],
    tile: { background: "linear-gradient(165deg, #9A3E7C, #6B3182 60%, #4C2B7C)", picture: "#FFDB8E" },
    change: { border: "#55347C", "highlight-1-soft": "#5C2E6A", "highlight-2-soft": "#4F3080" },
  },
});
