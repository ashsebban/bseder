"use client";

import { useEffect, useRef, useState } from "react";
import { useSession, signOut } from "next-auth/react";
import Link from "next/link";
import { Settings, LogOut, ShieldCheck } from "lucide-react";
import { NAV_ICONS, useNavTabs, useWaitingPages } from "@/components/layout/use-nav-tabs";
import { Avatar } from "@/components/ui/avatar";
import { NAV_PAGES } from "@/lib/nav-tabs";

export function UserMenu() {
  const { data: session } = useSession();
  const { rest } = useNavTabs(session?.user?.id);
  const waiting = useWaitingPages(session?.user?.id);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Close when clicking outside
  useEffect(() => {
    function handle(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, []);

  if (!session) return null;

  const { user } = session;
  const displayName = user.displayName ?? user.name ?? user.email;

  return (
    <div className="relative" ref={ref}>
      {/* Avatar button */}
      <button
        onClick={() => setOpen((o) => !o)}
        className="relative flex h-11 w-11 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
        aria-label="User menu"
        aria-expanded={open}
      >
        <Avatar
          name={displayName}
          imageUrl={user.avatarUrl ?? user.image}
          size="sm"
        />
        {rest.some(page => waiting.has(page)) && <span className="absolute right-0.5 top-0.5 h-3 w-3 rounded-full border-2 border-surface bg-destructive"><span className="sr-only">Someone is waiting for your answer</span></span>}
      </button>

      {/* Dropdown */}
      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-56 overflow-hidden rounded-2xl border border-line/60 bg-surface shadow-panel">
          {/* User info header */}
          <div className="border-b border-line/60 px-4 py-3">
            <p className="truncate text-sm font-semibold text-text">{displayName}</p>
            <p className="truncate text-xs text-text-subtle">{user.email}</p>
          </div>

          {/* Menu items */}
          <div className="py-1">
            {/* The pages that aren't in the bar. */}
            {rest.map(page => {
              const Icon = NAV_ICONS[page];
              return (
                <Link
                  key={page}
                  href={NAV_PAGES[page].path}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2.5 min-h-11 px-4 py-2.5 text-sm text-text-muted hover:bg-brand-soft hover:text-brand"
                >
                  <Icon className="h-4 w-4" />
                  <span className="flex-1">{NAV_PAGES[page].label}</span>
                  {waiting.has(page) && <span className="h-2.5 w-2.5 rounded-full bg-destructive" aria-hidden="true" />}
                </Link>
              );
            })}
            <Link
              href="/settings"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 min-h-11 px-4 py-2.5 text-sm text-text-muted hover:bg-brand-soft hover:text-brand"
            >
              <Settings className="h-4 w-4" />
              Settings
            </Link>
            {user.isAdmin && (
              <Link
                href="/admin"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 min-h-11 px-4 py-2.5 text-sm text-text-muted hover:bg-brand-soft hover:text-brand"
              >
                <ShieldCheck className="h-4 w-4" />
                Admin
              </Link>
            )}

            <button
              onClick={() => signOut({ callbackUrl: "/auth/sign-in" })}
              className="flex w-full items-center gap-2.5 min-h-11 px-4 py-2.5 text-sm text-text-muted hover:bg-destructive-soft hover:text-destructive"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
