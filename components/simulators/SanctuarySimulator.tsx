"use client";

import { CalendarClock, HeartHandshake, Pause, Play, RotateCcw, Send } from "lucide-react";
import { type FormEvent, type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { BenchLed, EngravedLabel } from "@/components/bench/BenchPrimitives";
import {
  useElementInView,
  usePrefersReducedMotion,
} from "@/components/simulators/useSimulatorHooks";

type SanctuaryTab = "breathing" | "mood";
type BreathPhase = "READY" | "INHALE" | "HOLD" | "EXHALE";
type MoodKind = "Calm" | "Stressed" | "Anxious" | "Overwhelmed";

type MoodPoint = {
  dayLabel: string;
  mood: MoodKind;
  score: number;
  note?: string;
};

const TOTAL_CYCLE_SEC = 19; // 4s Inhale + 7s Hold + 8s Exhale

const INITIAL_MOOD_HISTORY: readonly MoodPoint[] = [
  { dayLabel: "D01", mood: "Calm", score: 82 },
  { dayLabel: "D02", mood: "Calm", score: 78 },
  { dayLabel: "D03", mood: "Stressed", score: 58 },
  { dayLabel: "D04", mood: "Anxious", score: 46 },
  { dayLabel: "D05", mood: "Calm", score: 74 },
  { dayLabel: "D06", mood: "Calm", score: 86 },
  { dayLabel: "D07", mood: "Stressed", score: 60 },
  { dayLabel: "D08", mood: "Overwhelmed", score: 34 },
  { dayLabel: "D09", mood: "Anxious", score: 48 },
  { dayLabel: "D10", mood: "Stressed", score: 62 },
  { dayLabel: "D11", mood: "Calm", score: 79 },
  { dayLabel: "D12", mood: "Calm", score: 84 },
  { dayLabel: "D13", mood: "Calm", score: 88 },
];

const MOOD_META: Record<
  MoodKind,
  { score: number; color: string; reply: string }
> = {
  Calm: {
    score: 90,
    color: "#9AF0C8",
    reply:
      "It is wonderful to hear you are feeling grounded today. Anchor this steadiness with a brief gratitude note or save a reflective check-in for busy exam weeks ahead.",
  },
  Stressed: {
    score: 56,
    color: "#FFB35C",
    reply:
      "Academic and deadline pressure builds quietly. Let us break today down into one small 20-minute focus block and pair it with two rounds of 4-7-8 breathing to lower cortisol.",
  },
  Anxious: {
    score: 44,
    color: "#C4B5FD",
    reply:
      "I hear how unsettling that racing thought loop can feel right now. You do not have to solve the entire week tonight—notice five steady things around you, and let us talk through one piece at a time.",
  },
  Overwhelmed: {
    score: 28,
    color: "#FF4D00",
    reply:
      "When everything feels loud at once, pausing is an act of care, not falling behind. Take one slow exhale with me, and if you want human support, Dr. Ananya Sharma has an open slot today.",
  },
};

export function SanctuarySimulator(): ReactNode {
  const containerRef = useRef<HTMLDivElement>(null);
  const waveCanvasRef = useRef<HTMLCanvasElement>(null);
  const orbRef = useRef<HTMLDivElement>(null);
  const countdownRef = useRef<HTMLSpanElement>(null);

  const [mode, setMode] = useState<SanctuaryTab>("breathing");
  const [isRunning, setIsRunning] = useState(false);
  const [phase, setPhase] = useState<BreathPhase>("READY");
  const [cycles, setCycles] = useState(0);

  const [selectedMood, setSelectedMood] = useState<MoodKind>("Stressed");
  const [moodNote, setMoodNote] = useState("");
  const [history, setHistory] = useState<MoodPoint[]>([...INITIAL_MOOD_HISTORY]);
  const [isTypingAi, setIsTypingAi] = useState(false);
  const [aiResponse, setAiResponse] = useState<{
    mood: MoodKind;
    message: string;
  } | null>(null);

  const elapsedSecRef = useRef(0);
  const lastPhaseRef = useRef<BreathPhase>("READY");
  const aiTimerRef = useRef<number | null>(null);

  const isInView = useElementInView(containerRef);
  const prefersReducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    return () => {
      if (aiTimerRef.current !== null) {
        window.clearTimeout(aiTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (mode !== "breathing") return;

    const canvas = waveCanvasRef.current;
    const ctx = canvas?.getContext("2d") ?? null;
    const logicalW = 720;
    const logicalH = 72;

    if (canvas && ctx) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = logicalW * dpr;
      canvas.height = logicalH * dpr;
    }

    let rafId = 0;
    let lastTime = performance.now();
    let waveTime = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;

      if (isRunning) {
        elapsedSecRef.current += dt;
        const completedCycles = Math.floor(
          elapsedSecRef.current / TOTAL_CYCLE_SEC
        );
        const cyclePos = elapsedSecRef.current % TOTAL_CYCLE_SEC;

        let nextPhase: BreathPhase = "INHALE";
        let remaining = 4 - cyclePos;
        let orbScale = 0.7;

        if (cyclePos < 4) {
          nextPhase = "INHALE";
          remaining = 4 - cyclePos;
          const p = cyclePos / 4;
          orbScale = 0.7 + (1.12 - 0.7) * (1 - Math.cos(p * Math.PI)) * 0.5;
        } else if (cyclePos < 11) {
          nextPhase = "HOLD";
          remaining = 11 - cyclePos;
          orbScale =
            1.12 +
            (prefersReducedMotion ? 0 : Math.sin(cyclePos * 2.5) * 0.025);
        } else {
          nextPhase = "EXHALE";
          remaining = 19 - cyclePos;
          const p = (cyclePos - 11) / 8;
          orbScale =
            1.12 - (1.12 - 0.7) * (1 - Math.cos(p * Math.PI)) * 0.5;
        }

        if (orbRef.current) {
          orbRef.current.style.transform = `scale(${orbScale.toFixed(3)})`;
        }
        if (countdownRef.current) {
          countdownRef.current.textContent = `${Math.max(0.1, remaining).toFixed(1)}s`;
        }

        if (lastPhaseRef.current !== nextPhase) {
          lastPhaseRef.current = nextPhase;
          setPhase(nextPhase);
        }
        setCycles((prev) => (prev !== completedCycles ? completedCycles : prev));
      } else {
        if (orbRef.current) {
          orbRef.current.style.transform = "scale(0.82)";
        }
      }

      if (ctx) {
        if (!prefersReducedMotion) {
          waveTime += dt * (isRunning ? 1.8 : 0.7);
        }
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        ctx.save();
        ctx.scale(dpr, dpr);
        ctx.clearRect(0, 0, logicalW, logicalH);

        const colors = [
          { amp: 14, freq: 0.018, speed: 1.0, stroke: "rgba(154, 240, 200, 0.65)" },
          { amp: 10, freq: 0.024, speed: 1.4, stroke: "rgba(255, 179, 92, 0.45)" },
          { amp: 18, freq: 0.012, speed: 0.8, stroke: "rgba(255, 77, 0, 0.42)" },
        ];

        for (const w of colors) {
          ctx.beginPath();
          for (let x = 0; x <= logicalW; x += 6) {
            const y =
              logicalH * 0.5 +
              Math.sin(x * w.freq + waveTime * w.speed) *
                w.amp *
                (isRunning ? 1 : 0.55);
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = w.stroke;
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
        ctx.restore();
      }

      if (isInView && !prefersReducedMotion) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isInView, isRunning, mode, prefersReducedMotion]);

  const handleResetBreathing = () => {
    setIsRunning(false);
    elapsedSecRef.current = 0;
    lastPhaseRef.current = "READY";
    setPhase("READY");
    setCycles(0);
    if (countdownRef.current) {
      countdownRef.current.textContent = "4.0s";
    }
  };

  const handleLogMood = (e: FormEvent) => {
    e.preventDefault();
    const meta = MOOD_META[selectedMood];
    const nextDay = `D${String(history.length + 1).padStart(2, "0")}`;

    setHistory((prev) => [
      ...prev.slice(-13),
      {
        dayLabel: nextDay,
        mood: selectedMood,
        score: meta.score,
        note: moodNote.trim() || undefined,
      },
    ]);
    setMoodNote("");
    setIsTypingAi(true);

    if (aiTimerRef.current !== null) {
      window.clearTimeout(aiTimerRef.current);
    }

    if (prefersReducedMotion) {
      setIsTypingAi(false);
      setAiResponse({ mood: selectedMood, message: meta.reply });
      return;
    }

    aiTimerRef.current = window.setTimeout(() => {
      setIsTypingAi(false);
      setAiResponse({ mood: selectedMood, message: meta.reply });
    }, 320);
  };

  const chartGeometry = useMemo(() => {
    const w = 440;
    const h = 128;
    const padX = 16;
    const padY = 16;
    const spanX = w - padX * 2;
    const spanY = h - padY * 2;

    const pts = history.map((pt, i) => {
      const x =
        padX + (history.length > 1 ? (i / (history.length - 1)) * spanX : 0);
      const y = padY + ((100 - pt.score) / 100) * spanY;
      return { ...pt, x, y };
    });

    const polyline = pts
      .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
      .join(" ");
    const areaPath =
      pts.length > 1
        ? `M ${pts[0].x.toFixed(1)} ${h - padY} L ${pts
            .map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
            .join(" L ")} L ${pts[pts.length - 1].x.toFixed(1)} ${h - padY} Z`
        : "";

    const avgScore =
      history.length > 0
        ? Math.round(
            history.reduce((sum, p) => sum + p.score, 0) / history.length
          )
        : 0;

    return { w, h, pts, polyline, areaPath, avgScore };
  }, [history]);

  const moodsList = Object.keys(MOOD_META) as MoodKind[];
  const selectedMoodIdx = moodsList.indexOf(selectedMood);

  return (
    <div ref={containerRef} className="flex flex-col gap-4">
      {/* Hardware Control Strip: Mode Selector + Breathing Start Dial */}
      <div className="bench-surface-aluminum flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-3">
        <div
          role="tablist"
          aria-label="Sanctuary simulator modes"
          className="inline-flex rounded-lg bg-[#242528] p-1 shadow-inner"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === "breathing"}
            onClick={() => setMode("breathing")}
            className={`rounded-md px-3.5 py-1.5 font-mono text-[11px] font-semibold tracking-[0.12em] uppercase transition-colors ${
              mode === "breathing"
                ? "bg-[var(--bench-orange)] text-[var(--bench-ceramic)]"
                : "text-[#A8A69E] hover:text-[#FBFAF7]"
            }`}
          >
            4-7-8 Engine
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "mood"}
            onClick={() => setMode("mood")}
            className={`rounded-md px-3.5 py-1.5 font-mono text-[11px] font-semibold tracking-[0.12em] uppercase transition-colors ${
              mode === "mood"
                ? "bg-[var(--bench-orange)] text-[var(--bench-ceramic)]"
                : "text-[#A8A69E] hover:text-[#FBFAF7]"
            }`}
          >
            Mood Ring &amp; Triage
          </button>
        </div>

        <div className="flex items-center gap-3">
          <BenchLed
            tone={isRunning ? "sage" : mode === "mood" ? "amber" : "off"}
            label={isRunning ? phase : mode === "mood" ? "TRIAGE" : "READY"}
          />
          {mode === "breathing" && (
            <button
              type="button"
              onClick={() => setIsRunning((r) => !r)}
              aria-label={isRunning ? "Pause breathing dial" : "Start breathing dial"}
              className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-chrome-strong)] bg-[#242528] px-3 py-1.5 font-mono text-[10px] font-semibold tracking-[0.14em] text-[#FBFAF7] uppercase transition-colors hover:border-[var(--bench-orange)]"
            >
              {isRunning ? (
                <Pause className="h-3.5 w-3.5 text-[var(--bench-phosphor-sage)]" />
              ) : (
                <Play className="h-3.5 w-3.5 text-[var(--bench-orange)]" />
              )}
              <span>{isRunning ? "Pause Dial" : "Start Dial"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Mode 1: 4-7-8 Guided Breathing */}
      {mode === "breathing" && (
        <div className="bench-surface-carbon flex flex-col items-center gap-5 rounded-xl p-6">
          <div className="flex w-full flex-wrap items-center justify-between gap-2 font-mono text-xs tabular-nums">
            <span className="text-[var(--bench-phosphor-sage)]">
              CADENCE // 4S INHALE · 7S HOLD · 8S EXHALE
            </span>
            <span className="text-[var(--bench-phosphor-amber)]">
              CYCLES: {cycles}
            </span>
          </div>

          <div className="relative flex h-44 w-44 items-center justify-center">
            <div
              className="absolute inset-0 rounded-full border border-[var(--bench-phosphor-sage)]/30"
              style={{
                boxShadow:
                  phase === "HOLD"
                    ? "0 0 34px rgba(255, 179, 92, 0.25)"
                    : "0 0 28px rgba(154, 240, 200, 0.2)",
              }}
            />
            <div
              ref={orbRef}
              className="flex h-34 w-34 flex-col items-center justify-center rounded-full border border-[var(--bench-phosphor-sage)]/60 transition-colors duration-500"
              style={{
                background:
                  phase === "HOLD"
                    ? "radial-gradient(circle, rgba(255,179,92,0.32) 0%, rgba(154,240,200,0.14) 68%, transparent 100%)"
                    : "radial-gradient(circle, rgba(154,240,200,0.34) 0%, rgba(154,240,200,0.1) 68%, transparent 100%)",
              }}
            >
              <span className="font-mono text-[10px] tracking-[0.2em] text-[#FBFAF7]">
                {phase}
              </span>
              <span
                ref={countdownRef}
                className="font-display text-3xl font-semibold tabular-nums text-[#FBFAF7]"
              >
                4.0s
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsRunning((r) => !r)}
              className="inline-flex items-center gap-2 rounded-lg border border-[var(--bench-phosphor-sage)]/60 bg-[var(--bench-phosphor-sage)]/14 px-4 py-2 font-mono text-xs font-medium tracking-[0.14em] text-[#FBFAF7] uppercase transition-colors hover:bg-[var(--bench-phosphor-sage)]/24"
            >
              {isRunning ? (
                <>
                  <Pause className="h-3.5 w-3.5 text-[var(--bench-phosphor-sage)]" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 text-[var(--bench-phosphor-sage)]" />
                  <span>Engage Dial</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleResetBreathing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-4 py-2 font-mono text-xs tracking-[0.14em] text-[#A8A69E] uppercase transition-colors hover:border-[var(--bench-orange)] hover:text-[#FBFAF7]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          </div>

          <div className="w-full overflow-hidden rounded-lg border border-white/10 bg-black/35 py-1">
            <canvas ref={waveCanvasRef} className="block h-[72px] w-full" />
          </div>
        </div>
      )}

      {/* Mode 2: Mood Selector Ring + 14-Day Rhythm Chart + AI Triage */}
      {mode === "mood" && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Left: Physical Mood Selector Ring + Form + Chart */}
          <div className="bench-surface-carbon flex flex-col gap-4 rounded-xl p-5 lg:col-span-7">
            <form onSubmit={handleLogMood} className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <EngravedLabel className="!text-[var(--bench-phosphor-sage)] !shadow-none text-[10px]">
                  MOOD SELECTOR RING
                </EngravedLabel>
                <span className="font-mono text-[10px] text-[#9E9C94]">
                  DETENT {selectedMoodIdx + 1}/4 · {selectedMood.toUpperCase()}
                </span>
              </div>

              {/* Tactile Ring Selector */}
              <div className="flex flex-wrap items-center gap-2 rounded-lg border border-white/10 bg-black/30 p-2">
                <div
                  aria-hidden="true"
                  className="mr-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/25 bg-[#242528]"
                >
                  <span
                    className="h-3.5 w-0.5 origin-bottom rounded-full bg-[var(--bench-orange)] transition-transform duration-150"
                    style={{
                      transform: `rotate(${selectedMoodIdx * 90 - 45}deg)`,
                    }}
                  />
                </div>
                {moodsList.map((m) => {
                  const active = selectedMood === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setSelectedMood(m)}
                      className={`rounded-md border px-3 py-1.5 font-mono text-[11px] uppercase transition-colors ${
                        active
                          ? "border-[var(--bench-phosphor-sage)] bg-[var(--bench-phosphor-sage)]/18 text-[#FBFAF7]"
                          : "border-white/10 bg-white/5 text-[#A8A69E] hover:text-[#FBFAF7]"
                      }`}
                    >
                      {m}
                    </button>
                  );
                })}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={moodNote}
                  onChange={(e) => setMoodNote(e.target.value)}
                  placeholder="Optional reflection note..."
                  className="flex-1 rounded-lg border border-white/15 bg-black/35 px-3 py-2 font-sans text-xs text-[#FBFAF7] placeholder:text-[#9E9C94] focus:border-[var(--bench-phosphor-sage)] focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--bench-phosphor-sage)]/60 bg-[var(--bench-phosphor-sage)]/15 px-3.5 py-2 font-mono text-[11px] font-semibold text-[#FBFAF7] uppercase transition-colors hover:bg-[var(--bench-phosphor-sage)]/25"
                >
                  <Send className="h-3.5 w-3.5 text-[var(--bench-phosphor-sage)]" />
                  <span>Log</span>
                </button>
              </div>
            </form>

            {/* 14-Day Rhythm Chart */}
            <div className="rounded-lg border border-white/10 bg-black/35 p-3">
              <div className="mb-2 flex items-center justify-between font-mono text-[10px] tracking-[0.14em] tabular-nums">
                <span className="text-[#9E9C94] uppercase">
                  14-Day Rhythm ({chartGeometry.pts.length} Check-ins)
                </span>
                <span className="text-[var(--bench-phosphor-sage)]">
                  AVG: {chartGeometry.avgScore}/100
                </span>
              </div>

              <svg
                viewBox={`0 0 ${chartGeometry.w} ${chartGeometry.h}`}
                className="h-auto w-full"
                role="img"
                aria-label="14-day emotional rhythm chart"
              >
                <defs>
                  <linearGradient
                    id="sanctuary-bench-grad"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0%" stopColor="#9AF0C8" stopOpacity="0.34" />
                    <stop offset="100%" stopColor="#9AF0C8" stopOpacity="0.02" />
                  </linearGradient>
                </defs>
                <path
                  d={chartGeometry.areaPath}
                  fill="url(#sanctuary-bench-grad)"
                />
                <polyline
                  fill="none"
                  stroke="#9AF0C8"
                  strokeWidth="2"
                  points={chartGeometry.polyline}
                />
                {chartGeometry.pts.map((pt, idx) => (
                  <circle
                    key={`${pt.dayLabel}-${idx}`}
                    cx={pt.x}
                    cy={pt.y}
                    r={idx === chartGeometry.pts.length - 1 ? 4.5 : 3}
                    fill={MOOD_META[pt.mood].color}
                    stroke="#141517"
                    strokeWidth="1.2"
                  />
                ))}
              </svg>
            </div>
          </div>

          {/* Right: Companion Reply + Counsellor Slot */}
          <div className="bench-surface-carbon flex flex-col justify-between gap-4 rounded-xl p-5 lg:col-span-5">
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] tracking-[0.16em] text-[var(--bench-phosphor-amber)] uppercase">
                  Sanctuary AI Companion
                </span>
                <HeartHandshake className="h-4 w-4 text-[var(--bench-phosphor-sage)]" />
              </div>

              <div className="min-h-[104px] rounded-lg border border-white/10 bg-black/35 p-4">
                {isTypingAi ? (
                  <span className="font-mono text-xs text-[var(--bench-phosphor-sage)]">
                    Sanctuary AI is reflecting...
                  </span>
                ) : aiResponse ? (
                  <div className="flex flex-col gap-1.5">
                    <span className="font-mono text-[10px] tracking-[0.14em] text-[var(--bench-phosphor-sage)] uppercase">
                      Triage // {aiResponse.mood}
                    </span>
                    <p className="font-sans text-xs leading-relaxed text-[#FBFAF7] sm:text-sm">
                      {aiResponse.message}
                    </p>
                  </div>
                ) : (
                  <p className="font-sans text-xs leading-relaxed text-[#A8A69E] sm:text-sm">
                    Turn the mood ring and tap <strong className="text-[#FBFAF7]">Log</strong> to update your 14-day rhythm and receive a triage reflection.
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-1.5 rounded-lg border border-[var(--bench-orange)]/40 bg-black/35 p-3.5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] tracking-[0.16em] text-[var(--bench-orange)] uppercase">
                  Verified Counsellor Match
                </span>
                <CalendarClock className="h-3.5 w-3.5 text-[var(--bench-orange)]" />
              </div>
              <p className="font-display text-sm font-semibold text-[#FBFAF7]">
                Dr. Ananya Sharma
              </p>
              <p className="font-mono text-[11px] text-[#A8A69E]">
                Student Anxiety &amp; Stress · Today 6:00 PM
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
