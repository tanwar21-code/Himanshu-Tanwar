"use client";

import {
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  BenchLed,
  EngravedLabel,
  MachinedToggle,
} from "@/components/bench/BenchPrimitives";
import {
  useElementInView,
  usePrefersReducedMotion,
} from "@/components/simulators/useSimulatorHooks";
import { useSystem } from "@/context/SystemContext";

type SunDriftMode = "polar_2deg" | "oblique_18deg";

type CraterSpec = {
  x: number;
  y: number;
  r: number;
  depth: number;
  isLandmark: boolean;
};

const LOGICAL_WIDTH = 880;
const LOGICAL_HEIGHT = 440;

const CRATERS: readonly CraterSpec[] = [
  { x: 165, y: 128, r: 44, depth: 0.92, isLandmark: true },
  { x: 318, y: 204, r: 58, depth: 1.0, isLandmark: true },
  { x: 472, y: 124, r: 36, depth: 0.85, isLandmark: true },
  { x: 604, y: 274, r: 64, depth: 0.95, isLandmark: true },
  { x: 746, y: 152, r: 42, depth: 0.88, isLandmark: true },
  { x: 224, y: 318, r: 48, depth: 0.9, isLandmark: true },
  { x: 416, y: 326, r: 29, depth: 0.78, isLandmark: false },
  { x: 560, y: 170, r: 24, depth: 0.72, isLandmark: false },
  { x: 102, y: 245, r: 26, depth: 0.7, isLandmark: false },
  { x: 695, y: 348, r: 31, depth: 0.75, isLandmark: false },
  { x: 356, y: 84, r: 22, depth: 0.68, isLandmark: false },
  { x: 794, y: 288, r: 25, depth: 0.72, isLandmark: false },
];

const MICRO_SPECKLES = Array.from({ length: 140 }, (_, i) => {
  const s1 = Math.sin(i * 12.9898) * 43758.5453;
  const s2 = Math.sin(i * 78.233) * 43758.5453;
  const s3 = Math.sin(i * 39.346) * 43758.5453;
  return {
    x: (s1 - Math.floor(s1)) * LOGICAL_WIDTH,
    y: (s2 - Math.floor(s2)) * LOGICAL_HEIGHT,
    r: 1.2 + (s3 - Math.floor(s3)) * 5.2,
    alpha: 0.08 + (s3 - Math.floor(s3)) * 0.14,
  };
});

