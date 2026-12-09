"use client";

import { CalendarClock, HeartHandshake, Pause, Play, RotateCcw, Send } from "lucide-react";
import { type FormEvent, type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import {
  useElementInView,
  usePrefersReducedMotion,
} from "@/components/simulators/useSimulatorHooks";
import { useSystem } from "@/context/SystemContext";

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
  { score: number; color?: string; reply: string }
> = {
  Calm: {
    score: 90,
    color: "#86EFAC",
    reply:
      "It is wonderful to hear you are feeling grounded today. Anchor this steadiness with a brief gratitude note or save a reflective check-in for busy exam weeks ahead.",
  },
  Stressed: {
    score: 56,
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
    color: "#FBBF24",
    reply:
      "When everything feels loud at once, pausing is an act of care, not falling behind. Take one slow exhale with me, and if you want human support, Dr. Ananya Sharma has an open slot today.",
  },
};

export function SanctuarySimulator(): ReactNode {
  const { telemetryRef, themeConfig } = useSystem();
  const [ar, ag, ab] = themeConfig.accentRgb;
  const containerRef = useRef<HTMLDivElement>(null);
  const waveCanvasRef = useRef<HTMLCanvasElement>(null);
  const orbRef = useRef<HTMLDivElement>(null);
  const countdownRef = useRef<HTMLSpanElement>(null);

  const [mode, setMode] = useState<SanctuaryTab>("breathing");
  const [isRunning, setIsRunning] = useState(false);
  const [phase, setPhase] = useState<BreathPhase>("READY");
  const [cycles, setCycles] = useState(0);

  // Mood Tab State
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

  // 4-7-8 Orb & Calm Sine-Wave rAF Loop (paused offscreen via IntersectionObserver)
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
          orbScale = 1.12 + (prefersReducedMotion ? 0 : Math.sin(cyclePos * 2.5) * 0.025);
        } else {
          nextPhase = "EXHALE";
          remaining = 19 - cyclePos;
          const p = (cyclePos - 11) / 8;
          orbScale = 1.12 - (1.12 - 0.7) * (1 - Math.cos(p * Math.PI)) * 0.5;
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

      // Draw gentle sine rhythm canvas
      if (ctx) {
        if (!prefersReducedMotion) {
          waveTime += dt * (isRunning ? 1.8 : 0.7);
        }
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        ctx.save();
        ctx.scale(dpr, dpr);
        ctx.clearRect(0, 0, logicalW, logicalH);

        const [tr, tg, tb] = telemetryRef.current.theme.accentRgb;
        const colors = [
          { amp: 14, freq: 0.018, speed: 1.0, stroke: "rgba(134, 239, 172, 0.55)" },
          { amp: 10, freq: 0.024, speed: 1.4, stroke: "rgba(196, 181, 253, 0.45)" },
          { amp: 18, freq: 0.012, speed: 0.8, stroke: `rgba(${tr}, ${tg}, ${tb}, 0.55)` },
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
  }, [isInView, isRunning, mode, prefersReducedMotion, telemetryRef]);

  const handleResetBreathing = () => {
    setIsRunning(false);
    elapsedSecRef.current = 0;
    lastPhaseRef.current = "READY";
    setPhase("READY");
    setCycles(0);
    if (countdownRef.current) {
      countdownRef.current.textContent = "4.0s";
    }
    if (orbRef.current) {
      orbRef.current.style.transform = "scale(0.82)";
    }
  };

  const handleLogMood = (e: FormEvent) => {
    e.preventDefault();
    const meta = MOOD_META[selectedMood];
    const nextIdx = history.length + 1;
    const nextEntry: MoodPoint = {
      dayLabel: `D${String(nextIdx).padStart(2, "0")}`,
      mood: selectedMood,
      score: meta.score,
      note: moodNote.trim() || undefined,
    };

    setHistory((prev) => [...prev.slice(-13), nextEntry]);
    setMoodNote("");
    setIsTypingAi(true);

    if (aiTimerRef.current !== null) {
      window.clearTimeout(aiTimerRef.current);
    }
    aiTimerRef.current = window.setTimeout(
      () => {
        setIsTypingAi(false);
        setAiResponse({
          mood: selectedMood,
          message: meta.reply,
        });
      },
      prefersReducedMotion ? 0 : 450
    );
  };

  const chartGeometry = useMemo(() => {
    const w = 520;
    const h = 150;
    const padX = 18;
    const padY = 18;
    const pts = history.map((item, idx) => {
      const x =
        history.length > 1
          ? padX + (idx / (history.length - 1)) * (w - padX * 2)
          : w * 0.5;
      const y = h - padY - (item.score / 100) * (h - padY * 2);
      return { ...item, x, y };
    });

    const polyline = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
    const areaPath =
      pts.length > 0
        ? `M ${pts[0].x.toFixed(1)} ${h - padY} ` +
          pts.map((p) => `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ") +
          ` L ${pts[pts.length - 1].x.toFixed(1)} ${h - padY} Z`
        : "";

    const avgScore =
      history.length > 0
        ? Math.round(
            history.reduce((sum, p) => sum + p.score, 0) / history.length
          )
        : 0;

    return { w, h, pts, polyline, areaPath, avgScore };
  }, [history]);

  return (
    <div ref={containerRef} className="flex flex-col gap-5">
      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Sanctuary simulator modes"
          className="inline-flex rounded-2xl border border-[var(--border-chrome-strong)] bg-[var(--bg-obsidian)]/80 p-1.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === "breathing"}
            onClick={() => setMode("breathing")}
            className={`rounded-xl px-4 py-1.5 font-mono text-xs tracking-[0.12em] uppercase transition-colors ${
              mode === "breathing"
                ? "border border-[var(--accent)]/60 bg-[var(--accent)]/14 text-[var(--accent)]"
                : "border border-transparent text-[var(--text-slate)] hover:text-[var(--text-ice)]"
            }`}
          >
            4-7-8 Breathing Engine
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "mood"}
            onClick={() => setMode("mood")}
            className={`rounded-xl px-4 py-1.5 font-mono text-xs tracking-[0.12em] uppercase transition-colors ${
              mode === "mood"
                ? "border border-[var(--accent)]/60 bg-[var(--accent)]/14 text-[var(--accent)]"
                : "border border-transparent text-[var(--text-slate)] hover:text-[var(--text-ice)]"
            }`}
          >
            Mood-AI &amp; Counsellor Match
          </button>
        </div>

        <span className="font-mono text-[11px] tracking-[0.14em] text-[var(--text-slate)] uppercase">
          Sage · Lavender · Framed Monitor
        </span>
      </div>

      {/* Mode 1: 4-7-8 Guided Breathing (Framed Dark Hardware Viewport) */}
      {mode === "breathing" && (
        <div className="flex flex-col items-center gap-6 rounded-2xl border border-[var(--border-chrome-strong)] bg-[var(--bg-void)] p-6 sm:p-8">
          <div className="flex w-full flex-wrap items-center justify-between gap-2 font-mono text-xs tabular-nums">
            <span className="text-[#86EFAC]">CADENCE // 4S INHALE · 7S HOLD · 8S EXHALE</span>
            <span className="text-[#C4B5FD]">CYCLES COMPLETED: {cycles}</span>
          </div>

          {/* Interactive Orb */}
          <div className="relative flex h-48 w-48 items-center justify-center">
            <div
              className="absolute inset-0 rounded-full border border-[#C4B5FD]/25"
              style={{
                boxShadow:
                  phase === "HOLD"
                    ? "0 0 38px rgba(196, 181, 253, 0.28)"
                    : "0 0 28px rgba(134, 239, 172, 0.16)",
              }}
            />
            <div
              ref={orbRef}
              className="flex h-36 w-36 flex-col items-center justify-center rounded-full border border-[#86EFAC]/55 transition-colors duration-500"
              style={{
                background:
                  phase === "HOLD"
                    ? `radial-gradient(circle, rgba(196,181,253,0.34) 0%, rgba(${ar},${ag},${ab},0.14) 68%, transparent 100%)`
                    : `radial-gradient(circle, rgba(134,239,172,0.32) 0%, rgba(${ar},${ag},${ab},0.14) 68%, transparent 100%)`,
              }}
            >
              <span className="font-mono text-[11px] tracking-[0.2em] text-[#F4F6FA]">
                {phase}
              </span>
              <span
                ref={countdownRef}
                className="font-display text-3xl font-semibold tabular-nums text-[#F4F6FA]"
              >
                4.0s
              </span>
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsRunning((r) => !r)}
              className="inline-flex items-center gap-2 rounded-full border border-[#86EFAC]/55 bg-[#86EFAC]/12 px-5 py-2 font-mono text-xs font-medium tracking-[0.14em] text-[#F4F6FA] uppercase transition-colors hover:border-[#86EFAC] hover:bg-[#86EFAC]/22"
            >
              {isRunning ? (
                <>
                  <Pause className="h-3.5 w-3.5 text-[#86EFAC]" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 text-[#86EFAC]" />
                  <span>Start Breathing</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleResetBreathing}
              className="inline-flex items-center gap-1.5 rounded-full border border-[rgba(244,246,250,0.14)] px-4 py-2 font-mono text-xs tracking-[0.14em] text-[#8E95A5] uppercase transition-colors hover:border-[var(--accent)]/60 hover:text-[#F4F6FA]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          </div>

          {/* Calm Rhythm Sine Wave */}
          <div className="w-full overflow-hidden rounded-xl border border-[rgba(244,246,250,0.06)] bg-[#0B0C10]/80 py-1">
            <canvas ref={waveCanvasRef} className="block h-[72px] w-full" />
          </div>
        </div>
      )}

      {/* Mode 2: Mood Logger + 14-Day SVG Area Chart + AI & Counsellor Triage (Framed Dark Hardware Viewport) */}
      {mode === "mood" && (
        <div className="grid grid-cols-1 gap-5 rounded-2xl border border-[var(--border-chrome-strong)] bg-[var(--bg-void)] p-4 sm:p-5 lg:grid-cols-12">
          {/* Left: Mood Logger + 14-Day Chart */}
          <div className="flex flex-col gap-4 rounded-2xl border border-[rgba(244,246,250,0.1)] bg-[#0B0C10]/85 p-5 lg:col-span-7">
            <form onSubmit={handleLogMood} className="flex flex-col gap-3">
              <span className="font-mono text-[11px] tracking-[0.16em] text-[#86EFAC] uppercase">
                How are you feeling right now?
              </span>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(MOOD_META) as MoodKind[]).map((m) => {
                  const active = selectedMood === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setSelectedMood(m)}
                      className={`rounded-full border px-3.5 py-1.5 font-mono text-xs transition-colors ${
                        active
                          ? "border-[#86EFAC] bg-[#86EFAC]/15 text-[#F4F6FA]"
                          : "border-[rgba(244,246,250,0.12)] bg-[#16181F]/60 text-[#8E95A5] hover:text-[#F4F6FA]"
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
                  className="flex-1 rounded-xl border border-[rgba(244,246,250,0.12)] bg-[#16181F]/70 px-3.5 py-2 font-sans text-xs text-[#F4F6FA] placeholder:text-[#8E95A5]/70 focus:border-[#86EFAC]/60 focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#86EFAC]/55 bg-[#86EFAC]/14 px-4 py-2 font-mono text-xs font-medium text-[#F4F6FA] uppercase transition-colors hover:border-[#86EFAC] hover:bg-[#86EFAC]/24"
                >
                  <Send className="h-3.5 w-3.5 text-[#86EFAC]" />
                  <span>Log Mood</span>
                </button>
              </div>
            </form>

            {/* 14-Day Emotional Rhythm SVG Area Chart */}
            <div className="mt-1 rounded-xl border border-[rgba(244,246,250,0.08)] bg-[#08090D]/80 p-3.5">
              <div className="mb-2 flex items-center justify-between font-mono text-[10px] tracking-[0.14em] tabular-nums">
                <span className="text-[#8E95A5] uppercase">
                  14-Day Emotional Rhythm ({chartGeometry.pts.length} Check-ins)
                </span>
                <span className="text-[#86EFAC]">
                  AVG WELLNESS: {chartGeometry.avgScore}/100
                </span>
              </div>

              <svg
                viewBox={`0 0 ${chartGeometry.w} ${chartGeometry.h}`}
                className="h-auto w-full"
                role="img"
                aria-label="14-day emotional rhythm chart"
              >
                <defs>
                  <linearGradient id="sanctuary-area-grad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#86EFAC" stopOpacity="0.34" />
                    <stop offset="100%" stopColor="#86EFAC" stopOpacity="0.02" />
                  </linearGradient>
                </defs>
                <path d={chartGeometry.areaPath} fill="url(#sanctuary-area-grad)" />
                <polyline
                  fill="none"
                  stroke="#86EFAC"
                  strokeWidth="2"
                  points={chartGeometry.polyline}
                />
                {chartGeometry.pts.map((pt, idx) => (
                  <circle
                    key={`${pt.dayLabel}-${idx}`}
                    cx={pt.x}
                    cy={pt.y}
                    r={idx === chartGeometry.pts.length - 1 ? 4.5 : 3}
                    fill={
                      pt.mood === "Stressed"
                        ? themeConfig.accent
                        : (MOOD_META[pt.mood].color ?? themeConfig.accent)
                    }
                    stroke="#0B0C10"
                    strokeWidth="1.2"
                  />
                ))}
              </svg>
            </div>
          </div>

          {/* Right: Sanctuary AI Companion + Counsellor Match */}
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[rgba(244,246,250,0.1)] bg-[#0B0C10]/85 p-5 lg:col-span-5">
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] tracking-[0.16em] text-[#C4B5FD] uppercase">
                  Sanctuary AI Companion
                </span>
                <HeartHandshake className="h-4 w-4 text-[#C4B5FD]" />
              </div>

              <div className="min-h-[104px] rounded-xl border border-[rgba(196,181,253,0.2)] bg-[#16181F]/70 p-4">
                {isTypingAi ? (
                  <span className="font-mono text-xs text-[#C4B5FD]">
                    Sanctuary AI is reflecting...
                  </span>
                ) : aiResponse ? (
                  <div className="flex flex-col gap-1.5">
                    <span className="font-mono text-[10px] tracking-[0.14em] text-[#86EFAC] uppercase">
                      Triage Mode // {aiResponse.mood}
                    </span>
                    <p className="font-sans text-xs leading-relaxed text-[#F4F6FA] sm:text-sm">
                      {aiResponse.message}
                    </p>
                  </div>
                ) : (
                  <p className="font-sans text-xs leading-relaxed text-[#8E95A5] sm:text-sm">
                    Select how you feel and tap <strong className="text-[#F4F6FA]">Log Mood</strong> to update your 14-day emotional rhythm and preview a calm, empathetic AI check-in.
                  </p>
                )}
              </div>
            </div>

            {/* Matched Counsellor Slot Preview */}
            <div
              className="flex flex-col gap-2 rounded-xl border bg-[#16181F]/80 p-4"
              style={{ borderColor: `rgba(${ar}, ${ag}, ${ab}, 0.28)` }}
            >
              <div className="flex items-center justify-between">
                <span
                  className="font-mono text-[10px] tracking-[0.16em] uppercase"
                  style={{ color: themeConfig.accent }}
                >
                  Verified Counsellor Match
                </span>
                <CalendarClock
                  className="h-3.5 w-3.5"
                  style={{ color: themeConfig.accent }}
                />
              </div>
              <p className="font-display text-sm font-semibold text-[#F4F6FA]">
                Dr. Ananya Sharma
              </p>
              <p className="font-mono text-[11px] text-[#8E95A5]">
                Student Anxiety &amp; Stress · Next Slot: Today 6:00 PM
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
