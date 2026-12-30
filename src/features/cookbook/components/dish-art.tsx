import { cn } from "@/lib/cn";
import { pictureOf, type Picture } from "../lib/picture";
import type { Recipe } from "../lib/recipe";
import { atNight } from "./book-cover";

/** A drawing on the theme's own color, a little dimmer at night. */
export function Drawing({ picture, className }: { picture: Picture; className?: string }) {
  return (
    <span aria-hidden="true" className={cn("flex items-center justify-center bg-brand-soft", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a small drawing that never changes size */}
      <img src={`/dishes/${picture}.svg`} alt="" width={200} height={160} loading="lazy" decoding="async" className={cn("h-full w-auto object-contain", atNight)} />
    </span>
  );
}
/** Stands in for a photo of the dish. */
export const DishArt = ({ dish, className }: { dish: Pick<Recipe, "title" | "course" | "kind" | "ingredients">; className?: string }) => <Drawing picture={pictureOf(dish)} className={className} />;
