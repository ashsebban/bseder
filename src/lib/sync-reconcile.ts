export function canonical(value: unknown): string | undefined {
  if (value === undefined) return undefined;
  if (Array.isArray(value)) return JSON.stringify(value.map(v => canonical(v)));
  if (value !== null && typeof value === "object") {
    const obj = value as Record<string, unknown>;
    return JSON.stringify(Object.keys(obj).sort().filter(k => obj[k] !== undefined).map(k => [k, canonical(obj[k])]));
  }
  return JSON.stringify(value);
}

export function reconcile<T extends { id: string }>(base: T[], local: T[], remote: T[]): { rows: T[]; conflict: boolean } {
  const b = new Map(base.map(x => [x.id, x]));
  const l = new Map(local.map(x => [x.id, x]));
  const r = new Map(remote.map(x => [x.id, x]));
  const rows: T[] = [];
  let conflict = false;
  const same = (a: unknown, c: unknown) => canonical(a) === canonical(c);
  for (const id of new Set([...b.keys(), ...l.keys(), ...r.keys()])) {
    const before = b.get(id), mine = l.get(id), theirs = r.get(id);
    if (same(before, mine)) { if (theirs) rows.push(theirs); continue; }
    if (same(before, theirs) || same(mine, theirs)) { if (mine) rows.push(mine); continue; }
    if (!before || !mine || !theirs) { conflict = true; if (mine) rows.push(mine); continue; }
    const old = before as Record<string, unknown>, m = mine as Record<string, unknown>, t = theirs as Record<string, unknown>;
    const merged = { ...theirs } as Record<string, unknown>;
    for (const key of new Set([...Object.keys(old), ...Object.keys(m), ...Object.keys(t)])) {
      if (same(old[key], m[key])) continue;
      if (!same(old[key], t[key]) && !same(m[key], t[key])) conflict = true;
      if (m[key] === undefined) delete merged[key]; else merged[key] = m[key];
    }
    rows.push(merged as T);
  }
  return { rows, conflict };
}
