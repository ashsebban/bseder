import { defineTheme } from "../define";

// The bag from the makolet: the chocolate is what you do, the bag's blue is what you know.
export default defineTheme({
  name: "Choco B'Sakit", description: "Chocolate milk in a bag", art: true, tip: true,
  layout: 2, page: "glow",
  light: {
    page: "#FCF4EC", card: "#FFFDFA", text: "#472A20", main: "#7D4833", second: "#AFD6F0", glow: "#F3E3D2",
  },
  dark: {
    page: "#2A1A1C", card: "#432B2E", text: "#FFF1E6", main: "#EBB797", second: "#AED8F4", glow: "#573630",
  },
});
