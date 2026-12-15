import { Link, useRouterState } from "@tanstack/react-router";
import { Search, ShoppingBag, User, Menu, X, Bell } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useCart } from "@/lib/cart-store";
import { useAuth } from "@/lib/auth-store";

import { cn } from "@/lib/utils";
import { useIntroActive } from "@/lib/intro-visibility";
import { useCountdown } from "@/lib/crunch-launch";
import { getLenis } from "@/lib/smooth-scroll";

import gramsLogo from "@/assets/Grams-logo.webp";

const nav = [
  { to: "/", label: "Home" },
  { to: "/shop", label: "Shop" },
  { to: "/gifting", label: "Gifting" },
  { to: "/story", label: "Our Story" },
  { to: "/contact", label: "Contact" },
];

export function AnnouncementBar() {
  return (
    <div className="bg-forest-deep text-cream text-[11px] md:text-xs tracking-[0.2em] uppercase">
      <div className="container-x flex items-center justify-center gap-8 py-2 overflow-hidden">
        <span className="hidden md:inline opacity-70 font-mono">FLAT 20% OFF · CODE CRUNCH20</span>
        <span className="text-gold">✦ Freshly packed this week ✦</span>
        <span className="hidden md:inline opacity-70">Cash on delivery available</span>
      </div>
    </div>
  );
}

export function Header() {
  const [open, setOpen] = useState(false);
  const introActive = useIntroActive();
  const { count } = useCart();
  const { user } = useAuth();


  const pathname = useRouterState({ select: (s) => s.location.pathname });
  // The Crunch "coming soon" page keeps only the logo — no shop navigation.
  const isCrunch = pathname.startsWith("/crunch");
  const cartRef = useRef<HTMLAnchorElement>(null);

  // Compact header once the page has scrolled a little.
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    let raf = 0;
    const check = () => { raf = 0; setCompact(window.scrollY > 24); };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(check); };
    check();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { window.removeEventListener("scroll", onScroll); if (raf) cancelAnimationFrame(raf); };
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    const bump = () => {
      const el = cartRef.current;
      if (!el) return;
      el.classList.remove("cart-bump");
      void el.offsetWidth;
      el.classList.add("cart-bump");
    };
    window.addEventListener("grams:cart-bump", bump);
    return () => window.removeEventListener("grams:cart-bump", bump);
  }, []);

  return (
    <>
      {!isCrunch && (
        <div className={cn("site-chrome transition-all duration-500 ease-out", introActive && "is-hidden")}>
          <AnnouncementBar />
        </div>
      )}
      <header
        className={cn(
          "site-chrome sticky top-0 z-40 border-b transition-[background-color,border-color,box-shadow,transform,opacity] duration-500 ease-out",
          compact
            ? "bg-[#0e0e10]/85 backdrop-blur-xl border-white/10 shadow-[0_12px_40px_-20px_rgba(0,0,0,0.9)]"
            : "bg-[#0e0e10]/60 backdrop-blur-md border-transparent",
          introActive && "is-hidden",
        )}
      >

        {/* Fixed height on purpose: the compact state is visual only (logo scale,
            glass, shadow), so scrolling never shifts the page layout. */}
        <div className="container-x flex items-center justify-between h-20 md:h-28">
          <Link to="/" className="flex items-center group" aria-label="Grams home">
            <img
              src={gramsLogo}
              alt="Grams"
              className={cn(
                "h-16 md:h-24 w-auto object-contain origin-left transition-transform duration-500 ease-[cubic-bezier(.22,1,.36,1)]",
                compact ? "scale-[0.9]" : "scale-100 group-hover:scale-[1.03]",
              )}
            />
          </Link>

          {isCrunch && <CrunchHeaderBar />}

          {!isCrunch && (<>
          <nav className="hidden md:flex items-center gap-9 text-sm font-medium">
            {nav.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                className={cn(
                  "group/nav relative py-1 tx hover:text-forest-deep",
                  pathname === n.to ? "text-forest-deep" : "text-ink/70",
                )}
              >
                {n.label}
                <span
                  className={cn(
                    "absolute -bottom-0.5 left-0 right-0 h-[2px] rounded-full bg-gold transition-transform duration-300 ease-out",
                    pathname === n.to
                      ? "scale-x-100 origin-left"
                      : "scale-x-0 origin-right group-hover/nav:scale-x-100 group-hover/nav:origin-left",
                  )}
                />
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-1 md:gap-2">
            <Link to="/shop" className="p-2 rounded-full hover:bg-white/10 hover:text-gold transition" aria-label="Search">
              <Search className="w-5 h-5" />
            </Link>
            <Link to={user ? "/profile" : "/auth"} className="p-2 rounded-full hover:bg-white/10 hover:text-gold transition hidden sm:grid" aria-label={user ? "Profile" : "Sign in"}>
              <User className="w-5 h-5" />
            </Link>

            <Link ref={cartRef} to="/cart" data-cart-icon className="relative p-2 rounded-full hover:bg-white/10 hover:text-gold transition" aria-label="Cart">
              <ShoppingBag className="w-5 h-5" />
              {count > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-terracotta text-cream text-[10px] font-semibold grid place-items-center font-mono">
                  {count}
                </span>
              )}
            </Link>
            <button className="md:hidden p-2 relative w-9 h-9 grid place-items-center" onClick={() => setOpen(!open)} aria-label="Menu" aria-expanded={open}>
              <Menu className={`w-5 h-5 absolute transition-all duration-300 ${open ? "opacity-0 rotate-90 scale-75" : "opacity-100 rotate-0 scale-100"}`} />
              <X className={`w-5 h-5 absolute transition-all duration-300 ${open ? "opacity-100 rotate-0 scale-100" : "opacity-0 -rotate-90 scale-75"}`} />
            </button>
          </div>
          </>)}
        </div>

        <div
          className={`md:hidden overflow-hidden grid transition-[grid-template-rows,opacity] duration-300 ease-out ${open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
        >
          <div className="min-h-0 overflow-hidden border-t border-border/60 bg-cream">
            <div className="container-x py-4 flex flex-col gap-1">
              {nav.map((n, idx) => (
                <Link
                  key={n.to}
                  to={n.to}
                  onClick={() => setOpen(false)}
                  style={{ transitionDelay: open ? `${80 + idx * 40}ms` : "0ms" }}
                  className={`py-3 border-b border-border/40 text-base font-medium transition-all duration-300 ${open ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-1"}`}
                >
                  {n.label}
                </Link>
              ))}
              <Link to={user ? "/profile" : "/auth"} onClick={() => setOpen(false)} className={`py-3 text-base font-medium transition-all duration-300 ${open ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-1"}`} style={{ transitionDelay: open ? `${80 + nav.length * 40}ms` : "0ms" }}>
                {user ? "My Account" : "Sign in"}
              </Link>

            </div>
          </div>
        </div>

      </header>
    </>
  );
}


