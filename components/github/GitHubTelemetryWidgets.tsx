"use client";

import { ArrowUpRight, GitFork, Star } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import type {
  ContributionDay,
  GitHubStatsPayload,
} from "@/app/api/github/route";
import { BenchLed, MachinedPanel } from "@/components/bench/BenchPrimitives";

const HEATMAP_CSS_VARS: Record<ContributionDay["level"], string> = {
  0: "var(--heatmap-0)",
  1: "var(--heatmap-1)",
  2: "var(--heatmap-2)",
  3: "var(--heatmap-3)",
  4: "var(--heatmap-4)",
};

export function resolveBenchLangColor(
  name: string | null,
  rawColor: string
): string {
  if (!name) return "#6E6D67";
  if (name === "Python" || rawColor === "#38BDF8") {
    return "#FF4D00";
  }
  return rawColor;
}

export function formatIsoDateUtc(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function formatRelativeDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/**
 * Shared client hook fetching `/api/github` cleanly with AbortController.
 */
export function useGitHubStats(): {
  stats: GitHubStatsPayload | null;
  loading: boolean;
} {
  const [stats, setStats] = useState<GitHubStatsPayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const res = await fetch("/api/github", { signal: controller.signal });
        if (!res.ok) throw new Error("Failed to fetch GitHub telemetry");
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

    void load();
    return () => controller.abort();
  }, []);

  return { stats, loading };
}

/**
 * 4-cell instrument KPI telemetry readout.
 */
