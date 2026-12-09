"use client";

import { Activity } from "lucide-react";
import { type ReactNode, useState, useSyncExternalStore } from "react";
import { CipherText } from "@/components/CipherText";
import { useSystem } from "@/context/SystemContext";
import type { Project } from "@/data/projects";
import { playHoverSound } from "@/lib/sound";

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

type NodeInfo = {
  id: string;
  label: string;
  status: string;
  description: string;
};

const NODE_DETAILS: Record<Project["slug"], Record<string, NodeInfo>> = {
  vyom: {
    ch2: {
      id: "ch2",
      label: "Chandrayaan-2 (OHRC / IIRS)",
      status: "INPUT // 0.25m–80m GSD",
      description:
        "High-resolution panchromatic & hyperspectral lunar imagery captured under extreme 2°–5° polar sun angles.",
    },
    ref: {
      id: "ref",
      label: "Reference (NASA LRO / SELENE)",
      status: "INPUT // OPPOSING AZIMUTH",
      description:
        "Multi-mission orbital reference tiles exhibiting inverted crater shadow polarity and radiometric scale shifts.",
    },
    phase: {
      id: "phase",
      label: "Phase Congruency",
      status: "STAGE 01 // FREQUENCY DOMAIN",
      description:
        "Log-Gabor wavelet phase congruency extracts illumination-invariant edges regardless of contrast or shadow inversion.",
    },
    diffusion: {
      id: "diffusion",
      label: "Non-Linear Diffusion & Consensus",
      status: "STAGE 02 // KEYPOINT MATCHING",
      description:
        "Edge-preserving non-linear diffusion paired with spatial crater-rim consensus filtering to reject false outliers.",
    },
    homography: {
      id: "homography",
      label: "8-DOF Homography",
      status: "STAGE 03 // PROJECTIVE SOLVER",
      description:
        "RANSAC-refined 8-degree-of-freedom projective transformation resolving oblique orbital off-nadir geometry.",
    },
    mosaic: {
      id: "mosaic",
      label: "Sub-Pixel Aligned Lunar Mosaic",
      status: "LOCKED // SUB-PIXEL",
      description:
        "Co-registered multi-sensor orbital stack ready for downstream landing-site hazard mapping and spectral fusion.",
    },
  },
  sparc: {
    prompt: {
      id: "prompt",
      label: "User Prompt",
      status: "INGRESS // OPENAI-COMPATIBLE",
      description:
        "Application prompt intercepted transparently at the FastAPI gateway with embedding generation.",
    },
    proxy: {
      id: "proxy",
      label: "SPARC Proxy",
      status: "CORE // ADAPTIVE GATEWAY",
      description:
        "Evaluates semantic vector proximity before scoring prompt reasoning complexity to minimize cost and latency.",
    },
    cache: {
      id: "cache",
      label: "Vector Semantic Cache",
      status: "CACHE HIT (<15ms)",
      description:
        "High-similarity queries short-circuit immediately and return cached completions in under 15ms at zero inference cost.",
    },
    router: {
      id: "router",
      label: "Complexity Router",
      status: "POLICY // TASK CLASSIFIER",
      description:
        "Separates lightweight formatting/extraction tasks from multi-step reasoning, code synthesis, and deep analysis.",
    },
    local: {
      id: "local",
      label: "Local Lightweight LLM",
      status: "FAST TIER // ZERO COST",
      description:
        "Handles simple queries locally with near-zero marginal API spend and predictable low latency.",
    },
    frontier: {
      id: "frontier",
      label: "Frontier Cloud LLM",
      status: "REASONING TIER // GPT-4o & CLAUDE",
      description:
        "Reserved exclusively for complex reasoning prompts where frontier model fidelity is required.",
    },
  },
  optic: {
    pytorch: {
      id: "pytorch",
      label: "PyTorch Model (FP32)",
      status: "STAGE 01 // ~14 FPS BASELINE",
      description:
        "Fine-tuned 32-bit floating-point detection/tracking weights bound by Python runtime overhead and high VRAM bandwidth.",
    },
    onnx: {
      id: "onnx",
      label: "ONNX Graph Export",
      status: "STAGE 02 // STATIC GRAPH IR",
      description:
        "Constant-folded static computation graph with fused Conv-BN-SiLU layers prepared for TensorRT graph optimization.",
    },
    calibration: {
      id: "calibration",
      label: "INT8 Calibration",
      status: "STAGE 03 // 32→16→8-BIT",
      description:
        "Entropy-calibrated dynamic range profiling compresses activations from 32-bit down to 8-bit integers without mAP collapse.",
    },
    tensorrt: {
      id: "tensorrt",
      label: "C++ TensorRT Engine",
      status: "TARGET: 60+ FPS // ~28% VRAM",
      description:
        "Zero-overhead asynchronous CUDA execution engine delivering real-time 60+ FPS throughput on edge GPUs.",
    },
  },
  sanctuary: {
    student: {
      id: "student",
      label: "Student Portal",
      status: "INPUT // 4-7-8 & MOOD LOGS",
      description:
        "Mobile-first interface providing 30-day mood check-ins, 4-7-8 guided breathing exercises, and live counsellor matching.",
    },
    counsellor: {
      id: "counsellor",
      label: "Counsellor Workspace",
      status: "TRIAGE // INBOX & SCHEDULING",
      description:
        "Dedicated clinical workflow with request inbox, availability schedule management, session tracking, and resource curation.",
    },
    ai_companion: {
      id: "ai_companion",
      label: "Sanctuary AI Companion",
      status: "INFERENCE // DEEPSEEK & LING-2.6-1T",
      description:
        "24/7 empathetic conversational engine served via HuggingFace Inference API for immediate emotional de-escalation.",
    },
    postgres: {
      id: "postgres",
      label: "PostgreSQL (Supabase / Neon)",
      status: "STORAGE // 30-DAY ANALYTICS",
      description:
        "Relational persistence layer for mood trends, counsellor availability slots, session continuity, and curated media libraries.",
    },
    vercel_edge: {
      id: "vercel_edge",
      label: "Next.js App Router + CSS Modules",
      status: "DEPLOY // VERCEL PRODUCTION",
      description:
        "Pure CSS Modules/Variables glassmorphism system with zero Tailwind reliance, staggered entrances, and skeleton loaders.",
    },
  },
  saksham: {
    hazards: {
      id: "hazards",
      label: "Hazard Curriculum",
      status: "MODULES // EARTHQUAKE • FLOOD • FIRE",
      description:
        "Domain-structured institutional safety modules replacing passive theory with interactive visual protocols.",
    },
    learning_flow: {
      id: "learning_flow",
      label: "6-Stage Learning Flow",
      status: "FLOW // BEFORE → DURING → AFTER",
      description:
        "Structured pedagogy: What happens? → BEFORE → DURING → AFTER → Do's & Don'ts → Quick Assessment.",
    },
    scenarios: {
      id: "scenarios",
      label: "Scenario Practice Engine",
      status: "SIMULATION // DECISION TREES",
      description:
        "Realistic emergency branching drills identifying response gaps and weak areas under simulated time pressure.",
    },
    readiness: {
      id: "readiness",
      label: "SAKSHAM Readiness Score",
      status: "OUTPUT // INSTITUTIONAL METRIC",
      description:
        "Automated Student Dashboard readiness score aggregating quizzes, scenario mastery, and instant emergency resources.",
    },
  },
};

type DiagramProps = {
  activeNodeId: string | null;
  onHoverNode: (id: string | null) => void;
  reducedMotion: boolean;
  themeAccent: string;
  accentRgba: (alpha: number) => string;
};

