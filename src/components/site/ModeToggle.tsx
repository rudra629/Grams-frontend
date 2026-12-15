import { useEffect, useRef, useState } from "react";
import { useRouter, useRouterState } from "@tanstack/react-router";
import { Zap, Coffee, ArrowRight } from "lucide-react";
import { useFooterDock } from "@/lib/use-footer-dock";
import { getLenis } from "@/lib/smooth-scroll";
import {
  HOME_START_ID,
  homeStartTop,
  markIntroSeen,
  scrollToHomeStart,
} from "@/components/site/IntroSequence";

const RETURN_KEY = "grams:before-crunch";
// Curtain timings (keep in sync with the .curtain-* rules in styles.css)
const CLOSE_MS = 640;
const OPEN_MS = 760;
const MIN_HOLD_MS = 520; // the "ENTERING CRUNCH" word is readable for at least this long

const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));
/** Resolve once the address bar shows `path` (or after `timeout` ms). */
const waitForPath = (path: string, timeout: number) =>
  new Promise<void>((resolve) => {
    const target = path.split("?")[0];
    const started = performance.now();
    const check = () => {
      if (window.location.pathname === target || performance.now() - started > timeout) resolve();
      else requestAnimationFrame(check);
    };
    check();
  });
const nextPaint = () =>
  new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));

/**
 * Coming back to "/" from Crunch: park the page on the home hero *while the
 * curtain is still closed*, so it opens straight onto the hero instead of
 * flashing the intro and then jumping. Re-applies the jump every frame until
 * the position has held for a few frames (layout, fonts and the intro's
 * header offset settle in that time), capped so the curtain always reopens.
 */
async function settleOnHomeHero(timeout = 1500) {
  const started = performance.now();
  let steady = 0;
  let lastTarget = -1;
  while (performance.now() - started < timeout) {
    if (document.getElementById(HOME_START_ID)) {
      scrollToHomeStart(true);
      await new Promise<void>((r) => requestAnimationFrame(() => r()));
      const target = homeStartTop();
      const onIt = target > 0 && Math.abs(window.scrollY - target) < 2;
      steady = onIt && target === lastTarget ? steady + 1 : 0;
      lastTarget = target;
      if (steady >= 4) return;
    } else {
      await new Promise<void>((r) => requestAnimationFrame(() => r()));
    }
  }
}

type Stage = { to: "crunch" | "cozy"; phase: "in" | "out" } | null;

