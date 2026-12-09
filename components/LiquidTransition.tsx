"use client";

import gsap from "gsap";
import { useLenis } from "lenis/react";
import Link, { type LinkProps } from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  type AnchorHTMLAttributes,
  createContext,
  type MouseEvent,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { playClickSound } from "@/lib/sound";

type TransitionContextValue = {
  navigateWithWave: (href: string) => void;
  isTransitioning: boolean;
};

const TransitionContext = createContext<TransitionContextValue | null>(null);

export function useLiquidTransition(): TransitionContextValue {
  const ctx = useContext(TransitionContext);
  if (!ctx) {
    throw new Error(
      "useLiquidTransition must be used within a LiquidTransitionProvider"
    );
  }
  return ctx;
}

const SVG_WIDTH = 1440;
const SVG_HEIGHT = 900;

function buildEnterPaths(progress: number): { fill: string; edge: string } {
  const yBase = 940 - progress * 980;
  const curve = Math.sin(progress * Math.PI) * -190;
  const edge = `M 0 ${yBase} Q ${SVG_WIDTH / 2} ${yBase + curve} ${SVG_WIDTH} ${yBase}`;
  const fill = `${edge} L ${SVG_WIDTH} ${SVG_HEIGHT + 40} L 0 ${SVG_HEIGHT + 40} Z`;
  return { fill, edge };
}

function buildExitPaths(progress: number): { fill: string; edge: string } {
  const yBottom = 940 - progress * 980;
  const curve = Math.sin(progress * Math.PI) * -190;
  const edge = `M 0 ${yBottom} Q ${SVG_WIDTH / 2} ${yBottom + curve} ${SVG_WIDTH} ${yBottom}`;
  const fill = `M 0 -40 L 0 ${yBottom} Q ${SVG_WIDTH / 2} ${yBottom + curve} ${SVG_WIDTH} ${yBottom} L ${SVG_WIDTH} -40 Z`;
  return { fill, edge };
}

/**
 * Global Liquid Wave Route Transition provider rendering a curved #0B0C10
 * SVG curtain with a luminous #38BDF8 electric cyan edge highlight when
 * navigating into or out of case study pages.
 */
