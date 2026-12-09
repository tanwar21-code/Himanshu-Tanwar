"use client";

import {
  ArrowLeft,
  ArrowUpRight,
  Code2,
  GitCommitHorizontal,
  GitFork,
  MapPin,
  Sparkles,
  Star,
} from "lucide-react";
import Image from "next/image";
import { type ReactNode, useEffect, useState } from "react";
import type { ContributionDay, GitHubStatsPayload } from "@/app/api/github/route";
import { TransitionLink } from "@/components/LiquidTransition";
import { ProjectCatalogList } from "@/components/SelectedWork";
import { useSystem } from "@/context/SystemContext";
import { PROJECTS } from "@/data/projects";

type ExploreTab = "github" | "projects";

const HEATMAP_CSS_VARS: Record<ContributionDay["level"], string> = {
  0: "var(--heatmap-0)",
  1: "var(--heatmap-1)",
  2: "var(--heatmap-2)",
  3: "var(--heatmap-3)",
  4: "var(--heatmap-4)",
};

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

function formatRelativeDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function StatsSkeleton(): ReactNode {
  return (
    <div className="flex flex-col gap-8" aria-busy="true" aria-label="Loading GitHub telemetry">
      {/* 1. Heatmap Skeleton */}
      <div className="rounded-3xl border border-[var(--border-chrome)] bg-[var(--surface-glass)] p-6 sm:p-8">
        <div className="mb-5 flex items-center justify-between">
          <div className="h-4 w-48 animate-pulse rounded bg-[var(--surface-charcoal)] ring-1 ring-[var(--border-subtle)]" />
          <div className="h-4 w-28 animate-pulse rounded bg-[var(--surface-charcoal)] ring-1 ring-[var(--border-subtle)]" />
        </div>
        <div className="h-32 w-full animate-pulse rounded-xl bg-[var(--bg-obsidian)]/70 ring-1 ring-[var(--border-subtle)]" />
      </div>

      {/* 2. KPI Cards Skeleton */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="flex flex-col gap-3 rounded-2xl border border-[var(--border-chrome)] bg-[var(--surface-glass)] p-5"
          >
            <div className="h-3 w-24 animate-pulse rounded bg-[var(--surface-subtle)]" />
            <div className="h-8 w-20 animate-pulse rounded bg-[var(--surface-skeleton)]" />
          </div>
        ))}
      </div>

      {/* 3. Language Bar + Repos Skeleton */}
      <div className="rounded-3xl border border-[var(--border-chrome)] bg-[var(--surface-glass)] p-6 sm:p-8">
        <div className="mb-4 h-3 w-36 animate-pulse rounded bg-[var(--surface-subtle)]" />
        <div className="mb-6 h-1 w-full animate-pulse rounded-full bg-[var(--surface-skeleton)]" />
        <div className="space-y-4">
          {[0, 1, 2, 3].map((idx) => (
            <div key={idx} className="h-14 w-full animate-pulse rounded-xl bg-[var(--surface-subtle)]" />
          ))}
        </div>
      </div>
    </div>
  );
}

