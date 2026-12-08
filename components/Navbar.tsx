"use client";

import { useLenis } from "lenis/react";
import { Volume2, VolumeX } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";
import { CipherText } from "@/components/CipherText";
import { useLiquidTransition } from "@/components/LiquidTransition";
import { Magnetic } from "@/components/Magnetic";
import { useSystem } from "@/context/SystemContext";
import { playClickSound, playHoverSound, setSoundEnabled } from "@/lib/sound";

const NAV_ITEMS = [
  { label: "Work", href: "/#work" },
  { label: "About", href: "/#about" },
  { label: "Contact", href: "/#contact" },
] as const;

/**
 * Adaptive fixed navigation bar:
 * - Over Hero on "/" (scrollY < 80vh): ultra-transparent top-right clear glass pill with #0B0C10 text,
 *   and no duplicate left brand mark.
 * - Past Hero (scrollY >= 80vh) or on sub-routes (/work/[slug]): floating dark-glass bar (--surface-glass)
 *   with an "HT" brand mark on the left and #F4F6FA links.
 */
export function Navbar(): ReactNode {
  const pathname = usePathname();
  const { navigateWithWave } = useLiquidTransition();
  const {
    openCommandPalette,
    recruiterMode,
    setRecruiterMode,
    toggleRecruiterMode,
  } = useSystem();
  const [isScrolled, setIsScrolled] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [hoveredItem, setHoveredItem] = useState<string | null>(null);
  const lenis = useLenis();

  const isObsidianMode = recruiterMode || pathname !== "/" || isScrolled;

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
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (href === "/") {
      e.preventDefault();
      if (recruiterMode) {
        setRecruiterMode(false);
      }
      if (pathname === "/") {
        if (lenis && !prefersReducedMotion) {
          lenis.scrollTo(0, { duration: 1.1 });
        } else {
          window.scrollTo({
            top: 0,
            behavior: prefersReducedMotion ? "auto" : "smooth",
          });
        }
      } else {
        navigateWithWave("/");
      }
      return;
    }

    if (href.startsWith("/#")) {
      const hash = href.slice(1);
      if (pathname === "/") {
        e.preventDefault();
        if (recruiterMode) {
          setRecruiterMode(false);
          window.setTimeout(() => {
            document.querySelector(hash)?.scrollIntoView({
              behavior: prefersReducedMotion ? "auto" : "smooth",
            });
          }, 80);
          return;
        }
        const target = document.querySelector(hash);
        if (target) {
          if (lenis && !prefersReducedMotion) {
            lenis.scrollTo(target as HTMLElement, { duration: 1.1 });
          } else {
            target.scrollIntoView({
              behavior: prefersReducedMotion ? "auto" : "smooth",
            });
          }
        }
      } else {
        e.preventDefault();
        navigateWithWave(href);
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
        isObsidianMode ? "top-[2.2vh]" : "top-[2.5vh] sm:top-[6vh]"
      }`}
    >
      <div className="relative flex w-full items-center justify-between">
        {/* Dark-Glass Morphing Backdrop (visible past 80vh or on Obsidian subpages) */}
        <div
          aria-hidden="true"
          className={`mobile-light-blur pointer-events-none absolute inset-0 rounded-full transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isObsidianMode ? "scale-100 opacity-100" : "scale-[0.98] opacity-0"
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
          className={`relative z-10 pl-4 transition-all duration-500 ease-out sm:pl-6 ${
            isObsidianMode
              ? "pointer-events-auto translate-x-0 opacity-100"
              : "pointer-events-none -translate-x-2 opacity-0"
          }`}
        >
          <Magnetic strength={0.25}>
            <Link
              href="/"
              onClick={(e) => handleNavClick(e, "/")}
              onMouseEnter={() => {
                setHoveredItem("HT");
                playHoverSound();
              }}
              onMouseLeave={() => setHoveredItem(null)}
              tabIndex={isObsidianMode ? 0 : -1}
              aria-hidden={!isObsidianMode}
              className="inline-flex items-center gap-2 py-2 font-display text-base font-semibold tracking-tight text-[#F4F6FA] transition-colors hover:text-[#38BDF8]"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#38BDF8] shadow-[0_0_8px_var(--accent-cyan-glow)]" />
              <CipherText
                text="HT"
                active={hoveredItem === "HT"}
                className="font-display"
              />
            </Link>
          </Magnetic>
        </div>

        {/* Navigation Pill (clear sky glass over Hero -> seamlessly merges into dark bar) */}
        <nav
          aria-label="Primary navigation"
          className={`mobile-light-blur pointer-events-auto relative z-10 flex items-center gap-2.5 rounded-full px-3 py-1.5 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:gap-5 sm:px-6 sm:py-2.5 ${
            isObsidianMode ? "border-transparent bg-transparent shadow-none" : ""
          }`}
          style={
            isObsidianMode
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
          <button
            type="button"
            onClick={() => {
              playClickSound();
              if (pathname !== "/") {
                setRecruiterMode(!recruiterMode);
                navigateWithWave("/");
              } else {
                toggleRecruiterMode();
              }
            }}
            onMouseEnter={() => playHoverSound()}
            data-cursor="TOGGLE"
            aria-pressed={recruiterMode}
            className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-1 font-mono text-[10px] tracking-[0.14em] whitespace-nowrap uppercase transition-all duration-300 sm:text-[11px] ${
              recruiterMode
                ? "border-[#38BDF8] bg-[#38BDF8] font-bold text-[#0B0C10] shadow-[0_0_18px_rgba(56,189,248,0.35)]"
                : `border-[#38BDF8]/65 bg-[#38BDF8]/12 font-medium shadow-[0_0_14px_rgba(56,189,248,0.24)] hover:border-[#38BDF8] hover:bg-[#38BDF8]/20 ${
                    isObsidianMode ? "text-[#F4F6FA]" : "text-[#0B0C10]"
                  }`
            }`}
          >
            {!recruiterMode && (
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#38BDF8] opacity-75" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#38BDF8]" />
              </span>
            )}
            <span>{recruiterMode ? "[ STUDIO VIEW ]" : "[ RECRUITER ]"}</span>
          </button>

          <span
            aria-hidden="true"
            className={`h-3.5 w-px transition-colors duration-300 ${
              recruiterMode ? "hidden sm:inline-block" : "inline-block"
            } ${
              isObsidianMode ? "bg-[var(--border-chrome)]" : "bg-[#0B0C10]/20"
            }`}
          />

          <ul
            className={`items-center gap-3 sm:gap-6 ${
              recruiterMode ? "hidden sm:flex" : "flex"
            }`}
          >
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
                      isObsidianMode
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
            className={`hidden h-3.5 w-px transition-colors duration-300 sm:inline-block ${
              isObsidianMode ? "bg-[var(--border-chrome)]" : "bg-[#0B0C10]/20"
            }`}
          />

          <Magnetic strength={0.25}>
            <button
              type="button"
              onClick={() => {
                playClickSound();
                openCommandPalette();
              }}
              onMouseEnter={() => playHoverSound()}
              data-cursor="OPEN"
              aria-label="Open command palette (Cmd+K or Ctrl+K)"
              className={`hidden items-center rounded-full border px-2.5 py-1 font-mono text-[11px] tracking-wider whitespace-nowrap transition-all duration-300 sm:inline-flex ${
                isObsidianMode
                  ? "border-[rgba(244,246,250,0.14)] bg-transparent text-[#8E95A5] hover:border-[#38BDF8]/50 hover:text-[#F4F6FA]"
                  : "border-[#0B0C10]/20 bg-white/10 text-[#0B0C10] hover:border-[#0B0C10]/45"
              }`}
            >
              <span>⌘K</span>
            </button>
          </Magnetic>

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
                isObsidianMode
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
