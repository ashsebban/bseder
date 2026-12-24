import { redirect } from "next/navigation";
import { db, withPrismaReconnectRetry } from "@/lib/db";
import { PageShell } from "@/components/ui/page-shell";
import { AppNav } from "@/components/layout/app-nav";
import { PageContainer } from "@/components/ui/page-shell";
import { SettingsClient } from "@/features/settings/components/settings-client";
import { calendarPreferencesFromUserPreferences } from "@/features/settings/lib/calendar-preference-utils";
import { getCurrentActiveUser } from "@/lib/current-active-user";

interface SettingsPageProps {
  searchParams?: Promise<{ tab?: string | string[] }>;
}

export default async function SettingsPage({ searchParams }: SettingsPageProps) {
  const currentUser = await getCurrentActiveUser();
  if (!currentUser) redirect("/auth/sign-in");
  const params = searchParams ? await searchParams : {};
  const tab = Array.isArray(params.tab) ? params.tab[0] : params.tab;
  const TAB_MAP: Record<string, string> = {
    account: "Account",
    appearance: "Appearance",
    "my-judaism": "My Judaism",
    location: "Location",
    zmanim: "Zmanim",
    tradition: "My Judaism",
    calendar: "Calendar",
    planning: "Planning",
    goals: "Goals",
    security: "Security",
    shuls: "Shuls",
  };
  const initialTab = tab ? TAB_MAP[tab] : undefined;

  const user = await withPrismaReconnectRetry(() =>
    db.user.findFirst({
      where: { id: currentUser.user.id, deletedAt: null },
      include: { preferences: true, accounts: { select: { provider: true } } },
    }),
  );

  if (!user) redirect("/auth/sign-in");

  const hasGoogleAccount = user.accounts.some((a) => a.provider === "google");
  const hasPassword = !!user.passwordHash;

  return (
    <PageShell>
      <AppNav />
      <PageContainer>
        <div className="mb-3 lg:block">
          <h1 className="text-2xl font-bold text-text">Settings</h1>
          <p className="mt-1 text-text-muted">Personalize your Jewish routine.</p>
        </div>
        <SettingsClient
          user={{
            id: user.id,
            email: user.email,
            displayName: user.displayName,
            avatarUrl: user.avatarUrl,
            subscriptionStatus: user.subscriptionStatus,
          }}
          initialCalendarPreferences={calendarPreferencesFromUserPreferences(user.preferences)}
          hasGoogleAccount={hasGoogleAccount}
          hasPassword={hasPassword}
          storageScope={user.id}
          initialTab={initialTab}
          isAdmin={user.isAdmin}
        />
      </PageContainer>
    </PageShell>
  );
}
