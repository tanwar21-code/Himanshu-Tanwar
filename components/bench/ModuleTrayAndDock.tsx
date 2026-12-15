"use client";

import { RoundedBox } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { type MutableRefObject, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { ProjectArtifactMesh } from "@/components/bench/ProjectArtifacts";
import type { BenchMaterialSet } from "@/components/bench/materials";
import type { BenchQualityTier, BenchStationId } from "@/components/bench/stations";
import { PROJECTS, type Project } from "@/data/projects";

export type DockScreenAction =
  | "query-0"
  | "query-1"
  | "query-2"
  | "explore"
  | "github"
  | "eject"
  | "physical-eject";

export interface DockTrackingState {
  weight: number;
  x: number;
  y: number;
  z: number;
}

const TRAY_ORIGIN: [number, number, number] = [-1.72, 0.065, 0.03];
const POCKET_OFFSETS_X = [-0.88, -0.44, 0, 0.44, 0.88];
const DOCK_POS: [number, number, number] = [0.28, 0.072, -0.14];

const SCREEN_WIDTH = 2.16;
const SCREEN_HEIGHT = 1.26;
const SCREEN_INNER_W = 2.04;
const SCREEN_INNER_H = 1.14;

const WORKSTATION_W = 1600;
const WORKSTATION_H = 900;

interface ScreenHitRect {
  action: DockScreenAction;
  x: number;
  y: number;
  w: number;
  h: number;
}

const QUERY_HIT_RECTS: ScreenHitRect[] = [
  { action: "query-0", x: 48, y: 88, w: 480, h: 64 },
  { action: "query-1", x: 544, y: 88, w: 480, h: 64 },
  { action: "query-2", x: 1040, y: 88, w: 512, h: 64 },
];

const FOOTER_HIT_RECTS: ScreenHitRect[] = [
  { action: "explore", x: 48, y: 806, w: 544, h: 68 },
  { action: "github", x: 616, y: 806, w: 452, h: 68 },
  { action: "eject", x: 1092, y: 806, w: 460, h: 68 },
];

interface WorkstationScenario {
  tabTitle: string;
  tabMeta: string;
  activeBranch: number; // 0, 1, or 2
  routeLabel: string;
  simLatencyMs: number;
  simMetricText: string;
  telemetryBase: number;
  telemetryJitter: number;
}

interface WorkstationSpecChip {
  label: string;
  value: string;
}

interface WorkstationArchSpec {
  bootSubsystem: string;
  packetColor: string;
  specs: [
    WorkstationSpecChip,
    WorkstationSpecChip,
    WorkstationSpecChip,
    WorkstationSpecChip,
  ];
  scenarios: [WorkstationScenario, WorkstationScenario, WorkstationScenario];
}

const WORKSTATION_CONFIG: Record<Project["slug"], WorkstationArchSpec> = {
  sparc: {
    bootSubsystem: "SEMANTIC-CACHE-ROUTER v2.4",
    packetColor: "#38BDF8",
    specs: [
      { label: "Semantic Cache", value: "FAISS Cos" },
      { label: "Tier 1 Local", value: "8B INT4" },
      { label: "Tier 2 Frontier", value: "GPT-4o/Claude" },
      { label: "Router Mode", value: "Adaptive" },
    ],
    scenarios: [
      {
        tabTitle: "Q1: Explain backprop gradients",
        tabMeta: "CACHE HIT · cos=0.94 · $0.000",
        activeBranch: 0,
        routeLabel: "SEMANTIC CACHE HIT -> DIRECT RESPONSE",
        simLatencyMs: 11,
        simMetricText: "11ms · $0.000 · HIT",
        telemetryBase: 11,
        telemetryJitter: 3,
      },
      {
        tabTitle: "Q2: Write CUDA FlashAttn kernel",
        tabMeta: "MISS -> FRONTIER LLM · 640ms",
        activeBranch: 2,
        routeLabel: "CACHE MISS -> ROUTING ENGINE -> FRONTIER LLM",
        simLatencyMs: 640,
        simMetricText: "640ms · 0.91 COMPLEXITY",
        telemetryBase: 86,
        telemetryJitter: 9,
      },
      {
        tabTitle: "Q3: Parse JSON support log",
        tabMeta: "MISS -> LOCAL 8B · 94ms · $0.000",
        activeBranch: 1,
        routeLabel: "CACHE MISS -> ROUTING ENGINE -> LOCAL 8B LLM",
        simLatencyMs: 94,
        simMetricText: "94ms · $0.000 · INT4",
        telemetryBase: 32,
        telemetryJitter: 5,
      },
    ],
  },
  vyom: {
    bootSubsystem: "LUNAR-GEO-REGISTRAR v3.1",
    packetColor: "#34D399",
    specs: [
      { label: "Orbital Input", value: "TMC-2 / OHRC" },
      { label: "Alignment", value: "Sub-Pixel" },
      { label: "Solver", value: "SIFT + RANSAC" },
      { label: "Domain", value: "Lunar Geo" },
    ],
    scenarios: [
      {
        tabTitle: "S1: TMC-2 <-> OHRC Sun-Lit",
        tabMeta: "SIMULATED · AFFINE LOCK",
        activeBranch: 0,
        routeLabel: "SIFT KEYPOINTS -> MI REFINE -> AFFINE LOCK",
        simLatencyMs: 340,
        simMetricText: "AFFINE LOCKED · SUN-LIT",
        telemetryBase: 24,
        telemetryJitter: 4,
      },
      {
        tabTitle: "S2: Deep Shadow Crater Rim",
        tabMeta: "PHASE-CORR -> RANSAC",
        activeBranch: 1,
        routeLabel: "MULTI-SCALE PYRAMID -> RANSAC -> WARP",
        simLatencyMs: 420,
        simMetricText: "RANSAC FIT · OBLIQUE",
        telemetryBase: 46,
        telemetryJitter: 7,
      },
      {
        tabTitle: "S3: Multi-Tile Mosaic Bundle",
        tabMeta: "GLOBAL BUNDLE ADJUSTMENT",
        activeBranch: 2,
        routeLabel: "TILE GRAPH -> BUNDLE SOLVER -> GEOTIFF",
        simLatencyMs: 890,
        simMetricText: "ORTHOMOSAIC · PASS",
        telemetryBase: 72,
        telemetryJitter: 6,
      },
    ],
  },
  optic: {
    bootSubsystem: "TENSORRT-INT8-ENGINE v4.0",
    packetColor: "#FBBF24",
    specs: [
      { label: "PyTorch Base", value: "~12 FPS" },
      { label: "TensorRT Goal", value: "60+ FPS" },
      { label: "Quantization", value: "Entropy INT8" },
      { label: "Runtime", value: "C++ Async" },
    ],
    scenarios: [
      {
        tabTitle: "P1: PyTorch FP32 Baseline",
        tabMeta: "PYTHON EAGER · ~12 FPS",
        activeBranch: 0,
        routeLabel: "PYTORCH BACKBONE -> FP32 INFER -> ~12 FPS BASELINE",
        simLatencyMs: 83,
        simMetricText: "~12 FPS · PYTHON BASELINE",
        telemetryBase: 86,
        telemetryJitter: 7,
      },
      {
        tabTitle: "P2: ONNX + INT8 Calibrator",
        tabMeta: "ENTROPY ACTIVATION RANGE",
        activeBranch: 1,
        routeLabel: "ONNX EXPORT -> KL CALIBRATE -> INT8 ENGINE PLAN",
        simLatencyMs: 24,
        simMetricText: "INT8 CALIBRATED · VERIFIED",
        telemetryBase: 36,
        telemetryJitter: 4,
      },
      {
        tabTitle: "P3: C++ TensorRT Runtime",
        tabMeta: "ZERO-OVERHEAD · 60+ FPS GOAL",
        activeBranch: 2,
        routeLabel: "PINNED CUDA -> TENSORRT INT8 -> 60+ FPS TARGET",
        simLatencyMs: 14,
        simMetricText: "TARGET 60+ FPS · IN PROG",
        telemetryBase: 16,
        telemetryJitter: 3,
      },
    ],
  },
  sanctuary: {
    bootSubsystem: "WELLNESS-COMPANION-OS v1.8",
    packetColor: "#2DD4BF",
    specs: [
      { label: "AI Companion", value: "Context Aware" },
      { label: "Mood Log", value: "30-Day Trend" },
      { label: "Grounding", value: "4-7-8 Rhythm" },
      { label: "Care Loop", value: "Counsellor" },
    ],
    scenarios: [
      {
        tabTitle: "W1: 4-7-8 Guided Breathing",
        tabMeta: "LOCAL RHYTHM · INSTANT",
        activeBranch: 0,
        routeLabel: "BREATH SESSION -> CADENCE GUIDE -> CALM STATE",
        simLatencyMs: 8,
        simMetricText: "4-7-8 CYCLE · ACTIVE",
        telemetryBase: 16,
        telemetryJitter: 2,
      },
      {
        tabTitle: "W2: Sanctuary AI Companion",
        tabMeta: "EMPATHETIC CHECK-IN STREAM",
        activeBranch: 1,
        routeLabel: "PROMPT CHECK-IN -> AI COMPANION -> 30D MOOD LOG",
        simLatencyMs: 42,
        simMetricText: "MOOD TRACKER · UPDATED",
        telemetryBase: 34,
        telemetryJitter: 4,
      },
      {
        tabTitle: "W3: Counsellor Match & Inbox",
        tabMeta: "REQUEST + SCHEDULE TRIAGE",
        activeBranch: 2,
        routeLabel: "CARE REQUEST -> COUNSELLOR INBOX -> SCHEDULE",
        simLatencyMs: 28,
        simMetricText: "RESOURCE HUB · CONNECTED",
        telemetryBase: 26,
        telemetryJitter: 3,
      },
    ],
  },
  saksham: {
    bootSubsystem: "DISASTER-READINESS-HUB v2.2",
    packetColor: "#FB923C",
    specs: [
      { label: "Readiness", value: "Live Score" },
      { label: "Quizzes", value: "Timed Drills" },
      { label: "Protocols", value: "Quake/Flood" },
      { label: "Status", value: "Deployed" },
    ],
    scenarios: [
      {
        tabTitle: "D1: Earthquake Drill Module",
        tabMeta: "DROP · COVER · HOLD PROTOCOL",
        activeBranch: 0,
        routeLabel: "QUAKE SCENARIO -> TIMED DRILL -> READINESS SCORE",
        simLatencyMs: 22,
        simMetricText: "QUAKE DRILL · COMPLETED",
        telemetryBase: 24,
        telemetryJitter: 4,
      },
      {
        tabTitle: "D2: Flood Evacuation Triage",
        tabMeta: "SURGE CHECKLIST & KIT SYNC",
        activeBranch: 1,
        routeLabel: "FLOOD SCENARIO -> KIT AUDIT -> EMERGENCY GUIDE",
        simLatencyMs: 36,
        simMetricText: "FLOOD MODULE · VERIFIED",
        telemetryBase: 42,
        telemetryJitter: 5,
      },
      {
        tabTitle: "D3: Fire Safety & Rapid Quiz",
        tabMeta: "EXTINGUISH + EXIT ROUTES",
        activeBranch: 2,
        routeLabel: "FIRE ALERT -> ASSESSMENT ENGINE -> SCORE UPDATE",
        simLatencyMs: 19,
        simMetricText: "FIRE PROTOCOL · PASSED",
        telemetryBase: 20,
        telemetryJitter: 3,
      },
    ],
  },
};

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(a: number, b: number, x: number): number {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawDiagramNode(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  title: string,
  sub: string,
  active: boolean,
  accent: string
) {
  roundRectPath(ctx, x, y, w, h, 8);
  ctx.fillStyle = active ? "#151D26" : "#10141A";
  ctx.fill();
  ctx.lineWidth = active ? 2.5 : 1.5;
  ctx.strokeStyle = active ? accent : "#293240";
  ctx.stroke();

  if (active) {
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(x + 18, y + 22, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.textAlign = "left";
  ctx.font = "700 17px 'JetBrains Mono', 'Courier New', monospace";
  ctx.fillStyle = active ? "#F8FAFC" : "#7F8B9B";
  ctx.fillText(title, x + (active ? 34 : 18), y + 28);

  ctx.font = "500 14px 'JetBrains Mono', 'Courier New', monospace";
  ctx.fillStyle = active ? "#CBD5E1" : "#536071";
  ctx.fillText(sub, x + 18, y + 52);
}

function drawBusWire(
  ctx: CanvasRenderingContext2D,
  points: [number, number][],
  active: boolean,
  accent: string,
  phase: number,
  label?: string,
  labelX?: number,
  labelY?: number
) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) {
    ctx.lineTo(points[i][0], points[i][1]);
  }
  ctx.strokeStyle = active ? accent : "#2A323F";
  ctx.lineWidth = active ? 3.2 : 1.8;
  ctx.stroke();

  // Compute total path length to animate data packets cleanly along orthogonal wires
  if (active && points.length >= 2) {
    let totalLen = 0;
    const segLens: number[] = [];
    for (let i = 0; i < points.length - 1; i += 1) {
      const dx = points[i + 1][0] - points[i][0];
      const dy = points[i + 1][1] - points[i][1];
      const len = Math.hypot(dx, dy);
      segLens.push(len);
      totalLen += len;
    }

    if (totalLen > 1) {
      for (let pIdx = 0; pIdx < 2; pIdx += 1) {
        const tTarget = ((phase + pIdx * 0.5) % 1) * totalLen;
        let accum = 0;
        let px = points[0][0];
        let py = points[0][1];
        for (let i = 0; i < segLens.length; i += 1) {
          if (accum + segLens[i] >= tTarget) {
            const frac = (tTarget - accum) / segLens[i];
            px = points[i][0] + (points[i + 1][0] - points[i][0]) * frac;
            py = points[i][1] + (points[i + 1][1] - points[i][1]) * frac;
            break;
          }
          accum += segLens[i];
        }
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.arc(px, py, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(px, py, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  if (label && labelX !== undefined && labelY !== undefined) {
    ctx.font = "700 13px 'JetBrains Mono', 'Courier New', monospace";
    const textW = ctx.measureText(label).width + 14;
    roundRectPath(ctx, labelX - textW / 2, labelY - 13, textW, 24, 4);
    ctx.fillStyle = active ? "#141B24" : "#0D1117";
    ctx.fill();
    ctx.strokeStyle = active ? accent : "#293240";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillStyle = active ? accent : "#5C6878";
    ctx.fillText(label, labelX, labelY + 4);
  }
  ctx.restore();
}

function drawWorkstationCanvas(
  canvas: HTMLCanvasElement,
  project: Project | null,
  isReady: boolean,
  bootElapsed: number,
  animTime: number,
  activeQueryIdx: number,
  hoveredAction: DockScreenAction | null
) {
  // A CPU-backed canvas avoids GPU readback stalls during repeated texture uploads.
  const ctx = canvas.getContext("2d", { alpha: false, willReadFrequently: true });
  if (!ctx) return;

  const W = canvas.width;
  const H = canvas.height;

  // Deep OLED true black substrate + subtle engineering grid
  ctx.fillStyle = "#0C0F14";
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = "rgba(148, 163, 184, 0.045)";
  ctx.lineWidth = 1;
  for (let gx = 40; gx < W; gx += 48) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, H);
    ctx.stroke();
  }
  for (let gy = 40; gy < H; gy += 48) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(W, gy);
    ctx.stroke();
  }

  if (!project || !isReady) {
    // Crisp matte standby diagnostic banner when monitor is folded down
    ctx.fillStyle = "#141A22";
    roundRectPath(ctx, W / 2 - 280, H / 2 - 44, 560, 88, 10);
    ctx.fill();
    ctx.strokeStyle = "#26303D";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.font = "600 20px 'JetBrains Mono', 'Courier New', monospace";
    ctx.fillStyle = "#6B7888";
    ctx.fillText("HT-BENCH // STATION C DOCK TERMINAL STANDBY", W / 2, H / 2 - 4);
    ctx.font = "500 15px 'JetBrains Mono', 'Courier New', monospace";
    ctx.fillStyle = "#485463";
    ctx.fillText("SELECT A CARTRIDGE MODULE FROM STATION B TO ENGAGE", W / 2, H / 2 + 24);
    return;
  }

  const cfg = WORKSTATION_CONFIG[project.slug];
  const scenario = cfg.scenarios[activeQueryIdx % 3];
  const serialId = `HT-${project.number}-${project.slug.toUpperCase().slice(0, 4)}-R2`;

  // Stage A: Hardware Bus Boot Sequence during first 0.45s of lock
  if (bootElapsed < 0.45) {
    const pct = Math.min(100, Math.round((bootElapsed / 0.45) * 100));
    roundRectPath(ctx, 180, 170, W - 360, 540, 12);
    ctx.fillStyle = "#0F141B";
    ctx.fill();
    ctx.strokeStyle = "#2A3644";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.font = "700 22px 'JetBrains Mono', 'Courier New', monospace";
    ctx.fillStyle = "#34D399";
    ctx.fillText(`HT-BIOS // ${cfg.bootSubsystem}`, 224, 232);

    const lines: [number, string, string][] = [
      [0.0, "[BUS] CARTRIDGE PRESENT · DETENT SWITCH CLOSED", "#E2E8F0"],
      [0.08, `[ID ] SERIAL VERIFIED: ${serialId} // ${project.title.toUpperCase()}`, "#38BDF8"],
      [0.16, "[PHY] 12-PIN GOLD EDGE ENGAGED · R_CONTACT = 0.42 mOhm", "#34D399"],
      [0.24, "[PWR] 3.30V AUX / 12.04V COMPUTE RAIL NOMINAL", "#34D399"],
      [0.32, "[SYS] MOUNTING LIVE ARCHITECTURE & SIMULATED BENCHMARK", "#FBBF24"],
    ];

    let ly = 304;
    for (const [tReq, text, color] of lines) {
      if (bootElapsed >= tReq) {
        ctx.font = "500 20px 'JetBrains Mono', 'Courier New', monospace";
        ctx.fillStyle = color;
        ctx.fillText(text, 224, ly);
        ly += 48;
      }
    }

    // Boot progress bar
    roundRectPath(ctx, 224, 608, W - 448, 22, 6);
    ctx.fillStyle = "#19222C";
    ctx.fill();
    roundRectPath(ctx, 224, 608, Math.max(24, ((W - 448) * pct) / 100), 22, 6);
    ctx.fillStyle = "#34D399";
    ctx.fill();

    ctx.textAlign = "right";
    ctx.font = "700 18px 'JetBrains Mono', 'Courier New', monospace";
    ctx.fillStyle = "#94A3B8";
    ctx.fillText(`INITIALIZING WORKSTATION ... ${pct}%`, W - 224, 592);
    return;
  }

  // Stage B: Full Live Engineering Workstation UI
  // 1. Top Hardware Status Strip
  ctx.fillStyle = "#12171F";
  ctx.fillRect(0, 0, W, 74);
  ctx.fillStyle = "#212A36";
  ctx.fillRect(0, 73, W, 2);

  // Green lock dot + identity
  ctx.fillStyle = "#34D399";
  ctx.beginPath();
  ctx.arc(58, 37, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = "left";
  ctx.font = "700 24px 'JetBrains Mono', 'Courier New', monospace";
  ctx.fillStyle = "#F8FAFC";
  ctx.fillText(`${project.number} // ${project.title.toUpperCase()}`, 82, 45);

  ctx.font = "600 22px Arial, sans-serif";
  ctx.fillStyle = "#C6D2DE";
  ctx.fillText(project.subtitle, 355, 44, 680);

  // Explicit Simulated-Telemetry Transparency Badge
  roundRectPath(ctx, W - 548, 18, 500, 38, 6);
  ctx.fillStyle = "#1D1912";
  ctx.fill();
  ctx.strokeStyle = "#B45309";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.font = "700 14px 'JetBrains Mono', 'Courier New', monospace";
  ctx.fillStyle = "#FBBF24";
  ctx.fillText("SIMULATED TELEMETRY / DESIGN TARGETS", W - 298, 42);

  // 2. Clickable Example Scenario Selector Row
  QUERY_HIT_RECTS.forEach((rect, idx) => {
    const sc = cfg.scenarios[idx];
    const isSel = activeQueryIdx % 3 === idx;
    const isHov = hoveredAction === rect.action;

    roundRectPath(ctx, rect.x, rect.y, rect.w, rect.h, 8);
    ctx.fillStyle = isSel ? "#182430" : isHov ? "#161D26" : "#11151B";
    ctx.fill();
    ctx.lineWidth = isSel ? 2.5 : 1.5;
    ctx.strokeStyle = isSel ? cfg.packetColor : isHov ? "#64748B" : "#242C38";
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.font = "700 17px 'JetBrains Mono', 'Courier New', monospace";
    ctx.fillStyle = isSel ? "#FFFFFF" : "#A1AEC0";
    ctx.fillText(sc.tabTitle, rect.x + 18, rect.y + 28);

    ctx.font = "600 13px 'JetBrains Mono', 'Courier New', monospace";
    ctx.fillStyle = isSel ? cfg.packetColor : "#64748B";
    ctx.fillText(sc.tabMeta, rect.x + 18, rect.y + 50);
  });

  // 3. Left Main Zone: Live Animated System Architecture Diagram
  roundRectPath(ctx, 48, 174, 992, 608, 10);
  ctx.fillStyle = "#0F1319";
  ctx.fill();
  ctx.strokeStyle = "#222B38";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.font = "700 15px 'JetBrains Mono', 'Courier New', monospace";
  ctx.fillStyle = "#94A3B8";
  ctx.fillText("SYSTEM ARCHITECTURE", 74, 206);

  ctx.textAlign = "right";
  ctx.font = "700 14px 'JetBrains Mono', 'Courier New', monospace";
  ctx.fillStyle = cfg.packetColor;
  ctx.fillText(`PATH: ${scenario.routeLabel}`, 1014, 206);

  const packetPhase = (animTime * 0.65) % 1;

  if (project.slug === "sparc") {
    // Exact SPARC Architecture: INCOMING QUERY -> SEMANTIC CACHE -> HIT / MISS -> ROUTING ENGINE -> LOCAL / FRONTIER
    const branch = scenario.activeBranch; // 0: Cache Hit, 1: Local LLM, 2: Frontier LLM
    const cx = 544;

    drawBusWire(ctx, [[cx, 288], [cx, 326]], true, cfg.packetColor, packetPhase);
    drawBusWire(
      ctx,
      [[cx - 175, 360], [235, 360], [235, 456]],
      branch === 0,
      "#34D399",
      packetPhase,
      "CACHE HIT",
      304,
      354
    );
    drawBusWire(
      ctx,
      [[cx + 175, 360], [776, 360], [776, 446]],
      branch !== 0,
      "#FBBF24",
      packetPhase,
      "CACHE MISS",
      684,
      354
    );
    drawBusWire(
      ctx,
      [[710, 514], [710, 564], [614, 564], [614, 610]],
      branch === 1,
      "#38BDF8",
      packetPhase,
      "SIMPLE",
      636,
      556
    );
    drawBusWire(
      ctx,
      [[842, 514], [842, 564], [902, 564], [902, 610]],
      branch === 2,
      "#FB923C",
      packetPhase,
      "COMPLEX",
      904,
      556
    );

    drawDiagramNode(
      ctx,
      cx - 190,
      222,
      380,
      66,
      "INCOMING QUERY",
      scenario.tabTitle,
      true,
      cfg.packetColor
    );
    drawDiagramNode(
      ctx,
      cx - 175,
      326,
      350,
      68,
      "SEMANTIC CACHE (FAISS)",
      branch === 0 ? "Cosine Sim 0.94 >= 0.88" : "Cosine Sim 0.41 < 0.88 Miss",
      true,
      branch === 0 ? "#34D399" : "#FBBF24"
    );
    drawDiagramNode(
      ctx,
      86,
      456,
      298,
      74,
      "CACHED RESPONSE",
      "Bypass LLM · 11ms · $0.000",
      branch === 0,
      "#34D399"
    );
    drawDiagramNode(
      ctx,
      610,
      446,
      332,
      68,
      "ROUTING ENGINE",
      "Complexity + Token Scoring",
      branch !== 0,
      "#FBBF24"
    );
    drawDiagramNode(
      ctx,
      480,
      610,
      268,
      76,
      "LOCAL LLM (8B INT4)",
      "Zero API Cost · 94ms",
      branch === 1,
      "#38BDF8"
    );
    drawDiagramNode(
      ctx,
      778,
      610,
      244,
      76,
      "FRONTIER LLM",
      "Heavy Reasoning · 640ms",
      branch === 2,
      "#FB923C"
    );
  } else {
    // Domain-Specific 4-Stage Pipeline + Decision Tree for VYOM / OPTIC / SANCTUARY / SAKSHAM
    const pipelineMap: Record<
      Exclude<Project["slug"], "sparc">,
      {
        inTitle: string;
        inSub: string;
        midTitle: string;
        midSub: string;
        b0Title: string;
        b0Sub: string;
        b1Title: string;
        b1Sub: string;
        b2Title: string;
        b2Sub: string;
      }
    > = {
      vyom: {
        inTitle: "ORBITAL SENSOR PAIR INGEST",
        inSub: "Chandrayaan-2 TMC-2 & OHRC Frames",
        midTitle: "MUTUAL-INFO + SIFT CORRELATOR",
        midSub: "Fourier Pre-Alignment & Outlier Reject",
        b0Title: "DIRECT AFFINE LOCK",
        b0Sub: "High-Sun Sub-Pixel Alignment",
        b1Title: "RANSAC PHASE SOLVER",
        b1Sub: "Shadowed Crater Geometric Fit",
        b2Title: "GLOBAL BUNDLE ADJUST",
        b2Sub: "Multi-Tile Seam-Free Mosaic",
      },
      optic: {
        inTitle: "VISION BACKBONE INGEST",
        inSub: "Fine-Tuned PyTorch Detection Graph",
        midTitle: "ONNX EXPORT & CALIBRATION",
        midSub: "Activation Range KL Calibration",
        b0Title: "PYTORCH FP32 BASELINE",
        b0Sub: "Python Eager Reference (~12 FPS)",
        b1Title: "INT8 CALIBRATION",
        b1Sub: "Verified Entropy Quantizer",
        b2Title: "C++ TENSORRT RUNTIME",
        b2Sub: "Async Compute Target (60+ FPS)",
      },
      sanctuary: {
        inTitle: "STUDENT WELLNESS INPUT",
        inSub: "Companion Chat & Daily Check-In",
        midTitle: "SUPPORTIVE CARE ROUTER",
        midSub: "Mood Patterns & Crisis Resources",
        b0Title: "4-7-8 GUIDED BREATHING",
        b0Sub: "Interactive Cadence Grounding",
        b1Title: "SANCTUARY AI COMPANION",
        b1Sub: "Empathetic Prompt + 30-Day Mood",
        b2Title: "COUNSELLOR INBOX HUB",
        b2Sub: "Schedule & Session Management",
      },
      saksham: {
        inTitle: "DISASTER DRILL SELECTION",
        inSub: "Interactive Response Modules",
        midTitle: "SAKSHAM READINESS ENGINE",
        midSub: "Timed Quizzes & Safety Guides",
        b0Title: "EARTHQUAKE PROTOCOL",
        b0Sub: "Structural Safety & Quake Drills",
        b1Title: "FLOOD PREPAREDNESS",
        b1Sub: "Evacuation Checklists & Kits",
        b2Title: "FIRE EMERGENCY MODULE",
        b2Sub: "Hazard Triage & Readiness Score",
      },
    };
    const pSpec = pipelineMap[project.slug];
    const br = scenario.activeBranch;
    const cx = 544;

    drawBusWire(ctx, [[cx, 314], [cx, 378]], true, cfg.packetColor, packetPhase);
    drawBusWire(
      ctx,
      [[cx - 120, 460], [220, 460], [220, 588]],
      br === 0,
      cfg.packetColor,
      packetPhase,
      "PATH A",
      290,
      454
    );
    drawBusWire(
      ctx,
      [[cx, 460], [cx, 588]],
      br === 1,
      cfg.packetColor,
      packetPhase,
      "PATH B",
      cx + 42,
      522
    );
    drawBusWire(
      ctx,
      [[cx + 120, 460], [868, 460], [868, 588]],
      br === 2,
      cfg.packetColor,
      packetPhase,
      "PATH C",
      798,
      454
    );

    drawDiagramNode(
      ctx,
      cx - 210,
      238,
      420,
      76,
      pSpec.inTitle,
      pSpec.inSub,
      true,
      cfg.packetColor
    );
    drawDiagramNode(
      ctx,
      cx - 210,
      378,
      420,
      82,
      pSpec.midTitle,
      pSpec.midSub,
      true,
      cfg.packetColor
    );
    drawDiagramNode(
      ctx,
      76,
      588,
      288,
      86,
      pSpec.b0Title,
      pSpec.b0Sub,
      br === 0,
      cfg.packetColor
    );
    drawDiagramNode(
      ctx,
      400,
      588,
      288,
      86,
      pSpec.b1Title,
      pSpec.b1Sub,
      br === 1,
      cfg.packetColor
    );
    drawDiagramNode(
      ctx,
      724,
      588,
      290,
      86,
      pSpec.b2Title,
      pSpec.b2Sub,
      br === 2,
      cfg.packetColor
    );
  }

  // Bottom Scenario Telemetry Readout Strip inside Diagram panel
  roundRectPath(ctx, 74, 718, 940, 44, 6);
  ctx.fillStyle = "#141A23";
  ctx.fill();
  ctx.textAlign = "left";
  ctx.font = "600 15px 'JetBrains Mono', 'Courier New', monospace";
  ctx.fillStyle = "#CBD5E1";
  ctx.fillText(`ROUTE TRACE: ${scenario.routeLabel}`, 94, 745);
  ctx.textAlign = "right";
  ctx.fillStyle = cfg.packetColor;
  ctx.fillText(scenario.simMetricText, 994, 745);

  // 4. Right Panel: Measured Spec Benchmarks + Live Rolling Latency Histogram + Hardware Stack
  roundRectPath(ctx, 1064, 174, 488, 206, 10);
  ctx.fillStyle = "#0F1319";
  ctx.fill();
  ctx.strokeStyle = "#222B38";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.font = "700 15px 'JetBrains Mono', 'Courier New', monospace";
  ctx.fillStyle = "#94A3B8";
  ctx.fillText("PROJECT SPECS & BENCHMARK TARGETS", 1090, 206);

  cfg.specs.forEach((sp, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const bx = 1090 + col * 222;
    const by = 224 + row * 72;
    roundRectPath(ctx, bx, by, 210, 62, 6);
    ctx.fillStyle = "#141B24";
    ctx.fill();
    ctx.font = "700 20px 'JetBrains Mono', 'Courier New', monospace";
    ctx.fillStyle = i === 0 ? cfg.packetColor : "#F8FAFC";
    ctx.fillText(sp.value, bx + 14, by + 30, 184);
    ctx.font = "500 12px 'JetBrains Mono', 'Courier New', monospace";
    ctx.fillStyle = "#7F8E9F";
    ctx.fillText(sp.label.toUpperCase(), bx + 14, by + 50, 184);
  });

  // Middle Right Box: Simulated Latency Oscilloscope Histogram
  roundRectPath(ctx, 1064, 398, 488, 224, 10);
  ctx.fillStyle = "#0F1319";
  ctx.fill();
  ctx.strokeStyle = "#222B38";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.font = "700 14px 'JetBrains Mono', 'Courier New', monospace";
  ctx.fillStyle = "#94A3B8";
  ctx.fillText("SIMULATED PATH LATENCY TRACE (MS)", 1090, 428);

  ctx.textAlign = "right";
  ctx.fillStyle = cfg.packetColor;
  ctx.fillText(`EST ${scenario.simLatencyMs}ms`, 1528, 428);

  // Rolling 24-bar sparkline driven cleanly by animTime
  const barCount = 24;
  const chartX = 1090;
  const chartY = 446;
  const chartW = 436;
  const chartH = 148;

  ctx.fillStyle = "#0B0E13";
  roundRectPath(ctx, chartX, chartY, chartW, chartH, 6);
  ctx.fill();

  for (let i = 0; i < barCount; i += 1) {
    const wave =
      Math.sin(animTime * 4.5 + i * 0.55) * 0.5 +
      Math.cos(animTime * 2.3 + i * 1.1) * 0.5;
    const normVal = clamp01(
      (scenario.telemetryBase + wave * scenario.telemetryJitter) / 100
    );
    const barH = Math.max(10, normVal * (chartH - 22));
    const bx = chartX + 12 + i * 17.5;
    const by = chartY + chartH - 10 - barH;
    ctx.fillStyle = i >= barCount - 3 ? cfg.packetColor : "rgba(148, 163, 184, 0.35)";
    ctx.fillRect(bx, by, 12, barH);
  }

  // Bottom Right Box: Hardware & Runtime Stack Tags
  roundRectPath(ctx, 1064, 640, 488, 142, 10);
  ctx.fillStyle = "#0F1319";
  ctx.fill();
  ctx.strokeStyle = "#222B38";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.font = "700 14px 'JetBrains Mono', 'Courier New', monospace";
  ctx.fillStyle = "#94A3B8";
  ctx.fillText("HARDWARE & SOFTWARE STACK", 1090, 670);

  let sx = 1090;
  let sy = 690;
  ctx.font = "600 13px 'JetBrains Mono', 'Courier New', monospace";
  for (const tag of project.tags.slice(0, 6)) {
    const label = tag.toUpperCase();
    const tw = ctx.measureText(label).width + 22;
    if (sx + tw > 1534) {
      sx = 1090;
      sy += 38;
    }
    roundRectPath(ctx, sx, sy, tw, 28, 5);
    ctx.fillStyle = "#171E28";
    ctx.fill();
    ctx.strokeStyle = "#2E3A4A";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = "#D5DFEA";
    ctx.fillText(label, sx + 11, sy + 19);
    sx += tw + 10;
  }

  // 5. Bottom Workstation Console Footer Toolbar (Integrated into 3D OLED, Zero Floating DOM)
  const secondaryLabel = project.githubUrl
    ? "OPEN SOURCE REPO ON GITHUB  ↗"
    : project.liveUrl
    ? "LAUNCH LIVE PLATFORM DEMO  ↗"
    : "VIEW FULL ARCHITECTURE SPEC  ->";

  const footerDefs: { action: DockScreenAction; label: string; accent: boolean }[] = [
    { action: "explore", label: "EXPLORE DEEP LAB & CASE STUDY  ->", accent: true },
    { action: "github", label: secondaryLabel, accent: false },
    { action: "eject", label: "EJECT CARTRIDGE FROM BAY  [ESC]", accent: false },
  ];

  FOOTER_HIT_RECTS.forEach((rect, idx) => {
    const def = footerDefs[idx];
    const isHov = hoveredAction === def.action;

    roundRectPath(ctx, rect.x, rect.y, rect.w, rect.h, 8);
    if (def.action === "eject") {
      ctx.fillStyle = isHov ? "#2E1512" : "#181214";
      ctx.strokeStyle = isHov ? "#FB7185" : "#4A2729";
    } else if (def.accent) {
      ctx.fillStyle = isHov ? "#B8531E" : "#9C4215";
      ctx.strokeStyle = isHov ? "#FDBA74" : "#EA580C";
    } else {
      ctx.fillStyle = isHov ? "#1E2733" : "#131922";
      ctx.strokeStyle = isHov ? "#64748B" : "#2D3748";
    }
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.font = "700 18px 'JetBrains Mono', 'Courier New', monospace";
    ctx.fillStyle =
      def.action === "eject" && isHov
        ? "#FDA4AF"
        : def.accent
        ? "#FFFFFF"
        : "#E2E8F0";
    ctx.fillText(def.label, rect.x + rect.w / 2, rect.y + 41);
  });
}

function TrayNameplate({
  index,
  title,
  position,
  isHighlighted,
}: {
  index: string;
  title: string;
  position: [number, number, number];
  isHighlighted: boolean;
}) {
  const plateCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const plateTexRef = useRef<THREE.CanvasTexture | null>(null);
  const plateMatRef = useRef<THREE.MeshStandardMaterial | null>(null);

  useEffect(() => {
    const canvas = plateCanvasRef.current ?? document.createElement("canvas");
    plateCanvasRef.current = canvas;
    canvas.width = 512;
    canvas.height = 128;

    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = isHighlighted ? "#231A15" : "#16181C";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.strokeStyle = isHighlighted ? "#D95D24" : "#3E434D";
      ctx.lineWidth = 4;
      ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);

      ctx.fillStyle = isHighlighted ? "#F47842" : "#D95D24";
      ctx.fillRect(16, 20, 10, canvas.height - 40);

      ctx.fillStyle = isHighlighted ? "#FFF3EA" : "#EBE7E0";
      ctx.font = "700 34px 'JetBrains Mono', 'Courier New', monospace";
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.fillText(`${index}  ${title.toUpperCase()}`, 44, canvas.height / 2 + 2);
    }

    if (!plateTexRef.current) {
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      plateTexRef.current = tex;
    } else {
      plateTexRef.current.needsUpdate = true;
    }

    if (plateMatRef.current) {
      plateMatRef.current.map = plateTexRef.current;
      plateMatRef.current.needsUpdate = true;
    }
  }, [index, title, isHighlighted]);

  useEffect(() => {
    return () => {
      plateTexRef.current?.dispose();
    };
  }, []);

  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[0.35, 0.088]} />
      <meshStandardMaterial ref={plateMatRef} roughness={0.42} metalness={0.28} />
    </mesh>
  );
}

/**
 * Station B & C hardware modules, articulated tray retention latches,
 * multi-stage mechanical docking rails, physical 3D Eject switch, and live OLED workstation.
 */
export function ModuleTrayAndDock({
  materials,
  qualityTier,
  pointerRef,
  dockedSlug,
  hoveredSlug,
  activeQueryIdx,
  hoveredDockAction,
  dockTrackingRef,
  onHoverSlug,
  onHoverDockAction,
  onWorkstationReadyChange,
}: {
  materials: BenchMaterialSet;
  qualityTier: BenchQualityTier;
  pointerRef: MutableRefObject<{ x: number; y: number }>;
  activeStation?: BenchStationId;
  dockedSlug: Project["slug"] | null;
  hoveredSlug: Project["slug"] | null;
  activeQueryIdx: number;
  hoveredDockAction: DockScreenAction | null;
  dockTrackingRef?: MutableRefObject<DockTrackingState>;
  onHoverSlug: (slug: Project["slug"] | null) => void;
  onHoverDockAction: (action: DockScreenAction | null) => void;
  onWorkstationReadyChange?: (ready: boolean) => void;
  onSelectProject?: (slug: Project["slug"]) => void;
  onDockAction?: (action: DockScreenAction) => void;
}) {
  const { camera } = useThree();
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const pointerNDC = useRef(new THREE.Vector2());

  const moduleRefs = useRef<Partial<Record<Project["slug"], THREE.Group>>>({});
  const latchRefs = useRef<THREE.Group[]>([]);
  const ejectBtnGroupRef = useRef<THREE.Group>(null);
  const ejectPlungerRef = useRef<THREE.Mesh>(null);
  const dockLedMeshRef = useRef<THREE.Mesh>(null);
  const screenHingeRef = useRef<THREE.Group>(null);
  const screenPlaneRef = useRef<THREE.Mesh>(null);
  const screenMatRef = useRef<THREE.MeshStandardMaterial | null>(null);

  const screenCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const screenTexRef = useRef<THREE.CanvasTexture | null>(null);

  const dockProgressRef = useRef<Record<Project["slug"], number>>({
    vyom: 0,
    sparc: 0,
    optic: 0,
    sanctuary: 0,
    saksham: 0,
  });

  const lockTimestampRef = useRef<Record<string, number>>({});
  const traceStart = useRef<number | null>(null);
  const lastDrawTimeRef = useRef<number>(-10);

  const dockStateRef = useRef<{
    lockedSlug: Project["slug"] | null;
    isReady: boolean;
    bootedReady: boolean;
  }>({ lockedSlug: null, isReady: false, bootedReady: false });

  const hingeInitRef = useRef(false);

  useEffect(() => {
    if (screenHingeRef.current && !hingeInitRef.current) {
      screenHingeRef.current.rotation.x = -1.48;
      hingeInitRef.current = true;
    }
    if (dockLedMeshRef.current && !dockLedMeshRef.current.userData.matInit) {
      dockLedMeshRef.current.material = materials.safetyOrangeLed;
      dockLedMeshRef.current.userData.matInit = true;
    }
    if (ejectPlungerRef.current && !ejectPlungerRef.current.userData.posInit) {
      ejectPlungerRef.current.position.y = 0.012;
      ejectPlungerRef.current.userData.posInit = true;
    }
  }, [materials.safetyOrangeLed]);

  useEffect(() => {
    const canvas = screenCanvasRef.current ?? document.createElement("canvas");
    screenCanvasRef.current = canvas;
    canvas.width = WORKSTATION_W;
    canvas.height = WORKSTATION_H;

    drawWorkstationCanvas(canvas, null, false, 0, 0, 0, null);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 2;
    screenTexRef.current = tex;

    if (screenMatRef.current) {
      screenMatRef.current.map = screenTexRef.current;
      screenMatRef.current.emissiveMap = screenTexRef.current;
      screenMatRef.current.needsUpdate = true;
    }
    return () => tex.dispose();
  }, []);

  useEffect(() => {
    lockTimestampRef.current = {};
    dockStateRef.current.bootedReady = false;
    dockStateRef.current.isReady = false;
  }, [dockedSlug]);

  useEffect(() => {
    traceStart.current = null;
  }, [activeQueryIdx, dockedSlug]);

  // Redraw immediately when interaction props change
  useEffect(() => {
    lastDrawTimeRef.current = -10;
  }, [dockedSlug, activeQueryIdx, hoveredDockAction]);

  const dockedProject = useMemo(
    () => PROJECTS.find((p) => p.slug === dockedSlug) ?? null,
    [dockedSlug]
  );

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.35);
    const now = state.clock.elapsedTime;
    const isReduced = qualityTier === "reduced-motion";

    // 1. Raycast pointer across tray cartridges, 3D workstation UI buttons, and physical Eject switch
    pointerNDC.current.set(pointerRef.current.x, pointerRef.current.y);
    raycaster.setFromCamera(pointerNDC.current, camera);

    const moduleTargets = PROJECTS.map((p) => moduleRefs.current[p.slug]).filter(
      Boolean
    ) as THREE.Object3D[];

    let foundHoverSlug: Project["slug"] | null = null;
    const moduleHits = raycaster.intersectObjects(moduleTargets, true);
    if (moduleHits.length > 0) {
      let obj: THREE.Object3D | null = moduleHits[0].object;
      while (obj && !obj.userData?.projectSlug) {
        obj = obj.parent;
      }
      if (obj?.userData?.projectSlug) {
        const hitSlug = obj.userData.projectSlug as Project["slug"];
        if (hitSlug !== dockedSlug) {
          foundHoverSlug = hitSlug;
        }
      }
    }
    if (foundHoverSlug !== hoveredSlug) {
      onHoverSlug(foundHoverSlug);
    }

    // Check Station C physical Eject switch & 3D OLED interactive controls
    let nextDockAction: DockScreenAction | null = null;
    if (dockedSlug && dockStateRef.current.isReady) {
      if (ejectBtnGroupRef.current) {
        const ejectHits = raycaster.intersectObject(ejectBtnGroupRef.current, true);
        if (ejectHits.length > 0) {
          nextDockAction = "physical-eject";
        }
      }

      if (!nextDockAction && screenPlaneRef.current) {
        const screenHits = raycaster.intersectObject(screenPlaneRef.current, false);
        if (screenHits.length > 0 && screenHits[0].uv) {
          const cx = screenHits[0].uv.x * WORKSTATION_W;
          const cy = (1 - screenHits[0].uv.y) * WORKSTATION_H;

          for (const rect of [...QUERY_HIT_RECTS, ...FOOTER_HIT_RECTS]) {
            if (
              cx >= rect.x &&
              cx <= rect.x + rect.w &&
              cy >= rect.y &&
              cy <= rect.y + rect.h
            ) {
              nextDockAction = rect.action;
              break;
            }
          }
        }
      }
    }

    if (nextDockAction !== hoveredDockAction) {
      onHoverDockAction(nextDockAction);
    }

    // 2. Step weighted multi-stage mechanical docking progression (no rubbery bounce)
    let highestDockP = 0;
    let activeTrackingP = 0;
    let trackX = DOCK_POS[0];
    let trackY = DOCK_POS[1];
    let trackZ = DOCK_POS[2];

    // Latest request wins. Clear the shared track before releasing a new latch.
    const returning = !isReduced && PROJECTS.some(({ slug }) =>
      slug !== dockedSlug && dockProgressRef.current[slug] > 0
    );
    PROJECTS.forEach((proj, idx) => {
      const targetP = proj.slug === dockedSlug && !returning ? 1 : 0;
      const curP = dockProgressRef.current[proj.slug];
      const nextP = isReduced
        ? targetP
        : targetP >= 0.5
        ? Math.min(1, curP + dt / 1.55)
        : Math.max(0, curP - dt / 0.92);

      dockProgressRef.current[proj.slug] = nextP;

      const trayX = TRAY_ORIGIN[0] + POCKET_OFFSETS_X[idx];
      const trayY = TRAY_ORIGIN[1];
      const trayZ = TRAY_ORIGIN[2];

      const isSlotHovered = hoveredSlug === proj.slug && dockedSlug !== proj.slug;

      // Animate spring retention latch at top of this tray pocket
      const latchGroup = latchRefs.current[idx];
      if (latchGroup) {
        // Closed resting catch = 0 rad; pre-release hover = +0.25 rad; full release = +0.92 rad
        const latchTarget =
          nextP > 0.02
            ? clamp01(nextP / 0.14) * 0.92
            : isSlotHovered
            ? 0.25
            : 0;
        latchGroup.rotation.x += (latchTarget - latchGroup.rotation.x) * (1 - Math.exp(-dt * 16));
      }

      const grp = moduleRefs.current[proj.slug];
      if (!grp) return;

      if (nextP <= 0.0001) {
        // Seated neatly in pocket with tactile hover extraction preview
        const hoverLift = isSlotHovered ? 0.016 : 0;
        const hoverTilt = isSlotHovered ? -0.02 : 0;
        grp.position.x = trayX;
        grp.position.y += (trayY + hoverLift - grp.position.y) * (1 - Math.exp(-dt * 14));
        grp.position.z = trayZ;
        grp.rotation.x += (hoverTilt - grp.rotation.x) * (1 - Math.exp(-dt * 14));
        grp.rotation.y = 0;
        grp.rotation.z = 0;
        return;
      }

      if (proj.slug === dockedSlug) {
        highestDockP = nextP;
        activeTrackingP = nextP;
      }

      let x = trayX;
      let y = trayY;
      let z = trayZ;

      // Stage 1 (0.00 - 0.14): Retention latch opens & module unseats forward/up
      if (nextP < 0.14) {
        const s1 = smoothstep(0.03, 0.14, nextP);
        y = trayY + 0.128 * s1;
        z = trayZ + 0.016 * s1;
      }
      // Stage 2 (0.14 - 0.44): High lift clear of pocket walls & transit toward dock guide rails
      else if (nextP < 0.44) {
        const s2 = smoothstep(0.14, 0.44, nextP);
        const arc = Math.sin(Math.PI * s2);
        x = THREE.MathUtils.lerp(trayX, DOCK_POS[0], s2);
        y = THREE.MathUtils.lerp(trayY + 0.128, 0.162, s2) + 0.042 * arc;
        z = THREE.MathUtils.lerp(trayZ + 0.016, DOCK_POS[2] + 0.15, s2);
      }
      // Stage 3 (0.44 - 0.66): Descend squarely onto Titanium alignment rails
      else if (nextP < 0.66) {
        const s3 = smoothstep(0.44, 0.66, nextP);
        x = DOCK_POS[0];
        y = THREE.MathUtils.lerp(0.162, DOCK_POS[1], s3);
        z = DOCK_POS[2] + 0.15;
      }
      // Stage 4 (0.66 - 0.84): Linear mechanical slide into 12-pin card-edge socket (6mm over-travel)
      else if (nextP < 0.84) {
        const s4 = smoothstep(0.66, 0.84, nextP);
        x = DOCK_POS[0];
        y = DOCK_POS[1];
        z = THREE.MathUtils.lerp(DOCK_POS[2] + 0.15, DOCK_POS[2] - 0.007, s4);
      }
      // Stage 5 (0.84 - 1.00): Precision locking detent snap back into resting seat
      else {
        const s5 = smoothstep(0.84, 0.91, nextP);
        x = DOCK_POS[0];
        y = DOCK_POS[1];
        z = THREE.MathUtils.lerp(DOCK_POS[2] - 0.007, DOCK_POS[2], s5);
      }

      grp.position.set(x, y, z);
      grp.rotation.set(0, 0, 0);

      if (proj.slug === dockedSlug) {
        trackX = x;
        trackY = y;
        trackZ = z;
      }
    });

    // Update optional CameraRig tracking target smoothly during module flight
    if (dockTrackingRef) {
      if (dockedSlug && activeTrackingP > 0.08 && activeTrackingP < 0.72) {
        dockTrackingRef.current.weight = Math.sin(
          Math.PI * smoothstep(0.08, 0.72, activeTrackingP)
        );
        dockTrackingRef.current.x = trackX;
        dockTrackingRef.current.y = trackY;
        dockTrackingRef.current.z = trackZ;
      } else {
        dockTrackingRef.current.weight = 0;
      }
    }

    // Track lock moment for hardware boot sequence + status LED color
    const isLocked = Boolean(dockedSlug && highestDockP >= 0.89);
    if (isLocked && dockedSlug && lockTimestampRef.current[dockedSlug] === undefined) {
      lockTimestampRef.current[dockedSlug] = now;
    } else if (!dockedSlug) {
      lockTimestampRef.current = {};
    }

    if (dockLedMeshRef.current) {
      dockLedMeshRef.current.material = isLocked
        ? materials.sageLed
        : dockedSlug
        ? materials.amberLed
        : materials.safetyOrangeLed;
    }

    // Depress physical 3D Eject Plunger slightly on hover or eject pulse
    if (ejectPlungerRef.current) {
      const targetPy =
        hoveredDockAction === "physical-eject" ? 0.009 : isLocked ? 0.015 : 0.012;
      ejectPlungerRef.current.position.y +=
        (targetPy - ejectPlungerRef.current.position.y) * Math.min(1, dt * 18);
    }

    // Unfold 3D Workstation Monitor smoothly once cartridge locks cleanly
    const hingeTarget = smoothstep(0.84, 1, highestDockP);
    const unfoldT = isReduced ? hingeTarget : THREE.MathUtils.damp(
      ((screenHingeRef.current?.rotation.x ?? -1.48) + 1.48) / 1.26, hingeTarget, 14, dt
    );
    if (screenHingeRef.current) {
      screenHingeRef.current.rotation.x = THREE.MathUtils.lerp(-1.48, -0.22, unfoldT);
    }

    const screenReady = isLocked && unfoldT > 0.45 && Boolean(dockedProject);
    dockStateRef.current.isReady = screenReady && (isReduced || dockStateRef.current.bootedReady);
    dockStateRef.current.lockedSlug = isLocked ? dockedSlug : null;

    // 3. Throttled 15fps OLED Workstation Texture Update (only draws when open/changed)
    const bootElapsed =
      dockedSlug && lockTimestampRef.current[dockedSlug] !== undefined
        ? Math.max(0, now - lockTimestampRef.current[dockedSlug])
        : 0;

    const bootedNow = Boolean(
      dockedSlug &&
        ((unfoldT >= 0.99 && (isReduced || bootElapsed >= 0.45)) ||
          dockStateRef.current.bootedReady)
    );
    if (bootedNow !== dockStateRef.current.bootedReady) {
      dockStateRef.current.bootedReady = bootedNow;
      onWorkstationReadyChange?.(bootedNow);
    }

    const camDistance = Math.abs(camera.position.x - DOCK_POS[0]);
    if (screenCanvasRef.current && screenTexRef.current && camDistance < 3.8) {
      // Animate two packet traversals per query, then retain the uploaded frame.
      if (bootedNow && traceStart.current === null) traceStart.current = now;
      const elapsed = now - (traceStart.current ?? now);
      const drawInterval = isReduced || !dockedSlug || elapsed > 3.1
        ? Infinity : screenReady ? 0.067 : 0.1;
      if (lastDrawTimeRef.current < 0 || now - lastDrawTimeRef.current >= drawInterval) {
        lastDrawTimeRef.current = now;
        drawWorkstationCanvas(
          screenCanvasRef.current,
          dockedProject,
          screenReady,
          isReduced ? 1.0 : bootElapsed,
          isReduced ? 0 : Math.min(elapsed, 3.07),
          activeQueryIdx,
          hoveredDockAction
        );
        screenTexRef.current.needsUpdate = true;
      }
    }
  });

  return (
    <group name="StationB_TrayAndStationC_Dock">
      {/* Recessed Nameplates Along Front Rim of Station B Tray */}
      {PROJECTS.map((proj, idx) => {
        const px = TRAY_ORIGIN[0] + POCKET_OFFSETS_X[idx];
        return (
          <TrayNameplate
            key={`plate-${proj.slug}`}
            index={proj.number}
            title={proj.title}
            position={[px, 0.053, TRAY_ORIGIN[2] + 0.79]}
            isHighlighted={hoveredSlug === proj.slug || dockedSlug === proj.slug}
          />
        );
      })}

      {/* Spring-Loaded Retention Latches at Top Edge of Each Tray Pocket */}
      {PROJECTS.map((proj, idx) => {
        const px = TRAY_ORIGIN[0] + POCKET_OFFSETS_X[idx];
        return (
          <group
            key={`latch-${proj.slug}`}
            position={[px, 0.064, TRAY_ORIGIN[2] - 0.675]}
          >
            {/* Fixed Molded Polymer Hinge Pivot Block */}
            <RoundedBox
              args={[0.16, 0.016, 0.026]}
              radius={0.004}
              smoothness={2}
              material={materials.mattePolymer}
            />
            {/* Pivoting Retention Catch Finger */}
            <group
              ref={(el) => {
                if (el) latchRefs.current[idx] = el;
              }}
            >
              <RoundedBox
                args={[0.12, 0.012, 0.048]}
                radius={0.003}
                smoothness={2}
                position={[0, 0.012, 0.022]}
                castShadow
                material={materials.titanium}
              />
              <mesh position={[0, 0.019, 0.036]} material={materials.safetyOrange}>
                <boxGeometry args={[0.08, 0.003, 0.01]} />
              </mesh>
            </group>
          </group>
        );
      })}

      {/* 5 Hardware Project Cartridges (Unified Bus Standard + Active Internal Behavior) */}
      {PROJECTS.map((proj, idx) => {
        const initX = TRAY_ORIGIN[0] + POCKET_OFFSETS_X[idx];
        return (
          <group
            key={proj.slug}
            ref={(el) => {
              if (el) {
                moduleRefs.current[proj.slug] = el;
                if (!el.userData.posInit) {
                  el.position.set(initX, TRAY_ORIGIN[1], TRAY_ORIGIN[2]);
                  el.userData.posInit = true;
                }
              }
            }}
            userData={{ projectSlug: proj.slug }}
          >
            <ProjectArtifactMesh
              slug={proj.slug}
              materials={materials}
              animated={qualityTier !== "reduced-motion"}
              isDocked={dockedSlug === proj.slug}
              activeQueryIdx={activeQueryIdx}
            />
          </group>
        );
      })}

      {/* Dock Bay Status LED + Physical Tactile 3D Eject Button on Right Cradle Apron */}
      <group
        ref={ejectBtnGroupRef}
        position={[DOCK_POS[0] + 0.495, 0.058, 0.34]}
        userData={{ dockAction: "physical-eject" }}
      >
        {/* Dock Lock LED Indicator (material mutated in useFrame) */}
        <mesh ref={dockLedMeshRef} position={[-0.08, 0.006, 0]}>
          <cylinderGeometry args={[0.014, 0.014, 0.008, 16]} />
        </mesh>

        {/* Machined Anodized Switch Bezel */}
        <RoundedBox
          args={[0.11, 0.016, 0.14]}
          radius={0.005}
          smoothness={3}
          position={[0.025, 0.004, 0]}
          castShadow
          material={materials.matteCarbon}
        />
        {/* Recessed Tactile Orange Plunger Key (Y depressed in useFrame) */}
        <mesh
          ref={ejectPlungerRef}
          position-x={0.025}
          position-z={0}
          castShadow
          material={
            hoveredDockAction === "physical-eject"
              ? materials.amberLed
              : materials.safetyOrange
          }
        >
          <boxGeometry args={[0.072, 0.014, 0.095]} />
        </mesh>
      </group>

      {/* Station C Articulated CNC OLED Workstation Monitor (rotation.x owned solely by useFrame) */}
      <group
        ref={screenHingeRef}
        position-x={DOCK_POS[0]}
        position-y={0.072}
        position-z={-0.69}
      >
        {/* Twin Titanium Friction Hinge Barrel */}
        <mesh
          position={[0, 0, 0]}
          rotation={[0, 0, Math.PI / 2]}
          material={materials.matteCarbon}
          castShadow
        >
          <cylinderGeometry args={[0.026, 0.026, 0.88, 24]} />
        </mesh>

        {/* Unibody CNC Monitor Chassis (Dark Matte Anodized Frame) */}
        <RoundedBox
          args={[SCREEN_WIDTH, SCREEN_HEIGHT, 0.032]}
          radius={0.018}
          smoothness={4}
          position={[0, SCREEN_HEIGHT / 2 + 0.08, -0.018]}
          receiveShadow
          material={materials.matteCarbon}
        />

        {/* Crisp Live Anti-Glare OLED Workstation Plane */}
        <mesh ref={screenPlaneRef} position={[0, SCREEN_HEIGHT / 2 + 0.08, 0]}>
          <planeGeometry args={[SCREEN_INNER_W, SCREEN_INNER_H]} />
          <meshStandardMaterial
            ref={screenMatRef}
            color="#0C0F14"
            emissive="#FFFFFF"
            emissiveIntensity={0.96}
            roughness={0.78}
            metalness={0.0}
            envMapIntensity={0.04}
          />
        </mesh>

        {/* Subtle AR Sapphire Cover Glass */}
        <mesh
          position={[0, SCREEN_HEIGHT / 2 + 0.08, 0.004]}
          material={materials.displayGlass}
        >
          <planeGeometry args={[SCREEN_INNER_W, SCREEN_INNER_H]} />
        </mesh>
      </group>
    </group>
  );
}