function renderLunarTerrainLayer(
  ctx: CanvasRenderingContext2D,
  mode: "raw" | "registered",
  sunDrift: SunDriftMode
) {
  ctx.save();
  ctx.fillStyle = mode === "raw" ? "#111318" : "#181C24";
  ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

  if (mode === "raw") {
    ctx.translate(LOGICAL_WIDTH * 0.5, LOGICAL_HEIGHT * 0.5);
    ctx.rotate((4.2 * Math.PI) / 180);
    ctx.scale(1.12, 1.12);
    ctx.translate(-LOGICAL_WIDTH * 0.5, -LOGICAL_HEIGHT * 0.5);
  }

  const bgGrad = ctx.createRadialGradient(
    LOGICAL_WIDTH * 0.45,
    LOGICAL_HEIGHT * 0.4,
    30,
    LOGICAL_WIDTH * 0.5,
    LOGICAL_HEIGHT * 0.5,
    LOGICAL_WIDTH * 0.7
  );
  bgGrad.addColorStop(
    0,
    mode === "raw" ? "rgba(58, 64, 78, 0.35)" : "rgba(96, 108, 128, 0.28)"
  );
  bgGrad.addColorStop(1, "rgba(11, 12, 16, 0.75)");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(-100, -100, LOGICAL_WIDTH + 200, LOGICAL_HEIGHT + 200);

  for (const sp of MICRO_SPECKLES) {
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
    ctx.fillStyle =
      mode === "raw"
        ? `rgba(180, 190, 208, ${sp.alpha * 0.65})`
        : `rgba(214, 224, 240, ${sp.alpha * 0.85})`;
    ctx.fill();
  }

  const shadowDirX =
    mode === "raw" ? (sunDrift === "polar_2deg" ? 1 : -0.75) : -0.45;
  const shadowDirY =
    mode === "raw" ? (sunDrift === "polar_2deg" ? 0.14 : -0.66) : 0.45;
  const shadowStretch =
    mode === "raw" ? (sunDrift === "polar_2deg" ? 1.55 : 0.92) : 0.48;

  for (const c of CRATERS) {
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.r * 1.18, 0, Math.PI * 2);
    ctx.strokeStyle =
      mode === "raw"
        ? "rgba(210, 218, 232, 0.12)"
        : "rgba(244, 246, 250, 0.2)";
    ctx.lineWidth = 2;
    ctx.stroke();

    const rimGrad = ctx.createRadialGradient(
      c.x - shadowDirX * c.r * 0.35,
      c.y - shadowDirY * c.r * 0.35,
      c.r * 0.1,
      c.x,
      c.y,
      c.r
    );
    if (mode === "raw") {
      rimGrad.addColorStop(0, "rgba(18, 20, 26, 0.95)");
      rimGrad.addColorStop(0.72, "rgba(42, 46, 56, 0.9)");
      rimGrad.addColorStop(1, "rgba(195, 205, 222, 0.32)");
    } else {
      rimGrad.addColorStop(0, "rgba(28, 33, 42, 0.9)");
      rimGrad.addColorStop(0.75, "rgba(74, 84, 102, 0.8)");
      rimGrad.addColorStop(1, "rgba(244, 246, 250, 0.42)");
    }

    ctx.beginPath();
    ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
    ctx.fillStyle = rimGrad;
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(
      c.x + shadowDirX * c.r * 0.45 * shadowStretch,
      c.y + shadowDirY * c.r * 0.45 * shadowStretch,
      c.r * (mode === "raw" && sunDrift === "polar_2deg" ? 1.28 : 0.92),
      c.r * (mode === "raw" && sunDrift === "polar_2deg" ? 0.84 : 0.78),
      Math.atan2(shadowDirY, shadowDirX),
      0,
      Math.PI * 2
    );
    ctx.fillStyle =
      mode === "raw"
        ? `rgba(5, 6, 9, ${0.84 * c.depth})`
        : `rgba(11, 12, 16, ${0.42 * c.depth})`;
    ctx.fill();
    ctx.restore();

    ctx.beginPath();
    const sunAngle = Math.atan2(-shadowDirY, -shadowDirX);
    ctx.arc(c.x, c.y, c.r, sunAngle - 0.95, sunAngle + 0.95);
    ctx.strokeStyle =
      mode === "raw"
        ? "rgba(244, 246, 250, 0.55)"
        : "rgba(244, 246, 250, 0.72)";
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  ctx.restore();
}