export function LiquidTransitionProvider({
  children,
}: {
  children: ReactNode;
}): ReactNode {
  const router = useRouter();
  const pathname = usePathname();
  const lenis = useLenis();

  const [isActive, setIsActive] = useState(false);
  const fillPathRef = useRef<SVGPathElement>(null);
  const edgePathRef = useRef<SVGPathElement>(null);
  const phaseRef = useRef<"idle" | "entering" | "awaiting-route" | "exiting">(
    "idle"
  );
  const targetHashRef = useRef<string | null>(null);
  const safetyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeTweenRef = useRef<gsap.core.Tween | null>(null);

  const runExitWave = useCallback(() => {
    phaseRef.current = "exiting";
    if (safetyTimerRef.current) {
      clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }

    // Handle hash scroll cleanly once the destination route renders under the curtain
    const hash = targetHashRef.current;
    targetHashRef.current = null;
    if (hash) {
      requestAnimationFrame(() => {
        const el = document.querySelector(hash);
        if (el) {
          if (lenis) {
            lenis.scrollTo(el as HTMLElement, { immediate: true });
          } else {
            el.scrollIntoView({ behavior: "auto" });
          }
        }
      });
    } else {
      if (lenis) {
        lenis.scrollTo(0, { immediate: true });
      } else {
        window.scrollTo(0, 0);
      }
    }

    const proxy = { progress: 0 };
    const initial = buildExitPaths(0);
    fillPathRef.current?.setAttribute("d", initial.fill);
    edgePathRef.current?.setAttribute("d", initial.edge);

    activeTweenRef.current?.kill();
    activeTweenRef.current = gsap.to(proxy, {
      progress: 1,
      duration: 0.62,
      ease: "power4.inOut",
      onUpdate: () => {
        const { fill, edge } = buildExitPaths(proxy.progress);
        fillPathRef.current?.setAttribute("d", fill);
        edgePathRef.current?.setAttribute("d", edge);
      },
      onComplete: () => {
        phaseRef.current = "idle";
        setIsActive(false);
      },
    });
  }, [lenis]);

  // Trigger exit wave once the App Router finishes switching pathname
  useEffect(() => {
    if (phaseRef.current === "awaiting-route") {
      runExitWave();
    }
  }, [pathname, runExitWave]);

  useEffect(() => {
    return () => {
      activeTweenRef.current?.kill();
      if (safetyTimerRef.current) clearTimeout(safetyTimerRef.current);
    };
  }, []);

  const navigateWithWave = useCallback(
    (href: string) => {
      if (phaseRef.current !== "idle") return;

      const [rawPath, hashPart] = href.split("#");
      const targetPath = rawPath || "/";
      targetHashRef.current = hashPart ? `#${hashPart}` : null;

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        router.push(href);
        return;
      }

      // If navigating to a hash on the exact same pathname, scroll smoothly instead
      if (targetPath === pathname && targetHashRef.current) {
        const el = document.querySelector(targetHashRef.current);
        if (el) {
          if (lenis) {
            lenis.scrollTo(el as HTMLElement, { duration: 1.0 });
          } else {
            el.scrollIntoView({ behavior: "smooth" });
          }
        }
        targetHashRef.current = null;
        return;
      }

      phaseRef.current = "entering";
      setIsActive(true);

      requestAnimationFrame(() => {
        const proxy = { progress: 0 };
        const initial = buildEnterPaths(0);
        fillPathRef.current?.setAttribute("d", initial.fill);
        edgePathRef.current?.setAttribute("d", initial.edge);

        activeTweenRef.current?.kill();
        activeTweenRef.current = gsap.to(proxy, {
          progress: 1,
          duration: 0.52,
          ease: "power4.inOut",
          onUpdate: () => {
            const { fill, edge } = buildEnterPaths(proxy.progress);
            fillPathRef.current?.setAttribute("d", fill);
            edgePathRef.current?.setAttribute("d", edge);
          },
          onComplete: () => {
            phaseRef.current = "awaiting-route";
            router.push(targetPath);

            // Safety fallback so curtain never locks if navigation is cancelled
            safetyTimerRef.current = setTimeout(() => {
              if (phaseRef.current === "awaiting-route") {
                runExitWave();
              }
            }, 1400);
          },
        });
      });
    },
    [lenis, pathname, router, runExitWave]
  );

  return (
    <TransitionContext.Provider
      value={{ navigateWithWave, isTransitioning: isActive }}
    >
      {children}
      {isActive && (
        <div
          aria-hidden="true"
          className="pointer-events-auto fixed inset-0 z-[9985] overflow-hidden"
        >
          <svg
            viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
            preserveAspectRatio="none"
            className="h-full w-full"
          >
            <path ref={fillPathRef} fill="var(--bg-obsidian)" />
            <path
              ref={edgePathRef}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="3"
              style={{
                filter: "drop-shadow(0 0 12px rgba(var(--accent-rgb), 0.65))",
              }}
            />
          </svg>
        </div>
      )}
    </TransitionContext.Provider>
  );
}

type TransitionLinkProps = Omit<
  AnchorHTMLAttributes<HTMLAnchorElement>,
  keyof LinkProps
> &
  LinkProps & {
    children: ReactNode;
    href: string;
  };

/**
 * Drop-in Next.js Link that triggers the Liquid Wave curtain transition.
 */
export function TransitionLink({
  href,
  onClick,
  children,
  ...props
}: TransitionLinkProps): ReactNode {
  const { navigateWithWave } = useLiquidTransition();

  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (
      e.defaultPrevented ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey ||
      e.button !== 0
    ) {
      return;
    }
    e.preventDefault();
    playClickSound();
    navigateWithWave(href);
  };

  return (
    <Link href={href} onClick={handleClick} {...props}>
      {children}
    </Link>
  );
}
