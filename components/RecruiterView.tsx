"use client";

import { ArrowUpRight, Check, Copy, FileDown } from "lucide-react";
import Image from "next/image";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { BenchLed, MachinedPanel } from "@/components/bench/BenchPrimitives";
import {
  GitHubContributionWafer,
  GitHubKpiGrid,
  GitHubLanguageBar,
  useGitHubStats,
} from "@/components/github/GitHubTelemetryWidgets";
import { TransitionLink } from "@/components/LiquidTransition";
import { PROJECTS, type Project } from "@/data/projects";

const EMAIL = "hitanwar@hotmail.com";
const GITHUB_URL = "https://github.com/tanwar21-code";
const LINKEDIN_URL = "https://www.linkedin.com/in/himanshu-tanwar-ai";
const CREDENTIAL_URL =
  "https://www.deeplearning.ai/certificates/670a656f-ff77-4d80-8c19-d05639e821dd?usp=sharing";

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
    category: "01 // AI & Machine Learning",
    skills:
      "Python, PyTorch, TensorFlow, Scikit-Learn, NumPy, Pandas, OpenCV, Phase Congruency",
  },
  {
    category: "02 // Computer Vision & Inference",
    skills:
      "C++, TensorRT, ONNX, INT8 Entropy Calibration, CUDA, Real-Time 60+ FPS Pipelines",
  },
  {
    category: "03 // LLM Systems & APIs",
    skills:
      "Semantic Caching, Complexity Routing, FAISS, Vector Embeddings, Tool Agents, FastAPI",
  },
  {
    category: "04 // Data & Pipelines",
    skills:
      "PostgreSQL, Supabase, Firebase, ETL Validation, Feature Indexing, Telemetry",
  },
  {
    category: "05 // Software Engineering",
    skills:
      "TypeScript, Next.js, React Three Fiber, Node.js, Docker, GitHub Actions",
  },
  {
    category: "06 // Product & Interface",
    skills:
      "Tailwind CSS, WebGL 3D Instrumentation, Interactive Benchmarks, Accessible UI",
  },
] as const;

/**
 * Fast, flat, zero-WebGL Executive Datasheet (`?mode=recruiter` and mobile default)
 * styled in The Silicon Bench daylight ceramic/aluminum palette.
 */
