import { defineTheme } from "../define";

// Acacia wood: the grain is what you do, the honey light on it is what you know.
export default defineTheme({
  name: "Atzei Shittim", description: "Warm acacia wood", art: true,
  light: {
    page: "#FBF1DF", card: "#FFFCF5", text: "#4A3020", do: "#99562B", know: "#F5D49A", glow: "#F3DDB8",
    gradient: ["#EDBE76", "#F5D49A 50%", "#FCE9C6"],
    tile: { background: "linear-gradient(165deg, #FCE9C6, #F5D49A)", picture: "#99562B" },
    change: { progress: "primary", info: "primary", success: "primary", "success-solid": "primary", "highlight-2": "primary" },
  },
  dark: {
    page: "#2B1814", card: "#43281F", text: "#FFF1DE", do: "#EBB585", know: "#FFDFA6", glow: "#5C3626",
    gradient: ["#F2C074", "#FFDFA6 50%", "#FFEFCF"],
  },
});