export function GitHubKpiGrid({
  stats,
  loading,
}: {
  stats: GitHubStatsPayload | null;
  loading: boolean;
}): ReactNode {
  if (loading) {
    return (
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4" aria-busy="true">
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="bench-surface-ceramic flex flex-col gap-2.5 rounded-xl p-4"
          >
            <div className="h-3 w-24 animate-pulse rounded bg-[var(--surface-skeleton)]" />
            <div className="h-7 w-16 animate-pulse rounded bg-[var(--surface-skeleton)]" />
          </div>
        ))}
      </div>
    );
  }

  const items = [
    {
      label: "Total Contributions",
      value: stats?.kpis.totalContributions ?? 0,
      suffix: "12M",
      highlight: true,
    },
    {
      label: "Total Stars",
      value: stats?.kpis.totalStars ?? 0,
      suffix: "REPOS",
      highlight: false,
    },
    {
      label: "Public Repositories",
      value: stats?.kpis.publicRepos ?? 0,
      suffix: "ACTIVE",
      highlight: false,
    },
    {
      label: "Followers",
      value: stats?.kpis.followers ?? 0,
      suffix: "NETWORK",
      highlight: false,
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {items.map((kpi) => (
        <div
          key={kpi.label}
          className="bench-surface-ceramic flex flex-col justify-between gap-2 rounded-xl p-4 sm:p-5"
        >
          <span className="font-mono text-[10px] tracking-[0.16em] text-[var(--bench-ink-muted)] uppercase">
            {kpi.label}
          </span>
          <div className="flex items-baseline justify-between gap-2">
            <span
              className={`font-display text-2xl font-bold tabular-nums sm:text-3xl ${
                kpi.highlight
                  ? "text-[var(--bench-orange)]"
                  : "text-[var(--bench-ink)]"
              }`}
            >
              {kpi.value.toLocaleString("en-US")}
            </span>
            <span className="font-mono text-[10px] tracking-[0.12em] text-[var(--bench-ink-muted)]">
              {kpi.suffix}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Segmented language bar + telemetry breakdown.
 */
export function GitHubLanguageBar({
  stats,
  loading,
  variant = "list",
}: {
  stats: GitHubStatsPayload | null;
  loading: boolean;
  variant?: "compact" | "list";
}): ReactNode {
  if (loading) {
    return (
      <div className="space-y-3" aria-busy="true">
        <div className="h-2 w-full animate-pulse rounded bg-[var(--surface-skeleton)]" />
        <div className="h-4 w-48 animate-pulse rounded bg-[var(--surface-skeleton)]" />
      </div>
    );
  }

  if (!stats || stats.languages.length === 0) {
    return (
      <p className="font-mono text-xs text-[var(--bench-ink-muted)]">
        Language telemetry unavailable offline.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex h-2 w-full overflow-hidden rounded bg-[var(--surface-track)]">
        {stats.languages.map((lang) => (
          <div
            key={lang.name}
            title={`${lang.name}: ${lang.percent}%`}
            style={{
              width: `${Math.max(lang.percent, 2)}%`,
              backgroundColor: resolveBenchLangColor(lang.name, lang.color),
            }}
          />
        ))}
      </div>

      {variant === "compact" ? (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] tabular-nums">
          {stats.languages.map((lang) => (
            <span
              key={lang.name}
              className="inline-flex items-center gap-1.5 text-[var(--bench-ink-muted)]"
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{
                  backgroundColor: resolveBenchLangColor(lang.name, lang.color),
                }}
              />
              <span className="font-medium text-[var(--bench-ink)]">
                {lang.name}
              </span>
              <span>{lang.percent.toFixed(1)}%</span>
            </span>
          ))}
        </div>
      ) : (
        <ul className="flex flex-col divide-y divide-[var(--border-chrome)]">
          {stats.languages.map((lang) => (
            <li
              key={lang.name}
              className="flex items-center justify-between py-2.5 font-mono text-xs"
            >
              <span className="inline-flex items-center gap-2.5 font-medium text-[var(--bench-ink)]">
                <span
                  className="h-2.5 w-2.5 rounded-sm"
                  style={{
                    backgroundColor: resolveBenchLangColor(lang.name, lang.color),
                  }}
                />
                {lang.name}
              </span>
              <span className="tabular-nums text-[var(--bench-ink-muted)]">
                {lang.percent.toFixed(1)}%
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * Wafer-style 52-week contribution die matrix shared by /explore and RecruiterView.
 */
export function GitHubContributionWafer({
  stats,
  loading,
  label = "WAFER MATRIX // 52-WEEK ACTIVITY",
}: {
  stats: GitHubStatsPayload | null;
  loading: boolean;
  label?: string;
}): ReactNode {
  const [hoveredCell, setHoveredCell] = useState<ContributionDay | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (loading || !scrollRef.current) return;
    const el = scrollRef.current;
    el.scrollLeft = Math.max(0, el.scrollWidth - el.clientWidth);
  }, [loading, stats]);

  return (
    <MachinedPanel
      surface="ceramic"
      label={label}
      serial={`${stats?.kpis.totalContributions ?? 0} COMMITS`}
      ledTone={loading ? "amber" : "sage"}
      className="flex flex-col gap-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-sans text-xs text-[var(--text-body)] sm:text-sm">
          {loading
            ? "Scanning 52-week contribution wafer..."
            : `${stats?.kpis.totalContributions ?? 0} contributions across the last 52 weeks`}
        </p>

        <div className="min-h-[28px] rounded border border-[var(--border-chrome-strong)] bg-[var(--bench-carbon)] px-3 py-1 font-mono text-[11px] tabular-nums text-[#FBFAF7]">
          {hoveredCell ? (
            <span>
              <span className="text-[var(--bench-phosphor-sage)]">
                {hoveredCell.count}
              </span>{" "}
              {hoveredCell.count === 1 ? "contribution" : "contributions"} on{" "}
              {formatIsoDateUtc(hoveredCell.date)}
            </span>
          ) : (
            <span className="text-[#9E9C94]">
              Inspect die cell for daily count
            </span>
          )}
        </div>
      </div>

      {loading ? (
        <div className="h-28 w-full animate-pulse rounded-lg bg-[var(--surface-skeleton)]" />
      ) : (
        <>
          <div ref={scrollRef} className="overflow-x-auto pb-2">
            <div
              className="inline-flex gap-1 rounded-lg border border-[var(--border-chrome)] bg-[var(--bench-alabaster)] p-2.5"
              role="grid"
              aria-label="52-week contribution wafer strip"
            >
              {(stats?.weeks ?? []).map((week, wIdx) => (
                <div
                  key={week[0]?.date ?? wIdx}
                  className="flex flex-col gap-1"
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
                      className="h-3 w-3 rounded-[2px] border border-[var(--heatmap-border)] transition-transform duration-100 hover:scale-125 hover:border-[var(--bench-ink)] focus:scale-125 focus:outline-none"
                      style={{ backgroundColor: HEATMAP_CSS_VARS[day.level] }}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-chrome)] pt-3 font-mono text-[10px] tracking-[0.14em] text-[var(--bench-ink-muted)] uppercase">
            <span className="inline-flex items-center gap-2">
              <BenchLed tone="sage" />
              SOURCE:{" "}
              {stats?.source === "graphql"
                ? "GITHUB GRAPHQL LIVE"
                : stats?.source === "rest"
                  ? "PUBLIC REST TELEMETRY"
                  : "CACHED SNAPSHOT"}
            </span>
            <div className="flex items-center gap-1.5">
              <span>Low</span>
              {([0, 1, 2, 3, 4] as const).map((lvl) => (
                <span
                  key={lvl}
                  className="h-2.5 w-2.5 rounded-[2px] border border-[var(--heatmap-border)]"
                  style={{ backgroundColor: HEATMAP_CSS_VARS[lvl] }}
                />
              ))}
              <span>High</span>
            </div>
          </div>
        </>
      )}
    </MachinedPanel>
  );
}

/**
 * Recent active repositories probe list.
 */
export function GitHubRecentRepos({
  stats,
  loading,
}: {
  stats: GitHubStatsPayload | null;
  loading: boolean;
}): ReactNode {
  if (loading) {
    return (
      <div className="space-y-3" aria-busy="true">
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="h-14 w-full animate-pulse rounded-lg bg-[var(--surface-skeleton)]"
          />
        ))}
      </div>
    );
  }

  if (!stats || stats.recentRepos.length === 0) {
    return (
      <p className="font-mono text-xs text-[var(--bench-ink-muted)]">
        Recent repository feed unavailable offline.
      </p>
    );
  }

  return (
    <ul className="divide-y divide-[var(--border-chrome)]">
      {stats.recentRepos.map((repo) => (
        <li key={repo.name} className="py-3.5 first:pt-0 last:pb-0">
          <a
            href={repo.url}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex flex-col gap-1.5 transition-colors"
          >
            <div className="flex items-center justify-between gap-4">
              <span className="inline-flex items-center gap-1.5 font-display text-base font-semibold text-[var(--bench-ink)] transition-colors group-hover:text-[var(--bench-orange)] sm:text-lg">
                {repo.name}
                <ArrowUpRight className="h-4 w-4 text-[var(--bench-ink-muted)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--bench-orange)]" />
              </span>

              <div className="flex items-center gap-3.5 font-mono text-[11px] tabular-nums text-[var(--bench-ink-muted)]">
                {repo.language && (
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{
                        backgroundColor: resolveBenchLangColor(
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
              <p className="line-clamp-1 font-sans text-xs text-[var(--text-body)] sm:text-sm">
                {repo.description || "Engineering repository"}
              </p>
              {repo.updatedAt && (
                <span className="shrink-0 font-mono text-[10px] tracking-[0.12em] text-[var(--bench-ink-muted)] uppercase">
                  {formatRelativeDate(repo.updatedAt)}
                </span>
              )}
            </div>
          </a>
        </li>
      ))}
    </ul>
  );
}
