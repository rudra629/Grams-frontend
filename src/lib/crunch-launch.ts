import { useEffect, useState } from "react";

/**
 * Crunch Mode launch moment (IST). Shared by the coming-soon page and its
 * header so both count down to the same instant. Change it here.
 */
export const CRUNCH_LAUNCH = new Date("2027-01-26T10:00:00+05:30");

export function useCountdown(target: Date = CRUNCH_LAUNCH) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const diff = Math.max(0, target.getTime() - now);
  return {
    d: Math.floor(diff / 86400000),
    h: Math.floor((diff / 3600000) % 24),
    m: Math.floor((diff / 60000) % 60),
    s: Math.floor((diff / 1000) % 60),
    done: diff === 0,
  };
}
