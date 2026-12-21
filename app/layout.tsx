import type { Metadata } from "next";
import "./globals.css";
import "./seasons.css";
import "./species.css";
import "./theme-navigation.css";
import "./creation-scene.css";
import "./sun-moon-scene.css";
import "./kochavim-scene.css";
import "./sunrise-scene.css";
import "./vineyard-scene.css";
import "./orchard-scene.css";
import "./harvest-scene.css";
import "./fig-scene.css";
import "./avatiach-scene.css";
import "./sababa-scene.css";
import "./limonana-scene.css";
import "./shoko-scene.css";
import "./lavender-scene.css";
import "./rose-garden.css";
import "./cherry-lake.css";
import "./tulip-fields.css";
import "./theme-atmosphere.css";
import "./israeli-summer.css";
import "./calendar-colors.css";
import "./lichter.css";
import "./lichter-scene.css";
import "./challah-scene.css";
import "./havdalah-scene.css";
import "./kiddush-scene.css";
import "./theme-gallery.css";
import "./chagim-mishkan-scenes.css";
import "./theme-responsive.css";
import "./checklist.css";
import { AppearanceInitializer } from "@/features/settings/components/appearance-editor";
import { appearancePaintScript } from "@/features/settings/lib/appearance-paint";
import { siteConfig } from "@/config/site";
import { SessionProvider } from "next-auth/react";

export const metadata: Metadata = {
  title: siteConfig.name,
  applicationName: siteConfig.name,
  description: siteConfig.description,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: the script below changes <html> attributes before React loads.
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: appearancePaintScript }} />
      </head>
      <body>
        <AppearanceInitializer />
        <SessionProvider>{children}</SessionProvider>
      </body>
    </html>
  );
}

