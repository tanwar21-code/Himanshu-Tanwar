"use client";

import {
  ChevronDown,
  ChevronUp,
  ListMusic,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from "lucide-react";
import { usePathname } from "next/navigation";
import {
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { CipherText } from "@/components/CipherText";
import { useSystem } from "@/context/SystemContext";
import type { PlaylistTrack } from "@/data/playlist";
import { playClickSound, playHoverSound } from "@/lib/sound";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(callback: () => void): () => void {
  const mq = window.matchMedia(REDUCED_MOTION_QUERY);
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getReducedMotionSnapshot(): boolean {
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

function getServerFalseSnapshot(): boolean {
  return false;
}

type AudioGraphNodes = {
  ctx: AudioContext;
  source: MediaElementAudioSourceNode;
  analyser: AnalyserNode;
  bins: Uint8Array<ArrayBuffer>;
};

// Module-level WeakMap prevents duplicate MediaElementAudioSourceNode creation across Strict Mode / re-renders
const AUDIO_GRAPH_CACHE = new WeakMap<HTMLAudioElement, AudioGraphNodes>();

function getOrCreateAudioGraph(
  audioEl: HTMLAudioElement
): AudioGraphNodes | null {
  const cached = AUDIO_GRAPH_CACHE.get(audioEl);
  if (cached) return cached;

  try {
    const Ctx =
      window.AudioContext ||
      (window as Window & { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctx) return null;

    const ctx = new Ctx();
    const source = ctx.createMediaElementSource(audioEl);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.82;

    source.connect(analyser);
    analyser.connect(ctx.destination);

    const bins = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
    const graph: AudioGraphNodes = { ctx, source, analyser, bins };
    AUDIO_GRAPH_CACHE.set(audioEl, graph);
    return graph;
  } catch {
    return null;
  }
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

const EQ_BAR_HEIGHTS = ["h-3.5", "h-3.5", "h-3.5", "h-3.5"] as const;
const FFT_SLICE_RANGES: readonly [number, number][] = [
  [0, 4], // Sub-bass
  [5, 12], // Low-mid
  [13, 28], // Upper-mid
  [29, 56], // Treble
];

/**
 * Persistent Dynamic Island–style "Liquid Chrome Capsule" music player mounted in
 * the root layout with a Web Audio API AnalyserNode driving bass-reactive physics
 * across the Hero, Liquid Footer, and Sticky Editorial Dossier.
 */
export function MusicPlayer({
  initialTracks = [],
}: {
  initialTracks?: readonly PlaylistTrack[];
}): ReactNode {
  const pathname = usePathname();
  const { recruiterMode, telemetryRef, registerAudioControls, syncAudioState } =
    useSystem();
  const prefersReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getServerFalseSnapshot
  );

  const [isScrolled, setIsScrolled] = useState(false);
  const [tracks, setTracks] = useState<readonly PlaylistTrack[]>(initialTracks);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isTracklistOpen, setIsTracklistOpen] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const progressTrackRef = useRef<HTMLDivElement>(null);
  const eqBarRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const isScrubbingRef = useRef(false);
  const shouldPlayOnLoadRef = useRef(false);
  const currentSrcRef = useRef<string | null>(initialTracks[0]?.src ?? null);
  const audioGraphRef = useRef<AudioGraphNodes | null>(null);
  const smoothedEqRef = useRef([0.28, 0.28, 0.28, 0.28]);

  const isObsidianMode = recruiterMode || pathname !== "/" || isScrolled;
  const activeTrack = tracks[currentIndex] ?? tracks[0];
  const progressRatio =
    duration > 0 ? Math.max(0, Math.min(1, currentTime / duration)) : 0;

  useEffect(() => {
    currentSrcRef.current = activeTrack?.src ?? null;
  }, [activeTrack?.src]);

  // Sync reactive playback state into SystemContext
  useEffect(() => {
    syncAudioState({
      isPlaying,
      currentTrackIndex: currentIndex,
      playlist: tracks,
    });
  }, [currentIndex, isPlaying, syncAudioState, tracks]);

  const ensureAnalyserReady = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const graph = audioGraphRef.current ?? getOrCreateAudioGraph(audio);
    if (!graph) return;
    audioGraphRef.current = graph;
    if (graph.ctx.state === "suspended") {
      graph.ctx.resume().catch(() => {});
    }
  }, []);

  // Real-time FFT frequency extraction + 0.6s smooth decay + CSS custom properties
  useEffect(() => {
    const telemetry = telemetryRef.current;
    const rootStyle = document.documentElement.style;

    if (prefersReducedMotion) {
      telemetry.audioBass = 0;
      telemetry.audioEnergy = 0;
      rootStyle.setProperty("--audio-bass", "0");
      rootStyle.setProperty("--audio-energy", "0");
      for (let i = 0; i < 4; i++) {
        const bar = eqBarRefs.current[i];
        if (bar) bar.style.transform = `scaleY(${isPlaying ? 0.55 : 0.28})`;
      }
      return;
    }

    const active = isPlaying && !isMuted;
    if (
      !active &&
      telemetry.audioBass <= 0.001 &&
      telemetry.audioEnergy <= 0.001
    ) {
      telemetry.audioBass = 0;
      telemetry.audioEnergy = 0;
      rootStyle.setProperty("--audio-bass", "0");
      rootStyle.setProperty("--audio-energy", "0");
      for (let i = 0; i < 4; i++) {
        smoothedEqRef.current[i] = 0.28;
        const bar = eqBarRefs.current[i];
        if (bar) bar.style.transform = "scaleY(0.28)";
      }
      return;
    }

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const graph = audioGraphRef.current;
      if (active && graph) {
        graph.analyser.getByteFrequencyData(graph.bins);
        const bins = graph.bins;

        // Bass: bins 0..8 with gentle threshold to avoid quiet-noise jitter
        let bassSum = 0;
        const bassLimit = Math.min(9, bins.length);
        for (let i = 0; i < bassLimit; i++) {
          bassSum += bins[i];
        }
        const rawBass = bassLimit > 0 ? bassSum / (bassLimit * 255) : 0;
        const gatedBass =
          rawBass < 0.06 ? 0 : Math.min(1, (rawBass - 0.06) / 0.88);
        telemetry.audioBass = telemetry.audioBass * 0.78 + gatedBass * 0.22;

        // Energy: bins 0..32 overall average
        let energySum = 0;
        const energyLimit = Math.min(33, bins.length);
        for (let i = 0; i < energyLimit; i++) {
          energySum += bins[i];
        }
        const rawEnergy = energyLimit > 0 ? energySum / (energyLimit * 255) : 0;
        telemetry.audioEnergy = telemetry.audioEnergy * 0.8 + rawEnergy * 0.2;

        // Drive 4 equalizer bars directly from 4 real FFT frequency slices
        for (let b = 0; b < 4; b++) {
          const [startBin, endBin] = FFT_SLICE_RANGES[b];
          const lo = Math.min(startBin, bins.length - 1);
          const hi = Math.min(endBin, bins.length - 1);
          let sliceSum = 0;
          const count = Math.max(1, hi - lo + 1);
          for (let k = lo; k <= hi; k++) {
            sliceSum += bins[k];
          }
          const sliceNorm = sliceSum / (count * 255);
          const targetScale = 0.24 + Math.min(1, sliceNorm * 1.15) * 0.76;
          smoothedEqRef.current[b] =
            smoothedEqRef.current[b] * 0.6 + targetScale * 0.4;

          const bar = eqBarRefs.current[b];
          if (bar) {
            bar.style.transform = `scaleY(${smoothedEqRef.current[b].toFixed(3)})`;
          }
        }
      } else {
        // Smooth ~0.6s decay back to 0.0 when paused or muted
        const decayFactor = Math.exp(-dt * 6.5);
        telemetry.audioBass = Math.max(0, telemetry.audioBass * decayFactor - dt * 0.015);
        telemetry.audioEnergy = Math.max(
          0,
          telemetry.audioEnergy * decayFactor - dt * 0.015
        );

        for (let b = 0; b < 4; b++) {
          smoothedEqRef.current[b] +=
            (0.28 - smoothedEqRef.current[b]) * (1 - Math.exp(-dt * 10));
          const bar = eqBarRefs.current[b];
          if (bar) {
            bar.style.transform = `scaleY(${smoothedEqRef.current[b].toFixed(3)})`;
          }
        }
      }

      rootStyle.setProperty("--audio-bass", telemetry.audioBass.toFixed(4));
      rootStyle.setProperty("--audio-energy", telemetry.audioEnergy.toFixed(4));

      const stillDecaying =
        telemetry.audioBass > 0.001 || telemetry.audioEnergy > 0.001;
      if (active || stillDecaying) {
        rafId = requestAnimationFrame(tick);
      } else {
        telemetry.audioBass = 0;
        telemetry.audioEnergy = 0;
        rootStyle.setProperty("--audio-bass", "0");
        rootStyle.setProperty("--audio-energy", "0");
        for (let b = 0; b < 4; b++) {
          const bar = eqBarRefs.current[b];
          if (bar) bar.style.transform = "scaleY(0.28)";
        }
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isMuted, isPlaying, prefersReducedMotion, telemetryRef]);

  // Discover tracks from /api/music on mount and when deck expands
  const refreshTracks = useCallback(async (signal?: AbortSignal) => {
    try {
      const res = await fetch("/api/music", { cache: "no-store", signal });
      if (!res.ok) return;
      const data = (await res.json()) as { tracks?: PlaylistTrack[] };
      if (!Array.isArray(data.tracks) || data.tracks.length === 0) return;

      const nextTracks = data.tracks;
      setTracks(nextTracks);

      const playingSrc = currentSrcRef.current;
      if (playingSrc) {
        const preservedIdx = nextTracks.findIndex((t) => t.src === playingSrc);
        setCurrentIndex(preservedIdx >= 0 ? preservedIdx : 0);
      }
    } catch {
      // Keep current tracks if fetch fails or aborts
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/music", { cache: "no-store", signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { tracks?: PlaylistTrack[] } | null) => {
        if (!data || !Array.isArray(data.tracks) || data.tracks.length === 0) {
          return;
        }
        const nextTracks = data.tracks;
        setTracks(nextTracks);

        const playingSrc = currentSrcRef.current;
        if (playingSrc) {
          const preservedIdx = nextTracks.findIndex(
            (t) => t.src === playingSrc
          );
          setCurrentIndex(preservedIdx >= 0 ? preservedIdx : 0);
        }
      })
      .catch(() => {
        // Keep current tracks if fetch fails or aborts
      });

    return () => controller.abort();
  }, []);

  // Sync dual-mode glass styling with hero scroll threshold (80vh)
  useEffect(() => {
    const updateScroll = () => {
      setIsScrolled(window.scrollY >= window.innerHeight * 0.8);
    };

    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    window.addEventListener("resize", updateScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", updateScroll);
      window.removeEventListener("resize", updateScroll);
    };
  }, []);

  // Collapse expanded deck on outside click or Escape key without stopping audio
  useEffect(() => {
    if (!isExpanded) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (
        containerRef.current &&
        e.target instanceof Node &&
        !containerRef.current.contains(e.target)
      ) {
        setIsExpanded(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsExpanded(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isExpanded]);

  // Trigger playback cleanly when switching tracks if playback should continue
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.load();
    if (shouldPlayOnLoadRef.current) {
      shouldPlayOnLoadRef.current = false;
      ensureAnalyserReady();
      audio
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
  }, [currentIndex, ensureAnalyserReady]);

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    playClickSound();

    if (audio.paused) {
      ensureAnalyserReady();
      audio
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  }, [ensureAnalyserReady]);

  const selectTrack = useCallback(
    (nextIdx: number, autoPlay = true) => {
      if (tracks.length === 0) return;
      const boundedIdx = ((nextIdx % tracks.length) + tracks.length) % tracks.length;
      playClickSound();
      if (boundedIdx === currentIndex && audioRef.current) {
        audioRef.current.currentTime = 0;
        setCurrentTime(0);
        if (autoPlay && audioRef.current.paused) {
          ensureAnalyserReady();
          audioRef.current
            .play()
            .then(() => setIsPlaying(true))
            .catch(() => setIsPlaying(false));
        }
        return;
      }
      shouldPlayOnLoadRef.current = autoPlay;
      setCurrentTime(0);
      setDuration(0);
      setCurrentIndex(boundedIdx);
    },
    [currentIndex, ensureAnalyserReady, tracks.length]
  );

  const handleNext = useCallback(() => {
    if (tracks.length === 0) return;
    const nextIdx = (currentIndex + 1) % tracks.length;
    selectTrack(nextIdx, isPlaying);
  }, [currentIndex, isPlaying, selectTrack, tracks.length]);

  const handlePrev = useCallback(() => {
    if (tracks.length === 0) return;
    const audio = audioRef.current;
    if (audio && audio.currentTime > 3) {
      playClickSound();
      audio.currentTime = 0;
      setCurrentTime(0);
      return;
    }
    const prevIdx = (currentIndex - 1 + tracks.length) % tracks.length;
    selectTrack(prevIdx, isPlaying);
  }, [currentIndex, isPlaying, selectTrack, tracks.length]);

  // Expose player controls globally through SystemContext
  useEffect(() => {
    registerAudioControls({
      togglePlay,
      nextTrack: handleNext,
      prevTrack: handlePrev,
      selectTrack: (idx: number) => selectTrack(idx, true),
    });
    return () => registerAudioControls(null);
  }, [handleNext, handlePrev, registerAudioControls, selectTrack, togglePlay]);

  const handleEnded = () => {
    if (tracks.length === 0) return;
    const nextIdx = (currentIndex + 1) % tracks.length;
    selectTrack(nextIdx, true);
  };

  const toggleMute = () => {
    const audio = audioRef.current;
    if (!audio) return;
    playClickSound();
    const nextMuted = !isMuted;
    audio.muted = nextMuted;
    setIsMuted(nextMuted);
  };

  const scrubToClientX = (clientX: number) => {
    const bar = progressTrackRef.current;
    const audio = audioRef.current;
    if (
      !bar ||
      !audio ||
      !Number.isFinite(audio.duration) ||
      audio.duration <= 0
    ) {
      return;
    }
    const rect = bar.getBoundingClientRect();
    const ratio = Math.max(
      0,
      Math.min(1, (clientX - rect.left) / Math.max(rect.width, 1))
    );
    const nextTime = ratio * audio.duration;
    audio.currentTime = nextTime;
    setCurrentTime(nextTime);
  };

  const handleScrubDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    isScrubbingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    scrubToClientX(e.clientX);
  };

  const handleScrubMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!isScrubbingRef.current) return;
    scrubToClientX(e.clientX);
  };

  const handleScrubUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!isScrubbingRef.current) return;
    isScrubbingRef.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    playClickSound();
  };

  if (!activeTrack) return null;

  const glassStyle: CSSProperties = isObsidianMode
    ? {
        backgroundColor: "var(--surface-glass-strong)",
        backdropFilter: "blur(16px) saturate(160%)",
        WebkitBackdropFilter: "blur(16px) saturate(160%)",
        border: "1px solid var(--border-chrome-strong)",
        boxShadow:
          "inset 0 1px 0 var(--inset-specular), 0 16px 40px var(--shadow-ambient)",
      }
    : {
        backgroundColor: "rgba(255, 255, 255, 0.14)",
        backdropFilter: "blur(20px) saturate(160%)",
        WebkitBackdropFilter: "blur(20px) saturate(160%)",
        border: "1px solid rgba(255, 255, 255, 0.35)",
        boxShadow:
          "inset 0 1px 0 rgba(255, 255, 255, 0.45), 0 8px 32px rgba(11, 12, 16, 0.08)",
      };

  const primaryTextClass = isObsidianMode ? "text-[var(--text-ice)]" : "text-[#0B0C10]";
  const secondaryTextClass = isObsidianMode
    ? "text-[var(--text-slate)]"
    : "text-[#334155]";
  const isLongTitle = activeTrack.title.length > 18;

  return (
    <div
      ref={containerRef}
      className="fixed right-4 bottom-5 z-40 sm:right-6 sm:bottom-6"
    >
      {/* Persistent Audio Element (paused by default, never autoplays) */}
      <audio
        ref={audioRef}
        src={activeTrack.src}
        crossOrigin="anonymous"
        preload="metadata"
        onTimeUpdate={() => {
          if (audioRef.current && !isScrubbingRef.current) {
            setCurrentTime(audioRef.current.currentTime);
          }
        }}
        onLoadedMetadata={() => {
          if (audioRef.current) {
            setDuration(audioRef.current.duration || 0);
          }
        }}
        onEnded={handleEnded}
        onPause={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
      />

      {!isExpanded ? (
        /* Collapsed Sleek Capsule Pill */
        <div
          data-cursor={isPlaying ? "PAUSE" : "PLAY"}
          className={`mobile-light-blur flex items-center gap-2 rounded-full py-1.5 pr-2 pl-3.5 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.02] ${primaryTextClass}`}
          style={glassStyle}
        >
          <button
            type="button"
            onClick={() => {
              playClickSound();
              setIsExpanded(true);
              void refreshTracks();
            }}
            onMouseEnter={() => playHoverSound()}
            aria-label={`Open audio capsule: ${activeTrack.title} (${
              isPlaying ? "Playing" : "Paused"
            })`}
            className="flex items-center gap-3 text-left focus:outline-none"
          >
            {/* 4-Bar Real-Time FFT Electric Cyan Equalizer */}
            <span
              aria-hidden="true"
              className="flex h-3.5 items-end gap-[2.5px]"
            >
              {EQ_BAR_HEIGHTS.map((heightClass, idx) => (
                <span
                  key={idx}
                  ref={(el) => {
                    eqBarRefs.current[idx] = el;
                  }}
                  className={`w-[2px] origin-bottom rounded-full bg-[var(--accent)] will-change-transform ${heightClass}`}
                  style={{ transform: "scaleY(0.28)" }}
                />
              ))}
            </span>

            {/* Track Title (smooth marquee if long) */}
            <div className="max-w-[132px] overflow-hidden">
              {isLongTitle && isPlaying ? (
                <div className="animate-capsule-marquee flex w-max gap-6 whitespace-nowrap font-mono text-xs">
                  <span>{activeTrack.title}</span>
                  <span aria-hidden="true">{activeTrack.title}</span>
                </div>
              ) : (
                <span className="block truncate font-mono text-xs tracking-tight">
                  {activeTrack.title}
                </span>
              )}
            </div>
          </button>

          {/* Compact Play / Pause Trigger */}
          <button
            type="button"
            onClick={togglePlay}
            aria-label={isPlaying ? "Pause audio" : "Play audio"}
            data-cursor={isPlaying ? "PAUSE" : "PLAY"}
            className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors ${
              isObsidianMode
                ? "border-[var(--border-chrome-strong)] bg-[var(--surface-subtle)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                : "border-[#0B0C10]/20 bg-white/25 hover:border-[#0B0C10]/45"
            }`}
          >
            {isPlaying ? (
              <Pause className="h-3 w-3" />
            ) : (
              <Play className="ml-0.5 h-3 w-3" />
            )}
          </button>
        </div>
      ) : (
        /* Expanded Liquid Chrome Mini-Deck */
        <section
          aria-label="Audio Player Deck"
          className={`mobile-light-blur w-[280px] origin-bottom-right rounded-2xl p-4 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] sm:w-[300px] sm:p-5 ${primaryTextClass}`}
          style={glassStyle}
        >
          {/* Deck Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-0.5">
              <div className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="flex h-3 items-end gap-[2px]"
                >
                  {EQ_BAR_HEIGHTS.map((heightClass, idx) => (
                    <span
                      key={idx}
                      ref={(el) => {
                        eqBarRefs.current[idx] = el;
                      }}
                      className={`w-[2px] origin-bottom rounded-full bg-[var(--accent)] will-change-transform ${heightClass}`}
                      style={{ transform: "scaleY(0.28)" }}
                    />
                  ))}
                </span>
                <span className="font-mono text-[10px] tracking-[0.18em] text-[var(--accent)] uppercase">
                  {isPlaying ? "NOW PLAYING" : "PAUSED"}
                </span>
              </div>

              <h3 className="mt-1 truncate font-display text-base font-semibold tracking-tight">
                {activeTrack.title}
              </h3>
              <p className={`truncate font-sans text-xs ${secondaryTextClass}`}>
                {activeTrack.artist}
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                playClickSound();
                setIsExpanded(false);
              }}
              aria-label="Collapse music player"
              className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition-colors ${
                isObsidianMode
                  ? "border-[var(--border-chrome-strong)] text-[var(--text-slate)] hover:border-[var(--accent)]/50 hover:text-[var(--text-ice)]"
                  : "border-[#0B0C10]/20 text-[#334155] hover:border-[#0B0C10]/45 hover:text-[#0B0C10]"
              }`}
            >
              <ChevronDown className="h-4 w-4" />
            </button>
          </div>

          {/* Scrubbable 2px Electric Cyan Progress Filament */}
          <div className="mt-4 flex flex-col gap-1.5">
            <div
              ref={progressTrackRef}
              role="slider"
              tabIndex={0}
              aria-label="Seek track progress"
              aria-valuemin={0}
              aria-valuemax={Math.round(duration)}
              aria-valuenow={Math.round(currentTime)}
              onPointerDown={handleScrubDown}
              onPointerMove={handleScrubMove}
              onPointerUp={handleScrubUp}
              onKeyDown={(e) => {
                if (!audioRef.current || duration <= 0) return;
                if (e.key === "ArrowRight") {
                  audioRef.current.currentTime = Math.min(
                    duration,
                    audioRef.current.currentTime + 5
                  );
                } else if (e.key === "ArrowLeft") {
                  audioRef.current.currentTime = Math.max(
                    0,
                    audioRef.current.currentTime - 5
                  );
                }
              }}
              className="group relative cursor-pointer py-2"
            >
              <div
                className={`relative h-[2px] w-full rounded-full ${
                  isObsidianMode ? "bg-[var(--surface-track)]" : "bg-[#0B0C10]/15"
                }`}
              >
                <div
                  className="h-full origin-left rounded-full bg-[var(--accent)]"
                  style={{
                    width: `${progressRatio * 100}%`,
                    boxShadow: "0 0 10px rgba(var(--accent-rgb), 0.35)",
                  }}
                />
              </div>
            </div>

            <div
              className={`flex items-center justify-between font-mono text-[10px] tabular-nums ${secondaryTextClass}`}
            >
              <span>{formatTime(currentTime)}</span>
              <span>{formatTime(duration)}</span>
            </div>
          </div>

          {/* Controls Row */}
          <div className="mt-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous track"
                className={`inline-flex h-8 w-8 items-center justify-center rounded-full border transition-colors ${
                  isObsidianMode
                    ? "border-[var(--border-chrome)] hover:border-[var(--accent)]/50 hover:text-[var(--accent)]"
                    : "border-[#0B0C10]/15 hover:border-[#0B0C10]/40"
                }`}
              >
                <SkipBack className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? "Pause audio" : "Play audio"}
                data-cursor={isPlaying ? "PAUSE" : "PLAY"}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--accent)]/65 bg-[var(--accent)]/15 text-[var(--accent)] shadow-[0_0_16px_rgba(var(--accent-rgb),0.28)] transition-all hover:bg-[var(--accent)]/25"
              >
                {isPlaying ? (
                  <Pause className="h-4 w-4" />
                ) : (
                  <Play className="ml-0.5 h-4 w-4" />
                )}
              </button>

              <button
                type="button"
                onClick={handleNext}
                aria-label="Next track"
                className={`inline-flex h-8 w-8 items-center justify-center rounded-full border transition-colors ${
                  isObsidianMode
                    ? "border-[var(--border-chrome)] hover:border-[var(--accent)]/50 hover:text-[var(--accent)]"
                    : "border-[#0B0C10]/15 hover:border-[#0B0C10]/40"
                }`}
              >
                <SkipForward className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? "Unmute track" : "Mute track"}
                aria-pressed={isMuted}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-full border transition-colors ${
                  isObsidianMode
                    ? "border-[var(--border-chrome)] hover:border-[var(--accent)]/50 hover:text-[var(--accent)]"
                    : "border-[#0B0C10]/15 hover:border-[#0B0C10]/40"
                }`}
              >
                {isMuted ? (
                  <VolumeX className="h-3.5 w-3.5 text-[var(--accent)]" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5" />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  playClickSound();
                  setIsTracklistOpen((prev) => !prev);
                }}
                aria-label="Toggle tracklist"
                aria-expanded={isTracklistOpen}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-full border transition-colors ${
                  isObsidianMode
                    ? "border-[var(--border-chrome)] hover:border-[var(--accent)]/50 hover:text-[var(--accent)]"
                    : "border-[#0B0C10]/15 hover:border-[#0B0C10]/40"
                }`}
              >
                {isTracklistOpen ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ListMusic className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </div>

          {/* Collapsible Tracklist */}
          {isTracklistOpen && (
            <div
              className={`mt-4 border-t pt-3 ${
                isObsidianMode ? "border-[var(--border-chrome)]" : "border-[#0B0C10]/15"
              }`}
            >
              <div
                className={`mb-2 flex items-center justify-between font-mono text-[10px] tracking-[0.18em] uppercase ${secondaryTextClass}`}
              >
                <span>PLAYLIST</span>
                <span>{String(tracks.length).padStart(2, "0")} TRACKS</span>
              </div>

              <ul
                className={`max-h-36 overflow-y-auto divide-y ${
                  isObsidianMode ? "divide-[var(--border-subtle)]" : "divide-[#0B0C10]/10"
                }`}
              >
                {tracks.map((track, idx) => {
                  const isActive = idx === currentIndex;
                  return (
                    <li key={track.id}>
                      <button
                        type="button"
                        onClick={() => selectTrack(idx, true)}
                        onMouseEnter={() => playHoverSound()}
                        className={`flex w-full items-center justify-between gap-2 py-2 text-left transition-colors ${
                          isActive
                            ? "text-[var(--accent)]"
                            : isObsidianMode
                              ? "text-[var(--text-body)] hover:text-[var(--text-ice)]"
                              : "text-[#0B0C10] hover:text-[var(--hero-light-hover)]"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="font-mono text-[10px] opacity-70">
                            {String(idx + 1).padStart(2, "0")}
                          </span>
                          <span className="truncate font-mono text-xs">
                            <CipherText text={track.title} />
                          </span>
                        </div>
                        <span className="shrink-0 font-sans text-[10px] opacity-70">
                          {track.artist}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
