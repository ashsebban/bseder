import { defineTheme } from "../define";

// Gold leads, and fire answers it, because Jerusalem is the city of fire. White and stone by day. By night the city is lit in gold
// under a deep blue sky: dark gold is brown, so gold and fire are only ever bright.
export default defineTheme({
  name: "Jerusalem", description: "Jerusalem stone and gold", art: true, counter: true, // flames
  light: {
    page: "#F7E9CB", card: "#FFFDF7", text: "#553716", do: "#E2A92F", know: "#F0641E",
    gradient: ["#EE5A1C", "#F98A2B 55%", "#FFC14D"],
    tile: { background: "linear-gradient(165deg,#FFC55C,#FFAA62 45%,#FFDDB8)", picture: "#B83A0A" },
    missed: "#A3301A",
    change: { link: "#94580A", "on-nav": "#3B1503", holiday: "info-solid", "on-holiday": "#3B1503", "warning-solid": "#C08A12", "missed-solid": "#85330F" },
  },
  dark: {
    page: "#0B1030", card: "#161E4A", text: "#FFFFFF", do: "#F5BF4A", know: "#FF6D1A",
    gradient: ["#FF4B14", "#FF7F1F 55%", "#FFC247"],
    tile: { background: "linear-gradient(165deg,#FFB43C,#FF6A1C 22%,#C2360D 48%,#8A1D14)", picture: "#FFF6E0" },
    missed: "#8F1D22",
    change: {
      border: "#33407F", "highlight-1-soft": "#2A3878", "highlight-2-soft": "#1F2A60", "warning-soft": "#2A3878",
      "on-nav": "#2B0F02", holiday: "info-solid", "on-holiday": "#2B0F02", "warning-solid": "#F5D98E", "missed-solid": "#E5484D",
    },
  },
});
