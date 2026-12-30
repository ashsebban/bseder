import { defineTheme } from "../define";

// Royal purple is one color, so its two jobs are two shades of it: deep purple is what you do, orchid is what you know.
export default defineTheme({
  name: "Argaman", description: "Royal purple", art: true,
  layout: 2, bar: "twist", page: "glow",
  light: {
    page: "#F6EAF7", card: "#FEFAFE", text: "#4A2A58", main: "#84397E", second: "#E2B4DC", glow: "#EBCFEE",
    words: "main", bars: "main",
  },
  dark: {
    page: "#26112E", card: "#3D2148", text: "#FAEDFB", main: "#CE8FD6", second: "#F2C6EE", glow: "#54295F",
  },
});
