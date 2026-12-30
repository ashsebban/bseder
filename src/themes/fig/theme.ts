import { defineTheme } from "../define";

export default defineTheme({
  name: "Fig", description: "Pistachio, raspberry and fig purple", art: "moves", plus: true, counter: true,
  layout: 2, shape: "circle", bar: "shine", size: "thick", tick: "picture", card: "edge", corners: "round", page: "picture",
  light: { page: "#E8F1D3", card: "#F8FBEF", text: "#56334F", main: "#B44778", second: "#BCD48E", extra: "#EBA0B9" },
  dark: {
    page: "#301C35", card: "#49304D", text: "#FCECF5", main: "#F0A0C2", second: "#C6DD91", extra: "#A8C779",
    // Dark green is swampy and dark pink is brown, so behind things it is fig purple.
    adjust: { "highlight-1-soft": "#6E3B69", "highlight-2-soft": "#5F4368" },
  },
});
