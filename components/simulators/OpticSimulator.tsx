"use client";

import { Cpu, Gauge } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import {
  useElementInView,
  usePrefersReducedMotion,
} from "@/components/simulators/useSimulatorHooks";
import { useSystem } from "@/context/SystemContext";

type PrecisionKey = "FP32" | "FP16" | "INT8";

type PrecisionProfile = {
  key: PrecisionKey;
  title: string;
  targetFps: number;
  intervalMs: number;
  vramGb: number;
  latencyMs: number;
  mapPct: number;
  mapDelta: string;
};

const PROFILES: Record<PrecisionKey, PrecisionProfile> = {
  FP32: {
    key: "FP32",
    title: "FP32 (PyTorch Baseline)",
    targetFps: 14,
    intervalMs: 71.4,
    vramGb: 3.84,
    latencyMs: 71.4,
    mapPct: 91.4,
    mapDelta: "Baseline",
  },
  FP16: {
    key: "FP16",
    title: "FP16 (Half Precision)",
    targetFps: 38,
    intervalMs: 26.3,
    vramGb: 1.98,
    latencyMs: 26.3,
    mapPct: 91.1,
    mapDelta: "-0.3%",
  },
  INT8: {
    key: "INT8",
    title: "INT8 (TensorRT Calibrated)",
    targetFps: 63,
    intervalMs: 15.6,
    vramGb: 1.06,
    latencyMs: 15.6,
    mapPct: 90.6,
    mapDelta: "-0.8%",
  },
};

type MovingTarget = {
  id: string;
  label: string;
  conf: string;
  baseX: number;
  baseY: number;
  ampX: number;
  ampY: number;
  freqX: number;
  freqY: number;
  w: number;
  h: number;
  kind: "circle" | "hex" | "rect";
};

const TARGETS: readonly MovingTarget[] = [
  {
    id: "t1",
    label: "DEFECT_A",
    conf: "0.94",
    baseX: 210,
    baseY: 145,
    ampX: 125,
    ampY: 58,
    freqX: 1.35,
    freqY: 0.9,
    w: 76,
    h: 64,
    kind: "rect",
  },
  {
    id: "t2",
    label: "TARGET_02",
    conf: "0.97",
    baseX: 460,
    baseY: 165,
    ampX: 165,
    ampY: 72,
    freqX: 1.15,
    freqY: 1.45,
    w: 84,
    h: 70,
    kind: "circle",
  },
  {
    id: "t3",
    label: "ANOMALY",
    conf: "0.89",
    baseX: 690,
    baseY: 155,
    ampX: 115,
    ampY: 68,
    freqX: 1.55,
    freqY: 1.1,
    w: 72,
    h: 68,
    kind: "hex",
  },
];

const LOGICAL_WIDTH = 880;
const LOGICAL_HEIGHT = 340;