function VyomDiagram({
  activeNodeId,
  onHoverNode,
  reducedMotion,
  themeAccent,
  accentRgba,
}: DiagramProps): ReactNode {
  const strokeFor = (id: string, isOutput = false) =>
    activeNodeId === id
      ? themeAccent
      : isOutput
        ? accentRgba(0.45)
        : "rgba(244, 246, 250, 0.16)";

  return (
    <svg
      viewBox="0 0 960 400"
      className="block h-auto w-full"
      role="img"
      aria-label="VYOM Multi-Modal Lunar Registration Pipeline Architecture Diagram"
    >
      <defs>
        <filter id="vyom-glow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="3.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <path id="vyom-path-top-in" d="M 226 118 C 266 118, 268 182, 304 188" />
        <path id="vyom-path-bot-in" d="M 226 282 C 266 282, 268 218, 304 212" />
        <path id="vyom-path-1-2" d="M 454 200 L 490 200" />
        <path id="vyom-path-2-3" d="M 640 200 L 676 200" />
        <path id="vyom-path-3-out" d="M 796 200 L 826 200" />
        <path
          id="vyom-full-top"
          d="M 226 118 C 266 118, 268 182, 304 188 L 454 200 L 490 200 L 640 200 L 676 200 L 826 200"
        />
        <path
          id="vyom-full-bot"
          d="M 226 282 C 266 282, 268 218, 304 212 L 454 200 L 490 200 L 640 200 L 676 200 L 826 200"
        />
      </defs>

      {/* Connector Base Lines */}
      <g fill="none" stroke="#8E95A5" strokeOpacity="0.35" strokeWidth="1.5">
        <use href="#vyom-path-top-in" />
        <use href="#vyom-path-bot-in" />
        <use href="#vyom-path-1-2" />
        <use href="#vyom-path-2-3" />
        <use href="#vyom-path-3-out" />
      </g>

      {/* Animated Cyan Signal Paths */}
      <g
        fill="none"
        stroke={themeAccent}
        strokeOpacity="0.65"
        strokeWidth="1.75"
        strokeDasharray="6 10"
      >
        <path d="M 226 118 C 266 118, 268 182, 304 188">
          {!reducedMotion && (
            <animate
              attributeName="stroke-dashoffset"
              from="32"
              to="0"
              dur="1.4s"
              repeatCount="indefinite"
            />
          )}
        </path>
        <path d="M 226 282 C 266 282, 268 218, 304 212">
          {!reducedMotion && (
            <animate
              attributeName="stroke-dashoffset"
              from="32"
              to="0"
              dur="1.4s"
              repeatCount="indefinite"
            />
          )}
        </path>
        <path d="M 454 200 L 490 200">
          {!reducedMotion && (
            <animate
              attributeName="stroke-dashoffset"
              from="16"
              to="0"
              dur="0.8s"
              repeatCount="indefinite"
            />
          )}
        </path>
        <path d="M 640 200 L 676 200">
          {!reducedMotion && (
            <animate
              attributeName="stroke-dashoffset"
              from="16"
              to="0"
              dur="0.8s"
              repeatCount="indefinite"
            />
          )}
        </path>
        <path d="M 796 200 L 826 200">
          {!reducedMotion && (
            <animate
              attributeName="stroke-dashoffset"
              from="16"
              to="0"
              dur="0.8s"
              repeatCount="indefinite"
            />
          )}
        </path>
      </g>

      {/* Traveling Data Packets */}
      {!reducedMotion && (
        <g filter="url(#vyom-glow)">
          <circle r="3.5" fill={themeAccent}>
            <animateMotion dur="2.8s" repeatCount="indefinite">
              <mpath href="#vyom-full-top" />
            </animateMotion>
          </circle>
          <circle r="3.5" fill={themeAccent}>
            <animateMotion dur="2.8s" begin="1.4s" repeatCount="indefinite">
              <mpath href="#vyom-full-bot" />
            </animateMotion>
          </circle>
        </g>
      )}

      {/* Left Input 1: Chandrayaan-2 */}
      <g
        tabIndex={0}
        onMouseEnter={() => onHoverNode("ch2")}
        onMouseLeave={() => onHoverNode(null)}
        onFocus={() => onHoverNode("ch2")}
        onBlur={() => onHoverNode(null)}
        className="cursor-pointer outline-none"
      >
        <rect
          x="26"
          y="58"
          width="200"
          height="120"
          rx="14"
          fill="#16181F"
          fillOpacity="0.92"
          stroke={strokeFor("ch2")}
          strokeWidth="1.5"
        />
        <text
          x="42"
          y="82"
          fill="#8E95A5"
          fontSize="10"
          className="font-mono"
          letterSpacing="1.6"
        >
          INPUT A // 2° SUN ANGLE
        </text>
        <text
          x="42"
          y="102"
          fill="#F4F6FA"
          fontSize="13"
          fontWeight="600"
          className="font-mono"
        >
          Chandrayaan-2
        </text>
        <text x="42" y="120" fill="#8E95A5" fontSize="11" className="font-mono">
          OHRC / TMC-2 / IIRS
        </text>
        {/* Crater Wireframe Rings (Top-left shadow) */}
        <g transform="translate(184, 134)">
          <ellipse
            cx="0"
            cy="0"
            rx="22"
            ry="15"
            fill="none"
            stroke="#8E95A5"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
          <path d="M -18 -6 A 18 12 0 0 1 12 -9" fill="none" stroke={themeAccent} strokeWidth="1.8" />
          <ellipse cx="0" cy="0" rx="10" ry="6" fill={accentRgba(0.12)} stroke="#F4F6FA" strokeOpacity="0.45" strokeWidth="1" />
        </g>
      </g>

      {/* Left Input 2: NASA LRO / SELENE */}
      <g
        tabIndex={0}
        onMouseEnter={() => onHoverNode("ref")}
        onMouseLeave={() => onHoverNode(null)}
        onFocus={() => onHoverNode("ref")}
        onBlur={() => onHoverNode(null)}
        className="cursor-pointer outline-none"
      >
        <rect
          x="26"
          y="222"
          width="200"
          height="120"
          rx="14"
          fill="#16181F"
          fillOpacity="0.92"
          stroke={strokeFor("ref")}
          strokeWidth="1.5"
        />
        <text
          x="42"
          y="246"
          fill="#8E95A5"
          fontSize="10"
          className="font-mono"
          letterSpacing="1.6"
        >
          INPUT B // INVERTED SHADOW
        </text>
        <text
          x="42"
          y="266"
          fill="#F4F6FA"
          fontSize="13"
          fontWeight="600"
          className="font-mono"
        >
          Reference Dataset
        </text>
        <text x="42" y="284" fill="#8E95A5" fontSize="11" className="font-mono">
          NASA LRO / SELENE
        </text>
        {/* Crater Wireframe Rings (Opposing bottom-right shadow) */}
        <g transform="translate(184, 298)">
          <ellipse
            cx="0"
            cy="0"
            rx="22"
            ry="15"
            fill="none"
            stroke="#8E95A5"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
          <path d="M 18 6 A 18 12 0 0 1 -12 9" fill="none" stroke="#F4F6FA" strokeWidth="1.8" />
          <ellipse cx="0" cy="0" rx="10" ry="6" fill="rgba(244,246,250,0.08)" stroke="#8E95A5" strokeWidth="1" />
        </g>
      </g>

      {/* Stage 1: Phase Congruency */}
      <g
        tabIndex={0}
        onMouseEnter={() => onHoverNode("phase")}
        onMouseLeave={() => onHoverNode(null)}
        onFocus={() => onHoverNode("phase")}
        onBlur={() => onHoverNode(null)}
        className="cursor-pointer outline-none"
      >
        <rect
          x="304"
          y="128"
          width="150"
          height="144"
          rx="14"
          fill="#16181F"
          fillOpacity="0.94"
          stroke={strokeFor("phase")}
          strokeWidth="1.5"
        />
        <text
          x="318"
          y="152"
          fill={themeAccent}
          fontSize="10"
          className="font-mono"
          letterSpacing="1.5"
        >
          01 // FREQUENCY
        </text>
        <text
          x="318"
          y="174"
          fill="#F4F6FA"
          fontSize="13"
          fontWeight="600"
          className="font-mono"
        >
          Phase
        </text>
        <text
          x="318"
          y="191"
          fill="#F4F6FA"
          fontSize="13"
          fontWeight="600"
          className="font-mono"
        >
          Congruency
        </text>
        {/* Multi-harmonic frequency wave icon */}
        <g transform="translate(318, 224)">
          <path
            d="M 0 12 Q 15 -10 30 12 T 60 12 T 90 12 T 120 12"
            fill="none"
            stroke="#8E95A5"
            strokeWidth="1.2"
          />
          <path
            d="M 0 12 Q 10 -16 20 12 T 40 12 T 60 12 T 80 12 T 100 12 T 120 12"
            fill="none"
            stroke={themeAccent}
            strokeWidth="1.6"
            strokeDasharray="120"
          >
            {!reducedMotion && (
              <animate
                attributeName="stroke-dashoffset"
                from="120"
                to="0"
                dur="1.8s"
                repeatCount="indefinite"
              />
            )}
          </path>
        </g>
      </g>

      {/* Stage 2: Non-Linear Diffusion & Consensus */}
      <g
        tabIndex={0}
        onMouseEnter={() => onHoverNode("diffusion")}
        onMouseLeave={() => onHoverNode(null)}
        onFocus={() => onHoverNode("diffusion")}
        onBlur={() => onHoverNode(null)}
        className="cursor-pointer outline-none"
      >
        <rect
          x="490"
          y="128"
          width="150"
          height="144"
          rx="14"
          fill="#16181F"
          fillOpacity="0.94"
          stroke={strokeFor("diffusion")}
          strokeWidth="1.5"
        />
        <text
          x="504"
          y="152"
          fill={themeAccent}
          fontSize="10"
          className="font-mono"
          letterSpacing="1.5"
        >
          02 // MATCHING
        </text>
        <text
          x="504"
          y="174"
          fill="#F4F6FA"
          fontSize="13"
          fontWeight="600"
          className="font-mono"
        >
          Diffusion &amp;
        </text>
        <text
          x="504"
          y="191"
          fill="#F4F6FA"
          fontSize="13"
          fontWeight="600"
          className="font-mono"
        >
          Consensus
        </text>
        {/* Keypoint correspondence snapping lines */}
        <g transform="translate(506, 214)">
          <circle cx="8" cy="6" r="2.5" fill="#F4F6FA" />
          <circle cx="14" cy="22" r="2.5" fill="#F4F6FA" />
          <circle cx="6" cy="36" r="2.5" fill="#F4F6FA" />
          <circle cx="108" cy="10" r="2.5" fill={themeAccent} />
          <circle cx="114" cy="24" r="2.5" fill={themeAccent} />
          <circle cx="104" cy="36" r="2.5" fill={themeAccent} />
          <g stroke={themeAccent} strokeWidth="1.3" strokeDasharray="4 4">
            <line x1="8" y1="6" x2="108" y2="10">
              {!reducedMotion && (
                <animate
                  attributeName="stroke-dashoffset"
                  from="16"
                  to="0"
                  dur="1.1s"
                  repeatCount="indefinite"
                />
              )}
            </line>
            <line x1="14" y1="22" x2="114" y2="24">
              {!reducedMotion && (
                <animate
                  attributeName="stroke-dashoffset"
                  from="16"
                  to="0"
                  dur="1.1s"
                  begin="0.2s"
                  repeatCount="indefinite"
                />
              )}
            </line>
            <line x1="6" y1="36" x2="104" y2="36">
              {!reducedMotion && (
                <animate
                  attributeName="stroke-dashoffset"
                  from="16"
                  to="0"
                  dur="1.1s"
                  begin="0.4s"
                  repeatCount="indefinite"
                />
              )}
            </line>
          </g>
        </g>
      </g>

      {/* Stage 3: 8-DOF Homography */}
      <g
        tabIndex={0}
        onMouseEnter={() => onHoverNode("homography")}
        onMouseLeave={() => onHoverNode(null)}
        onFocus={() => onHoverNode("homography")}
        onBlur={() => onHoverNode(null)}
        className="cursor-pointer outline-none"
      >
        <rect
          x="676"
          y="128"
          width="120"
          height="144"
          rx="14"
          fill="#16181F"
          fillOpacity="0.94"
          stroke={strokeFor("homography")}
          strokeWidth="1.5"
        />
        <text
          x="690"
          y="152"
          fill={themeAccent}
          fontSize="10"
          className="font-mono"
          letterSpacing="1.5"
        >
          03 // SOLVER
        </text>
        <text
          x="690"
          y="174"
          fill="#F4F6FA"
          fontSize="13"
          fontWeight="600"
          className="font-mono"
        >
          8-DOF
        </text>
        <text
          x="690"
          y="191"
          fill="#F4F6FA"
          fontSize="12"
          fontWeight="600"
          className="font-mono"
        >
          Homography
        </text>
        {/* Warping Wireframe Grid */}
        <g transform="translate(696, 212)">
          <polygon
            points="12,6 76,0 82,40 4,34"
            fill="none"
            stroke="#8E95A5"
            strokeWidth="1"
            strokeDasharray="3 2"
          />
          <polygon
            points="6,4 74,4 74,38 6,38"
            fill={accentRgba(0.1)}
            stroke={themeAccent}
            strokeWidth="1.4"
          >
            {!reducedMotion && (
              <animate
                attributeName="points"
                values="12,6 76,0 82,40 4,34; 6,4 74,4 74,38 6,38; 6,4 74,4 74,38 6,38; 12,6 76,0 82,40 4,34"
                dur="3.2s"
                repeatCount="indefinite"
              />
            )}
          </polygon>
        </g>
      </g>

      {/* Right Output: Sub-Pixel Aligned Lunar Mosaic */}
      <g
        tabIndex={0}
        onMouseEnter={() => onHoverNode("mosaic")}
        onMouseLeave={() => onHoverNode(null)}
        onFocus={() => onHoverNode("mosaic")}
        onBlur={() => onHoverNode(null)}
        className="cursor-pointer outline-none"
      >
        <rect
          x="826"
          y="120"
          width="112"
          height="160"
          rx="14"
          fill="#16181F"
          fillOpacity="0.96"
          stroke={strokeFor("mosaic", true)}
          strokeWidth="1.6"
        />
        <circle
          cx="842"
          cy="140"
          r="4"
          fill={themeAccent}
          filter="url(#vyom-glow)"
        >
          {!reducedMotion && (
            <animate
              attributeName="opacity"
              values="1;0.35;1"
              dur="1.5s"
              repeatCount="indefinite"
            />
          )}
        </circle>
        <text
          x="852"
          y="143"
          fill={themeAccent}
          fontSize="9"
          fontWeight="600"
          className="font-mono"
        >
          LOCKED
        </text>
        <text
          x="838"
          y="168"
          fill="#F4F6FA"
          fontSize="12"
          fontWeight="600"
          className="font-mono"
        >
          Aligned
        </text>
        <text
          x="838"
          y="184"
          fill="#F4F6FA"
          fontSize="12"
          fontWeight="600"
          className="font-mono"
        >
          Lunar
        </text>
        <text
          x="838"
          y="200"
          fill="#F4F6FA"
          fontSize="12"
          fontWeight="600"
          className="font-mono"
        >
          Mosaic
        </text>
        {/* Aligned Sub-pixel Badge */}
        <rect
          x="836"
          y="220"
          width="92"
          height="22"
          rx="11"
          fill={accentRgba(0.14)}
          stroke={accentRgba(0.45)}
          strokeWidth="1"
        />
        <text
          x="882"
          y="234"
          textAnchor="middle"
          fill={themeAccent}
          fontSize="9"
          className="font-mono"
        >
          SUB-PIXEL
        </text>
        <g transform="translate(882, 260)" stroke={themeAccent} strokeWidth="1.2">
          <line x1="-10" y1="0" x2="10" y2="0" />
          <line x1="0" y1="-10" x2="0" y2="10" />
          <circle cx="0" cy="0" r="6" fill="none" stroke="#F4F6FA" />
        </g>
      </g>
    </svg>
  );
}