/** Right-hand side of the header on the Crunch "coming soon" page: a live
 *  status pill, a compact launch countdown and a jump to the sign-up form. */
function CrunchHeaderBar() {
  const { d, h, m, s, done } = useCountdown();
  const pad = (n: number) => String(n).padStart(2, "0");
  const goNotify = () => {
    const el = document.getElementById("notify");
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - 140;
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(top, { duration: 1.2 });
    else window.scrollTo({ top, behavior: "smooth" });
  };
  return (
    <>
      <div className="hidden lg:flex items-center gap-2.5 rounded-full border border-[#ffb26b]/25 bg-[#ffb26b]/[0.06] px-4 py-2 text-[11px] uppercase tracking-[0.35em] text-[#fdf6e6]/80">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#ff7a3d] opacity-70" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-[#ff7a3d]" />
        </span>
        Crunch Series 001 · Coming soon
      </div>

      <div className="flex items-center gap-3 md:gap-5">
        <div className="hidden sm:flex items-baseline gap-1.5 font-mono text-[#fdf6e6] tabular-nums" aria-label="Time until launch">
          {done ? (
            <span className="text-xs uppercase tracking-[0.3em] text-[#ffb26b]">Live now</span>
          ) : (
            <>
              <span className="text-[10px] uppercase tracking-[0.3em] text-[#fdf6e6]/45 mr-1.5">Drops in</span>
              <span className="text-sm md:text-base">{d}<span className="text-[#ffb26b]">d</span></span>
              <span className="text-sm md:text-base">{pad(h)}<span className="text-[#ffb26b]">h</span></span>
              <span className="text-sm md:text-base">{pad(m)}<span className="text-[#ffb26b]">m</span></span>
              <span className="hidden md:inline text-base text-[#fdf6e6]/60">{pad(s)}<span className="text-[#ffb26b]">s</span></span>
            </>
          )}
        </div>
        <button
          type="button"
          onClick={goNotify}
          style={{ color: "#1a0f08" }} /* crunch theme recolours header buttons */
          className="group inline-flex items-center gap-2 rounded-full bg-[#ffb26b] px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.15em] text-[#1a0f08] transition-colors duration-300 hover:bg-[#ffd166]"
        >
          <Bell className="h-3.5 w-3.5 transition-transform duration-300 group-hover:rotate-[-14deg]" />
          Notify me
        </button>
      </div>
    </>
  );
}
