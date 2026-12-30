import { defineTheme } from "../define";

// Wheat is what you do, and barley is what you know. Barley is green because in spring it is: that is what "aviv" means.
// No sky blue: next to gold it looked like a sports team.
export default defineTheme({
  name: "Wheat & Barley", description: "Golden wheat and spring barley", art: true, counter: true, pair: true, // wheat and barley
  layout: 2, shape: "circle", fill: "gradient", bar: "rind", size: "thick", tick: "both", card: "edge", corners: "round", page: "both",
  light: {
    page: "#FAF2D8", card: "#FFFEF8", text: "#3C4421", main: "#F2B637", second: "#FEF2D4",
    secondShades: ["#F8E0A2", "#FBEBC0", "#FEF6E2"],
    tile: { background: "linear-gradient(165deg, #E3EBC2, #F1F4DA 60%, #FBEBC0)", picture: "#54681D" },
    words: "#54681D", bars: "#8FA548",
    adjust: { link: "#54681D", "highlight-1-soft": "#FBE7B4", "highlight-2-soft": "#EAF0CD", border: "#EDE3C2" },
  },
  dark: {
    page: "#161F14", card: "#26321F", text: "#F8F4E2", main: "#EBBE64", second: "#BFD08E",
    secondShades: ["#A5B872", "#BFD08E", "#DDE7BA"],
    adjust: { "highlight-1-soft": "#3D4A2B", "highlight-2-soft": "#35452A", border: "#46543A" },
  },
});
