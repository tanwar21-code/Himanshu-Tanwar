"use client";

import { type ReactNode, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useSystem } from "@/context/SystemContext";

const DESKTOP_POINTER_QUERY = "(hover: hover) and (pointer: fine)";
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

type CursorBadge = "VIEW" | "OPEN" | "COPY" | "X-RAY" | "PLAY" | "PAUSE" | "TOGGLE";
const ALLOWED_BADGES = new Set<string>([
  "VIEW",
  "OPEN",
  "COPY",
  "X-RAY",
  "PLAY",
  "PAUSE",
  "TOGGLE",
]);

function subscribeMedia(query: string) {
  return (callback: () => void): (() => void) => {
    const mq = window.matchMedia(query);
    mq.addEventListener("change", callback);
    return () => mq.removeEventListener("change", callback);
  };
}

function getDesktopSnapshot(): boolean {
  return window.matchMedia(DESKTOP_POINTER_QUERY).matches;
}

function getReducedMotionSnapshot(): boolean {
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

function getServerFalseSnapshot(): boolean {
  return false;
}

/**
 * Adaptive "Mercury" custom cursor (desktop fine-pointer devices only):
 * - Crisp #38BDF8 center dot with subtle dark outline for bright/dark contrast
 * - Smoothly lagging translucent ring with dual-contrast border
 * - Morphs into a sleek labeled pill for data-cursor="VIEW" | "OPEN" | "COPY" | "X-RAY"
 */
export function MercuryCursor(): ReactNode {
  const { recruiterMode } = useSystem();
  const isDesktopPointer = useSyncExternalStore(
    subscribeMedia(DESKTOP_POINTER_QUERY),
    getDesktopSnapshot,
    getServerFalseSnapshot
  );

  const prefersReducedMotion = useSyncExternalStore(
    subscribeMedia(REDUCED_MOTION_QUERY),
    getReducedMotionSnapshot,
    getServerFalseSnapshot
  );

  const cursorActive = isDesktopPointer && !prefersReducedMotion && !recruiterMode;

  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);

  const posRef = useRef({
    targetX: -100,
    targetY: -100,
    dotX: -100,
    dotY: -100,
    ringX: -100,
    ringY: -100,
  });

  const [isVisible, setIsVisible] = useState(false);
  const [isPressed, setIsPressed] = useState(false);
  const [isInteractive, setIsInteractive] = useState(false);
  const [badge, setBadge] = useState<CursorBadge | null>(null);

  // Hide native cursor only when MercuryCursor is active on desktop Studio views
  useEffect(() => {
    if (!cursorActive) return;
    document.documentElement.classList.add("mercury-cursor-active");
    return () => {
      document.documentElement.classList.remove("mercury-cursor-active");
    };
  }, [cursorActive]);

  useEffect(() => {
    if (!cursorActive) return;

    let rafId = 0;

    const inspectTarget = (target: EventTarget | null) => {
      if (!(target instanceof Element)) {
        setBadge(null);
        setIsInteractive(false);
        return;
      }

      const cursorEl = target.closest("[data-cursor]");
      const rawLabel = cursorEl?.getAttribute("data-cursor");
      if (rawLabel && ALLOWED_BADGES.has(rawLabel)) {
        setBadge(rawLabel as CursorBadge);
      } else {
        setBadge(null);
      }

      const interactiveEl = target.closest(
        'a, button, [role="button"], input, textarea, select'
      );
      setIsInteractive(Boolean(interactiveEl));
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== "mouse") return;
      const p = posRef.current;
      if (p.targetX < 0) {
        p.dotX = e.clientX;
        p.dotY = e.clientY;
        p.ringX = e.clientX;
        p.ringY = e.clientY;
      }
      p.targetX = e.clientX;
      p.targetY = e.clientY;
      setIsVisible(true);
      inspectTarget(e.target);
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== "mouse") return;
      setIsPressed(true);
    };

    const handlePointerUp = () => {
      setIsPressed(false);
    };

    const handleMouseLeave = () => {
      setIsVisible(false);
      setIsPressed(false);
    };

    const tick = () => {
      const p = posRef.current;
      const dotLerp = prefersReducedMotion ? 1 : 0.72;
      const ringLerp = prefersReducedMotion ? 1 : 0.16;

      p.dotX += (p.targetX - p.dotX) * dotLerp;
      p.dotY += (p.targetY - p.dotY) * dotLerp;
      p.ringX += (p.targetX - p.ringX) * ringLerp;
      p.ringY += (p.targetY - p.ringY) * ringLerp;

      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${p.dotX}px, ${p.dotY}px, 0) translate(-50%, -50%)`;
      }
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${p.ringX}px, ${p.ringY}px, 0) translate(-50%, -50%)`;
      }

      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerdown", handlePointerDown, { passive: true });
    window.addEventListener("pointerup", handlePointerUp, { passive: true });
    document.addEventListener("mouseleave", handleMouseLeave);
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointerup", handlePointerUp);
      document.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, [cursorActive, prefersReducedMotion]);

  if (!cursorActive) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-[9995] overflow-hidden transition-opacity duration-200 ${
        isVisible ? "opacity-100" : "opacity-0"
      }`}
    >
      {/* Lagging Translucent Ring / Morphing Badge Pill */}
      <div
        ref={ringRef}
        className={`fixed top-0 left-0 flex items-center justify-center rounded-full will-change-transform ${
          prefersReducedMotion
            ? ""
            : "transition-[width,height,padding,background-color,transform] duration-200 ease-out"
        } ${
          badge
            ? "h-7 px-3"
            : isInteractive
              ? "h-11 w-11"
              : "h-9 w-9"
        }`}
        style={{
          border: badge
            ? "1.5px solid var(--border-chrome-strong)"
            : "1.5px solid var(--accent)",
          backgroundColor: badge
            ? "var(--surface-modal)"
            : isInteractive
              ? "rgba(var(--accent-rgb), 0.12)"
              : "rgba(var(--bg-obsidian-rgb), 0.12)",
          backdropFilter: badge ? "blur(12px) saturate(150%)" : undefined,
          WebkitBackdropFilter: badge ? "blur(12px) saturate(150%)" : undefined,
          boxShadow: badge
            ? "0 0 0 1px var(--border-chrome), 0 8px 24px var(--shadow-ambient)"
            : "0 0 0 1.5px rgba(11, 12, 16, 0.25), inset 0 0 0 1px rgba(11, 12, 16, 0.16), 0 4px 14px var(--shadow-ambient)",
        }}
      >
        {badge && (
          <span className="font-mono text-[10px] font-medium tracking-[0.2em] text-[var(--text-ice)] uppercase whitespace-nowrap">
            {badge}
          </span>
        )}
      </div>

      {/* Crisp Accent Center Dot */}
      <div
        ref={dotRef}
        className={`fixed top-0 left-0 rounded-full bg-[var(--accent)] will-change-transform transition-opacity duration-150 ${
          badge ? "h-1.5 w-1.5 opacity-0" : isPressed ? "h-2.5 w-2.5 opacity-100" : "h-2 w-2 opacity-100"
        }`}
        style={{
          boxShadow:
            "0 0 0 1.25px rgba(11, 12, 16, 0.45), 0 0 10px rgba(var(--accent-rgb), 0.60)",
        }}
      />
    </div>
  );
}