export function RecruiterView(): ReactNode {
  const { stats, loading } = useGitHubStats();
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [pdfNotice, setPdfNotice] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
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

  const handleDownloadPdf = async () => {
    try {
      const res = await fetch("/resume.pdf", { method: "HEAD" });
      if (res.ok) {
        const link = document.createElement("a");
        link.href = "/resume.pdf";
        link.download = "Himanshu-Tanwar-Resume.pdf";
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setPdfNotice(null);
        return;
      }
    } catch {
      // Fallback if PDF not present
    }
    setPdfNotice(`Resume PDF not uploaded to /resume.pdf yet — contact ${EMAIL}.`);
  };

  return (
    <div className="min-h-screen w-full bg-[var(--bench-alabaster)] text-[var(--bench-ink)]">
      <div className="mx-auto max-w-4xl space-y-10 px-6 pt-28 pb-24">
        {/* A. Executive Datasheet Header */}
        <MachinedPanel
          surface="aluminum"
          label="DATASHEET // EXECUTIVE SPEC"
          serial="ZERO-WEBGL"
          ledTone="sage"
          className="flex flex-col gap-5"
        >
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
            <div className="flex items-start gap-4 sm:items-center sm:gap-5">
              <Image
                src="/profile-image/profile.png"
                alt="Himanshu Tanwar portrait"
                width={80}
                height={80}
                priority
                className="h-16 w-16 shrink-0 rounded-xl border border-[var(--border-chrome-strong)] object-cover md:h-20 md:w-20"
              />

              <div className="flex flex-col gap-1">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--bench-ink)] sm:text-3xl">
                    Himanshu Tanwar
                  </h1>
                  <span className="font-mono text-xs font-semibold text-[var(--bench-orange)]">
                    @tanwar21-code
                  </span>
                </div>

                <p className="font-sans text-sm text-[var(--text-body)] sm:text-base">
                  AI Engineer · Computer Vision, LLM Systems &amp; Edge Inference
                </p>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 font-mono text-[11px] text-[var(--bench-ink-muted)]">
                  <span className="inline-flex items-center gap-1.5 rounded border border-[var(--border-chrome-strong)] bg-[var(--bench-carbon)] px-2 py-0.5 text-[10px] font-semibold tracking-[0.12em] text-[#9EDBC4] uppercase">
                    <BenchLed tone="sage" />
                    <span>AVAILABLE FOR COLLABORATION // HT-001</span>
                  </span>
                  <span>India (IST)</span>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    className="inline-flex items-center gap-1.5 font-medium text-[var(--bench-ink)] transition-colors hover:text-[var(--bench-orange)]"
                  >
                    {copiedEmail ? (
                      <>
                        <Check className="h-3 w-3 text-[#15803D]" />
                        <span className="text-[#15803D]">COPIED ✓</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3 text-[var(--bench-ink-muted)]" />
                        <span>{EMAIL}</span>
                      </>
                    )}
                  </button>
                  <span aria-hidden="true">·</span>
                  <a
                    href={GITHUB_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-[var(--bench-ink)] transition-colors hover:text-[var(--bench-orange)]"
                  >
                    <span>GitHub</span>
                    <ArrowUpRight className="h-3 w-3" />
                  </a>
                  <span aria-hidden="true">·</span>
                  <a
                    href={LINKEDIN_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-[var(--bench-ink)] transition-colors hover:text-[var(--bench-orange)]"
                  >
                    <span>LinkedIn</span>
                    <ArrowUpRight className="h-3 w-3" />
                  </a>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-lg border border-[var(--bench-orange)] bg-[var(--bench-orange)] px-4 py-2.5 font-mono text-xs font-semibold tracking-[0.12em] text-[var(--bench-ceramic)] uppercase transition-colors hover:bg-[var(--hero-light-hover)] sm:w-auto"
            >
              <FileDown className="h-3.5 w-3.5" />
              <span>Download Resume PDF</span>
            </button>
          </div>

          {pdfNotice && (
            <p className="font-mono text-[11px] text-[var(--bench-ink-muted)]">
              {pdfNotice}
            </p>
          )}

          <p className="max-w-3xl border-t border-[var(--border-chrome)] pt-4 font-sans text-sm leading-relaxed text-[var(--text-body)] sm:text-base">
            Architecting production machine learning systems from sub-pixel
            planetary computer vision for ISRO / Smart India Hackathon 2026 to
            semantic LLM routing proxies and quantized C++ TensorRT INT8 edge
            inference engines. Focused on measurable latency reduction,
            reproducible system benchmarks, and clean full-stack product
            execution.
          </p>
        </MachinedPanel>

        {/* B. Live GitHub KPIs + Language Bar */}
        <section aria-label="Live GitHub snapshot" className="space-y-4">
          <GitHubKpiGrid stats={stats} loading={loading} />
          <div className="bench-surface-ceramic rounded-xl p-4 sm:p-5">
            <GitHubLanguageBar
              stats={stats}
              loading={loading}
              variant="compact"
            />
          </div>
        </section>

        {/* C. Engineering Projects (All 5 Builds) */}
        <section aria-label="Engineering projects" className="space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-chrome-strong)] pb-2.5">
            <h2 className="font-mono text-xs font-semibold tracking-[0.2em] text-[var(--bench-orange)] uppercase">
              01 {"//"} Engineering Projects
            </h2>
            <span className="font-mono text-[11px] text-[var(--bench-ink-muted)]">
              {PROJECTS.length} PRODUCTION &amp; LAB BUILDS
            </span>
          </div>

          <ul className="divide-y divide-[var(--border-chrome)] rounded-xl border border-[var(--border-chrome-strong)] bg-[var(--bench-ceramic)] px-5 sm:px-6">
            {PROJECTS.map((project) => (
              <li key={project.slug} className="py-5">
                <div className="flex flex-col gap-2.5">
                  <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-baseline">
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <h3 className="font-display text-lg font-bold text-[var(--bench-ink)] sm:text-xl">
                        {project.title}
                      </h3>
                      <span className="font-sans text-sm text-[var(--text-body)]">
                        {project.subtitle}
                      </span>
                      <span className="font-mono text-[11px] text-[var(--bench-ink-muted)]">
                        ({project.year}
                        {project.status === "IN PROGRESS"
                          ? " · IN PROGRESS"
                          : ""}
                        )
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 font-mono text-[11px]">
                      {project.githubUrl && (
                        <a
                          href={project.githubUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-[var(--bench-ink)] hover:text-[var(--bench-orange)]"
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
                          className="inline-flex items-center gap-1 font-semibold text-[var(--bench-orange)] hover:underline"
                        >
                          <span>Live Demo</span>
                          <ArrowUpRight className="h-3 w-3" />
                        </a>
                      )}
                      <TransitionLink
                        href={`/work/${project.slug}`}
                        className="inline-flex items-center gap-1 text-[var(--bench-ink-muted)] hover:text-[var(--bench-orange)]"
                      >
                        <span>Case Study</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </TransitionLink>
                    </div>
                  </div>

                  <span className="font-mono text-[11px] tracking-[0.06em] text-[var(--bench-ink-muted)]">
                    {project.role}
                  </span>

                  <ul className="list-disc space-y-1 pl-4 font-sans text-sm leading-relaxed text-[var(--text-body)]">
                    {PROJECT_IMPACT_BULLETS[project.slug].map((bullet) => (
                      <li key={bullet}>{bullet}</li>
                    ))}
                  </ul>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {project.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded border border-[var(--border-chrome)] bg-[var(--bench-aluminum)]/55 px-2 py-0.5 font-mono text-[10px] text-[var(--bench-ink)]"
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

        {/* D. Technical Skills (3-Row Matrix) */}
        <section aria-label="Technical skills" className="space-y-4">
          <div className="border-b border-[var(--border-chrome-strong)] pb-2.5">
            <h2 className="font-mono text-xs font-semibold tracking-[0.2em] text-[var(--bench-orange)] uppercase">
              02 {"//"} Technical Skills
            </h2>
          </div>

          <dl className="divide-y divide-[var(--border-chrome)] rounded-xl border border-[var(--border-chrome-strong)] bg-[var(--bench-ceramic)] px-5">
            {SKILL_MATRIX.map((row) => (
              <div
                key={row.category}
                className="grid grid-cols-1 gap-2 py-4 sm:grid-cols-12 sm:gap-6"
              >
                <dt className="font-mono text-xs font-semibold text-[var(--bench-ink)] sm:col-span-4">
                  {row.category}
                </dt>
                <dd className="font-sans text-sm text-[var(--text-body)] sm:col-span-8">
                  {row.skills}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        {/* E. Verified Credential & Milestone */}
        <section aria-label="Credentials and milestones" className="space-y-4">
          <div className="border-b border-[var(--border-chrome-strong)] pb-2.5">
            <h2 className="font-mono text-xs font-semibold tracking-[0.2em] text-[var(--bench-orange)] uppercase">
              03 {"//"} Verified Credential &amp; Milestone
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="bench-surface-ceramic flex flex-col justify-between gap-4 rounded-xl p-5">
              <div className="overflow-hidden rounded-lg border border-[var(--border-chrome)] bg-white">
                <Image
                  src="/images/certificate.png"
                  alt="DeepLearning.AI and Stanford Online Machine Learning Specialization Certificate issued to Himanshu Tanwar"
                  width={1600}
                  height={1200}
                  className="h-auto w-full object-contain"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-sm font-bold text-[var(--bench-ink)]">
                    Machine Learning Specialization
                  </h3>
                  <p className="font-sans text-xs text-[var(--bench-ink-muted)]">
                    DeepLearning.AI × Stanford Online (Andrew Ng)
                  </p>
                </div>

                <a
                  href={CREDENTIAL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-fit items-center gap-1.5 font-mono text-xs font-semibold text-[var(--bench-orange)] hover:underline"
                >
                  <span>Verify Credential</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>

            <div className="bench-surface-ceramic flex flex-col justify-between gap-3 rounded-xl p-5">
              <div className="space-y-1">
                <div className="flex items-center gap-2 font-mono text-[10px] font-semibold tracking-[0.16em] text-[var(--bench-orange)] uppercase">
                  <BenchLed tone="sage" />
                  <span>National Engineering Milestone</span>
                </div>
                <h3 className="font-display text-base font-bold text-[var(--bench-ink)]">
                  Smart India Hackathon 2026 (ISRO / Dept. of Space)
                </h3>
                <p className="font-sans text-xs leading-relaxed text-[var(--text-body)]">
                  Architected VYOM multi-modal lunar image registration engine
                  aligning Chandrayaan-2, NASA LRO, and JAXA SELENE orbital
                  imagery.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* F. 52-Week Contribution Strip */}
        <GitHubContributionWafer
          stats={stats}
          loading={loading}
          label="04 // 52-WEEK GITHUB ACTIVITY"
        />
      </div>
    </div>
  );
}
