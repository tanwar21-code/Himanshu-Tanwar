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

/**
 * Machined Aluminum Shutter Route Transition:
 * Slides crisp bead-blasted aluminum shutter blades with a safety-orange
 * registration seam across the viewport during route switches.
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
  const shutterRef = useRef<HTMLDivElement>(null);
  const phaseRef = useRef<"idle" | "entering" | "awaiting-route" | "exiting">(
    "idle"
  );
  const targetHashRef = useRef<string | null>(null);
  const safetyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeTweenRef = useRef<gsap.core.Tween | null>(null);

  const runExitShutter = useCallback(() => {
    phaseRef.current = "exiting";
    if (safetyTimerRef.current) {
      clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }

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
    } else if (lenis) {
      lenis.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo(0, 0);
    }

    if (!shutterRef.current) {
      phaseRef.current = "idle";
      setIsActive(false);
      return;
    }

    activeTweenRef.current?.kill();
    activeTweenRef.current = gsap.to(shutterRef.current, {
      yPercent: -100,
      duration: 0.34,
      ease: "power3.inOut",
      onComplete: () => {
        phaseRef.current = "idle";
        setIsActive(false);
      },
    });
  }, [lenis]);

  useEffect(() => {
    if (phaseRef.current === "awaiting-route") {
      runExitShutter();
    }
  }, [pathname, runExitShutter]);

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

      if (targetPath === pathname && targetHashRef.current) {
        const el = document.querySelector(targetHashRef.current);
        if (el) {
          if (lenis) {
            lenis.scrollTo(el as HTMLElement, { duration: 0.95 });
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
        if (!shutterRef.current) return;
        gsap.set(shutterRef.current, { yPercent: 100 });
        activeTweenRef.current?.kill();
        activeTweenRef.current = gsap.to(shutterRef.current, {
          yPercent: 0,
          duration: 0.28,
          ease: "power3.inOut",
          onComplete: () => {
            phaseRef.current = "awaiting-route";
            router.push(targetPath);

            safetyTimerRef.current = setTimeout(() => {
              if (phaseRef.current === "awaiting-route") {
                runExitShutter();
              }
            }, 1200);
          },
        });
      });
    },
    [lenis, pathname, router, runExitShutter]
  );

  return (
    <TransitionContext.Provider
      value={{ navigateWithWave, isTransitioning: isActive }}
    >
      {children}
      {isActive && (
        <div
          ref={shutterRef}
          aria-hidden="true"
          className="bench-surface-aluminum pointer-events-auto fixed inset-0 z-[9985] flex flex-col justify-between"
        >
          <div className="h-[3px] w-full bg-[var(--bench-orange)]" />
          <div className="flex items-center justify-center">
            <span className="bench-engraved font-mono text-xs font-semibold tracking-[0.22em] text-[var(--bench-ink)] uppercase">
              INDEXING STATION...
            </span>
          </div>
          <div className="h-[3px] w-full bg-[var(--bench-orange)]" />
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
 * Drop-in Next.js Link that triggers the machined shutter transition.
 */
export function TransitionLink({
  href,
  onClick,
  children,
  ...props
}: TransitionLinkProps): ReactNode {
  const { navigateWithWave } = useLiquidTransition();

  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    playClickSound();
    onClick?.(e);
    if (
      e.defaultPrevented ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey ||
      props.target === "_blank"
    ) {
      return;
    }

    e.preventDefault();
    navigateWithWave(href);
  };

  return (
    <Link href={href} onClick={handleClick} {...props}>
      {children}
    </Link>
  );
}
