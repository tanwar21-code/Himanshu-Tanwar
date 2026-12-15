"use client";

import gsap from "gsap";
import { useLenis } from "lenis/react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { useSystem } from "@/context/SystemContext";

const BOOT_DURATION_MS = 520;
const CRITICAL_IMAGES = [
  "/images/portrait-base.webp",
  "/images/portrait-xray.webp",
] as const;

function preloadImage(src: string): Promise<void> {
  return new Promise((resolve) => {
    const img = new Image();
    const finish = () => resolve();
    img.onload = () => {
      if (typeof img.decode === "function") {
        img.decode().then(finish, finish);
      } else {
        finish();
      }
    };
    img.onerror = finish;
    img.src = src;
  });
}

/**
 * Sub-1s "POWER ON" bench boot sequence:
 * - Automatically skipped on mobile viewports, Recruiter Mode, or reduced-motion.
 * - Preloads critical lightbox images within a hard sub-1s ceiling, then
 *   retracts upward with crisp mechanical inertia.
 */
export function Preloader(): ReactNode {
  const { recruiterMode } = useSystem();
  const [dismissed, setDismissed] = useState(() => {
    if (typeof window === "undefined") return true;
    if (window.matchMedia("(max-width: 767px)").matches) return true;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return true;
    return false;
  });
  const [progress, setProgress] = useState(0);
  const [powerReady, setPowerReady] = useState(false);

  const isVisible = !dismissed && !recruiterMode;

  const overlayRef = useRef<HTMLDivElement>(null);
  const lenis = useLenis();

  useEffect(() => {
    if (!isVisible) return;
    lenis?.stop();
    return () => {
      lenis?.start();
    };
  }, [lenis, isVisible]);

  useEffect(() => {
    if (!isVisible) return;

    let cancelled = false;
    let rafId = 0;
    let exitTween: gsap.core.Tween | undefined;
    let hasExited = false;

    const startTime = performance.now();
    const hardTimeoutMs = 760;

    // Warm up critical textures in background without ever exceeding sub-1s boot
    void Promise.all(CRITICAL_IMAGES.map(preloadImage));

    const triggerExit = () => {
      if (cancelled || hasExited || !overlayRef.current) return;
      hasExited = true;
      setProgress(100);
      setPowerReady(true);

      exitTween = gsap.to(overlayRef.current, {
        yPercent: -100,
        duration: 0.28,
        delay: 0.06,
        ease: "power3.inOut",
        onComplete: () => {
          if (!cancelled) setDismissed(true);
        },
      });
    };

    const tick = (now: number) => {
      if (cancelled) return;
      const elapsed = now - startTime;
      const ratio = Math.min(1, elapsed / BOOT_DURATION_MS);
      const eased = 1 - Math.pow(1 - ratio, 2.2);
      setProgress(Math.round(eased * 100));

      if (elapsed >= BOOT_DURATION_MS || elapsed >= hardTimeoutMs) {
        triggerExit();
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      exitTween?.kill();
    };
  }, [isVisible]);

  if (!isVisible) {
    return null;
  }

  return (
    <div
      ref={overlayRef}
      role="status"
      aria-live="polite"
      aria-label="Powering on Silicon Bench"
      className="fixed inset-0 z-[9990] flex items-center justify-center bg-[var(--bench-alabaster)] px-6 select-none"
    >
      <div className="bench-surface-aluminum flex w-full max-w-sm flex-col gap-5 rounded-xl p-6">
        {/* Top Hardware Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-chrome)] pb-3">
          <div className="flex items-center gap-2.5">
            <span
              className={`h-2.5 w-2.5 rounded-full transition-colors duration-150 ${
                powerReady
                  ? "bg-[var(--bench-phosphor-sage)] shadow-[0_0_8px_rgba(154,240,200,0.85)]"
                  : "bg-[var(--bench-orange)] shadow-[0_0_8px_rgba(255,77,0,0.6)]"
              }`}
            />
            <span className="bench-engraved font-mono text-xs font-semibold tracking-[0.2em] text-[var(--bench-ink)] uppercase">
              {powerReady ? "BENCH ONLINE" : "POWER ON"}
            </span>
          </div>
          <span className="font-mono text-[11px] tracking-[0.16em] text-[var(--bench-ink-muted)] tabular-nums">
            {String(progress).padStart(3, "0")}%
          </span>
        </div>

        {/* Matte Carbon Boot Readout */}
        <div className="bench-surface-carbon flex flex-col gap-2 rounded-lg p-3.5 font-mono text-[11px] tracking-[0.1em]">
          <div className="flex items-center justify-between text-[#A8A69E]">
            <span>3.3V LOGIC RAIL</span>
            <span className="text-[var(--bench-phosphor-sage)]">NOMINAL</span>
          </div>
          <div className="flex items-center justify-between text-[#A8A69E]">
            <span>BENCH OPTICS</span>
            <span className="text-[var(--bench-phosphor-amber)]">
              {progress >= 65 ? "LOCKED" : "INIT"}
            </span>
          </div>
          <div className="mt-1 h-1.5 w-full overflow-hidden rounded-sm bg-white/10">
            <div
              className="h-full origin-left bg-[var(--bench-orange)] transition-transform duration-75 ease-out will-change-transform"
              style={{ transform: `scaleX(${progress / 100})` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
