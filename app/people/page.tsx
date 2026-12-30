import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AppNav } from "@/components/layout/app-nav";
import { PageShell, PageContainer } from "@/components/ui/page-shell";
import { PeopleWorkspace } from "@/features/people/components/people-workspace";
import { calendarPreferencesFromUserPreferences } from "@/features/settings/lib/calendar-preference-utils";
import { getCurrentActiveUser } from "@/lib/current-active-user";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "People" };

export default async function PeoplePage() {
  const current = await getCurrentActiveUser();
  if (!current) redirect("/auth/sign-in");
  const preferences = await db.userPreferences.findUnique({ where: { userId: current.user.id } });
  return (
    <PageShell>
      <AppNav pageBar />
      <PageContainer className="pb-24 md:pb-16"><PeopleWorkspace storageScope={current.user.id} initialPreferences={calendarPreferencesFromUserPreferences(preferences)} /></PageContainer>
    </PageShell>
  );
}
