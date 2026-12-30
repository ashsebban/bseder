import { defineTheme } from "../define";

// The lake in Cheshvan: the maple is what you do, the golden leaves are what you know.
export default defineTheme({
  name: "Autumn", description: "Maple and golden leaves", art: true,
  layout: 2, fill: "gradient", page: "glow",
  light: {
    page: "#FCF0E6", card: "#FFFDFA", text: "#54241C", main: "#B53D29", second: "#F6D190", glow: "#F8DEC4",
    words: "main", bars: "main",
    secondShades: ["#EFB863", "#F6D190", "#FCE7C0"],
  },
  dark: {
    page: "#291527", card: "#43253B", text: "#FFEFE6", main: "#F28E70", second: "#FFD48E", glow: "#5E2C3C",
    secondShades: ["#F4B95F", "#FFD48E", "#FFE9BE"],
  },
});