function SparcDiagram({
  activeNodeId,
  onHoverNode,
  reducedMotion,
  themeAccent,
  accentRgba,
}: DiagramProps): ReactNode {
  const strokeFor = (id: string, accent = false) =>
    activeNodeId === id
      ? themeAccent
      : accent
        ? accentRgba(0.45)
        : "rgba(244, 246, 250, 0.16)";

  return (
    <svg
      viewBox="0 0 960 400"
      className="block h-auto w-full"
      role="img"
      aria-label="SPARC Semantic Proxy and Adaptive Routing Architecture Diagram"
    >
      <defs>
        <filter id="sparc-glow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="3.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <path id="sparc-in" d="M 164 200 L 258 200" />
        <path id="sparc-to-cache" d="M 352 162 C 384 100, 412 88, 464 88" />
        <path
          id="sparc-cache-hit-loop"
          d="M 586 50 C 586 14, 96 14, 96 156"
        />
        <path id="sparc-to-router-mid" d="M 380 200 L 456 200" />
        <path id="sparc-to-router-bot" d="M 352 238 C 384 300, 412 312, 456 312" />
        <path id="sparc-to-local" d="M 610 200 L 686 200" />
        <path id="sparc-to-frontier" d="M 610 312 L 686 312" />

        <path
          id="sparc-flow-cache"
          d="M 164 200 L 258 200 L 352 162 C 384 100, 412 88, 464 88 L 586 50 C 586 14, 96 14, 96 156"
        />
        <path
          id="sparc-flow-local"
          d="M 164 200 L 258 200 L 380 200 L 456 200 L 610 200 L 686 200"
        />
        <path
          id="sparc-flow-frontier"
          d="M 164 200 L 258 200 L 352 238 C 384 300, 412 312, 456 312 L 610 312 L 686 312"
        />
      </defs>

      {/* Connector Base Lines */}
      <g fill="none" stroke="#8E95A5" strokeOpacity="0.35" strokeWidth="1.5">
        <use href="#sparc-in" />
        <use href="#sparc-to-cache" />
        <use href="#sparc-cache-hit-loop" strokeDasharray="5 5" />
        <use href="#sparc-to-router-mid" />
        <use href="#sparc-to-router-bot" />
        <use href="#sparc-to-local" />
        <use href="#sparc-to-frontier" />
      </g>

      {/* Animated Branch Highlights */}
      <g fill="none" strokeWidth="1.8" strokeDasharray="6 10">
        <path d="M 164 200 L 258 200" stroke={themeAccent} strokeOpacity="0.7">
          {!reducedMotion && (
            <animate
              attributeName="stroke-dashoffset"
              from="16"
              to="0"
              dur="0.8s"
              repeatCount="indefinite"
            />
          )}
        </path>
        <path
          d="M 352 162 C 384 100, 412 88, 464 88"
          stroke={themeAccent}
          strokeOpacity="0.7"
        >
          {!reducedMotion && (
            <animate
              attributeName="stroke-dashoffset"
              from="16"
              to="0"
              dur="1s"
              repeatCount="indefinite"
            />
          )}
        </path>
        <path
          d="M 586 50 C 586 14, 96 14, 96 156"
          stroke={themeAccent}
          strokeOpacity="0.75"
        >
          {!reducedMotion && (
            <animate
              attributeName="stroke-dashoffset"
              from="32"
              to="0"
              dur="1.2s"
              repeatCount="indefinite"
            />
          )}
        </path>
        <path d="M 610 200 L 686 200" stroke={themeAccent} strokeOpacity="0.7">
          {!reducedMotion && (
            <animate
              attributeName="stroke-dashoffset"
              from="16"
              to="0"
              dur="1.1s"
              repeatCount="indefinite"
            />
          )}
        </path>
        <path d="M 610 312 L 686 312" stroke="#F4F6FA" strokeOpacity="0.65">
          {!reducedMotion && (
            <animate
              attributeName="stroke-dashoffset"
              from="16"
              to="0"
              dur="1.3s"
              repeatCount="indefinite"
            />
          )}
        </path>
      </g>

      {/* Dynamic Alternating Request Packets Across All 3 Branches */}
      {!reducedMotion && (
        <g filter="url(#sparc-glow)">
          <circle r="4" fill={themeAccent}>
            <animateMotion dur="2.6s" repeatCount="indefinite">
              <mpath href="#sparc-flow-cache" />
            </animateMotion>
          </circle>
          <circle r="4" fill={themeAccent}>
            <animateMotion dur="2.6s" begin="0.85s" repeatCount="indefinite">
              <mpath href="#sparc-flow-local" />
            </animateMotion>
          </circle>
          <circle r="4" fill="#F4F6FA">
            <animateMotion dur="2.9s" begin="1.7s" repeatCount="indefinite">
              <mpath href="#sparc-flow-frontier" />
            </animateMotion>
          </circle>
        </g>
      )}

      {/* Cache Hit Fast-Return Label */}
      <g transform="translate(320, 26)">
        <rect
          x="0"
          y="0"
          width="148"
          height="24"
          rx="12"
          fill="#0B0C10"
          stroke={themeAccent}
          strokeOpacity="0.55"
          strokeWidth="1"
        />
        <text
          x="74"
          y="15"
          textAnchor="middle"
          fill={themeAccent}
          fontSize="10"
          fontWeight="600"
          className="font-mono"
        >
          CACHE HIT (&lt;15ms)
        </text>
      </g>

      {/* Left Input: User Prompt */}
      <g
        tabIndex={0}
        onMouseEnter={() => onHoverNode("prompt")}
        onMouseLeave={() => onHoverNode(null)}
        onFocus={() => onHoverNode("prompt")}
        onBlur={() => onHoverNode(null)}
        className="cursor-pointer outline-none"
      >
        <rect
          x="28"
          y="156"
          width="136"
          height="88"
          rx="14"
          fill="#16181F"
          fillOpacity="0.94"
          stroke={strokeFor("prompt")}
          strokeWidth="1.5"
        />
        <text x="44" y="184" fill={themeAccent} fontSize="10" className="font-mono">
          INGRESS
        </text>
        <text
          x="44"
          y="206"
          fill="#F4F6FA"
          fontSize="13"
          fontWeight="600"
          className="font-mono"
        >
          User Prompt
        </text>
        <text x="44" y="226" fill="#8E95A5" fontSize="10" className="font-mono">
          /v1/chat/completions
        </text>
      </g>

      {/* Central Hub: SPARC Proxy Diamond */}
      <g
        tabIndex={0}
        onMouseEnter={() => onHoverNode("proxy")}
        onMouseLeave={() => onHoverNode(null)}
        onFocus={() => onHoverNode("proxy")}
        onBlur={() => onHoverNode(null)}
        className="cursor-pointer outline-none"
      >
        <polygon
          points="320,136 384,200 320,264 256,200"
          fill="#16181F"
          fillOpacity="0.96"
          stroke={strokeFor("proxy", true)}
          strokeWidth="1.8"
        />
        <circle
          cx="320"
          cy="200"
          r="28"
          fill="none"
          stroke={themeAccent}
          strokeOpacity="0.25"
          strokeDasharray="3 4"
        />
        <text
          x="320"
          y="196"
          textAnchor="middle"
          fill="#F4F6FA"
          fontSize="13"
          fontWeight="600"
          className="font-mono"
        >
          SPARC
        </text>
        <text
          x="320"
          y="214"
          textAnchor="middle"
          fill={themeAccent}
          fontSize="11"
          className="font-mono"
        >
          PROXY
        </text>
      </g>

      {/* Branch 1: Vector Semantic Cache */}
      <g
        tabIndex={0}
        onMouseEnter={() => onHoverNode("cache")}
        onMouseLeave={() => onHoverNode(null)}
        onFocus={() => onHoverNode("cache")}
        onBlur={() => onHoverNode(null)}
        className="cursor-pointer outline-none"
      >
        <rect
          x="464"
          y="50"
          width="244"
          height="76"
          rx="14"
          fill="#16181F"
          fillOpacity="0.95"
          stroke={strokeFor("cache", true)}
          strokeWidth="1.5"
        />
        <text x="482" y="74" fill={themeAccent} fontSize="10" className="font-mono">
          BRANCH 01 // FAST PATH
        </text>
        <text
          x="482"
          y="96"
          fill="#F4F6FA"
          fontSize="13"
          fontWeight="600"
          className="font-mono"
        >
          Vector Semantic Cache
        </text>
        <text x="482" y="114" fill="#8E95A5" fontSize="10" className="font-mono">
          Cosine Similarity ≥ Threshold
        </text>
      </g>

      {/* Branch 2 & 3 Router: Complexity Router (Mid & Lower connectors) */}
      <g
        tabIndex={0}
        onMouseEnter={() => onHoverNode("router")}
        onMouseLeave={() => onHoverNode(null)}
        onFocus={() => onHoverNode("router")}
        onBlur={() => onHoverNode(null)}
        className="cursor-pointer outline-none"
      >
        <rect
          x="456"
          y="164"
          width="154"
          height="184"
          rx="14"
          fill="#16181F"
          fillOpacity="0.94"
          stroke={strokeFor("router")}
          strokeWidth="1.5"
        />
        <text x="472" y="188" fill="#8E95A5" fontSize="10" className="font-mono">
          CLASSIFIER
        </text>
        <text
          x="472"
          y="208"
          fill="#F4F6FA"
          fontSize="13"
          fontWeight="600"
          className="font-mono"
        >
          Complexity
        </text>
        <text
          x="472"
          y="224"
          fill="#F4F6FA"
          fontSize="13"
          fontWeight="600"
          className="font-mono"
        >
          Router
        </text>
        <line
          x1="472"
          y1="242"
          x2="594"
          y2="242"
          stroke="rgba(244,246,250,0.1)"
          strokeWidth="1"
        />
        <text x="472" y="264" fill={themeAccent} fontSize="10" className="font-mono">
          • Simple Query →
        </text>
        <text x="472" y="316" fill="#F4F6FA" fontSize="10" className="font-mono">
          • Complex Reasoning →
        </text>
      </g>

      {/* Branch 2 Target: Local Lightweight LLM */}
      <g
        tabIndex={0}
        onMouseEnter={() => onHoverNode("local")}
        onMouseLeave={() => onHoverNode(null)}
        onFocus={() => onHoverNode("local")}
        onBlur={() => onHoverNode(null)}
        className="cursor-pointer outline-none"
      >
        <rect
          x="686"
          y="162"
          width="244"
          height="76"
          rx="14"
          fill="#16181F"
          fillOpacity="0.95"
          stroke={strokeFor("local", true)}
          strokeWidth="1.5"
        />
        <text x="704" y="186" fill={themeAccent} fontSize="10" className="font-mono">
          BRANCH 02 // LOCAL PATH
        </text>
        <text
          x="704"
          y="208"
          fill="#F4F6FA"
          fontSize="13"
          fontWeight="600"
          className="font-mono"
        >
          Local Lightweight LLM
        </text>
        <text x="704" y="226" fill={themeAccent} fontSize="10" className="font-mono">
          ZERO MARGINAL COST
        </text>
      </g>

      {/* Branch 3 Target: Frontier Cloud LLM */}
      <g
        tabIndex={0}
        onMouseEnter={() => onHoverNode("frontier")}
        onMouseLeave={() => onHoverNode(null)}
        onFocus={() => onHoverNode("frontier")}
        onBlur={() => onHoverNode(null)}
        className="cursor-pointer outline-none"
      >
        <rect
          x="686"
          y="274"
          width="244"
          height="76"
          rx="14"
          fill="#16181F"
          fillOpacity="0.95"
          stroke={strokeFor("frontier")}
          strokeWidth="1.5"
        />
        <text x="704" y="298" fill="#8E95A5" fontSize="10" className="font-mono">
          BRANCH 03 // FRONTIER PATH
        </text>
        <text
          x="704"
          y="320"
          fill="#F4F6FA"
          fontSize="13"
          fontWeight="600"
          className="font-mono"
        >
          Frontier Cloud LLM
        </text>
        <text x="704" y="338" fill="#CBD5E1" fontSize="10" className="font-mono">
          GPT-4o / Claude (Deep Reasoning)
        </text>
      </g>
    </svg>
  );
}

