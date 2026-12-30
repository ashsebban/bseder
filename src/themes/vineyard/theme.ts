import { defineTheme } from "../define";

export default defineTheme({
  name: "Vineyard", description: "Grape purple and fresh olive", art: true, counter: true, // grapes and olives
  layout: 2, fill: "gradient",
  light: {
    page: "#EAEFD8", card: "#FCFDF6", text: "#3E2650", main: "#7B3FB0", second: "#B9D067",
    secondShades: ["#A3C04A", "#BCD36C", "#DCE9A8"],
    adjust: { progress: "#6F9A1F", info: "#48620F", success: "#48620F", "success-solid": "#5F851A" },
  },
  dark: {
    page: "#190F2E", card: "#2D1F52", text: "#F7F1FF", main: "#C79BFF", second: "#C9E07E",
    secondShades: ["#A9C657", "#C9E07E", "#E9F5BD"],
    // Olive on a dark card turns swampy, so at night green is only ever light, on grape.
    tile: { background: "linear-gradient(165deg, #6A45B8, #4A3090 60%, #3B2676)", picture: "#C9E07E" },
    adjust: { "highlight-1-soft": "#4A2F86", "highlight-2-soft": "#432C7C" },
  },
});
