import { defineTheme } from "../define";

// Only matza, not the whole Seder: pale dough, golden where it baked, dark where the fire caught it. The buttons are baked too. At night
// the table is plum, because a brown page looked like wood.
export default defineTheme({
  name: "Matza", description: "Hand-made matza, fresh from the oven", art: "moves", counter: true, texture: true, // matzos
  layout: 2, button: "texture", shape: "circle", fill: "texture", bar: "picture", size: "thick", tick: "picture", card: "edge",
  light: {
    page: "#FCF6E8", card: "#FFFEFA", text: "#4A3222", main: "#F0D49C", second: "#F7E6BF",
    tile: { background: "linear-gradient(#F7E6BF, #F7E6BF)", picture: "#8A5324" },
    words: "#8A5324", bars: "#DDAE6A",
    adjust: { link: "#8A5324", "success-solid": "#E9C488", "success-soft": "#FBF1DA", "highlight-1-soft": "#F9EACB", "highlight-2-soft": "#FAEFD6", border: "#EFE1C3" },
  },
  dark: {
    page: "#1F1730", card: "#33274A", text: "#FBF3E4", main: "#F0D6A2", second: "#E2B877",
    tile: { background: "linear-gradient(#57406B, #57406B)", picture: "#F3DDB0" },
    adjust: { border: "#4E3F69", "highlight-1-soft": "#4E3D68", "highlight-2-soft": "#443659" },
  },
});