function OpticDiagram({
  activeNodeId,
  onHoverNode,
  reducedMotion,
  themeAccent,
  accentRgba,
}: DiagramProps): ReactNode {
  const strokeFor = (id: string, accent = false) =>
    activeNodeId === id
      ? themeAccent
      : accent
        ? accentRgba(0.5)
        : "rgba(244, 246, 250, 0.16)";

  return (
    <svg
      viewBox="0 0 960 360"
      className="block h-auto w-full"
      role="img"
      aria-label="OPTIC PyTorch to C++ TensorRT INT8 Optimization Pipeline Diagram"
    >
      <defs>
        <filter id="optic-glow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="3.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <path id="optic-p1" d="M 222 180 L 258 180" />
        <path id="optic-p2" d="M 442 180 L 478 180" />
        <path id="optic-p3" d="M 678 180 L 714 180" />
        <path id="optic-stream" d="M 222 180 L 714 180" />
      </defs>

      {/* Connector Lines */}
      <g fill="none" stroke="#8E95A5" strokeOpacity="0.35" strokeWidth="1.5">
        <use href="#optic-p1" />
        <use href="#optic-p2" />
        <use href="#optic-p3" />
      </g>

      {/* Animated Cyan Signal Dashed Connectors */}
      <g
        fill="none"
        stroke={themeAccent}
        strokeOpacity="0.7"
        strokeWidth="1.8"
        strokeDasharray="6 8"
      >
        <path d="M 222 180 L 258 180">
          {!reducedMotion && (
            <animate
              attributeName="stroke-dashoffset"
              from="14"
              to="0"
              dur="0.7s"
              repeatCount="indefinite"
            />
          )}
        </path>
        <path d="M 442 180 L 478 180">
          {!reducedMotion && (
            <animate
              attributeName="stroke-dashoffset"
              from="14"
              to="0"
              dur="0.6s"
              repeatCount="indefinite"
            />
          )}
        </path>
        <path d="M 678 180 L 714 180">
          {!reducedMotion && (
            <animate
              attributeName="stroke-dashoffset"
              from="14"
              to="0"
              dur="0.45s"
              repeatCount="indefinite"
            />
          )}
        </path>
      </g>

      {/* High-Frequency Pulse Stream */}
      {!reducedMotion && (
        <g filter="url(#optic-glow)">
          <circle r="3.5" fill="#F4F6FA">
            <animateMotion dur="2.1s" repeatCount="indefinite">
              <mpath href="#optic-stream" />
            </animateMotion>
          </circle>
          <circle r="4" fill={themeAccent}>
            <animateMotion dur="1.4s" begin="0.4s" repeatCount="indefinite">
              <mpath href="#optic-p3" />
            </animateMotion>
          </circle>
          <circle r="3.5" fill={themeAccent}>
            <animateMotion dur="1.4s" begin="1.0s" repeatCount="indefinite">
              <mpath href="#optic-p3" />
            </animateMotion>
          </circle>
        </g>
      )}

      {/* Stage 1: PyTorch Model (FP32) */}
      <g
        tabIndex={0}
        onMouseEnter={() => onHoverNode("pytorch")}
        onMouseLeave={() => onHoverNode(null)}
        onFocus={() => onHoverNode("pytorch")}
        onBlur={() => onHoverNode(null)}
        className="cursor-pointer outline-none"
      >
        <rect
          x="28"
          y="74"
          width="194"
          height="212"
          rx="16"
          fill="#16181F"
          fillOpacity="0.94"
          stroke={strokeFor("pytorch")}
          strokeWidth="1.5"
        />
        <text x="44" y="100" fill="#8E95A5" fontSize="10" className="font-mono">
          STAGE 01 // TRAINING
        </text>
        <text
          x="44"
          y="122"
          fill="#F4F6FA"
          fontSize="13"
          fontWeight="600"
          className="font-mono"
        >
          PyTorch Model
        </text>
        <text x="44" y="140" fill="#8E95A5" fontSize="11" className="font-mono">
          FP32 Weights
        </text>

        {/* Heavy Dense Pulsing Tensor Block */}
        <g transform="translate(46, 158)">
          {[0, 1, 2, 3].map((r) =>
            [0, 1, 2, 3].map((c) => (
              <rect
                key={`${r}-${c}`}
                x={c * 24}
                y={r * 16}
                width="20"
                height="12"
                rx="2"
                fill="rgba(244,246,250,0.22)"
                stroke="rgba(244,246,250,0.25)"
                strokeWidth="0.8"
              >
                {!reducedMotion && (
                  <animate
                    attributeName="fill-opacity"
                    values="0.2;0.55;0.2"
                    dur="2.2s"
                    begin={`${(r + c) * 0.14}s`}
                    repeatCount="indefinite"
                  />
                )}
              </rect>
            ))
          )}
        </g>

        <rect
          x="44"
          y="242"
          width="88"
          height="24"
          rx="12"
          fill="rgba(244,246,250,0.05)"
          stroke="rgba(244,246,250,0.14)"
        />
        <text
          x="88"
          y="257"
          textAnchor="middle"
          fill="#8E95A5"
          fontSize="10"
          className="font-mono"
        >
          ~14 FPS
        </text>
      </g>

      {/* Stage 2: ONNX Graph Export */}
      <g
        tabIndex={0}
        onMouseEnter={() => onHoverNode("onnx")}
        onMouseLeave={() => onHoverNode(null)}
        onFocus={() => onHoverNode("onnx")}
        onBlur={() => onHoverNode(null)}
        className="cursor-pointer outline-none"
      >
        <rect
          x="258"
          y="74"
          width="184"
          height="212"
          rx="16"
          fill="#16181F"
          fillOpacity="0.94"
          stroke={strokeFor("onnx")}
          strokeWidth="1.5"
        />
        <text x="274" y="100" fill="#8E95A5" fontSize="10" className="font-mono">
          STAGE 02 // EXPORT
        </text>
        <text
          x="274"
          y="122"
          fill="#F4F6FA"
          fontSize="13"
          fontWeight="600"
          className="font-mono"
        >
          ONNX Graph
        </text>
        <text x="274" y="140" fill="#8E95A5" fontSize="11" className="font-mono">
          Fused Static IR
        </text>

        {/* Streamlined Node Graph */}
        <g transform="translate(284, 166)" stroke="#8E95A5" strokeWidth="1.2">
          <line x1="14" y1="24" x2="62" y2="8" />
          <line x1="14" y1="24" x2="62" y2="40" />
          <line x1="62" y1="8" x2="114" y2="24" stroke={themeAccent} />
          <line x1="62" y1="40" x2="114" y2="24" stroke={themeAccent} />
          <circle cx="14" cy="24" r="6" fill="#0B0C10" stroke="#F4F6FA" />
          <circle cx="62" cy="8" r="6" fill="#0B0C10" stroke={themeAccent} />
          <circle cx="62" cy="40" r="6" fill="#0B0C10" stroke={themeAccent} />
          <circle cx="114" cy="24" r="6" fill={themeAccent} stroke="#F4F6FA" />
        </g>

        <text x="274" y="256" fill="#8E95A5" fontSize="10" className="font-mono">
          CONV + BN + SILU FUSED
        </text>
      </g>

      {/* Stage 3: INT8 Calibration */}
      <g
        tabIndex={0}
        onMouseEnter={() => onHoverNode("calibration")}
        onMouseLeave={() => onHoverNode(null)}
        onFocus={() => onHoverNode("calibration")}
        onBlur={() => onHoverNode(null)}
        className="cursor-pointer outline-none"
      >
        <rect
          x="478"
          y="74"
          width="200"
          height="212"
          rx="16"
          fill="#16181F"
          fillOpacity="0.95"
          stroke={strokeFor("calibration", true)}
          strokeWidth="1.5"
        />
        <text x="494" y="100" fill={themeAccent} fontSize="10" className="font-mono">
          STAGE 03 // QUANTIZE
        </text>
        <text
          x="494"
          y="122"
          fill="#F4F6FA"
          fontSize="13"
          fontWeight="600"
          className="font-mono"
        >
          INT8 Calibration
        </text>
        <text x="494" y="140" fill="#8E95A5" fontSize="11" className="font-mono">
          Bit-Width Compression
        </text>

        {/* Animated Bit-Width Compression Bars (32 -> 16 -> 8 bit) */}
        <g transform="translate(494, 164)">
          <text x="0" y="10" fill="#8E95A5" fontSize="9" className="font-mono">
            32-BIT
          </text>
          <rect x="44" y="2" width="118" height="9" rx="4.5" fill="rgba(244,246,250,0.35)" />

          <text x="0" y="34" fill="#CBD5E1" fontSize="9" className="font-mono">
            16-BIT
          </text>
          <rect x="44" y="26" width="64" height="9" rx="4.5" fill="rgba(244,246,250,0.7)" />

          <text x="0" y="58" fill={themeAccent} fontSize="9" fontWeight="600" className="font-mono">
            8-BIT
          </text>
          <rect x="44" y="50" width="32" height="9" rx="4.5" fill={themeAccent} filter="url(#optic-glow)">
            {!reducedMotion && (
              <animate
                attributeName="width"
                values="118;64;32;32"
                dur="2.4s"
                repeatCount="indefinite"
              />
            )}
          </rect>
        </g>

        <text x="494" y="256" fill={themeAccent} fontSize="10" className="font-mono">
          ~28% VRAM FOOTPRINT
        </text>
      </g>

      {/* Stage 4: C++ TensorRT Engine */}
      <g
        tabIndex={0}
        onMouseEnter={() => onHoverNode("tensorrt")}
        onMouseLeave={() => onHoverNode(null)}
        onFocus={() => onHoverNode("tensorrt")}
        onBlur={() => onHoverNode(null)}
        className="cursor-pointer outline-none"
      >
        <rect
          x="714"
          y="74"
          width="218"
          height="212"
          rx="16"
          fill="#16181F"
          fillOpacity="0.96"
          stroke={strokeFor("tensorrt", true)}
          strokeWidth="1.7"
        />
        <text x="730" y="100" fill={themeAccent} fontSize="10" className="font-mono">
          STAGE 04 // RUNTIME
        </text>
        <text
          x="730"
          y="122"
          fill="#F4F6FA"
          fontSize="13"
          fontWeight="600"
          className="font-mono"
        >
          C++ TensorRT Engine
        </text>
        <text x="730" y="140" fill="#8E95A5" fontSize="11" className="font-mono">
          Async CUDA Streams
        </text>

        {/* Live Animated Throughput Meter Bar */}
        <g transform="translate(730, 166)">
          <text x="0" y="10" fill="#8E95A5" fontSize="9" className="font-mono">
            THROUGHPUT TELEMETRY
          </text>
          <rect
            x="0"
            y="20"
            width="184"
            height="12"
            rx="6"
            fill="rgba(244,246,250,0.08)"
          />
          <rect
            x="0"
            y="20"
            width="168"
            height="12"
            rx="6"
            fill={themeAccent}
            filter="url(#optic-glow)"
          >
            {!reducedMotion && (
              <animate
                attributeName="width"
                values="142;176;156;180;142"
                dur="1.6s"
                repeatCount="indefinite"
              />
            )}
          </rect>
        </g>

        <rect
          x="730"
          y="236"
          width="156"
          height="28"
          rx="14"
          fill={accentRgba(0.14)}
          stroke={accentRgba(0.5)}
        />
        <text
          x="808"
          y="254"
          textAnchor="middle"
          fill={themeAccent}
          fontSize="11"
          fontWeight="600"
          className="font-mono"
        >
          TARGET: 60+ FPS
        </text>
      </g>
    </svg>
  );
}

