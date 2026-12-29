import { defineTheme } from "../define";

// The bag from the makolet: the chocolate is what you do, the bag's blue is what you know.
export default defineTheme({
  name: "Choco B'Sakit", description: "Chocolate milk in a bag", art: true,
  light: {
    page: "#FCF4EC", card: "#FFFDFA", text: "#472A20", do: "#7D4833", know: "#AFD6F0", glow: "#F3E3D2",
  },
  dark: {
    page: "#2A1A1C", card: "#432B2E", text: "#FFF1E6", do: "#EBB797", know: "#AED8F4", glow: "#573630",
  },
});
