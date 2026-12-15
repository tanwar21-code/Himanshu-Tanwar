"use client";

import {
  createContext,
  type MutableRefObject,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { SILICON_BENCH_THEME, type SiliconBenchTheme } from "@/data/themes";

export type SystemTelemetry = {
  heroDecay: number;
  footerDecay: number;
  theme: SiliconBenchTheme;
};

type SystemContextValue = {
  isHydrated: boolean;
  themeConfig: SiliconBenchTheme;
  commandPaletteOpen: boolean;
  openCommandPalette: () => void;
  closeCommandPalette: () => void;
  toggleCommandPalette: () => void;
  recruiterMode: boolean;
  setRecruiterMode: (enabled: boolean) => void;
  toggleRecruiterMode: () => void;
  telemetryRef: MutableRefObject<SystemTelemetry>;
};

const SystemContext = createContext<SystemContextValue | null>(null);

export function useSystem(): SystemContextValue {
  const ctx = useContext(SystemContext);
  if (!ctx) {
    throw new Error("useSystem must be used within a SystemProvider");
  }
  return ctx;
}

/**
 * Global System Context for The Silicon Bench:
 * manages hydration state, Recruiter Datasheet toggle (?mode=recruiter / mobile default),
 * Hardware Terminal (Command Palette) state, and locked palette telemetry.
 */
export function SystemProvider({ children }: { children: ReactNode }): ReactNode {
  const [isHydrated, setIsHydrated] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [recruiterMode, setRecruiterModeState] = useState(false);

  const telemetryRef = useRef<SystemTelemetry>({
    heroDecay: 0,
    footerDecay: 0,
    theme: SILICON_BENCH_THEME,
  });

  // Resolve initial Recruiter Mode safely on client mount:
  // 1. Explicit URL override (?mode=recruiter | ?mode=studio)
  // 2. Mobile viewport default (max-width: 767px -> Recruiter Datasheet)
  // 3. Desktop/tablet default (Silicon Bench Studio)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(window.location.search);
      const urlMode = params.get("mode");
      let initialRecruiter = false;
      if (urlMode === "recruiter") {
        initialRecruiter = true;
      } else if (urlMode === "studio") {
        initialRecruiter = false;
      } else {
        initialRecruiter = window.matchMedia("(max-width: 767px)").matches;
      }
      setRecruiterModeState(initialRecruiter);
      setIsHydrated(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const setRecruiterMode = useCallback((enabled: boolean) => {
    setRecruiterModeState(enabled);
    if (enabled && typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, []);

  const toggleRecruiterMode = useCallback(() => {
    setRecruiterModeState((prev) => {
      const next = !prev;
      if (next && typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
      return next;
    });
  }, []);

  const openCommandPalette = useCallback(() => {
    setCommandPaletteOpen(true);
  }, []);

  const closeCommandPalette = useCallback(() => {
    setCommandPaletteOpen(false);
  }, []);

  const toggleCommandPalette = useCallback(() => {
    setCommandPaletteOpen((prev) => !prev);
  }, []);

  return (
    <SystemContext.Provider
      value={{
        isHydrated,
        themeConfig: SILICON_BENCH_THEME,
        commandPaletteOpen,
        openCommandPalette,
        closeCommandPalette,
        toggleCommandPalette,
        recruiterMode,
        setRecruiterMode,
        toggleRecruiterMode,
        telemetryRef,
      }}
    >
      {children}
    </SystemContext.Provider>
  );
}
