"use client";

import { ArrowUpRight, Award, Clock, Compass, Cpu, Layers } from "lucide-react";
import {
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { CipherText } from "@/components/CipherText";
import { Magnetic } from "@/components/Magnetic";
import { playClickSound, playHoverSound } from "@/lib/sound";

const CREDENTIAL_URL =
  "https://www.deeplearning.ai/certificates/670a656f-ff77-4d80-8c19-d05639e821dd?usp=sharing";
const CREDENTIAL_ID = "670a656f-ff77-4d80-8c19-d05639e821dd";

const SPECIALIZATION_MODULES = [
  "Supervised Machine Learning: Regression and Classification",
  "Advanced Learning Algorithms",
  "Unsupervised Learning, Recommenders, Reinforcement Learning",
] as const;

const TECH_STACK_CATEGORIES = [
  {
    label: "AI & Machine Learning",
    items: [
      "Python",
      "PyTorch",
      "Scikit-Learn",
      "NumPy",
      "Pandas",
      "Matplotlib",
      "Plotly",
      "Anaconda",
    ],
  },
  {
    label: "Full-Stack & App Layer",
    items: [
      "Next.js",
      "React",
      "React Native",
      "Node.js",
      "Streamlit",
      "HTML5",
      "CSS3",
    ],
  },
  {
    label: "Data, Cloud & DevOps",
    items: [
      "Firebase",
      "Supabase",
      "SQLite",
      "Docker",
      "Git",
      "GitHub Actions",
      "Vercel",
      "Figma",
      "Framer",
    ],
  },
] as const;

const MILESTONES = [
  {
    title: "2026 · Smart India Hackathon (ISRO / Dept. of Space)",
    detail:
      "Architected VYOM, a multi-modal lunar image registration engine for Chandrayaan-2 imagery.",
  },
  {
    title: "2026 · Machine Learning Specialization",
    detail: "Certified by DeepLearning.AI & Stanford Online (Andrew Ng).",
  },
  {
    title: "2026 · LLM & Edge Inference Systems",
    detail:
      "Engineered SPARC (semantic LLM gateway) and OPTIC (C++ TensorRT INT8 vision pipeline).",
  },
] as const;

function BentoCard({
  children,
  className = "",
  isGridActive,
}: {
  children: ReactNode;
  className?: string;
  isGridActive: boolean;
}): ReactNode {
  return (
    <div
      data-bento-card="true"
      className={`group relative overflow-hidden rounded-3xl border border-[var(--border-chrome)] p-6 transition-transform duration-300 hover:-translate-y-0.5 motion-reduce:hover:translate-y-0 sm:p-8 ${className}`.trim()}
      style={{
        background:
          "radial-gradient(circle at top left, rgba(255, 255, 255, 0.03), transparent 60%), rgba(22, 24, 31, 0.65)",
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
        boxShadow:
          "inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 12px 32px rgba(0, 0, 0, 0.35)",
      }}
    >
      {/* 1px Specular Border Spotlight Overlay (masked strictly to border edge) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -inset-px rounded-3xl p-[1px] transition-opacity duration-300 ${
          isGridActive ? "opacity-100" : "opacity-0"
        }`}
        style={{
          background:
            "radial-gradient(340px circle at var(--spot-x, -999px) var(--spot-y, -999px), rgba(56, 189, 248, 0.78), rgba(244, 246, 250, 0.35) 38%, transparent 72%)",
          mask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
          WebkitMask:
            "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
          maskComposite: "exclude",
          WebkitMaskComposite: "xor",
        }}
      />

      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}

function SkillPill({ label }: { label: string }): ReactNode {
  const [hovered, setHovered] = useState(false);

  return (
    <span
      onMouseEnter={() => {
        setHovered(true);
        playHoverSound();
      }}
      onMouseLeave={() => setHovered(false)}
      className="inline-flex cursor-default items-center rounded-full border border-[var(--border-chrome)] bg-[#0B0C10]/60 px-3.5 py-1.5 font-mono text-[11px] tracking-[0.08em] text-[#CBD5E1] transition-all duration-200 hover:border-[#38BDF8]/70 hover:bg-[#38BDF8]/10 hover:text-[#F4F6FA]"
    >
      <CipherText text={label} active={hovered} />
    </span>
  );
}

/**
 * About & Skills Bento Grid (#about) with Obsidian & Liquid Chrome styling,
 * specular 1px border spotlight tracking, live IST clock, verified ML credential,
 * cipher-animated tech stack pills, and engineering milestone timeline.
 */
export function AboutBento(): ReactNode {
  const gridRef = useRef<HTMLDivElement>(null);
  const [isGridActive, setIsGridActive] = useState(false);
  const [istTime, setIstTime] = useState<string>("--:--:--");

  // Live ticking Asia/Kolkata (IST) clock updating every second
  useEffect(() => {
    const formatter = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });

    const updateClock = () => {
      setIstTime(formatter.format(new Date()));
    };

    updateClock();
    const intervalId = setInterval(updateClock, 1000);
    return () => clearInterval(intervalId);
  }, []);

  const handleGridMouseMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (
      !window.matchMedia("(hover: hover) and (pointer: fine)").matches ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    setIsGridActive(true);

    const cards = gridRef.current?.querySelectorAll<HTMLElement>(
      "[data-bento-card]"
    );
    cards?.forEach((card) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--spot-x", `${e.clientX - rect.left}px`);
      card.style.setProperty("--spot-y", `${e.clientY - rect.top}px`);
    });
  };

  const handleGridMouseLeave = () => {
    setIsGridActive(false);
  };

  return (
    <section
      id="about"
      className="relative z-20 w-full bg-[var(--bg-obsidian)] px-6 py-24 text-[var(--text-ice)] sm:px-[4vw] sm:py-32"
    >
      <div className="mx-auto w-full max-w-7xl">
        {/* Section Header */}
        <div className="mb-12 flex flex-col justify-between gap-4 sm:mb-16 sm:flex-row sm:items-end">
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="h-[2px] w-6 rounded-full bg-[var(--accent-cyan)]"
              />
              <span className="font-mono text-xs tracking-[0.22em] text-[var(--text-slate)] uppercase">
                {"// ABOUT & CAPABILITIES"}
              </span>
            </div>
            <h2 className="font-display text-3xl font-semibold tracking-tight text-[var(--text-ice)] sm:text-4xl md:text-5xl">
              Architecture &amp; Craft
            </h2>
          </div>

          <span className="font-mono text-xs tracking-[0.2em] text-[var(--text-slate)] uppercase">
            AI SYSTEMS · FULL-STACK INTERFACES
          </span>
        </div>

        {/* 12-Column Bento Grid with Specular Border Spotlight */}
        <div
          ref={gridRef}
          onMouseMove={handleGridMouseMove}
          onMouseLeave={handleGridMouseLeave}
          className="grid grid-cols-1 gap-5 md:grid-cols-12"
        >
          {/* Card 1: Engineering Focus (Large Card) */}
          <BentoCard isGridActive={isGridActive} className="md:col-span-8">
            <div className="flex h-full flex-col justify-between gap-6">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs tracking-[0.22em] text-[var(--accent-cyan)] uppercase">
                  01 // ENGINEERING FOCUS
                </span>
                <Compass className="h-4 w-4 text-[var(--text-slate)]" />
              </div>

              <p className="font-display text-xl leading-relaxed font-medium tracking-tight text-[#A1A8B8] sm:text-2xl">
                I architect{" "}
                <span className="font-semibold text-[#F4F6FA]">
                  end-to-end AI systems
                </span>
                —from sub-pixel planetary computer vision engines (
                <span className="font-semibold text-[#F4F6FA] underline decoration-[#38BDF8]/75 decoration-[1.5px] underline-offset-4">
                  VYOM
                </span>{" "}
                for ISRO / SIH 2026) and semantic LLM routing proxies (
                <span className="font-semibold text-[#F4F6FA] underline decoration-[#38BDF8]/75 decoration-[1.5px] underline-offset-4">
                  SPARC
                </span>
                ) to low-latency C++ TensorRT INT8 inference pipelines (
                <span className="font-semibold text-[#F4F6FA] underline decoration-[#38BDF8]/75 decoration-[1.5px] underline-offset-4">
                  OPTIC
                </span>
                )—paired with tactile, fluid web interfaces.
              </p>

              <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border-chrome)] pt-4">
                {[
                  "COMPUTER VISION",
                  "LLM INFRASTRUCTURE",
                  "EDGE TENSORRT",
                ].map((domain) => (
                  <span
                    key={domain}
                    className="rounded-full border border-[var(--border-chrome)] bg-[#0B0C10]/55 px-3 py-1 font-mono text-[10px] tracking-[0.16em] text-[var(--text-slate)] uppercase"
                  >
                    {domain}
                  </span>
                ))}
              </div>
            </div>
          </BentoCard>

          {/* Card 2: Live Status & Local Time (Compact Card) */}
          <BentoCard isGridActive={isGridActive} className="md:col-span-4">
            <div className="flex h-full flex-col justify-between gap-6">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs tracking-[0.22em] text-[var(--text-slate)] uppercase">
                  02 // STATUS &amp; CLOCK
                </span>
                <Clock className="h-4 w-4 text-[var(--accent-cyan)]" />
              </div>

              <div className="inline-flex items-center gap-2.5 self-start rounded-full border border-[#38BDF8]/25 bg-[#38BDF8]/10 px-3.5 py-1.5">
                <span className="relative flex h-2 w-2 shrink-0">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--accent-cyan)] opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--accent-cyan)] shadow-[0_0_10px_var(--accent-cyan-glow)]" />
                </span>
                <p className="font-sans text-xs leading-snug font-medium text-[#F4F6FA]">
                  Available for AI Engineering &amp; ML Systems roles
                </p>
              </div>

              <div className="flex flex-col items-start gap-1.5 border-t border-[var(--border-chrome)] pt-4">
                <span
                  className="font-mono text-4xl font-semibold tracking-tight text-[#F4F6FA] tabular-nums md:text-5xl"
                  style={{ textShadow: "0 0 24px rgba(56, 189, 248, 0.18)" }}
                >
                  {istTime}
                </span>
                <span className="font-mono text-[11px] tracking-[0.2em] text-[var(--text-slate)] uppercase">
                  Asia/Kolkata · IST · UTC+5:30
                </span>
              </div>
            </div>
          </BentoCard>

          {/* Card 3: Verified Credential — DeepLearning.AI × Stanford Online */}
          <BentoCard isGridActive={isGridActive} className="md:col-span-7">
            {/* Faint Certificate Seal SVG Watermark */}
            <svg
              aria-hidden="true"
              viewBox="0 0 180 180"
              className="pointer-events-none absolute -top-8 -right-8 h-48 w-48 text-[#F4F6FA] opacity-[0.04]"
            >
              <circle
                cx="90"
                cy="90"
                r="76"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeDasharray="4 5"
              />
              <circle
                cx="90"
                cy="90"
                r="58"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <circle
                cx="90"
                cy="90"
                r="38"
                fill="none"
                stroke="currentColor"
                strokeWidth="1"
              />
              <circle cx="90" cy="90" r="6" fill="currentColor" />
            </svg>

            <div className="relative flex h-full flex-col justify-between gap-6">
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs tracking-[0.22em] text-[var(--accent-cyan)] uppercase">
                    VERIFIED CREDENTIAL · JUNE 2026
                  </span>
                  <Award className="h-4 w-4 shrink-0 text-[var(--text-slate)]" />
                </div>

                <h3 className="font-display text-2xl font-semibold tracking-tight text-[var(--text-ice)] sm:text-3xl">
                  Machine Learning Specialization
                </h3>

                {/* Co-Branded Issuer Line */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex items-center rounded-full border border-[#E25858]/40 bg-[#E25858]/15 px-3 py-1 font-sans text-xs font-medium tracking-wide text-[#F87171]">
                    DeepLearning.AI
                  </span>
                  <span
                    aria-hidden="true"
                    className="font-mono text-xs text-[var(--text-slate)]"
                  >
                    ×
                  </span>
                  <span className="inline-flex items-center rounded-full border border-[#B83A3A]/50 bg-[#8C1515]/20 px-3 py-1 font-sans text-xs font-medium tracking-wide text-[#FCA5A5]">
                    Stanford Online
                  </span>
                </div>

                {/* 3 Completed Specialization Modules */}
                <ol className="mt-1 flex flex-col gap-2 text-sm text-[var(--text-slate)]">
                  {SPECIALIZATION_MODULES.map((mod, idx) => (
                    <li key={mod} className="flex items-baseline gap-2.5">
                      <span className="font-mono text-[11px] text-[var(--accent-cyan)]">
                        0{idx + 1}
                      </span>
                      <span className="leading-snug">{mod}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="flex flex-col justify-between gap-4 border-t border-[var(--border-chrome)] pt-4 sm:flex-row sm:items-end">
                <div className="flex flex-col gap-1">
                  <span className="font-sans text-xs font-medium text-[#CBD5E1]">
                    Andrew Ng · Adjunct Faculty, Stanford University
                  </span>
                  <span className="font-mono text-[11px] tracking-[0.06em] text-[var(--text-slate)]">
                    ID: {CREDENTIAL_ID}
                  </span>
                </div>

                <Magnetic strength={0.25}>
                  <a
                    href={CREDENTIAL_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-cursor="OPEN"
                    onClick={() => playClickSound()}
                    onMouseEnter={() => playHoverSound()}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--accent-cyan)]/45 bg-[var(--accent-cyan)]/10 px-4 py-2 font-mono text-[11px] font-medium tracking-[0.16em] text-[var(--text-ice)] uppercase transition-all duration-300 hover:border-[#38BDF8] hover:bg-[#38BDF8]/10 hover:text-[#38BDF8] hover:shadow-[0_0_20px_var(--accent-cyan-glow)]"
                  >
                    <CipherText text="Verify Credential" />
                    <ArrowUpRight className="h-3.5 w-3.5 text-[var(--accent-cyan)]" />
                  </a>
                </Magnetic>
              </div>
            </div>
          </BentoCard>

          {/* Card 5: Engineering Milestones (Chronological Timeline Card) */}
          <BentoCard isGridActive={isGridActive} className="md:col-span-5">
            <div className="flex h-full flex-col justify-between gap-6">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs tracking-[0.22em] text-[var(--text-slate)] uppercase">
                  03 // ENGINEERING MILESTONES
                </span>
                <Layers className="h-4 w-4 text-[var(--text-slate)]" />
              </div>

              <ol className="relative flex flex-col gap-6 border-l border-[var(--border-chrome)] pl-5">
                {MILESTONES.map((milestone) => (
                  <li key={milestone.title} className="relative flex flex-col gap-1.5">
                    <span
                      aria-hidden="true"
                      className="absolute -left-[25px] top-1.5 h-2 w-2 rounded-full border border-[var(--accent-cyan)] bg-[#0B0C10] shadow-[0_0_8px_var(--accent-cyan-glow)]"
                    />
                    <h4 className="font-display text-sm font-semibold tracking-tight text-[var(--text-ice)] sm:text-base">
                      {milestone.title}
                    </h4>
                    <p className="font-sans text-xs leading-relaxed text-[var(--text-slate)] sm:text-sm">
                      {milestone.detail}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          </BentoCard>

          {/* Card 4: Curated Tech Stack (Wide Card) */}
          <BentoCard isGridActive={isGridActive} className="md:col-span-12">
            <div className="flex flex-col gap-6">
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                <span className="font-mono text-xs tracking-[0.22em] text-[var(--accent-cyan)] uppercase">
                  04 // CURATED TECH STACK
                </span>
                <div className="flex items-center gap-2 font-mono text-[11px] tracking-[0.16em] text-[var(--text-slate)] uppercase">
                  <Cpu className="h-3.5 w-3.5 text-[var(--text-slate)]" />
                  <span>CORE PRODUCTION TOOLKIT</span>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                {TECH_STACK_CATEGORIES.map((category) => (
                  <div
                    key={category.label}
                    className="flex flex-col gap-3.5 rounded-2xl border border-[var(--border-chrome)] bg-[#0B0C10]/35 p-5"
                  >
                    <h3 className="font-mono text-xs font-medium tracking-[0.18em] text-[var(--text-ice)] uppercase">
                      {category.label}
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {category.items.map((skill) => (
                        <SkillPill key={skill} label={skill} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </BentoCard>
        </div>
      </div>
    </section>
  );
}
