"use client";

import {
  createContext,
  type MutableRefObject,
  type ReactNode,
  useCallback,
  useContext,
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
  commandPaletteOpen: boolean;
  openCommandPalette: () => void;
  closeCommandPalette: () => void;
  toggleCommandPalette: () => void;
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
 * Global System Context managing Command Palette state, shared MusicPlayer
 * controls/state, and high-frequency mutable telemetry refs.
 */
export function SystemProvider({ children }: { children: ReactNode }): ReactNode {
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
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
        commandPaletteOpen,
        openCommandPalette,
        closeCommandPalette,
        toggleCommandPalette,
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
