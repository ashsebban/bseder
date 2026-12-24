import type { ReactNode } from "react";
import Link from "next/link";
import { PageShell } from "@/components/ui/page-shell";
import { StarOfDavid } from "@/components/ui/star-of-david";
import { siteConfig } from "@/config/site";

/** The frame around pages anyone can read without signing in. */
export function PublicPage({ children }: { children: ReactNode }) {
  return (
    <PageShell>
      <div className="mx-auto w-full max-w-2xl px-4 pb-16 pt-6">
        <header className="flex items-center justify-between gap-3">
          <Link href="/about" className="flex min-h-11 items-center gap-2 text-lg font-bold text-text"><StarOfDavid className="h-7 w-7 text-brand" />{siteConfig.name}</Link>
          <Link href="/auth/sign-in" className="flex min-h-11 items-center text-sm font-semibold text-brand">Sign in</Link>
        </header>
        <main className="mt-6">{children}</main>
        <PublicLinks className="mt-12" />
      </div>
    </PageShell>
  );
}
export function PublicLinks({ className = "" }: { className?: string }) {
  return (
    <footer className={`flex flex-wrap justify-center gap-x-6 text-sm text-text-muted ${className}`}>
      <Link href="/about" className="flex min-h-11 items-center hover:text-brand">About</Link>
      <Link href="/privacy" className="flex min-h-11 items-center hover:text-brand">Privacy</Link>
      {siteConfig.contactEmail && <a href={`mailto:${siteConfig.contactEmail}`} className="flex min-h-11 items-center hover:text-brand">Contact</a>}
    </footer>
  );
}
