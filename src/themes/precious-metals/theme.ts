import { defineTheme } from "../define";

// The three metals of the Mishkan, all in one place: copper is what you do, gold is what you know, and the page is silver.
export default defineTheme({
  name: "Precious Metals", description: "Gold, silver and copper", art: true,
  layout: 2, button: "shine", shape: "circle", fill: "gradient", bar: "shine", size: "thick", tick: "shine", page: "glow",
  light: {
    page: "#E9ECF2", card: "#FFFFFF", text: "#3A2F3C", main: "#E3A27E", second: "#F5D486", glow: "#FBFCFE",
    mainShades: ["#D8926C", "#F3C4A8", "#D8926C"], secondShades: ["#E8BC5A", "#F8DF9E", "#E8BC5A"],
    words: "#8F4A2C", bars: "#E2B24C",
    adjust: { link: "#8F4A2C", "highlight-1-soft": "#F9E3D6", "highlight-2-soft": "#FBF0D2", border: "#DCE0E9" },
  },
  dark: {
    page: "#1A1D2A", card: "#2D3244", text: "#F5F5F7", main: "#EBA984", second: "#F7D88C", glow: "#3B4158",
    mainShades: ["#DD946C", "#F6C8AE", "#DD946C"], secondShades: ["#E9BE5E", "#FBE4AA", "#E9BE5E"],
    adjust: { "highlight-1-soft": "#4B4358", "highlight-2-soft": "#40465C", border: "#454C64" },
  },
});
