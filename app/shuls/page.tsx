import { redirect } from "next/navigation";
import { PageShell, PageContainer } from "@/components/ui/page-shell";
import { AppNav } from "@/components/layout/app-nav";
import { ShulsWorkspace } from "@/features/shuls/components/shuls-workspace";
import { getCurrentActiveUser } from "@/lib/current-active-user";

export default async function ShulsPage() {
  const currentUser = await getCurrentActiveUser();
  if (!currentUser) redirect("/auth/sign-in");

  return (
    <PageShell>
      <AppNav pageBar />
      <PageContainer className="space-y-2 pb-24 lg:space-y-4 lg:pb-16">
        <ShulsWorkspace storageScope={currentUser.user.id} />
      </PageContainer>
    </PageShell>
  );
}
