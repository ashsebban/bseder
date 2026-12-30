import { defineTheme } from "../define";

// Gold, silver and copper from the Mishkan: the dark silver is what you do, the gold is what you know.
export default defineTheme({
  name: "Precious Metals", description: "Silver and gold", art: true,
  layout: 2, fill: "gradient", page: "glow",
  light: {
    page: "#F1F2F6", card: "#FFFFFF", text: "#30334A", main: "#4C5270", second: "#F6D88F", glow: "#FBEFD0",
    words: "main", bars: "main",
    secondShades: ["#EFC06B", "#F6D894", "#FCEBC4"],
  },
  dark: {
    page: "#1A1C2C", card: "#2C3046", text: "#F4F3F0", main: "#D8DDEA", second: "#F8D88F", glow: "#3F3A4A",
    secondShades: ["#F0BE68", "#F8D88F", "#FFECC2"],
  },
});
