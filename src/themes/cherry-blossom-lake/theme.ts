import { defineTheme } from "../define";

// Sakura pink over still blue water.
export default defineTheme({
  name: "Cherry Blossom Lake", description: "Lake Kawaguchi, Japan · Sakura, Fuji and still blue water", art: "moves", counter: true, // blossoms
  layout: 2, shape: "flower", tick: "picture",
  light: {
    page: "#FFF1F6", card: "#FFFFFF", text: "#2E3158", main: "#FF9CC0", second: "#A3CCF7",
    tile: { background: "linear-gradient(#C6DEFB, #C6DEFB)", picture: "#2F6DB8" },
    words: "#2A64AC",
    adjust: { link: "#B52F6C", progress: "#4F92DC", "success-solid": "#2F70BE", "highlight-1-soft": "#FFDCE8", border: "#F3DCE7" },
  },
  dark: {
    page: "#101C40", card: "#1F3061", text: "#F8F4FF", main: "#FFA9CB", second: "#A9D4FF",
    tile: { background: "linear-gradient(#345FAE, #345FAE)", picture: "#FFC4DA" },
    adjust: { border: "#3C4F88", "highlight-1-soft": "#5A3B78", "highlight-2-soft": "#2C4684" },
  },
});