function SanctuaryDiagram({
  activeNodeId,
  onHoverNode,
  reducedMotion,
  themeAccent,
  accentRgba,
}: DiagramProps): ReactNode {
  const isLit = (id: string) => activeNodeId === id;

  return (
    <svg
      viewBox="0 0 960 360"
      className="w-full h-auto select-none"
      role="img"
      aria-label="Sanctuary mental health and student wellness architecture diagram"
    >
      <defs>
        <filter id="sanctuary-glow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="3.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <path id="sanc-p1" d="M 225 110 C 265 110, 275 110, 310 110" />
        <path id="sanc-p2" d="M 225 250 C 265 250, 275 250, 310 250" />
        <path id="sanc-p3" d="M 415 154 L 415 206" />
        <path id="sanc-p4" d="M 520 110 C 585 110, 615 160, 690 168" />
        <path id="sanc-p5" d="M 520 250 C 585 250, 615 200, 690 192" />
      </defs>

      {/* Connector Lines */}
      <g fill="none" stroke="#8E95A5" strokeOpacity="0.35" strokeWidth="1.5">
        <use href="#sanc-p1" />
        <use href="#sanc-p2" />
        <use href="#sanc-p3" />
        <use href="#sanc-p4" />
        <use href="#sanc-p5" />
      </g>

      {/* Animated Signal Flow */}
      <g
        fill="none"
        stroke={themeAccent}
        strokeOpacity="0.7"
        strokeWidth="1.8"
        strokeDasharray="6 8"
      >
        <use href="#sanc-p1">
          {!reducedMotion && (
            <animate
              attributeName="stroke-dashoffset"
              from="14"
              to="0"
              dur="1.4s"
              repeatCount="indefinite"
            />
          )}
        </use>
        <use href="#sanc-p2">
          {!reducedMotion && (
            <animate
              attributeName="stroke-dashoffset"
              from="14"
              to="0"
              dur="1.4s"
              repeatCount="indefinite"
            />
          )}
        </use>
        <use href="#sanc-p3">
          {!reducedMotion && (
            <animate
              attributeName="stroke-dashoffset"
              from="14"
              to="0"
              dur="1.1s"
              repeatCount="indefinite"
            />
          )}
        </use>
        <use href="#sanc-p4">
          {!reducedMotion && (
            <animate
              attributeName="stroke-dashoffset"
              from="14"
              to="0"
              dur="1.3s"
              repeatCount="indefinite"
            />
          )}
        </use>
        <use href="#sanc-p5">
          {!reducedMotion && (
            <animate
              attributeName="stroke-dashoffset"
              from="14"
              to="0"
              dur="1.3s"
              repeatCount="indefinite"
            />
          )}
        </use>
      </g>

      {/* Traveling Data Pulses */}
      {!reducedMotion && (
        <g filter="url(#sanctuary-glow)">
          <circle r="3.5" fill={themeAccent}>
            <animateMotion dur="2.6s" repeatCount="indefinite">
              <mpath href="#sanc-p1" />
            </animateMotion>
          </circle>
          <circle r="3.5" fill="#F4F6FA">
            <animateMotion dur="2.8s" begin="0.5s" repeatCount="indefinite">
              <mpath href="#sanc-p2" />
            </animateMotion>
          </circle>
          <circle r="3.5" fill={themeAccent}>
            <animateMotion dur="2.2s" begin="0.3s" repeatCount="indefinite">
              <mpath href="#sanc-p4" />
            </animateMotion>
          </circle>
          <circle r="3.5" fill={themeAccent}>
            <animateMotion dur="2.4s" begin="0.9s" repeatCount="indefinite">
              <mpath href="#sanc-p5" />
            </animateMotion>
          </circle>
        </g>
      )}

      {/* Node 1: Student Portal */}
      <g
        tabIndex={0}
        onMouseEnter={() => onHoverNode("student")}
        onMouseLeave={() => onHoverNode(null)}
        onFocus={() => onHoverNode("student")}
        onBlur={() => onHoverNode(null)}
        className="cursor-pointer outline-none"
      >
        <rect
          x="30"
          y="64"
          width="195"
          height="92"
          rx="14"
          fill="#16181F"
          fillOpacity="0.92"
          stroke={isLit("student") ? themeAccent : "rgba(244,246,250,0.16)"}
          strokeWidth={isLit("student") ? "2" : "1.2"}
        />
        <text
          x="48"
          y="90"
          fill={themeAccent}
          fontSize="10"
          className="font-mono"
          letterSpacing="1.6"
        >
          CLIENT // ROLE 01
        </text>
        <text
          x="48"
          y="114"
          fill="#F4F6FA"
          fontSize="14"
          fontWeight="600"
          className="font-display"
        >
          Student Portal
        </text>
        <text x="48" y="136" fill="#8E95A5" fontSize="11" className="font-mono">
          Mood • 4-7-8 • Match
        </text>
      </g>

      {/* Node 2: Counsellor Workspace */}
      <g
        tabIndex={0}
        onMouseEnter={() => onHoverNode("counsellor")}
        onMouseLeave={() => onHoverNode(null)}
        onFocus={() => onHoverNode("counsellor")}
        onBlur={() => onHoverNode(null)}
        className="cursor-pointer outline-none"
      >
        <rect
          x="30"
          y="204"
          width="195"
          height="92"
          rx="14"
          fill="#16181F"
          fillOpacity="0.92"
          stroke={isLit("counsellor") ? themeAccent : "rgba(244,246,250,0.16)"}
          strokeWidth={isLit("counsellor") ? "2" : "1.2"}
        />
        <text
          x="48"
          y="230"
          fill={themeAccent}
          fontSize="10"
          className="font-mono"
          letterSpacing="1.6"
        >
          CLIENT // ROLE 02
        </text>
        <text
          x="48"
          y="254"
          fill="#F4F6FA"
          fontSize="14"
          fontWeight="600"
          className="font-display"
        >
          Counsellor Hub
        </text>
        <text x="48" y="276" fill="#8E95A5" fontSize="11" className="font-mono">
          Inbox • Slots • Notes
        </text>
      </g>

      {/* Node 3: Sanctuary AI Companion */}
      <g
        tabIndex={0}
        onMouseEnter={() => onHoverNode("ai_companion")}
        onMouseLeave={() => onHoverNode(null)}
        onFocus={() => onHoverNode("ai_companion")}
        onBlur={() => onHoverNode(null)}
        className="cursor-pointer outline-none"
      >
        <rect
          x="310"
          y="64"
          width="210"
          height="90"
          rx="14"
          fill="#16181F"
          fillOpacity="0.96"
          stroke={isLit("ai_companion") ? themeAccent : accentRgba(0.45)}
          strokeWidth={isLit("ai_companion") ? "2.2" : "1.4"}
        />
        <text
          x="328"
          y="90"
          fill={themeAccent}
          fontSize="10"
          className="font-mono"
          letterSpacing="1.6"
        >
          HUGGINGFACE API
        </text>
        <text
          x="328"
          y="114"
          fill="#F4F6FA"
          fontSize="14"
          fontWeight="600"
          className="font-display"
        >
          AI Companion 24/7
        </text>
        <text x="328" y="136" fill="#8E95A5" fontSize="11" className="font-mono">
          DeepSeek / Ling-2.6-1T
        </text>
      </g>

      {/* Node 4: PostgreSQL Data Core */}
      <g
        tabIndex={0}
        onMouseEnter={() => onHoverNode("postgres")}
        onMouseLeave={() => onHoverNode(null)}
        onFocus={() => onHoverNode("postgres")}
        onBlur={() => onHoverNode(null)}
        className="cursor-pointer outline-none"
      >
        <rect
          x="310"
          y="206"
          width="210"
          height="90"
          rx="14"
          fill="#16181F"
          fillOpacity="0.96"
          stroke={isLit("postgres") ? themeAccent : "rgba(244,246,250,0.2)"}
          strokeWidth={isLit("postgres") ? "2.2" : "1.3"}
        />
        <text
          x="328"
          y="232"
          fill={themeAccent}
          fontSize="10"
          className="font-mono"
          letterSpacing="1.6"
        >
          SUPABASE / NEON
        </text>
        <text
          x="328"
          y="256"
          fill="#F4F6FA"
          fontSize="14"
          fontWeight="600"
          className="font-display"
        >
          PostgreSQL Core
        </text>
        <text x="328" y="278" fill="#8E95A5" fontSize="11" className="font-mono">
          30d Mood + Sessions
        </text>
      </g>

      {/* Node 5: Next.js App Router + CSS Modules */}
      <g
        tabIndex={0}
        onMouseEnter={() => onHoverNode("vercel_edge")}
        onMouseLeave={() => onHoverNode(null)}
        onFocus={() => onHoverNode("vercel_edge")}
        onBlur={() => onHoverNode(null)}
        className="cursor-pointer outline-none"
      >
        <rect
          x="690"
          y="108"
          width="240"
          height="144"
          rx="16"
          fill="#16181F"
          fillOpacity="0.96"
          stroke={isLit("vercel_edge") ? themeAccent : accentRgba(0.45)}
          strokeWidth={isLit("vercel_edge") ? "2.2" : "1.5"}
        />
        <circle cx="888" cy="144" r="18" fill={accentRgba(0.08)} stroke={themeAccent} strokeOpacity="0.45">
          {!reducedMotion && (
            <animate
              attributeName="r"
              values="14;22;14"
              dur="4.5s"
              repeatCount="indefinite"
            />
          )}
        </circle>
        <circle cx="888" cy="144" r="6" fill={themeAccent} filter="url(#sanctuary-glow)" />
        <text
          x="712"
          y="140"
          fill={themeAccent}
          fontSize="10"
          className="font-mono"
          letterSpacing="1.6"
        >
          VERCEL EDGE
        </text>
        <text
          x="712"
          y="168"
          fill="#F4F6FA"
          fontSize="15"
          fontWeight="600"
          className="font-display"
        >
          Next.js App Router
        </text>
        <text x="712" y="192" fill="#8E95A5" fontSize="11" className="font-mono">
          Pure CSS Modules
        </text>
        <text x="712" y="210" fill="#8E95A5" fontSize="11" className="font-mono">
          Sage &amp; Lavender Glass
        </text>
        <rect
          x="712"
          y="224"
          width="148"
          height="18"
          rx="9"
          fill={accentRgba(0.12)}
          stroke={accentRgba(0.4)}
        />
        <text x="786" y="236" textAnchor="middle" fill={themeAccent} fontSize="9.5" className="font-mono">
          4-7-8 PACED CADENCE
        </text>
      </g>
    </svg>
  );
}

