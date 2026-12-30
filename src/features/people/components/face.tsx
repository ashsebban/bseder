import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/lib/cn";

export interface Faced { name: string; /** The one you put on their card. It comes first. */ photo?: string; avatar?: string | null }
const TONES = ["bg-brand-soft text-brand", "bg-accent-soft text-accent", "bg-secondary-soft text-secondary", "bg-info-soft text-info"];
/** Everyone keeps one color, so they are easy to find in a list. It comes from the name and is one of the theme's own. */
export const toneOf = (name: string) => TONES[[...name.trim().toLowerCase()].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) >>> 0, 7) % TONES.length]!;

/** Someone's picture, or their initials, the same on every page. */
export function Face({ person, size = "md", plus, className }: { person: Faced; size?: "sm" | "md" | "lg" | "xl"; /** How many come with them. */ plus?: number; className?: string }) {
  return (
    <span aria-hidden="true" className="relative block shrink-0 rounded-full bg-surface">
      <Avatar name={person.name} imageUrl={person.photo || person.avatar} size={size} className={cn(toneOf(person.name), "ring-0", className)} />
      {!!plus && <span className="absolute -bottom-0.5 -right-1.5 rounded-full border-2 border-surface bg-brand px-1 text-[11px] font-bold leading-4 text-onBrand">+{plus}</span>}
    </span>
  );
}
/** A few people as one: overlapping faces. */
export function Faces({ people, more = 0 }: { people: readonly Faced[]; more?: number }) {
  return (
    <span aria-hidden="true" className="flex shrink-0 -space-x-2.5">
      {people.slice(0, 3).map((p, i) => <span key={i} className="rounded-full border-2 border-surface"><Face person={p} size="sm" /></span>)}
      {more > 0 && <span className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-surface bg-surfaceMuted text-xs font-semibold text-text-muted">+{more}</span>}
    </span>
  );
}
/** Two of a family, in the room of one face. There is only room for a letter each. */
export function Duo({ people: [a, b] }: { people: readonly Faced[] }) {
  if (!a || !b) return <Face person={a ?? { name: "?" }} />;
  const small = (p: Faced) => <Face person={{ ...p, name: p.name.trim().split(/\s+/)[0]! }} size="sm" className={cn(toneOf(p.name), "!h-6 !w-6 !text-[11px]")} />;
  return <span aria-hidden="true" className="relative block h-10 w-10 shrink-0">{small(a)}<span className="absolute bottom-0 right-0 rounded-full border-2 border-surface">{small(b)}</span></span>;
}
