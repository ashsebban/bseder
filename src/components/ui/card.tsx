import * as React from "react";
import { cn } from "@/lib/cn";

/** Give it a name with aria-label when it is a part of the page, and it becomes a section. */
export function Card({ className, ...props }: React.HTMLAttributes<HTMLElement>) {
  const Tag = props["aria-label"] || props["aria-labelledby"] ? "section" : "div";
  return <Tag className={cn("rounded-2xl border border-line bg-surface", className)} {...props} />;
}
