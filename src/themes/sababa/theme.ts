import { defineTheme } from "../define";

// A day at the beach: the sea is what you do, the sand and sun are what you know.
export default defineTheme({
  name: "Sababa", description: "Sea, sand and sun", art: true, tip: true,
  layout: 2, fill: "gradient", page: "glow",
  light: {
    page: "#FCF5E6", card: "#FFFEFA", text: "#173E57", main: "#1C6C9C", second: "#F6DC9C", glow: "#F7E6C2",
    words: "main", bars: "main",
    secondShades: ["#F0C878", "#F6DC9C", "#FDEFC9"],
  },
  dark: {
    page: "#0E2137", card: "#1B3753", text: "#F3F9FF", main: "#7FC6EA", second: "#F9DB98", glow: "#2F4560",
    secondShades: ["#F3C672", "#F9DB98", "#FFEDC6"],
  },
});
