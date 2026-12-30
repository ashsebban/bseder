import { defineTheme } from "../define";

// By day the sky is what you do and the sun is what you know. By night it is the evening sky, and the moon.
export default defineTheme({
  name: "Day & Night", description: "The sun by day, the moon by night", art: true,
  layout: 2, fill: "gradient", page: "glow",
  light: {
    page: "#EEF6FC", card: "#FFFFFF", text: "#1B3A55", main: "#2070AE", second: "#F8DA84", glow: "#FDF2CC",
    words: "main", bars: "main",
    secondShades: ["#F3C653", "#F8DA84", "#FDEDBB"],
  },
  dark: {
    page: "#141833", card: "#262C54", text: "#F3F5FF", main: "#94AAF2", second: "#F3E8C6", glow: "#33396A",
    secondShades: ["#E4D3A0", "#F3E8C6", "#FFFAE8"],
  },
});
