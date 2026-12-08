import { useEffect } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const BLOCKS = "section, article, [data-reveal]";
const SKIP = "[data-no-reveal]";
// Cards carry CSS `transition` for their hover lift; it is switched off while
// GSAP drives them (otherwise CSS re-eases every GSAP frame and the reveal
// lags), then everything is handed back to the stylesheet.
const CLEAR = "transform,opacity,visibility,transition";

/**
 * Scroll reveal for every page.
 *
 *  - Section-level blocks inside <main> glide up and fade in.
 *  - Cards inside grids cascade in with a short stagger, row by row, as each
 *    row reaches the viewport (ScrollTrigger.batch).
 *
 * Kept cheap on purpose: only opacity + translateY (no scale, which forces
 * text to re-rasterise), transforms are cleared when an animation finishes so
 * no element is left as a permanent GPU layer, and anything already on screen
 * at mount is left alone (no flash-then-hide).
 */
export function useReveal(pathname: string) {
  useEffect(() => {
    if (typeof window === "undefined") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    let ctx: gsap.Context | null = null;
    const rafId = requestAnimationFrame(() => {
      const root = document.querySelector("main");
      if (!root) return;

      const fold = window.innerHeight * 0.92;
      const belowFold = (el: Element) => el.getBoundingClientRect().top > fold;
      const skipped = (el: Element) => el.closest(SKIP) !== null;

      const all = Array.from(root.querySelectorAll<HTMLElement>(BLOCKS)).filter(
        (el) => !skipped(el),
      );
      // Only the outermost block animates — nested sections would double up.
      const blocks = all.filter(
        (el) => !all.some((other) => other !== el && other.contains(el)) && belowFold(el),
      );

      const items = Array.from(root.querySelectorAll<HTMLElement>(".grid")).flatMap((grid) => {
        if (skipped(grid)) return [];
        const kids = Array.from(grid.children) as HTMLElement[];
        if (kids.length < 2 || kids.length > 24) return [];
        return kids.filter(belowFold);
      });

      ctx = gsap.context(() => {
        blocks.forEach((el) => {
          gsap.fromTo(
            el,
            { autoAlpha: 0, y: 48, transition: "none" },
            {
              autoAlpha: 1,
              y: 0,
              duration: 1.1,
              ease: "expo.out",
              clearProps: CLEAR,
              scrollTrigger: { trigger: el, start: "top 90%", once: true },
            },
          );
        });

        if (items.length) {
          gsap.set(items, { autoAlpha: 0, y: 36, transition: "none" });
          ScrollTrigger.batch(items, {
            start: "top 92%",
            once: true,
            onEnter: (batch) =>
              gsap.to(batch, {
                autoAlpha: 1,
                y: 0,
                duration: 0.9,
                ease: "expo.out",
                stagger: 0.08,
                overwrite: true,
                clearProps: CLEAR,
              }),
          });
        }
      });

      ScrollTrigger.refresh();
    });

    return () => {
      cancelAnimationFrame(rafId);
      ctx?.revert();
    };
  }, [pathname]);
}
