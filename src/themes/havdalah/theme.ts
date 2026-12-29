import { defineTheme } from "../define";

// The end of Shabbos: the lavender is what you do, the flame is what you know. By day thin things are plum, because a thin flame turns brown.
export default defineTheme({
  name: "Havdalah", description: "Lavender besamim and sacred flame", art: true, counter: true,
  light: {
    glow: "#FAE3BE", page: "#EDE3F6", card: "#FBF7FE", text: "#50365F", do: "#79549D", know: "#F7DA9C",
    gradient: ["#F1C677", "#F7DA9C 50%", "#FDEDCB"],
    tile: { background: "linear-gradient(165deg, #FCEBC4, #F6D796)", picture: "#79549D" },
    change: { progress: "#79549D", info: "#664784", success: "#664784", "success-solid": "#664784", "success-soft": "#EBDDF6", "highlight-2": "#664784", border: "#DECDEC" },
  },
  dark: {
    glow: "#4A2F66", page: "#190D32", card: "#30204F", text: "#F5E9FF", do: "#B49AEF", know: "#F8D694",
    gradient: ["#F3C06A", "#F8D694 50%", "#FFECC6"],
    tile: { background: "linear-gradient(165deg, #6B4FA8, #51388A 60%, #432C76)", picture: "#F8D694" },
    change: { border: "#48346F" },
  },
});
