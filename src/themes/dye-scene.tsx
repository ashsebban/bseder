"use client";
import { useEffect, useState } from "react";

/**
 * The header of one of the three dyes, put into the page so that CSS can move a few pieces of it: the strings of the tzitzis, the end of the cord
 * and the flame of the lamp. scripts/themes/dyes.py draws it. If it can't be loaded, the same picture stays as the background, without moving.
 */
export function DyeScene({ name }: { name: "techelet" | "argaman" | "tolaat-shani" }) {
  const [pictures, setPictures] = useState<string[]>();
  useEffect(() => {
    let gone = false;
    Promise.all(["day", "night"].map(async time => {
      const response = await fetch(`/themes/${name}/${time}.svg`);
      if (!response.ok) throw new Error("no picture");
      return response.text();
    })).then(all => { if (!gone) setPictures(all); }, () => undefined);
    return () => { gone = true; };
  }, [name]);
  if (!pictures) return null;
  return <div className="beseder-dye-scene" aria-hidden="true">
    {/* Our own files, not anything a person wrote. */}
    <div className="dye-day" dangerouslySetInnerHTML={{ __html: pictures[0]! }} />
    <div className="dye-night" dangerouslySetInnerHTML={{ __html: pictures[1]! }} />
  </div>;
}
