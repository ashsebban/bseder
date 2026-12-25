import { defineTheme } from "../define";

// Jerusalem of gold: white stone, gold that shines, night-blue words. Fire is a spark, in the flames and thin lines. Before, gold,
// orange, rust, tan and brown were all the same warmth and strength, so nothing stood out and the gold looked like mustard.
export default defineTheme({
  name: "Jerusalem", description: "Jerusalem stone and gold", art: true, counter: true, // flames
  light: {
    page: "#FBF4E4", card: "#FFFFFF", text: "#26305C", do: "#F5CB56", know: "#FFE3A0",
    gradient: ["#F7CF6B", "#FFE6A8 50%", "#FFF8E3"],
    tile: { background: "linear-gradient(165deg, #FFE39B, #FFF0C9 55%, #FFFAEB)", picture: "#E0701A" },
    missed: "#C9583A",
    change: { link: "#2F4490", progress: "#F28C1E", info: "#2F4490", success: "#2F4490", "success-solid": "#F2A02A", "success-soft": "#FFF3D6", "highlight-2": "#A24408", "highlight-2-soft": "#FFF0CC", "card-soft": "#F6ECD6", border: "#EFE3C8", "highlight-1-soft": "#FFF1CC", "on-nav": "#26305C" },
  },
  dark: {
    page: "#0B1030", card: "#171F4E", text: "#FFFFFF", do: "#F8D06A", know: "#FFE0A0",
    gradient: ["#F6BE55", "#FFDF98 50%", "#FFF6DD"],
    tile: { background: "linear-gradient(165deg, #3A4AA8, #2A367F 55%, #1E2866)", picture: "#FFD67A" },
    change: { progress: "#FFA33C", border: "#33407F", "highlight-1-soft": "#2A3878", "highlight-2-soft": "#243070", "on-nav": "#141A40" },
  },
});
