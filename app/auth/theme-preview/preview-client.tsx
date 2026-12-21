"use client";
import { AppNav } from "@/components/layout/app-nav";
import { PageContainer, PageShell } from "@/components/ui/page-shell";
import { AppearanceEditor, themes } from "@/features/settings/components/appearance-editor";

export function ThemePreviewClient() {
  return (
    <div className="fixed inset-0 z-50 overflow-auto">
      {/* The contact-sheet script reads the theme list from here. */}
      <script id="beseder-theme-list" type="application/json" dangerouslySetInnerHTML={{ __html: JSON.stringify(themes.map((t) => t[0])) }} />
      <PageShell>
        <AppNav />
        <PageContainer>
          <AppearanceEditor />
        </PageContainer>
      </PageShell>
    </div>
  );
}
