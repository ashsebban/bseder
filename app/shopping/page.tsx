import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AppNav } from "@/components/layout/app-nav";
import { PageShell, PageContainer } from "@/components/ui/page-shell";
import { ShoppingWorkspace } from "@/features/shopping/components/shopping-workspace";
import { getCurrentActiveUser } from "@/lib/current-active-user";

export const metadata: Metadata = { title: "Shopping" };

export default async function ShoppingPage() {
  if (!await getCurrentActiveUser()) redirect("/auth/sign-in");
  return (
    <PageShell>
      <AppNav pageBar />
      <PageContainer className="pb-24 md:pb-16"><ShoppingWorkspace /></PageContainer>
    </PageShell>
  );
}
