"use client";

import { useState } from "react";
import { SegmentedTabs } from "@/components/ui/tabs";
import type { Mikvah, MikvahFor } from "../content/mikvahs";
import { MikvahDirectory, type Place } from "./mikvah-directory";
import { OwnMikvahs } from "./own-mikvahs";

const LABELS: Record<MikvahFor, string> = { women: "Women", men: "Men", keilim: "Keilim" };

/** Women's mikvahs come from mikvah.org when `near` is given. Men's and keilim are always our own list. */
export function MikvahList({ mikvahs, near }: { mikvahs: Mikvah[]; near?: Place }) {
  const kinds = (Object.keys(LABELS) as MikvahFor[]).filter(k => mikvahs.some(m => m.for === k));
  const [kind, setKind] = useState<MikvahFor | undefined>(kinds[0]);
  const shown = mikvahs.filter(m => m.for === kind);
  return (
    <div className="space-y-3">
      {kinds.length > 1 && kind && <SegmentedTabs className="w-full [&>button]:flex-1" value={kind} onValueChange={setKind} options={kinds.map(k => ({ value: k, label: LABELS[k] }))} />}
      {near && kind === "women" ? <MikvahDirectory near={near} own={shown} /> : <OwnMikvahs key={kind} mikvahs={shown} />}
    </div>
  );
}
