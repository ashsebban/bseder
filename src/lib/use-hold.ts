"use client";

import { useEffect, useRef, type PointerEvent } from "react";

const HOLD_MS = 500;
/** The press ended in a hold, so letting go isn't also a tap on whatever is under the finger by then. */
function skipNextClick() {
  const skip = (e: Event) => { e.preventDefault(); e.stopPropagation(); };
  const done = () => setTimeout(() => window.removeEventListener("click", skip, true), 60);
  window.addEventListener("click", skip, true);
  window.addEventListener("pointerup", done, { once: true });
  window.addEventListener("pointercancel", done, { once: true });
}

/** Press and hold. A hold is a shortcut nobody can see, so there must always be another way to the same place. */
export function useHold(onHold: () => void, { ignore }: { /** Presses that start on these are theirs. */ ignore?: string } = {}) {
  const press = useRef<{ timer: ReturnType<typeof setTimeout>; x: number; y: number } | null>(null), latest = useRef(onHold);
  useEffect(() => { latest.current = onHold; });
  const letGo = () => { if (press.current) clearTimeout(press.current.timer); press.current = null; };
  useEffect(() => letGo, []);
  return {
    onPointerDown(e: PointerEvent) {
      letGo();
      if (e.button !== 0 || (ignore && e.target instanceof Element && e.target.closest(ignore))) return;
      press.current = { x: e.clientX, y: e.clientY, timer: setTimeout(() => { press.current = null; skipNextClick(); navigator.vibrate?.(10); latest.current(); }, HOLD_MS) };
    },
    onPointerMove(e: PointerEvent) { if (press.current && Math.hypot(e.clientX - press.current.x, e.clientY - press.current.y) > 10) letGo(); },
    onPointerUp: letGo, onPointerCancel: letGo, onPointerLeave: letGo,
    // A phone's own menu for a link or a picture would open on top.
    onContextMenu(e: { preventDefault(): void; target: EventTarget }) { if (!(ignore && e.target instanceof Element && e.target.closest(ignore))) e.preventDefault(); },
  };
}
