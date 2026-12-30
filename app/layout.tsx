import type { Metadata } from "next";
import "./globals.css";
import "./seasons.css";
import "./species.css";
import "./theme-navigation.css";
import "./creation-scene.css";
import "./sun-moon-scene.css";
import "./kochavim-scene.css";
import "./sunrise-scene.css";
import "./avatiach-scene.css";
import "./sababa-scene.css";
import "./limonana-scene.css";
import "./shoko-scene.css";
import "./israeli-summer.css";
import "./calendar-colors.css";
import "./theme-gallery.css";
import "./chagim-mishkan-scenes.css";
import "../src/themes/themes.css";
import "./theme-responsive.css";
import "./checklist.css";
import "../src/features/logos/logos.css";
import { AppearanceInitializer } from "@/features/settings/components/appearance-editor";
import { appearancePaintScript } from "@/features/settings/lib/appearance-paint";
import { logoPaintScript } from "@/features/logos/lib/logo-paint";
import { ToastProvider } from "@/components/ui/toast";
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
        <script dangerouslySetInnerHTML={{ __html: logoPaintScript }} />
      </head>
      <body>
        <AppearanceInitializer />
        <SessionProvider><ToastProvider>{children}</ToastProvider></SessionProvider>
      </body>
    </html>
  );
}

