import { defineTheme } from "../define";

export default defineTheme({
  name: "Vineyard", description: "Grape purple and fresh olive", art: true, counter: true, // grapes and olives
  light: {
    page: "#EAEFD8", card: "#FCFDF6", text: "#3E2650", do: "#7B3FB0", know: "#B9D067",
    gradient: ["#A3C04A", "#BCD36C 50%", "#DCE9A8"],
    change: { progress: "#6F9A1F", info: "#48620F", success: "#48620F", "success-solid": "#5F851A" },
  },
  dark: {
    page: "#190F2E", card: "#2D1F52", text: "#F7F1FF", do: "#C79BFF", know: "#C9E07E",
    gradient: ["#A9C657", "#C9E07E 50%", "#E9F5BD"],
    // Olive on a dark card turns swampy, so at night green is only ever light, on grape.
    tile: { background: "linear-gradient(165deg, #6A45B8, #4A3090 60%, #3B2676)", picture: "#C9E07E" },
    change: { "highlight-1-soft": "#4A2F86", "highlight-2-soft": "#432C7C" },
  },
});
