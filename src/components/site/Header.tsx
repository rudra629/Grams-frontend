import { Link, useRouterState } from "@tanstack/react-router";
import { Search, ShoppingBag, User, Menu, X, ArrowLeft } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useCart } from "@/lib/cart-store";
import { useAuth } from "@/lib/auth-store";

import { cn } from "@/lib/utils";
import { useIntroActive } from "@/lib/intro-visibility";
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


/** Right-hand side of the header on the Crunch "coming soon" page: a plain
 *  way back to the shop and a jump to the sign-up form. */
function CrunchHeaderBar() {
  const goNotify = () => {
    const el = document.getElementById("notify");
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - 140;
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(top, { duration: 1.2 });
    else window.scrollTo({ top, behavior: "smooth" });
  };
  return (
    <nav aria-label="Crunch" className="flex items-center gap-2 sm:gap-6">
      <Link
        to="/shop"
        className="group inline-flex items-center gap-1.5 text-sm text-[#fdf6e6]/70 transition-colors duration-300 hover:text-[#fdf6e6]"
      >
        <ArrowLeft className="h-4 w-4 transition-transform duration-300 group-hover:-translate-x-0.5" />
        <span className="hidden sm:inline">Back to the shop</span>
        <span className="sm:hidden">Shop</span>
      </Link>
      <button
        type="button"
        onClick={goNotify}
        className="rounded-full border border-[#fdf6e6]/25 px-4 py-2 text-sm text-[#fdf6e6] transition-colors duration-300 hover:border-[#ffb26b] hover:text-[#ffb26b]"
      >
        Get notified
      </button>
    </nav>
  );
}
