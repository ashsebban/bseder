import { defineTheme } from "../define";

export default defineTheme({
  name: "Orchard", description: "Ruby pomegranate and date honey", art: true, counter: true, // pomegranates and dates
  // Honey dark enough to show as a thin line on white turns brown, so by day thin things and checkmarks are deep garnet.
  light: {
    page: "#FCE5D8", card: "#FFFCF8", text: "#5E1F2C", do: "#C1284C", know: "#F7BE5F",
    gradient: ["#F2A93B", "#F8C468 50%", "#FDE3AE"],
    tile: { background: "linear-gradient(165deg, #FEEBC4, #FBD48A)", picture: "#C1284C" },
    change: { progress: "#7E1C3A", info: "#7E1C3A", success: "#7E1C3A", "success-solid": "#7E1C3A", "success-soft": "#FBE6E6", "highlight-2": "#7E1C3A", "on-nav": "#4E1524" },
  },
  dark: {
    page: "#280916", card: "#48152C", text: "#FFF1E8", do: "#FF7E9B", know: "#FFCB74",
    gradient: ["#F5AC45", "#FFCB74 50%", "#FFE9BF"],
    change: { "highlight-1-soft": "#6E2145" },
  },
});
