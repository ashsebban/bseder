import { defineTheme } from "../define";

// Earth: terracotta, and the olive trees that grow in it. The hills at night are purple, because dark earth is only brown.
export default defineTheme({
  name: "Chevron", description: "Terracotta hills and olive trees", art: true, counter: true, // olive trees
  layout: 2, fill: "gradient", tick: "picture",
  light: {
    page: "#FDF1E2", card: "#FFFDF9", text: "#4B3150", main: "#B44E30", second: "#C6D196",
    secondShades: ["#A9BC6C", "#C6D196", "#E8EDC9"],
    tile: { background: "linear-gradient(165deg, #D3DDA8, #E6ECC9 55%, #FBEFD8)", picture: "#B44E30" },
    words: "#59692A",
    adjust: { progress: "#84993F", "success-solid": "#6B7F33", border: "#F1DFC8" },
  },
  dark: {
    page: "#221F42", card: "#353060", text: "#FFF3E8", main: "#F5A07C", second: "#D3DDA0",
    secondShades: ["#B3C274", "#D3DDA0", "#F0F4D3"],
    tile: { background: "linear-gradient(165deg, #A8627C, #7C4D7E 55%, #57427C)", picture: "#E2E9B8" },
    missed: "#7E3F5C",
    adjust: { border: "#4F4882", "highlight-1-soft": "#5A3F70", "highlight-2-soft": "#453F78" },
  },
});
