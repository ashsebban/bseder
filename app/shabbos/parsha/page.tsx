import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { AppNav } from "@/components/layout/app-nav";
import { PageShell, PageContainer } from "@/components/ui/page-shell";
import { PARSHIYOS } from "@/features/shabbos/content/parshiyos";
import { getCurrentActiveUser } from "@/lib/current-active-user";

export const metadata: Metadata = { title: "Dvrei Torah" };

export default async function ParshiyosPage() {
  if (!(await getCurrentActiveUser())) redirect("/auth/sign-in");
  return (
    <PageShell>
      <AppNav />
      <PageContainer className="pb-24 md:pb-16">
        <div className="mx-auto w-full max-w-2xl space-y-3">
          <Link href="/shabbos" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-brand">
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />Shabbos
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-text">Back Pocket Dvrei Torah</h1>
          <ul className="divide-y divide-line/60 rounded-2xl border border-line bg-white px-4">
            {PARSHIYOS.map(p => (
              <li key={p.slug}>
                <Link href={`/shabbos/parsha/${p.slug}`} className="flex min-h-16 items-center gap-3 py-3 text-sm hover:text-brand">
                  <span className="min-w-0 flex-1">
                    <span className="block text-base font-bold text-text">{p.name}</span>
                    <span className="text-text-muted">{p.dvarTorah.title}</span>
                  </span>
                  <ChevronRight className="h-5 w-5 shrink-0 text-text-muted" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
          <p className="text-sm text-text-muted">More weeks are on the way.</p>
        </div>
      </PageContainer>
    </PageShell>
  );
}
