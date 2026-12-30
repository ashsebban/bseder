"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ClipboardPaste } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-bar";
import { readPasted, type Pasted } from "../lib/paste";

const count = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
export const foundText = ({ ingredients, steps }: Pasted) => `${count(ingredients.length, "ingredient")} and ${count(steps.length, "step")}`;

/** A recipe from anywhere, as words. A page and not a sheet, so a phone's keyboard doesn't cover it. */
export function PasteRecipe({ start, onDone, onClose }: { start: string; onDone: (found: Pasted, text: string) => void; onClose: () => void }) {
  const [text, setText] = useState(start), [cannot, setCannot] = useState(false), box = useRef<HTMLTextAreaElement>(null);
  const found = useMemo(() => readPasted(text), [text]), isAny = found.ingredients.length + found.steps.length > 0;
  useEffect(() => { window.scrollTo(0, 0); }, []);
  async function paste() {
    // Phones ask first, and some browsers never allow it. Then they can paste it by hand.
    try { const copied = await navigator.clipboard.readText(); setCannot(!copied.trim()); if (copied.trim()) setText(copied); }
    catch { setCannot(true); box.current?.focus(); }
  }
  return (
    <section aria-label="Paste a recipe" className="mx-auto w-full max-w-2xl space-y-4">
      <PageHeader title="Paste a recipe" back={{ label: "Back to the recipe", onClick: onClose }}><Button size="sm" className="shrink-0" disabled={!isAny} onClick={() => onDone(found, text)}>Fill it in</Button></PageHeader>
      <Button variant="secondary" className="w-full gap-2" onClick={paste}><ClipboardPaste className="h-5 w-5" aria-hidden="true" />Paste what I copied</Button>
      {cannot && <p role="alert" className="text-sm text-text">Hold a finger in the box below, then tap Paste.</p>}
      <textarea ref={box} aria-label="The recipe" maxLength={30000} value={text} onChange={e => setText(e.target.value)} placeholder={"Potato kugel\n\n6 potatoes\n2 onions\n4 eggs\n\n1. Grate the potatoes.\n2. Bake for an hour."}
        className="block min-h-64 w-full rounded-2xl border border-line bg-surface p-4 text-base leading-7 text-text placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-brand" />
      <p role="status" className="text-base font-semibold text-text">{!text.trim() ? "" : isAny ? `Found ${foundText(found)}.` : "No ingredients or steps in this yet."}</p>
      <Card className="space-y-2 p-4 text-base text-text">
        <h2 className="font-bold">From a photo or a page in a book</h2>
        <p><strong>iPhone:</strong> take a picture and open it in Photos. Hold a finger on the words, tap Select All, then Copy.</p>
        <p><strong>Android:</strong> open the picture in Google Photos, tap Lens, select the words, then copy them.</p>
        <p className="text-sm text-text-muted">Your phone reads the words. The picture is never sent to Beseder.</p>
      </Card>
    </section>
  );
}
