import { notFound } from "next/navigation";
import { ThemePreviewClient } from "./preview-client";

// Theme contact sheet page, used only by scripts/themes/contact-sheet.mjs.
// It exists only in builds made with BESEDER_THEME_PREVIEW=1; every other build serves a 404.
// It lives under /auth because those pages need no sign-in, and covers the auth layout
// so the header renders at full width, the way signed-in pages show it.
export default function ThemePreview() {
  if (process.env.BESEDER_THEME_PREVIEW !== "1") notFound();
  return <ThemePreviewClient />;
}
