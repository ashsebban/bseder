import type { FocusEvent } from "react";

/** The part of a plan someone has open: a meal's id, or one of the names below. */
export interface Here { place: string; editing: boolean }
export interface PlanPerson { id: string; name: string; avatar: string | null; here: Here | null }

const PLACE = /^[a-z]+(?:-\d{1,2})?$/;
/** From the address: "night-0" is looking, "night-0!" is typing there. */
export function readHere(value: string | null): Here | null {
  const editing = !!value?.endsWith("!");
  const place = editing ? value!.slice(0, -1) : value ?? "";
  return PLACE.test(place) && place.length <= 20 ? { place, editing } : null;
}
export const writeHere = (here: Here) => here.place + (here.editing ? "!" : "");

const NAMES: Record<string, string> = { todo: "the to-do list", shopping: "the shopping list" };
/** "Editing Friday night". Meals are named by the page, which knows the days. */
export function doing(here: Here | null, mealName?: (id: string) => string | undefined): string {
  if (!here) return "";
  const what = mealName?.(here.place) ?? NAMES[here.place];
  return here.editing ? `Editing${what ? " " + what : ""}` : "Here now";
}

/** Put on the part of a page people change together: typing in any box inside counts as editing. A box's nearest data-place says where. */
export function editingProps(fallback: string, setHere: (place: string, editing: boolean) => void) {
  const place = (e: FocusEvent<HTMLElement>) => e.target.closest<HTMLElement>("[data-place]")?.dataset.place ?? fallback;
  const isBox = (el: EventTarget | null) => el instanceof HTMLInputElement && el.type === "text";
  return {
    onFocus: (e: FocusEvent<HTMLElement>) => { if (isBox(e.target)) setHere(place(e), true); },
    onBlur: (e: FocusEvent<HTMLElement>) => { if (isBox(e.target) && !isBox(e.relatedTarget)) setHere(place(e), false); },
  };
}
