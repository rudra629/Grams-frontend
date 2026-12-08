import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import {
  motion,
  useMotionValue,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";

import hazelnut from "@/assets/products/Hazelnuts F.webp";
import pumpkin from "@/assets/products/Pumpkin Seeds F.webp";
import kiwi from "@/assets/products/Dried Kiwi F.webp";
import mango from "@/assets/products/Dreid Mango F.webp";
import cranberry from "@/assets/products/Dried Cranberry F.webp";
import { getLenis } from "@/lib/smooth-scroll";

/**
 * "The Unboxing" — the pinned intro above the home page.
 *
 *   Act 1  title      the headline rises in word by word; scrolling flings the
 *                     words apart while the hero pouch grows to centre stage
 *   Act 2  orbit      the other pouches unfold from behind it into a 3D ring
 *                     that turns with the scroll — each product takes the
 *                     front with its own colours, name, story and link
 *   Act 3  dive       the front pouch flies at the camera, the ring
 *                     collapses, and the scene hands off to the home hero
 *
 * Everything is one scroll-driven timeline (framer-motion). Only transform
 * and opacity are animated — no filters, blend modes or backdrop blur — so it
 * stays smooth on laptops and phones.
 */

type Item = {
  image: string;
  slug: string;
  eyebrow: string;
  title: string;
  description: string;
  bg: string;
  soft: string;
  accent: string;
  ink: string;
};

const ITEMS: Item[] = [
  {
    image: hazelnut,
    slug: "hazelnuts-premium",
    eyebrow: "Hand-picked · Turkish groves",
    title: "Roasted Hazelnuts",
    description: "Deeply roasted, buttery and vitamin-E rich — the crunch that starts every Grams ritual.",
    bg: "#1d1430",
    soft: "#8b6fb0",
    accent: "#e9d8b4",
    ink: "#f6ecd8",
  },
  {
    image: pumpkin,
    slug: "pumpkin-seeds",
    eyebrow: "Cold-pressed superfood",
    title: "Pumpkin Seeds",
    description: "Magnesium, zinc and clean plant protein. Small green engines for a long working day.",
    bg: "#2c1d10",
    soft: "#c48a5a",
    accent: "#f0d9a8",
    ink: "#f7ead0",
  },
  {
    image: kiwi,
    slug: "dried-kiwi-slice",
    eyebrow: "Sun-dried · No preservatives",
    title: "Dried Kiwi Slices",
    description: "Tangy, sweet and perfectly chewy. A burst of vitamin C with nothing artificial added.",
    bg: "#11291f",
    soft: "#6ea86a",
    accent: "#d4e8b8",
    ink: "#eaf5d8",
  },
  {
    image: mango,
    slug: "dried-mango-slice",
    eyebrow: "Orchard-sourced · Ratnagiri",
    title: "Dried Mango Strips",
    description: "Slow sun-dried at peak ripeness. Naturally sweet, undeniably rich, nothing added.",
    bg: "#33122b",
    soft: "#b56592",
    accent: "#f2c8dc",
    ink: "#f8dfea",
  },
  {
    image: cranberry,
    slug: "dried-cranberries",
    eyebrow: "Antioxidant-rich · Small batch",
    title: "Dried Cranberries",
    description: "Tart, jewel-bright and packed with antioxidants — the finish to your daily handful.",
    bg: "#12132e",
    soft: "#6a5fa8",
    accent: "#d8cff0",
    ink: "#ece7f8",
  },
];

const N = ITEMS.length;
const STEP = 360 / N;

// Timeline (fraction of the pinned track)
const OPEN: [number, number] = [0.05, 0.17]; // ring unfolds
const SPIN: [number, number] = [0.18, 0.84]; // ring turns through every product
const EXIT: [number, number] = [0.86, 1]; // dive into the home page

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const rad = (deg: number) => (deg * Math.PI) / 180;

function useIsMobile() {
  const [m, setM] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 768px)");
    const on = () => setM(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return m;
}

export function GramsShowcase() {
  const sectionRef = useRef<HTMLElement>(null);
  const isMobile = useIsMobile();
  const radius = isMobile ? 30 : 22; // ring radius in vw

  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end end"] });
  // A little spring gives the ring weight without lagging far behind.
  const p = useSpring(scrollYProgress, { stiffness: 110, damping: 28, mass: 0.45, restDelta: 0.0005 });

  const open = useTransform(p, OPEN, [0, 1], { clamp: true });
  const spin = useTransform(p, SPIN, [0, N - 1], { clamp: true });
  const exit = useTransform(p, EXIT, [0, 1], { clamp: true });
  const intro = useTransform(p, [0, 0.14], [0.52, 1], { clamp: true });
  // the hero pouch starts low, under the headline, and rises to centre stage
  const introLift = useTransform(p, [0, 0.14], [11, 0], { clamp: true });

  const [active, setActive] = useState(0);
  useMotionValueEvent(spin, "change", (v) => {
    const i = Math.round(v);
    setActive((prev) => (prev === i ? prev : i));
  });

  // ── Mouse tilt (desktop) ──────────────────────────────────────────────
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const tiltY = useSpring(useTransform(mx, [-0.5, 0.5], [-9, 9]), { stiffness: 70, damping: 18 });
  const tiltX = useSpring(useTransform(my, [-0.5, 0.5], [7, -7]), { stiffness: 70, damping: 18 });
  useEffect(() => {
    if (isMobile) return;
    let raf = 0;
    let nx = 0;
    let ny = 0;
    const onMove = (e: MouseEvent) => {
      nx = e.clientX / window.innerWidth - 0.5;
      ny = e.clientY / window.innerHeight - 0.5;
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; mx.set(nx); my.set(ny); });
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => { window.removeEventListener("mousemove", onMove); if (raf) cancelAnimationFrame(raf); };
  }, [isMobile, mx, my]);

  // ── Jump to a product (ticks + arrow keys) ────────────────────────────
  const goTo = (i: number) => {
    const el = sectionRef.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const travel = Math.max(1, el.offsetHeight - window.innerHeight);
    const at = SPIN[0] + (SPIN[1] - SPIN[0]) * (i / (N - 1));
    const target = top + travel * at;
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(target, { duration: 1.2 });
    else window.scrollTo({ top: target, behavior: "smooth" });
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!document.documentElement.classList.contains("intro-active")) return;
      if (e.key === "ArrowRight") goTo(Math.min(N - 1, active + 1));
      if (e.key === "ArrowLeft") goTo(Math.max(0, active - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // ── Act 1 / Act 3 elements ────────────────────────────────────────────
  const titleFade = useTransform(p, [0, 0.07, 0.12], [1, 0.7, 0]);
  const hintFade = useTransform(p, [0, 0.04], [1, 0]);
  const introBg = useTransform(p, [0.06, 0.18], [1, 0]);
  const ringBg = useTransform([open, exit], ([o, e]: number[]) => o * (1 - e));
  const orbitOpacity = useTransform([open, exit], ([o, e]: number[]) => o * (1 - e) * 0.9);
  const orbitDash = useTransform(p, [0, 1], [0, -260]);
  const hudOpacity = useTransform([open, exit], ([o, e]: number[]) => clamp01(o * 1.4 - 0.4) * clamp01(1 - e * 3));
  const progressScale = useTransform(spin, [0, N - 1], [0, 1]);
  const finaleOpacity = useTransform(p, [0.94, 0.975, 1], [0, 1, 1]);
  const finaleY = useTransform(p, [0.94, 1], [40, 0]);
  const darken = useTransform(exit, [0.2, 0.75], [0, 1]);

  return (
    <section
      ref={sectionRef}
      aria-label="Grams — meet the range"
      className="relative w-full"
      style={{ height: isMobile ? "780svh" : "720vh" }}
    >
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden bg-[#06100b]">
        {/* ── Backgrounds ─────────────────────────────────────────────── */}
        <motion.div
          aria-hidden
          className="absolute inset-0"
          style={{
            opacity: introBg,
            background:
              "radial-gradient(60% 50% at 80% 90%, rgba(120,90,55,0.35), transparent 70%), radial-gradient(120% 85% at 50% 25%, #1f3d2d 0%, #0f2119 48%, #050b08 100%)",
          }}
        />
        {ITEMS.map((it, i) => (
          <BgLayer key={it.slug} item={it} i={i} spin={spin} gate={ringBg} />
        ))}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{ backgroundImage: "url(/grain.png)", backgroundSize: "128px 128px" }}
        />

        {/* Giant outlined product names sliding behind the ring */}
        {ITEMS.map((it, i) => (
          <BigWord key={it.slug} item={it} i={i} spin={spin} gate={ringBg} />
        ))}

        {/* ── Act 1: title ────────────────────────────────────────────── */}
        <motion.div
          style={{ opacity: titleFade }}
          className="pointer-events-none absolute inset-x-0 top-[12svh] z-[60] flex flex-col items-center px-5 md:top-[9vh]"
        >
          <h1 className="font-display text-center text-[clamp(2.6rem,8.4vw,8.5rem)] font-semibold leading-[0.92] tracking-[-0.03em] text-[#f6ecd8]">
            <span className="block">
              <FlyWord p={p} dx={-62} dy={-14} rot={-14} delay={0.15}>Snack</FlyWord>{" "}
              <FlyWord p={p} dx={-48} dy={10} rot={9} delay={0.25}>like</FlyWord>{" "}
              <FlyWord p={p} dx={52} dy={-18} rot={12} delay={0.35} className="italic text-[#e9d8b4]">nature</FlyWord>
            </span>
            <span className="block">
              <FlyWord p={p} dx={58} dy={16} rot={-10} delay={0.45}>intended.</FlyWord>
            </span>
          </h1>
          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.9, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto mt-4 max-w-[52ch] text-center text-sm leading-relaxed text-[#f6ecd8]/70 sm:text-base md:mt-6"
          >
            Wild-harvested nuts, organic seeds and sun-dried fruit — crafted for people who take pleasure seriously.
          </motion.p>
        </motion.div>

        <motion.div
          style={{ opacity: hintFade }}
          className="pointer-events-none absolute inset-x-0 bottom-[12svh] z-[60] flex flex-col items-center gap-3 px-6 text-center md:bottom-[10vh]"
        >
          <motion.span
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 1.3 }}
            className="flex flex-col items-center gap-2 text-[#e9d8b4]/60"
          >
            <span className="text-[0.62rem] uppercase tracking-[0.45em]">Scroll to unbox</span>
            <span className="relative block h-9 w-px overflow-hidden bg-[#e9d8b4]/20">
              <motion.span
                className="absolute inset-x-0 top-0 block h-3 bg-[#e9d8b4]"
                animate={{ y: [-12, 36] }}
                transition={{ duration: 1.8, ease: "easeInOut", repeat: Infinity }}
              />
            </span>
          </motion.span>
        </motion.div>

        {/* ── Act 2: the ring ─────────────────────────────────────────── */}
        <motion.div
          className="absolute inset-0 z-20"
          style={{ rotateX: tiltX, rotateY: tiltY, transformPerspective: 1400 }}
        >
          {/* orbit path on the "floor" of the ring */}
          <motion.svg
            aria-hidden
            viewBox="0 0 100 20"
            preserveAspectRatio="none"
            className="pointer-events-none absolute left-1/2 -translate-x-1/2"
            style={{
              opacity: orbitOpacity,
              width: `${radius * 2 + 10}vw`,
              height: isMobile ? "9svh" : "15vh",
              top: isMobile ? "calc(50% + 15svh)" : "calc(50% + 24vh)",
            }}
          >
            <ellipse cx="50" cy="10" rx="49.5" ry="9.5" fill="none" stroke="rgba(233,216,180,0.12)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
            <motion.ellipse
              cx="50"
              cy="10"
              rx="49.5"
              ry="9.5"
              fill="none"
              stroke="rgba(233,216,180,0.55)"
              strokeWidth="1.2"
              strokeDasharray="1.5 7"
              vectorEffect="non-scaling-stroke"
              style={{ strokeDashoffset: orbitDash }}
            />
          </motion.svg>

          {ITEMS.map((it, i) => (
            <RingItem
              key={it.slug}
              item={it}
              i={i}
              spin={spin}
              open={open}
              exit={exit}
              intro={intro}
              introLift={introLift}
              radius={radius}
              isMobile={isMobile}
            />
          ))}
        </motion.div>

        {/* Scrims keep the copy and HUD readable over the side pouches */}
        <motion.div
          aria-hidden
          style={{ opacity: hudOpacity }}
          className="pointer-events-none absolute inset-y-0 left-0 z-[65] hidden w-[42vw] bg-gradient-to-r from-black/60 via-black/30 to-transparent md:block"
        />
        <motion.div
          aria-hidden
          style={{ opacity: hudOpacity }}
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[65] h-[45svh] bg-gradient-to-t from-black/70 via-black/35 to-transparent md:hidden"
        />

        {/* ── Product copy ────────────────────────────────────────────── */}
        <div className="pointer-events-none absolute inset-x-0 bottom-[7svh] z-[70] px-5 md:bottom-auto md:left-[5vw] md:right-auto md:top-1/2 md:w-[min(30vw,420px)] md:-translate-y-1/2 md:px-0">
          <div className="relative h-[24svh] md:h-[46vh]">
            {ITEMS.map((it, i) => (
              <Copy key={it.slug} item={it} i={i} spin={spin} open={open} exit={exit} isMobile={isMobile} />
            ))}
          </div>
        </div>

        {/* ── HUD: counter, progress, ticks ───────────────────────────── */}
        <motion.div
          style={{ opacity: hudOpacity }}
          className="absolute right-5 top-[9svh] z-[70] flex flex-col items-end gap-3 md:right-[5vw] md:top-1/2 md:-translate-y-1/2"
        >
          <div className="flex items-baseline gap-2 font-mono text-[#f6ecd8]">
            <span className="text-4xl md:text-7xl tabular-nums leading-none">{String(active + 1).padStart(2, "0")}</span>
            <span className="text-xs md:text-sm text-[#f6ecd8]/40">/ {String(N).padStart(2, "0")}</span>
          </div>
          <div className="h-px w-24 md:w-40 bg-[#f6ecd8]/15 overflow-hidden">
            <motion.div className="h-full origin-left bg-[#e9d8b4]" style={{ scaleX: progressScale }} />
          </div>
          <div className="hidden md:flex flex-col items-end gap-1 pt-2">
            {ITEMS.map((it, i) => (
              <button
                key={it.slug}
                onClick={() => goTo(i)}
                className={`group flex items-center gap-3 py-1 text-[11px] uppercase tracking-[0.25em] transition-colors duration-300 ${
                  i === active ? "text-[#f6ecd8]" : "text-[#f6ecd8]/35 hover:text-[#f6ecd8]/70"
                }`}
              >
                <span className="transition-opacity duration-300">{it.title.split(" ").slice(-1)[0]}</span>
                <span className={`h-px transition-all duration-500 ${i === active ? "w-8 bg-[#e9d8b4]" : "w-3 bg-current"}`} />
              </button>
            ))}
          </div>
        </motion.div>

        {/* ── Act 3: dive into the home page ──────────────────────────── */}
        <motion.div aria-hidden style={{ opacity: darken }} className="pointer-events-none absolute inset-0 z-[80] bg-[#0a0a0c]" />
        <motion.div
          style={{ opacity: finaleOpacity, y: finaleY }}
          className="pointer-events-none absolute inset-0 z-[90] flex flex-col items-center justify-center px-6 text-center"
        >
          <p className="text-[11px] uppercase tracking-[0.45em] text-[#e9d8b4]/70">Five favourites. Endless rituals.</p>
          <p className="mt-4 font-display text-[clamp(2.2rem,6vw,5.5rem)] leading-[0.95] text-[#f6ecd8]">
            Now, fill your <span className="italic text-[#e9d8b4]">pantry.</span>
          </p>
        </motion.div>
      </div>
    </section>
  );
}

export default GramsShowcase;

// ─── pieces ─────────────────────────────────────────────────────────────

/** Headline word: rises out of a mask on load, flies apart on scroll. */
function FlyWord({
  children,
  p,
  dx,
  dy,
  rot,
  delay,
  className = "",
}: {
  children: string;
  p: MotionValue<number>;
  dx: number;
  dy: number;
  rot: number;
  delay: number;
  className?: string;
}) {
  const x = useTransform(p, [0, 0.13], ["0vw", `${dx}vw`]);
  const y = useTransform(p, [0, 0.13], ["0vh", `${dy}vh`]);
  const rotate = useTransform(p, [0, 0.13], [0, rot]);
  const scale = useTransform(p, [0, 0.13], [1, 1.25]);
  return (
    <motion.span className="inline-block" style={{ x, y, rotate, scale }}>
      <span className="inline-block overflow-hidden pb-[0.12em] -mb-[0.12em] px-[0.06em] -mx-[0.06em] align-bottom">
        <motion.span
          className={`inline-block ${className}`}
          initial={{ y: "110%", rotate: 6 }}
          animate={{ y: "0%", rotate: 0 }}
          transition={{ duration: 1.2, delay, ease: [0.16, 1, 0.3, 1] }}
        >
          {children}
        </motion.span>
      </span>
    </motion.span>
  );
}

function RingItem({
  item,
  i,
  spin,
  open,
  exit,
  intro,
  introLift,
  radius,
  isMobile,
}: {
  item: Item;
  i: number;
  spin: MotionValue<number>;
  open: MotionValue<number>;
  exit: MotionValue<number>;
  intro: MotionValue<number>;
  introLift: MotionValue<number>;
  radius: number;
  isMobile: boolean;
}) {
  // Angle around the ring: 0° = front and centre.
  const angle = useTransform(spin, (s) => (i - s) * STEP);
  const depth = useTransform(angle, (a) => (Math.cos(rad(a)) + 1) / 2); // 1 front … 0 back

  const x = useTransform([angle, open], ([a, o]: number[]) => `${Math.sin(rad(a)) * radius * o}vw`);
  const y = useTransform(
    [depth, open, introLift],
    ([d, o, lift]: number[]) => `${(1 - d) * -7 * o + (i === 0 ? lift : 0)}${isMobile ? "svh" : "vh"}`,
  );
  const rotateY = useTransform([angle, open], ([a, o]: number[]) => -Math.sin(rad(a)) * 38 * o);
  const zIndex = useTransform(depth, (d) => Math.round(d * 100));

  const scale = useTransform([depth, open, exit, intro], ([d, o, e, s]: number[]) => {
    const ring = 1 - (1 - (0.3 + 0.7 * Math.pow(d, 1.4))) * o; // shrinks toward the back as the ring opens
    const dive = 1 + e * (3.4 * d - 1); // front flies at camera, the rest collapse
    const grow = i === 0 ? s : 1;
    return Math.max(0, ring * dive * grow);
  });
  const opacity = useTransform([depth, open, exit], ([d, o, e]: number[]) => {
    const appear = i === 0 ? 1 : o; // only the hero pouch is there before the ring opens
    const ring = 0.12 + 0.88 * d * d;
    const frontFade = clamp01((e - 0.25) / 0.45);
    const leave = clamp01(1 - e * 1.8) * (1 - d) + (1 - frontFade) * d;
    return appear * ring * leave;
  });

  return (
    <motion.div
      className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
      style={{ x, y, scale, opacity, rotateY, zIndex, transformPerspective: 1000 }}
    >
      <div className="relative">
        <div
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-[88%] h-[14%] w-[85%] -translate-x-1/2 rounded-[50%]"
          style={{ background: "radial-gradient(closest-side, rgba(0,0,0,0.6), rgba(0,0,0,0.22) 60%, transparent 100%)" }}
        />
        <motion.img
          src={item.image}
          alt={item.title}
          draggable={false}
          decoding="async"
          loading={i < 2 ? "eager" : "lazy"}
          fetchPriority={i === 0 ? "high" : "auto"}
          className="relative block h-[38svh] w-auto max-w-none select-none md:h-[60vh]"
          animate={{ y: [0, -12, 0], rotate: [-1.5, 1.5, -1.5] }}
          transition={{ duration: 6 + i, repeat: Infinity, ease: "easeInOut", delay: -i }}
        />
      </div>
    </motion.div>
  );
}

function BgLayer({ item, i, spin, gate }: { item: Item; i: number; spin: MotionValue<number>; gate: MotionValue<number> }) {
  const opacity = useTransform([spin, gate], ([s, g]: number[]) => clamp01(1 - Math.abs(s - i)) * g);
  const visibility = useTransform(opacity, (o) => (o < 0.004 ? "hidden" : "visible"));
  return (
    <motion.div
      aria-hidden
      className="absolute inset-0"
      style={{
        opacity,
        visibility,
        background: `radial-gradient(42% 52% at 50% 52%, ${item.soft}55, transparent 70%), radial-gradient(130% 95% at 50% 30%, ${item.soft}2e 0%, ${item.bg} 55%, #050507 100%)`,
      }}
    />
  );
}

function BigWord({ item, i, spin, gate }: { item: Item; i: number; spin: MotionValue<number>; gate: MotionValue<number> }) {
  const opacity = useTransform([spin, gate], ([s, g]: number[]) => clamp01(1 - Math.abs(s - i) * 1.6) * g);
  const visibility = useTransform(opacity, (o) => (o < 0.004 ? "hidden" : "visible"));
  const x = useTransform(spin, (s) => `${(i - s) * 38}vw`);
  return (
    <motion.div
      aria-hidden
      className="pointer-events-none absolute inset-0 z-[5] flex items-center justify-center overflow-hidden"
      style={{ opacity, visibility, x }}
    >
      <span
        className="font-display whitespace-nowrap text-[30vw] font-bold uppercase leading-none tracking-tighter md:text-[19vw]"
        style={{ color: "transparent", WebkitTextStroke: `1px ${item.ink}38` }}
      >
        {item.title.split(" ").slice(-1)[0]}
      </span>
    </motion.div>
  );
}

function Copy({
  item,
  i,
  spin,
  open,
  exit,
  isMobile,
}: {
  item: Item;
  i: number;
  spin: MotionValue<number>;
  open: MotionValue<number>;
  exit: MotionValue<number>;
  isMobile: boolean;
}) {
  const opacity = useTransform([spin, open, exit], ([s, o, e]: number[]) =>
    clamp01(1 - Math.abs(s - i) * 2.4) * clamp01(o * 2 - 1) * clamp01(1 - e * 3),
  );
  const visibility = useTransform(opacity, (v) => (v < 0.01 ? "hidden" : "visible"));
  const y = useTransform(spin, (s) => (i - s) * (isMobile ? 40 : 70));
  return (
    <motion.div
      className="absolute inset-0 flex flex-col justify-end text-center md:justify-center md:text-left"
      style={{ opacity, visibility, y, color: item.ink }}
    >
      <p className="text-[10px] uppercase tracking-[0.32em] md:text-[11px]" style={{ color: item.accent }}>
        0{i + 1} — {item.eyebrow}
      </p>
      <h2 className="mt-3 font-display text-[2rem] font-semibold leading-[1] tracking-tight md:mt-5 md:text-6xl">{item.title}</h2>
      <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed opacity-80 md:mx-0 md:mt-5 md:text-base">{item.description}</p>
      <div className="pointer-events-auto mt-5 flex justify-center md:mt-8 md:justify-start">
        <Link
          to="/product/$slug"
          params={{ slug: item.slug }}
          className="group relative isolate inline-flex items-center gap-2 rounded-full border px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.2em] transition-colors duration-300 hover:text-[#14100a]"
          style={{ borderColor: `${item.accent}66`, ["--acc" as string]: item.accent }}
        >
          <span className="relative">Explore</span>
          <ArrowRight className="relative h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
          <span className="absolute inset-0 -z-10 rounded-full bg-[var(--acc)] opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
        </Link>
      </div>
    </motion.div>
  );
}
