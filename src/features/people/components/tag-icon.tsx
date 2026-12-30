import { Baby, BedDouble, BookHeart, BookOpen, BookText, Briefcase, CakeSlice, CalendarHeart, Car, DoorOpen, Flame, GraduationCap, Hammer, Handshake, HeartHandshake, House, Landmark, Leaf, Music, ScrollText, Smile, Sofa, Sparkles, Star, Stethoscope, Tag as TagShape, TentTree, TreeDeciduous, Users, UtensilsCrossed, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

const ICONS: Record<string, LucideIcon> = {
  "Shares your plan": CalendarHeart, Chavrusa: BookOpen, "Super guest": Star, "Shabbos guest": Flame, "Past chavrusa": BookText,
  "Close friend": HeartHandshake, Friend: Smile, Neighbor: House, Roommate: Sofa, Yeshiva: BookText, Seminary: BookHeart, Camp: TentTree, Work: Briefcase,
  Parent: TreeDeciduous, Sibling: Users, Grandparent: TreeDeciduous, Cousin: Users, "In-law": Handshake, Relative: Users,
  "From shul": Landmark, Rabbi: ScrollText, Rebbetzin: Sparkles, Teacher: GraduationCap, Shiur: BookOpen, Gabbai: Landmark,
  "Always welcome": DoorOpen, "Hosts us": UtensilsCrossed, "Stays over": BedDouble, "Great singer": Music, "Dvar Torah": ScrollText, "Brings dessert": CakeSlice, Vegetarian: Leaf,
  Babysitter: Baby, Carpool: Car, Doctor: Stethoscope, Handyman: Hammer, Shadchan: HeartHandshake,
};
export const tagIcon = (tag: string): LucideIcon => ICONS[tag] ?? TagShape;
/** Quiet, because the name beside it is what matters. */
export function Tag({ children, className }: { children: string; className?: string }) {
  const Icon = tagIcon(children);
  return <span className={cn("inline-flex max-w-40 shrink-0 items-center gap-1 rounded-full bg-surfaceMuted px-2.5 py-1 text-xs font-medium text-text-muted", className)}><Icon className="h-3.5 w-3.5 shrink-0 text-info" aria-hidden="true" /><span className="truncate">{children}</span></span>;
}
