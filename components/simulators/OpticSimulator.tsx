"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { BenchLed, EngravedLabel } from "@/components/bench/BenchPrimitives";
import {
  useElementInView,
  usePrefersReducedMotion,
} from "@/components/simulators/useSimulatorHooks";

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

function InstrumentGauge({
  label,
  valueText,
  ratio,
  toneColor,
}: {
  label: string;
  valueText: string;
  ratio: number;
  toneColor: string;
}): ReactNode {
  const r = 24;
  const circ = 2 * Math.PI * r;
  const arcLen = circ * 0.72;
  const clamped = Math.max(0.05, Math.min(1, ratio));
  const dashOffset = arcLen * (1 - clamped);

  return (
    <div className="bench-surface-carbon flex items-center gap-3 rounded-xl px-3.5 py-2.5">
      <div className="relative h-14 w-14 shrink-0">
        <svg viewBox="0 0 60 60" className="h-full w-full -rotate-[220deg]">
          <circle
            cx="30"
            cy="30"
            r={r}
            fill="none"
            stroke="rgba(255,255,255,0.12)"
            strokeWidth="4.5"
            strokeDasharray={`${arcLen} ${circ}`}
            strokeLinecap="round"
          />
          <circle
            cx="30"
            cy="30"
            r={r}
            fill="none"
            stroke={toneColor}
            strokeWidth="4.5"
            strokeDasharray={`${arcLen} ${circ}`}
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
            className="transition-[stroke-dashoffset] duration-300"
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center font-mono text-[10px] font-semibold text-[#FBFAF7]">
          {Math.round(clamped * 100)}%
        </span>
      </div>
      <div className="flex flex-col gap-0.5 font-mono">
        <span className="text-[10px] tracking-[0.14em] text-[#9E9C94] uppercase">
          {label}
        </span>
        <span
          className="text-sm font-semibold tabular-nums"
          style={{ color: toneColor }}
        >
          {valueText}
        </span>
      </div>
    </div>
  );
}

export function OpticSimulator(): ReactNode {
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

    const detectedBoxes = TARGETS.map((target) => ({
      x: target.baseX,
      y: target.baseY,
      vx: 0,
      vy: 0,
    }));

    const renderFrame = (now: number) => {
      const t = prefersReducedMotion ? 0 : (now - startTime) * 0.001;

      const worldPositions = TARGETS.map((tg) => {
        const x = tg.baseX + Math.sin(t * tg.freqX) * tg.ampX;
        const y = tg.baseY + Math.cos(t * tg.freqY) * tg.ampY;
        const vx = Math.cos(t * tg.freqX) * tg.ampX * tg.freqX;
        const vy = -Math.sin(t * tg.freqY) * tg.ampY * tg.freqY;
        return { x, y, vx, vy };
      });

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

      const boxColorForPrecision =
        activeProfile.key === "INT8"
          ? "#9AF0C8"
          : activeProfile.key === "FP16"
            ? "#FFB35C"
            : "#FF4D00";

      ctx.fillStyle = "#141517";
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

      ctx.strokeStyle = "rgba(251, 250, 247, 0.05)";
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

      TARGETS.forEach((tg, idx) => {
        const wp = worldPositions[idx];
        ctx.save();
        ctx.translate(wp.x, wp.y);

        ctx.strokeStyle = "rgba(251, 250, 247, 0.85)";
        ctx.fillStyle = "rgba(251, 250, 247, 0.12)";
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
          ctx.fillRect(-19, -15, 38, 30);
          ctx.strokeRect(-19, -15, 38, 30);
        }
        ctx.restore();
      });

      TARGETS.forEach((tg, idx) => {
        const box = detectedBoxes[idx];
        const bx = box.x - tg.w * 0.5;
        const by = box.y - tg.h * 0.5;

        ctx.strokeStyle = boxColorForPrecision;
        ctx.lineWidth = 1.6;
        ctx.strokeRect(bx, by, tg.w, tg.h);

        const cLen = 10;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(bx, by + cLen);
        ctx.lineTo(bx, by);
        ctx.lineTo(bx + cLen, by);
        ctx.moveTo(bx + tg.w - cLen, by);
        ctx.lineTo(bx + tg.w, by);
        ctx.lineTo(bx + tg.w, by + cLen);
        ctx.moveTo(bx, by + tg.h - cLen);
        ctx.lineTo(bx, by + tg.h);
        ctx.lineTo(bx + cLen, by + tg.h);
        ctx.moveTo(bx + tg.w - cLen, by + tg.h);
        ctx.lineTo(bx + tg.w, by + tg.h);
        ctx.lineTo(bx + tg.w, by + tg.h - cLen);
        ctx.stroke();

        const labelText = `${tg.label} ${tg.conf}`;
        ctx.font = '600 10px "JetBrains Mono", ui-monospace, monospace';
        const tw = ctx.measureText(labelText).width;
        ctx.fillStyle = "rgba(20, 21, 23, 0.92)";
        ctx.fillRect(bx, by - 19, tw + 10, 16);
        ctx.fillStyle = boxColorForPrecision;
        ctx.fillText(labelText, bx + 5, by - 7);
      });

      ctx.restore();

      if (isInView && !prefersReducedMotion) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [isInView, precision, prefersReducedMotion]);

  return (
    <div className="flex flex-col gap-4">
      {/* Physical 3-Way Precision Selector Block */}
      <div className="bench-surface-aluminum flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-3">
        <div className="flex items-center gap-3">
          <EngravedLabel muted className="text-[10px]">
            Quantization Switch
          </EngravedLabel>
          <div
            role="group"
            aria-label="Quantization precision selector"
            className="inline-flex rounded-lg bg-[#242528] p-1 shadow-inner"
          >
            {(["FP32", "FP16", "INT8"] as const).map((key) => {
              const active = precision === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setPrecision(key)}
                  className={`rounded-md px-3.5 py-1.5 font-mono text-[11px] font-semibold tracking-[0.14em] uppercase transition-colors duration-150 ${
                    active
                      ? "bg-[var(--bench-orange)] text-[var(--bench-ceramic)]"
                      : "text-[#A8A69E] hover:text-[#FBFAF7]"
                  }`}
                >
                  {key}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-4 font-mono text-xs tabular-nums text-[var(--bench-ink)]">
          <BenchLed
            tone={precision === "INT8" ? "sage" : "amber"}
            label={precision === "INT8" ? "60+ FPS" : "THROTTLED"}
          />
          <span ref={fpsReadoutRef} className="font-semibold">
            {profile.targetFps} FPS
          </span>
          <span
            ref={latencyReadoutRef}
            className="text-[var(--bench-ink-muted)]"
          >
            {profile.latencyMs.toFixed(1)} ms
          </span>
        </div>
      </div>

      {/* Matte-Carbon Vision Sensor Viewport */}
      <div
        ref={containerRef}
        className="bench-surface-carbon relative aspect-[880/340] w-full overflow-hidden rounded-xl"
      >
        <canvas ref={canvasRef} className="block h-full w-full" />
        <div className="pointer-events-none absolute top-3 left-3 rounded border border-white/15 bg-[#141517]/90 px-3 py-1 font-mono text-[10px] tracking-[0.14em] text-[#FBFAF7] uppercase">
          ENGINE: {profile.title}
        </div>
      </div>

      {/* Instrument Gauge Bezels */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <InstrumentGauge
          label="Throughput"
          valueText={
            profile.key === "INT8"
              ? "63 FPS (Target 60+)"
              : `~${profile.targetFps} FPS`
          }
          ratio={profile.targetFps / 65}
          toneColor="#9AF0C8"
        />
        <InstrumentGauge
          label="VRAM Footprint"
          valueText={`${profile.vramGb.toFixed(2)} GB`}
          ratio={profile.vramGb / 4.0}
          toneColor="#FFB35C"
        />
        <InstrumentGauge
          label="mAP@0.5 Retention"
          valueText={`${profile.mapPct.toFixed(1)}% (${profile.mapDelta})`}
          ratio={profile.mapPct / 100}
          toneColor="#FF4D00"
        />
      </div>
    </div>
  );
}
