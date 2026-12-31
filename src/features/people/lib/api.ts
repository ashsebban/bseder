"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { fetchApi } from "@/lib/api-client";
import type { PeopleAction } from "../../../../app/api/people/route";
import type { Directory } from "./person";

/** Everyone in People. Undefined until they load. Pass false to wait. */
export function useDirectory(isWanted = true) {
  const [found, setFound] = useState<Directory>();
  const [failed, setFailed] = useState(false);
  const turn = useRef(0);
  const load = useCallback(() => {
    const mine = ++turn.current;
    setFailed(false);
    fetchApi<Directory>("/api/people").then(d => { if (mine === turn.current) setFound(d); }, () => { if (mine === turn.current) setFailed(true); });
  }, []);
  useEffect(() => { if (isWanted) load(); }, [isWanted, load]);
  /** Answers false if it didn't save. */
  const change = useCallback(async (body: PeopleAction): Promise<Directory & { token?: string } | false> => {
    const mine = ++turn.current;
    try {
      const next = await fetchApi<Directory & { token?: string }>("/api/people", { method: "POST", body: JSON.stringify(body) });
      if (mine === turn.current) setFound(next);
      return next;
    } catch { return false; }
  }, []);
  return { people: found?.people, families: found?.families ?? [], offer: found?.offer, failed, load, change };
}
export type DirectoryState = ReturnType<typeof useDirectory>;

/** A small square picture, made on the device so the big one never leaves it. */
export async function thumbnail(file: File): Promise<string> {
  const image = await createImageBitmap(file), canvas = document.createElement("canvas"), side = Math.min(image.width, image.height);
  canvas.width = canvas.height = 160;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No canvas");
  context.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, 160, 160);
  image.close();
  return canvas.toDataURL("image/jpeg", 0.82);
}