function SakshamDiagram({
  activeNodeId,
  onHoverNode,
  reducedMotion,
  themeAccent,
  accentRgba,
}: DiagramProps): ReactNode {
  const isLit = (id: string) => activeNodeId === id;

  return (
    <svg
      viewBox="0 0 960 360"
      className="w-full h-auto select-none"
      role="img"
      aria-label="SAKSHAM digital disaster preparedness pipeline diagram"
    >
      <defs>
        <filter id="saksham-glow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="3.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <path id="sak-p1" d="M 218 180 L 254 180" />
        <path id="sak-p2" d="M 454 180 L 490 180" />
        <path id="sak-p3" d="M 678 180 L 714 180" />
        <path id="sak-stream" d="M 218 180 L 714 180" />
      </defs>

      {/* Connector Lines */}
      <g fill="none" stroke="#8E95A5" strokeOpacity="0.35" strokeWidth="1.5">
        <use href="#sak-p1" />
        <use href="#sak-p2" />
        <use href="#sak-p3" />
      </g>

      {/* Animated Signal Flow */}
      <g
        fill="none"
        stroke={themeAccent}
        strokeOpacity="0.7"
        strokeWidth="1.8"
        strokeDasharray="6 8"
      >
        <use href="#sak-p1">
          {!reducedMotion && (
            <animate
              attributeName="stroke-dashoffset"
              from="14"
              to="0"
              dur="0.85s"
              repeatCount="indefinite"
            />
          )}
        </use>
        <use href="#sak-p2">
          {!reducedMotion && (
            <animate
              attributeName="stroke-dashoffset"
              from="14"
              to="0"
              dur="0.85s"
              repeatCount="indefinite"
            />
          )}
        </use>
        <use href="#sak-p3">
          {!reducedMotion && (
            <animate
              attributeName="stroke-dashoffset"
              from="14"
              to="0"
              dur="0.7s"
              repeatCount="indefinite"
            />
          )}
        </use>
      </g>

      {/* Traveling Pulses */}
      {!reducedMotion && (
        <g filter="url(#saksham-glow)">
          <circle r="3.5" fill={themeAccent}>
            <animateMotion dur="2.4s" repeatCount="indefinite">
              <mpath href="#sak-stream" />
            </animateMotion>
          </circle>
          <circle r="3.5" fill="#F4F6FA">
            <animateMotion dur="2.4s" begin="1.2s" repeatCount="indefinite">
              <mpath href="#sak-stream" />
            </animateMotion>
          </circle>
        </g>
      )}

      {/* Stage 1: Hazard Curriculum */}
      <g
        tabIndex={0}
        onMouseEnter={() => onHoverNode("hazards")}
        onMouseLeave={() => onHoverNode(null)}
        onFocus={() => onHoverNode("hazards")}
        onBlur={() => onHoverNode(null)}
        className="cursor-pointer outline-none"
      >
        <rect
          x="30"
          y="96"
          width="188"
          height="168"
          rx="14"
          fill="#16181F"
          fillOpacity="0.92"
          stroke={isLit("hazards") ? themeAccent : "rgba(244,246,250,0.16)"}
          strokeWidth={isLit("hazards") ? "2" : "1.2"}
        />
        <text
          x="48"
          y="124"
          fill={themeAccent}
          fontSize="10"
          className="font-mono"
          letterSpacing="1.6"
        >
          STAGE 01 // HAZARDS
        </text>
        <text
          x="48"
          y="150"
          fill="#F4F6FA"
          fontSize="14"
          fontWeight="600"
          className="font-display"
        >
          Hazard Modules
        </text>
        <rect x="48" y="170" width="152" height="22" rx="6" fill="rgba(244,246,250,0.04)" stroke="rgba(244,246,250,0.08)" />
        <text x="58" y="185" fill="#F4F6FA" fontSize="10.5" className="font-mono">Earthquakes</text>
        <rect x="48" y="198" width="152" height="22" rx="6" fill="rgba(244,246,250,0.04)" stroke="rgba(244,246,250,0.08)" />
        <text x="58" y="213" fill="#F4F6FA" fontSize="10.5" className="font-mono">Floods</text>
        <rect x="48" y="226" width="152" height="22" rx="6" fill="rgba(244,246,250,0.04)" stroke="rgba(244,246,250,0.08)" />
        <text x="58" y="241" fill="#F4F6FA" fontSize="10.5" className="font-mono">Fire Emergencies</text>
      </g>

      {/* Stage 2: 6-Stage Learning Flow */}
      <g
        tabIndex={0}
        onMouseEnter={() => onHoverNode("learning_flow")}
        onMouseLeave={() => onHoverNode(null)}
        onFocus={() => onHoverNode("learning_flow")}
        onBlur={() => onHoverNode(null)}
        className="cursor-pointer outline-none"
      >
        <rect
          x="254"
          y="78"
          width="200"
          height="204"
          rx="14"
          fill="#16181F"
          fillOpacity="0.96"
          stroke={isLit("learning_flow") ? themeAccent : accentRgba(0.45)}
          strokeWidth={isLit("learning_flow") ? "2.2" : "1.4"}
        />
        <text
          x="272"
          y="106"
          fill={themeAccent}
          fontSize="10"
          className="font-mono"
          letterSpacing="1.6"
        >
          STAGE 02 // PEDAGOGY
        </text>
        <text
          x="272"
          y="132"
          fill="#F4F6FA"
          fontSize="14"
          fontWeight="600"
          className="font-display"
        >
          6-Step Progression
        </text>
        <text x="272" y="158" fill="#8E95A5" fontSize="10.5" className="font-mono">01. What happens?</text>
        <text x="272" y="177" fill="#F4F6FA" fontSize="10.5" className="font-mono">02. BEFORE Protocol</text>
        <text x="272" y="196" fill={themeAccent} fontSize="10.5" className="font-mono">03. DURING Action</text>
        <text x="272" y="215" fill="#F4F6FA" fontSize="10.5" className="font-mono">04. AFTER Recovery</text>
        <text x="272" y="234" fill="#8E95A5" fontSize="10.5" className="font-mono">05. Do&apos;s &amp; Don&apos;ts</text>
        <text x="272" y="253" fill="#8E95A5" fontSize="10.5" className="font-mono">06. Quick Assessment</text>
      </g>

      {/* Stage 3: Scenario Practice Engine */}
      <g
        tabIndex={0}
        onMouseEnter={() => onHoverNode("scenarios")}
        onMouseLeave={() => onHoverNode(null)}
        onFocus={() => onHoverNode("scenarios")}
        onBlur={() => onHoverNode(null)}
        className="cursor-pointer outline-none"
      >
        <rect
          x="490"
          y="96"
          width="188"
          height="168"
          rx="14"
          fill="#16181F"
          fillOpacity="0.92"
          stroke={isLit("scenarios") ? themeAccent : "rgba(244,246,250,0.16)"}
          strokeWidth={isLit("scenarios") ? "2" : "1.2"}
        />
        <text
          x="508"
          y="124"
          fill={themeAccent}
          fontSize="10"
          className="font-mono"
          letterSpacing="1.6"
        >
          STAGE 03 // DRILLS
        </text>
        <text
          x="508"
          y="150"
          fill="#F4F6FA"
          fontSize="14"
          fontWeight="600"
          className="font-display"
        >
          Scenario Practice
        </text>
        <text x="508" y="176" fill="#8E95A5" fontSize="11" className="font-mono">
          Branching Decisions
        </text>
        <text x="508" y="196" fill="#8E95A5" fontSize="11" className="font-mono">
          Weak-Area Detection
        </text>
        <text x="508" y="216" fill="#8E95A5" fontSize="11" className="font-mono">
          Timed Quizzes
        </text>
        <rect
          x="508"
          y="230"
          width="150"
          height="18"
          rx="9"
          fill="rgba(244,246,250,0.06)"
          stroke="rgba(244,246,250,0.14)"
        />
        <text x="583" y="242" textAnchor="middle" fill="#F4F6FA" fontSize="9.5" className="font-mono">
          PRACTICE → MEASURE
        </text>
      </g>

      {/* Stage 4: SAKSHAM Readiness Score */}
      <g
        tabIndex={0}
        onMouseEnter={() => onHoverNode("readiness")}
        onMouseLeave={() => onHoverNode(null)}
        onFocus={() => onHoverNode("readiness")}
        onBlur={() => onHoverNode(null)}
        className="cursor-pointer outline-none"
      >
        <rect
          x="714"
          y="78"
          width="216"
          height="204"
          rx="16"
          fill="#16181F"
          fillOpacity="0.96"
          stroke={isLit("readiness") ? themeAccent : accentRgba(0.45)}
          strokeWidth={isLit("readiness") ? "2.2" : "1.5"}
        />
        <text
          x="734"
          y="108"
          fill={themeAccent}
          fontSize="10"
          className="font-mono"
          letterSpacing="1.6"
        >
          STAGE 04 // DASHBOARD
        </text>
        <text
          x="734"
          y="134"
          fill="#F4F6FA"
          fontSize="15"
          fontWeight="600"
          className="font-display"
        >
          Readiness Score
        </text>

        {/* Animated Readiness Bar */}
        <g transform="translate(734, 158)">
          <text x="0" y="10" fill="#8E95A5" fontSize="10" className="font-mono">
            INSTITUTIONAL SCORE
          </text>
          <rect
            x="0"
            y="20"
            width="176"
            height="12"
            rx="6"
            fill="rgba(244,246,250,0.08)"
          />
          <rect
            x="0"
            y="20"
            width="154"
            height="12"
            rx="6"
            fill={themeAccent}
            filter="url(#saksham-glow)"
          >
            {!reducedMotion && (
              <animate
                attributeName="width"
                values="124;162;148;168;124"
                dur="3.0s"
                repeatCount="indefinite"
              />
            )}
          </rect>
        </g>

        <text x="734" y="218" fill="#8E95A5" fontSize="10.5" className="font-mono">
          Progress Tracking
        </text>
        <text x="734" y="236" fill="#8E95A5" fontSize="10.5" className="font-mono">
          Emergency Resources
        </text>

        <rect
          x="734"
          y="248"
          width="176"
          height="22"
          rx="11"
          fill={accentRgba(0.14)}
          stroke={accentRgba(0.5)}
        />
        <text
          x="822"
          y="262"
          textAnchor="middle"
          fill={themeAccent}
          fontSize="10"
          fontWeight="600"
          className="font-mono"
        >
          ACTIVE READINESS
        </text>
      </g>
    </svg>
  );
}

