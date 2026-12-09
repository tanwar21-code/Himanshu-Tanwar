"use client";

import { ArrowUpRight, Award } from "lucide-react";
import {
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { CipherText } from "@/components/CipherText";
import { Magnetic } from "@/components/Magnetic";
import { useSystem } from "@/context/SystemContext";
import { playClickSound, playHoverSound } from "@/lib/sound";

const CREDENTIAL_URL =
  "https://www.deeplearning.ai/certificates/670a656f-ff77-4d80-8c19-d05639e821dd?usp=sharing";
const CREDENTIAL_ID = "670a656f-ff77-4d80-8c19-d05639e821dd";

const SPECIALIZATION_MODULES = [
  "Supervised Machine Learning: Regression and Classification",
  "Advanced Learning Algorithms",
  "Unsupervised Learning, Recommenders, Reinforcement Learning",
] as const;

type DomainFilter = "ALL" | "AI & ML" | "FULL-STACK" | "SYSTEMS & CLOUD";

const DOMAIN_TABS: readonly DomainFilter[] = [
  "ALL",
  "AI & ML",
  "FULL-STACK",
  "SYSTEMS & CLOUD",
];

type SkillItem = {
  label: string;
  domain: Exclude<DomainFilter, "ALL">;
};

const CURATED_SKILLS: readonly SkillItem[] = [
  // AI & ML
  { label: "Python", domain: "AI & ML" },
  { label: "PyTorch", domain: "AI & ML" },
  { label: "Scikit-Learn", domain: "AI & ML" },
  { label: "NumPy", domain: "AI & ML" },
  { label: "Pandas", domain: "AI & ML" },
  { label: "Matplotlib", domain: "AI & ML" },
  { label: "Plotly", domain: "AI & ML" },
  { label: "Anaconda", domain: "AI & ML" },
  // FULL-STACK
  { label: "Next.js", domain: "FULL-STACK" },
  { label: "React", domain: "FULL-STACK" },
  { label: "React Native", domain: "FULL-STACK" },
  { label: "Node.js", domain: "FULL-STACK" },
  { label: "Streamlit", domain: "FULL-STACK" },
  { label: "HTML5", domain: "FULL-STACK" },
  { label: "CSS3", domain: "FULL-STACK" },
  // SYSTEMS & CLOUD
  { label: "Firebase", domain: "SYSTEMS & CLOUD" },
  { label: "Supabase", domain: "SYSTEMS & CLOUD" },
  { label: "SQLite", domain: "SYSTEMS & CLOUD" },
  { label: "Docker", domain: "SYSTEMS & CLOUD" },
  { label: "Git", domain: "SYSTEMS & CLOUD" },
  { label: "GitHub Actions", domain: "SYSTEMS & CLOUD" },
  { label: "Vercel", domain: "SYSTEMS & CLOUD" },
  { label: "Figma", domain: "SYSTEMS & CLOUD" },
  { label: "Framer", domain: "SYSTEMS & CLOUD" },
];

const MILESTONES = [
  {
    title: "2026 · Machine Learning Specialization",
    detail: "Certified by DeepLearning.AI & Stanford Online (Andrew Ng).",
  },
  {
    title: "2026 · Smart India Hackathon (ISRO / Dept. of Space)",
    detail:
      "Architected VYOM, a multi-modal lunar image registration engine for Chandrayaan-2 imagery.",
  },
  {
    title: "2026 · LLM & Edge Inference Systems",
    detail:
      "Engineered SPARC (semantic LLM gateway) and OPTIC (C++ TensorRT INT8 vision pipeline).",
  },
] as const;

function TechSkillPill({
  skill,
  isHighlighted,
  isDimmed,
}: {
  skill: SkillItem;
  isHighlighted: boolean;
  isDimmed: boolean;
}): ReactNode {
  const [hovered, setHovered] = useState(false);

  return (
    <span
      onMouseEnter={() => {
        setHovered(true);
        playHoverSound();
      }}
      onMouseLeave={() => setHovered(false)}
      className={`inline-flex cursor-default items-center gap-2 rounded-full border px-3.5 py-1.5 font-mono text-xs tracking-[0.06em] transition-all duration-300 ${
        isDimmed
          ? "border-[var(--border-subtle)] bg-transparent text-[var(--text-slate)] opacity-25"
          : isHighlighted
            ? "border-[var(--accent)]/55 bg-[var(--accent)]/10 text-[var(--text-ice)] opacity-100 shadow-[0_0_16px_rgba(var(--accent-rgb),0.12)]"
            : "border-[var(--border-chrome-strong)] bg-[var(--surface-glass)] text-[var(--text-body)] opacity-100 hover:border-[var(--accent)]/65 hover:bg-[var(--accent)]/10 hover:text-[var(--text-ice)]"
      }`}
    >
      {isHighlighted && (
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]"
        />
      )}
      <CipherText text={skill.label} active={hovered} />
    </span>
  );
}

