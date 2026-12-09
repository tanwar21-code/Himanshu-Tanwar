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
import type { PlaylistTrack } from "@/data/playlist";
import {
  DEFAULT_THEME,
  getNextThemeId,
  isValidThemeId,
  THEME_MAP,
  type ThemeDefinition,
  type ThemeId,
} from "@/data/themes";

const THEME_STORAGE_KEY = "portfolio-theme";

export type SystemTelemetry = {
  heroDecay: number;
  footerDecay: number;
  audioBass: number;
  audioEnergy: number;
  theme: ThemeDefinition;
};

export type AudioControls = {
  togglePlay: () => void;
  nextTrack: () => void;
  prevTrack: () => void;
  selectTrack: (index: number) => void;
};

type AudioStateSnapshot = {
  isPlaying: boolean;
  currentTrackIndex: number;
  playlist: readonly PlaylistTrack[];
};

type SystemContextValue = {
  isHydrated: boolean;
  theme: ThemeId;
  themeConfig: ThemeDefinition;
  setTheme: (id: ThemeId) => void;
  cycleTheme: () => void;
  commandPaletteOpen: boolean;
  openCommandPalette: () => void;
  closeCommandPalette: () => void;
  toggleCommandPalette: () => void;
  recruiterMode: boolean;
  setRecruiterMode: (enabled: boolean) => void;
  toggleRecruiterMode: () => void;
  telemetryRef: MutableRefObject<SystemTelemetry>;
  isPlaying: boolean;
  currentTrackIndex: number;
  currentTrack: PlaylistTrack | null;
  playlist: readonly PlaylistTrack[];
  togglePlay: () => void;
  nextTrack: () => void;
  prevTrack: () => void;
  selectTrack: (index: number) => void;
  registerAudioControls: (controls: AudioControls | null) => void;
  syncAudioState: (state: AudioStateSnapshot) => void;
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
 * Global System Context managing Theme State, Recruiter Mode, Command Palette state,
 * shared MusicPlayer controls/state, and high-frequency mutable telemetry refs.
 */
export function SystemProvider({ children }: { children: ReactNode }): ReactNode {
  const [isHydrated, setIsHydrated] = useState(false);
  const [theme, setThemeState] = useState<ThemeId>(DEFAULT_THEME);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [recruiterMode, setRecruiterModeState] = useState(false);
  const [audioState, setAudioState] = useState<AudioStateSnapshot>({
    isPlaying: false,
    currentTrackIndex: 0,
    playlist: [],
  });

  const audioControlsRef = useRef<AudioControls | null>(null);
  const themeRef = useRef<ThemeId>(DEFAULT_THEME);
  const themeTransitionTimerRef = useRef<number | null>(null);

  const telemetryRef = useRef<SystemTelemetry>({
    heroDecay: 0,
    footerDecay: 0,
    audioBass: 0,
    audioEnergy: 0,
    theme: THEME_MAP[DEFAULT_THEME],
  });

  // Resolve initial Recruiter Mode & synced boot theme safely on client mount:
  // 1. Explicit URL override (?mode=recruiter | ?mode=studio)
  // 2. Mobile viewport default (max-width: 767px -> Recruiter Mode)
  // 3. Desktop/tablet default (Studio Mode)
  // Theme was already applied synchronously by the boot script on documentElement.dataset.theme.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const bootTheme = document.documentElement.dataset.theme;
      const resolvedTheme = isValidThemeId(bootTheme)
        ? bootTheme
        : DEFAULT_THEME;
      themeRef.current = resolvedTheme;
      telemetryRef.current.theme = THEME_MAP[resolvedTheme];
      setThemeState(resolvedTheme);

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

  useEffect(() => {
    return () => {
      if (themeTransitionTimerRef.current !== null) {
        window.clearTimeout(themeTransitionTimerRef.current);
      }
    };
  }, []);

  const setTheme = useCallback((id: ThemeId) => {
    const nextConfig = THEME_MAP[id] ?? THEME_MAP[DEFAULT_THEME];
    const resolvedId = nextConfig.id;

    if (typeof document !== "undefined") {
      const root = document.documentElement;
      const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;

      if (!reducedMotion) {
        if (themeTransitionTimerRef.current !== null) {
          window.clearTimeout(themeTransitionTimerRef.current);
        }
        root.classList.add("theme-transitioning");
        themeTransitionTimerRef.current = window.setTimeout(() => {
          root.classList.remove("theme-transitioning");
          themeTransitionTimerRef.current = null;
        }, 280);
      }

      root.dataset.theme = resolvedId;

      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, resolvedId);
      } catch {
        // Ignore storage quota / privacy mode restrictions
      }

      try {
        const url = new URL(window.location.href);
        if (url.searchParams.has("theme")) {
          url.searchParams.set("theme", resolvedId);
          window.history.replaceState(null, "", url.toString());
        }
      } catch {
        // Ignore URL update restrictions
      }
    }

    themeRef.current = resolvedId;
    telemetryRef.current.theme = nextConfig;
    setThemeState(resolvedId);
  }, []);

  const cycleTheme = useCallback(() => {
    setTheme(getNextThemeId(themeRef.current));
  }, [setTheme]);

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

  const registerAudioControls = useCallback(
    (controls: AudioControls | null) => {
      audioControlsRef.current = controls;
    },
    []
  );

  const syncAudioState = useCallback((next: AudioStateSnapshot) => {
    setAudioState((prev) => {
      if (
        prev.isPlaying === next.isPlaying &&
        prev.currentTrackIndex === next.currentTrackIndex &&
        prev.playlist === next.playlist
      ) {
        return prev;
      }
      return next;
    });
  }, []);

  const togglePlay = useCallback(() => {
    audioControlsRef.current?.togglePlay();
  }, []);

  const nextTrack = useCallback(() => {
    audioControlsRef.current?.nextTrack();
  }, []);

  const prevTrack = useCallback(() => {
    audioControlsRef.current?.prevTrack();
  }, []);

  const selectTrack = useCallback((index: number) => {
    audioControlsRef.current?.selectTrack(index);
  }, []);

  const currentTrack =
    audioState.playlist[audioState.currentTrackIndex] ??
    audioState.playlist[0] ??
    null;

  const themeConfig = THEME_MAP[theme] ?? THEME_MAP[DEFAULT_THEME];

  return (
    <SystemContext.Provider
      value={{
        isHydrated,
        theme,
        themeConfig,
        setTheme,
        cycleTheme,
        commandPaletteOpen,
        openCommandPalette,
        closeCommandPalette,
        toggleCommandPalette,
        recruiterMode,
        setRecruiterMode,
        toggleRecruiterMode,
        telemetryRef,
        isPlaying: audioState.isPlaying,
        currentTrackIndex: audioState.currentTrackIndex,
        currentTrack,
        playlist: audioState.playlist,
        togglePlay,
        nextTrack,
        prevTrack,
        selectTrack,
        registerAudioControls,
        syncAudioState,
      }}
    >
      {children}
    </SystemContext.Provider>
  );
}
