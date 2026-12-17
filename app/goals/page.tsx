import { redirect } from "next/navigation";
import { PageShell, PageContainer } from "@/components/ui/page-shell";
import { AppNav } from "@/components/layout/app-nav";
import { GoalsWorkspace } from "@/features/goals/components/goals-workspace";
import { getCurrentActiveUser } from "@/lib/current-active-user";

export default async function GoalsPage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const currentUser = await getCurrentActiveUser();
  if (!currentUser) redirect("/auth/sign-in");
  const { new: initialOpenCadence } = await searchParams;

  return (
    <PageShell>
      <AppNav />
      <PageContainer className="flex flex-col gap-2 pb-20 md:gap-6 md:pb-16">

        <GoalsWorkspace storageScope={currentUser.user.id} initialOpenCadence={initialOpenCadence} />
      </PageContainer>
    </PageShell>
  );
}
