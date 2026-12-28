import { redirect } from "next/navigation";
import { PageShell, PageContainer } from "@/components/ui/page-shell";
import { AppNav } from "@/components/layout/app-nav";
import { ShabbosWorkspace } from "@/features/shabbos/components/shabbos-workspace";
import { calendarPreferencesFromUserPreferences } from "@/features/settings/lib/calendar-preference-utils";
import { db, withPrismaReconnectRetry } from "@/lib/db";
import { getCurrentActiveUser } from "@/lib/current-active-user";

export default async function ShabbosPage() {
  const currentUser = await getCurrentActiveUser();
  if (!currentUser) redirect("/auth/sign-in");
  const preferences = await withPrismaReconnectRetry(() =>
    db.userPreferences.findUnique({ where: { userId: currentUser.user.id } }),
  );
  return (
    <PageShell>
      <AppNav pageBar />
      <PageContainer className="pb-24 md:pb-16">
        <ShabbosWorkspace storageScope={currentUser.user.id} initialPreferences={calendarPreferencesFromUserPreferences(preferences)} />
      </PageContainer>
    </PageShell>
  );
}
