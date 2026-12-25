import { redirect } from "next/navigation";
import { PageShell, PageContainer } from "@/components/ui/page-shell";
import { AppNav } from "@/components/layout/app-nav";
import { GoalsWorkspace } from "@/features/goals/components/goals-workspace";
import { calendarPreferencesFromUserPreferences } from "@/features/settings/lib/calendar-preference-utils";
import { db, withPrismaReconnectRetry } from "@/lib/db";
import { getCurrentActiveUser } from "@/lib/current-active-user";

export default async function GoalsPage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const currentUser = await getCurrentActiveUser();
  if (!currentUser) redirect("/auth/sign-in");
  const { new: initialOpenCadence } = await searchParams;
  const saved = await withPrismaReconnectRetry(() => db.userPreferences.findUnique({ where: { userId: currentUser.user.id } }));
  const initialPreferences = saved ? calendarPreferencesFromUserPreferences(saved) : undefined;

  return (
    <PageShell>
      <AppNav pageBar />
      <PageContainer className="flex flex-col gap-2 pb-20 md:gap-6 md:pb-16">

        <GoalsWorkspace storageScope={currentUser.user.id} initialPreferences={initialPreferences} initialOpenCadence={initialOpenCadence} />
      </PageContainer>
    </PageShell>
  );
}