export function OpticSimulator(): ReactNode {
  const { telemetryRef } = useSystem();
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fpsReadoutRef = useRef<HTMLSpanElement>(null);
  const latencyReadoutRef = useRef<HTMLSpanElement>(null);

  const [precision, setPrecision] = useState<PrecisionKey>("INT8");
  const isInView = useElementInView(containerRef);
  const prefersReducedMotion = usePrefersReducedMotion();

  const profile = PROFILES[precision];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = LOGICAL_WIDTH * dpr;
    canvas.height = LOGICAL_HEIGHT * dpr;

    const activeProfile = PROFILES[precision];
    let rafId = 0;
    const startTime = performance.now();
    let lastInferenceTime = -9999;

    // Sampled bounding-box positions updated ONLY at the active precision inference cadence
    const detectedBoxes = TARGETS.map((target) => ({
      x: target.baseX,
      y: target.baseY,
      vx: 0,
      vy: 0,
    }));

    const renderFrame = (now: number) => {
      const t = prefersReducedMotion ? 0 : (now - startTime) * 0.001;

      // Update live physical object positions every frame (~60Hz)
      const worldPositions = TARGETS.map((tg) => {
        const x = tg.baseX + Math.sin(t * tg.freqX) * tg.ampX;
        const y = tg.baseY + Math.cos(t * tg.freqY) * tg.ampY;
        const vx = Math.cos(t * tg.freqX) * tg.ampX * tg.freqX;
        const vy = -Math.sin(t * tg.freqY) * tg.ampY * tg.freqY;
        return { x, y, vx, vy };
      });

      // Only refresh bounding boxes at the simulated precision inference interval
      const elapsedSinceInfer = now - lastInferenceTime;
      if (
        lastInferenceTime < 0 ||
        elapsedSinceInfer >= activeProfile.intervalMs ||
        activeProfile.key === "INT8"
      ) {
        lastInferenceTime = now;
        worldPositions.forEach((wp, idx) => {
          detectedBoxes[idx] = { ...wp };
        });

        // Update DOM refs directly (zero React re-renders per frame)
        const jitter =
          activeProfile.key === "INT8"
            ? Math.round(62 + (Math.sin(t * 7) * 0.5 + 0.5) * 2)
            : activeProfile.key === "FP16"
              ? Math.round(37 + (Math.sin(t * 5) * 0.5 + 0.5) * 2)
              : Math.round(13 + (Math.sin(t * 4) * 0.5 + 0.5) * 2);

        if (fpsReadoutRef.current) {
          fpsReadoutRef.current.textContent = `${jitter} FPS`;
        }
        if (latencyReadoutRef.current) {
          const latJitter =
            activeProfile.latencyMs +
            (activeProfile.key === "INT8" ? Math.sin(t * 6) * 0.4 : 0);
          latencyReadoutRef.current.textContent = `${latJitter.toFixed(1)} ms`;
        }
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      // Framed dark void sensor feed backdrop (preserved in Daylight mode)
      const activeTheme = telemetryRef.current.theme;
      const [ar, ag, ab] = activeTheme.accentRgb;
      const boxColorForPrecision =
        activeProfile.key === "INT8"
          ? activeTheme.accent
          : activeProfile.key === "FP16"
            ? activeTheme.id === "crimson"
              ? "#E4E4E7"
              : "#F4F6FA"
            : "#FBBF24";

      ctx.fillStyle = activeTheme.voidBg;
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

      // Industrial grid
      ctx.strokeStyle = "rgba(244, 246, 250, 0.05)";
      ctx.lineWidth = 1;
      for (let gx = 0; gx <= LOGICAL_WIDTH; gx += 44) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, LOGICAL_HEIGHT);
        ctx.stroke();
      }
      for (let gy = 0; gy <= LOGICAL_HEIGHT; gy += 44) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(LOGICAL_WIDTH, gy);
        ctx.stroke();
      }

      // Subtle moving sensor targets (physical reality at 60Hz)
      TARGETS.forEach((tg, idx) => {
        const wp = worldPositions[idx];
        ctx.save();
        ctx.translate(wp.x, wp.y);

        ctx.strokeStyle = "rgba(244, 246, 250, 0.85)";
        ctx.fillStyle = "rgba(244, 246, 250, 0.12)";
        ctx.lineWidth = 1.8;

        if (tg.kind === "circle") {
          ctx.beginPath();
          ctx.arc(0, 0, 20, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (tg.kind === "hex") {
          ctx.beginPath();
          for (let s = 0; s < 6; s++) {
            const ang = (s * Math.PI) / 3 + t * 0.6;
            const px = Math.cos(ang) * 21;
            const py = Math.sin(ang) * 21;
            if (s === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.rotate(t * 0.45);
          ctx.fillRect(-18, -14, 36, 28);
          ctx.strokeRect(-18, -14, 36, 28);
        }
        ctx.restore();
      });

      // Detected bounding boxes & velocity vectors (updated at inference FPS)
      TARGETS.forEach((tg, idx) => {
        const det = detectedBoxes[idx];
        const bx = det.x - tg.w * 0.5;
        const by = det.y - tg.h * 0.5;

        // Velocity vector arrow
        ctx.beginPath();
        ctx.moveTo(det.x, det.y);
        ctx.lineTo(det.x + det.vx * 0.16, det.y + det.vy * 0.16);
        ctx.strokeStyle = boxColorForPrecision;
        ctx.lineWidth = 1.4;
        ctx.stroke();

        // Corner brackets + box outline
        ctx.strokeStyle = boxColorForPrecision;
        ctx.lineWidth = 1.7;
        ctx.strokeRect(bx, by, tg.w, tg.h);

        // Confidence pill header
        const label = `${tg.label} ${tg.conf}`;
        ctx.font = "600 10px monospace";
        const textW = ctx.measureText(label).width + 10;
        ctx.fillStyle = "rgba(11, 12, 16, 0.9)";
        ctx.fillRect(bx, by - 18, textW, 16);
        ctx.fillStyle = boxColorForPrecision;
        ctx.fillText(label, bx + 5, by - 6);
      });

      // Horizontal sensor scanline sweep
      if (!prefersReducedMotion) {
        const scanY = ((t * 90) % (LOGICAL_HEIGHT + 40)) - 20;
        const scanGrad = ctx.createLinearGradient(0, scanY - 12, 0, scanY + 12);
        scanGrad.addColorStop(0, `rgba(${ar}, ${ag}, ${ab}, 0)`);
        scanGrad.addColorStop(0.5, `rgba(${ar}, ${ag}, ${ab}, 0.14)`);
        scanGrad.addColorStop(1, `rgba(${ar}, ${ag}, ${ab}, 0)`);
        ctx.fillStyle = scanGrad;
        ctx.fillRect(0, scanY - 12, LOGICAL_WIDTH, 24);
      }

      ctx.restore();

      if (isInView && !prefersReducedMotion) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [isInView, precision, prefersReducedMotion, telemetryRef]);

  return (
    <div className="flex flex-col gap-5">
      {/* Precision Selector Pills + Live Frame Telemetry */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Quantization precision selector"
          className="inline-flex flex-wrap gap-1.5 rounded-2xl border border-[var(--border-chrome-strong)] bg-[var(--bg-obsidian)]/80 p-1.5"
        >
          {(["FP32", "FP16", "INT8"] as const).map((key) => {
            const active = precision === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setPrecision(key)}
                className={`rounded-xl px-4 py-1.5 font-mono text-xs font-medium tracking-[0.14em] uppercase transition-colors ${
                  active
                    ? "border border-[var(--accent)]/65 bg-[var(--accent)]/18 text-[var(--accent)]"
                    : "border border-transparent text-[var(--text-slate)] hover:text-[var(--text-ice)]"
                }`}
              >
                {key}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-4 font-mono text-xs tabular-nums">
          <span className="inline-flex items-center gap-1.5 text-[var(--text-ice)]">
            <Gauge className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span ref={fpsReadoutRef}>{profile.targetFps} FPS</span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-[var(--text-slate)]">
            <Cpu className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span ref={latencyReadoutRef}>{profile.latencyMs.toFixed(1)} ms</span>
          </span>
        </div>
      </div>

      {/* Synthetic Vision Sensor Viewport (Dark Framed Hardware Monitor) */}
      <div
        ref={containerRef}
        className="relative aspect-[880/340] w-full overflow-hidden rounded-2xl border border-[var(--border-chrome-strong)] bg-[var(--bg-void)]"
      >
        <canvas ref={canvasRef} className="block h-full w-full" />

        <div className="pointer-events-none absolute top-3 left-3 rounded-lg border border-white/15 bg-[#08090D]/85 px-3 py-1 font-mono text-[10px] tracking-[0.14em] text-[#F4F6FA] uppercase backdrop-blur-sm">
          ENGINE: {profile.title}
        </div>
      </div>

      {/* Live Quantization Telemetry Bars */}
      <div className="grid grid-cols-1 gap-4 rounded-2xl border border-[var(--border-chrome)] bg-[var(--bg-obsidian)]/65 p-4 md:grid-cols-3">
        {/* Throughput (FPS) */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between font-mono text-[11px] tabular-nums">
            <span className="text-[var(--text-slate)]">THROUGHPUT</span>
            <span className="font-semibold text-[var(--accent)]">
              {profile.key === "INT8" ? "60+ FPS (63)" : `~${profile.targetFps} FPS`}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-track)]">
            <div
              className="h-full rounded-full bg-[var(--accent)] transition-all duration-500"
              style={{ width: `${Math.min(100, (profile.targetFps / 65) * 100)}%` }}
            />
          </div>
        </div>

        {/* VRAM Footprint */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between font-mono text-[11px] tabular-nums">
            <span className="text-[var(--text-slate)]">VRAM FOOTPRINT</span>
            <span className="font-semibold text-[var(--text-ice)]">
              {profile.vramGb.toFixed(2)} GB
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-track)]">
            <div
              className="h-full rounded-full bg-[var(--text-ice)] transition-all duration-500"
              style={{ width: `${(profile.vramGb / 4.0) * 100}%` }}
            />
          </div>
        </div>

        {/* Accuracy Retention */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between font-mono text-[11px] tabular-nums">
            <span className="text-[var(--text-slate)]">mAP@0.5 RETENTION</span>
            <span className="font-semibold text-[var(--accent)]">
              {profile.mapPct.toFixed(1)}% ({profile.mapDelta})
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-track)]">
            <div
              className="h-full rounded-full bg-[var(--accent)]/80 transition-all duration-500"
              style={{ width: `${profile.mapPct}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
