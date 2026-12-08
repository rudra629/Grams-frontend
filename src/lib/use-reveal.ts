import { useEffect } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

/**
 * Scroll choreography for every page.
 *
 * Instead of fading whole sections in, each piece of a section gets its own
 * entrance, and pieces that come into view together cascade in reading order:
 *
 *   eyebrow   small gold uppercase label — wipes in left→right while its
 *             letter-spacing settles
 *   heading   h1/h2 split into words; each word rises out of a mask
 *   text      paragraphs, lists, forms — soft rise out of a light blur
 *   cta       pill buttons/links — pop up with a little overshoot
 *   media     editorial photos — the frame opens from a rounded window
 *             while the photo settles from a zoom, then drifts with scroll
 *   grid      cards — rise and tip forward in 3D, row by row
 *   line      hairline dividers draw out from the centre
 *   number    stat figures count up
 *
 * Mark anything with `data-no-reveal` to leave it (and its children) alone.
 */

const SKIP = "[data-no-reveal]";
const ATOMS =
  "h1, h2, h3, p, ul, ol, form, blockquote, img, a.rounded-full, button.rounded-full, .grid, .h-px";
const EASE = "expo.out";
const STEP = 0.075; // delay between pieces that enter on the same frame
const MAX_DELAY = 0.6;
// Cards/buttons carry CSS `transition`s for hover; those would re-ease every
// GSAP frame, so they're switched off during an entrance and handed back after.
const CLEAR = "transform,opacity,visibility,transition,filter,clipPath,letterSpacing";

let hardLoad = true;

type Kind = "eyebrow" | "heading" | "text" | "cta" | "media" | "grid" | "line";
type Enqueue = (play: (delay: number) => void) => void;

export function useReveal(pathname: string) {
  useEffect(() => {
    if (typeof window === "undefined") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const firstLoad = hardLoad;
    hardLoad = false;
    if (reduced) return;

    let ctx: gsap.Context | null = null;
    const restores: Array<() => void> = [];
    const disposers: Array<() => void> = [];

    // Pieces whose triggers fire in the same frame are released together with
    // a small stagger, in DOM (reading) order.
    let queue: Array<(delay: number) => void> = [];
    let flushId = 0;
    const enqueue: Enqueue = (play) => {
      queue.push(play);
      if (flushId) return;
      flushId = requestAnimationFrame(() => {
        const batch = queue;
        queue = [];
        flushId = 0;
        batch.forEach((fn, i) => fn(Math.min(i * STEP, MAX_DELAY)));
      });
    };

    // Let route content + store hydration settle before measuring.
    const startId = window.setTimeout(() => {
      const root = document.querySelector("main");
      if (!root) return;

      const fold = window.innerHeight * 0.94;
      // On the very first page load the server-rendered content is already
      // painted; re-hiding what's on screen would flash. Client navigations
      // render before the first paint, so there everything animates.
      const shouldAnimate = (el: Element) => !(firstLoad && el.getBoundingClientRect().top < fold);

      const atoms: Array<{ el: HTMLElement; kind: Kind }> = [];
      const claimed = new Set<Element>();
      const insideClaimed = (el: Element) => {
        for (let p = el.parentElement; p && p !== root; p = p.parentElement) {
          if (claimed.has(p)) return true;
        }
        return false;
      };

      root.querySelectorAll<HTMLElement>(ATOMS).forEach((el) => {
        if (el.closest(SKIP) || insideClaimed(el)) return;
        const kind = classify(el);
        if (!kind) return;
        // a photo's frame keeps its own children (captions) animating
        if (kind !== "media") claimed.add(el);
        atoms.push({ el, kind });
      });

      ctx = gsap.context(() => {
        atoms.forEach(({ el, kind }) => {
          if (kind === "grid") return gridEntrance(el, shouldAnimate);
          if (kind === "media") return mediaEntrance(el, shouldAnimate(el), enqueue);
          if (shouldAnimate(el)) singleEntrance(el, kind, enqueue, restores);
        });
        countUps(root, shouldAnimate, restores);
        marqueeVelocity(root);
      });

      // Lazy images change the page height after setup; keep trigger
      // positions honest.
      let refreshId = 0;
      const onLoad = () => {
        window.clearTimeout(refreshId);
        refreshId = window.setTimeout(() => ScrollTrigger.refresh(), 120);
      };
      root.addEventListener("load", onLoad, true);
      disposers.push(() => {
        root.removeEventListener("load", onLoad, true);
        window.clearTimeout(refreshId);
      });

      ScrollTrigger.refresh();
    }, 60);

    return () => {
      window.clearTimeout(startId);
      if (flushId) cancelAnimationFrame(flushId);
      queue = [];
      disposers.forEach((d) => d());
      restores.splice(0).reverse().forEach((r) => r());
      ctx?.revert();
    };
  }, [pathname]);
}

// ─── classification ─────────────────────────────────────────────────────

