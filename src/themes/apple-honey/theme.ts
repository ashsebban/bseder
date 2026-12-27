import { defineTheme } from "../define";

// Rosh Hashanah: the apple is what you do, the honey is what you know. The page itself is honey by day and deep apple red at night.
// By day thin things are apple red, because thin honey turns brown.
// At night the buttons stay real apple red, and only links are lighter, so they can be read.
export default defineTheme({
  name: "Apple & Honey", description: "Apple red and golden honey", art: true, counter: true, // apples
  light: {
    page: "#FDEBC0", card: "#FFF9E9", text: "#5E1A26", do: "#B5333F", know: "#F9D27A",
    gradient: ["#F0B94E", "#F9D27A 50%", "#FDE8B4"],
    tile: { background: "linear-gradient(165deg, #FCE3A4, #F8CF78)", picture: "#B5333F" },
    change: { progress: "#B5333F", info: "#8F2634", success: "#8F2634", "success-solid": "#8F2634", "success-soft": "#FBE0D2", "highlight-2": "#8F2634", border: "#F0DBAA", "card-soft": "#FDF0CF" },
  },
  dark: {
    page: "#380C1B", card: "#54172A", text: "#FFF1DA", do: "#C93A48", know: "#FFD683",
    gradient: ["#F2BC58", "#FFD683 50%", "#FFECC0"],
    tile: { background: "linear-gradient(165deg, #A83246, #86243A 60%, #6B1C32)", picture: "#FFD683" },
    change: { link: "#FF9F9A", border: "#75283C", "highlight-1-soft": "#74263A", "highlight-2-soft": "#6B2536" },
  },
});
