"use client";

import { ReactLenis } from "lenis/react";
import { type ReactNode, useSyncExternalStore } from "react";
import { useSystem } from "@/context/SystemContext";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const MOBILE_OR_TOUCH_QUERY = "(max-width: 767px), (pointer: coarse)";

function subscribeMedia(query: string) {
  return (callback: () => void): (() => void) => {
    const mediaQuery = window.matchMedia(query);
    mediaQuery.addEventListener("change", callback);
    return () => mediaQuery.removeEventListener("change", callback);
  };
}

function getMediaSnapshot(query: string): boolean {
  return window.matchMedia(query).matches;
}

function getServerFalseSnapshot(): boolean {
  return false;
}

/**
 * Wraps the application in Lenis inertial smooth scrolling on desktop Studio views,
 * disabling scroll hijacking on mobile/touch viewports, Recruiter Mode, or
 * when `prefers-reduced-motion` is enabled for native 60–120fps momentum scrolling.
 */
export function LenisProvider({ children }: { children: ReactNode }): ReactNode {
  const { recruiterMode } = useSystem();

  const prefersReducedMotion = useSyncExternalStore(
    subscribeMedia(REDUCED_MOTION_QUERY),
    () => getMediaSnapshot(REDUCED_MOTION_QUERY),
    getServerFalseSnapshot
  );

  const isMobileOrTouch = useSyncExternalStore(
    subscribeMedia(MOBILE_OR_TOUCH_QUERY),
    () => getMediaSnapshot(MOBILE_OR_TOUCH_QUERY),
    getServerFalseSnapshot
  );

  if (prefersReducedMotion || recruiterMode || isMobileOrTouch) {
    return <>{children}</>;
  }

  return (
    <ReactLenis
      root
      options={{
        lerp: 0.1,
        duration: 1.2,
        smoothWheel: true,
      }}
    >
      {children}
    </ReactLenis>
  );
}
