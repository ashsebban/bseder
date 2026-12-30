import type { ButtonHTMLAttributes } from "react";
import { Plus } from "lucide-react";
import { cn } from "@/lib/cn";

/** The + on phones: always this corner, and always "add something of mine". Only Calendar and Goals have one. */
export function AddButton({ label, className, ...props }: { label: string } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" aria-label={label} {...props}
      className={cn("beseder-add fixed bottom-[calc(76px+var(--builder-height,0px)+env(safe-area-inset-bottom))] right-3 z-[41] flex h-14 w-14 items-center justify-center rounded-2xl bg-brand text-onBrand shadow-lg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/40 active:scale-95 md:hidden", className)}>
      <Plus className="h-7 w-7" aria-hidden="true" />
    </button>
  );
}
