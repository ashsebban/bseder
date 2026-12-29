import { defineTheme } from "../define";

// The Friday kitchen: the blue tiles are what you do, the golden challah is what you know. By day thin things are tile blue, because
// thin gold turns brown.
export default defineTheme({
  name: "Challah", description: "Friday kitchen · golden braids and blue tiles", art: true, counter: true,
  light: {
    glow: "#FFF6E2", page: "#F9EFDC", card: "#FFFCF5", text: "#22344D", do: "#2F6396", know: "#F7D290",
    gradient: ["#EFB968", "#F7D290 50%", "#FDE9C4"],
    tile: { background: "linear-gradient(165deg, #FCE9C2, #F6CF8A)", picture: "#2F6396" },
    change: { progress: "#2F6396", info: "#28547F", success: "#28547F", "success-solid": "#28547F", "success-soft": "#E1ECF6", "highlight-2": "#28547F", border: "#EDDFC6" },
  },
  dark: {
    glow: "#2A4066", page: "#13213A", card: "#1F3252", text: "#FFF1DC", do: "#8FBBE6", know: "#F5C988",
    gradient: ["#E3A85F", "#F5C988 50%", "#FDE3B8"],
    tile: { background: "linear-gradient(165deg, #3E6A9C, #2F527F 60%, #27456D)", picture: "#F5C988" },
    change: { border: "#2F4870" },
  },
});
