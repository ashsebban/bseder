import { defineTheme } from "../define";

// Gold, silver and copper from the Mishkan: the dark silver is what you do, the gold is what you know.
export default defineTheme({
  name: "Precious Metals", description: "Silver and gold", art: true,
  light: {
    page: "#F1F2F6", card: "#FFFFFF", text: "#30334A", do: "#4C5270", know: "#F6D88F", glow: "#FBEFD0",
    gradient: ["#EFC06B", "#F6D894 50%", "#FCEBC4"],
    tile: { background: "linear-gradient(165deg, #FCEBC4, #F6D894)", picture: "#4C5270" },
    change: { progress: "primary", info: "primary", success: "primary", "success-solid": "primary", "highlight-2": "primary" },
  },
  dark: {
    page: "#1A1C2C", card: "#2C3046", text: "#F4F3F0", do: "#D8DDEA", know: "#F8D88F", glow: "#3F3A4A",
    gradient: ["#F0BE68", "#F8D88F 50%", "#FFECC2"],
  },
});
