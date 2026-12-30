import { useEffect, useState } from "react";

/** Keeps the phone's screen on while this is showing. Says whether it worked: older phones can't, and low battery can refuse. */
export function useScreenOn(): boolean | null {
  const [on, setOn] = useState<boolean | null>(null);
  useEffect(() => {
    let lock: WakeLockSentinel | undefined, gone = false;
    async function hold() {
      if (document.visibilityState !== "visible" || (lock && !lock.released)) return;
      try {
        const got = await navigator.wakeLock.request("screen");
        if (gone) { void got.release(); return; }
        lock = got;
        got.addEventListener("release", () => { if (!gone) setOn(false); });
        setOn(true);
      } catch { if (!gone) setOn(false); }
    }
    void hold();
    // The phone lets go when they look at another app, so it is asked for again when they're back. A tap is a second chance.
    document.addEventListener("visibilitychange", hold);
    document.addEventListener("click", hold);
    return () => { gone = true; document.removeEventListener("visibilitychange", hold); document.removeEventListener("click", hold); void lock?.release().catch(() => {}); };
  }, []);
  return on;
}
