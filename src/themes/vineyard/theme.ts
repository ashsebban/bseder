import { defineTheme } from "../define";

// By day the olives are what you do and the grapes are what you know. At night they trade places. The checkmarks are both, taking turns.
export default defineTheme({
  name: "Vineyard", description: "Grape purple and fresh olive", art: "moves", counter: true, pair: true, // grapes and olives
  layout: 3, add: "second", shape: "circle", bar: "rind", size: "thick", tick: "both", card: "edge", corners: "round", page: "both",
  light: { page: "#EAEFD8", card: "#FCFDF6", text: "#3E2650", main: "#BBCC90", second: "#7C509A" },
  dark: {
    page: "#190F2E", card: "#2D1F52", text: "#F7F1FF", main: "#664787", second: "#789066",
    // Olive on a dark card turns swampy, so at night green is only ever light, on grape. The empty part of a bar is deep, because
    // the full part is grape too.
    adjust: { "highlight-2-soft": "#4B3270", "progress-track": "#1D0F33" },
  },
});
