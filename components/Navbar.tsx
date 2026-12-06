"use client";

import { useLenis } from "lenis/react";
import { Volume2, VolumeX } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { CipherText } from "@/components/CipherText";
import { Magnetic } from "@/components/Magnetic";
import { playClickSound, playHoverSound, setSoundEnabled } from "@/lib/sound";

const NAV_ITEMS = [
  { label: "Work", href: "#work" },
  { label: "About", href: "#about" },
  { label: "Contact", href: "#contact" },
] as const;

/**
 * Adaptive fixed navigation bar:
 * - Over Hero (scrollY < 80vh): ultra-transparent top-right clear glass pill with #0B0C10 text,
 *   and no duplicate left brand mark.
 * - Past Hero (scrollY >= 80vh): morphs into a floating dark-glass bar (--surface-glass)
 *   with an "HT" brand mark on the left and #F4F6FA links.
 */
export function Navbar(): ReactNode {
  const [isScrolled, setIsScrolled] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [hoveredItem, setHoveredItem] = useState<string | null>(null);
  const lenis = useLenis();

  useEffect(() => {
    const updateScrollState = () => {
      const threshold = window.innerHeight * 0.8;
      setIsScrolled(window.scrollY >= threshold);
    };

    updateScrollState();
    window.addEventListener("scroll", updateScrollState, { passive: true });
    window.addEventListener("resize", updateScrollState, { passive: true });

    return () => {
      window.removeEventListener("scroll", updateScrollState);
      window.removeEventListener("resize", updateScrollState);
    };
  }, []);

  const handleNavClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string
  ) => {
    playClickSound();
    if (!href.startsWith("#")) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (href === "#top") {
      e.preventDefault();
      if (lenis && !prefersReducedMotion) {
        lenis.scrollTo(0, { duration: 1.1 });
      } else {
        window.scrollTo({
          top: 0,
          behavior: prefersReducedMotion ? "auto" : "smooth",
        });
      }
      return;
    }

    const target = document.querySelector(href);
    if (target) {
      e.preventDefault();
      if (lenis && !prefersReducedMotion) {
        lenis.scrollTo(target as HTMLElement, { duration: 1.1 });
      } else {
        target.scrollIntoView({
          behavior: prefersReducedMotion ? "auto" : "smooth",
        });
      }
    }
  };

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    setSoundEnabled(next);
    if (next) {
      playClickSound();
    }
  };

  return (
    <header
      className={`pointer-events-none fixed inset-x-4 z-[9000] transition-[top] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:inset-x-[4vw] ${
        isScrolled ? "top-[2.2vh]" : "top-[2.5vh] sm:top-[6vh]"
      }`}
    >
      <div className="relative flex w-full items-center justify-between">
        {/* Dark-Glass Morphing Backdrop (visible only when scrolled past 80vh) */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 rounded-full transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isScrolled ? "scale-100 opacity-100" : "scale-[0.98] opacity-0"
          }`}
          style={{
            backgroundColor: "var(--surface-glass)",
            backdropFilter: "blur(16px) saturate(160%)",
            WebkitBackdropFilter: "blur(16px) saturate(160%)",
            border: "1px solid var(--border-chrome)",
            boxShadow:
              "inset 0 1px 0 rgba(244, 246, 250, 0.08), 0 16px 40px rgba(0, 0, 0, 0.45)",
          }}
        />

        {/* Minimalist "HT" Brand Mark (hidden over Hero, fades in past 80vh) */}
        <div
          className={`relative z-10 pl-4 sm:pl-6 transition-all duration-500 ease-out ${
            isScrolled
              ? "pointer-events-auto translate-x-0 opacity-100"
              : "pointer-events-none -translate-x-2 opacity-0"
          }`}
        >
          <Magnetic strength={0.25}>
            <a
              href="#top"
              onClick={(e) => handleNavClick(e, "#top")}
              onMouseEnter={() => {
                setHoveredItem("HT");
                playHoverSound();
              }}
              onMouseLeave={() => setHoveredItem(null)}
              tabIndex={isScrolled ? 0 : -1}
              aria-hidden={!isScrolled}
              className="inline-flex items-center gap-2 py-2 font-display text-base font-semibold tracking-tight text-[#F4F6FA] transition-colors hover:text-[#38BDF8]"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#38BDF8] shadow-[0_0_8px_var(--accent-cyan-glow)]" />
              <CipherText text="HT" active={hoveredItem === "HT"} className="font-display" />
            </a>
          </Magnetic>
        </div>

        {/* Navigation Pill (clear sky glass over Hero -> seamlessly merges into dark bar) */}
        <nav
          aria-label="Primary navigation"
          className={`pointer-events-auto relative z-10 flex items-center gap-3 rounded-full px-3.5 py-2 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:gap-6 sm:px-6 sm:py-2.5 ${
            isScrolled ? "border-transparent bg-transparent shadow-none" : ""
          }`}
          style={
            isScrolled
              ? undefined
              : {
                  backgroundColor: "rgba(255, 255, 255, 0.14)",
                  backdropFilter: "blur(20px) saturate(160%)",
                  WebkitBackdropFilter: "blur(20px) saturate(160%)",
                  border: "1px solid rgba(255, 255, 255, 0.35)",
                  boxShadow:
                    "inset 0 1px 0 rgba(255, 255, 255, 0.45), 0 8px 32px rgba(11, 12, 16, 0.08)",
                }
          }
        >
          <ul className="flex items-center gap-3 sm:gap-6">
            {NAV_ITEMS.map((item) => (
              <li key={item.label}>
                <Magnetic strength={0.28}>
                  <a
                    href={item.href}
                    onClick={(e) => handleNavClick(e, item.href)}
                    onMouseEnter={() => {
                      setHoveredItem(item.label);
                      playHoverSound();
                    }}
                    onMouseLeave={() => setHoveredItem(null)}
                    className={`inline-block py-1 font-mono text-[11px] font-medium tracking-[0.16em] uppercase transition-colors duration-300 sm:text-xs ${
                      isScrolled
                        ? "text-[#F4F6FA] hover:text-[#38BDF8]"
                        : "text-[#0B0C10] hover:text-[#0369A1]"
                    }`}
                  >
                    <CipherText
                      text={item.label}
                      active={hoveredItem === item.label}
                    />
                  </a>
                </Magnetic>
              </li>
            ))}
          </ul>

          <span
            aria-hidden="true"
            className={`h-3.5 w-px transition-colors duration-300 ${
              isScrolled ? "bg-[var(--border-chrome)]" : "bg-[#0B0C10]/20"
            }`}
          />

          <Magnetic strength={0.3}>
            <button
              type="button"
              onClick={toggleSound}
              onMouseEnter={() => playHoverSound()}
              aria-label={
                soundOn ? "Mute interface sounds" : "Enable interface sounds"
              }
              aria-pressed={soundOn}
              className={`inline-flex h-7 w-7 items-center justify-center rounded-full transition-colors duration-300 ${
                isScrolled
                  ? "text-[#F4F6FA] hover:bg-white/10 hover:text-[#38BDF8]"
                  : "text-[#0B0C10] hover:bg-white/25"
              }`}
            >
              {soundOn ? (
                <Volume2 className="h-3.5 w-3.5 text-[#38BDF8]" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
            </button>
          </Magnetic>
        </nav>
      </div>
    </header>
  );
}
