import { defineTheme } from "../define";

// White linen with techelet and gold: the techelet is what you do, the gold is what you know.
export default defineTheme({
  name: "Bigdei Kehunah", description: "White linen, techelet and gold", art: true,
  layout: 2, fill: "gradient", page: "glow",
  light: {
    page: "#F8F5EC", card: "#FFFFFF", text: "#17325A", main: "#23599F", second: "#F6D88F", glow: "#F0E8D2",
    words: "main", bars: "main",
    secondShades: ["#EFC06B", "#F6D894", "#FCEBC4"],
  },
  dark: {
    page: "#0F2347", card: "#1D3866", text: "#F2F7FF", main: "#8FBAF2", second: "#F8D88F", glow: "#244880",
    secondShades: ["#F0BE68", "#F8D88F", "#FFECC2"],
  },
});
