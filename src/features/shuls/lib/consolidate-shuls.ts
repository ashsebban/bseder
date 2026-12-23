import type { ShulGroup, MinyanOccurrence, StoredFavorite } from "../types/minyan";

/** Deliberately limited spelling normalization; never merge on proximity alone. */
export function normalizeShulName(value: string): string {
  return value.normalize("NFKC").toLowerCase().replace(/[’']/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim()
    .replace(/^(?:cong|congregation)\s+/, "")
    .replace(/\b(?:bnai|bnei|bne)\b/g, "bnei")
    .replace(/\s+/g, " ");
}

export function normalizeShulAddress(value: string): string {
  return value.normalize("NFKC").toLowerCase().replace(/[.,]/g, " ").replace(/\b(?:usa|united states(?: of america)?)\s*$/, "")
    .replace(/\bstreet\b/g, "st").replace(/\bavenue\b/g, "ave").replace(/\broad\b/g, "rd")
    .replace(/\bwest\b/g, "w").replace(/\beast\b/g, "e").replace(/\bnorth\b/g, "n").replace(/\bsouth\b/g, "s")
    .replace(/\s+/g, " ").trim();
}

function nearby(a: ShulGroup, b: ShulGroup): boolean {
  if (![a.lat,a.lng,b.lat,b.lng].every(Number.isFinite)) return false;
  const dy=(a.lat-b.lat)*111320;
  const dx=(a.lng-b.lng)*111320*Math.cos((a.lat+b.lat)*Math.PI/360);
  return Math.hypot(dx,dy)<=35;
}
function compatible(a: ShulGroup,b: ShulGroup): boolean {
  return a.nusach===b.nusach || a.nusach==="custom" || b.nusach==="custom";
}
export function shulIds(group: ShulGroup): string[] {
  return [...new Set([group.shulId,...(group.sourceShulIds??[])])];
}
export function isSavedShul(group: ShulGroup, favorites: ReadonlySet<string>): boolean {
  return shulIds(group).some(id=>favorites.has(id));
}

/** Keep original provider IDs/occurrence keys; choose one stable representative ID per strong match.
 * Never merge different names, addresses, incompatible known nusach or distant coordinates.
 * Compare all members, not a transitive chain of weak matches.
 */
export function consolidateShuls(groups: ShulGroup[]): ShulGroup[] {
  const buckets = new Map<string, ShulGroup[][]>();
  for(const g of [...groups].sort((a,b)=>a.shulId.localeCompare(b.shulId,"en",{numeric:true}))){
    const name=normalizeShulName(g.shulName), address=normalizeShulAddress(g.address);
    const key=name&&address&&/\d/.test(address)?JSON.stringify([name,address]):JSON.stringify(["id",g.shulId]);
    const clusters=buckets.get(key)??[];
    const cluster=clusters.find(c=>c.every(other=>nearby(g,other)&&compatible(g,other)));
    if(cluster)cluster.push(g);else clusters.push([g]);
    buckets.set(key,clusters);
  }
  return [...buckets.values()].flatMap(clusters=>clusters.map(members=>{
    const first=members[0]!;
    const ids=[...new Set(members.flatMap(shulIds))].sort((a,b)=>a.localeCompare(b,"en",{numeric:true}));
    const display=[...members].sort((a,b)=>Number(/^congregation\b/i.test(b.shulName))-Number(/^congregation\b/i.test(a.shulName))||b.shulName.length-a.shulName.length)[0]!;
    const occurrences=new Map<string,MinyanOccurrence>();
    for(const g of members)for(const o of g.occurrences){
      // Same time and prayer at a confirmed alias: retain distinct known service traditions.
      const key=JSON.stringify([o.prayer,o.time,o.nusach]);
      const old=occurrences.get(key);
      if(!old || (!old.phone&&o.phone))occurrences.set(key,o);
    }
    const all=[...occurrences.values()];
    const unique=all.filter(o=>o.nusach!=="custom"||!all.some(other=>other.prayer===o.prayer&&other.time===o.time&&other.nusach!=="custom"));
    return {...first,shulId:ids[0]!,sourceShulIds:ids,shulName:display.shulName,
      nusach:members.find(g=>g.nusach!=="custom")?.nusach??first.nusach,
      phone:members.find(g=>g.phone)?.phone,rabbi:members.find(g=>g.rabbi)?.rabbi,
      distanceMiles:Math.min(...members.map(g=>g.distanceMiles)),
      occurrences:unique.sort((a,b)=>a.minutesUntil-b.minutesUntil||a.key.localeCompare(b.key))};
  })).sort((a,b)=>a.distanceMiles-b.distanceMiles);
}

/**
 * Favorites hold the ID of whichever source was in use when the shul was starred. Recognize the
 * same shul from the other source by its name and numbered street address, and list the saved ID
 * among the group's IDs so stars, "My shuls" and unstarring keep working.
 * Run after consolidateShuls, which picks its representative from these IDs.
 */
export function linkFavorites(groups: ShulGroup[], favorites: readonly StoredFavorite[]): ShulGroup[] {
  const identity = (name: string, address: string) => {
    const street = normalizeShulAddress(address.split(",")[0]??"");
    return name && /\d/.test(street) ? JSON.stringify([normalizeShulName(name), street]) : null;
  };
  const saved = new Map<string, string[]>();
  for (const f of favorites) {
    const key = identity(f.shulName, f.address);
    if (key) saved.set(key, [...(saved.get(key)??[]), f.id]);
  }
  return groups.map(g => {
    const key = identity(g.shulName, g.address);
    const ids = key ? saved.get(key) : undefined;
    return ids ? { ...g, sourceShulIds: [...new Set([...shulIds(g), ...ids])] } : g;
  });
}
