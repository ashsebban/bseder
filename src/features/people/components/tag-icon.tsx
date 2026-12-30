import { BedDouble, BookOpen, BookText, Briefcase, CalendarHeart, DoorOpen, Flame, House, Landmark, Leaf, ScrollText, Smile, Star, Tag as TagShape, Users, WheatOff, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";
import { isRelative } from "../lib/relations";

const ICONS: Record<string, LucideIcon> = {
  "Shares your plan": CalendarHeart, Chavrusa: BookOpen, "Super host": DoorOpen, "Super guest": Star, Host: DoorOpen, Guest: Flame, "Past chavrusa": BookText,
  Family: Users, Friend: Smile, Neighbor: House, "From shul": Landmark, Work: Briefcase, Rav: ScrollText,
  Vegetarian: Leaf, "Gluten free": WheatOff, "Stays over": BedDouble,
};
export const tagIcon = (tag: string): LucideIcon => ICONS[tag] ?? (isRelative(tag) ? Users : TagShape);
/** Quiet, because the name beside it is what matters. */
export function Tag({ children, className }: { children: string; className?: string }) {
  const Icon = tagIcon(children);
  return <span className={cn("inline-flex max-w-40 shrink-0 items-center gap-1 rounded-full bg-surfaceMuted px-2.5 py-1 text-xs font-medium text-text-muted", className)}><Icon className="h-3.5 w-3.5 shrink-0 text-info" aria-hidden="true" /><span className="truncate">{children}</span></span>;
}
