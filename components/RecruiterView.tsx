"use client";

import { ArrowUpRight, Award, Check, Copy, FileDown } from "lucide-react";
import Image from "next/image";
import { type ReactNode, useEffect, useRef, useState } from "react";
import type { ContributionDay, GitHubStatsPayload } from "@/app/api/github/route";
import { TransitionLink } from "@/components/LiquidTransition";
import { PROJECTS, type Project } from "@/data/projects";

const EMAIL = "hitanwar@hotmail.com";
const GITHUB_URL = "https://github.com/tanwar21-code";
const LINKEDIN_URL = "https://www.linkedin.com/in/himanshu-tanwar-ai";
const CREDENTIAL_URL =
  "https://www.deeplearning.ai/certificates/670a656f-ff77-4d80-8c19-d05639e821dd?usp=sharing";

const HEATMAP_CELL_COLORS: Record<ContributionDay["level"], string> = {
  0: "rgba(244, 246, 250, 0.05)",
  1: "rgba(56, 189, 248, 0.24)",
  2: "rgba(56, 189, 248, 0.45)",
  3: "rgba(56, 189, 248, 0.72)",
  4: "#38BDF8",
};

const PROJECT_IMPACT_BULLETS: Record<Project["slug"], readonly string[]> = {
  vyom: [
    "Engineered sun-angle and scale-invariant feature registration aligning Chandrayaan-2 (OHRC, TMC-2, IIRS) imagery with NASA LRO and JAXA SELENE tiles.",
    "Replaced illumination-sensitive SIFT/ORB descriptors with frequency-domain Phase Congruency, non-linear diffusion filtering, and 8-DOF projective homography.",
    "Deployed Python/FastAPI inference APIs paired with React/Vite and Streamlit inspection workflows for ISRO / SIH 2026.",
  ],
  sparc: [
    "Architected an AI gateway proxy intercepting prompts with vector-embedding semantic similarity caching to serve recurring queries in ~11ms.",
    "Implemented complexity-aware routing dispatching routine tasks to local Llama-3-8B while reserving frontier cloud models (GPT-4o / Claude) for deep reasoning.",
  ],
  optic: [
    "Built a PyTorch → ONNX → C++ TensorRT INT8 inference pipeline with entropy-calibrated activation ranges targeting 60+ FPS real-time detection.",
    "Profiled precision/VRAM trade-offs reducing footprint from 3.84 GB (FP32 ~14 FPS) to 1.06 GB (INT8) with <1% mAP delta.",
  ],
  sanctuary: [
    "Developed a mobile-first student wellness and counselling platform featuring a 24/7 HuggingFace AI Companion (DeepSeek / Ling-2.6-1T).",
    "Built PostgreSQL-backed 30-day mood analytics, 4-7-8 guided breathing tools, and verified counsellor inbox/scheduling workflows.",
  ],
  saksham: [
    "Built an institutional disaster preparedness platform turning passive safety awareness into measurable readiness across Earthquakes, Floods, and Fire drills.",
    "Engineered a 6-step hazard pedagogy flow, interactive decision simulations, and an automated SAKSHAM Readiness Score Student Dashboard.",
  ],
};

const SKILL_MATRIX = [
  {
    category: "AI & Machine Learning",
    skills:
      "Python, PyTorch, TensorFlow, Scikit-Learn, NumPy, Pandas, OpenCV, Phase Congruency, Vector Embeddings",
  },
  {
    category: "Inference & Systems",
    skills:
      "C++, TensorRT, ONNX, INT8 Quantization, CUDA, FastAPI, Docker, Git, GitHub Actions",
  },
  {
    category: "Full-Stack & Data",
    skills:
      "Next.js, React, TypeScript, Node.js, PostgreSQL, Supabase, Firebase, Tailwind CSS, Vercel",
  },
] as const;