export function ModeToggle() {
  const router = useRouter();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isCrunch = pathname.startsWith("/crunch");
  const [stage, setStage] = useState<Stage>(null);
  const busy = useRef(false);
  const [chatOpen, setChatOpen] = useState(false);
  const docked = useFooterDock();

  useEffect(() => {
    const onChat = (e: Event) => setChatOpen(Boolean((e as CustomEvent).detail?.open));
    window.addEventListener("grams:chat-toggle", onChat as EventListener);
    return () => window.removeEventListener("grams:chat-toggle", onChat as EventListener);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("crunch-mode", isCrunch);
    return () => document.documentElement.classList.remove("crunch-mode");
  }, [isCrunch]);

  /**
   * close curtain → (fully covered) navigate + wait for the new page to paint
   * → open curtain. The page swap always happens behind a closed curtain, so
   * there is never a half-rendered frame, whatever page you start from.
   */
  const handleClick = async () => {
    if (busy.current) return;
    busy.current = true;
    const goingCrunch = !isCrunch;

    let dest = "/crunch";
    if (goingCrunch) {
      try {
        sessionStorage.setItem(RETURN_KEY, window.location.pathname + window.location.search);
      } catch {
        /* ignore */
      }
    } else {
      try {
        dest = sessionStorage.getItem(RETURN_KEY) || "/";
      } catch {
        dest = "/";
      }
      if (dest.startsWith("/crunch")) dest = "/";
    }

    try {
      setStage({ to: goingCrunch ? "crunch" : "cozy", phase: "in" });
      await wait(CLOSE_MS);
      const coveredAt = performance.now();

      // Don't rely on navigate()'s promise alone — it can stay pending after
      // the page has already switched. Continue as soon as the new route is
      // in the address bar, with a hard cap so the curtain always reopens.
      const toHome = dest.split("?")[0] === "/";
      // Returning home skips the intro: mark it seen before home mounts, so
      // every landing handler aims for the hero rather than the top.
      if (toHome) markIntroSeen();
      const nav = router.navigate({ href: dest }).catch(() => undefined);
      await Promise.race([nav, waitForPath(dest, 2500)]);
      if (toHome) {
        await settleOnHomeHero();
      } else {
        const lenis = getLenis();
        if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
        else window.scrollTo(0, 0);
      }
      await nextPaint();
      const held = performance.now() - coveredAt;
      if (held < MIN_HOLD_MS) await wait(MIN_HOLD_MS - held);

      setStage((s) => (s ? { ...s, phase: "out" } : s));
      await wait(OPEN_MS);
    } finally {
      setStage(null);
      busy.current = false;
    }
  };

  const targetLabel = stage?.to === "cozy" ? "COZY" : "CRUNCH";
  const targetSub = stage?.to === "cozy" ? "Welcome home" : "Turn it up";

  const surfaceClass = isCrunch
    ? "bg-white/15 hover:bg-white/25 text-cream"
    : "bg-gray-900/70 hover:bg-gray-900/85 text-white/95";

  return (
    <>
      <div
        className={`group fixed z-[60] right-[clamp(14px,3vw,28px)] bottom-[clamp(14px,3vw,28px)] inline-flex rounded-full transition-all duration-300 ease-out group-hover:scale-[1.02] ${chatOpen ? "opacity-0 translate-y-6 pointer-events-none" : "opacity-100 translate-y-0"}`}
      >
        {/* Glow layer — the colours slowly orbit and the glow breathes */}
        <div
          aria-hidden
          className="mt-spin mt-glow absolute -inset-1 rounded-full opacity-40 group-hover:opacity-75 transition-opacity duration-500 blur-md pointer-events-none"
        />
        {/* Crisp ring (border only via mask) — same colours, orbiting */}
        <div
          aria-hidden
          className="mt-spin absolute inset-0 rounded-full pointer-events-none"
          style={{
            padding: "2px",
            mask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
            WebkitMask:
              "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
            maskComposite: "exclude",
            WebkitMaskComposite: "xor",
          }}
        />

        {/* Inner glass button */}
        <button
          onClick={handleClick}
          aria-label={isCrunch ? "Enter Cozy Mode" : "Enter Crunch Mode"}
          className={[
            "relative overflow-hidden rounded-full backdrop-blur-md",
            "inline-flex items-center justify-center",
            docked
              ? "p-3 sm:p-3.5 group-hover:px-5 group-hover:py-3 sm:group-hover:px-6 sm:group-hover:py-3.5 focus-visible:px-5 sm:focus-visible:px-6"
              : "px-5 py-3 sm:px-6 sm:py-3.5",
            "text-[11px] sm:text-xs font-semibold uppercase tracking-widest",
            "shadow-[0_8px_30px_-8px_rgba(0,0,0,0.25)]",
            "transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
            "hover:scale-[1.02] active:scale-95",
            "focus-visible:outline-none",
            surfaceClass,
          ].join(" ")}
        >
          {/* light sheen that sweeps across now and then (and on hover) */}
          <span aria-hidden className="mt-sheen pointer-events-none absolute inset-0 overflow-hidden rounded-full">
            <span className="mt-sheen-bar" />
          </span>
          {isCrunch ? (
            <Coffee className="mt-icon relative w-3.5 h-3.5 sm:w-4 sm:h-4 transition-transform duration-500 group-hover:rotate-[-12deg]" />
          ) : (
            <Zap className="mt-icon mt-zap relative w-3.5 h-3.5 sm:w-4 sm:h-4 transition-transform duration-500 group-hover:rotate-12" />
          )}
          <span className={`dock-label relative ${docked ? "is-docked" : ""}`}>
            <span>
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap pl-2">
                {isCrunch ? "Enter Cozy Mode" : "Enter Crunch Mode"}
                <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 opacity-0 -translate-x-1 transition-all duration-300 group-hover:opacity-100 group-hover:translate-x-0" />
              </span>
            </span>
          </span>
        </button>
      </div>

      {stage && (
        <div
          className={`curtain-stage ${stage.to === "cozy" ? "to-cozy" : "to-crunch"}`}
          data-phase={stage.phase}
          aria-hidden
        >
          <div className="curtain curtain-top">
            <div className="curtain-grain" />
          </div>
          <div className="curtain curtain-bottom">
            <div className="curtain-grain" />
          </div>
          <div className="curtain-center">
            <div className="curtain-eyebrow">
              <span>✦</span>
              <span>Entering</span>
              <span>✦</span>
            </div>
            <div className="curtain-word" data-text={targetLabel}>
              {targetLabel.split("").map((c, i) => (
                <span key={i} className="curtain-letter">
                  <span style={{ animationDelay: `${0.22 + i * 0.045}s` }}>{c}</span>
                </span>
              ))}
            </div>
            <div className="curtain-sub">{targetSub}</div>
          </div>
        </div>
      )}
    </>
  );
}
