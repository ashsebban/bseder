import { notFound, redirect } from "next/navigation";
import { AppNav } from "@/components/layout/app-nav";
import { PageShell, PageContainer } from "@/components/ui/page-shell";
import { ParshaView } from "@/features/shabbos/components/parsha-view";
import { PARSHIYOS } from "@/features/shabbos/content/parshiyos";
import { getCurrentActiveUser } from "@/lib/current-active-user";

export default async function ParshaPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ part?: string | string[] }> }) {
  if (!(await getCurrentActiveUser())) redirect("/auth/sign-in");
  const { slug } = await params;
  const { part } = await searchParams;
  const parsha = PARSHIYOS.find(p => p.slug === slug);
  if (!parsha) notFound();
  return (
    <PageShell>
      <div className="print:hidden"><AppNav pageBar /></div>
      <PageContainer className="pb-24 md:pb-16 print:p-0"><ParshaView parsha={parsha} part={part === "dvar-torah" ? "dvar-torah" : "story"} /></PageContainer>
    </PageShell>
  );
}