function formatDateLabel(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

/**
 * Executive zero-fluff resume + live GitHub profile view rendered when Recruiter Mode is active.
 */
export function RecruiterView(): ReactNode {
  const [stats, setStats] = useState<GitHubStatsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [hoveredCell, setHoveredCell] = useState<ContributionDay | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const heatmapScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (loading || !heatmapScrollRef.current) return;
    const el = heatmapScrollRef.current;
    el.scrollLeft = Math.max(0, el.scrollWidth - el.clientWidth);
  }, [loading, stats]);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchGitHub() {
      try {
        const res = await fetch("/api/github", { signal: controller.signal });
        if (!res.ok) throw new Error("Failed to fetch GitHub snapshot");
        const data = (await res.json()) as GitHubStatsPayload;
        if (!controller.signal.aborted) {
          setStats(data);
        }
      } catch {
        // Keep null gracefully if offline
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void fetchGitHub();
    return () => {
      controller.abort();
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopiedEmail(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setCopiedEmail(false), 2200);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#0B0C10] text-[#F4F6FA]">
      <div className="mx-auto max-w-4xl space-y-12 px-6 pt-28 pb-24">
        {/* A. Executive Header & GitHub Profile Identity */}
        <header
          data-cv-label="RECRUITER_HEADER"
          data-cv-conf="0.99"
          className="flex flex-col gap-6 border-b border-[rgba(244,246,250,0.08)] pb-8"
        >
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div className="flex items-start gap-4 sm:items-center sm:gap-5">
              <Image
                src="/profile-image/profile.png"
                alt="Himanshu Tanwar portrait"
                width={80}
                height={80}
                priority
                className="h-16 w-16 shrink-0 rounded-full border-2 border-[#38BDF8]/65 object-cover md:h-20 md:w-20"
              />

              <div className="flex flex-col gap-1.5">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <h1 className="font-display text-2xl font-bold tracking-tight text-[#F4F6FA] sm:text-3xl">
                    Himanshu Tanwar
                  </h1>
                  <span className="font-mono text-xs text-[#38BDF8]">
                    @tanwar21-code
                  </span>
                </div>

                <p className="font-sans text-sm text-[#A1A8B8] sm:text-base">
                  AI Engineer · Computer Vision, LLM Systems &amp; Edge Inference
                </p>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-0.5 font-mono text-[11px] text-[#8E95A5]">
                  <span>India (IST)</span>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    data-cursor="COPY"
                    onClick={handleCopyEmail}
                    className="inline-flex items-center gap-1.5 text-[#F4F6FA] transition-colors hover:text-[#38BDF8]"
                  >
                    {copiedEmail ? (
                      <>
                        <Check className="h-3 w-3 text-[#38BDF8]" />
                        <span className="text-[#38BDF8]">COPIED ✓</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3 text-[#8E95A5]" />
                        <span>{EMAIL}</span>
                      </>
                    )}
                  </button>
                  <span aria-hidden="true">·</span>
                  <a
                    href={GITHUB_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-cursor="OPEN"
                    className="inline-flex items-center gap-1 text-[#F4F6FA] transition-colors hover:text-[#38BDF8]"
                  >
                    <span>GitHub</span>
                    <ArrowUpRight className="h-3 w-3" />
                  </a>
                  <span aria-hidden="true">·</span>
                  <a
                    href={LINKEDIN_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-cursor="OPEN"
                    className="inline-flex items-center gap-1 text-[#F4F6FA] transition-colors hover:text-[#38BDF8]"
                  >
                    <span>LinkedIn</span>
                    <ArrowUpRight className="h-3 w-3" />
                  </a>
                </div>
              </div>
            </div>

            <a
              href="/resume.pdf"
              download="Himanshu-Tanwar-Resume.pdf"
              target="_blank"
              rel="noopener noreferrer"
              data-cursor="OPEN"
              className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-full border border-[#38BDF8]/70 bg-[#38BDF8]/14 px-5 py-2.5 font-mono text-xs font-medium tracking-[0.12em] text-[#F4F6FA] uppercase shadow-[0_0_18px_rgba(56,189,248,0.2)] transition-colors hover:border-[#38BDF8] hover:bg-[#38BDF8]/24 hover:text-white sm:w-auto"
            >
              <FileDown className="h-3.5 w-3.5 text-[#38BDF8]" />
              <span>Download Resume PDF ↗</span>
            </a>
          </div>

          <p className="max-w-3xl font-sans text-sm leading-relaxed text-[#CBD5E1] sm:text-base">
            Architecting production machine learning systems from sub-pixel planetary
            computer vision for ISRO / Smart India Hackathon 2026 to semantic LLM
            routing proxies and quantized C++ TensorRT INT8 edge inference engines.
            Focused on measurable latency reduction, reproducible system benchmarks,
            and clean full-stack product execution.
          </p>
        </header>

        {/* B. Live GitHub Profile Snapshot (Compact KPIs + Language Bar) */}
        <section
          aria-label="Live GitHub profile snapshot"
          className="rounded-2xl border border-[rgba(244,246,250,0.10)] bg-[rgba(22,24,31,0.65)] p-5 sm:p-6"
        >
          {loading ? (
            <div className="space-y-5" aria-busy="true">
              <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                {[0, 1, 2, 3].map((idx) => (
                  <div key={idx} className="space-y-2">
                    <div className="h-3 w-24 animate-pulse rounded bg-[#16181F]" />
                    <div className="h-7 w-16 animate-pulse rounded bg-white/10" />
                  </div>
                ))}
              </div>
              <div className="h-1 w-full animate-pulse rounded-full bg-white/10" />
            </div>
          ) : (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-5 md:grid-cols-4">
                <div className="flex flex-col gap-1">
                  <span className="font-mono text-[10px] tracking-[0.16em] text-[#8E95A5] uppercase">
                    Total Contributions (12M)
                  </span>
                  <span className="font-display text-2xl font-semibold tabular-nums text-[#38BDF8] sm:text-3xl">
                    {(stats?.kpis.totalContributions ?? 0).toLocaleString("en-US")}
                  </span>
                </div>

                <div className="flex flex-col gap-1">
                  <span className="font-mono text-[10px] tracking-[0.16em] text-[#8E95A5] uppercase">
                    Total Stars
                  </span>
                  <span className="font-display text-2xl font-semibold tabular-nums text-[#F4F6FA] sm:text-3xl">
                    {(stats?.kpis.totalStars ?? 0).toLocaleString("en-US")}
                  </span>
                </div>

                <div className="flex flex-col gap-1">
                  <span className="font-mono text-[10px] tracking-[0.16em] text-[#8E95A5] uppercase">
                    Public Repositories
                  </span>
                  <span className="font-display text-2xl font-semibold tabular-nums text-[#F4F6FA] sm:text-3xl">
                    {(stats?.kpis.publicRepos ?? 0).toLocaleString("en-US")}
                  </span>
                </div>

                <div className="flex flex-col gap-1">
                  <span className="font-mono text-[10px] tracking-[0.16em] text-[#8E95A5] uppercase">
                    Followers
                  </span>
                  <span className="font-display text-2xl font-semibold tabular-nums text-[#F4F6FA] sm:text-3xl">
                    {(stats?.kpis.followers ?? 0).toLocaleString("en-US")}
                  </span>
                </div>
              </div>

              {stats && stats.languages.length > 0 && (
                <div className="space-y-2.5 border-t border-[rgba(244,246,250,0.08)] pt-4">
                  <div className="flex h-1 w-full overflow-hidden rounded-full bg-white/[0.06]">
                    {stats.languages.map((lang) => (
                      <div
                        key={lang.name}
                        title={`${lang.name}: ${lang.percent}%`}
                        style={{
                          width: `${Math.max(lang.percent, 2)}%`,
                          backgroundColor: lang.color,
                        }}
                      />
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] tabular-nums">
                    {stats.languages.map((lang) => (
                      <span
                        key={lang.name}
                        className="inline-flex items-center gap-1.5 text-[#8E95A5]"
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: lang.color }}
                        />
                        <span className="text-[#F4F6FA]">{lang.name}</span>
                        <span>{lang.percent.toFixed(1)}%</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {/* C. Engineering Projects (Scannable Resume Format — All 5 Builds) */}
        <section aria-label="Engineering projects" className="space-y-5">
          <div className="flex items-center justify-between border-b border-[rgba(244,246,250,0.08)] pb-3">
            <h2 className="font-mono text-xs tracking-[0.22em] text-[#38BDF8] uppercase">
              01 {"//"} Engineering Projects
            </h2>
            <span className="font-mono text-[11px] text-[#8E95A5]">
              {PROJECTS.length} PRODUCTION &amp; LAB BUILDS
            </span>
          </div>

          <ul className="divide-y divide-[rgba(244,246,250,0.08)]">
            {PROJECTS.map((project) => (
              <li key={project.slug} className="py-6 first:pt-2 last:pb-2">
                <div className="flex flex-col gap-3">
                  <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-baseline">
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <h3 className="font-display text-lg font-semibold text-[#F4F6FA] sm:text-xl">
                        {project.title}
                      </h3>
                      <span className="font-sans text-sm text-[#A1A8B8]">
                        {project.subtitle}
                      </span>
                      <span className="font-mono text-[11px] text-[#8E95A5]">
                        ({project.year}
                        {project.status === "IN PROGRESS" ? " · IN PROGRESS" : ""})
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 font-mono text-[11px]">
                      {project.githubUrl && (
                        <a
                          href={project.githubUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          data-cursor="OPEN"
                          className="inline-flex items-center gap-1 text-[#F4F6FA] transition-colors hover:text-[#38BDF8]"
                        >
                          <span>GitHub</span>
                          <ArrowUpRight className="h-3 w-3" />
                        </a>
                      )}
                      {project.liveUrl && (
                        <a
                          href={project.liveUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          data-cursor="OPEN"
                          className="inline-flex items-center gap-1 text-[#38BDF8] transition-colors hover:text-white"
                        >
                          <span>Live Demo</span>
                          <ArrowUpRight className="h-3 w-3" />
                        </a>
                      )}
                      <TransitionLink
                        href={`/work/${project.slug}`}
                        data-cursor="VIEW"
                        className="inline-flex items-center gap-1 text-[#8E95A5] transition-colors hover:text-[#38BDF8]"
                      >
                        <span>Case Study</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </TransitionLink>
                    </div>
                  </div>

                  <span className="font-mono text-[11px] tracking-[0.06em] text-[#8E95A5]">
                    {project.role}
                  </span>

                  <ul className="list-disc space-y-1.5 pl-4 font-sans text-sm leading-relaxed text-[#CBD5E1]">
                    {PROJECT_IMPACT_BULLETS[project.slug].map((bullet) => (
                      <li key={bullet}>{bullet}</li>
                    ))}
                  </ul>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {project.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md border border-[rgba(244,246,250,0.1)] bg-[#16181F]/80 px-2.5 py-0.5 font-mono text-[10px] text-[#8E95A5]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* D. Technical Skills (Structured 3-Row Matrix) */}
        <section aria-label="Technical skills" className="space-y-4">
          <div className="border-b border-[rgba(244,246,250,0.08)] pb-3">
            <h2 className="font-mono text-xs tracking-[0.22em] text-[#38BDF8] uppercase">
              02 {"//"} Technical Skills
            </h2>
          </div>

          <dl className="divide-y divide-[rgba(244,246,250,0.08)] rounded-2xl border border-[rgba(244,246,250,0.10)] bg-[rgba(22,24,31,0.55)] px-5">
            {SKILL_MATRIX.map((row) => (
              <div
                key={row.category}
                className="grid grid-cols-1 gap-2 py-4 sm:grid-cols-12 sm:gap-6"
              >
                <dt className="font-mono text-xs font-medium text-[#F4F6FA] sm:col-span-4">
                  {row.category}
                </dt>
                <dd className="font-sans text-sm text-[#CBD5E1] sm:col-span-8">
                  {row.skills}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        {/* E. Verified Credential & Milestones */}
        <section aria-label="Credentials and milestones" className="space-y-4">
          <div className="border-b border-[rgba(244,246,250,0.08)] pb-3">
            <h2 className="font-mono text-xs tracking-[0.22em] text-[#38BDF8] uppercase">
              03 {"//"} Verified Credential &amp; Milestones
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[rgba(244,246,250,0.10)] bg-[rgba(22,24,31,0.65)] p-5">
              <div className="space-y-1">
                <div className="flex items-center gap-2 font-mono text-[10px] tracking-[0.16em] text-[#38BDF8] uppercase">
                  <Award className="h-3.5 w-3.5" />
                  <span>Verified Specialization · June 2026</span>
                </div>
                <h3 className="font-display text-base font-semibold text-[#F4F6FA]">
                  Machine Learning Specialization
                </h3>
                <p className="font-sans text-xs text-[#8E95A5]">
                  DeepLearning.AI × Stanford Online (Andrew Ng)
                </p>
              </div>

              <a
                href={CREDENTIAL_URL}
                target="_blank"
                rel="noopener noreferrer"
                data-cursor="OPEN"
                className="inline-flex w-fit items-center gap-1.5 font-mono text-xs text-[#38BDF8] transition-colors hover:text-white"
              >
                <span>Verify Credential</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>

            <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[rgba(244,246,250,0.10)] bg-[rgba(22,24,31,0.65)] p-5">
              <div className="space-y-1">
                <span className="font-mono text-[10px] tracking-[0.16em] text-[#38BDF8] uppercase">
                  National Engineering Milestone
                </span>
                <h3 className="font-display text-base font-semibold text-[#F4F6FA]">
                  Smart India Hackathon 2026 (ISRO / Dept. of Space)
                </h3>
                <p className="font-sans text-xs leading-relaxed text-[#CBD5E1]">
                  Architected VYOM multi-modal lunar image registration engine aligning
                  Chandrayaan-2, NASA LRO, and JAXA SELENE orbital imagery.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* F. Bottom Section — GitHub Contribution Activity Strip (Heatmap) */}
        <section
          aria-label="GitHub contribution activity heatmap"
          data-cv-label="GITHUB_CONTRIBUTION_STRIP"
          data-cv-conf="0.99"
          className="rounded-3xl border border-[rgba(244,246,250,0.10)] bg-[rgba(22,24,31,0.68)] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] sm:p-7"
        >
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-col gap-1">
              <span className="font-mono text-xs tracking-[0.2em] text-[#38BDF8] uppercase">
                04 {"//"} GitHub Contribution Activity
              </span>
              <p className="font-sans text-sm text-[#8E95A5]">
                {loading
                  ? "Loading live contribution matrix..."
                  : `${stats?.kpis.totalContributions ?? 0} contributions across the last 52 weeks`}
              </p>
            </div>

            <div className="min-h-[28px] rounded-full border border-[rgba(244,246,250,0.1)] bg-[#0B0C10]/80 px-3.5 py-1 font-mono text-[11px] tabular-nums text-[#F4F6FA]">
              {hoveredCell ? (
                <span>
                  <span className="text-[#38BDF8]">{hoveredCell.count}</span>{" "}
                  {hoveredCell.count === 1 ? "contribution" : "contributions"} on{" "}
                  {formatDateLabel(hoveredCell.date)}
                </span>
              ) : (
                <span className="text-[#8E95A5]">
                  Hover any cell for daily count
                </span>
              )}
            </div>
          </div>

          {loading ? (
            <div className="h-28 w-full animate-pulse rounded-xl bg-[#16181F]" />
          ) : (
            <>
              <div ref={heatmapScrollRef} className="overflow-x-auto pb-2">
                <div
                  className="inline-flex gap-1.5"
                  role="grid"
                  aria-label="GitHub contribution heatmap"
                >
                  {(stats?.weeks ?? []).map((week, wIdx) => (
                    <div
                      key={week[0]?.date ?? wIdx}
                      className="flex flex-col gap-1.5"
                    >
                      {week.map((day) => (
                        <button
                          key={day.date}
                          type="button"
                          aria-label={`${day.count} contributions on ${day.date}`}
                          onClick={() => setHoveredCell(day)}
                          onMouseEnter={() => setHoveredCell(day)}
                          onFocus={() => setHoveredCell(day)}
                          onMouseLeave={() => setHoveredCell(null)}
                          onBlur={() => setHoveredCell(null)}
                          className="h-3 w-3 rounded-[3px] border border-white/[0.04] transition-transform duration-150 hover:scale-125 hover:border-[#F4F6FA]/70 focus:scale-125 focus:outline-none"
                          style={{
                            backgroundColor: HEATMAP_CELL_COLORS[day.level],
                          }}
                        />
                      ))}
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[rgba(244,246,250,0.06)] pt-4 font-mono text-[10px] tracking-[0.14em] text-[#8E95A5] uppercase">
                <span>
                  SOURCE:{" "}
                  {stats?.source === "graphql"
                    ? "GITHUB GRAPHQL LIVE"
                    : stats?.source === "rest"
                      ? "PUBLIC REST TELEMETRY"
                      : "CACHED SNAPSHOT"}
                </span>
                <div className="flex items-center gap-1.5">
                  <span>Less</span>
                  {([0, 1, 2, 3, 4] as const).map((lvl) => (
                    <span
                      key={lvl}
                      className="h-2.5 w-2.5 rounded-[2px] border border-white/[0.05]"
                      style={{ backgroundColor: HEATMAP_CELL_COLORS[lvl] }}
                    />
                  ))}
                  <span>More</span>
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