/**
 * Asymmetric 40/60 Sticky Editorial Dossier (#about) in Obsidian & Liquid Chrome:
 * - Left sticky column: heading, live availability pill, live IST clock
 * - Right scrollable column: editorial prose, domain-filtered tech index,
 *   standalone foil-glass credential plaque, and connected milestone timeline.
 */
export function AboutBento(): ReactNode {
  const { themeConfig } = useSystem();
  const plaqueRef = useRef<HTMLDivElement>(null);
  const [isPlaqueHovered, setIsPlaqueHovered] = useState(false);
  const [istTime, setIstTime] = useState<string>("--:--:--");
  const [selectedDomain, setSelectedDomain] = useState<DomainFilter>("ALL");
  const [hoveredDomain, setHoveredDomain] = useState<DomainFilter | null>(null);

  const activeDomain = hoveredDomain ?? selectedDomain;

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

  const handlePlaqueMouseMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (
      !window.matchMedia("(hover: hover) and (pointer: fine)").matches ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const el = plaqueRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--spot-x", `${e.clientX - rect.left}px`);
    el.style.setProperty("--spot-y", `${e.clientY - rect.top}px`);
    setIsPlaqueHovered(true);
  };

  const handlePlaqueMouseLeave = () => {
    setIsPlaqueHovered(false);
  };

  const audioHairlineBorder =
    "color-mix(in srgb, var(--border-chrome), rgba(var(--accent-rgb), calc(0.10 + var(--audio-bass, 0) * 0.35)) calc(var(--audio-bass, 0) * 100%))";

  return (
    <section
      id="about"
      className="relative z-20 w-full border-t bg-[var(--bg-obsidian)] text-[var(--text-ice)]"
      style={{ borderColor: audioHairlineBorder }}
    >
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-16 px-6 py-28 md:px-12 lg:grid-cols-12">
        {/* Left Sticky Column (40%) */}
        <div className="lg:col-span-5">
          <div className="flex flex-col items-start gap-8 lg:sticky lg:top-28 lg:self-start">
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="h-[2px] w-6 rounded-full bg-[var(--accent)]"
                />
                <span className="font-mono text-xs tracking-[0.22em] text-[var(--accent)] uppercase">
                  02 // ABOUT &amp; CAPABILITIES
                </span>
              </div>

              <h2 className="font-display text-4xl font-semibold tracking-tight text-[var(--text-ice)] sm:text-5xl lg:text-[3.5rem] lg:leading-[1.04]">
                Engineering Intelligence.
              </h2>
            </div>

            {/* Live Availability + IST Clock Telemetry Block */}
            <div className="flex flex-col items-start gap-8">
              {/* Live Availability Pill */}
              <div className="inline-flex w-fit items-center gap-2.5 rounded-full border border-[var(--accent)]/25 bg-[var(--accent)]/10 px-3.5 py-1.5">
                <span className="relative flex h-2 w-2 shrink-0">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--accent)] opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--accent)] shadow-[0_0_10px_var(--accent-glow)]" />
                </span>
                <span className="font-sans text-xs font-medium text-[var(--text-ice)]">
                  Available for AI Engineering &amp; ML Systems roles
                </span>
              </div>

              {/* Live IST Clock */}
              <div
                className="flex flex-col items-start gap-1.5 border-t pt-6"
                style={{ borderColor: audioHairlineBorder }}
              >
                <span
                  className="font-mono text-4xl font-semibold tracking-tight text-[var(--text-ice)] tabular-nums md:text-5xl"
                  style={{
                    textShadow:
                      "0 0 calc(24px + var(--audio-bass, 0) * 20px) rgba(var(--accent-rgb), calc(0.18 + var(--audio-bass, 0) * 0.38))",
                  }}
                >
                  {istTime}
                </span>
                <span className="font-mono text-[11px] tracking-[0.2em] text-[var(--text-slate)] uppercase">
                  INDIA · IST (UTC+5:30)
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Scrollable Column (60%) */}
        <div className="flex flex-col space-y-20 lg:col-span-7">
          {/* Block B — Interactive Domain-Filtered Tech Index */}
          <div className="flex flex-col gap-7">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <span className="font-mono text-xs tracking-[0.22em] text-[var(--text-slate)] uppercase">
                TECH INDEX
              </span>

              <div
                role="tablist"
                aria-label="Filter skills by engineering domain"
                onMouseLeave={() => setHoveredDomain(null)}
                className="flex flex-wrap items-center gap-2"
              >
                {DOMAIN_TABS.map((tab) => {
                  const isSelected = selectedDomain === tab;
                  const isHoveredTab = hoveredDomain === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => {
                        setSelectedDomain(tab);
                        playClickSound();
                      }}
                      onMouseEnter={() => {
                        setHoveredDomain(tab);
                        playHoverSound();
                      }}
                      className={`rounded-full border px-3 py-1 font-mono text-[10px] tracking-[0.16em] uppercase transition-all duration-200 ${
                        isSelected || isHoveredTab
                          ? "border-[var(--accent)]/65 bg-[var(--accent)]/12 text-[var(--accent)]"
                          : "border-[var(--border-chrome)] bg-transparent text-[var(--text-slate)] hover:border-[var(--border-chrome-strong)] hover:text-[var(--text-ice)]"
                      }`}
                    >
                      {tab}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              {CURATED_SKILLS.map((skill) => {
                const isAll = activeDomain === "ALL";
                const matches = isAll || skill.domain === activeDomain;
                return (
                  <TechSkillPill
                    key={skill.label}
                    skill={skill}
                    isHighlighted={!isAll && matches}
                    isDimmed={!isAll && !matches}
                  />
                );
              })}
            </div>
          </div>

          {/* Block C — Standalone Foil-Glass Credential Plaque */}
          <div
            className="border-t pt-14"
            style={{ borderColor: audioHairlineBorder }}
          >
            <article
              ref={plaqueRef}
              onMouseMove={handlePlaqueMouseMove}
              onMouseLeave={handlePlaqueMouseLeave}
              className="relative overflow-hidden rounded-3xl p-6 sm:p-8"
              style={{
                background:
                  "radial-gradient(circle at top left, var(--surface-subtle), transparent 60%), var(--surface-glass)",
                backdropFilter: "blur(16px)",
                WebkitBackdropFilter: "blur(16px)",
                border:
                  "1px solid color-mix(in srgb, var(--border-chrome-strong), rgba(var(--accent-rgb), calc(0.10 + var(--audio-bass, 0) * 0.35)) calc(var(--audio-bass, 0) * 100%))",
                boxShadow:
                  "inset 0 1px 0 color-mix(in srgb, var(--inset-specular), rgba(255, 255, 255, 0.24) calc(var(--audio-bass, 0) * 100%)), 0 16px 40px var(--shadow-ambient)",
              }}
            >
              {/* 1px Specular Border Spotlight */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute -inset-px rounded-3xl p-[1px] transition-opacity duration-300 ${
                  isPlaqueHovered ? "opacity-100" : "opacity-0"
                }`}
                style={{
                  background:
                    "radial-gradient(360px circle at var(--spot-x, -999px) var(--spot-y, -999px), rgba(var(--accent-rgb), 0.85), rgba(var(--accent-rgb), 0.28) 38%, transparent 72%)",
                  mask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
                  WebkitMask:
                    "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
                  maskComposite: "exclude",
                  WebkitMaskComposite: "xor",
                }}
              />

              {/* Faint Circular Certificate Seal SVG Watermark */}
              <svg
                aria-hidden="true"
                viewBox="0 0 180 180"
                className={`pointer-events-none absolute -top-8 -right-8 h-48 w-48 text-[var(--text-ice)] ${
                  themeConfig.isLight ? "opacity-[0.06]" : "opacity-[0.04]"
                }`}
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

              <div className="relative z-10 flex flex-col gap-6">
                <div className="flex flex-col gap-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs tracking-[0.22em] text-[var(--accent)] uppercase">
                      VERIFIED CREDENTIAL · JUNE 2026
                    </span>
                    <Award className="h-4 w-4 shrink-0 text-[var(--text-slate)]" />
                  </div>

                  <h3 className="font-display text-2xl font-semibold tracking-tight text-[var(--text-ice)] sm:text-3xl">
                    Machine Learning Specialization
                  </h3>

                  {/* Co-Branded Translucent Issuer Pills */}
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span
                      className="inline-flex items-center rounded-full border px-3 py-1 font-sans text-xs font-medium tracking-wide"
                      style={{
                        backgroundColor: "var(--cred-dl-bg)",
                        borderColor: "var(--cred-dl-border)",
                        color: "var(--cred-dl-text)",
                      }}
                    >
                      DeepLearning.AI
                    </span>
                    <span
                      aria-hidden="true"
                      className="font-mono text-xs text-[var(--text-slate)]"
                    >
                      ×
                    </span>
                    <span
                      className="inline-flex items-center rounded-full border px-3 py-1 font-sans text-xs font-medium tracking-wide"
                      style={{
                        backgroundColor: "var(--cred-st-bg)",
                        borderColor: "var(--cred-st-border)",
                        color: "var(--cred-st-text)",
                      }}
                    >
                      Stanford Online
                    </span>
                  </div>

                  {/* 3 Completed Modules */}
                  <ol className="mt-1 flex flex-col gap-2 text-sm text-[var(--text-slate)]">
                    {SPECIALIZATION_MODULES.map((mod, idx) => (
                      <li key={mod} className="flex items-baseline gap-2.5">
                        <span className="font-mono text-[11px] text-[var(--accent)]">
                          0{idx + 1}
                        </span>
                        <span className="leading-snug">{mod}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="flex flex-col justify-between gap-4 border-t border-[var(--border-chrome)] pt-4 sm:flex-row sm:items-end">
                  <div className="flex flex-col gap-1">
                    <span className="font-sans text-xs font-medium text-[var(--text-body)]">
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
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--accent)]/45 bg-[var(--accent)]/10 px-4 py-2 font-mono text-[11px] font-medium tracking-[0.16em] text-[var(--text-ice)] uppercase transition-all duration-300 hover:border-[var(--accent)] hover:bg-[var(--accent)]/15 hover:text-[var(--accent)] hover:shadow-[0_0_20px_var(--accent-glow)]"
                    >
                      <CipherText text="VERIFY CREDENTIAL" />
                      <ArrowUpRight className="h-3.5 w-3.5 text-[var(--accent)]" />
                    </a>
                  </Magnetic>
                </div>
              </div>
            </article>
          </div>

          {/* Block D — Connected Chronological Timeline */}
          <div
            className="flex flex-col gap-8 border-t pt-14"
            style={{ borderColor: audioHairlineBorder }}
          >
            <span className="font-mono text-xs tracking-[0.22em] text-[var(--text-slate)] uppercase">
              ENGINEERING MILESTONES
            </span>

            <ol className="relative flex flex-col gap-9 pl-6">
              {/* 1px Vertical Gradient Rail */}
              <span
                aria-hidden="true"
                className="absolute top-2 bottom-2 left-0 w-px"
                style={{
                  background:
                    "linear-gradient(to bottom, rgba(var(--accent-rgb), 0.55), var(--border-chrome-strong), transparent)",
                }}
              />

              {MILESTONES.map((milestone, index) => {
                const isFirst = index === 0;
                return (
                  <li
                    key={milestone.title}
                    className="relative flex flex-col gap-1.5"
                  >
                    <span
                      aria-hidden="true"
                      className={`absolute -left-[28px] top-1.5 h-2.5 w-2.5 rounded-full border ${
                        isFirst
                          ? "border-[var(--accent)] bg-[var(--accent)] shadow-[0_0_12px_rgba(var(--accent-rgb),0.7)]"
                          : "border-[var(--text-slate)] bg-[var(--bg-obsidian)]"
                      }`}
                    />
                    <h3 className="font-display text-base font-semibold tracking-tight text-[var(--text-ice)] sm:text-lg">
                      {milestone.title}
                    </h3>
                    <p className="font-sans text-sm leading-relaxed text-[var(--text-slate)]">
                      {milestone.detail}
                    </p>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
