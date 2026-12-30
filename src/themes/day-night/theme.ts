import { defineTheme } from "../define";

// By day the sun is what you do and the sky is what you know. By night the moon is, and the evening sky. The sky by day is pale: a strong
// blue next to gold looked like a sports team.
export default defineTheme({
  name: "Day & Night", description: "The sun by day, the moon by night", art: "moves", counter: true, pair: true, // suns and moons
  layout: 2, button: "gradient", shape: "circle", tick: "daynight", page: "glow",
  light: {
    page: "#E6F3FC", card: "#FFFFFF", text: "#1D3F5C", main: "#FAD677", second: "#BCE0F8", glow: "#FFF3CF",
    mainShades: ["#FCE29A", "#FAD677", "#F6C65A"],
    words: "#23658F", bars: "#6FB6E4",
    adjust: { link: "#23658F", "highlight-1-soft": "#FFF1C8", "highlight-2-soft": "#E0F0FB", border: "#D5E7F3" },
  },
  dark: {
    page: "#12162F", card: "#252C55", text: "#F3F5FF", main: "#E6E9F8", second: "#9DB1F4", glow: "#363E74",
    mainShades: ["#F7F8FE", "#E6E9F8", "#CDD4EE"], missed: "#7E4070",
    adjust: { "highlight-1-soft": "#414B86", "highlight-2-soft": "#353F78", border: "#414A7E" },
  },
});
