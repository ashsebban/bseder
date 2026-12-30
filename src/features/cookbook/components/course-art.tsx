import { Egg, GlassWater, Cake, Carrot, CookingPot, Drumstick, Fish, Salad, Sandwich, Soup, Utensils, Wheat, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";
import type { Course } from "../lib/recipe";

const ICONS: Record<Course, LucideIcon> = { Challah: Wheat, Fish, Soup, Dips: Sandwich, Salads: Salad, Main: Drumstick, Cholent: CookingPot, Sides: Carrot, Dessert: Cake, Cake, Bagels: Wheat, Eggs: Egg, Juice: GlassWater, Other: Utensils };
/** Stands in for a photo. */
export function CourseArt({ course, className, iconClassName = "h-10 w-10" }: { course: Course; className?: string; iconClassName?: string }) {
  const Icon = ICONS[course], isAccent = ["Dessert", "Salads", "Fish"].includes(course);
  return <span aria-hidden="true" className={cn("flex items-center justify-center", isAccent ? "bg-accent-soft text-accent" : "bg-brand-soft text-brand", className)}><Icon className={iconClassName} strokeWidth={1.5} /></span>;
}
