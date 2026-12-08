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

export type SystemTelemetry = {
  heroDecay: number;
  footerDecay: number;
  audioBass: number;
  audioEnergy: number;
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
 * Global System Context managing Recruiter Mode, Command Palette state,
 * shared MusicPlayer controls/state, and high-frequency mutable telemetry refs.
 */
export function SystemProvider({ children }: { children: ReactNode }): ReactNode {
  const [isHydrated, setIsHydrated] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [recruiterMode, setRecruiterModeState] = useState(false);
  const [audioState, setAudioState] = useState<AudioStateSnapshot>({
    isPlaying: false,
    currentTrackIndex: 0,
    playlist: [],
  });

  const audioControlsRef = useRef<AudioControls | null>(null);

  const telemetryRef = useRef<SystemTelemetry>({
    heroDecay: 0,
    footerDecay: 0,
    audioBass: 0,
    audioEnergy: 0,
  });

  // Resolve initial Recruiter Mode safely on client mount:
  // 1. Explicit URL override (?mode=recruiter | ?mode=studio)
  // 2. Mobile viewport default (max-width: 767px -> Recruiter Mode)
  // 3. Desktop/tablet default (Studio Mode)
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

  return (
    <SystemContext.Provider
      value={{
        isHydrated,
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
