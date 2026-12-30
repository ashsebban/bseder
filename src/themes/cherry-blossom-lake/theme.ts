import { defineTheme } from "../define";

// Sakura pink over still blue water.
export default defineTheme({
  name: "Cherry Blossom Lake", description: "Lake Kawaguchi, Japan · Sakura, Fuji and still blue water", art: true, counter: true, // blossoms
  layout: 2, shape: "flower", fill: "gradient", tick: "picture",
  light: {
    page: "#FFF1F6", card: "#FFFFFF", text: "#2E3158", main: "#FF9CC0", second: "#A3CCF7",
    secondShades: ["#7DB3EF", "#A3CCF7", "#DCEDFE"],
    tile: { background: "linear-gradient(165deg, #A9CFF8, #CFE4FC 55%, #FFE3EE)", picture: "#2F6DB8" },
    words: "#2A64AC",
    adjust: { link: "#B52F6C", progress: "#4F92DC", "success-solid": "#2F70BE", "highlight-1-soft": "#FFDCE8", border: "#F3DCE7" },
  },
  dark: {
    page: "#101C40", card: "#1F3061", text: "#F8F4FF", main: "#FFA9CB", second: "#A9D4FF",
    secondShades: ["#6FAEF5", "#A9D4FF", "#E2F1FF"],
    tile: { background: "linear-gradient(165deg, #4C86D6, #345FAE 55%, #2A4988)", picture: "#FFC4DA" },
    adjust: { border: "#3C4F88", "highlight-1-soft": "#5A3B78", "highlight-2-soft": "#2C4684" },
  },
});