function classify(el: HTMLElement): Kind | null {
  const tag = el.tagName;
  const cls = typeof el.className === "string" ? el.className : "";

  if (el.classList.contains("grid")) {
    const kids = el.children.length;
    // the shop grid runs its own CSS stagger on filter changes
    if (kids < 2 || kids > 30 || el.classList.contains("grid-stagger")) return null;
    return "grid";
  }
  if (el.classList.contains("h-px")) {
    return el.getBoundingClientRect().width > 40 ? "line" : null;
  }
  if (tag === "IMG") {
    if (!el.classList.contains("object-cover")) return null;
    const r = el.getBoundingClientRect();
    return r.width > 220 && r.height > 160 ? "media" : null;
  }
  if (tag === "H1" || tag === "H2") return "heading";
  if (tag === "P" && cls.includes("uppercase") && cls.includes("tracking-[") && (el.textContent ?? "").length < 60) {
    return "eyebrow";
  }
  if (tag === "A" || tag === "BUTTON") return "cta";
  return "text";
}

// ─── single pieces ──────────────────────────────────────────────────────

function singleEntrance(el: HTMLElement, kind: Kind, enqueue: Enqueue, restores: Array<() => void>) {
  gsap.set(el, fromState(el, kind));

  ScrollTrigger.create({
    trigger: el,
    start: "top 90%",
    once: true,
    onEnter: () =>
      enqueue((delay) => {
        if (kind === "heading" && canSplit(el)) return headingWords(el, delay, restores);
        gsap.to(el, { ...toState(el, kind), delay, clearProps: CLEAR });
      }),
  });
}

function fromState(el: HTMLElement, kind: Kind): gsap.TweenVars {
  switch (kind) {
    case "eyebrow": {
      const cs = getComputedStyle(el);
      const ls = parseFloat(cs.letterSpacing) || 0;
      const fs = parseFloat(cs.fontSize) || 12;
      el.dataset.rvLs = String(ls);
      return {
        clipPath: "inset(0% 100% 0% 0%)",
        letterSpacing: `${ls + fs * 0.45}px`,
        autoAlpha: 0,
        transition: "none",
      };
    }
    case "heading":
      return { autoAlpha: 0 };
    case "cta":
      return { autoAlpha: 0, y: 22, scale: 0.88, transition: "none" };
    case "line":
      return { scaleX: 0, transformOrigin: "50% 50%" };
    default:
      return { autoAlpha: 0, y: 30, filter: "blur(8px)", transition: "none" };
  }
}

function toState(el: HTMLElement, kind: Kind): gsap.TweenVars {
  switch (kind) {
    case "eyebrow":
      return {
        clipPath: "inset(0% 0% 0% 0%)",
        letterSpacing: `${el.dataset.rvLs ?? 0}px`,
        autoAlpha: 1,
        duration: 1.2,
        ease: "power3.out",
      };
    case "heading":
      // headings that can't be split (gradient text, per-letter effects)
      return { autoAlpha: 1, duration: 1, ease: EASE };
    case "cta":
      return { autoAlpha: 1, y: 0, scale: 1, duration: 0.9, ease: "back.out(1.8)" };
    case "line":
      return { scaleX: 1, duration: 1.6, ease: "expo.inOut" };
    default:
      return { autoAlpha: 1, y: 0, filter: "blur(0px)", duration: 1.1, ease: EASE };
  }
}

// ─── headings: words rise out of a mask ─────────────────────────────────

function canSplit(el: HTMLElement) {
  return !el.querySelector(".animate-letter-wave, [class*='bg-clip-text'], svg, img");
}

/**
 * The heading is split into word spans only for the length of its animation,
 * then React's original text nodes are put back — React never has to
 * reconcile against spans it didn't create.
 */
function headingWords(el: HTMLElement, delay: number, restores: Array<() => void>) {
  const restore = splitWords(el);
  const words = Array.from(el.querySelectorAll<HTMLElement>(".rv-wi"));
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    restore();
  };
  restores.push(finish);

  gsap.set(el, { autoAlpha: 1 });
  gsap.fromTo(
    words,
    { yPercent: 118, rotate: 7, transformOrigin: "0% 100%" },
    {
      yPercent: 0,
      rotate: 0,
      duration: 1.15,
      ease: EASE,
      delay,
      stagger: { each: 0.05, ease: "power1.in" },
      onComplete: finish,
    },
  );
}

function splitWords(el: HTMLElement): () => void {
  const undo: Array<() => void> = [];

  const walk = (node: Node) => {
    Array.from(node.childNodes).forEach((child) => {
      if (child.nodeType === Node.ELEMENT_NODE) {
        if ((child as Element).tagName !== "BR") walk(child);
        return;
      }
      if (child.nodeType !== Node.TEXT_NODE) return;
      const text = child.nodeValue ?? "";
      if (!text.trim()) return;

      const inserted: Node[] = [];
      const frag = document.createDocumentFragment();
      text.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) {
          const space = document.createTextNode(part);
          frag.appendChild(space);
          inserted.push(space);
          return;
        }
        const mask = document.createElement("span");
        mask.className = "rv-w";
        const word = document.createElement("span");
        word.className = "rv-wi";
        word.textContent = part;
        mask.appendChild(word);
        frag.appendChild(mask);
        inserted.push(mask);
      });

      const parent = child.parentNode;
      if (!parent) return;
      parent.insertBefore(frag, child);
      parent.removeChild(child);
      undo.push(() => {
        const anchor = inserted.find((n) => n.parentNode);
        if (anchor?.parentNode) anchor.parentNode.insertBefore(child, anchor);
        inserted.forEach((n) => n.parentNode?.removeChild(n));
      });
    });
  };

  walk(el);
  return () => undo.reverse().forEach((u) => u());
}

