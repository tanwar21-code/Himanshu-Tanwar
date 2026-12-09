"use client";

import { ArrowUpRight, Award, Check, Copy, FileDown } from "lucide-react";
import Image from "next/image";
import { type ReactNode, useEffect, useRef, useState } from "react";
import type { ContributionDay, GitHubStatsPayload } from "@/app/api/github/route";
import { TransitionLink } from "@/components/LiquidTransition";
import { useSystem } from "@/context/SystemContext";
import { PROJECTS, type Project } from "@/data/projects";

const EMAIL = "hitanwar@hotmail.com";
const GITHUB_URL = "https://github.com/tanwar21-code";
const LINKEDIN_URL = "https://www.linkedin.com/in/himanshu-tanwar-ai";
const CREDENTIAL_URL =
  "https://www.deeplearning.ai/certificates/670a656f-ff77-4d80-8c19-d05639e821dd?usp=sharing";

const HEATMAP_CSS_VARS: Record<ContributionDay["level"], string> = {
  0: "var(--heatmap-0)",
  1: "var(--heatmap-1)",
  2: "var(--heatmap-2)",
  3: "var(--heatmap-3)",
  4: "var(--heatmap-4)",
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
  const { themeConfig } = useSystem();
  const [stats, setStats] = useState<GitHubStatsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [hoveredCell, setHoveredCell] = useState<ContributionDay | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const heatmapScrollRef = useRef<HTMLDivElement>(null);

  const resolveLangColor = (name: string | null, rawColor: string): string => {
    if (!name) return themeConfig.textMuted;
    if (name === "Python" || rawColor === "#38BDF8") {
      return themeConfig.pythonLangColor;
    }
    return rawColor;
  };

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
    <div className="min-h-screen w-full bg-[var(--bg-obsidian)] text-[var(--text-ice)]">
      <div className="mx-auto max-w-4xl space-y-12 px-6 pt-28 pb-24">
        {/* A. Executive Header & GitHub Profile Identity */}
        <header
          data-cv-label="RECRUITER_HEADER"
          data-cv-conf="0.99"
          className="flex flex-col gap-6 border-b border-[var(--border-chrome)] pb-8"
        >
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div className="flex items-start gap-4 sm:items-center sm:gap-5">
              <Image
                src="/profile-image/profile.png"
                alt="Himanshu Tanwar portrait"
                width={80}
                height={80}
                priority
                className="h-16 w-16 shrink-0 rounded-full border-2 border-[var(--accent)]/65 object-cover md:h-20 md:w-20"
              />

              <div className="flex flex-col gap-1.5">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-ice)] sm:text-3xl">
                    Himanshu Tanwar
                  </h1>
                  <span className="font-mono text-xs text-[var(--accent)]">
                    @tanwar21-code
                  </span>
                </div>

                <p className="font-sans text-sm text-[var(--text-secondary)] sm:text-base">
                  AI Engineer · Computer Vision, LLM Systems &amp; Edge Inference
                </p>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-0.5 font-mono text-[11px] text-[var(--text-slate)]">
                  <span>India (IST)</span>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    data-cursor="COPY"
                    onClick={handleCopyEmail}
                    className="inline-flex items-center gap-1.5 text-[var(--text-ice)] transition-colors hover:text-[var(--accent)]"
                  >
                    {copiedEmail ? (
                      <>
                        <Check className="h-3 w-3 text-[var(--accent)]" />
                        <span className="text-[var(--accent)]">COPIED ✓</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3 text-[var(--text-slate)]" />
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
                    className="inline-flex items-center gap-1 text-[var(--text-ice)] transition-colors hover:text-[var(--accent)]"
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
                    className="inline-flex items-center gap-1 text-[var(--text-ice)] transition-colors hover:text-[var(--accent)]"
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
              className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-full border border-[var(--accent)]/70 bg-[var(--accent)]/14 px-5 py-2.5 font-mono text-xs font-medium tracking-[0.12em] text-[var(--text-ice)] uppercase shadow-[0_0_18px_rgba(var(--accent-rgb),0.2)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent)]/24 hover:text-[var(--text-hover)] sm:w-auto"
            >
              <FileDown className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>Download Resume PDF ↗</span>
            </a>
          </div>

          <p className="max-w-3xl font-sans text-sm leading-relaxed text-[var(--text-body)] sm:text-base">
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
          className="rounded-2xl border border-[var(--border-chrome)] bg-[var(--surface-glass)] p-5 sm:p-6"
        >
          {loading ? (
            <div className="space-y-5" aria-busy="true">
              <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                {[0, 1, 2, 3].map((idx) => (
                  <div key={idx} className="space-y-2">
                    <div className="h-3 w-24 animate-pulse rounded bg-[var(--surface-charcoal)]" />
                    <div className="h-7 w-16 animate-pulse rounded bg-[var(--surface-skeleton)]" />
                  </div>
                ))}
              </div>
              <div className="h-1 w-full animate-pulse rounded-full bg-[var(--surface-skeleton)]" />
            </div>
          ) : (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-5 md:grid-cols-4">
                <div className="flex flex-col gap-1">
                  <span className="font-mono text-[10px] tracking-[0.16em] text-[var(--text-slate)] uppercase">
                    Total Contributions (12M)
                  </span>
                  <span className="font-display text-2xl font-semibold tabular-nums text-[var(--accent)] sm:text-3xl">
                    {(stats?.kpis.totalContributions ?? 0).toLocaleString("en-US")}
                  </span>
                </div>

                <div className="flex flex-col gap-1">
                  <span className="font-mono text-[10px] tracking-[0.16em] text-[var(--text-slate)] uppercase">
                    Total Stars
                  </span>
                  <span className="font-display text-2xl font-semibold tabular-nums text-[var(--text-ice)] sm:text-3xl">
                    {(stats?.kpis.totalStars ?? 0).toLocaleString("en-US")}
                  </span>
                </div>

                <div className="flex flex-col gap-1">
                  <span className="font-mono text-[10px] tracking-[0.16em] text-[var(--text-slate)] uppercase">
                    Public Repositories
                  </span>
                  <span className="font-display text-2xl font-semibold tabular-nums text-[var(--text-ice)] sm:text-3xl">
                    {(stats?.kpis.publicRepos ?? 0).toLocaleString("en-US")}
                  </span>
                </div>

                <div className="flex flex-col gap-1">
                  <span className="font-mono text-[10px] tracking-[0.16em] text-[var(--text-slate)] uppercase">
                    Followers
                  </span>
                  <span className="font-display text-2xl font-semibold tabular-nums text-[var(--text-ice)] sm:text-3xl">
                    {(stats?.kpis.followers ?? 0).toLocaleString("en-US")}
                  </span>
                </div>
              </div>

              {stats && stats.languages.length > 0 && (
                <div className="space-y-2.5 border-t border-[var(--border-chrome)] pt-4">
                  <div className="flex h-1 w-full overflow-hidden rounded-full bg-[var(--surface-track)]">
                    {stats.languages.map((lang) => (
                      <div
                        key={lang.name}
                        title={`${lang.name}: ${lang.percent}%`}
                        style={{
                          width: `${Math.max(lang.percent, 2)}%`,
                          backgroundColor: resolveLangColor(lang.name, lang.color),
                        }}
                      />
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] tabular-nums">
                    {stats.languages.map((lang) => (
                      <span
                        key={lang.name}
                        className="inline-flex items-center gap-1.5 text-[var(--text-slate)]"
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: resolveLangColor(lang.name, lang.color) }}
                        />
                        <span className="text-[var(--text-ice)]">{lang.name}</span>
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
          <div className="flex items-center justify-between border-b border-[var(--border-chrome)] pb-3">
            <h2 className="font-mono text-xs tracking-[0.22em] text-[var(--accent)] uppercase">
              01 {"//"} Engineering Projects
            </h2>
            <span className="font-mono text-[11px] text-[var(--text-slate)]">
              {PROJECTS.length} PRODUCTION &amp; LAB BUILDS
            </span>
          </div>

          <ul className="divide-y divide-[var(--border-chrome)]">
            {PROJECTS.map((project) => (
              <li key={project.slug} className="py-6 first:pt-2 last:pb-2">
                <div className="flex flex-col gap-3">
                  <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-baseline">
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <h3 className="font-display text-lg font-semibold text-[var(--text-ice)] sm:text-xl">
                        {project.title}
                      </h3>
                      <span className="font-sans text-sm text-[var(--text-secondary)]">
                        {project.subtitle}
                      </span>
                      <span className="font-mono text-[11px] text-[var(--text-slate)]">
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
                          className="inline-flex items-center gap-1 text-[var(--text-ice)] transition-colors hover:text-[var(--accent)]"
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
                          className="inline-flex items-center gap-1 text-[var(--accent)] transition-colors hover:text-[var(--text-hover)]"
                        >
                          <span>Live Demo</span>
                          <ArrowUpRight className="h-3 w-3" />
                        </a>
                      )}
                      <TransitionLink
                        href={`/work/${project.slug}`}
                        data-cursor="VIEW"
                        className="inline-flex items-center gap-1 text-[var(--text-slate)] transition-colors hover:text-[var(--accent)]"
                      >
                        <span>Case Study</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </TransitionLink>
                    </div>
                  </div>

                  <span className="font-mono text-[11px] tracking-[0.06em] text-[var(--text-slate)]">
                    {project.role}
                  </span>

                  <ul className="list-disc space-y-1.5 pl-4 font-sans text-sm leading-relaxed text-[var(--text-body)]">
                    {PROJECT_IMPACT_BULLETS[project.slug].map((bullet) => (
                      <li key={bullet}>{bullet}</li>
                    ))}
                  </ul>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {project.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md border border-[var(--border-chrome)] bg-[var(--surface-charcoal)]/80 px-2.5 py-0.5 font-mono text-[10px] text-[var(--text-slate)]"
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
          <div className="border-b border-[var(--border-chrome)] pb-3">
            <h2 className="font-mono text-xs tracking-[0.22em] text-[var(--accent)] uppercase">
              02 {"//"} Technical Skills
            </h2>
          </div>

          <dl className="divide-y divide-[var(--border-chrome)] rounded-2xl border border-[var(--border-chrome)] bg-[var(--surface-glass)] px-5">
            {SKILL_MATRIX.map((row) => (
              <div
                key={row.category}
                className="grid grid-cols-1 gap-2 py-4 sm:grid-cols-12 sm:gap-6"
              >
                <dt className="font-mono text-xs font-medium text-[var(--text-ice)] sm:col-span-4">
                  {row.category}
                </dt>
                <dd className="font-sans text-sm text-[var(--text-body)] sm:col-span-8">
                  {row.skills}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        {/* E. Verified Credential & Milestones */}
        <section aria-label="Credentials and milestones" className="space-y-4">
          <div className="border-b border-[var(--border-chrome)] pb-3">
            <h2 className="font-mono text-xs tracking-[0.22em] text-[var(--accent)] uppercase">
              03 {"//"} Verified Credential &amp; Milestones
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[var(--border-chrome)] bg-[var(--surface-glass)] p-5">
              <div className="space-y-1">
                <div className="flex items-center gap-2 font-mono text-[10px] tracking-[0.16em] text-[var(--accent)] uppercase">
                  <Award className="h-3.5 w-3.5" />
                  <span>Verified Specialization · June 2026</span>
                </div>
                <h3 className="font-display text-base font-semibold text-[var(--text-ice)]">
                  Machine Learning Specialization
                </h3>
                <p className="font-sans text-xs text-[var(--text-slate)]">
                  DeepLearning.AI × Stanford Online (Andrew Ng)
                </p>
              </div>

              <a
                href={CREDENTIAL_URL}
                target="_blank"
                rel="noopener noreferrer"
                data-cursor="OPEN"
                className="inline-flex w-fit items-center gap-1.5 font-mono text-xs text-[var(--accent)] transition-colors hover:text-[var(--text-hover)]"
              >
                <span>Verify Credential</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>

            <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[var(--border-chrome)] bg-[var(--surface-glass)] p-5">
              <div className="space-y-1">
                <span className="font-mono text-[10px] tracking-[0.16em] text-[var(--accent)] uppercase">
                  National Engineering Milestone
                </span>
                <h3 className="font-display text-base font-semibold text-[var(--text-ice)]">
                  Smart India Hackathon 2026 (ISRO / Dept. of Space)
                </h3>
                <p className="font-sans text-xs leading-relaxed text-[var(--text-body)]">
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
          className="rounded-3xl border border-[var(--border-chrome)] bg-[var(--surface-glass)] p-6 shadow-[inset_0_1px_0_var(--inset-specular)] sm:p-7"
        >
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-col gap-1">
              <span className="font-mono text-xs tracking-[0.2em] text-[var(--accent)] uppercase">
                04 {"//"} GitHub Contribution Activity
              </span>
              <p className="font-sans text-sm text-[var(--text-slate)]">
                {loading
                  ? "Loading live contribution matrix..."
                  : `${stats?.kpis.totalContributions ?? 0} contributions across the last 52 weeks`}
              </p>
            </div>

            <div className="min-h-[28px] rounded-full border border-[var(--border-chrome)] bg-[var(--bg-obsidian)]/80 px-3.5 py-1 font-mono text-[11px] tabular-nums text-[var(--text-ice)]">
              {hoveredCell ? (
                <span>
                  <span className="text-[var(--accent)]">{hoveredCell.count}</span>{" "}
                  {hoveredCell.count === 1 ? "contribution" : "contributions"} on{" "}
                  {formatDateLabel(hoveredCell.date)}
                </span>
              ) : (
                <span className="text-[var(--text-slate)]">
                  Hover any cell for daily count
                </span>
              )}
            </div>
          </div>

          {loading ? (
            <div className="h-28 w-full animate-pulse rounded-xl bg-[var(--surface-charcoal)]" />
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
                          className="h-3 w-3 rounded-[3px] border border-[var(--heatmap-border)] transition-transform duration-150 hover:scale-125 hover:border-[var(--text-ice)]/70 focus:scale-125 focus:outline-none"
                          style={{
                            backgroundColor: HEATMAP_CSS_VARS[day.level],
                          }}
                        />
                      ))}
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-4 font-mono text-[10px] tracking-[0.14em] text-[var(--text-slate)] uppercase">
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
                      className="h-2.5 w-2.5 rounded-[2px] border border-[var(--heatmap-border)]"
                      style={{ backgroundColor: HEATMAP_CSS_VARS[lvl] }}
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
