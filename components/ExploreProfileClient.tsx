"use client";

import {
  ArrowLeft,
  ArrowUpRight,
  Code2,
  GitCommitHorizontal,
  MapPin,
  Sparkles,
} from "lucide-react";
import Image from "next/image";
import { type ReactNode, useState } from "react";
import { BenchLed, MachinedPanel } from "@/components/bench/BenchPrimitives";
import {
  GitHubContributionWafer,
  GitHubKpiGrid,
  GitHubLanguageBar,
  GitHubRecentRepos,
  useGitHubStats,
} from "@/components/github/GitHubTelemetryWidgets";
import { TransitionLink } from "@/components/LiquidTransition";
import { ProjectCatalogList } from "@/components/SelectedWork";
import { PROJECTS } from "@/data/projects";

type ExploreTab = "github" | "projects";

/**
 * `/explore` Instrument Probe Report:
 * Live GitHub KPIs, segmented language distribution, 52-week wafer contribution strip,
 * recent repository telemetry, and complete 5-system catalog.
 */
export function ExploreProfileClient(): ReactNode {
  const [activeTab, setActiveTab] = useState<ExploreTab>("github");
  const { stats, loading } = useGitHubStats();

  const profileBio =
    stats?.bio?.trim() ||
    "AI Engineer specializing in Computer Vision, Agentic Systems, and Edge TensorRT Inference.";

  return (
    <main className="min-h-screen w-full bg-[var(--bench-alabaster)] px-6 pt-28 pb-24 text-[var(--bench-ink)] sm:px-[4vw] sm:pt-32 sm:pb-32">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-10">
        {/* Top Navigation Bar */}
        <div className="flex items-center justify-between border-b border-[var(--border-chrome)] pb-5">
          <TransitionLink
            href="/"
            className="inline-flex items-center gap-2 font-mono text-xs tracking-[0.18em] text-[var(--bench-ink-muted)] uppercase transition-colors hover:text-[var(--bench-orange)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Bench</span>
          </TransitionLink>

          <span className="font-mono text-xs tracking-[0.2em] text-[var(--bench-ink-muted)] uppercase">
            PROBE REPORT {"//"} TELEMETRY &amp; CATALOG
          </span>
        </div>

        {/* Instrument Probe Identity Plate */}
        <MachinedPanel
          surface="aluminum"
          label="PROBE TARGET // @TANWAR21-CODE"
          serial={loading ? "SCANNING" : "TELEMETRY LOCKED"}
          ledTone={loading ? "amber" : "sage"}
        >
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <div className="relative h-20 w-20 shrink-0 md:h-24 md:w-24">
                <Image
                  src="/profile-image/profile.png"
                  alt="Himanshu Tanwar portrait"
                  width={96}
                  height={96}
                  priority
                  className="h-20 w-20 rounded-xl border border-[var(--border-chrome-strong)] object-cover md:h-24 md:w-24"
                />
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="font-display text-3xl font-bold tracking-tight text-[var(--bench-ink)] sm:text-4xl">
                    {stats?.name || "Himanshu Tanwar"}
                  </h1>
                  <span className="rounded border border-[var(--bench-orange)]/45 bg-[var(--bench-ceramic)] px-2.5 py-0.5 font-mono text-xs font-semibold text-[var(--bench-orange)]">
                    @tanwar21-code
                  </span>
                </div>

                <p className="max-w-2xl font-sans text-sm leading-relaxed text-[var(--text-body)] sm:text-base">
                  {profileBio}
                </p>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 pt-1 font-mono text-[11px] tracking-[0.12em] text-[var(--bench-ink-muted)] uppercase">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-[var(--bench-orange)]" />
                    {stats?.location || "New Delhi, India"}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-[var(--bench-orange)]" />
                    AI Engineering &amp; ML Systems
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Code2 className="h-3.5 w-3.5 text-[var(--bench-orange)]" />
                    {PROJECTS.length} Shipped &amp; Lab Projects
                  </span>
                </div>
              </div>
            </div>

            <a
              href="https://github.com/tanwar21-code"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-fit shrink-0 items-center gap-2 rounded-lg border border-[var(--bench-orange)] bg-[var(--bench-orange)] px-5 py-2.5 font-mono text-xs font-semibold tracking-[0.14em] text-[var(--bench-ceramic)] uppercase transition-colors hover:bg-[var(--hero-light-hover)]"
            >
              <span>GitHub Profile</span>
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>
        </MachinedPanel>

        {/* Instrument Tab Switcher */}
        <div
          role="tablist"
          aria-label="Probe report view switcher"
          className="flex items-center gap-2 border-b border-[var(--border-chrome)] pb-2"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "github"}
            onClick={() => setActiveTab("github")}
            className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 font-mono text-xs font-semibold tracking-[0.14em] uppercase transition-colors ${
              activeTab === "github"
                ? "border-[var(--bench-orange)] bg-[var(--bench-orange)] text-[var(--bench-ceramic)]"
                : "border-[var(--border-chrome-strong)] bg-[var(--bench-ceramic)] text-[var(--bench-ink-muted)] hover:text-[var(--bench-ink)]"
            }`}
          >
            <GitCommitHorizontal className="h-4 w-4" />
            <span>Probe Telemetry</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "projects"}
            onClick={() => setActiveTab("projects")}
            className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 font-mono text-xs font-semibold tracking-[0.14em] uppercase transition-colors ${
              activeTab === "projects"
                ? "border-[var(--bench-orange)] bg-[var(--bench-orange)] text-[var(--bench-ceramic)]"
                : "border-[var(--border-chrome-strong)] bg-[var(--bench-ceramic)] text-[var(--bench-ink-muted)] hover:text-[var(--bench-ink)]"
            }`}
          >
            <span>All Projects ({PROJECTS.length})</span>
          </button>
        </div>

        {/* Tab 1: Instrument Probe Report */}
        {activeTab === "github" && (
          <section
            role="tabpanel"
            aria-label="Probe Telemetry"
            className="flex flex-col gap-6"
          >
            <GitHubKpiGrid stats={stats} loading={loading} />
            <GitHubContributionWafer
              stats={stats}
              loading={loading}
              label="01 // WAFER CONTRIBUTION STRIP (52W)"
            />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <MachinedPanel
                surface="ceramic"
                label="02 // LANGUAGE DISTRIBUTION"
                serial="BYTE RATIO"
                className="lg:col-span-5"
              >
                <GitHubLanguageBar stats={stats} loading={loading} variant="list" />
              </MachinedPanel>

              <MachinedPanel
                surface="ceramic"
                label="03 // RECENT REPOSITORIES"
                serial="PUBLIC FEED"
                className="lg:col-span-7"
              >
                <GitHubRecentRepos stats={stats} loading={loading} />
              </MachinedPanel>
            </div>
          </section>
        )}

        {/* Tab 2: Full Project Catalog */}
        {activeTab === "projects" && (
          <section
            role="tabpanel"
            aria-label="All Projects"
            className="flex flex-col gap-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BenchLed tone="orange" />
                <span className="font-mono text-xs font-semibold tracking-[0.18em] text-[var(--bench-ink)] uppercase">
                  ALL PROJECTS {"//"} 01 — 0{PROJECTS.length}
                </span>
              </div>
              <span className="font-mono text-[11px] tracking-[0.14em] text-[var(--bench-ink-muted)] uppercase">
                Select any row for full blueprint &amp; simulator
              </span>
            </div>

            <ProjectCatalogList projects={PROJECTS} />
          </section>
        )}
      </div>
    </main>
  );
}
