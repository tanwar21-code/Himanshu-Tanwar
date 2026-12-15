"use client";

import { useLenis } from "lenis/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useState } from "react";
import { BenchLed, ScrewDetail } from "@/components/bench/BenchPrimitives";
import { CipherText } from "@/components/CipherText";
import { useLiquidTransition } from "@/components/LiquidTransition";
import { useSystem } from "@/context/SystemContext";
import { playClickSound } from "@/lib/sound";

const NAV_ITEMS = [
  { label: "Work", href: "/#work" },
  { label: "Explore", href: "/explore" },
  { label: "About", href: "/#about" },
  { label: "Contact", href: "/#contact" },
] as const;

/**
 * Bench Instrument Strip Navbar:
 * Bead-blasted aluminum & ceramic strip with corner screws, power LED,
 * engraved station/route links, Recruiter Datasheet toggle, and ⌘K terminal button.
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
  const [hoveredItem, setHoveredItem] = useState<string | null>(null);
  const lenis = useLenis();

  const routeBadge =
    pathname === "/explore"
      ? "PROBE REPORT"
      : pathname.startsWith("/work/")
        ? pathname.replace("/work/", "").toUpperCase()
        : recruiterMode
          ? "DATASHEET"
          : "BENCH ONLINE";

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
          lenis.scrollTo(0, { duration: 0.95 });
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

    if (href === "/explore") {
      e.preventDefault();
      navigateWithWave("/explore");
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
            lenis.scrollTo(target as HTMLElement, { duration: 0.95 });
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

  return (
    <header className="pointer-events-none fixed inset-x-4 top-[1.8vh] z-[9000] sm:inset-x-[4vw]">
      <div className="bench-surface-aluminum relative flex w-full items-center justify-between rounded-xl px-4 py-2 backdrop-blur-md sm:px-6">
        <ScrewDetail className="hidden sm:inline-flex absolute top-1.5 left-1.5" />
        <ScrewDetail className="hidden sm:inline-flex absolute top-1.5 right-1.5" />

        {/* Left Engraved Instrument Identity */}
        <div className="pointer-events-auto flex items-center gap-3 pl-0 sm:pl-2">
          <Link
            href="/"
            onClick={(e) => handleNavClick(e, "/")}
            onMouseEnter={() => setHoveredItem("HT")}
            onMouseLeave={() => setHoveredItem(null)}
            className="inline-flex items-center gap-2.5 py-1 font-display text-sm font-semibold tracking-tight text-[var(--bench-ink)] transition-colors hover:text-[var(--bench-orange)] sm:text-base"
          >
            <BenchLed tone="orange" />
            <CipherText
              text="HT // SILICON BENCH"
              active={hoveredItem === "HT"}
              className="bench-engraved text-xs font-semibold tracking-[0.14em] uppercase"
            />
          </Link>

          <span className="hidden rounded border border-[var(--border-chrome)] bg-[var(--bench-ceramic)]/70 px-2 py-0.5 font-mono text-[10px] tracking-[0.14em] text-[var(--bench-ink-muted)] uppercase lg:inline-block">
            {routeBadge}
          </span>
        </div>

        {/* Right Instrument Controls */}
        <nav
          aria-label="Primary navigation"
          className="pointer-events-auto flex items-center gap-2 pr-0 sm:gap-4 sm:pr-2"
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
            aria-pressed={recruiterMode}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-[10px] tracking-[0.14em] whitespace-nowrap uppercase transition-colors duration-150 sm:text-[11px] ${
              recruiterMode
                ? "border-[var(--bench-orange)] bg-[var(--bench-orange)] font-semibold text-[var(--bench-ceramic)]"
                : "border-[var(--border-chrome-strong)] bg-[var(--bench-ceramic)]/80 font-medium text-[var(--bench-ink)] hover:border-[var(--bench-orange)] hover:text-[var(--bench-orange)]"
            }`}
          >
            <span>{recruiterMode ? "[ BENCH VIEW ]" : "[ RECRUITER ]"}</span>
          </button>

          <span
            aria-hidden="true"
            className={`h-3.5 w-px bg-[var(--border-chrome-strong)] ${
              recruiterMode ? "hidden sm:inline-block" : "inline-block"
            }`}
          />

          <ul
            className={`items-center gap-3 sm:gap-5 ${
              recruiterMode ? "hidden sm:flex" : "flex"
            }`}
          >
            {NAV_ITEMS.filter(
              (item) =>
                pathname !== "/" || recruiterMode || item.href === "/explore"
            ).map((item) => {
              const isCurrent =
                item.href === "/explore" && pathname === "/explore";
              return (
                <li key={item.label}>
                  <a
                    href={item.href}
                    onClick={(e) => handleNavClick(e, item.href)}
                    onMouseEnter={() => setHoveredItem(item.label)}
                    onMouseLeave={() => setHoveredItem(null)}
                    className={`inline-block py-1 font-mono text-[11px] font-medium tracking-[0.14em] uppercase transition-colors duration-150 sm:text-xs ${
                      isCurrent
                        ? "text-[var(--bench-orange)]"
                        : "text-[var(--bench-ink)] hover:text-[var(--bench-orange)]"
                    }`}
                  >
                    <CipherText
                      text={item.label}
                      active={hoveredItem === item.label}
                    />
                  </a>
                </li>
              );
            })}
          </ul>

          {pathname === "/" && !recruiterMode && (
            <span
              title="Keyboard shortcuts: A-E stations, Left/Right arrows step, Esc exits inspection"
              className="hidden items-center rounded border border-[var(--border-chrome)] bg-[var(--bench-ceramic)]/70 px-2 py-0.5 font-mono text-[10px] tracking-[0.12em] text-[var(--bench-ink-muted)] whitespace-nowrap uppercase md:inline-flex"
            >
              A–E · ←/→
            </span>
          )}

          <span
            aria-hidden="true"
            className="hidden h-3.5 w-px bg-[var(--border-chrome-strong)] sm:inline-block"
          />

          <button
            type="button"
            onClick={() => {
              playClickSound();
              openCommandPalette();
            }}
            aria-label="Open hardware terminal (Cmd+K or Ctrl+K)"
            className="hidden items-center gap-1.5 rounded-lg border border-[var(--border-chrome-strong)] bg-[var(--bench-carbon)] px-2.5 py-1 font-mono text-[11px] tracking-wider text-[#FBFAF7] whitespace-nowrap transition-colors duration-150 hover:border-[var(--bench-orange)] hover:text-[var(--bench-orange)] sm:inline-flex"
          >
            <span>⌘K</span>
          </button>
        </nav>
      </div>
    </header>
  );
}
