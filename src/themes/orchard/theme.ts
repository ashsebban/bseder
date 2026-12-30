import { defineTheme } from "../define";

export default defineTheme({
  name: "Orchard", description: "Ruby pomegranate and date honey", art: true, counter: true, // pomegranates and dates
  // Honey dark enough to show as a thin line on white turns brown, so by day thin things and checkmarks are deep garnet.
  layout: 2, fill: "gradient",
  light: {
    page: "#FCE5D8", card: "#FFFCF8", text: "#5E1F2C", main: "#C1284C", second: "#F7BE5F",
    secondShades: ["#F2A93B", "#F8C468", "#FDE3AE"],
    tile: { background: "linear-gradient(165deg, #FEEBC4, #FBD48A)", picture: "#C1284C" },
    words: "#7E1C3A", bars: "#7E1C3A",
    adjust: { "success-soft": "#FBE6E6", "on-nav": "#4E1524" },
  },
  dark: {
    page: "#280916", card: "#48152C", text: "#FFF1E8", main: "#FF7E9B", second: "#FFCB74",
    secondShades: ["#F5AC45", "#FFCB74", "#FFE9BF"],
    adjust: { "highlight-1-soft": "#6E2145" },
  },
});
