import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AppNav } from "@/components/layout/app-nav";
import { PageShell, PageContainer } from "@/components/ui/page-shell";
import { CookbookWorkspace } from "@/features/cookbook/components/cookbook-workspace";
import { calendarPreferencesFromUserPreferences } from "@/features/settings/lib/calendar-preference-utils";
import { getCurrentActiveUser } from "@/lib/current-active-user";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Cookbook" };

export default async function CookbookPage() {
  const current = await getCurrentActiveUser();
  if (!current) redirect("/auth/sign-in");
  const preferences = await db.userPreferences.findUnique({ where: { userId: current.user.id } });
  return (
    <PageShell>
      <div className="print:hidden"><AppNav pageBar /></div>
      <PageContainer className="pb-24 md:pb-16 print:p-0"><CookbookWorkspace storageScope={current.user.id} initialPreferences={calendarPreferencesFromUserPreferences(preferences)} /></PageContainer>
    </PageShell>
  );
}
