import { useEffect, useState } from "react";

const DEFAULT_DELAY_MS = 150;

/**
 * Returns true only after `active` has been true for `delayMs`.
 * When `active` becomes false, returns false immediately (no hide delay).
 */
export function useDelayedTrue(
  active: boolean,
  delayMs = DEFAULT_DELAY_MS,
): boolean {
  const [delayed, setDelayed] = useState(false);

  useEffect(() => {
    if (!active) {
      setDelayed(false);
      return;
    }

    const timer = window.setTimeout(() => setDelayed(true), delayMs);
    return () => window.clearTimeout(timer);
  }, [active, delayMs]);

  return delayed;
}
