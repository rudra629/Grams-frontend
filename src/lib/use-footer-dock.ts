import { useEffect, useState } from "react";
import { useRouterState } from "@tanstack/react-router";

/**
 * True while the page footer is on screen. The floating buttons use it to
 * fold down to just their icon so they don't sit on top of the footer.
 * One rAF-throttled rect read per scroll frame; re-checks on route change
 * because each page renders its own <footer>.
 */
export function useFooterDock(threshold = 0.88) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [docked, setDocked] = useState(false);

  useEffect(() => {
    let raf = 0;
    const check = () => {
      raf = 0;
      const footer = document.querySelector("footer");
      if (!footer) return setDocked(false);
      const top = footer.getBoundingClientRect().top;
      setDocked(top < window.innerHeight * threshold);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };
    check();
    // the new route's footer may mount a frame later
    const late = window.setTimeout(check, 400);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.clearTimeout(late);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [pathname, threshold]);

  return docked;
}
