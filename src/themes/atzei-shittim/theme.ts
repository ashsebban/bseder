import { defineTheme } from "../define";

// Acacia wood: the grain is what you do, the honey light on it is what you know.
export default defineTheme({
  name: "Atzei Shittim", description: "Warm acacia wood", art: true,
  layout: 2, fill: "gradient", page: "glow",
  light: {
    page: "#FBF1DF", card: "#FFFCF5", text: "#4A3020", main: "#99562B", second: "#F5D49A", glow: "#F3DDB8",
    words: "main", bars: "main",
    secondShades: ["#EDBE76", "#F5D49A", "#FCE9C6"],
  },
  dark: {
    page: "#2B1814", card: "#43281F", text: "#FFF1DE", main: "#EBB585", second: "#FFDFA6", glow: "#5C3626",
    secondShades: ["#F2C074", "#FFDFA6", "#FFEFCF"],
  },
});
