"use client";

import { Eye, EyeOff, Sun } from "lucide-react";
import {
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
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

// Deterministic micro-craters & regolith speckles (zero randomness on redraw)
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

  // Apply raw orbital misalignment (+4.2 deg, 1.12x scale drift)
  if (mode === "raw") {
    ctx.translate(LOGICAL_WIDTH * 0.5, LOGICAL_HEIGHT * 0.5);
    ctx.rotate((4.2 * Math.PI) / 180);
    ctx.scale(1.12, 1.12);
    ctx.translate(-LOGICAL_WIDTH * 0.5, -LOGICAL_HEIGHT * 0.5);
  }

  // Subtle lunar regolith base gradient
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

  // Regolith grain & micro-craters
  for (const sp of MICRO_SPECKLES) {
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
    ctx.fillStyle =
      mode === "raw"
        ? `rgba(180, 190, 208, ${sp.alpha * 0.65})`
        : `rgba(214, 224, 240, ${sp.alpha * 0.85})`;
    ctx.fill();
  }

  // Primary Craters with directional solar shadows
  const shadowDirX =
    mode === "raw" ? (sunDrift === "polar_2deg" ? 1 : -0.75) : -0.45;
  const shadowDirY =
    mode === "raw" ? (sunDrift === "polar_2deg" ? 0.14 : -0.66) : 0.45;
  const shadowStretch =
    mode === "raw" ? (sunDrift === "polar_2deg" ? 1.55 : 0.92) : 0.48;

  for (const c of CRATERS) {
    // Ejecta rim glow
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.r * 1.18, 0, Math.PI * 2);
    ctx.strokeStyle =
      mode === "raw"
        ? "rgba(210, 218, 232, 0.12)"
        : "rgba(244, 246, 250, 0.2)";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Crater bowl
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

    // Cast polar/oblique shadow inside and across rim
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

    // Rim highlight arc facing illumination source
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

  // Build / rebuild offscreen lunar buffers whenever sun angle drift toggles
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

  // Animated composite pass (paused cleanly via IntersectionObserver)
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
      const splitX = Math.max(0, Math.min(LOGICAL_WIDTH, splitRef.current * LOGICAL_WIDTH));
      const activeTheme = telemetryRef.current.theme;
      const [ar, ag, ab] = activeTheme.accentRgb;
      const accentRgba = (alpha: number) => `rgba(${ar}, ${ag}, ${ab}, ${alpha})`;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

      // Right Side: VYOM Registered Output
      if (regBufferRef.current) {
        ctx.drawImage(regBufferRef.current, 0, 0);
      }

      // Subtle 8-DOF homography coordinate mesh on right side
      ctx.save();
      ctx.beginPath();
      ctx.rect(splitX, 0, LOGICAL_WIDTH - splitX, LOGICAL_HEIGHT);
      ctx.clip();

      ctx.strokeStyle = accentRgba(0.14);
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
        // Consensus correspondence mesh across registered landmarks
        ctx.strokeStyle = accentRgba(0.45);
        ctx.lineWidth = 1.25;
        for (let i = 0; i < landmarks.length - 1; i++) {
          const a = landmarks[i];
          const b = landmarks[i + 1];
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }

        // Phase Congruency concentric crater-rim keypoints
        const pulse = 0.5 + 0.5 * Math.sin(t * 2.4);
        for (const lm of landmarks) {
          ctx.beginPath();
          ctx.arc(lm.x, lm.y, 12 + pulse * 3, 0, Math.PI * 2);
          ctx.strokeStyle = accentRgba(0.35);
          ctx.lineWidth = 1.1;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(lm.x, lm.y, 5.5, 0, Math.PI * 2);
          ctx.strokeStyle = activeTheme.accent;
          ctx.lineWidth = 1.6;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(lm.x, lm.y, 2.2, 0, Math.PI * 2);
          ctx.fillStyle = "#F4F6FA";
          ctx.fill();
        }
      }
      ctx.restore();

      // Left Side: Raw Multi-Modal Input
      if (rawBufferRef.current) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, splitX, LOGICAL_HEIGHT);
        ctx.clip();
        ctx.drawImage(rawBufferRef.current, 0, 0);

        // Noisy red/amber failed SIFT/ORB outlier vectors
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
                ? "rgba(248, 113, 113, 0.78)"
                : "rgba(251, 191, 36, 0.72)";
            ctx.lineWidth = 1.3;
            ctx.stroke();

            // Red/amber cross marker
            ctx.beginPath();
            ctx.moveTo(rx - 4, ry - 4);
            ctx.lineTo(rx + 4, ry + 4);
            ctx.moveTo(rx + 4, ry - 4);
            ctx.lineTo(rx - 4, ry + 4);
            ctx.strokeStyle = idx % 2 === 0 ? "#F87171" : "#FBBF24";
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
  }, [isInView, prefersReducedMotion, showKeypoints, sunDrift, splitRatio, telemetryRef]);

  const updateSplitFromClientX = (clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const next = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    splitRef.current = next;
    setSplitRatio(next);
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    updateSplitFromClientX(e.clientX);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if ((e.buttons & 1) === 0 && e.pointerType === "mouse") return;
    if (!e.currentTarget.hasPointerCapture(e.pointerId) && e.pointerType !== "touch") {
      return;
    }
    updateSplitFromClientX(e.clientX);
  };

  const handleSliderKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      const next = Math.max(0, splitRef.current - 0.04);
      splitRef.current = next;
      setSplitRatio(next);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      const next = Math.min(1, splitRef.current + 0.04);
      splitRef.current = next;
      setSplitRatio(next);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Controls Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowKeypoints((v) => !v)}
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 font-mono text-[11px] tracking-[0.14em] uppercase transition-colors ${
              showKeypoints
                ? "border-[var(--accent)]/65 bg-[var(--accent)]/15 text-[var(--accent)]"
                : "border-[var(--border-chrome-strong)] bg-[var(--bg-obsidian)]/70 text-[var(--text-slate)] hover:text-[var(--text-ice)]"
            }`}
          >
            {showKeypoints ? (
              <Eye className="h-3.5 w-3.5" />
            ) : (
              <EyeOff className="h-3.5 w-3.5" />
            )}
            <span>Show Keypoints: {showKeypoints ? "ON" : "OFF"}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setSunDrift((m) =>
                m === "polar_2deg" ? "oblique_18deg" : "polar_2deg"
              )
            }
            className="inline-flex items-center gap-2 rounded-full border border-[var(--border-chrome-strong)] bg-[var(--bg-obsidian)]/70 px-4 py-1.5 font-mono text-[11px] tracking-[0.14em] text-[var(--text-ice)] uppercase transition-colors hover:border-[var(--accent)]/60 hover:text-[var(--accent)]"
          >
            <Sun className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span>
              Sun Angle:{" "}
              {sunDrift === "polar_2deg"
                ? "2° Polar Inversion"
                : "18° Oblique"}
            </span>
          </button>
        </div>

        <span className="font-mono text-[11px] tracking-[0.14em] text-[var(--text-slate)]">
          Drag scan beam to compare raw vs. registered
        </span>
      </div>

      {/* Interactive Split-Lens Viewport (Framed Dark Hardware Monitor) */}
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
        className="relative aspect-[2/1] w-full cursor-ew-resize touch-none overflow-hidden rounded-2xl border border-[var(--border-chrome-strong)] bg-[var(--bg-void)] select-none focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
      >
        <canvas ref={canvasRef} className="block h-full w-full" />

        {/* Corner Telemetry Tags (always crisp over dark lunar canvas) */}
        <div className="pointer-events-none absolute top-3 left-3 rounded-lg border border-red-400/35 bg-[#08090D]/85 px-2.5 py-1 font-mono text-[10px] tracking-[0.14em] text-red-300 uppercase backdrop-blur-sm">
          RAW // +4.2° DRIFT · 1.12× SCALE
        </div>

        <div className="pointer-events-none absolute top-3 right-3 rounded-lg border border-[var(--accent)]/50 bg-[#08090D]/85 px-2.5 py-1 font-mono text-[10px] tracking-[0.14em] text-[var(--accent)] uppercase backdrop-blur-sm">
          VYOM // SUB-PIXEL REGISTERED
        </div>

        {/* Glowing Theme-Accent Vertical Scan Beam */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 w-[2px] -translate-x-1/2 bg-[var(--accent)] shadow-[0_0_16px_rgba(var(--accent-rgb),0.85)]"
          style={{ left: `${splitRatio * 100}%` }}
        >
          <div className="absolute top-1/2 left-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--accent)] bg-[#08090D]/95 font-mono text-xs font-semibold text-[#F4F6FA] shadow-[0_0_18px_rgba(var(--accent-rgb),0.55)]">
            ⟷
          </div>
        </div>
      </div>

      {/* Telemetry Readout Bar */}
      <div className="grid grid-cols-2 gap-3 rounded-2xl border border-[var(--border-chrome)] bg-[var(--bg-obsidian)]/65 px-4 py-3 font-mono text-[11px] tabular-nums sm:grid-cols-4">
        <div className="flex flex-col gap-0.5">
          <span className="text-[10px] text-[var(--text-slate)]">RMSE</span>
          <span className="font-semibold text-[var(--accent)]">0.34 px</span>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="text-[10px] text-[var(--text-slate)]">INLIERS</span>
          <span className="font-semibold text-[var(--text-ice)]">94.2%</span>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="text-[10px] text-[var(--text-slate)]">DOF</span>
          <span className="font-semibold text-[var(--text-ice)]">8-HOMOGRAPHY</span>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="text-[10px] text-[var(--text-slate)]">STATUS</span>
          <span className="font-semibold text-[var(--accent)]">SUB-PIXEL LOCKED</span>
        </div>
      </div>
    </div>
  );
}
