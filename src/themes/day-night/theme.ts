import { defineTheme } from "../define";

// By day the sky is what you do and the sun is what you know. By night it is the evening sky, and the moon.
export default defineTheme({
  name: "Day & Night", description: "The sun by day, the moon by night", art: true,
  light: {
    page: "#EEF6FC", card: "#FFFFFF", text: "#1B3A55", do: "#2070AE", know: "#F8DA84", glow: "#FDF2CC",
    gradient: ["#F3C653", "#F8DA84 50%", "#FDEDBB"],
    tile: { background: "linear-gradient(165deg, #FDEDBB, #F8DA84)", picture: "#2070AE" },
    change: { progress: "primary", info: "primary", success: "primary", "success-solid": "primary", "highlight-2": "primary" },
  },
  dark: {
    page: "#141833", card: "#262C54", text: "#F3F5FF", do: "#94AAF2", know: "#F3E8C6", glow: "#33396A",
    gradient: ["#E4D3A0", "#F3E8C6 50%", "#FFFAE8"],
  },
});
