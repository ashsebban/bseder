import { defineTheme } from "../define";

// White linen with techelet and gold: the techelet is what you do, the gold is what you know.
export default defineTheme({
  name: "Bigdei Kehunah", description: "White linen, techelet and gold", art: true,
  light: {
    page: "#F8F5EC", card: "#FFFFFF", text: "#17325A", do: "#23599F", know: "#F6D88F", glow: "#F0E8D2",
    gradient: ["#EFC06B", "#F6D894 50%", "#FCEBC4"],
    tile: { background: "linear-gradient(165deg, #FCEBC4, #F6D894)", picture: "#23599F" },
    change: { progress: "primary", info: "primary", success: "primary", "success-solid": "primary", "highlight-2": "primary" },
  },
  dark: {
    page: "#0F2347", card: "#1D3866", text: "#F2F7FF", do: "#8FBAF2", know: "#F8D88F", glow: "#244880",
    gradient: ["#F0BE68", "#F8D88F 50%", "#FFECC2"],
  },
});
