import { unstable_cache } from "next/cache";
import { readDetails, readSearch, roughly, type DirectoryDetails, type DirectoryMikvah } from "../lib/directory";
import { USER_AGENT } from "@/lib/user-agent";

// The addresses are private: mikvah.org asked us not to share them and this repo is public. They are
// Railway variables, with {lat}, {lng} and {id} where those go. Never write them here, in a test or in a pull request.
const search = () => process.env.MIKVAH_SEARCH_URL ?? "";
const details = () => process.env.MIKVAH_DETAILS_URL ?? "";
/** Only admins see it until MIKVAH_DIRECTORY_OPEN is "yes": mikvah.org asked to look before it opens. */
export const hasDirectory = (isAdmin: boolean) => !!search() && !!details() && (isAdmin || process.env.MIKVAH_DIRECTORY_OPEN === "yes");

const DAY = 86400;
async function ask(url: string): Promise<unknown> {
  const response = await fetch(url, { headers: { Accept: "application/json", "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(7000), cache: "no-store" })
    .catch(() => { throw new Error("mikvah.org didn't answer"); }); // the original error can name the address
  if (!response.ok) throw new Error(`mikvah.org answered ${response.status}`);
  return response.json();
}
/** Saved for a day by area, never by person. Throwing means nothing is saved. */
export function nearbyMikvahs(lat: number, lng: number): Promise<DirectoryMikvah[]> {
  const [a, b] = [String(roughly(lat)), String(roughly(lng))];
  return unstable_cache(async () => {
    const found = readSearch(await ask(search().replace("{lat}", a).replace("{lng}", b)));
    if (!found) throw new Error("mikvah.org's answer has changed shape");
    return found;
  }, ["mikvahs-near", a, b], { revalidate: DAY })();
}
export function mikvahDetails(id: string): Promise<DirectoryDetails> {
  return unstable_cache(async () => {
    const found = readDetails(await ask(details().replace("{id}", id)));
    if (!found) throw new Error("mikvah.org's answer has changed shape");
    return found;
  }, ["mikvah", id], { revalidate: DAY })();
}
