import { defineTheme } from "../define";

// Earth: terracotta, and the olive trees that grow in it. The hills at night are purple, because dark earth is only brown.
export default defineTheme({
  name: "Chevron", description: "Terracotta hills and olive trees", art: true, counter: true, // olive trees
  light: {
    page: "#FDF1E2", card: "#FFFDF9", text: "#4B3150", do: "#B44E30", know: "#C6D196",
    gradient: ["#A9BC6C", "#C6D196 50%", "#E8EDC9"],
    tile: { background: "linear-gradient(165deg, #D3DDA8, #E6ECC9 55%, #FBEFD8)", picture: "#B44E30" },
    change: { progress: "#84993F", info: "#59692A", success: "#59692A", "success-solid": "#6B7F33", "highlight-2": "#59692A", border: "#F1DFC8" },
  },
  dark: {
    page: "#221F42", card: "#353060", text: "#FFF3E8", do: "#F5A07C", know: "#D3DDA0",
    gradient: ["#B3C274", "#D3DDA0 50%", "#F0F4D3"],
    tile: { background: "linear-gradient(165deg, #A8627C, #7C4D7E 55%, #57427C)", picture: "#E2E9B8" },
    missed: "#7E3F5C",
    change: { border: "#4F4882", "highlight-1-soft": "#5A3F70", "highlight-2-soft": "#453F78" },
  },
});
