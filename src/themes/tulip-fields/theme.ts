import { defineTheme } from "../define";

// Rows of pink tulips next to rows of apricot ones. Apricot turns brown as a thin line by day, so those are deep orchid.
export default defineTheme({
  name: "Tulip Fields", description: "Pink and apricot tulips in spring; a moonlit Dutch blue hour", art: true, counter: true, pair: true, // tulips
  layout: 2, fill: "gradient", tick: "both",
  light: {
    page: "#FFF4F1", card: "#FFFFFF", text: "#4A2246", main: "#D12C78", second: "#FFB877", extra: "#4E9A57",
    secondShades: ["#FF9A62", "#FFBC80", "#FFE5B5"],
    tile: { background: "linear-gradient(165deg, #FFC08A, #FFD6A6 55%, #FFE9C6)", picture: "#C2286F" },
    bars: "#9A3C98",
    adjust: { info: "#8A2F86", success: "#8A2F86", "success-soft": "#FBE9F6", "highlight-2": "#2F6B3A", border: "#F6DDE3" },
  },
  dark: {
    page: "#1A1A4C", card: "#2D2D72", text: "#FFF4F8", main: "#FF94C2", second: "#FFC58F", extra: "#A9DBA6",
    secondShades: ["#FF9C6E", "#FFC58F", "#FFE9C4"],
    tile: { background: "linear-gradient(165deg, #B2489F, #7C3A9A 55%, #51358C)", picture: "#FFD3A3" },
    adjust: { border: "#4A4A9C", "highlight-1-soft": "#5C347F", "highlight-2-soft": "#443A92" },
  },
});
