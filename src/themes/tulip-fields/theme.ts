import { defineTheme } from "../define";

// Rows of pink tulips next to rows of apricot ones. Apricot turns brown as a thin line by day, so those are deep orchid.
export default defineTheme({
  name: "Tulip Fields", description: "Pink and apricot tulips in spring; a moonlit Dutch blue hour", art: true, counter: true, // tulips
  light: {
    page: "#FFF4F1", card: "#FFFFFF", text: "#4A2246", do: "#D12C78", know: "#FFB877", extra: "#4E9A57",
    gradient: ["#FF9A62", "#FFBC80 50%", "#FFE5B5"],
    tile: { background: "linear-gradient(165deg, #FFC08A, #FFD6A6 55%, #FFE9C6)", picture: "#C2286F" },
    change: { progress: "#9A3C98", info: "#8A2F86", success: "#8A2F86", "success-solid": "#9A3C98", "success-soft": "#FBE9F6", "highlight-2": "#2F6B3A", border: "#F6DDE3" },
  },
  dark: {
    page: "#1A1A4C", card: "#2D2D72", text: "#FFF4F8", do: "#FF94C2", know: "#FFC58F", extra: "#A9DBA6",
    gradient: ["#FF9C6E", "#FFC58F 50%", "#FFE9C4"],
    tile: { background: "linear-gradient(165deg, #B2489F, #7C3A9A 55%, #51358C)", picture: "#FFD3A3" },
    change: { border: "#4A4A9C", "highlight-1-soft": "#5C347F", "highlight-2-soft": "#443A92" },
  },
});
