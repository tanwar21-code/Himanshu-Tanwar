"use client";

import gsap from "gsap";
import { useLenis } from "lenis/react";
import { type ReactNode, useEffect, useRef, useState } from "react";

type Greeting = {
  text: string;
  lang: string;
  dir?: "rtl" | "ltr";
};

const GREETINGS: readonly Greeting[] = [
  { text: "Hello", lang: "en" },
  { text: "नमस्ते", lang: "hi" },
  { text: "Bonjour", lang: "fr" },
  { text: "こんにちは", lang: "ja" },
  { text: "Hola", lang: "es" },
  { text: "مرحبا", lang: "ar", dir: "rtl" },
];

const GREETING_INTERVAL_MS = 250;
const CRITICAL_IMAGES = [
  "/images/portrait-base.webp",
  "/images/portrait-xray.webp",
] as const;
const ASSET_TIMEOUT_MS = 2200;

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
 * Full-viewport Obsidian & Liquid Chrome preloader that cycles through
 * multilingual greetings while preloading critical above-the-fold assets,
 * then lifts upward off-screen via GSAP (`power4.inOut`) and unmounts.
 */
export function Preloader(): ReactNode {
  const [isMounted, setIsMounted] = useState(true);
  const [isExiting, setIsExiting] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [progress, setProgress] = useState(0);

  const overlayRef = useRef<HTMLDivElement>(null);
  const wordRef = useRef<HTMLSpanElement>(null);
  const lenis = useLenis();

  // Pause smooth scrolling while the preloader curtain is active.
  useEffect(() => {
    if (!isMounted) return;
    lenis?.stop();
    return () => {
      lenis?.start();
    };
  }, [lenis, isMounted]);

  // Animate each greeting in with a clean vertical mask + fade reveal.
  useEffect(() => {
    if (!isMounted || !wordRef.current) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion) {
      gsap.set(wordRef.current, { yPercent: 0, opacity: 1 });
      return;
    }

    const tween = gsap.fromTo(
      wordRef.current,
      { yPercent: 100, opacity: 0 },
      { yPercent: 0, opacity: 1, duration: 0.2, ease: "power3.out" }
    );

    return () => {
      tween.kill();
    };
  }, [activeIndex, isMounted]);

  // Drive the 6-word greeting cycle, preload critical assets, and trigger exit.
  useEffect(() => {
    let cancelled = false;
    let rafId = 0;
    let exitTimeoutId: ReturnType<typeof setTimeout> | undefined;
    let exitTween: gsap.core.Tween | undefined;

    const cycleDurationMs = GREETINGS.length * GREETING_INTERVAL_MS;
    const startTime = performance.now();

    const totalAssets = 1 + CRITICAL_IMAGES.length; // fonts + 2 above-the-fold images
    let assetsCompleted = 0;
    let allAssetsReady = false;

    const markAssetDone = () => {
      assetsCompleted = Math.min(totalAssets, assetsCompleted + 1);
      if (assetsCompleted >= totalAssets) {
        allAssetsReady = true;
      }
    };

    const fontsReadyPromise =
      typeof document !== "undefined" && document.fonts?.ready
        ? document.fonts.ready.then(
            () => undefined,
            () => undefined
          )
        : Promise.resolve();

    const assetPromises = [
      fontsReadyPromise.then(markAssetDone),
      ...CRITICAL_IMAGES.map((src) => preloadImage(src).then(markAssetDone)),
    ];

    const timeoutPromise = new Promise<void>((resolve) => {
      setTimeout(resolve, ASSET_TIMEOUT_MS);
    });

    Promise.race([Promise.all(assetPromises), timeoutPromise]).then(() => {
      if (!cancelled) {
        assetsCompleted = totalAssets;
        allAssetsReady = true;
      }
    });

    let hasTriggeredExit = false;

    const triggerExit = () => {
      if (cancelled || hasTriggeredExit || !overlayRef.current) return;
      hasTriggeredExit = true;
      setActiveIndex(GREETINGS.length - 1);
      setProgress(100);
      setIsExiting(true);

      const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;

      exitTimeoutId = setTimeout(() => {
        if (cancelled || !overlayRef.current) return;

        if (prefersReducedMotion) {
          exitTween = gsap.to(overlayRef.current, {
            opacity: 0,
            duration: 0.2,
            ease: "power2.out",
            onComplete: () => {
              if (!cancelled) setIsMounted(false);
            },
          });
          return;
        }

        exitTween = gsap.to(overlayRef.current, {
          yPercent: -100,
          duration: 0.75,
          ease: "power4.inOut",
          onComplete: () => {
            if (!cancelled) setIsMounted(false);
          },
        });
      }, 60);
    };

    const tick = (now: number) => {
      if (cancelled) return;

      const elapsed = now - startTime;
      const nextIndex = Math.min(
        GREETINGS.length - 1,
        Math.floor(elapsed / GREETING_INTERVAL_MS)
      );
      setActiveIndex((prev) => (nextIndex > prev ? nextIndex : prev));

      const cycleProgress = Math.min(1, elapsed / cycleDurationMs);
      const assetProgress = assetsCompleted / totalAssets;

      // Hold below 100% until both the greeting cycle and critical assets settle.
      const combined = Math.min(cycleProgress, assetProgress);
      const nextPercent =
        cycleProgress >= 1 && allAssetsReady
          ? 100
          : Math.min(98, Math.round(combined * 100));

      setProgress((prev) => (nextPercent > prev ? nextPercent : prev));

      if (cycleProgress >= 1 && allAssetsReady) {
        triggerExit();
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      if (exitTimeoutId) clearTimeout(exitTimeoutId);
      exitTween?.kill();
    };
  }, []);

  if (!isMounted) {
    return null;
  }

  const currentGreeting = GREETINGS[activeIndex] ?? GREETINGS[0];

  return (
    <div
      ref={overlayRef}
      role="status"
      aria-live="polite"
      aria-label="Loading portfolio"
      className={`fixed inset-0 z-[9990] flex flex-col items-center justify-center bg-[var(--bg-obsidian)] px-6 select-none ${
        isExiting ? "pointer-events-none" : "pointer-events-auto"
      }`}
    >
      <div className="flex w-full max-w-xs flex-col items-center gap-6">
        <div
          aria-hidden="true"
          className="relative flex h-16 w-full items-center justify-center overflow-hidden sm:h-20"
        >
          <span
            ref={wordRef}
            key={currentGreeting.text}
            lang={currentGreeting.lang}
            dir={currentGreeting.dir}
            className="inline-block font-display text-4xl font-medium tracking-tight text-[var(--text-ice)] sm:text-5xl md:text-6xl"
          >
            {currentGreeting.text}
          </span>
        </div>

        <div className="flex w-full max-w-[240px] flex-col items-center gap-3">
          <div className="relative h-[2px] w-full bg-[var(--border-chrome)]">
            <div
              className="h-full w-full origin-left bg-[var(--accent-cyan)] shadow-[0_0_12px_var(--accent-cyan-glow)] transition-transform duration-100 ease-out will-change-transform"
              style={{ transform: `scaleX(${progress / 100})` }}
            />
          </div>

          <span className="font-mono text-xs tracking-[0.2em] text-[var(--text-slate)] tabular-nums">
            {String(progress).padStart(2, "0")}%
          </span>
        </div>
      </div>
    </div>
  );
}
