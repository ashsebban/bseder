import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/lib/cn";

export interface Faced { name: string; /** The one you put on their card. It comes first. */ photo?: string; avatar?: string | null; joined?: boolean }
/** Someone's picture, or their initials, the same on every page. A dashed edge means they aren't on Beseder with you: they are only on your list. */
export function Face({ person, size = "md", className }: { person: Faced; size?: "sm" | "md" | "lg" | "xl"; className?: string }) {
  return <span aria-hidden="true" className="block shrink-0 rounded-full bg-surface"><Avatar name={person.name} imageUrl={person.photo || person.avatar} size={size} className={cn(!person.joined && "outline-dashed outline-1 outline-offset-0 outline-line-strong ring-0", className)} /></span>;
}
/** The ones who come along and have no card, such as children. */
export function More({ count, size = "md" }: { count: number; size?: "md" | "lg" }) {
  return <span aria-hidden="true" className={cn("flex shrink-0 items-center justify-center rounded-full bg-brand-soft font-semibold tabular-nums text-brand", size === "lg" ? "h-14 w-14 text-base" : "h-10 w-10 text-sm")}>+{count}</span>;
}
export function Tag({ children }: { children: string }) {
  return <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-sm font-semibold text-brand">{children}</span>;
}
