import { firstName, listOf } from "./relations";

/** A text to send from their own phone. Nothing is sent until they press send there. */
export function inviteLink(people: readonly { name: string; phone: string; allergies: string; told: readonly { allergies: string }[] }[], meal: string, isFamily = false): string {
  const number = people.map(p => p.phone.replace(/[^\d+]/g, "")).find(Boolean) ?? "";
  const asks = people.some(p => p.allergies || p.told.some(t => t.allergies)) ? "" : " Is there anything you don’t eat?";
  return `sms:${number}?&body=${encodeURIComponent(`Hi ${listOf(people.slice(0, 2).map(p => firstName(p.name)))}, we’d love to have you${isFamily ? " all" : ""} over for ${meal} this week. Can you make it?${asks}`)}`;
}