export function ExploreProfileClient(): ReactNode {
  const { themeConfig } = useSystem();
  const [activeTab, setActiveTab] = useState<ExploreTab>("github");
  const [stats, setStats] = useState<GitHubStatsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [hoveredCell, setHoveredCell] = useState<ContributionDay | null>(null);

  const resolveLangColor = (name: string | null, rawColor: string): string => {
    if (!name) return themeConfig.textMuted;
    if (name === "Python" || rawColor === "#38BDF8") {
      return themeConfig.pythonLangColor;
    }
    return rawColor;
  };

  useEffect(() => {
    const controller = new AbortController();

    async function loadStats() {
      try {
        const res = await fetch("/api/github", { signal: controller.signal });
        if (!res.ok) throw new Error("Failed to load GitHub telemetry");
        const data = (await res.json()) as GitHubStatsPayload;
        if (!controller.signal.aborted) {
          setStats(data);
        }
      } catch {
        // Keep stats null if aborted or unreachable
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadStats();
    return () => controller.abort();
  }, []);

  const profileBio =
    stats?.bio?.trim() ||
    "AI Engineer specializing in Computer Vision, Agentic Systems, and Edge TensorRT Inference.";

  return (
    <main className="min-h-screen w-full bg-[var(--bg-obsidian)] px-6 pt-28 pb-28 text-[var(--text-ice)] sm:px-[4vw] sm:pt-32 sm:pb-36">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-12 sm:gap-14">
        {/* Top Back Navigation */}
        <div className="flex items-center justify-between border-b border-[var(--border-chrome)] pb-6">
          <TransitionLink
            href="/"
            data-cursor="OPEN"
            className="inline-flex items-center gap-2.5 font-mono text-xs tracking-[0.18em] text-[var(--text-slate)] uppercase transition-colors hover:text-[var(--accent)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Home</span>
          </TransitionLink>

          <span className="font-mono text-xs tracking-[0.2em] text-[var(--text-slate)] uppercase">
            EXPLORE {"//"} ARCHIVE &amp; TELEMETRY
          </span>
        </div>

        {/* Social-Profile Header */}
        <header
          data-cv-label="GITHUB_PROFILE"
          data-cv-conf="0.99"
          className="relative overflow-hidden rounded-3xl border border-[var(--border-chrome-strong)] bg-[var(--surface-glass)] p-7 shadow-[inset_0_1px_0_var(--inset-specular)] backdrop-blur-xl sm:p-10"
        >
          <div className="flex flex-col justify-between gap-8 md:flex-row md:items-center">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
              <div className="relative h-24 w-24 shrink-0 md:h-28 md:w-28">
                <Image
                  src="/profile-image/profile.png"
                  alt="Himanshu Tanwar portrait"
                  width={112}
                  height={112}
                  priority
                  className="h-24 w-24 rounded-full border border-[var(--border-chrome-strong)] object-cover md:h-28 md:w-28"
                />
                <span
                  aria-hidden="true"
                  className="absolute right-1 bottom-1 h-3.5 w-3.5 rounded-full border-2 border-[var(--surface-charcoal)] bg-[var(--accent)] shadow-[0_0_10px_rgba(var(--accent-rgb),0.8)]"
                />
              </div>

              <div className="flex flex-col gap-2.5">
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--text-ice)] sm:text-4xl">
                    {stats?.name || "Himanshu Tanwar"}
                  </h1>
                  <span className="rounded-full border border-[var(--accent)]/30 bg-[var(--accent)]/10 px-3 py-1 font-mono text-xs tracking-[0.08em] text-[var(--accent)]">
                    @tanwar21-code
                  </span>
                </div>

                <p className="max-w-2xl font-sans text-sm leading-relaxed text-[var(--text-body)] sm:text-base">
                  {profileBio}
                </p>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 font-mono text-[11px] tracking-[0.12em] text-[var(--text-slate)] uppercase">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-[var(--accent)]" />
                    {stats?.location || "New Delhi, India"}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />
                    AI Engineering &amp; ML Systems
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Code2 className="h-3.5 w-3.5 text-[var(--accent)]" />
                    {PROJECTS.length} Shipped &amp; Lab Projects
                  </span>
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center">
              <a
                href="https://github.com/tanwar21-code"
                target="_blank"
                rel="noopener noreferrer"
                data-cursor="OPEN"
                className="group inline-flex items-center gap-2.5 rounded-full border border-[var(--border-chrome-strong)] bg-[var(--bg-obsidian)]/70 px-6 py-3 font-mono text-xs font-medium tracking-[0.16em] text-[var(--text-ice)] uppercase transition-all duration-300 hover:border-[var(--accent)] hover:bg-[var(--accent)]/12 hover:text-[var(--accent)] hover:shadow-[0_0_24px_rgba(var(--accent-rgb),0.2)]"
              >
                <span>GitHub Profile</span>
                <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </a>
            </div>
          </div>
        </header>

        {/* Full-Width Two-Tab Switcher */}
        <div
          role="tablist"
          aria-label="Explore view switcher"
          className="flex items-center border-b border-[var(--border-chrome)]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "github"}
            data-cursor="OPEN"
            onClick={() => setActiveTab("github")}
            className={`relative inline-flex items-center gap-2.5 px-6 py-4 font-mono text-xs tracking-[0.18em] uppercase transition-colors ${
              activeTab === "github"
                ? "text-[var(--text-ice)]"
                : "text-[var(--text-slate)] hover:text-[var(--text-ice)]"
            }`}
          >
            <GitCommitHorizontal
              className={`h-4 w-4 ${
                activeTab === "github" ? "text-[var(--accent)]" : "text-[var(--text-slate)]"
              }`}
            />
            <span>GitHub Stats</span>
            {activeTab === "github" && (
              <span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-[2px] bg-[var(--accent)] shadow-[0_0_12px_rgba(var(--accent-rgb),0.65)]"
              />
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "projects"}
            data-cursor="OPEN"
            onClick={() => setActiveTab("projects")}
            className={`relative inline-flex items-center gap-2.5 px-6 py-4 font-mono text-xs tracking-[0.18em] uppercase transition-colors ${
              activeTab === "projects"
                ? "text-[var(--text-ice)]"
                : "text-[var(--text-slate)] hover:text-[var(--text-ice)]"
            }`}
          >
            <span>Projects</span>
            <span
              className={`rounded-full border px-2 py-0.5 text-[10px] ${
                activeTab === "projects"
                  ? "border-[var(--accent)]/40 bg-[var(--accent)]/15 text-[var(--accent)]"
                  : "border-[var(--border-chrome-strong)] bg-[var(--surface-subtle)] text-[var(--text-slate)]"
              }`}
            >
              {PROJECTS.length}
            </span>
            {activeTab === "projects" && (
              <span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-[2px] bg-[var(--accent)] shadow-[0_0_12px_rgba(var(--accent-rgb),0.65)]"
              />
            )}
          </button>
        </div>

        {/* Tab 1: GitHub Stats */}
        {activeTab === "github" && (
          <section role="tabpanel" aria-label="GitHub Stats" className="flex flex-col gap-8">
            {loading ? (
              <StatsSkeleton />
            ) : (
              <>
                {/* 1st: Contribution Heatmap Card */}
                <div className="rounded-3xl border border-[var(--border-chrome-strong)] bg-[var(--surface-glass)] p-6 shadow-[inset_0_1px_0_var(--inset-specular)] backdrop-blur-xl sm:p-8">
                  <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-col gap-1">
                      <span className="font-mono text-xs tracking-[0.2em] text-[var(--accent)] uppercase">
                        01 {"//"} Contribution Activity
                      </span>
                      <p className="font-sans text-sm text-[var(--text-slate)]">
                        {stats?.kpis.totalContributions ?? 0} contributions across the last 52 weeks
                      </p>
                    </div>

                    {/* Interactive JetBrains Mono Tooltip */}
                    <div className="min-h-[28px] rounded-full border border-[var(--border-chrome)] bg-[var(--bg-obsidian)]/80 px-3.5 py-1 font-mono text-[11px] tracking-[0.06em] text-[var(--text-ice)]">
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

                  <div className="overflow-x-auto pb-2">
                    <div className="inline-flex gap-1.5" role="grid" aria-label="GitHub contribution heatmap">
                      {(stats?.weeks ?? []).map((week, wIdx) => (
                        <div key={week[0]?.date ?? wIdx} className="flex flex-col gap-1.5">
                          {week.map((day) => (
                            <button
                              key={day.date}
                              type="button"
                              aria-label={`${day.count} contributions on ${day.date}`}
                              onMouseEnter={() => setHoveredCell(day)}
                              onFocus={() => setHoveredCell(day)}
                              onMouseLeave={() => setHoveredCell(null)}
                              onBlur={() => setHoveredCell(null)}
                              className="h-3 w-3 rounded-[3px] border border-[var(--heatmap-border)] transition-transform duration-150 hover:scale-125 hover:border-[var(--text-ice)]/70 focus:scale-125 focus:outline-none"
                              style={{ backgroundColor: HEATMAP_CSS_VARS[day.level] }}
                            />
                          ))}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-4 font-mono text-[10px] tracking-[0.14em] text-[var(--text-slate)] uppercase">
                    <span>
                      SOURCE: {stats?.source === "graphql" ? "GITHUB GRAPHQL LIVE" : stats?.source === "rest" ? "PUBLIC REST TELEMETRY" : "CACHED SNAPSHOT"}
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
                </div>

                {/* 2nd: 4 KPI Cards */}
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                  {[
                    {
                      label: "Total Contributions",
                      value: stats?.kpis.totalContributions ?? 0,
                      suffix: "12M",
                    },
                    {
                      label: "Total Stars",
                      value: stats?.kpis.totalStars ?? 0,
                      suffix: "OWNED REPOS",
                    },
                    {
                      label: "Public Repositories",
                      value: stats?.kpis.publicRepos ?? 0,
                      suffix: "ACTIVE",
                    },
                    {
                      label: "Followers",
                      value: stats?.kpis.followers ?? 0,
                      suffix: "COMMUNITY",
                    },
                  ].map((kpi) => (
                    <div
                      key={kpi.label}
                      className="flex flex-col justify-between gap-3 rounded-2xl border border-[var(--border-chrome)] bg-[var(--surface-glass)] p-5 shadow-[inset_0_1px_0_var(--inset-specular)]"
                    >
                      <span className="font-mono text-[10px] tracking-[0.18em] text-[var(--text-slate)] uppercase">
                        {kpi.label}
                      </span>
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-display text-3xl font-semibold tabular-nums text-[var(--text-ice)] sm:text-4xl">
                          {kpi.value.toLocaleString("en-US")}
                        </span>
                        <span className="font-mono text-[10px] tracking-[0.14em] text-[var(--accent)]">
                          {kpi.suffix}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* 3rd: Top Languages Bar + Recent Active Repositories */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                  {/* Top Languages */}
                  <div className="flex flex-col gap-5 rounded-3xl border border-[var(--border-chrome-strong)] bg-[var(--surface-glass)] p-6 sm:p-8 lg:col-span-5">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs tracking-[0.2em] text-[var(--accent)] uppercase">
                        02 {"//"} Language Distribution
                      </span>
                    </div>

                    {stats && stats.languages.length > 0 ? (
                      <>
                        {/* 4px Segmented Language Bar */}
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

                        <ul className="flex flex-col divide-y divide-[var(--border-subtle)]">
                          {stats.languages.map((lang) => (
                            <li
                              key={lang.name}
                              className="flex items-center justify-between py-2.5 font-mono text-xs"
                            >
                              <span className="inline-flex items-center gap-2.5 text-[var(--text-ice)]">
                                <span
                                  className="h-2 w-2 rounded-full"
                                  style={{ backgroundColor: resolveLangColor(lang.name, lang.color) }}
                                />
                                {lang.name}
                              </span>
                              <span className="tabular-nums text-[var(--text-slate)]">
                                {lang.percent.toFixed(1)}%
                              </span>
                            </li>
                          ))}
                        </ul>
                      </>
                    ) : (
                      <p className="font-mono text-xs text-[var(--text-slate)]">
                        Language telemetry unavailable offline.
                      </p>
                    )}
                  </div>

                  {/* Recent Active Repositories */}
                  <div className="flex flex-col gap-4 rounded-3xl border border-[var(--border-chrome-strong)] bg-[var(--surface-glass)] p-6 sm:p-8 lg:col-span-7">
                    <span className="font-mono text-xs tracking-[0.2em] text-[var(--accent)] uppercase">
                      03 {"//"} Recent Active Repositories
                    </span>

                    {stats && stats.recentRepos.length > 0 ? (
                      <ul className="divide-y divide-[var(--border-chrome)]">
                        {stats.recentRepos.map((repo) => (
                          <li key={repo.name} className="py-4 first:pt-1 last:pb-1">
                            <a
                              href={repo.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              data-cursor="OPEN"
                              className="group flex flex-col gap-2 transition-colors"
                            >
                              <div className="flex items-center justify-between gap-4">
                                <span className="inline-flex items-center gap-2 font-display text-lg font-semibold text-[var(--text-ice)] transition-colors group-hover:text-[var(--accent)]">
                                  {repo.name}
                                  <ArrowUpRight className="h-4 w-4 text-[var(--text-slate)] transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--accent)]" />
                                </span>

                                <div className="flex items-center gap-4 font-mono text-[11px] tabular-nums text-[var(--text-slate)]">
                                  {repo.language && (
                                    <span className="inline-flex items-center gap-1.5">
                                      <span
                                        className="h-2 w-2 rounded-full"
                                        style={{
                                          backgroundColor: resolveLangColor(
                                            repo.language,
                                            repo.languageColor
                                          ),
                                        }}
                                      />
                                      {repo.language}
                                    </span>
                                  )}
                                  <span className="inline-flex items-center gap-1">
                                    <Star className="h-3.5 w-3.5" />
                                    {repo.stars}
                                  </span>
                                  <span className="inline-flex items-center gap-1">
                                    <GitFork className="h-3.5 w-3.5" />
                                    {repo.forks}
                                  </span>
                                </div>
                              </div>

                              <div className="flex items-baseline justify-between gap-4">
                                <p className="line-clamp-1 font-sans text-sm text-[var(--text-slate)]">
                                  {repo.description || "Engineering repository"}
                                </p>
                                {repo.updatedAt && (
                                  <span className="shrink-0 font-mono text-[10px] tracking-[0.12em] text-[var(--text-slate)] uppercase">
                                    {formatRelativeDate(repo.updatedAt)}
                                  </span>
                                )}
                              </div>
                            </a>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="font-mono text-xs text-[var(--text-slate)]">
                        Recent repository feed unavailable offline.
                      </p>
                    )}
                  </div>
                </div>
              </>
            )}
          </section>
        )}

        {/* Tab 2: Full Projects Catalog */}
        {activeTab === "projects" && (
          <section role="tabpanel" aria-label="All Projects" className="flex flex-col gap-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-xs tracking-[0.2em] text-[var(--accent)] uppercase">
                ALL PROJECTS {"//"} 01 — 0{PROJECTS.length}
              </span>
              <span className="font-mono text-[11px] tracking-[0.14em] text-[var(--text-slate)] uppercase">
                Click any row for architecture case study
              </span>
            </div>

            <ProjectCatalogList projects={PROJECTS} />
          </section>
        )}
      </div>
    </main>
  );
}