// ─── media: window opens, photo settles, then drifts ────────────────────

function mediaEntrance(img: HTMLElement, animateIn: boolean, enqueue: Enqueue) {
  const frame = img.parentElement;
  if (!frame) return;
  // Never clip a frame that also holds headings or is a whole section.
  const clipFrame = frame.tagName !== "SECTION" && frame.tagName !== "MAIN" && !frame.querySelector("h1, h2, h3");

  const small = window.innerWidth < 768;
  const rest = small ? 1.06 : 1.1;
  gsap.set(img, { transition: "none", scale: rest });

  // Continuous parallax drift while the photo crosses the viewport.
  gsap.fromTo(
    img,
    { yPercent: small ? -3 : -5 },
    {
      yPercent: small ? 3 : 5,
      ease: "none",
      scrollTrigger: { trigger: frame, start: "top bottom", end: "bottom top", scrub: true },
    },
  );

  if (!animateIn) return;

  if (clipFrame) gsap.set(frame, { clipPath: "inset(16% 12% 16% 12% round 36px)" });
  gsap.set(img, { scale: rest + 0.28 });

  ScrollTrigger.create({
    trigger: frame,
    start: "top 88%",
    once: true,
    onEnter: () =>
      enqueue((delay) => {
        if (clipFrame) {
          gsap.to(frame, {
            clipPath: "inset(0% 0% 0% 0% round 0px)",
            duration: 1.5,
            ease: "expo.inOut",
            delay,
            clearProps: "clipPath",
          });
        }
        gsap.to(img, { scale: rest, duration: 1.8, ease: EASE, delay });
      }),
  });
}

// ─── grids: cards rise and tip forward, row by row ──────────────────────

function gridEntrance(grid: HTMLElement, shouldAnimate: (el: Element) => boolean) {
  const items = (Array.from(grid.children) as HTMLElement[]).filter(shouldAnimate);
  if (!items.length) return;

  gsap.set(items, {
    autoAlpha: 0,
    y: 70,
    rotateX: -16,
    scale: 0.96,
    transformPerspective: 1100,
    transformOrigin: "50% 0%",
    transition: "none",
  });

  ScrollTrigger.batch(items, {
    start: "top 92%",
    once: true,
    onEnter: (batch) =>
      gsap.to(batch, {
        autoAlpha: 1,
        y: 0,
        rotateX: 0,
        scale: 1,
        duration: 1.25,
        ease: EASE,
        stagger: 0.1,
        overwrite: true,
        clearProps: CLEAR,
      }),
  });
}

// ─── stat figures count up ──────────────────────────────────────────────

const FIGURE = /^(\d[\d,]*(?:\.\d+)?)([+%KkMm×x]*\+?)$/;

function countUps(root: HTMLElement, shouldAnimate: (el: Element) => boolean, restores: Array<() => void>) {
  root.querySelectorAll<HTMLElement>(".font-display").forEach((el) => {
    if (el.closest(SKIP)) return;
    const node = el.childNodes.length === 1 ? el.firstChild : null;
    if (!node || node.nodeType !== Node.TEXT_NODE) return;
    const original = node.nodeValue ?? "";
    const m = original.trim().match(FIGURE);
    if (!m || !shouldAnimate(el)) return;

    const target = parseFloat(m[1].replace(/,/g, ""));
    if (!isFinite(target) || target < 2) return;
    const decimals = (m[1].split(".")[1] ?? "").length;
    const fmt = (v: number) =>
      v.toLocaleString("en-IN", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + m[2];

    const counter = { v: 0 };
    node.nodeValue = fmt(0);
    // leaving the page mid-count puts the real text back
    restores.push(() => { node.nodeValue = original; });
    ScrollTrigger.create({
      trigger: el,
      start: "top 90%",
      once: true,
      onEnter: () =>
        gsap.to(counter, {
          v: target,
          duration: 1.8,
          ease: "power3.out",
          onUpdate: () => { node.nodeValue = fmt(counter.v); },
          onComplete: () => { node.nodeValue = original; },
        }),
    });
  });
}

// ─── marquee leans into the scroll ──────────────────────────────────────

function marqueeVelocity(root: HTMLElement) {
  const tracks = Array.from(root.querySelectorAll<HTMLElement>(".marquee-track"));
  if (!tracks.length) return;
  const setters = tracks.map((t) => gsap.quickTo(t, "skewX", { duration: 0.5, ease: "power3.out" }));
  ScrollTrigger.create({
    start: 0,
    end: "max",
    onUpdate: (self) => {
      const skew = gsap.utils.clamp(-10, 10, self.getVelocity() / -220);
      setters.forEach((set) => set(skew));
    },
  });
}
