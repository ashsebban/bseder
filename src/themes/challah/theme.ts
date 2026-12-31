import { defineTheme } from "../define";

// The Friday kitchen: the toasted crust is what you do, and the cornflower blue of the tiles and the curtains is what you know. The crust is
// lighter and more golden than Choco B'Sakit, which is chocolate with a sky blue. Blue with gold is not Challah: that is the beach.
export default defineTheme({
  name: "Challah", description: "Friday kitchen · toasted braids and cornflower tiles", art: "moves", counter: true,
  layout: 2, bar: "picture", size: "thick", tick: "picture", page: "glow",
  light: {
    glow: "#FFF6E2", page: "#F9EFDC", card: "#FFFCF5", text: "#3B2616", main: "#D08D4A", second: "#BBCDF3",
    tile: { background: "linear-gradient(#D3DEF5, #D3DEF5)", picture: "#8A4E1C" },
    words: "#874B1A", bars: "#D99A55",
    adjust: { link: "#874B1A", "success-solid": "#E0A661", "success-soft": "#FBEEDB", "highlight-1-soft": "#F6E2C8", "highlight-2-soft": "#E4EBF9", border: "#EDDFC6" },
  },
  dark: {
    glow: "#3E3A48", page: "#121A2C", card: "#222E4B", text: "#FFF3E2", main: "#EBB077", second: "#AEC4F4",
    tile: { background: "linear-gradient(#3A456F, #3A456F)", picture: "#EBB077" },
    adjust: { border: "#3A4468", "highlight-1-soft": "#4A3E45", "highlight-2-soft": "#35406A" },
  },
});