/**
 * Interactive animated SVG architecture diagram tailored to each project's
 * system pipeline (`vyom`, `sparc`, `optic`, `sanctuary`, `saksham`), respecting prefers-reduced-motion.
 */
export function ProjectDiagram({ project }: { project: Project }): ReactNode {
  const { themeConfig } = useSystem();
  const themeAccent = themeConfig.accent;
  const [ar, ag, ab] = themeConfig.accentRgb;
  const accentRgba = (alpha: number) => `rgba(${ar}, ${ag}, ${ab}, ${alpha})`;

  const prefersReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getServerFalseSnapshot
  );

  const [activeNodeId, setActiveNodeId] = useState<string | null>(null);

  const handleHoverNode = (id: string | null) => {
    setActiveNodeId(id);
    if (id) {
      playHoverSound();
    }
  };

  const nodeMap = NODE_DETAILS[project.slug];
  const activeNode = activeNodeId ? nodeMap[activeNodeId] : null;

  return (
    <section
      aria-label={`${project.title} interactive system architecture diagram`}
      className="relative overflow-hidden rounded-2xl border border-[var(--border-chrome-strong)] p-5 shadow-[inset_0_1px_0_var(--inset-specular)] sm:p-7"
      style={{
        backgroundColor: "var(--surface-glass)",
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
      }}
    >
      {/* Diagram Header Strip */}
      <div className="mb-4 flex flex-col justify-between gap-2 border-b border-[var(--border-chrome)] pb-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2.5">
          <Activity className="h-4 w-4 text-[var(--accent)]" />
          <span className="font-mono text-xs tracking-[0.2em] text-[var(--accent)] uppercase">
            SYSTEM PIPELINE // {project.title} ARCHITECTURE
          </span>
        </div>

        <span className="font-mono text-[11px] tracking-[0.16em] text-[var(--text-slate)] uppercase">
          {prefersReducedMotion
            ? "STATIC TOPOLOGY (REDUCED MOTION)"
            : "LIVE SIGNAL FLOW · HOVER NODES"}
        </span>
      </div>

      {/* Responsive SVG Canvas (Framed Dark Hardware Monitor Stage) */}
      <div
        className="w-full overflow-hidden rounded-xl border border-[var(--border-chrome-strong)] bg-[var(--bg-void)] p-3 sm:p-4"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(244, 246, 250, 0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(244, 246, 250, 0.03) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
        }}
      >
        {project.slug === "vyom" && (
          <VyomDiagram
            activeNodeId={activeNodeId}
            onHoverNode={handleHoverNode}
            reducedMotion={prefersReducedMotion}
            themeAccent={themeAccent}
            accentRgba={accentRgba}
          />
        )}
        {project.slug === "sparc" && (
          <SparcDiagram
            activeNodeId={activeNodeId}
            onHoverNode={handleHoverNode}
            reducedMotion={prefersReducedMotion}
            themeAccent={themeAccent}
            accentRgba={accentRgba}
          />
        )}
        {project.slug === "optic" && (
          <OpticDiagram
            activeNodeId={activeNodeId}
            onHoverNode={handleHoverNode}
            reducedMotion={prefersReducedMotion}
            themeAccent={themeAccent}
            accentRgba={accentRgba}
          />
        )}
        {project.slug === "sanctuary" && (
          <SanctuaryDiagram
            activeNodeId={activeNodeId}
            onHoverNode={handleHoverNode}
            reducedMotion={prefersReducedMotion}
            themeAccent={themeAccent}
            accentRgba={accentRgba}
          />
        )}
        {project.slug === "saksham" && (
          <SakshamDiagram
            activeNodeId={activeNodeId}
            onHoverNode={handleHoverNode}
            reducedMotion={prefersReducedMotion}
            themeAccent={themeAccent}
            accentRgba={accentRgba}
          />
        )}
      </div>

      {/* Node Telemetry Inspector / Tooltip Readout */}
      <div
        role="status"
        aria-live="polite"
        className={`mt-4 flex flex-col justify-between gap-2 rounded-xl border px-4 py-3 transition-colors duration-200 sm:flex-row sm:items-center ${
          activeNode
            ? "border-[var(--accent)]/40 bg-[var(--bg-obsidian)]/85"
            : "border-[var(--border-chrome)] bg-[var(--bg-obsidian)]/55"
        }`}
      >
        {activeNode ? (
          <>
            <div className="flex flex-col gap-0.5">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[var(--accent)] shadow-[0_0_8px_var(--accent-glow)]" />
                <span className="font-mono text-xs font-semibold text-[var(--text-ice)]">
                  <CipherText text={activeNode.label} active />
                </span>
              </div>
              <p className="font-sans text-xs leading-relaxed text-[var(--text-body)]">
                {activeNode.description}
              </p>
            </div>
            <span className="shrink-0 font-mono text-[10px] tracking-[0.18em] text-[var(--accent)] uppercase">
              {activeNode.status}
            </span>
          </>
        ) : (
          <div className="flex w-full items-center justify-between gap-2">
            <span className="font-mono text-[11px] tracking-[0.14em] text-[var(--text-slate)]">
              Hover or focus any stage node to inspect pipeline telemetry.
            </span>
            <span className="hidden font-mono text-[10px] tracking-[0.18em] text-[var(--text-slate)] uppercase sm:inline">
              {Object.keys(nodeMap).length} STAGES ACTIVE
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
