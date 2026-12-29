import { defineTheme } from "../define";

// The lake in Nissan: the blossom is what you do, the new leaves are what you know.
export default defineTheme({
  name: "Spring", description: "Blossoms over the lake", art: true,
  light: {
    page: "#F9F3EE", card: "#FFFEFC", text: "#43283A", do: "#C0426F", know: "#C0DFA8", glow: "#E2F0E6",
    change: { progress: "#66A853", "success-solid": "#66A853" },
  },
  dark: {
    page: "#122540", card: "#1F395A", text: "#FFF1F6", do: "#FF9FC4", know: "#B2E0A6", glow: "#28475C",
  },
});
