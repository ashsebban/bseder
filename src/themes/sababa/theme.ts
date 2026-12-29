import { defineTheme } from "../define";

// A day at the beach: the sea is what you do, the sand and sun are what you know.
export default defineTheme({
  name: "Sababa", description: "Sea, sand and sun", art: true,
  light: {
    page: "#FCF5E6", card: "#FFFEFA", text: "#173E57", do: "#1C6C9C", know: "#F6DC9C", glow: "#F7E6C2",
    gradient: ["#F0C878", "#F6DC9C 50%", "#FDEFC9"],
    tile: { background: "linear-gradient(165deg, #FDEFC9, #F6DC9C)", picture: "#1C6C9C" },
    change: { progress: "primary", info: "primary", success: "primary", "success-solid": "primary", "highlight-2": "primary" },
  },
  dark: {
    page: "#0E2137", card: "#1B3753", text: "#F3F9FF", do: "#7FC6EA", know: "#F9DB98", glow: "#2F4560",
    gradient: ["#F3C672", "#F9DB98 50%", "#FFEDC6"],
  },
});
