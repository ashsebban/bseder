import { defineTheme } from "../define";

// The lake in Nissan: the blossom is what you do, the new leaves are what you know.
export default defineTheme({
  name: "Spring", description: "Blossoms over the lake", art: true,
  layout: 2, page: "glow",
  light: {
    page: "#F9F3EE", card: "#FFFEFC", text: "#43283A", main: "#C0426F", second: "#C0DFA8", glow: "#E2F0E6",
    bars: "#66A853",
  },
  dark: {
    page: "#122540", card: "#1F395A", text: "#FFF1F6", main: "#FF9FC4", second: "#B2E0A6", glow: "#28475C",
  },
});
