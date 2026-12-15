"use client";

import { ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import { BenchLed } from "@/components/bench/BenchPrimitives";
import { TransitionLink } from "@/components/LiquidTransition";
import type { Project } from "@/data/projects";

/**
 * Silicon Bench project catalog rows rendered on `/explore`.
 */
export function ProjectCatalogList({
  projects,
}: {
  projects: readonly Project[];
}): ReactNode {
  return (
    <ul className="divide-y divide-[var(--border-chrome)] rounded-xl border border-[var(--border-chrome-strong)] bg-[var(--bench-ceramic)] shadow-[var(--shadow-bench)]">
      {projects.map((project) => {
        const isInProgress = project.status === "IN PROGRESS";
        return (
          <li
            key={project.slug}
            className="group relative px-5 py-6 transition-colors duration-150 hover:bg-[var(--bench-aluminum)]/35 sm:px-7 sm:py-7"
          >
            <div className="flex flex-col gap-5 lg:grid lg:grid-cols-12 lg:items-center lg:gap-6">
              <TransitionLink
                href={`/work/${project.slug}`}
                aria-label={`View ${project.title} case study`}
                className="flex flex-col gap-3 lg:col-span-9 lg:grid lg:grid-cols-9 lg:items-center lg:gap-6 after:absolute after:inset-0"
              >
                <div className="flex items-center gap-3 lg:col-span-1">
                  <span className="font-mono text-xs font-semibold tracking-[0.2em] text-[var(--bench-ink-muted)] group-hover:text-[var(--bench-orange)]">
                    {project.number}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3 lg:col-span-4">
                  <h3 className="font-display text-3xl font-bold tracking-tight text-[var(--bench-ink)] transition-colors group-hover:text-[var(--bench-orange)] sm:text-4xl">
                    {project.title}
                  </h3>
                  {isInProgress && (
                    <span className="inline-flex items-center gap-1.5 rounded border border-[var(--bench-orange)]/45 bg-[var(--bench-orange)]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-[0.14em] text-[var(--bench-orange)] uppercase">
                      <BenchLed tone="amber" />
                      LAB
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-0.5 lg:col-span-4">
                  <span className="font-sans text-sm font-medium text-[var(--bench-ink)] sm:text-base">
                    {project.subtitle}
                  </span>
                  <span className="font-mono text-[11px] tracking-[0.1em] text-[var(--bench-ink-muted)]">
                    {project.role}
                  </span>
                </div>
              </TransitionLink>

              <div className="relative z-10 flex items-center justify-between gap-4 lg:col-span-3 lg:justify-end">
                <span className="font-mono text-xs tracking-[0.16em] text-[var(--bench-ink-muted)]">
                  {project.year}
                </span>

                {project.githubUrl ? (
                  <a
                    href={project.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-chrome-strong)] bg-[var(--bench-aluminum)]/60 px-3.5 py-1.5 font-mono text-[11px] font-semibold tracking-[0.14em] text-[var(--bench-ink)] uppercase transition-colors hover:border-[var(--bench-orange)] hover:text-[var(--bench-orange)]"
                  >
                    <span>GITHUB</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                ) : project.liveUrl ? (
                  <a
                    href={project.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--bench-orange)] bg-[var(--bench-orange)]/12 px-3.5 py-1.5 font-mono text-[11px] font-semibold tracking-[0.14em] text-[var(--bench-orange)] uppercase transition-colors hover:bg-[var(--bench-orange)] hover:text-[var(--bench-ceramic)]"
                  >
                    <span>LIVE</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                ) : (
                  <span className="rounded border border-[var(--border-chrome)] bg-[var(--bench-aluminum)]/45 px-3 py-1.5 font-mono text-[10px] tracking-[0.14em] text-[var(--bench-ink-muted)] uppercase">
                    {project.status}
                  </span>
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
