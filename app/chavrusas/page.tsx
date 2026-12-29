import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AppNav } from "@/components/layout/app-nav";
import { PageShell, PageContainer } from "@/components/ui/page-shell";
import { ChavrusasWorkspace } from "@/features/chavrusas/components/chavrusas-workspace";
import { calendarPreferencesFromUserPreferences } from "@/features/settings/lib/calendar-preference-utils";
import { getCurrentActiveUser } from "@/lib/current-active-user";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Chavrusas" };

export default async function ChavrusasPage() {
  const current = await getCurrentActiveUser();
  if (!current) redirect("/auth/sign-in");
  const { timeFormat } = calendarPreferencesFromUserPreferences(await db.userPreferences.findUnique({ where: { userId: current.user.id } }));
  return (
    <PageShell>
      <AppNav pageBar />
      <PageContainer className="pb-24 md:pb-16"><ChavrusasWorkspace timeFormat={timeFormat ?? "12h"} /></PageContainer>
    </PageShell>
  );
}