export function VyomSimulator(): ReactNode {
  const { telemetryRef } = useSystem();
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rawBufferRef = useRef<HTMLCanvasElement | null>(null);
  const regBufferRef = useRef<HTMLCanvasElement | null>(null);
  const splitRef = useRef(0.5);

  const [splitRatio, setSplitRatio] = useState(0.5);
  const [showKeypoints, setShowKeypoints] = useState(true);
  const [sunDrift, setSunDrift] = useState<SunDriftMode>("polar_2deg");

  const isInView = useElementInView(containerRef);
  const prefersReducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const rawBuf = rawBufferRef.current ?? document.createElement("canvas");
    const regBuf = regBufferRef.current ?? document.createElement("canvas");
    rawBuf.width = LOGICAL_WIDTH;
    rawBuf.height = LOGICAL_HEIGHT;
    regBuf.width = LOGICAL_WIDTH;
    regBuf.height = LOGICAL_HEIGHT;

    const rawCtx = rawBuf.getContext("2d");
    const regCtx = regBuf.getContext("2d");
    if (rawCtx) renderLunarTerrainLayer(rawCtx, "raw", sunDrift);
    if (regCtx) renderLunarTerrainLayer(regCtx, "registered", sunDrift);

    rawBufferRef.current = rawBuf;
    regBufferRef.current = regBuf;
  }, [sunDrift]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = LOGICAL_WIDTH * dpr;
    canvas.height = LOGICAL_HEIGHT * dpr;

    let rafId = 0;
    const startTime = performance.now();

    const drawFrame = (now: number) => {
      const t = prefersReducedMotion ? 0 : (now - startTime) * 0.001;
      const splitX = Math.max(
        0,
        Math.min(LOGICAL_WIDTH, splitRef.current * LOGICAL_WIDTH)
      );
      const activeTheme = telemetryRef.current.theme;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

      if (regBufferRef.current) {
        ctx.drawImage(regBufferRef.current, 0, 0);
      }

      ctx.save();
      ctx.beginPath();
      ctx.rect(splitX, 0, LOGICAL_WIDTH - splitX, LOGICAL_HEIGHT);
      ctx.clip();

      ctx.strokeStyle = "rgba(154, 240, 200, 0.16)";
      ctx.lineWidth = 1;
      for (let gx = 40; gx < LOGICAL_WIDTH; gx += 64) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.quadraticCurveTo(
          gx + 10,
          LOGICAL_HEIGHT * 0.5,
          gx - 6,
          LOGICAL_HEIGHT
        );
        ctx.stroke();
      }
      for (let gy = 40; gy < LOGICAL_HEIGHT; gy += 64) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.quadraticCurveTo(
          LOGICAL_WIDTH * 0.5,
          gy - 8,
          LOGICAL_WIDTH,
          gy + 6
        );
        ctx.stroke();
      }

      if (showKeypoints) {
        const landmarks = CRATERS.filter((c) => c.isLandmark);
        ctx.strokeStyle = "rgba(154, 240, 200, 0.48)";
        ctx.lineWidth = 1.25;
        for (let i = 0; i < landmarks.length - 1; i++) {
          const a = landmarks[i];
          const b = landmarks[i + 1];
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }

        const pulse = 0.5 + 0.5 * Math.sin(t * 2.4);
        for (const lm of landmarks) {
          ctx.beginPath();
          ctx.arc(lm.x, lm.y, 12 + pulse * 3, 0, Math.PI * 2);
          ctx.strokeStyle = "rgba(154, 240, 200, 0.35)";
          ctx.lineWidth = 1.1;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(lm.x, lm.y, 5.5, 0, Math.PI * 2);
          ctx.strokeStyle = activeTheme.safetyOrange;
          ctx.lineWidth = 1.6;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(lm.x, lm.y, 2.2, 0, Math.PI * 2);
          ctx.fillStyle = "#9AF0C8";
          ctx.fill();
        }
      }
      ctx.restore();

      if (rawBufferRef.current) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, splitX, LOGICAL_HEIGHT);
        ctx.clip();
        ctx.drawImage(rawBufferRef.current, 0, 0);

        if (showKeypoints) {
          CRATERS.forEach((c, idx) => {
            const rad = (4.2 * Math.PI) / 180;
            const dx = c.x - LOGICAL_WIDTH * 0.5;
            const dy = c.y - LOGICAL_HEIGHT * 0.5;
            const rx =
              LOGICAL_WIDTH * 0.5 +
              (dx * Math.cos(rad) - dy * Math.sin(rad)) * 1.12;
            const ry =
              LOGICAL_HEIGHT * 0.5 +
              (dx * Math.sin(rad) + dy * Math.cos(rad)) * 1.12;

            const errX = rx + Math.sin(idx * 2.3 + 0.5) * 42;
            const errY = ry + Math.cos(idx * 1.7 + 0.3) * 34;

            ctx.beginPath();
            ctx.moveTo(rx, ry);
            ctx.lineTo(errX, errY);
            ctx.strokeStyle =
              idx % 2 === 0
                ? "rgba(255, 77, 0, 0.78)"
                : "rgba(255, 179, 92, 0.72)";
            ctx.lineWidth = 1.3;
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(rx - 4, ry - 4);
            ctx.lineTo(rx + 4, ry + 4);
            ctx.moveTo(rx + 4, ry - 4);
            ctx.lineTo(rx - 4, ry + 4);
            ctx.strokeStyle = idx % 2 === 0 ? "#FF4D00" : "#FFB35C";
            ctx.lineWidth = 1.5;
            ctx.stroke();
          });
        }
        ctx.restore();
      }

      ctx.restore();

      if (isInView && !prefersReducedMotion) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => cancelAnimationFrame(rafId);
  }, [
    isInView,
    prefersReducedMotion,
    showKeypoints,
    sunDrift,
    splitRatio,
    telemetryRef,
  ]);

  const setSplitRatioClamped = (next: number) => {
    const clamped = Math.max(0, Math.min(1, next));
    splitRef.current = clamped;
    setSplitRatio(clamped);
  };

  const updateSplitFromClientX = (clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setSplitRatioClamped((clientX - rect.left) / rect.width);
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    updateSplitFromClientX(e.clientX);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if ((e.buttons & 1) === 0 && e.pointerType === "mouse") return;
    if (
      !e.currentTarget.hasPointerCapture(e.pointerId) &&
      e.pointerType !== "touch"
    ) {
      return;
    }
    updateSplitFromClientX(e.clientX);
  };

  const handleSliderKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      setSplitRatioClamped(splitRef.current - 0.04);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      setSplitRatioClamped(splitRef.current + 0.04);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Hardware Control Deck */}
      <div className="bench-surface-aluminum flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <MachinedToggle
            checked={showKeypoints}
            onChange={setShowKeypoints}
            label="Keypoints"
            offText="OFF"
            onText="LOCK"
          />

          <MachinedToggle
            checked={sunDrift === "oblique_18deg"}
            onChange={(checked) =>
              setSunDrift(checked ? "oblique_18deg" : "polar_2deg")
            }
            label="Sun Angle"
            offText="2° POLAR"
            onText="18° OBLIQUE"
          />
        </div>

        {/* Machined Scan-Beam Linear Slider */}
        <div className="flex items-center gap-3">
          <EngravedLabel muted className="text-[10px]">
            Scan Beam
          </EngravedLabel>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(splitRatio * 100)}
            aria-label="Scan beam split position"
            onChange={(e) =>
              setSplitRatioClamped(Number(e.target.value) / 100)
            }
            className="h-2 w-32 cursor-pointer appearance-none rounded bg-[#242528] accent-[#FF4D00] sm:w-44"
          />
          <span className="w-10 text-right font-mono text-[11px] font-semibold tabular-nums text-[var(--bench-ink)]">
            {Math.round(splitRatio * 100)}%
          </span>
        </div>
      </div>

      {/* Matte-Carbon Display Viewport */}
      <div
        ref={containerRef}
        role="slider"
        tabIndex={0}
        aria-label="Split-lens lunar registration comparison slider"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(splitRatio * 100)}
        onKeyDown={handleSliderKeyDown}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        className="bench-surface-carbon relative aspect-[2/1] w-full cursor-ew-resize touch-none overflow-hidden rounded-xl select-none focus:outline-none focus:ring-2 focus:ring-[var(--bench-orange)]"
      >
        <canvas ref={canvasRef} className="block h-full w-full" />

        <div className="pointer-events-none absolute top-3 left-3 rounded border border-[#FFB35C]/40 bg-[#141517]/90 px-2.5 py-1 font-mono text-[10px] tracking-[0.14em] text-[#FFB35C] uppercase">
          RAW // +4.2° DRIFT · 1.12× SCALE
        </div>

        <div className="pointer-events-none absolute top-3 right-3 rounded border border-[#9AF0C8]/45 bg-[#141517]/90 px-2.5 py-1 font-mono text-[10px] tracking-[0.14em] text-[#9AF0C8] uppercase">
          VYOM // SUB-PIXEL REGISTERED
        </div>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 w-[2px] -translate-x-1/2 bg-[var(--bench-orange)] shadow-[0_0_12px_rgba(255,77,0,0.8)]"
          style={{ left: `${splitRatio * 100}%` }}
        >
          <div className="absolute top-1/2 left-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--bench-orange)] bg-[#141517] font-mono text-xs font-semibold text-[#FBFAF7]">
            ⟷
          </div>
        </div>
      </div>

      {/* Phosphor Telemetry Readout Strip */}
      <div className="bench-surface-carbon grid grid-cols-2 gap-3 rounded-xl px-4 py-3 font-mono text-[11px] tabular-nums sm:grid-cols-4">
        <div className="flex flex-col gap-0.5">
          <span className="text-[10px] text-[#9E9C94]">RMSE</span>
          <span className="font-semibold text-[var(--bench-phosphor-sage)]">
            0.34 px
          </span>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="text-[10px] text-[#9E9C94]">INLIERS</span>
          <span className="font-semibold text-[#FBFAF7]">94.2%</span>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="text-[10px] text-[#9E9C94]">DOF</span>
          <span className="font-semibold text-[#FBFAF7]">8-HOMOGRAPHY</span>
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-[10px] text-[#9E9C94]">STATUS</span>
          <BenchLed tone="sage" label="LOCKED" />
        </div>
      </div>
    </div>
  );
}
