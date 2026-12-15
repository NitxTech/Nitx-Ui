import { useEffect, useState } from "react";

const toWholeSeconds = (seconds: number) =>
  Number.isFinite(seconds) ? Math.max(0, Math.ceil(seconds)) : 0;

/** Whole seconds left of `seconds`, restarting whenever `seconds` changes. */
export function useRetryCountdown(seconds: number): number {
  const total = toWholeSeconds(seconds);
  const [secondsLeft, setSecondsLeft] = useState(total);

  useEffect(() => {
    setSecondsLeft(total);
    if (total === 0) return;

    // Measured against the clock: browsers slow timers down in background tabs.
    const endsAt = Date.now() + total * 1000;
    const timer = setInterval(() => {
      const left = toWholeSeconds((endsAt - Date.now()) / 1000);
      setSecondsLeft(left);
      if (left === 0) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [total]);

  return secondsLeft;
}
