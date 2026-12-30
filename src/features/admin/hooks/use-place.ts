"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/**
 * Where in Admin we are, kept in the address so the phone's back button works. The address alone isn't enough:
 * Next.js holds back changes to it while the page's numbers are refreshing, so a tap would do nothing for seconds.
 * Here a tap shows at once and the address catches up.
 */
export function usePlace(): [URLSearchParams, (search: string, how?: "push" | "replace") => void] {
  const pathname = usePathname(), address = useSearchParams().toString();
  const [search, setSearch] = useState(address);
  const ours = useRef<string[]>([]); // what we changed it to, until the address gets there

  useEffect(() => {
    const reached = ours.current.lastIndexOf(address);
    if (reached >= 0) { ours.current = ours.current.slice(reached + 1); return; }
    ours.current = [];
    setSearch(address); // a link brought us here
  }, [address]);
  useEffect(() => {
    const back = () => { const now = new URLSearchParams(window.location.search).toString(); ours.current.push(now); setSearch(now); };
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, []);

  function go(next: string, how: "push" | "replace" = "push") {
    if (next === search) return;
    ours.current.push(next); setSearch(next);
    window.history[how === "push" ? "pushState" : "replaceState"](null, "", next ? `${pathname}?${next}` : pathname);
  }
  return [new URLSearchParams(search), go];
}
